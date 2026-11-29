"use client";
import type { DashboardTopItem } from "./types";

const BAR_COLORS = [
  "bg-brand-500",
  "bg-purple-500",
  "bg-indigo-500",
  "bg-success-500",
  "bg-warning-500",
];

export default function TopRoutesWidget({
  title = "Top Performing Services",
  subtitle = "Most booked items in this timeframe",
  badgeLabel = "All Time",
  items = [],
}: {
  title?: string;
  subtitle?: string;
  badgeLabel?: string;
  items?: DashboardTopItem[];
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] sm:p-6 h-full">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {title}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {subtitle}
          </p>
        </div>
        <span className="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
          {badgeLabel}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
          No database bookings found for this module yet.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((item, index) => {
            const percentage = Math.max(8, Math.round((item.count / Math.max(1, item.maxCount)) * 100));
            const colorClass = BAR_COLORS[index % BAR_COLORS.length];
            return (
              <div key={item.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-gray-800 dark:text-white/90 truncate block">
                        {item.label}
                      </span>
                      <span className="text-xs text-gray-400 dark:text-gray-500 truncate block">
                        {item.subtitle}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-sm font-semibold text-gray-800 dark:text-white/90">
                      {item.count.toLocaleString()}
                    </span>
                    <span className="text-xs text-gray-400 dark:text-gray-500">{item.revenue}</span>
                  </div>
                </div>
                {/* Progress Bar */}
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className={`h-full rounded-full ${colorClass} transition-all duration-700`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
