import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCachedData, setCachedData } from "@/lib/api-cache";
import { requireAdminAuth } from "@/lib/admin-auth";
import type {
  DashboardActionItem,
  DashboardMetricCard,
  DashboardModule,
  DashboardRecentBooking,
  DashboardRecentVisa,
  DashboardStatusItem,
  DashboardTopItem,
} from "@/components/flight-dashboard/types";

export const dynamic = "force-dynamic";

function parseModule(raw: string | null): DashboardModule {
  if (raw === "booking-visa" || raw === "car" || raw === "umrah") return raw;
  return "all";
}

function getRangeMeta(raw: string | null): { start: Date | null; label: string } {
  const now = new Date();
  switch (raw) {
    case "today": {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      return { start, label: "Today" };
    }
    case "7d": {
      const start = new Date(now);
      start.setDate(start.getDate() - 7);
      start.setHours(0, 0, 0, 0);
      return { start, label: "Last 7 Days" };
    }
    case "month":
      return { start: new Date(now.getFullYear(), now.getMonth(), 1), label: "This Month" };
    case "year":
      return { start: new Date(now.getFullYear(), 0, 1), label: "This Year" };
    default:
      return { start: null, label: "All Time" };
  }
}

function formatMoney(amount: number, currency = "USD"): string {
  const symbol = currency === "EUR" ? "€" : "$";
  return `${symbol}${Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function formatBookingStatus(status: string): string {
  const upper = (status || "").toUpperCase();
  if (upper === "CONFIRMED" || upper === "COMPLETED") return "Confirmed";
  if (upper === "PENDING") return "Pending";
  return "Cancelled";
}

function getModuleLabel(type: string): string {
  const t = (type || "flight").toLowerCase();
  if (t === "car") return "Rent a Car";
  if (t === "umrah") return "Umrah";
  return "Booking & Visa";
}

export async function GET(req: Request) {
  const unauthorized = await requireAdminAuth();
  if (unauthorized) return unauthorized;
  try {
    const { searchParams } = new URL(req.url);
    const activeModule = parseModule(searchParams.get("module"));
    const rangeParam = searchParams.get("range") || "all";
    const forceRefresh = searchParams.get("refresh") === "true";
    const cacheKey = `admin_dashboard_stats:${activeModule}:${rangeParam}`;

    if (!forceRefresh) {
      const cached = getCachedData<any>(cacheKey);
      if (cached) {
        return NextResponse.json({ success: true, data: cached });
      }
    }

    const { start: rangeStart, label: rangeLabel } = getRangeMeta(rangeParam);

    const createdFilter = rangeStart ? { createdAt: { gte: rangeStart } } : {};
    const currentYearStart = new Date(new Date().getFullYear(), 0, 1);
    const snapshotKey = `admin_dashboard_raw_snapshot:${rangeParam}`;

    type SnapshotData = {
      allRangeBookings: Array<{
        id: string;
        pnr: string;
        type: string;
        origin: string;
        destination: string;
        airline: string;
        totalAmount: number;
        currency: string;
        status: string;
        user: { name: string } | null;
        passengers: { firstName: string; lastName: string }[];
        payment: { amount: number; status: string } | null;
      }>;
      yearBookings: Array<{
        type: string;
        totalAmount: number;
        status: string;
        createdAt: Date;
      }>;
      visaApplications: Array<{
        id: string;
        applicationNo: string;
        country: string;
        visaType: string;
        visaPlan: string;
        firstName: string;
        surname: string;
        status: string;
        createdAt: Date;
      }>;
      yearVisas: Array<{ status: string; createdAt: Date }>;
      activeRoutesCount: number;
      activeTravelersCount: number;
      carListings: Array<{ id: string; name: string; category: string; pricePerDay: number; isActive: boolean }>;
      umrahPackages: Array<{ id: string; title: string; category: string; price: number; isActive: boolean }>;
    };

    let snapshot = !forceRefresh ? getCachedData<SnapshotData>(snapshotKey) : null;

    if (!snapshot) {
      const [
        allRangeBookings,
        yearBookings,
        visaApplications,
        yearVisas,
        activeRoutesCount,
        activeTravelersCount,
        carListings,
        umrahPackages,
      ] = await Promise.all([
        prisma.booking.findMany({
          where: createdFilter,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            pnr: true,
            type: true,
            origin: true,
            destination: true,
            airline: true,
            totalAmount: true,
            currency: true,
            status: true,
            user: { select: { name: true } },
            passengers: { take: 1, select: { firstName: true, lastName: true } },
            payment: { select: { amount: true, status: true } },
          },
        }),
        prisma.booking.findMany({
          where: { createdAt: { gte: currentYearStart } },
          select: { type: true, totalAmount: true, status: true, createdAt: true },
        }),
        prisma.visaApplication.findMany({
          where: createdFilter,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            applicationNo: true,
            country: true,
            visaType: true,
            visaPlan: true,
            firstName: true,
            surname: true,
            status: true,
            createdAt: true,
          },
        }),
        prisma.visaApplication.findMany({
          where: { createdAt: { gte: currentYearStart } },
          select: { status: true, createdAt: true },
        }),
        prisma.flightRoute.count({ where: { isActive: true } }),
        prisma.passenger.count({
          where: {
            booking: {
              departureDate: { gte: new Date() },
              status: "CONFIRMED",
            },
          },
        }),
        prisma.carListing.findMany({
          orderBy: { createdAt: "desc" },
          select: { id: true, name: true, category: true, pricePerDay: true, isActive: true },
        }),
        prisma.cMSPackage.findMany({
          where: { type: "UMRAH" },
          orderBy: { createdAt: "desc" },
          select: { id: true, title: true, category: true, price: true, isActive: true },
        }),
      ]);

      snapshot = {
        allRangeBookings,
        yearBookings,
        visaApplications,
        yearVisas,
        activeRoutesCount,
        activeTravelersCount,
        carListings,
        umrahPackages,
      };
      setCachedData(snapshotKey, snapshot, 120);
    }

    const {
      allRangeBookings,
      yearBookings,
      visaApplications,
      yearVisas,
      activeRoutesCount,
      activeTravelersCount,
      carListings,
      umrahPackages,
    } = snapshot;

    const byType = (target: "flight" | "car" | "umrah") =>
      allRangeBookings.filter((b) => (b.type || "flight").toLowerCase() === target);

    const flightBookings = byType("flight");
    const carBookings = byType("car");
    const umrahBookings = byType("umrah");

    const summarizeList = (rows: typeof allRangeBookings) => {
      let bookedRevenue = 0;
      let paidRevenue = 0;
      let confirmed = 0;
      let pending = 0;
      let cancelled = 0;
      let pendingPayments = 0;
      let primaryCurrency = "USD";

      for (const b of rows) {
        if (b.currency) primaryCurrency = b.currency;
        if (b.status === "CONFIRMED" || b.status === "COMPLETED") {
          confirmed += 1;
          bookedRevenue += b.totalAmount || 0;
        } else if (b.status === "PENDING") {
          pending += 1;
          bookedRevenue += b.totalAmount || 0;
        } else {
          cancelled += 1;
        }

        if (b.payment?.status === "PAID") {
          paidRevenue += b.payment.amount || 0;
        } else if (b.status !== "CANCELLED") {
          pendingPayments += 1;
        }
      }

      return {
        total: rows.length,
        confirmed,
        pending,
        cancelled,
        bookedRevenue,
        paidRevenue,
        pendingPayments,
        displayRevenue: paidRevenue > 0 ? paidRevenue : bookedRevenue,
        primaryCurrency,
      };
    };

    const allStats = summarizeList(allRangeBookings);
    const flightStats = summarizeList(flightBookings);
    const carStats = summarizeList(carBookings);
    const umrahStats = summarizeList(umrahBookings);

    const visaPending = visaApplications.filter((v) => v.status.toUpperCase() === "PENDING").length;
    const visaProcessing = visaApplications.filter((v) => v.status.toUpperCase() === "PROCESSING").length;
    const visaApproved = visaApplications.filter((v) => v.status.toUpperCase() === "APPROVED").length;

    const activeCarsCount = carListings.filter((c) => c.isActive).length;
    const activeUmrahCount = umrahPackages.filter((p) => p.isActive).length;

    // Select bookings scoped to active module
    const scopedBookings =
      activeModule === "booking-visa"
        ? flightBookings
        : activeModule === "car"
        ? carBookings
        : activeModule === "umrah"
        ? umrahBookings
        : allRangeBookings;

    // Build 4 reusable KPI cards
    let cards: DashboardMetricCard[];
    if (activeModule === "booking-visa") {
      cards = [
        {
          id: "revenue",
          label: "Flight Booking Revenue",
          value: formatMoney(flightStats.displayRevenue, flightStats.primaryCurrency),
          badgeText: `${flightStats.confirmed} Confirmed`,
          badgeColor: "success",
          iconKey: "revenue",
          href: "/admin/payments?module=flight",
        },
        {
          id: "bookings",
          label: "Flight Bookings",
          value: flightStats.total.toLocaleString(),
          badgeText: `${flightStats.pending} Pending`,
          badgeColor: flightStats.pending > 0 ? "warning" : "info",
          iconKey: "bookings",
          href: "/admin/bookings?tab=flight",
        },
        {
          id: "visas",
          label: "Visa Applications",
          value: visaApplications.length.toLocaleString(),
          badgeText: `${visaApproved} Approved`,
          badgeColor: "success",
          iconKey: "travelers",
          href: "/admin/visa",
        },
        {
          id: "routes",
          label: "Active Flight Routes",
          value: activeRoutesCount.toLocaleString(),
          badgeText: `${activeTravelersCount || flightStats.total} Travelers`,
          badgeColor: "info",
          iconKey: "routes",
          href: "/admin/form-elements",
        },
      ];
    } else if (activeModule === "car") {
      cards = [
        {
          id: "revenue",
          label: "Car Rental Value",
          value: formatMoney(carStats.bookedRevenue, carStats.total > 0 ? carStats.primaryCurrency : "EUR"),
          badgeText: `${carStats.confirmed} Confirmed`,
          badgeColor: "success",
          iconKey: "revenue",
          href: "/admin/payments?module=car",
        },
        {
          id: "bookings",
          label: "Car Bookings",
          value: carStats.total.toLocaleString(),
          badgeText: `${carStats.pending} Pending`,
          badgeColor: carStats.pending > 0 ? "warning" : "info",
          iconKey: "bookings",
          href: "/admin/cars?tab=reservations",
        },
        {
          id: "pending-payments",
          label: "Active Reservations",
          value: (carStats.confirmed + carStats.pending).toLocaleString(),
          badgeText: `${carStats.cancelled} Cancelled`,
          badgeColor: carStats.cancelled > 0 ? "error" : "success",
          iconKey: "travelers",
          href: "/admin/cars?tab=reservations",
        },
        {
          id: "fleet",
          label: "Active Fleet Cars",
          value: activeCarsCount.toLocaleString(),
          badgeText: `${carListings.length} Total`,
          badgeColor: "info",
          iconKey: "routes",
          href: "/admin/cars?tab=manage",
        },
      ];
    } else if (activeModule === "umrah") {
      cards = [
        {
          id: "revenue",
          label: "Umrah Package Value",
          value: formatMoney(umrahStats.bookedRevenue, umrahStats.total > 0 ? umrahStats.primaryCurrency : "EUR"),
          badgeText: `${umrahStats.confirmed} Confirmed`,
          badgeColor: "success",
          iconKey: "revenue",
          href: "/admin/payments?module=umrah",
        },
        {
          id: "bookings",
          label: "Umrah Bookings",
          value: umrahStats.total.toLocaleString(),
          badgeText: `${umrahStats.pending} Pending`,
          badgeColor: umrahStats.pending > 0 ? "warning" : "info",
          iconKey: "bookings",
          href: "/admin/umrah-packages?tab=reservations",
        },
        {
          id: "confirmed",
          label: "Confirmed Pilgrims",
          value: umrahStats.confirmed.toLocaleString(),
          badgeText: `${umrahStats.cancelled} Cancelled`,
          badgeColor: umrahStats.cancelled > 0 ? "error" : "success",
          iconKey: "travelers",
          href: "/admin/umrah-packages?tab=reservations",
        },
        {
          id: "packages",
          label: "Active Umrah Packages",
          value: activeUmrahCount.toLocaleString(),
          badgeText: `${umrahPackages.length} Total`,
          badgeColor: "info",
          iconKey: "routes",
          href: "/admin/umrah-packages?tab=manage",
        },
      ];
    } else {
      cards = [
        {
          id: "revenue",
          label: "Total Revenue",
          value: formatMoney(allStats.displayRevenue, allStats.primaryCurrency),
          badgeText: `${allStats.total} Total`,
          badgeColor: "success",
          iconKey: "revenue",
          href: "/admin/payments",
        },
        {
          id: "booking-visa",
          label: "Booking & Visa",
          value: `${flightStats.total} Flights / ${visaApplications.length} Visas`,
          badgeText: `${activeRoutesCount} Routes`,
          badgeColor: "info",
          iconKey: "bookings",
          href: "/admin/booking-visa",
        },
        {
          id: "car",
          label: "Rent a Car",
          value: `${carStats.total} Bookings`,
          badgeText: `${activeCarsCount} Active Cars`,
          badgeColor: "success",
          iconKey: "travelers",
          href: "/admin/rent-a-car",
        },
        {
          id: "umrah",
          label: "Umrah",
          value: `${umrahStats.total} Bookings`,
          badgeText: `${activeUmrahCount} Packages`,
          badgeColor: "info",
          iconKey: "routes",
          href: "/admin/umrah",
        },
      ];
    }

    // Build 4 reusable Action Items
    let actionItems: DashboardActionItem[];
    if (activeModule === "booking-visa") {
      actionItems = [
        {
          id: "pending-flights",
          label: "Pending Flights",
          count: flightStats.pending,
          href: "/admin/bookings?tab=flight",
          tone: "warning",
          iconKey: "change",
        },
        {
          id: "pending-visas",
          label: "Pending Visas",
          count: visaPending,
          href: "/admin/visa",
          tone: "info",
          iconKey: "inquiry",
        },
        {
          id: "processing-visas",
          label: "Processing Visas",
          count: visaProcessing,
          href: "/admin/visa",
          tone: "error",
          iconKey: "refund",
        },
        {
          id: "cancelled-flights",
          label: "Cancelled Flights",
          count: flightStats.cancelled,
          href: "/admin/bookings?tab=flight",
          tone: "neutral",
          iconKey: "cancel",
        },
      ];
    } else if (activeModule === "car") {
      actionItems = [
        {
          id: "pending-cars",
          label: "Pending Car Bookings",
          count: carStats.pending,
          href: "/admin/cars?tab=reservations",
          tone: "warning",
          iconKey: "change",
        },
        {
          id: "pending-car-payments",
          label: "Unpaid / Arrival Due",
          count: carStats.pendingPayments,
          href: "/admin/payments?module=car",
          tone: "info",
          iconKey: "inquiry",
        },
        {
          id: "confirmed-cars",
          label: "Confirmed Rentals",
          count: carStats.confirmed,
          href: "/admin/cars?tab=reservations",
          tone: "error",
          iconKey: "refund",
        },
        {
          id: "cancelled-cars",
          label: "Cancelled Rentals",
          count: carStats.cancelled,
          href: "/admin/cars?tab=reservations",
          tone: "neutral",
          iconKey: "cancel",
        },
      ];
    } else if (activeModule === "umrah") {
      actionItems = [
        {
          id: "pending-umrah",
          label: "Pending Umrah Bookings",
          count: umrahStats.pending,
          href: "/admin/umrah-packages?tab=reservations",
          tone: "warning",
          iconKey: "change",
        },
        {
          id: "pending-umrah-payments",
          label: "Unpaid / Arrival Due",
          count: umrahStats.pendingPayments,
          href: "/admin/payments?module=umrah",
          tone: "info",
          iconKey: "inquiry",
        },
        {
          id: "confirmed-umrah",
          label: "Confirmed Pilgrims",
          count: umrahStats.confirmed,
          href: "/admin/umrah-packages?tab=reservations",
          tone: "error",
          iconKey: "refund",
        },
        {
          id: "cancelled-umrah",
          label: "Cancelled Bookings",
          count: umrahStats.cancelled,
          href: "/admin/umrah-packages?tab=reservations",
          tone: "neutral",
          iconKey: "cancel",
        },
      ];
    } else {
      actionItems = [
        {
          id: "pending-flights",
          label: "Pending Flight Bookings",
          count: flightStats.pending,
          href: "/admin/bookings?tab=flight",
          tone: "error",
          iconKey: "refund",
        },
        {
          id: "pending-visas",
          label: "Open Visa Applications",
          count: visaPending + visaProcessing,
          href: "/admin/visa",
          tone: "warning",
          iconKey: "change",
        },
        {
          id: "pending-cars",
          label: "Pending Car Rentals",
          count: carStats.pending,
          href: "/admin/cars?tab=reservations",
          tone: "info",
          iconKey: "inquiry",
        },
        {
          id: "pending-umrah",
          label: "Pending Umrah Bookings",
          count: umrahStats.pending,
          href: "/admin/umrah-packages?tab=reservations",
          tone: "neutral",
          iconKey: "cancel",
        },
      ];
    }

    // Monthly 12-month series from real DB data
    const monthlyRevenue = Array(12).fill(0);
    const monthlyBookings = Array(12).fill(0);

    for (const b of yearBookings) {
      const t = (b.type || "flight").toLowerCase();
      if (activeModule === "booking-visa" && t !== "flight") continue;
      if (activeModule === "car" && t !== "car") continue;
      if (activeModule === "umrah" && t !== "umrah") continue;

      const m = new Date(b.createdAt).getMonth();
      monthlyBookings[m] += 1;
      if (b.status !== "CANCELLED") {
        monthlyRevenue[m] += Math.round(b.totalAmount || 0);
      }
    }

    if (activeModule === "booking-visa" || activeModule === "all") {
      for (const v of yearVisas) {
        const m = new Date(v.createdAt).getMonth();
        monthlyBookings[m] += 1;
      }
    }

    // Top 5 breakdown per module directly from PostgreSQL
    const topGrouped = new Map<
      string,
      { label: string; subtitle: string; count: number; total: number; currency: string }
    >();

    for (const b of scopedBookings) {
      const key = `${b.origin}->${b.destination}`;
      const existing = topGrouped.get(key) || {
        label:
          activeModule === "all" || activeModule === "booking-visa"
            ? `${b.origin} ➔ ${b.destination}`
            : b.destination,
        subtitle:
          activeModule === "all"
            ? `${getModuleLabel(b.type)} • ${b.airline}`
            : b.origin || b.airline,
        count: 0,
        total: 0,
        currency: b.currency || "USD",
      };
      existing.count += 1;
      if (b.status !== "CANCELLED") existing.total += b.totalAmount || 0;
      topGrouped.set(key, existing);
    }

    if (activeModule === "booking-visa") {
      const visaCountries = new Map<string, number>();
      for (const v of visaApplications) {
        visaCountries.set(v.country, (visaCountries.get(v.country) || 0) + 1);
      }
      for (const [country, count] of visaCountries.entries()) {
        topGrouped.set(`visa:${country}`, {
          label: `${country} Visa`,
          subtitle: "Visa Application",
          count,
          total: 0,
          currency: "USD",
        });
      }
    }

    const sortedTop = Array.from(topGrouped.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5);
    const maxTopCount = sortedTop[0]?.[1].count || 1;

    const topItems: DashboardTopItem[] = sortedTop.map(([key, item]) => ({
      id: key,
      label: item.label,
      subtitle: item.subtitle,
      count: item.count,
      maxCount: maxTopCount,
      revenue: item.total > 0 ? formatMoney(item.total, item.currency) : `${item.count} files`,
    }));

    // Status List (reusing AirlineStatus widget cleanly from DB)
    let statusTitle = "Module Live Status";
    let statusItems: DashboardStatusItem[] = [];

    if (activeModule === "booking-visa") {
      statusTitle = "Airlines & Visa Pipeline";
      const airlineCounts = new Map<string, number>();
      for (const b of flightBookings) {
        const name = b.airline || "Flight";
        airlineCounts.set(name, (airlineCounts.get(name) || 0) + 1);
      }
      const airlineRows: DashboardStatusItem[] = Array.from(airlineCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, count]) => ({
          id: `air-${name}`,
          code: name.slice(0, 2).toUpperCase(),
          name,
          subtitle: `${count} flight bookings`,
          statusLabel: "Active",
          statusColor: "success",
        }));

      statusItems = [
        ...airlineRows,
        {
          id: "visa-pending",
          code: "VP",
          name: "Pending / Processing Visas",
          subtitle: `${visaApplications.length} total files`,
          statusLabel: `${visaPending + visaProcessing} Open`,
          statusColor: visaPending + visaProcessing > 0 ? "warning" : "success",
        },
        {
          id: "visa-approved",
          code: "VA",
          name: "Approved Visas",
          subtitle: "Issued visa decisions",
          statusLabel: `${visaApproved} Approved`,
          statusColor: "success",
        },
      ];
    } else if (activeModule === "car") {
      statusTitle = "Live Fleet Vehicles";
      statusItems = carListings.slice(0, 5).map((c) => ({
        id: c.id,
        code: c.category.slice(0, 2).toUpperCase(),
        name: c.name,
        subtitle: `${c.category} • €${c.pricePerDay}/day`,
        statusLabel: c.isActive ? "Active" : "Paused",
        statusColor: c.isActive ? "success" : "warning",
      }));
    } else if (activeModule === "umrah") {
      statusTitle = "Live Umrah Packages";
      statusItems = umrahPackages.slice(0, 5).map((p) => ({
        id: p.id,
        code: p.category.slice(0, 2).toUpperCase(),
        name: p.title,
        subtitle: `${p.category} • €${p.price}`,
        statusLabel: p.isActive ? "Active" : "Paused",
        statusColor: p.isActive ? "success" : "warning",
      }));
    } else {
      statusTitle = "3 Modules Status";
      statusItems = [
        {
          id: "mod-flights",
          code: "FL",
          name: "1. Flight Bookings",
          subtitle: `${flightStats.confirmed} confirmed • ${flightStats.pending} pending`,
          statusLabel: `${flightStats.total} Total`,
          statusColor: flightStats.pending > 0 ? "warning" : "success",
          href: "/admin/booking-visa",
        },
        {
          id: "mod-visa",
          code: "VS",
          name: "1. Visa Applications",
          subtitle: `${visaApproved} approved • ${visaPending + visaProcessing} active`,
          statusLabel: `${visaApplications.length} Total`,
          statusColor: visaPending > 0 ? "warning" : "success",
          href: "/admin/visa",
        },
        {
          id: "mod-car",
          code: "CR",
          name: "2. Rent a Car",
          subtitle: `${activeCarsCount} live vehicles in fleet`,
          statusLabel: `${carStats.total} Bookings`,
          statusColor: carStats.pending > 0 ? "warning" : "success",
          href: "/admin/rent-a-car",
        },
        {
          id: "mod-umrah",
          code: "UM",
          name: "3. Umrah Packages",
          subtitle: `${activeUmrahCount} active Umrah packages`,
          statusLabel: `${umrahStats.total} Bookings`,
          statusColor: umrahStats.pending > 0 ? "warning" : "success",
          href: "/admin/umrah",
        },
      ];
    }

    // Recent 5 bookings for scoped module
    const recentBookings: DashboardRecentBooking[] = scopedBookings.slice(0, 5).map((b) => {
      const lead = b.passengers?.[0];
      const passengerName = lead
        ? `${lead.firstName} ${lead.lastName}`.trim()
        : b.user?.name || "Customer";
      return {
        id: b.id,
        pnr: b.pnr,
        passengerName,
        routeCode: `${b.origin} ➔ ${b.destination}`,
        airline:
          activeModule === "all"
            ? `${getModuleLabel(b.type)} • ${b.airline}`
            : b.airline,
        amount: formatMoney(b.totalAmount, b.currency),
        status: formatBookingStatus(b.status),
      };
    });

    const recentVisas: DashboardRecentVisa[] =
      activeModule === "all" || activeModule === "booking-visa"
        ? visaApplications.slice(0, 5).map((v) => ({
            id: v.id,
            applicationNo: v.applicationNo,
            applicantName: `${v.firstName} ${v.surname}`.trim(),
            country: v.country,
            visaType: v.visaType,
            visaPlan: v.visaPlan,
            status: v.status,
          }))
        : [];

    const responsePayload = {
        revenue: allStats.displayRevenue,
        bookings: allStats.total,
        activeTravelers: activeTravelersCount || Math.max(0, allStats.total),
        activeRoutes: activeRoutesCount,
        module: activeModule,
        rangeLabel,
        cards,
        actionItems,
        monthlySeries: {
          revenue: monthlyRevenue,
          bookings: monthlyBookings,
          subtitle:
            activeModule === "booking-visa"
              ? "Booking & Visa monthly performance"
              : activeModule === "car"
              ? "Rent a Car monthly performance"
              : activeModule === "umrah"
              ? "Umrah packages monthly performance"
              : "Combined monthly performance across all modules",
        },
        topSection: {
          title:
            activeModule === "booking-visa"
              ? "Top Routes & Visas"
              : activeModule === "car"
              ? "Top Booked Vehicles"
              : activeModule === "umrah"
              ? "Top Umrah Packages"
              : "Top Performing Services",
          subtitle: `Live database ranking (${rangeLabel})`,
          badgeLabel: rangeLabel,
          items: topItems,
        },
        statusSection: {
          title: statusTitle,
          items: statusItems,
        },
        recentSection: {
          title:
            activeModule === "booking-visa"
              ? "Recent Booking & Visa Activity"
              : activeModule === "car"
              ? "Recent Car Rental Bookings"
              : activeModule === "umrah"
              ? "Recent Umrah Bookings"
              : "Recent Bookings Across Modules",
          subtitle:
            activeModule === "all"
              ? "Latest 5 customer bookings across Booking & Visa, Rent a Car & Umrah."
              : "Latest 5 live reservations for this module.",
          bookings: recentBookings,
          visas: recentVisas,
        },
    };

    setCachedData(cacheKey, responsePayload, 120);

    return NextResponse.json({
      success: true,
      data: responsePayload,
    });
  } catch (error) {
    console.error("Failed to fetch dashboard stats from DB:", error);
    return NextResponse.json({
      success: true,
      data: {
        revenue: 0,
        bookings: 0,
        activeTravelers: 0,
        activeRoutes: 0,
        module: "all",
        rangeLabel: "All Time",
        cards: [],
        actionItems: [],
        monthlySeries: { revenue: Array(12).fill(0), bookings: Array(12).fill(0), subtitle: "" },
        topSection: { title: "Top Services", subtitle: "No data", badgeLabel: "All Time", items: [] },
        statusSection: { title: "Status", items: [] },
        recentSection: { title: "Recent Bookings", subtitle: "", bookings: [], visas: [] },
      },
    });
  }
}
