"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getClientCache, setClientCache } from "@/lib/client-admin-cache";
import FlightMetrics from "./FlightMetrics";
import RevenueChart from "./RevenueChart";
import AirlineStatus from "./AirlineStatus";
import RecentBookings from "./RecentBookings";
import TopRoutesWidget from "./TopRoutesWidget";
import ActionItemsWidget from "./ActionItemsWidget";
import QuickFlightSearch from "./QuickFlightSearch";
import DateRangeFilter from "./DateRangeFilter";
import type { DashboardModule, DashboardStatsResponse } from "./types";

const MODULE_META: Record<
  DashboardModule,
  { tabLabel: string; title: string; subtitle: string }
> = {
  all: {
    tabLabel: "All Modules",
    title: "Operations Dashboard",
    subtitle: "Overview of Booking & Visa, Rent a Car, and Umrah modules.",
  },
  "booking-visa": {
    tabLabel: "Booking & Visa",
    title: "Booking & Visa Dashboard",
    subtitle: "Flight ticket bookings, visa applications, routes, and travelers.",
  },
  car: {
    tabLabel: "Rent a Car",
    title: "Rent a Car Dashboard",
    subtitle: "Vehicle rental bookings, fleet availability, and rental revenue.",
  },
  umrah: {
    tabLabel: "Umrah",
    title: "Umrah Dashboard",
    subtitle: "Umrah pilgrimage bookings, live packages, and confirmations.",
  },
};

const RANGE_MAP: Record<string, string> = {
  "All Time": "all",
  Today: "today",
  "Last 7 Days": "7d",
  "This Month": "month",
  "This Year": "year",
};

const VALID_MODULES: DashboardModule[] = ["all", "booking-visa", "car", "umrah"];

function ModuleQuerySync({
  onModuleParam,
}: {
  onModuleParam: (mod: DashboardModule) => void;
}) {
  const searchParams = useSearchParams();
  const raw = (searchParams.get("module") || "all") as DashboardModule;
  const resolved: DashboardModule = VALID_MODULES.includes(raw) ? raw : "all";
  useEffect(() => {
    onModuleParam(resolved);
  }, [resolved, onModuleParam]);
  return null;
}

export default function ModuleDashboardShell({
  fixedModule,
}: {
  fixedModule?: DashboardModule;
} = {}) {
  const router = useRouter();
  const resolvedModule: DashboardModule = fixedModule ?? "all";

  const [activeModule, setActiveModule] = useState<DashboardModule>(resolvedModule);
  const [rangeLabel, setRangeLabel] = useState<string>("All Time");
  const [stats, setStats] = useState<DashboardStatsResponse | null>(() =>
    getClientCache<DashboardStatsResponse>(
      `stats:${resolvedModule}:${RANGE_MAP["All Time"]}`
    )
  );

  useEffect(() => {
    if (fixedModule) {
      setActiveModule(fixedModule);
    }
  }, [fixedModule]);

  const loadStats = useCallback(async (mod: DashboardModule, rangeText: string) => {
    const rangeKey = RANGE_MAP[rangeText] || "all";
    const cacheKey = `stats:${mod}:${rangeKey}`;
    const cached = getClientCache<DashboardStatsResponse>(cacheKey);
    if (cached) {
      setStats(cached);
    }
    try {
      const res = await fetch(
        `/api/admin/dashboard/stats?module=${encodeURIComponent(mod)}&range=${encodeURIComponent(rangeKey)}`
      );
      const json = await res.json();
      if (json?.success && json?.data) {
        setStats(json.data);
        setClientCache(cacheKey, json.data);

        // Pre-warm the other module dashboards in background so switching modules is 0ms
        if (rangeKey === "all") {
          const others = VALID_MODULES.filter(
            (m) => m !== mod && !getClientCache(`stats:${m}:all`)
          );
          if (others.length > 0) {
            setTimeout(() => {
              others.forEach((otherMod) => {
                fetch(`/api/admin/dashboard/stats?module=${otherMod}&range=all`)
                  .then((r) => r.json())
                  .then((d) => {
                    if (d?.success && d?.data) {
                      setClientCache(`stats:${otherMod}:all`, d.data);
                    }
                  })
                  .catch(() => {});
              });
            }, 250);
          }
        }
      }
    } catch (err) {
      console.error("Failed to load module dashboard stats", err);
    }
  }, []);

  useEffect(() => {
    loadStats(activeModule, rangeLabel);
  }, [activeModule, rangeLabel, loadStats]);

  const handleModuleSwitch = (nextMod: DashboardModule) => {
    setActiveModule(nextMod);
    const targetUrl =
      nextMod === "all"
        ? "/admin"
        : nextMod === "booking-visa"
        ? "/admin/booking-visa"
        : nextMod === "car"
        ? "/admin/rent-a-car"
        : "/admin/umrah";
    router.push(targetUrl);
  };

  const meta = MODULE_META[activeModule];

  return (
    <div className="grid grid-cols-12 gap-4 md:gap-6">
      {!fixedModule && (
        <Suspense fallback={null}>
          <ModuleQuerySync onModuleParam={setActiveModule} />
        </Suspense>
      )}
      {/* Dashboard Header with Date Filter */}
      <div className="col-span-12 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">
            {meta.title}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {meta.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!fixedModule && (
            <div className="inline-flex flex-wrap items-center rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900 shrink-0 gap-1">
              {VALID_MODULES.map((modKey) => (
                <button
                  key={modKey}
                  type="button"
                  onClick={() => handleModuleSwitch(modKey)}
                  className={`inline-flex items-center justify-center rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-200 cursor-pointer ${
                    activeModule === modKey
                      ? "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
                      : "text-gray-500 hover:text-gray-800 dark:text-gray-400"
                  }`}
                >
                  {MODULE_META[modKey].tabLabel}
                </button>
              ))}
            </div>
          )}

          <DateRangeFilter
            value={rangeLabel}
            onFilterChange={(nextLabel) => setRangeLabel(nextLabel)}
          />
        </div>
      </div>

      {/* Top Metric Cards (Reused FlightMetrics) */}
      <div className="col-span-12">
        <FlightMetrics cards={stats?.cards ?? []} />
      </div>

      {/* Action Required Widget (Reused ActionItemsWidget) */}
      <div className="col-span-12">
        <ActionItemsWidget items={stats?.actionItems ?? []} />
      </div>

      {/* Quick Flight Lookup (Shown for All & Booking & Visa) */}
      {(activeModule === "all" || activeModule === "booking-visa") && (
        <div className="col-span-12">
          <QuickFlightSearch />
        </div>
      )}

      {/* Revenue Chart + Top Performing Services side by side */}
      <div className="col-span-12 xl:col-span-8">
        <RevenueChart
          revenueData={stats?.monthlySeries?.revenue}
          bookingsData={stats?.monthlySeries?.bookings}
          subtitle={stats?.monthlySeries?.subtitle}
        />
      </div>
      <div className="col-span-12 xl:col-span-4">
        <TopRoutesWidget
          title={stats?.topSection?.title}
          subtitle={stats?.topSection?.subtitle}
          badgeLabel={stats?.topSection?.badgeLabel}
          items={stats?.topSection?.items ?? []}
        />
      </div>

      {/* Status Widget + Recent Records Table */}
      <div className="col-span-12 xl:col-span-4">
        <AirlineStatus
          title={stats?.statusSection?.title}
          items={stats?.statusSection?.items ?? []}
        />
      </div>
      <div className="col-span-12 xl:col-span-8">
        <RecentBookings
          title={stats?.recentSection?.title}
          subtitle={stats?.recentSection?.subtitle}
          bookings={stats?.recentSection?.bookings ?? []}
          visas={stats?.recentSection?.visas ?? []}
        />
      </div>
    </div>
  );
}
