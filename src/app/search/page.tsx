"use client";

export const dynamic = "force-dynamic";

import React, { useEffect, useState, useCallback, useMemo, Suspense, Fragment } from "react";
import Link from "next/link";
import dynamicImport from "next/dynamic";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Plane,
  ArrowRight,
  AlertCircle,
  ChevronDown,
  Share2,
  Heart,
  Search,
  Loader2,
  Menu,
  MapPin,
} from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCurrency } from "@/context/currency-context";
import type { FlightOffer, FlightSearchResponse, TravelClass, Currency } from "@/types/flight";
import { AIRLINE_NAMES, AIRLINE_LOGO_FALLBACKS } from "@/types/flight";
import { FilterSidebar, getDefaultFilters } from "@/components/flight/filter-sidebar";
import type { FilterState } from "@/components/flight/filter-sidebar";
import { FlightSkeleton } from "@/components/flight/flight-skeleton";
import { DatePriceStrip } from "@/components/flight/date-price-strip";
import type { FareTier } from "@/components/flight/fare-tier-modal";
import { getAirportCountry } from "@/lib/data/airportsData";
import { ModifySearchBar } from "@/components/flight/modify-search-bar";

const FlightDetailsModal = dynamicImport(
  () => import("@/components/flight/flight-details-modal").then((m) => m.FlightDetailsModal),
  { ssr: false }
);
const ShareItineraryModal = dynamicImport(
  () => import("@/components/flight/share-itinerary-modal").then((m) => m.ShareItineraryModal),
  { ssr: false }
);
const FareTierModal = dynamicImport(
  () => import("@/components/flight/fare-tier-modal").then((m) => m.FareTierModal),
  { ssr: false }
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseDuration(iso: string): string {
  // PT7H30M → "7h 30m"
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return iso;
  const h = match[1] ? `${match[1]}h` : "";
  const m = match[2] ? `${match[2]}m` : "";
  return [h, m].filter(Boolean).join(" ");
}

function isoToMins(iso: string): number {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return 0;
  return (parseInt(match[1] ?? "0") * 60) + parseInt(match[2] ?? "0");
}

function totalMins(offer: FlightOffer): number {
  return offer.itineraries.reduce((sum, it) => sum + isoToMins(it.duration), 0);
}

function minsToLabel(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// ─── Sort tab bar ─────────────────────────────────────────────────────────────

type SortKey = "best" | "cheapest" | "quickest";
type OtherSort = "dep_asc" | "dep_desc" | "arr_asc" | "arr_desc" | "price_desc";

const OTHER_SORT_OPTIONS: { label: string; value: OtherSort }[] = [
  { label: "Earliest take-off", value: "dep_asc"   },
  { label: "Latest take-off",   value: "dep_desc"  },
  { label: "Earliest landing",  value: "arr_asc"   },
  { label: "Latest landing",    value: "arr_desc"  },
  { label: "Highest price",     value: "price_desc" },
];

const COUNTRY_CODE_TO_NAMES: Record<string, string[]> = {
  IN: ["India"],
  AE: ["United Arab Emirates", "UAE"],
  QA: ["Qatar"],
  TR: ["Turkey", "Türkiye"],
  SA: ["Saudi Arabia"],
  PK: ["Pakistan"],
  EG: ["Egypt"],
  OM: ["Oman"],
};

function SortTabBar({
  offers, carriers, sortKey, onSort,
}: {
  offers: FlightOffer[];
  carriers: Record<string, string>;
  sortKey: SortKey | OtherSort;
  onSort: (key: SortKey | OtherSort) => void;
}) {
  const { formatPrice } = useCurrency();
  const [dropOpen, setDropOpen] = useState(false);

  const cheapest = useMemo(() => {
    if (!offers.length) return null;
    const o = offers.reduce((a, b) => parseFloat(a.price.total) < parseFloat(b.price.total) ? a : b);
    return { price: formatPrice(parseFloat(o.price.total)), dur: minsToLabel(totalMins(o)) };
  }, [offers, formatPrice]);

  const quickest = useMemo(() => {
    if (!offers.length) return null;
    const o = offers.reduce((a, b) => totalMins(a) < totalMins(b) ? a : b);
    return { price: formatPrice(parseFloat(o.price.total)), dur: minsToLabel(totalMins(o)) };
  }, [offers, formatPrice]);

  const best = useMemo(() => {
    if (!offers.length) return null;
    const score = (o: FlightOffer) => parseFloat(o.price.total) * 0.6 + totalMins(o) * 0.4;
    const o = offers.reduce((a, b) => score(a) < score(b) ? a : b);
    return { price: formatPrice(parseFloat(o.price.total)), dur: minsToLabel(totalMins(o)) };
  }, [offers, formatPrice]);

  const TABS: { key: SortKey; label: string; stats: { price: string; dur: string } | null }[] = [
    { key: "cheapest", label: "Cheapest", stats: cheapest },
    { key: "best",     label: "Best",     stats: best     },
    { key: "quickest", label: "Quickest", stats: quickest },
  ];

  const isOther = !(["cheapest", "best", "quickest"] as string[]).includes(sortKey);
  const otherLabel = OTHER_SORT_OPTIONS.find(o => o.value === sortKey)?.label;

  return (
    <div className="relative flex items-stretch bg-card rounded-2xl border border-border shadow-card mb-4 z-20 overflow-visible">
      {TABS.map((tab, i) => {
        const active = sortKey === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onSort(tab.key)}
            className={`relative flex-1 flex flex-col items-center justify-center py-2 sm:py-3 px-1 sm:px-2 text-center transition-colors border-b-2 ${
              i === 0 ? "rounded-l-2xl" : ""
            } ${
              active
                ? "border-primary bg-primary/5"
                : "border-transparent hover:bg-muted/50"
            } ${i > 0 ? "border-l border-l-border" : ""}`}
          >
            <span className={`text-[11px] sm:text-[13px] font-semibold whitespace-nowrap leading-tight ${active ? "text-primary" : "text-foreground"}`}>
              {tab.label}
            </span>
            {tab.stats ? (
              <span className={`text-[10px] sm:text-xs font-medium mt-0.5 whitespace-nowrap leading-tight ${active ? "text-primary" : "text-muted-foreground"}`}>
                <span className="font-semibold">{tab.stats.price}</span> · {tab.stats.dur}
              </span>
            ) : (
              <span className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 font-medium leading-tight">—</span>
            )}
          </button>
        );
      })}

      {/* Other sort dropdown */}
      <div className="relative border-l border-border rounded-r-2xl">
        <button
          type="button"
          onClick={() => setDropOpen((v) => !v)}
          className={`h-full flex flex-col items-center justify-center py-2 sm:py-3 px-2 sm:px-4 min-w-[70px] sm:min-w-[100px] transition-colors border-b-2 rounded-r-2xl ${
            isOther
              ? "border-primary bg-primary/5 text-primary"
              : "border-transparent text-muted-foreground hover:bg-muted/50"
          }`}
        >
          <span className={`flex items-center gap-1 text-[11px] sm:text-[13px] font-semibold whitespace-nowrap leading-tight ${isOther ? "text-primary" : "text-foreground"}`}>
            {isOther ? "Sorted" : "Other sort"}
            <ChevronDown className={`h-3 w-3 sm:h-3.5 sm:w-3.5 transition-transform ${dropOpen ? "rotate-180 text-primary" : "text-muted-foreground"}`} />
          </span>
          <span className={`text-[10px] sm:text-xs font-medium mt-0.5 whitespace-nowrap max-w-[70px] sm:max-w-[100px] truncate leading-tight ${isOther ? "text-primary font-semibold" : "text-muted-foreground"}`}>
            {isOther && otherLabel ? otherLabel : "Times & Price"}
          </span>
        </button>

        {dropOpen && (
          <>
            {/* Backdrop */}
            <div className="fixed inset-0 z-40 bg-black/5" onClick={() => setDropOpen(false)} />

            {/* Dropdown Menu */}
            <div className="absolute right-0 top-full mt-2 w-56 sm:w-60 bg-popover text-popover-foreground rounded-2xl shadow-2xl border border-border z-50 p-1.5 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1.5 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Departure Time
              </div>
              {(["dep_asc", "dep_desc"] as OtherSort[]).map((val) => {
                const opt = OTHER_SORT_OPTIONS.find((o) => o.value === val)!;
                const isSelected = sortKey === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      onSort(val);
                      setDropOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition-colors ${
                      isSelected
                        ? "bg-primary/10 text-primary font-bold"
                        : "hover:bg-muted text-foreground"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <span className="text-primary font-bold">✓</span>}
                  </button>
                );
              })}

              <div className="h-px bg-border my-1" />

              <div className="px-3 py-1.5 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Arrival Time
              </div>
              {(["arr_asc", "arr_desc"] as OtherSort[]).map((val) => {
                const opt = OTHER_SORT_OPTIONS.find((o) => o.value === val)!;
                const isSelected = sortKey === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      onSort(val);
                      setDropOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition-colors ${
                      isSelected
                        ? "bg-primary/10 text-primary font-bold"
                        : "hover:bg-muted text-foreground"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {isSelected && <span className="text-primary font-bold">✓</span>}
                  </button>
                );
              })}

              <div className="h-px bg-border my-1" />

              <div className="px-3 py-1.5 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                Price Sorting
              </div>
              <button
                type="button"
                onClick={() => {
                  onSort("price_desc");
                  setDropOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition-colors ${
                  sortKey === "price_desc"
                    ? "bg-primary/10 text-primary font-bold"
                    : "hover:bg-muted text-foreground"
                }`}
              >
                <span>Highest price</span>
                {sortKey === "price_desc" && <span className="text-primary font-bold">✓</span>}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Airline logo with fallback ─────────────────────────────────────────────

const LOCAL_LOGOS: Record<string, string> = {
  "9P": "/airlines/9P.jpg",
  PF:   "/airlines/PF.png",
};

function AirlineLogo({ code, className = "" }: { code: string; className?: string }) {
  const urls = [
    LOCAL_LOGOS[code],
    `https://assets.duffel.com/img/airlines/for-light-background/full-color-logo/${code}.svg`,
    AIRLINE_LOGO_FALLBACKS[code],
  ].filter(Boolean) as string[];

  const [idx, setIdx]       = useState(0);
  const [failed, setFailed] = useState(false);

  const name     = AIRLINE_NAMES[code] ?? code;
  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  function handleError() {
    if (idx + 1 < urls.length) setIdx(idx + 1);
    else setFailed(true);
  }

  if (failed) {
    return (
      <div className={`bg-primary/10 rounded flex items-center justify-center shrink-0 ${className || "h-5 w-7 sm:w-9"}`}>
        <span className="text-[10px] sm:text-xs font-bold text-primary tracking-wide">{initials}</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-center shrink-0 overflow-hidden ${className || "h-5 w-7 sm:w-9"}`}>
      <img src={urls[idx]} alt={name} className="h-full w-full object-contain" onError={handleError} />
    </div>
  );
}

// ─── Flight Card ──────────────────────────────────────────────────────────────

function LegRow({
  leg, legIndex, totalLegs, carriers,
}: {
  leg: FlightOffer["itineraries"][0];
  legIndex: number;
  totalLegs: number;
  carriers: Record<string, string>;
}) {
  const dep     = leg.segments[0];
  const arr     = leg.segments[leg.segments.length - 1];
  const stops   = leg.segments.length - 1;
  const airline = carriers[dep.carrierCode] ?? AIRLINE_NAMES[dep.carrierCode] ?? dep.carrierCode;
  const isMulti = totalLegs > 2;
  const label   = isMulti
    ? `Flight ${legIndex + 1} · ${dep.departure.iataCode} → ${arr.arrival.iataCode}`
    : totalLegs === 1
    ? "Outbound"
    : legIndex === 0
    ? "Outbound"
    : "Inbound";

  // Overnight: arrival on different calendar day than departure
  const depDay = new Date(dep.departure.at).toDateString();
  const arrDay = new Date(arr.arrival.at).toDateString();
  const nightOffset = Math.round(
    (new Date(arr.arrival.at).getTime() - new Date(dep.departure.at).getTime()) / (1000 * 60 * 60 * 24)
  );
  const isOvernight = arrDay !== depDay;

  // Layover durations between segments
  const layovers = leg.segments.slice(0, -1).map((seg, i) => {
    const nextSeg = leg.segments[i + 1];
    const layoverMins = Math.round(
      (new Date(nextSeg.departure.at).getTime() - new Date(seg.arrival.at).getTime()) / 60000
    );
    return { code: seg.arrival.iataCode, mins: layoverMins };
  });

  return (
    <div className={`relative ${legIndex > 0 ? "mt-1" : ""}`}>
      {/* Leg header: "Fri 18 Sept · Outbound" with pushpin */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <p className="text-[11px] sm:text-xs font-semibold text-slate-400 tracking-wide">
          <span className="text-slate-500">{formatDate(dep.departure.at)}</span>
          <span className="mx-1.5 text-slate-300">·</span>
          <span className="capitalize">{label}</span>
        </p>
        <MapPin className="h-3.5 w-3.5 text-primary opacity-60" />
      </div>

      {/* Flight Main Row */}
      <div className="flex items-start justify-between gap-3 sm:gap-6">

        {/* Departure block */}
        <div className="shrink-0 text-left min-w-[55px] sm:min-w-[70px]">
          <p className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-none tabular-nums">
            {formatTime(dep.departure.at)}
          </p>
          <p className="text-xs font-semibold text-slate-500 tracking-wider mt-1">
            {dep.departure.iataCode}
          </p>
        </div>

        {/* Center: Duration + Airline + Path */}
        <div className="flex-1 flex flex-col items-center justify-center px-1 min-w-0">

          {/* Duration & Logo Row */}
          <div className="flex items-center justify-center gap-2 mb-2 relative">
            <span className="relative z-10 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] sm:text-xs font-semibold whitespace-nowrap tabular-nums shrink-0">
              {parseDuration(leg.duration)}
            </span>
            <div className="h-5 w-7 sm:w-9 flex items-center justify-center shrink-0 overflow-hidden relative z-0">
              <AirlineLogo code={dep.carrierCode} className="h-5 w-7 sm:w-9" />
            </div>
          </div>

          {/* Visual Flight Path */}
          <div className="w-full flex items-center px-0.5">
            <div className="h-[6px] w-[6px] rounded-full border-2 border-slate-300 bg-white shrink-0" />
            <div className="flex-1 h-[1.5px] bg-slate-200 relative">
              {stops > 0 && layovers.map((lv, idx) => (
                <div
                  key={idx}
                  className="absolute top-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white"
                  style={{ left: `${((idx + 1) / (stops + 1)) * 100}%`, transform: `translate(-50%, -50%)` }}
                  title={`${lv.code} (${minsToLabel(lv.mins)})`}
                />
              ))}
            </div>
            <div className="h-[6px] w-[6px] rounded-full border-2 border-slate-300 bg-white shrink-0" />
          </div>

          {/* Direct or Stops Label */}
          {stops === 0 ? (
            <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] sm:text-xs font-bold border border-emerald-200/60">
              Direct Flight
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[10px] sm:text-xs font-bold border border-amber-200/60">
              {stops} {stops === 1 ? "Stop" : "Stops"} {layovers.length > 0 ? `(${layovers.map(l => l.code).join(", ")})` : ""}
            </span>
          )}
        </div>

        {/* Arrival block */}
        <div className="shrink-0 text-right min-w-[55px] sm:min-w-[70px]">
          <div className="flex items-start justify-end gap-0.5">
            <p className={`text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-none tabular-nums ${isOvernight ? "border-b border-dashed border-slate-300 pb-0.5" : ""}`}>
              {formatTime(arr.arrival.at)}
            </p>
            {isOvernight && (
              <span className="text-[10px] font-bold text-primary leading-none mt-0.5">
                +{nightOffset}
              </span>
            )}
          </div>
          <p className="text-xs font-semibold text-slate-500 tracking-wider mt-1">
            {arr.arrival.iataCode}
          </p>
        </div>

      </div>

      {/* Layover info for multi-stop */}
      {stops > 0 && (
        <div className="flex items-center gap-2 mt-2 ml-[55px] sm:ml-[70px]">
          {layovers.map((lv, idx) => (
            <span key={idx} className="inline-flex items-center text-[10px] text-slate-400 font-medium">
              <span className="h-1 w-1 rounded-full bg-amber-400 mr-1" />
              {minsToLabel(lv.mins)} in {lv.code}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}


function NightsBadge({ nights, city }: { nights: number; city: string }) {
  if (nights <= 0) return null;
  return (
    <div className="relative flex items-center justify-center my-3">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-dashed border-slate-200" />
      </div>
      <span className="relative z-10 inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 text-slate-600 text-[11px] font-normal px-3 py-1 rounded-full shadow-2xs">
        {nights} nights in {city}
      </span>
    </div>
  );
}

// ─── Baggage Popover Content ──────────────────────────────────────────────────

function BaggagePopoverContent({ offer }: { offer: FlightOffer }) {
  const baggage = offer.baggageAllowance;
  const qty     = baggage?.quantity ?? 0;
  const weight  = baggage?.weight;
  const unit    = (baggage?.weightUnit ?? "KG").toUpperCase();
  
  const checkedIncluded = qty > 0 || (weight ?? 0) > 0;
  const checkedDetail = checkedIncluded
    ? (weight ? `${qty > 0 ? `${qty}× ` : ""}${weight} ${unit}` : `${qty} bag${qty > 1 ? "s" : ""}`)
    : null;

  const ITEMS = [
    { d: "M20.583 2.25a.806.806 0 0 1 1.167 0 .806.806 0 0 1 0 1.167l-4.907 4.906h.008l-1.149 1.141L3.417 21.75c-.25.333-.834.333-1.167 0a.806.806 0 0 1 0-1.167l1.809-1.808c-.177-.327-.259-.692-.259-1.129 0-.692.353-7.091.42-7.448.093-.468.285-.828.641-1.18.28-.285.656-.517 1-.62.089-.029.521-.06.97-.077l.056-.002c.56-.017.75-.022.849-.12a.4.4 0 0 0 .085-.147c.053-.39.31-1.078.59-1.487.187-.268.576-.673.856-.88.408-.309.856-.509 1.429-.637.18-.04.432-.056.856-.044 1.113.031 1.72.108 2.225.36.7.356 1.309.977 1.649 1.685q.059.121.108.25zm-8.753 8.754H7c-.417 0-.667.25-.667.667 0 .416.334.666.667.666h.137c.167 0 .334.167.334.417v.833c0 .417.124.667.666.667.582 0 .667-.254.667-.667.006-.587 0-.833 0-.833 0-.25.167-.417.417-.417h1.275zM9.364 8.078q.035.038.07.071l.048.05c.085.108.53.105 1.363.1l.556-.002h.809q.44.001.79.007c.604.007 1.001.012 1.158-.045a2 2 0 0 1-.048-.165c-.163-.663-.694-1.65-2.558-1.65-.996 0-1.873.597-2.17 1.57zM15.785 11.004l2.421-2.405c.197.114.386.258.544.419.356.352.552.716.64 1.18.064.36.42 6.788.42 7.448 0 .693-.204 1.201-.66 1.662-.324.324-.62.504-1.028.616-.255.07-.402.08-1.311.08H15.79V20H14.5l.001.004H9.123V20H7.832v.004H6.723l7.72-7.667H16.5c.334 0 .667-.25.667-.666a.657.657 0 0 0-.667-.667z", label: "Personal item", detail: "Under-seat bag", included: true },
    { d: "M14.91 9.083c-.25 0-.417-.166-.417-.416v-4.5c0-.25.167-.417.417-.417.583 0 .833-.417.833-.917S15.493 2 14.91 2H9.077c-.584 0-.834.417-.834.833 0 .417.25.834.75.834q.5.125.5.5v4.416c0 .25-.166.417-.416.417h-.834c-1.166.083-2.083 1-2.083 2.083v8c0 1 .667 1.834 1.667 2 .083 0 .166.167.166.25 0 .5.334.667.834.667s.833-.167.833-.667a.18.18 0 0 1 .167-.166h4.166a.18.18 0 0 1 .167.166c0 .5.333.667.833.667s.834-.167.834-.667c0-.083.25-.25.333-.25 1-.166 1.667-1.083 1.667-2v-8c0-1.083-.75-2-1.917-2zm0 4.25h-3.5c-.25 0-.417.167-.417.417v.833c0 .334-.25.667-.666.667s-.667-.25-.667-.667v-.833c0-.25-.167-.417-.333-.417h-.25a.657.657 0 0 1-.667-.666c0-.417.25-.667.667-.667h5.833c.333 0 .667.25.667.667a.657.657 0 0 1-.667.666m-2.5-9.666c.25 0 .417.166.417.416V8.58c0 .25-.167.417-.417.417h-.833c-.25 0-.417-.167-.417-.417V4.083c0-.25.167-.416.417-.416z", label: "Cabin bag", detail: "7-10 kg carry-on", included: true },
    { d: "M15.91 5.333c-1.417 0-1.417-.166-1.417-.416v-.75c0-.25.167-.417.417-.417.583 0 .833-.417.833-.917S15.494 2 14.91 2H9.077c-.584 0-.834.417-.834.833 0 .417.25.834.75.834q.5.125.5.5v.666c0 .25-.166.417-.416.417H6.243c-1.166.083-2.083 1-2.083 2.083v11.75c0 1 .667 1.834 1.667 2 .083 0 .166.167.166.25 0 .5.334.667.834.667s.833-.167.833-.667a.18.18 0 0 1 .167-.166h8.166a.18.18 0 0 1 .167.166c0 .5.334.667.834.667s.833-.167.833-.667c0-.083.25-.25.333-.25 1-.166 1.667-1.083 1.667-2V7.333c0-1.083-.75-2-1.917-2zM15.6 8.75a.75.75 0 0 1 1.5 0v8.5a.75.75 0 0 1-1.5 0zm-4.3 0a.75.75 0 0 1 1.5 0v8.5a.75.75 0 0 1-1.5 0zM7.75 8a.75.75 0 0 1 .75.75v8.5a.75.75 0 0 1-1.5 0v-8.5A.75.75 0 0 1 7.75 8m3.41-3.917c0-.25.167-.416.417-.416h.833c.25 0 .417.166.417.416v.747c0 .25-.167.417-.417.417h-.833c-.25 0-.417-.167-.417-.417z", label: "Checked bag", detail: checkedDetail, included: checkedIncluded },
  ];

  return (
    <div className="p-4 w-[330px] sm:w-[350px]">
      <p className="text-sm font-bold text-slate-900">Baggage breakdown</p>
      <p className="text-[11px] text-slate-400 mt-0.5 mb-3.5">Included per passenger &bull; based on airline fare rules</p>
      <div className="space-y-3">
        {ITEMS.map((item, i) => (
          <div key={i} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <svg className="h-4 w-4 shrink-0 fill-current text-slate-500" viewBox="0 0 24 24"><path d={item.d} /></svg>
              <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">{item.label}</span>
              {item.detail && <span className="text-[11px] text-slate-400 whitespace-nowrap">({item.detail})</span>}
            </div>
            <div className="flex items-center gap-1 shrink-0 ml-auto whitespace-nowrap">
              {item.included ? (
                <>
                  <svg className="h-3.5 w-3.5 shrink-0 fill-current text-emerald-500" viewBox="0 0 24 24"><path d="M6.445 12.668a.9.9 0 1 0-1.302 1.242l3.572 3.745a.9.9 0 0 0 1.335-.036l8.591-10.037a.9.9 0 0 0-1.367-1.17l-7.598 8.876a.48.48 0 0 1-.712.02z" /></svg>
                  <span className="text-xs text-emerald-700 font-semibold">Included</span>
                </>
              ) : (
                <>
                  <svg className="h-3.5 w-3.5 shrink-0 fill-current text-slate-400" viewBox="0 0 24 24"><path d="M17.656 6.333a.9.9 0 0 1 0 1.273l-4.046 4.052a.48.48 0 0 0 0 .678l4.047 4.053a.9.9 0 0 1 .08 1.18l-.081.092a.9.9 0 0 1-1.273 0l-4.044-4.05a.48.48 0 0 0-.68 0l-4.042 4.05a.9.9 0 1 1-1.274-1.273l4.047-4.052a.48.48 0 0 0 0-.678L6.343 7.606a.9.9 0 0 1-.08-1.18l.081-.093a.9.9 0 0 1 1.273.001l4.043 4.049a.48.48 0 0 0 .679 0l4.044-4.049a.9.9 0 0 1 1.273 0" /></svg>
                  <span className="text-xs text-slate-400 font-medium">Not included</span>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function FlightCard({
  offer, carriers, onSelect,
}: {
  offer: FlightOffer;
  carriers: Record<string, string>;
  onSelect: (offer: FlightOffer) => void;
}) {
  const { formatPrice } = useCurrency();
  const [saved, setSaved]         = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const price  = parseFloat(offer.price.total);

  const checkedBagQty = offer.baggageAllowance?.quantity ?? (offer.baggageAllowance?.weight ? 1 : 0);

  const shareUrl = typeof window !== "undefined"
    ? `${window.location.origin}/itinerary/${offer.id}`
    : `https://amdglobal.com/itinerary/${offer.id}`;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 group/card">

      {/* ── Two-column wrapper: Segments left, Price/Actions right ── */}
      <div className="flex flex-col md:flex-row">

        {/* ══ LEFT COLUMN: Flight segments ══ */}
        <div className="flex-1 p-4 sm:p-5 md:border-r md:border-slate-100">
          {offer.itineraries.map((leg, i) => {
            const prevLeg = i > 0 ? offer.itineraries[i - 1] : null;
            let nightsBetween = 0;
            let destCity = "";
            if (prevLeg) {
              const arrTime = new Date(prevLeg.segments[prevLeg.segments.length - 1].arrival.at).getTime();
              const depTime = new Date(leg.segments[0].departure.at).getTime();
              nightsBetween = Math.max(1, Math.round((depTime - arrTime) / (1000 * 60 * 60 * 24)));
              destCity = AIRLINE_NAMES[prevLeg.segments[prevLeg.segments.length - 1].arrival.iataCode] ?? prevLeg.segments[prevLeg.segments.length - 1].arrival.iataCode;
            }

            return (
              <Fragment key={i}>
                {nightsBetween > 0 && (
                  <NightsBadge nights={nightsBetween} city={destCity} />
                )}
                <LegRow leg={leg} legIndex={i} totalLegs={offer.itineraries.length} carriers={carriers} />
              </Fragment>
            );
          })}

          {/* ── Bottom: Baggage pills ── */}
          <div className="flex items-center pt-3 mt-3 border-t border-dashed border-slate-100">
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100/90 hover:bg-primary/10 hover:text-primary transition-all cursor-pointer border border-slate-200/80 shadow-2xs"
                >
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <svg className="h-3.5 w-3.5 text-slate-600 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M20.583 2.25a.806.806 0 0 1 1.167 0 .806.806 0 0 1 0 1.167l-4.907 4.906h.008l-1.149 1.141L3.417 21.75c-.25.333-.834.333-1.167 0a.806.806 0 0 1 0-1.167l1.809-1.808c-.177-.327-.259-.692-.259-1.129 0-.692.353-7.091.42-7.448.093-.468.285-.828.641-1.18.28-.285.656-.517 1-.62.089-.029.521-.06.97-.077l.056-.002c.56-.017.75-.022.849-.12a.4.4 0 0 0 .085-.147c.053-.39.31-1.078.59-1.487.187-.268.576-.673.856-.88.408-.309.856-.509 1.429-.637.18-.04.432-.056.856-.044 1.113.031 1.72.108 2.225.36.7.356 1.309.977 1.649 1.685q.059.121.108.25zm-8.753 8.754H7c-.417 0-.667.25-.667.667 0 .416.334.666.666.666h.137c.167 0 .334.167.334.417v.833c0 .417.124.667.666.667.582 0 .667-.254.667-.667.006-.587 0-.833 0-.833 0-.25.167-.417.417-.417h1.275z" />
                    </svg>
                    <span className="text-[11px] font-bold">Cabin Bag</span>
                  </span>
                  <span className="h-3 w-px bg-slate-300" />
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <svg className="h-3.5 w-3.5 text-slate-600 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M15.91 5.333c-1.417 0-1.417-.166-1.417-.416v-.75c0-.25.167-.417.417-.417.583 0 .833-.417.833-.917S15.494 2 14.91 2H9.077c-.584 0-.834.417-.834.833 0 .417.25.834.75.834q.5.125.5.5v.666c0 .25-.166.417-.416.417H6.243c-1.166.083-2.083 1-2.083 2.083v11.75c0 1 .667 1.834 1.667 2 .083 0 .166.167.166.25 0 .5.334.667.834.667s.833-.167.833-.667a.18.18 0 0 1 .167-.166h8.166a.18.18 0 0 1 .167.166c0 .5.334.667.834.667s.833-.167.833-.667c0-.083.25-.25.333-.25 1-.166 1.667-1.083 1.667-2V7.333c0-1.083-.75-2-1.917-2z" />
                    </svg>
                    <span className="text-[11px] font-bold">{checkedBagQty > 0 ? `${checkedBagQty}× Checked Bag` : "No Checked Bag"}</span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400 ml-0.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" onClick={(e) => e.stopPropagation()}>
                <BaggagePopoverContent offer={offer} />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* ══ RIGHT COLUMN: Share/Heart, Price, Select ══ */}
        <div className="flex flex-col items-stretch justify-between p-4 sm:p-5 md:w-[180px] lg:w-[200px] md:shrink-0 border-t md:border-t-0 border-slate-100 gap-3 md:gap-0">

          {/* Share + Heart (top-right on desktop, left on mobile) */}
          <div className="flex items-center justify-between md:justify-end w-full md:mb-auto">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setShareOpen(true); }}
                className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                title="Share flight"
              >
                <Share2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setSaved((v) => !v); }}
                className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors"
                title="Save flight"
              >
                <Heart
                  className={`h-4 w-4 transition-colors ${
                    saved ? "fill-rose-500 text-rose-500" : "text-slate-400 hover:text-slate-600"
                  }`}
                />
              </button>
            </div>

            {/* Mobile price */}
            <div className="md:hidden text-right">
              <p className="text-xl font-bold text-slate-900 tracking-tight leading-none tabular-nums">
                {formatPrice(price)}
              </p>
            </div>
          </div>

          {/* Price (center on desktop) */}
          <div className="hidden md:block text-center md:my-auto w-full">
            <p className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-none tabular-nums text-center">
              {formatPrice(price)}
            </p>
          </div>

          {/* Select Button (100% width on desktop and mobile) */}
          <div className="w-full md:mt-auto">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onSelect(offer); }}
              className="w-full flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold tracking-wide transition-all shadow-sm shadow-primary/20 active:scale-[0.97] cursor-pointer"
            >
              <span>Select</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

      </div>

      {shareOpen && (
        <ShareItineraryModal
          url={shareUrl}
          title={`Flight from ${offer.itineraries[0].segments[0].departure.iataCode} to ${offer.itineraries[0].segments[offer.itineraries[0].segments.length - 1].arrival.iataCode}`}
          onClose={(e?: React.MouseEvent) => { e?.stopPropagation(); setShareOpen(false); }}
        />
      )}

    </div>
  );
}


// ─── Page ─────────────────────────────────────────────────────────────────────

function SearchContent() {
  const searchParams = useSearchParams();
  const router       = useRouter();

  // Memoize all search params as a stable string to prevent infinite re-fetch
  const from        = searchParams.get("from") ?? "";
  const to          = searchParams.get("to") ?? "";
  const dept        = searchParams.get("dept") ?? "";
  const ret         = searchParams.get("ret") ?? undefined;
  const passengers  = parseInt(searchParams.get("passengers") ?? "1", 10);
  const adults      = parseInt(searchParams.get("adults") ?? String(passengers), 10);
  const children    = parseInt(searchParams.get("children") ?? "0", 10);
  const infants     = parseInt(searchParams.get("infants") ?? "0", 10);
  const travelClass = (searchParams.get("class") ?? "ECONOMY") as TravelClass;
  const tripType    = (searchParams.get("tripType") ?? "one-way") as "one-way" | "round-trip" | "multi-city";
  const currency    = "USD" as Currency;

  // Memoize parsedLegs so its reference is stable across renders
  const parsedLegs = useMemo(() => {
    const legsParam = searchParams.get("legs");
    if (!legsParam) return null;
    try {
      const raw = JSON.parse(legsParam);
      return (raw as { from: string; to: string; date?: string; dept?: string; departureDate?: string }[]).map((l) => ({
        from: l.from,
        to:   l.to,
        date: l.date ?? l.dept ?? l.departureDate ?? "",
      }));
    } catch { return null; }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.get("legs")]);

  const [results, setResults]     = useState<FlightOffer[]>([]);
  const [carriers, setCarriers]   = useState<Record<string, string>>({});
  const [airportCountries, setAirportCountries] = useState<Record<string, string>>({});
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [fromCache, setFromCache] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [failedLegs, setFailedLegs] = useState<string[]>([]);
  const initialSort = (searchParams.get("sort") as SortKey | OtherSort) || "cheapest";
  const [sortKey, setSortKey]     = useState<SortKey | OtherSort>(initialSort);
  const [displayCount, setDisplayCount] = useState(30);
  const initialBags = parseInt(searchParams.get("bags") ?? searchParams.get("checkedBags") ?? "0", 10);
  const [filters, setFilters]           = useState<FilterState>(() => ({
    ...getDefaultFilters(9999),
    checkedBags: initialBags,
  }));
  const [selectedFlight, setSelectedFlight] = useState<FlightOffer | null>(null);
  const [fareTierOffer, setFareTierOffer]   = useState<FlightOffer | null>(null);

  // Reset display count when results or filters change
  useEffect(() => {
    setDisplayCount(30);
  }, [filters, sortKey, results.length]);

  function handleSelectFlight(offer: FlightOffer) {
    setFareTierOffer(offer);
  }

  function handleFareTierConfirm(tier: FareTier, finalPrice: number, upgradedOffer?: FlightOffer) {
    if (!fareTierOffer) return;
    const urlParams = new URLSearchParams(window.location.search);
    const paxCount = parseInt(urlParams.get("passengers") ?? "1", 10);
    const adtCount = parseInt(urlParams.get("adults") ?? String(paxCount), 10);
    const chdCount = parseInt(urlParams.get("children") ?? "0", 10);
    const infCount = parseInt(urlParams.get("infants") ?? "0", 10);
    const chosenOffer = upgradedOffer || fareTierOffer;
    sessionStorage.setItem("amd_checkout_offer", JSON.stringify({
      offer:         chosenOffer,
      carriers,
      fareClass:     tier.label,
      selectedPrice: finalPrice,
      passengers:    paxCount,
      adults:        adtCount,
      children:      chdCount,
      infants:       infCount,
    }));
    setFareTierOffer(null);
    router.push("/checkout");
  }

  function applySort(arr: FlightOffer[], key: SortKey | OtherSort, cars: Record<string, string>): FlightOffer[] {
    const a = [...arr];
    switch (key) {
      case "cheapest":
        return a.sort((x, y) => {
          const diff = parseFloat(x.price.total) - parseFloat(y.price.total);
          if (diff !== 0) return diff;
          return totalMins(x) - totalMins(y);
        });
      case "quickest":
        return a.sort((x, y) => totalMins(x) - totalMins(y));
      case "best": {
        const prices    = a.map(o => parseFloat(o.price.total));
        const durations = a.map(o => totalMins(o));
        const minP = Math.min(...prices),  maxP = Math.max(...prices);
        const minD = Math.min(...durations), maxD = Math.max(...durations);
        const rP = maxP - minP || 1, rD = maxD - minD || 1;
        return a.sort((x, y) => {
          const sX = ((parseFloat(x.price.total) - minP) / rP) * 0.6 + ((totalMins(x) - minD) / rD) * 0.4;
          const sY = ((parseFloat(y.price.total) - minP) / rP) * 0.6 + ((totalMins(y) - minD) / rD) * 0.4;
          return sX - sY;
        });
      }
      case "price_desc":
        return a.sort((x, y) => parseFloat(y.price.total) - parseFloat(x.price.total));
      case "dep_asc":
        return a.sort((x, y) => new Date(x.itineraries[0].segments[0].departure.at).getTime() - new Date(y.itineraries[0].segments[0].departure.at).getTime());
      case "dep_desc":
        return a.sort((x, y) => new Date(y.itineraries[0].segments[0].departure.at).getTime() - new Date(x.itineraries[0].segments[0].departure.at).getTime());
      case "arr_asc": {
        return a.sort((x, y) => {
          const lx = x.itineraries[0].segments, ly = y.itineraries[0].segments;
          return new Date(lx[lx.length-1].arrival.at).getTime() - new Date(ly[ly.length-1].arrival.at).getTime();
        });
      }
      case "arr_desc": {
        return a.sort((x, y) => {
          const lx = x.itineraries[0].segments, ly = y.itineraries[0].segments;
          return new Date(ly[ly.length-1].arrival.at).getTime() - new Date(lx[lx.length-1].arrival.at).getTime();
        });
      }
      default: return a;
    }
  }

  const [sortedResults, setSortedResults] = useState<FlightOffer[]>([]);

  // Derive filtered list from sorted results
  const filteredResults = useMemo(() => {
    return sortedResults.filter((offer) => {

      const price = parseFloat(offer.price.total);
      const outbound = offer.itineraries[0];
      const ret      = offer.itineraries[1];

      // Stops
      const maxStops = offer.itineraries.reduce((max, it) => Math.max(max, it.segments.length - 1), 0);
      if (filters.stops === "direct" && maxStops > 0) return false;
      if (filters.stops === "1stop"  && maxStops > 1) return false;
      if (filters.stops === "2stop"  && maxStops > 2) return false;

      // Price
      if (price < filters.minPrice || price > filters.maxPrice) return false;

      // Airlines
      if (filters.selectedAirlines.size > 0) {
        if (filters.selectedAirlines.has("__NONE__")) return false;
        const offerCarriers = offer.validatingAirlineCodes ?? [outbound.segments[0].carrierCode];
        const hasMatch = offerCarriers.some((c) => filters.selectedAirlines.has(c));
        if (!hasMatch) return false;
      }

      // Overnight stopovers (prohibit if user unchecks allowOvernightStop)
      if (!filters.allowOvernightStop) {
        const hasOvernightStop = offer.itineraries.some((itin) => {
          return itin.segments.slice(0, -1).some((seg, idx) => {
            const nextSeg = itin.segments[idx + 1];
            const arrDate = new Date(seg.arrival.at).toDateString();
            const nextDepDate = new Date(nextSeg.departure.at).toDateString();
            return arrDate !== nextDepDate;
          });
        });
        if (hasOvernightStop) return false;
      }

      // Outbound departure time
      const outDepAt  = new Date(outbound.segments[0].departure.at);
      const outDepMin = outDepAt.getHours() * 60 + outDepAt.getMinutes();
      if (outDepMin < filters.outDepFrom || outDepMin > filters.outDepTo) return false;

      // Outbound arrival time
      const outLastSeg = outbound.segments[outbound.segments.length - 1];
      const outArrAt   = new Date(outLastSeg.arrival.at);
      const outArrMin  = outArrAt.getHours() * 60 + outArrAt.getMinutes();
      if (outArrMin < filters.outArrFrom || outArrMin > filters.outArrTo) return false;

      // Return times (only if return leg exists)
      if (ret) {
        const retDepAt  = new Date(ret.segments[0].departure.at);
        const retDepMin = retDepAt.getHours() * 60 + retDepAt.getMinutes();
        if (retDepMin < filters.retDepFrom || retDepMin > filters.retDepTo) return false;

        const retLastSeg = ret.segments[ret.segments.length - 1];
        const retArrAt   = new Date(retLastSeg.arrival.at);
        const retArrMin  = retArrAt.getHours() * 60 + retArrAt.getMinutes();
        if (retArrMin < filters.retArrFrom || retArrMin > filters.retArrTo) return false;
      }

      // Total flight duration — skip for multi-city (multiple legs naturally exceed single-flight limit)
      if (offer.itineraries.length === 1) {
        const totalFlightMins = offer.itineraries.reduce((sum, it) => {
          const m = it.duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
          return sum + (parseInt(m?.[1] ?? "0") * 60) + parseInt(m?.[2] ?? "0");
        }, 0);
        if (totalFlightMins > filters.maxFlightDuration) return false;
      }

      // Max layover duration (between connecting segments)
      if (filters.maxLayoverDuration < 24 * 60) {
        const exceedsLayover = offer.itineraries.some((itin) => {
          return itin.segments.slice(0, -1).some((seg, idx) => {
            const nextSeg = itin.segments[idx + 1];
            const seg1Arr = new Date(seg.arrival.at).getTime();
            const seg2Dep = new Date(nextSeg.departure.at).getTime();
            const layoverMins = Math.round((seg2Dep - seg1Arr) / 60000);
            return layoverMins > filters.maxLayoverDuration;
          });
        });
        if (exceedsLayover) return false;
      }

      // Excluded transit / layover countries
      if (filters.excludedCountries.size > 0) {
        const hasExcludedCountry = offer.itineraries.some((itin) => {
          return itin.segments.slice(0, -1).some((seg) => {
            const layoverIata = seg.arrival.iataCode;
            const country = airportCountries[layoverIata] ?? getAirportCountry(layoverIata);
            if (!country) return false;
            for (const code of filters.excludedCountries) {
              const names = COUNTRY_CODE_TO_NAMES[code] ?? [];
              if (names.some((n) => country.toLowerCase().includes(n.toLowerCase()))) {
                return true;
              }
            }
            return false;
          });
        });
        if (hasExcludedCountry) return false;
      }

      // Days of week (outbound departure day)
      if (filters.activeDays.size > 0) {
        const depDay = new Date(outbound.segments[0].departure.at).getDay();
        if (!filters.activeDays.has(depDay)) return false;
      }

      // Baggage filter (Checked Bags)
      if (filters.checkedBags > 0) {
        const checkedQty = offer.baggageAllowance?.quantity ?? (offer.baggageAllowance?.weight ? 1 : 0);
        if (checkedQty < filters.checkedBags) return false;
      }

      // Baggage filter (Cabin Bags)
      if (filters.cabinBags > 0) {
        const cabinQty = 1; // Standard commercial flights include 1 cabin bag
        if (cabinQty < filters.cabinBags) return false;
      }

      return true;
    });
  }, [sortedResults, filters, airportCountries]);

  // Derive available airlines + absolute max price from raw results
  const availableAirlines = useMemo(() => {
    const seen = new Map<string, string>();
    results.forEach((o) => {
      const codes = o.validatingAirlineCodes?.length
        ? o.validatingAirlineCodes
        : [o.itineraries[0].segments[0].carrierCode];
      codes.forEach((code) => {
        if (!seen.has(code)) seen.set(code, carriers[code] ?? AIRLINE_NAMES[code] ?? code);
      });
    });
    return Array.from(seen.entries()).map(([code, name]) => ({ code, name }));
  }, [results, carriers]);

  const absoluteMaxPrice = useMemo(() => {
    if (!results.length) return 9999;
    return Math.ceil(Math.max(...results.map((o) => parseFloat(o.price.total))));
  }, [results]);

  const absoluteMinPrice = useMemo(() => {
    if (!results.length) return 0;
    return Math.floor(Math.min(...results.map((o) => parseFloat(o.price.total))));
  }, [results]);

  // Reset filters when new results arrive
  useEffect(() => {
    setFilters(getDefaultFilters(absoluteMaxPrice, absoluteMinPrice));
  }, [absoluteMaxPrice, absoluteMinPrice]);

  // Re-sort whenever sortKey changes
  useEffect(() => {
    setSortedResults(applySort(results, sortKey, carriers));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortKey, results, carriers]);

  function handleSort(key: SortKey | OtherSort) {
    setSortKey(key);
    setSortedResults(applySort(results, key, carriers));
  }

const fetchFlights = useCallback(async () => {
    const isMultiCity = tripType === "multi-city";

    if (isMultiCity) {
      if (!parsedLegs || parsedLegs.length === 0 || parsedLegs.some((l) => !l.from || !l.to || !l.date)) {
        setError("Missing multi-city search parameters. Please go back and try again.");
        setLoading(false);
        return;
      }
    } else if (!from || !to || !dept) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setResults([]);
    setSortedResults([]);
    setError(null);
    setIsSyncing(true);

    const basePayload = {
      tripType,
      origin:        isMultiCity ? parsedLegs![0].from : from,
      destination:   isMultiCity ? parsedLegs![parsedLegs!.length - 1].to : to,
      departureDate: isMultiCity ? parsedLegs![0].date : dept,
      returnDate:    ret,
      passengers,
      adults,
      children,
      infants,
      travelClass,
      currency,
      ...(isMultiCity && {
        legs: parsedLegs!.map((l) => ({
          origin:        l.from,
          destination:   l.to,
          departureDate: l.date,
        })),
      }),
    };

    // Live Amadeus GDS Search (Skeleton displays while querying)
    try {
      const res = await fetch("/api/flights/search", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(basePayload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const errMsg = body?.error ?? `Search failed (${res.status})`;
        if (errMsg.toLowerCase().includes("hasn't returned any results") || errMsg.toLowerCase().includes("no results")) {
          setResults([]);
          setLoading(false);
          setIsSyncing(false);
          return;
        }
        throw new Error(errMsg);
      }

      const data: FlightSearchResponse & { cached?: boolean; failedLegs?: string[] } = await res.json();
      const fetched = data.data ?? [];
      setResults(fetched);
      setCarriers(data.dictionaries?.carriers ?? {});
      setAirportCountries(data.dictionaries?.airportCountries ?? {});
      setFromCache(data.cached === true);
      setFailedLegs(data.failedLegs ?? []);
      setSortedResults(applySort(fetched, sortKey, data.dictionaries?.carriers ?? {}));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
      setIsSyncing(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to, dept, ret, passengers, adults, children, infants, travelClass, tripType, parsedLegs]);

  useEffect(() => {
    fetchFlights();
  }, [fetchFlights]);

  // Dynamic page title
  useEffect(() => {
    const origin = tripType === "multi-city" && parsedLegs
      ? parsedLegs.map(l => l.from).join(" → ") + " → " + parsedLegs[parsedLegs.length - 1].to
      : from && to ? `${from} → ${to}` : null;
    document.title = origin ? `${origin} · Flights · AMD Global` : "Flight Search · AMD Global";
    return () => { document.title = "AMD Global Travel"; };
  }, [from, to, tripType, parsedLegs]);

  // (scroll pinning removed — compact bar is always in header)

  return (
    <>
    {/* ── Header Bar — fixed at top on mobile (Kiwi navbar + search bar), centered in desktop header ── */}
    <div className="fixed top-0 left-0 right-0 z-50 pointer-events-none md:h-16 flex flex-col md:flex-row md:items-center md:justify-center md:px-4 bg-white md:bg-transparent border-b border-slate-200/80 md:border-b-0 shadow-xs md:shadow-none">
      <div className="pointer-events-auto w-full md:max-w-md">
        <ModifySearchBar compact />
      </div>
    </div>

    <main className="min-h-screen bg-background pt-[115px] sm:pt-20 md:pt-16">
      {/* ── Top progress bar ── */}
      {loading ? (
        <div className="fixed top-[115px] sm:top-20 md:top-16 left-0 right-0 z-40 h-[3px] bg-slate-100 overflow-hidden">
          <div className="h-full bg-primary shadow-[0_0_10px_hsl(var(--primary)/0.8),0_0_5px_hsl(var(--primary)/0.5)] animate-[progress-fill_2.5s_ease-out_forwards]" />
        </div>
      ) : (
        <div className="fixed top-[115px] sm:top-20 md:top-16 left-0 right-0 z-40 h-[3px] bg-transparent overflow-hidden pointer-events-none">
          <div className="h-full bg-primary shadow-[0_0_10px_hsl(var(--primary)/0.8),0_0_5px_hsl(var(--primary)/0.5)] animate-[progress-complete_0.4s_ease-out_forwards]" />
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 py-6">

        {/* ── 2-Column Layout ── */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">

          {/* ── Left: Filter Sidebar ── */}
          <aside className="w-full lg:w-72 xl:w-80 shrink-0">
            <FilterSidebar
              availableAirlines={availableAirlines}
              absoluteMaxPrice={absoluteMaxPrice}
              absoluteMinPrice={absoluteMinPrice}
              filters={filters}
              onChange={setFilters}
            />
          </aside>

          {/* ── Right: Sort Bar + Flight Cards ── */}
          <section className="flex-1 w-full min-w-0">

            {/* Loading */}
            {loading && (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <FlightSkeleton key={i} />
                ))}
              </div>
            )}

            {/* Error */}
            {!loading && error && (
              <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
                <div className="h-12 w-12 rounded-full bg-destructive/10 flex items-center justify-center">
                  <AlertCircle className="h-6 w-6 text-destructive" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Search failed</p>
                  <p className="text-sm text-muted-foreground mt-1">{error}</p>
                </div>
                <button
                  onClick={fetchFlights}
                  className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:brightness-110 transition-all"
                >
                  Try again
                </button>
              </div>
            )}

            {/* No results from API */}
            {!loading && !error && results.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
                <Plane className="h-10 w-10 text-muted-foreground/40" />
                <p className="font-semibold text-foreground">No flights found</p>
                <p className="text-sm text-muted-foreground">Try different dates or a nearby airport.</p>
              </div>
            )}

            {/* Results */}
            {!loading && !error && results.length > 0 && (
              <>
                <div className="flex items-center gap-3 mb-3">
                  <p className="text-sm text-muted-foreground">
                    {filteredResults.length} of {results.length} flight{results.length > 1 ? "s" : ""}
                  </p>
                  {isSyncing ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 animate-pulse">
                      <Loader2 className="h-3 w-3 animate-spin shrink-0 text-amber-600" />
                      <span>Searching live flights...</span>
                    </span>
                  ) : fromCache ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary/15 px-2.5 py-0.5 text-[11px] font-semibold text-secondary">
                      Instant · cached result
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      ✓ Live Verified Flights
                    </span>
                  )}
                </div>

                {/* Failed legs warning */}
                {failedLegs.length > 0 && (
                  <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-4">
                    <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-amber-800">Some legs unavailable</p>
                      <p className="text-xs text-amber-600 mt-0.5">
                        No flights found for: <span className="font-medium">{failedLegs.join(", ")}</span>. Results shown for available legs only.
                      </p>
                    </div>
                  </div>
                )}

                {/* ── Date price strip — hidden on mobile ── */}
                {tripType !== "multi-city" && (
                  <div className="hidden sm:block">
                    <DatePriceStrip
                      origin={from}
                      destination={to}
                      selectedDate={dept}
                      returnDate={ret}
                      passengers={passengers}
                      travelClass={travelClass === "ECONOMY" ? "1" : travelClass === "PREMIUM_ECONOMY" ? "2" : travelClass === "BUSINESS" ? "3" : "4"}
                      onDateSelect={(iso) => {
                        const p = new URLSearchParams(searchParams.toString());
                        p.set("dept", iso);
                        router.push(`/search?${p.toString()}`);
                      }}
                    />
                  </div>
                )}

                {/* Sort tab bar — responsive on all screens */}
                <div className="block mb-3">
                  <SortTabBar offers={filteredResults.length > 0 ? filteredResults : results} carriers={carriers} sortKey={sortKey} onSort={handleSort} />
                </div>

                {/* No results after filtering */}
                {filteredResults.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
                    <Plane className="h-10 w-10 text-muted-foreground/40" />
                    <p className="font-semibold text-foreground">No flights match your filters</p>
                    <p className="text-sm text-muted-foreground">Try adjusting or resetting your filters.</p>
                    <button
                      onClick={() => setFilters(getDefaultFilters(absoluteMaxPrice, absoluteMinPrice))}
                      className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:brightness-110 transition-all"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3">
                      {filteredResults.slice(0, displayCount).map((offer, idx) => (
                        <FlightCard
                          key={`${offer.id}-${idx}`}
                          offer={offer}
                          carriers={carriers}
                          onSelect={handleSelectFlight}
                        />
                      ))}
                    </div>

                    {/* Show More Flights Button */}
                    {displayCount < filteredResults.length && (
                      <div className="pt-6 pb-2 flex flex-col items-center gap-2">
                        <button
                          onClick={() => setDisplayCount((prev) => Math.min(prev + 30, filteredResults.length))}
                          className="px-6 py-2.5 rounded-xl bg-card border border-border shadow-sm text-sm font-semibold text-foreground hover:bg-muted/80 transition-all flex items-center gap-2 group"
                        >
                          <span>Show More Flights (+{Math.min(30, filteredResults.length - displayCount)} more)</span>
                          <ChevronDown className="h-4 w-4 text-muted-foreground group-hover:translate-y-0.5 transition-transform" />
                        </button>
                        <p className="text-xs text-muted-foreground">
                          Showing {Math.min(displayCount, filteredResults.length)} of {filteredResults.length} available flights
                        </p>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </main>

    {/* ── Flight Details Modal ── */}
    {selectedFlight && (
      <FlightDetailsModal
        offer={selectedFlight}
        carriers={carriers}
        onClose={() => setSelectedFlight(null)}
      />
    )}

    {/* ── Fare Tier Modal ── */}
    {fareTierOffer && (
      <FareTierModal
        offer={fareTierOffer}
        carriers={carriers}
        onClose={() => setFareTierOffer(null)}
        onConfirm={handleFareTierConfirm}
      />
    )}
    </>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="container py-8"><FlightSkeleton /></div>}>
      <SearchContent />
    </Suspense>
  );
}

