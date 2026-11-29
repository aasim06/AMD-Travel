"use client";
import React from "react";
import Link from "next/link";
import Badge from "../ui/badge/Badge";
import type { DashboardStatusItem } from "./types";

const CODE_TONES = [
  { iconColor: "text-brand-500", bgColor: "bg-brand-50" },
  { iconColor: "text-warning-500", bgColor: "bg-warning-50" },
  { iconColor: "text-success-500", bgColor: "bg-success-50" },
  { iconColor: "text-error-500", bgColor: "bg-error-50" },
  { iconColor: "text-blue-500", bgColor: "bg-blue-50" },
];

export default function AirlineStatus({
  title = "Module Live Status",
  items = [],
}: {
  title?: string;
  items?: DashboardStatusItem[];
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] sm:p-6 h-full flex flex-col">
      <h3 className="mb-4 text-lg font-semibold text-gray-800 dark:text-white/90">
        {title}
      </h3>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-8 text-sm text-gray-500 dark:text-gray-400">
          No active catalog items found yet.
        </div>
      ) : (
        <div className="flex flex-col gap-4 flex-1 justify-center">
          {items.map((item, idx) => {
            const tone = CODE_TONES[idx % CODE_TONES.length];
            const rowContent = (
              <>
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tone.bgColor} ${tone.iconColor} font-bold text-sm dark:bg-opacity-10`}>
                    {item.code}
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-sm font-medium text-gray-800 dark:text-white/90 truncate">
                      {item.name}
                    </h5>
                    <span className="text-xs text-gray-500 dark:text-gray-400 truncate block">
                      {item.subtitle}
                    </span>
                  </div>
                </div>
                <Badge size="sm" color={item.statusColor}>
                  {item.statusLabel}
                </Badge>
              </>
            );

            return item.href ? (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-center justify-between gap-3 rounded-xl px-2 py-1 -mx-2 hover:bg-gray-50 dark:hover:bg-white/[0.03] transition-colors"
              >
                {rowContent}
              </Link>
            ) : (
              <div key={item.id} className="flex items-center justify-between gap-3">
                {rowContent}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
