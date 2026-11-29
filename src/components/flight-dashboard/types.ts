export type DashboardModule = "all" | "booking-visa" | "car" | "umrah";

export interface DashboardMetricCard {
  id: string;
  label: string;
  value: string | number;
  badgeText: string;
  badgeColor: "success" | "warning" | "error" | "info";
  iconKey: "revenue" | "bookings" | "travelers" | "routes";
  href?: string;
}

export interface DashboardActionItem {
  id: string;
  label: string;
  count: number;
  href: string;
  tone: "error" | "warning" | "info" | "neutral";
  iconKey: "refund" | "change" | "inquiry" | "cancel";
}

export interface DashboardTopItem {
  id: string;
  label: string;
  subtitle: string;
  count: number;
  maxCount: number;
  revenue: string;
}

export interface DashboardStatusItem {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  statusLabel: string;
  statusColor: "success" | "warning" | "error" | "info";
  href?: string;
}

export interface DashboardRecentBooking {
  id: string;
  pnr: string;
  passengerName: string;
  routeCode: string;
  airline: string;
  amount: string;
  status: string;
}

export interface DashboardRecentVisa {
  id: string;
  applicationNo: string;
  applicantName: string;
  country: string;
  visaType: string;
  visaPlan: string;
  status: string;
}

export interface DashboardStatsResponse {
  revenue: number;
  bookings: number;
  activeTravelers: number;
  activeRoutes: number;
  module: DashboardModule;
  rangeLabel: string;
  cards: DashboardMetricCard[];
  actionItems: DashboardActionItem[];
  monthlySeries: {
    revenue: number[];
    bookings: number[];
    subtitle: string;
  };
  topSection: {
    title: string;
    subtitle: string;
    badgeLabel: string;
    items: DashboardTopItem[];
  };
  statusSection: {
    title: string;
    items: DashboardStatusItem[];
  };
  recentSection: {
    title: string;
    subtitle: string;
    bookings: DashboardRecentBooking[];
    visas: DashboardRecentVisa[];
  };
}
