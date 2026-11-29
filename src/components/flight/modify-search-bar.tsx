"use client";

import React, { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Plane,
  Users,
  ArrowRight,
  ArrowLeft,
  SlidersHorizontal,
  ChevronDown,
  CalendarDays,
  ArrowLeftRight,
  Search,
  PlaneTakeoff,
  PlaneLanding,
  Minus,
  Plus,
  Trash2,
  Loader2,
  Luggage,
  UserRound,
  Menu,
  Moon,
  Car,
  FileText,
  Check,
  X,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { format, parseISO } from "date-fns";
import type { TravelClass } from "@/types/flight";
import { useCurrency } from "@/context/currency-context";
import { searchAirports } from "@/lib/data/airportsData";
import { useAirportSearch } from "@/hooks/useAirportSearch";

// ─── Modify Search Bar ───────────────────────────────────────────────────────

/** Shadcn-styled airport combobox with Input + floating dropdown */
function AirportCombobox({
  value, onChange, placeholder, label, icon, minWidth = "0",
}: {
  value: string;
  onChange: (code: string, label: string) => void;
  placeholder: string;
  label: string;
  icon: React.ReactNode;
  minWidth?: string;
}) {
  const [query, setQuery]     = useState("");
  const [open, setOpen]       = useState(false);
  const [focused, setFocused] = useState(false);
  const containerRef          = useRef<HTMLDivElement>(null);
  const [dropCoords, setDropCoords] = useState<{ top: number; left: number; width: number } | null>(null);

  useEffect(() => {
    if (!value) { setQuery(""); return; }
    const m = searchAirports(value)[0];
    if (m) setQuery(`${m.city} (${m.code})`);
    else setQuery(value);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const { results, isLoading, error } = useAirportSearch(query);

  const reposition = useCallback(() => {
    if (!containerRef.current) return;
    const r = containerRef.current.getBoundingClientRect();
    setDropCoords({ top: r.bottom + 4, left: r.left, width: r.width });
  }, []);

  useEffect(() => {
    if (!open) { setDropCoords(null); return; }
    reposition();
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [open, reposition]);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0" style={minWidth && minWidth !== "0" ? { minWidth } : undefined}>
      {/* Label */}
      <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1.5">{label}</p>
      {/* Input wrapper */}
      <div className={`flex items-center gap-2.5 h-11 px-3.5 rounded-xl border bg-white transition-all ${
        focused ? "border-primary ring-2 ring-primary/15 shadow-sm" : "border-slate-200 hover:border-slate-300"
      }`}>
        <span className={`shrink-0 transition-colors ${focused ? "text-primary" : "text-slate-400"}`}>{icon}</span>
        <input
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={query}
          placeholder={placeholder}
          onChange={e => { setQuery(e.target.value); setOpen(true); reposition(); }}
          onFocus={() => { setFocused(true); setOpen(true); reposition(); }}
          onBlur={() => setFocused(false)}
          className="flex-1 text-sm font-medium text-slate-800 placeholder:text-slate-400 bg-transparent outline-none min-w-0"
        />
        {query && (
          <button
            type="button"
            onMouseDown={e => { e.preventDefault(); setQuery(""); onChange("", ""); }}
            className="shrink-0 text-slate-300 hover:text-slate-500 transition-colors"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>

      {/* Dropdown — rendered via portal so z-index is always on top */}
      {open && dropCoords && createPortal(
        <div
          id="airport-combobox-portal"
          onMouseDown={(e) => e.stopPropagation()}
          className="fixed z-[99999] w-64 rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xl"
          style={{
            top: dropCoords.top,
            left: dropCoords.left,
            minWidth: dropCoords.width,
            boxShadow: "rgba(0, 0, 0, 0.35) 0px 5px 15px",
          }}
        >
          <div className="py-1.5 overflow-hidden no-scrollbar">
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 px-4 py-3 text-xs text-slate-500 font-medium">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary shrink-0" />
                <span>Searching locations...</span>
              </div>
            ) : error ? (
              <div className="px-4 py-2 text-xs text-rose-500 text-center font-medium">
                {error}
              </div>
            ) : results.length === 0 && query.trim().length >= 2 ? (
              <div className="px-4 py-3 text-xs text-slate-400 text-center">
                No locations found
              </div>
            ) : (
              results.slice(0, 6).map((a, i) => (
                <button
                  key={`${a.code}-${i}`}
                  type="button"
                  onMouseDown={e => {
                    e.preventDefault();
                    onChange(a.code, `${a.city} (${a.code})`);
                    setQuery(`${a.city} (${a.code})`);
                    setOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors group"
                >
                  <div className="h-8 w-8 rounded-lg bg-primary/8 flex items-center justify-center shrink-0">
                    <span className="text-xs font-bold text-primary">{a.code}</span>
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-sm font-semibold text-slate-800 truncate group-hover:text-primary transition-colors">{a.city}</span>
                    <span className="text-[11px] text-slate-400 truncate">{a.name ?? a.country}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0 font-medium">{a.country}</span>
                </button>
              ))
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

/** Unified date range / single picker — one button, one popover, one calendar */
function DateRangePicker({
  dept,
  ret,
  isRound,
  onDeptChange,
  onRetChange,
  hideLabel = false,
}: {
  dept: string;
  ret: string;
  isRound: boolean;
  onDeptChange: (iso: string) => void;
  onRetChange: (iso: string) => void;
  hideLabel?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState<"dept" | "ret">("dept");
  const containerRef = useRef<HTMLDivElement>(null);
  const [dropCoords, setDropCoords] = useState<{ top: number; left: number } | null>(null);

  // Temp state: only committed to parent when user clicks "Done"
  const [tempDept, setTempDept] = useState(dept);
  const [tempRet, setTempRet] = useState(ret);

  // Sync temp state when modal opens
  useEffect(() => {
    if (open) {
      setTempDept(dept);
      setTempRet(ret);
      setPicking("dept");
    }
  }, [open, dept, ret]);

  const deptDate     = dept     ? parseISO(dept)     : undefined;
  const retDate      = ret      ? parseISO(ret)      : undefined;
  const tempDeptDate = tempDept ? parseISO(tempDept) : undefined;
  const tempRetDate  = tempRet  ? parseISO(tempRet)  : undefined;
  const today        = new Date(new Date().setHours(0, 0, 0, 0));

  const isDoneDisabled = isRound ? (!tempDept || !tempRet) : !tempDept;

  const handleDone = useCallback(() => {
    if (isDoneDisabled) return;
    if (tempDept) onDeptChange(tempDept);
    if (isRound && tempRet) onRetChange(tempRet);
    setOpen(false);
  }, [isDoneDisabled, tempDept, tempRet, isRound, onDeptChange, onRetChange]);

  const handleCancel = useCallback(() => {
    setTempDept(dept);
    setTempRet(ret);
    setOpen(false);
  }, [dept, ret]);

  // Position the portal dropdown anchored to the button
  const reposition = useCallback(() => {
    if (!containerRef.current) return;
    const r = containerRef.current.getBoundingClientRect();
    setDropCoords({ top: r.bottom + 6, left: r.left });
  }, []);

  useEffect(() => {
    if (!open) { setDropCoords(null); return; }
    reposition();
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [open, reposition]);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        // also check portal content
        const portal = document.getElementById("date-picker-portal");
        if (portal && portal.contains(e.target as Node)) return;
        handleCancel();
      }
    }
    if (open) {
      document.addEventListener("mousedown", onDown);
      return () => document.removeEventListener("mousedown", onDown);
    }
  }, [open, handleCancel]);

  function handleOpen() {
    setPicking("dept");
    setOpen(v => !v);
  }

  function handleDayClick(day: Date | undefined) {
    if (!day) return;
    const iso = format(day, "yyyy-MM-dd");

    if (!isRound) {
      // One-way: select date in temp state, wait for Done button
      setTempDept(iso);
      return;
    }

    if (picking === "dept") {
      setTempDept(iso);
      if (tempRetDate && day > tempRetDate) {
        setTempRet("");
      }
      setPicking("ret");
    } else {
      // picking === "ret"
      if (tempDeptDate && day < tempDeptDate) {
        setTempDept(iso);
        setTempRet("");
        setPicking("ret");
      } else {
        setTempRet(iso);
        // Date is selected in temp state — no auto-close, only commit on Done button click
      }
    }
  }

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const deptLabel = deptDate ? format(deptDate, "EEE, MMM d") : "Departure";
  const retLabel  = retDate  ? format(retDate,  "EEE, MMM d") : "Return";

  // Custom modifiers for range highlighting
  const modifiers: Record<string, Date | Date[] | { after: Date; before: Date }> = {};
  const modifiersClassNames: Record<string, string> = {};
  const dFrom = tempDeptDate || deptDate;
  const dTo   = isRound ? (tempRetDate || retDate) : undefined;
  if (dFrom && dTo && dFrom <= dTo) {
    modifiers.range_start  = dFrom;
    modifiers.range_end    = dTo;
    modifiers.range_middle = { after: dFrom, before: dTo };
    modifiersClassNames.range_start  = "!bg-primary !text-primary-foreground rounded-lg";
    modifiersClassNames.range_end    = "!bg-primary !text-primary-foreground rounded-lg";
    modifiersClassNames.range_middle = "!bg-primary/10 !text-primary rounded-none";
  } else if (dFrom) {
    modifiers.range_start = dFrom;
    modifiersClassNames.range_start = "!bg-primary !text-primary-foreground rounded-lg";
  }

  const nights = useMemo(() => {
    if (!tempDeptDate || !tempRetDate || tempRetDate < tempDeptDate) return 0;
    const diff = tempRetDate.getTime() - tempDeptDate.getTime();
    return Math.round(diff / (1000 * 60 * 60 * 24));
  }, [tempDeptDate, tempRetDate]);

  const dropdown = open ? createPortal(
    <>
      {/* Backdrop: z-[99998] sits above "Modify journey" modal (z-[9999]) but below calendar portal (z-[99999]) */}
      <div
        className="fixed inset-0 z-[99998] bg-black/30 backdrop-blur-[1px]"
        onClick={handleCancel}
      />

      {/* Calendar Modal / Sheet */}
      <div
        id="date-picker-portal"
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        className={
          isMobile
            ? "fixed left-0 right-0 bottom-0 z-[99999] bg-white rounded-t-3xl shadow-2xl flex flex-col animate-in slide-in-from-bottom duration-300 max-h-[95dvh]"
            : "fixed z-[99999] bg-white rounded-3xl border border-slate-200 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150"
        }
        style={
          isMobile
            ? {}
            : {
                top: dropCoords ? Math.max(16, Math.min(dropCoords.top, window.innerHeight - 490)) : "50%",
                left: dropCoords ? Math.max(16, Math.min(dropCoords.left, window.innerWidth - (isRound ? 620 : 340))) : "50%",
                transform: dropCoords ? undefined : "translate(-50%, -50%)",
                width: isRound ? "min(620px, calc(100vw - 32px))" : "min(340px, calc(100vw - 32px))",
                maxHeight: "min(520px, calc(100vh - 32px))",
              }
        }
      >
        {/* Mobile: Kiwi-style header with date range display */}
        {isMobile && (
          <div className="px-4 pt-4 pb-3 border-b border-slate-100 shrink-0">
            {/* Drag handle */}
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-3" />
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-sm font-bold text-slate-800 font-heading">
                {isRound ? "Select dates" : "Select date"}
              </span>
              <button
                type="button"
                onClick={handleCancel}
                className="h-7 w-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {/* Date range input row */}
            <div className="flex items-center gap-2 p-3 rounded-2xl border border-primary/30 bg-primary/5">
              <CalendarDays className="h-4 w-4 text-primary shrink-0" />
              <div className="flex-1 flex items-center gap-1 min-w-0">
                <button
                  type="button"
                  onClick={() => setPicking("dept")}
                  className={`text-sm font-semibold transition-colors ${picking === "dept" ? "text-primary" : "text-slate-700"}`}
                >
                  {tempDeptDate ? format(tempDeptDate, "EEE d MMM") : "Departure"}
                </button>
                {isRound && (
                  <>
                    <span className="text-slate-300 font-light">–</span>
                    <button
                      type="button"
                      onClick={() => setPicking("ret")}
                      className={`text-sm font-semibold transition-colors ${picking === "ret" ? "text-primary" : tempRetDate ? "text-slate-700" : "text-slate-400"}`}
                    >
                      {tempRetDate ? format(tempRetDate, "EEE d MMM") : "No return"}
                    </button>
                  </>
                )}
              </div>
              {(tempDept || tempRet) && (
                <button
                  type="button"
                  onClick={() => {
                    setTempDept("");
                    setTempRet("");
                    setPicking("dept");
                  }}
                  className="h-6 w-6 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors shrink-0"
                  title="Clear"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            {/* Picking hint */}
            <p className="text-xs text-slate-400 font-medium mt-2 text-center">
              {picking === "dept" ? "Select departure date" : "Select return date"}
            </p>
          </div>
        )}

        {/* Desktop: Hint bar for round-trip or single trip + Close button */}
        {!isMobile && (
          <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2.5 border-b border-slate-100 shrink-0">
            {isRound ? (
              <div className="flex-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPicking("dept")}
                  className={`flex-1 flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${
                    picking === "dept"
                      ? "bg-primary/5 border-primary text-primary shadow-xs"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold tracking-wider opacity-70">Depart</span>
                  <span className="font-bold">{tempDeptDate ? format(tempDeptDate, "EEE, MMM d") : "Select date"}</span>
                </button>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <button
                  type="button"
                  onClick={() => setPicking("ret")}
                  className={`flex-1 flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${
                    picking === "ret"
                      ? "bg-primary/5 border-primary text-primary shadow-xs"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold tracking-wider opacity-70">Return</span>
                  <span className="font-bold">{tempRetDate ? format(tempRetDate, "EEE, MMM d") : "Select date"}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <CalendarDays className="h-4 w-4 text-primary" />
                <span>Select Departure Date</span>
              </div>
            )}
            <button
              type="button"
              onClick={handleCancel}
              className="h-8 w-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
              title="Close calendar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Calendar */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3" style={{ WebkitOverflowScrolling: "touch", overscrollBehavior: "contain" }}>
          <Calendar
            mode="single"
            selected={isRound ? (picking === "dept" ? tempDeptDate : tempRetDate) : tempDeptDate}
            onSelect={handleDayClick}
            disabled={(d) => d < today}
            numberOfMonths={isMobile ? 2 : (isRound ? 2 : 1)}
            modifiers={modifiers}
            modifiersClassNames={modifiersClassNames}
            initialFocus
          />
        </div>

        {/* Footer actions for BOTH Desktop and Mobile */}
        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/80 backdrop-blur-xs flex items-center justify-between gap-3 shrink-0 shadow-[0_-4px_16px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-2 min-w-0">
            {isRound ? (
              <div className="text-xs font-medium text-slate-600 truncate">
                {tempDeptDate && tempRetDate ? (
                  <span>
                    <strong className="text-slate-900 font-semibold">{format(tempDeptDate, "MMM d")}</strong>
                    {" — "}
                    <strong className="text-slate-900 font-semibold">{format(tempRetDate, "MMM d")}</strong>
                    {nights > 0 && (
                      <span className="text-slate-500 ml-1.5 font-normal">
                        ({nights} {nights === 1 ? "night" : "nights"})
                      </span>
                    )}
                  </span>
                ) : tempDeptDate ? (
                  <span>
                    <strong className="text-slate-900 font-semibold">{format(tempDeptDate, "MMM d")}</strong>
                    <span className="text-primary ml-1.5 font-semibold">Select return date</span>
                  </span>
                ) : (
                  <span className="text-slate-400">Select departure date</span>
                )}
              </div>
            ) : (
              <div className="text-xs font-medium text-slate-600 truncate">
                {tempDeptDate ? (
                  <strong className="text-slate-900 font-semibold">{format(tempDeptDate, "EEE, MMM d, yyyy")}</strong>
                ) : (
                  <span className="text-slate-400">Select departure date</span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCancel}
              className="h-10 px-3.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-white hover:border-slate-300 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDone}
              disabled={isDoneDisabled}
              className="h-10 px-5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-sm shadow-primary/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{isRound && tempDept && !tempRet ? "Select return" : "Done"}</span>
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  ) : null;

  return (
    <>
      <div ref={containerRef} className="flex-1 w-full sm:w-auto">
        {!hideLabel && (
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1.5">
            {isRound ? "Departure — Return" : "Departure"}
          </p>
        )}
        <button
          type="button"
          onClick={handleOpen}
          className={`w-full flex items-center gap-2 h-11 px-3.5 rounded-xl border bg-white transition-all text-left overflow-hidden
            ${open ? "border-primary ring-2 ring-primary/15 shadow-sm" : "border-slate-200 hover:border-slate-300"}`}
        >
          <CalendarDays className={`h-4 w-4 shrink-0 transition-colors ${open ? "text-primary" : "text-slate-400"}`} />
          <span className={`text-sm font-medium whitespace-nowrap shrink-0 ${deptDate ? "text-slate-800" : "text-slate-400"}`}>
            {deptLabel}
          </span>
          {isRound && (
            <>
              <ArrowRight className="h-3 w-3 text-slate-300 shrink-0" />
              <span className={`text-sm font-medium whitespace-nowrap shrink-0 ${retDate ? "text-slate-800" : "text-slate-400"}`}>
                {retLabel}
              </span>
            </>
          )}
        </button>
      </div>
      {dropdown}
    </>
  );
}

function SingleDatePicker({
  value,
  onChange,
  label = "Date",
  minDate,
}: {
  value: string;
  onChange: (iso: string) => void;
  label?: string;
  minDate?: string;
}) {
  const [open, setOpen] = useState(false);
  const [tempDate, setTempDate] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dropCoords, setDropCoords] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    if (open) setTempDate(value);
  }, [open, value]);

  const selectedDate = value ? parseISO(value) : undefined;
  const tempParsed = tempDate ? parseISO(tempDate) : undefined;
  const minParsed = minDate ? parseISO(minDate) : new Date(new Date().setHours(0, 0, 0, 0));

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const reposition = useCallback(() => {
    if (!containerRef.current) return;
    const r = containerRef.current.getBoundingClientRect();
    const neededWidth = window.innerWidth < 640 ? 300 : 590;
    const left = Math.max(12, Math.min(r.left, window.innerWidth - neededWidth - 16));
    setDropCoords({ top: r.bottom + 6, left });
  }, []);

  useEffect(() => {
    if (!open) {
      setDropCoords(null);
      return;
    }
    reposition();
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [open, reposition]);

  const handleCancel = useCallback(() => {
    setTempDate(value);
    setOpen(false);
  }, [value]);

  const handleDone = useCallback(() => {
    if (tempDate) onChange(tempDate);
    setOpen(false);
  }, [tempDate, onChange]);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        const target = e.target as HTMLElement;
        if (target.closest("#single-date-picker-portal") || target.closest(".rdp")) return;
        handleCancel();
      }
    }
    if (open) {
      document.addEventListener("mousedown", onDown);
      return () => document.removeEventListener("mousedown", onDown);
    }
  }, [open, handleCancel]);

  const displayLabel = selectedDate ? format(selectedDate, "EEE, MMM d") : "Select date";

  return (
    <div ref={containerRef} className="relative w-full">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1.5">{label}</p>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between gap-2 h-11 px-3.5 rounded-xl border bg-white text-xs font-semibold transition-all cursor-pointer ${
          open ? "border-primary ring-2 ring-primary/15 shadow-sm text-slate-900" : "border-slate-200 text-slate-700 hover:border-slate-300"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 truncate">
          <CalendarDays className={`h-4 w-4 shrink-0 transition-colors ${open ? "text-primary" : "text-slate-400"}`} />
          <span className="truncate font-semibold">{displayLabel}</span>
        </div>
        <ChevronDown className={`h-3.5 w-3.5 text-slate-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && dropCoords && createPortal(
        <>
          <div
            className="fixed inset-0 z-[99998] bg-black/30 backdrop-blur-[1px]"
            onClick={handleCancel}
          />
          <div
            id="single-date-picker-portal"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className={
              isMobile
                ? "fixed left-3 right-3 top-20 z-[99999] max-w-md mx-auto bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 animate-in fade-in-0 zoom-in-95 duration-150"
                : "fixed z-[99999] bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 animate-in fade-in-0 zoom-in-95 duration-150"
            }
            style={
              isMobile
                ? {}
                : {
                    top: Math.max(16, Math.min(dropCoords.top, window.innerHeight - 450)),
                    left: dropCoords.left,
                    minWidth: 580,
                  }
            }
          >
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-primary" />
                <span className="text-xs font-bold text-slate-800 font-heading">{label || "Select flight date"}</span>
              </div>
              <button
                type="button"
                onClick={handleCancel}
                className="h-7 w-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <Calendar
              mode="single"
              selected={tempParsed}
              onSelect={(day) => {
                if (day) {
                  setTempDate(format(day, "yyyy-MM-dd"));
                }
              }}
              numberOfMonths={isMobile ? 1 : 2}
              disabled={(d) => d < minParsed}
              initialFocus
            />
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-600 font-medium truncate">
                {tempParsed ? (
                  <strong className="text-slate-900 font-semibold">{format(tempParsed, "EEE, MMM d, yyyy")}</strong>
                ) : (
                  <span className="text-slate-400">Select a date</span>
                )}
              </span>
              <button
                type="button"
                onClick={handleDone}
                disabled={!tempDate}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold transition-all shadow-sm shadow-primary/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Done</span>
              </button>
            </div>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}

export function ModifySearchBar({ compact = false }: { compact?: boolean }) {
  const searchParams = useSearchParams();
  const router       = useRouter();

  const [fromCode,   setFromCode]   = useState(searchParams.get("from") ?? "");
  const [fromLabel,  setFromLabel]  = useState(searchParams.get("fromLabel") ?? searchParams.get("from") ?? "");
  const [toCode,     setToCode]     = useState(searchParams.get("to") ?? "");
  const [toLabel,    setToLabel]    = useState(searchParams.get("toLabel") ?? searchParams.get("to") ?? "");
  const [dept,       setDept]       = useState(searchParams.get("dept") ?? "");
  const [ret,        setRet]        = useState(searchParams.get("ret") ?? "");
  // Fix #1: bags as proper local state (was just a const from URL)
  const [bags,       setBags]       = useState(parseInt(searchParams.get("bags") ?? searchParams.get("checkedBags") ?? "0", 10));
  const [adults,     setAdults]     = useState(() => parseInt(searchParams.get("adults") ?? searchParams.get("passengers") ?? "1", 10));
  const [children,   setChildren]   = useState(() => parseInt(searchParams.get("children") ?? "0", 10));
  const [infants,    setInfants]    = useState(() => parseInt(searchParams.get("infants") ?? "0", 10));
  const passengers                  = adults + children + infants;

  const updateAdults = (delta: number) => {
    setAdults((prev) => {
      const next = Math.max(1, Math.min(9, prev + delta));
      if (next + children + infants > 9) return prev;
      if (infants > next) setInfants(next);
      return next;
    });
  };

  const updateChildren = (delta: number) => {
    setChildren((prev) => {
      const next = Math.max(0, prev + delta);
      if (adults + next + infants > 9) return prev;
      return next;
    });
  };

  const updateInfants = (delta: number) => {
    setInfants((prev) => {
      const next = Math.max(0, prev + delta);
      if (next > adults) return prev;
      if (adults + children + next > 9) return prev;
      return next;
    });
  };

  const [tripType,   setTripType]   = useState<"one-way" | "round-trip" | "multi-city">(
    (searchParams.get("tripType") ?? "one-way") as "one-way" | "round-trip" | "multi-city"
  );

  // Fix #2: Sync local state when URL changes (e.g. date-price-strip click)
  useEffect(() => {
    setFromCode(searchParams.get("from") ?? "");
    setFromLabel(searchParams.get("fromLabel") ?? searchParams.get("from") ?? "");
    setToCode(searchParams.get("to") ?? "");
    setToLabel(searchParams.get("toLabel") ?? searchParams.get("to") ?? "");
    setDept(searchParams.get("dept") ?? "");
    setRet(searchParams.get("ret") ?? "");
    setAdults(parseInt(searchParams.get("adults") ?? searchParams.get("passengers") ?? "1", 10));
    setChildren(parseInt(searchParams.get("children") ?? "0", 10));
    setInfants(parseInt(searchParams.get("infants") ?? "0", 10));
    setBags(parseInt(searchParams.get("bags") ?? searchParams.get("checkedBags") ?? "0", 10));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);
  const [paxOpen,    setPaxOpen]    = useState(false);
  const [paxCoords, setPaxCoords] = useState<{ top: number; left: number } | null>(null);

  const [multiLegs, setMultiLegs] = useState<Array<{ id: string; from: string; to: string; date: string }>>(() => {
    const legsParam = searchParams.get("legs");
    if (legsParam) {
      try {
        const raw = JSON.parse(legsParam);
        if (Array.isArray(raw) && raw.length >= 2) {
          return raw.map((l: any, i: number) => ({
            id: `leg-${i + 1}`,
            from: l.from || l.origin || "",
            to: l.to || l.destination || "",
            date: l.date || l.dept || l.departureDate || "",
          }));
        }
      } catch {}
    }
    return [
      { id: "leg-1", from: searchParams.get("from") || "LHE", to: searchParams.get("to") || "DXB", date: searchParams.get("dept") || "" },
      { id: "leg-2", from: searchParams.get("to") || "DXB", to: "LHR", date: searchParams.get("ret") || "" },
    ];
  });

  function updateMultiLeg(id: string, patch: Partial<{ from: string; to: string; date: string }>) {
    setMultiLegs((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  function addMultiLeg() {
    if (multiLegs.length >= 5) return;
    const last = multiLegs[multiLegs.length - 1];
    setMultiLegs((prev) => [
      ...prev,
      { id: `leg-${Date.now()}`, from: last?.to || "", to: "", date: "" },
    ]);
  }

  function removeMultiLeg(id: string) {
    if (multiLegs.length <= 2) return;
    setMultiLegs((prev) => prev.filter((l) => l.id !== id));
  }

  // Mobile: bottom-sheet mode; Desktop: positioned popover
  const [isMobilePax, setIsMobilePax] = useState(false);
  useEffect(() => {
    const check = () => setIsMobilePax(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  function openPax(e: React.MouseEvent<HTMLButtonElement>) {
    if (window.innerWidth >= 640) {
      // Desktop: position below the button, clamped to viewport
      const r = e.currentTarget.getBoundingClientRect();
      const popupWidth = 280;
      const left = Math.min(r.left, window.innerWidth - popupWidth - 12);
      setPaxCoords({ top: r.bottom + 6, left });
    } else {
      // Mobile: bottom sheet — coords not needed
      setPaxCoords({ top: 0, left: 0 });
    }
    setPaxOpen(v => !v);
  }

  const isRound = tripType === "round-trip";

  // Fix #6: When switching trip type, clear ret both in state and compact display
  function handleTripTypeChange(t: "one-way" | "round-trip" | "multi-city") {
    setTripType(t);
    if (t !== "round-trip") setRet("");
  }

  const [travelTypeMenuOpen, setTravelTypeMenuOpen] = useState(false);
  const travelTypeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!travelTypeMenuOpen) return;
    function onOutside(e: MouseEvent) {
      if (travelTypeRef.current && !travelTypeRef.current.contains(e.target as Node)) {
        setTravelTypeMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [travelTypeMenuOpen]);

  useEffect(() => {
    if (!paxOpen) return;
    function onDown(e: MouseEvent) {
      const portal = document.getElementById("pax-portal");
      if (portal && portal.contains(e.target as Node)) return;
      if ((e.target as HTMLElement).closest("[data-pax-trigger]")) return;
      setPaxOpen(false);
    }
    const tid = setTimeout(() => {
      document.addEventListener("mousedown", onDown);
    }, 0);
    return () => {
      clearTimeout(tid);
      document.removeEventListener("mousedown", onDown);
    };
  }, [paxOpen]);

  function handleSearch() {
    if (tripType === "multi-city") {
      const valid = multiLegs.every((l) => l.from && l.to && l.date);
      if (!valid) return;
      const p = new URLSearchParams({
        tripType: "multi-city",
        passengers: String(passengers),
        adults:     String(adults),
        children:   String(children),
        infants:    String(infants),
        bags: String(bags), // Fix #3: include bags in URL
        class: searchParams.get("class") ?? "ECONOMY",
        legs: JSON.stringify(multiLegs.map((l) => ({ from: l.from, to: l.to, date: l.date }))),
      });
      router.push(`/search?${p.toString()}`);
      return;
    }

    if (!fromCode || !toCode || !dept) return;
    const p = new URLSearchParams({
      from: fromCode,
      to: toCode,
      fromLabel,
      toLabel,
      dept,
      passengers: String(passengers),
      adults:     String(adults),
      children:   String(children),
      infants:    String(infants),
      bags: String(bags), // Fix #3: include bags in URL
      class: searchParams.get("class") ?? "ECONOMY",
      tripType,
      ...(isRound && ret ? { ret } : {}),
    });
    router.push(`/search?${p.toString()}`);
  }

  const canSearch = !!fromCode && !!toCode && !!dept;

  // ── Compact pill labels ────────────────────────────────────────────────────
  const fromShort  = fromLabel ? fromLabel.replace(/\s*\(.*\)/, "") : "From";
  const toShort    = toLabel   ? toLabel.replace(/\s*\(.*\)/, "")   : "To";
  const deptShort  = dept ? format(parseISO(dept), "MMM d") : "";
  const retShort   = ret  ? format(parseISO(ret),  "MMM d") : "";
  const dateShort  = deptShort
    ? isRound && retShort ? `${deptShort} – ${retShort}` : deptShort
    : "Date";
  const getPaxSummary = () => {
    const parts: string[] = [];
    if (adults > 0) parts.push(`${adults} ${adults === 1 ? "Adult" : "Adults"}`);
    if (children > 0) parts.push(`${children} ${children === 1 ? "Child" : "Children"}`);
    if (infants > 0) parts.push(`${infants} ${infants === 1 ? "Infant" : "Infants"}`);
    if (parts.length > 2) return `${passengers} Travellers`;
    return parts.join(", ") || "1 Adult";
  };
  const paxShort   = getPaxSummary();

  // ── Compact expand state ──────────────────────────────────────────────────
  const [expanded, setExpanded] = useState(false);
  const expandRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!compact || !expanded) return;
    function onDown(e: MouseEvent) {
      const target = e.target as HTMLElement;
      // Don't close if click is inside the expand panel or the compact pill trigger
      if (
        (expandRef.current && expandRef.current.contains(e.target as Node)) ||
        (pillRef.current && pillRef.current.contains(e.target as Node)) ||
        target.closest("#modify-search-modal") ||
        target.closest("#airport-combobox-portal") ||
        target.closest("#single-date-picker-portal") ||
        target.closest("#date-picker-portal") ||
        target.closest("#pax-portal") ||
        target.closest(".rdp") ||
        target.closest("[data-radix-popper-content-wrapper]")
      ) {
        return;
      }
      setExpanded(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [compact, expanded]);

  // ── COMPACT MODE ──────────────────────────────────────────────────────────
  if (compact) {
    return (
      <>
      {/* ── Top navbar — mobile only ── */}
      <div
        className="flex items-center justify-between px-4 bg-white border-b border-slate-100/80 sm:hidden shrink-0"
        style={{
          paddingTop: "max(env(safe-area-inset-top), 14px)",
          paddingBottom: "10px",
        }}
      >
        {/* LEFT: Exact drawer logo (orange icon square with plane/globe SVG + brand text) */}
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2 group shrink-0" aria-label="AMD Global Travel">
            {/* Orange icon square — exact same as drawer LogoMark */}
            <div className="flex items-center justify-center h-8 w-8 rounded-xl bg-primary shadow-xs group-hover:shadow-sm transition-shadow shrink-0">
              <svg viewBox="0 0 36 36" fill="none" className="h-[18px] w-[18px]" aria-hidden>
                <circle cx="18" cy="18" r="10" stroke="white" strokeWidth="1.8" strokeDasharray="4 2.5" opacity="0.5" />
                <path d="M8 20.5l5-2.5 2.5-6 1.5 5.5 4-1.5-1 4.5 5.5-2-3 4.5-14.5 1 0.5-3.5z" fill="white" opacity="0.95" />
                <path d="M10 18.5 Q18 10 26 18.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.4" />
              </svg>
            </div>
            {/* Brand text — exact same as drawer LogoMark */}
            <div className="flex flex-col leading-none">
              <span className="font-heading font-extrabold text-[13px] text-slate-900 tracking-tight">
                AMD<span className="text-primary"> Global</span>
              </span>
              <span className="text-[9px] font-semibold text-slate-400 tracking-widest uppercase">
                Travel
              </span>
            </div>
          </Link>

          {/* Service Selector — Plane icon with interactive dropdown menu */}
          <div ref={travelTypeRef} className="relative">
            <button
              type="button"
              onClick={() => setTravelTypeMenuOpen(v => !v)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer ${
                travelTypeMenuOpen ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-100"
              }`}
              title="Select Service"
            >
              <PlaneTakeoff className="h-4 w-4 shrink-0 transition-transform" />
              <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${travelTypeMenuOpen ? "rotate-180 text-primary" : "text-slate-400"}`} />
            </button>

            {/* Service dropdown bottom sheet (Kiwi style) */}
            {travelTypeMenuOpen && typeof document !== "undefined" && createPortal(
              <div className="fixed inset-0 z-[99999] flex flex-col justify-end" data-lenis-prevent>
                {/* Backdrop */}
                <div
                  className="fixed inset-0 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200"
                  onClick={() => setTravelTypeMenuOpen(false)}
                />

                {/* Bottom Sheet Card */}
                <div className="relative bg-white rounded-t-3xl shadow-2xl p-5 pb-8 animate-in slide-in-from-bottom duration-300 z-10 max-w-lg mx-auto w-full">
                  {/* Drag Handle */}
                  <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4" />

                  <div className="flex items-center justify-between mb-4">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Travel Services</p>
                    <button
                      type="button"
                      onClick={() => setTravelTypeMenuOpen(false)}
                      className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                        <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>

                  <div className="space-y-2">
                    <Link
                      href="/"
                      onClick={() => setTravelTypeMenuOpen(false)}
                      className="flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-bold text-primary bg-primary/10 transition-colors"
                    >
                      <div className="h-9 w-9 rounded-xl bg-primary/20 flex items-center justify-center text-primary shrink-0">
                        <PlaneTakeoff className="h-5 w-5" />
                      </div>
                      <div className="flex flex-col">
                        <span>Flights</span>
                        <span className="text-[11px] font-normal text-slate-400">Search & book cheap flights</span>
                      </div>
                      <span className="ml-auto text-[10px] bg-primary text-white px-2 py-0.5 rounded-full font-bold">Active</span>
                    </Link>

                    <Link
                      href="/umrah-packages"
                      onClick={() => setTravelTypeMenuOpen(false)}
                      className="flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                    >
                      <div className="h-9 w-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                        <Moon className="h-5 w-5" />
                      </div>
                      <div className="flex flex-col">
                        <span>Umrah Packages</span>
                        <span className="text-[11px] font-normal text-slate-400">All-inclusive pilgrimage packages</span>
                      </div>
                    </Link>

                    <Link
                      href="/visa"
                      onClick={() => setTravelTypeMenuOpen(false)}
                      className="flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                    >
                      <div className="h-9 w-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="flex flex-col">
                        <span>Visa Services</span>
                        <span className="text-[11px] font-normal text-slate-400">Tourist & visit visa assistance</span>
                      </div>
                    </Link>

                    <Link
                      href="/cars"
                      onClick={() => setTravelTypeMenuOpen(false)}
                      className="flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                    >
                      <div className="h-9 w-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                        <Car className="h-5 w-5" />
                      </div>
                      <div className="flex flex-col">
                        <span>Rental Cars</span>
                        <span className="text-[11px] font-normal text-slate-400">Best rates on car rentals</span>
                      </div>
                    </Link>
                  </div>
                </div>
              </div>,
              document.body
            )}
          </div>
        </div>

        {/* RIGHT: Avatar + hamburger */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-auth-modal"))}
            aria-label="My account"
            className="h-9 w-9 flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
          >
            <span className="h-8 w-8 rounded-full border-2 border-slate-200 bg-slate-100 flex items-center justify-center hover:border-primary/50 transition-colors">
              <UserRound className="h-4 w-4 text-slate-500" />
            </span>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("toggle-mobile-drawer"))}
            aria-label="Open menu"
            className="h-9 w-9 flex items-center justify-center text-slate-600 hover:text-slate-900 active:scale-95 transition-all cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div ref={pillRef} className="relative px-3 py-2 bg-white sm:bg-transparent sm:px-0 sm:py-0">
        {/* ─── Premium compact search bar ─── */}
        <div className="flex items-center gap-2 w-full max-w-lg mx-auto">

          {/* Back button */}
          <button
            type="button"
            onClick={() => router.back()}
            className="md:hidden h-9 w-9 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-100 active:scale-95 transition-all shrink-0"
            title="Go back"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>

          {/* Main pill */}
          <button
            type="button"
            onClick={() => setExpanded(v => !v)}
            className={`flex-1 flex items-center justify-between gap-2 pl-3.5 pr-3 py-2 rounded-2xl border transition-all duration-200 ${
              expanded
                ? "bg-white border-primary/60 ring-2 ring-primary/15 shadow-lg shadow-primary/10"
                : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-md shadow-sm"
            }`}
          >
            {/* Left: route + meta */}
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Route icon */}
              <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Plane className="h-4 w-4 text-primary" />
              </div>

              {/* Text */}
              <div className="flex flex-col text-left min-w-0">
                {/* Route */}
                <div className="flex items-center gap-1">
                  <span className="text-[13px] font-black text-slate-900 tracking-tight font-heading truncate">
                    {fromShort}
                  </span>
                  <ArrowLeftRight className="h-3 w-3 text-primary shrink-0" />
                  <span className="text-[13px] font-black text-slate-900 tracking-tight font-heading truncate">
                    {toShort}
                  </span>
                </div>

                {/* Meta chips */}
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500">
                    <CalendarDays className="h-3 w-3 text-slate-400" />
                    {dateShort}
                  </span>
                  <span className="text-slate-300 text-[9px]">•</span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500">
                    <Users className="h-3 w-3 text-slate-400" />
                    {passengers}
                  </span>
                  <span className="text-slate-300 text-[9px]">•</span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500">
                    <Luggage className="h-3 w-3 text-slate-400" />
                    {bags}
                  </span>
                </div>
              </div>
            </div>

            {/* Chevron */}
            <ChevronDown
              className={`h-4 w-4 shrink-0 transition-all duration-300 ${
                expanded ? "rotate-180 text-primary" : "text-slate-400"
              }`}
            />
          </button>

          {/* Filter button */}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-filter-drawer"))}
            className="lg:hidden h-9 w-9 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-100 active:scale-95 border border-slate-200 hover:border-slate-300 transition-all shrink-0 shadow-sm"
            title="Open filters"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        {/* ── Kiwi.com "Modify journey" bottom sheet portal ── */}
        {expanded && typeof document !== "undefined" && createPortal(
          <div className="fixed inset-0 z-[9999] flex flex-col justify-end sm:items-center sm:justify-center sm:p-4" data-lenis-prevent>
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setExpanded(false)}
            />

            {/* Bottom Sheet / Modal */}
            <div
              ref={expandRef}
              id="modify-search-modal"
              data-lenis-prevent
              className="relative z-10 w-full sm:max-w-lg bg-white sm:rounded-3xl rounded-t-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300 sm:animate-in sm:zoom-in-95 sm:slide-in-from-bottom-0 max-h-[92dvh]"
              style={{ WebkitOverflowScrolling: "touch" }}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
                <h2 className="text-base font-bold text-slate-900 font-heading">Modify journey</h2>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="h-8 w-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 transition-colors"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                    <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                  </svg>
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 space-y-4" style={{ WebkitOverflowScrolling: "touch", overscrollBehavior: "contain" }}>

                {/* Row 1: Trip type pills + Pax/Bags pill */}
                <div className="flex items-center gap-3">
                  {/* Custom trip type pill toggle — replaces ugly native <select> */}
                  <div className="flex-1 flex items-center bg-slate-100 rounded-xl p-1 gap-0.5">
                    {([
                      { val: "one-way",    label: "One-way" },
                      { val: "round-trip", label: "Return"  },
                      { val: "multi-city", label: "Multi"   },
                    ] as const).map(({ val, label }) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => handleTripTypeChange(val)}
                        className={`flex-1 h-9 rounded-lg text-xs font-bold transition-all duration-150 ${
                          tripType === val
                            ? "bg-white text-primary shadow-sm"
                            : "text-slate-500 hover:text-slate-700"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Pax + Bags button */}
                  <button
                    type="button"
                    data-pax-trigger
                    onClick={openPax}
                    className={`h-11 px-3.5 rounded-xl border bg-white flex items-center gap-1.5 text-sm font-semibold transition-all shrink-0 ${
                      paxOpen ? "border-primary ring-2 ring-primary/15 text-primary" : "border-slate-200 text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <Users className={`h-4 w-4 shrink-0 ${paxOpen ? "text-primary" : "text-slate-400"}`} />
                    <span className="tabular-nums">{passengers}</span>
                    <span className="text-slate-300">·</span>
                    <Luggage className={`h-4 w-4 shrink-0 ${paxOpen ? "text-primary" : "text-slate-400"}`} />
                    <span className="tabular-nums">{bags}</span>
                    <ChevronDown className={`h-3.5 w-3.5 ml-0.5 transition-transform ${paxOpen ? "rotate-180 text-primary" : "text-slate-400"}`} />
                  </button>
                </div>

                {/* Row 2: Origin + Swap + Destination (single/round), or multi-city legs */}
                {tripType === "multi-city" ? (
                  <div className="space-y-3">
                    {multiLegs.map((leg, idx) => (
                      <div key={leg.id} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-3 space-y-2">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase">
                          <span className="inline-flex items-center justify-center h-5 w-5 rounded-md bg-primary/10 text-primary text-xs font-bold">{idx + 1}</span>
                          Flight
                          {idx >= 2 && (
                            <button type="button" onClick={() => removeMultiLeg(leg.id)} className="ml-auto text-slate-400 hover:text-rose-500 transition-colors">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                        <AirportCombobox value={leg.from} label="From" onChange={(code) => updateMultiLeg(leg.id, { from: code })} placeholder="Origin" icon={<PlaneTakeoff className="h-4 w-4" />} />
                        <AirportCombobox value={leg.to} label="To" onChange={(code) => updateMultiLeg(leg.id, { to: code })} placeholder="Destination" icon={<PlaneLanding className="h-4 w-4" />} />
                        <SingleDatePicker value={leg.date} label="Date" onChange={(d) => updateMultiLeg(leg.id, { date: d })} />
                      </div>
                    ))}
                    {multiLegs.length < 5 && (
                      <button type="button" onClick={addMultiLeg} className="w-full flex items-center justify-center gap-1.5 py-3 rounded-xl border border-dashed border-primary/40 text-primary text-sm font-bold hover:bg-primary/5 transition-colors">
                        <Plus className="h-4 w-4" /> Add another flight
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Origin chip */}
                    <div className="relative">
                      <AirportCombobox
                        value={fromCode}
                        label="From"
                        onChange={(code, lbl) => { setFromCode(code); setFromLabel(lbl); }}
                        placeholder="City or airport"
                        icon={<PlaneTakeoff className="h-4 w-4" />}
                        minWidth="0"
                      />
                    </div>

                    {/* Swap button centered between origin and destination */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-slate-200" />
                      <button
                        type="button"
                        onClick={() => { setFromCode(toCode); setFromLabel(toLabel); setToCode(fromCode); setToLabel(fromLabel); }}
                        className="h-8 w-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all active:scale-95 shrink-0"
                        title="Swap airports"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                      </button>
                      <div className="flex-1 h-px bg-slate-200" />
                    </div>

                    {/* Destination chip */}
                    <div className="relative">
                      <AirportCombobox
                        value={toCode}
                        label="To"
                        onChange={(code, lbl) => { setToCode(code); setToLabel(lbl); }}
                        placeholder="City or airport"
                        icon={<PlaneLanding className="h-4 w-4" />}
                        minWidth="0"
                      />
                    </div>

                    {/* Date row — label hidden as modal provides context */}
                    <DateRangePicker
                      dept={dept}
                      ret={ret}
                      isRound={isRound}
                      onDeptChange={setDept}
                      onRetChange={setRet}
                      hideLabel
                    />
                  </div>
                )}

              </div>

              {/* Footer actions */}
              <div className="px-5 py-4 border-t border-slate-100 bg-white flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="flex-1 h-12 rounded-2xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => { handleSearch(); setExpanded(false); }}
                  disabled={tripType === "multi-city" ? !multiLegs.every(l => l.from && l.to && l.date) : !canSearch}
                  className="flex-1 h-12 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold shadow-md shadow-primary/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Search className="h-4 w-4" />
                  Search
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>

      {/* Pax + Bags portal — bottom sheet on mobile, popover on desktop */}
      {paxOpen && paxCoords && createPortal(
        <>
          {/* Mobile backdrop */}
          {isMobilePax && (
            <div
              className="fixed inset-0 z-[99998] bg-black/40"
              onClick={() => setPaxOpen(false)}
            />
          )}
          <div
            id="pax-portal"
            className={
              isMobilePax
                ? "fixed left-0 right-0 bottom-0 z-[99999] bg-white rounded-t-3xl shadow-2xl p-5 animate-in slide-in-from-bottom duration-300"
                : "fixed z-[99999] bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 w-[280px]"
            }
            style={isMobilePax ? {} : { top: paxCoords.top, left: paxCoords.left }}
          >
            {/* Mobile drag handle */}
            {isMobilePax && <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4" />}

            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Travellers</p>

            <div className="space-y-3">
              {/* Adults row */}
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-semibold text-slate-800">Adults</p>
                  <p className="text-[11px] text-slate-400">Age 12+</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => updateAdults(-1)}
                    disabled={adults <= 1}
                    className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="text-base font-bold text-slate-800 w-6 text-center tabular-nums">{adults}</span>
                  <button
                    type="button"
                    onClick={() => updateAdults(1)}
                    disabled={passengers >= 9}
                    className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Children row */}
              <div className="flex items-center justify-between py-2 border-t border-slate-100">
                <div>
                  <p className="text-sm font-semibold text-slate-800">Children</p>
                  <p className="text-[11px] text-slate-400">Age 2–11</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => updateChildren(-1)}
                    disabled={children <= 0}
                    className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="text-base font-bold text-slate-800 w-6 text-center tabular-nums">{children}</span>
                  <button
                    type="button"
                    onClick={() => updateChildren(1)}
                    disabled={passengers >= 9}
                    className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Infants row */}
              <div className="flex items-center justify-between py-2 border-t border-slate-100">
                <div>
                  <p className="text-sm font-semibold text-slate-800">Infants</p>
                  <p className="text-[11px] text-slate-400">Under 2 (on lap)</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => updateInfants(-1)}
                    disabled={infants <= 0}
                    className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="text-base font-bold text-slate-800 w-6 text-center tabular-nums">{infants}</span>
                  <button
                    type="button"
                    onClick={() => updateInfants(1)}
                    disabled={passengers >= 9 || infants >= adults}
                    className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Bags row */}
            <div className="flex items-center justify-between py-3 border-t border-slate-100">
              <div>
                <p className="text-sm font-semibold text-slate-800">Checked bags</p>
                <p className="text-[11px] text-slate-400">Per person</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setBags(b => Math.max(0, b - 1))}
                  disabled={bags <= 0}
                  className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="text-base font-bold text-slate-800 w-6 text-center tabular-nums">{bags}</span>
                <button
                  type="button"
                  onClick={() => setBags(b => Math.min(3, b + 1))}
                  disabled={bags >= 3}
                  className="h-9 w-9 rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPaxOpen(false)}
              className="mt-4 w-full h-11 rounded-2xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </>,
        document.body
      )}
      </>
    );
  }
  // ── END COMPACT MODE ──────────────────────────────────────────────────────

  return (
    <>
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">

      {/* ── Header strip: trip type toggle ── */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-3.5 pb-3 border-b border-slate-100">
        {/* Toggle buttons */}
        <div className="flex items-center bg-slate-100 rounded-lg p-0.5 gap-0.5">
          {(["round-trip", "one-way", "multi-city"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => handleTripTypeChange(t)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                tripType === t
                  ? "bg-white text-primary shadow-sm font-bold"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <Plane className={`h-3 w-3 ${tripType === t ? "text-primary" : "text-slate-400"} ${t === "round-trip" ? "rotate-180" : ""}`} />
              {t === "one-way" ? "One Way" : t === "round-trip" ? "Round Trip" : "Multi-city"}
            </button>
          ))}
        </div>
        <span className="hidden sm:inline text-[11px] text-slate-400 font-medium">Modify your search</span>
      </div>

      {/* ── Form fields ── */}
      <div className="p-4 sm:p-5">
        {tripType === "multi-city" ? (
          <div className="space-y-3">
            <div className="flex flex-col gap-2.5">
              {multiLegs.map((leg, idx) => (
                <div key={leg.id} className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5 p-3 rounded-2xl border border-slate-200 bg-slate-50/50">
                  <div className="shrink-0 flex sm:flex-col items-center justify-center sm:pb-2.5 gap-1">
                    <span className="inline-flex items-center justify-center h-6 w-6 rounded-lg bg-primary/10 text-primary text-xs font-bold font-mono">
                      {idx + 1}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Flight</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <AirportCombobox
                      value={leg.from}
                      label="From"
                      onChange={(code) => updateMultiLeg(leg.id, { from: code })}
                      placeholder="Origin"
                      icon={<PlaneTakeoff className="h-4 w-4" />}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <AirportCombobox
                      value={leg.to}
                      label="To"
                      onChange={(code) => updateMultiLeg(leg.id, { to: code })}
                      placeholder="Destination"
                      icon={<PlaneLanding className="h-4 w-4" />}
                    />
                  </div>

                  <div className="w-full sm:w-48 shrink-0">
                    <SingleDatePicker
                      value={leg.date}
                      label="Date"
                      onChange={(d) => updateMultiLeg(leg.id, { date: d })}
                    />
                  </div>

                  {idx >= 2 && (
                    <div className="shrink-0 pb-0.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeMultiLeg(leg.id)}
                        className="h-11 w-10 flex items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Remove flight"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              {multiLegs.length < 5 && (
                <button
                  type="button"
                  onClick={addMultiLeg}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-dashed border-primary/40 text-primary text-xs font-bold hover:bg-primary/5 transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add another flight
                </button>
              )}

              <div className="flex items-center gap-3 ml-auto">
                <Button
                  type="button"
                  onClick={handleSearch}
                  disabled={!multiLegs.every((l) => l.from && l.to && l.date)}
                  className="h-11 px-6 rounded-xl text-sm font-bold gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-md shadow-primary/20 cursor-pointer"
                >
                  <Search className="h-4 w-4 shrink-0" />
                  <span>Search Flights</span>
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row lg:items-end gap-3">
            {/* ── From & To + Swap ── */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2 sm:gap-3 flex-1 min-w-0">
              <AirportCombobox
                value={fromCode}
                label="From"
                onChange={(code, lbl) => { setFromCode(code); setFromLabel(lbl); }}
                placeholder="City or airport"
                icon={<PlaneTakeoff className="h-4 w-4" />}
                minWidth="0"
              />

              {/* Swap button */}
              <div className="shrink-0 flex justify-center pb-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setFromCode(toCode); setFromLabel(toLabel);
                    setToCode(fromCode); setToLabel(fromLabel);
                  }}
                  className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl border border-slate-200 flex items-center justify-center text-slate-400 hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all active:scale-95"
                  title="Swap airports"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>
              </div>

              <AirportCombobox
                value={toCode}
                label="To"
                onChange={(code, lbl) => { setToCode(code); setToLabel(lbl); }}
                placeholder="City or airport"
                icon={<PlaneLanding className="h-4 w-4" />}
                minWidth="0"
              />
            </div>

            {/* ── Date & Passengers ── */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 flex-1 min-w-0">
              <DateRangePicker
                dept={dept}
                ret={ret}
                isRound={isRound}
                onDeptChange={setDept}
                onRetChange={setRet}
              />

              <div className="relative shrink-0 w-full sm:w-auto">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-1.5">Passengers</p>
                <button
                  data-pax-trigger
                  type="button"
                  onClick={openPax}
                  className={`w-full sm:w-auto flex items-center justify-between sm:justify-start gap-2.5 h-11 px-3.5 rounded-xl border bg-white transition-all text-sm font-medium text-slate-700
                    ${paxOpen ? "border-primary ring-2 ring-primary/15 shadow-sm" : "border-slate-200 hover:border-slate-300"}`}
                >
                  <div className="flex items-center gap-2">
                    <Users className={`h-4 w-4 transition-colors ${paxOpen ? "text-primary" : "text-slate-400"}`} />
                    <span className="font-semibold text-slate-800">{paxShort}</span>
                  </div>
                  <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ml-1 ${paxOpen ? "rotate-180" : ""}`} />
                </button>
              </div>
            </div>

            {/* ── Search button ── */}
            <div className="shrink-0 pt-2 lg:pt-0 w-full lg:w-auto">
              <Button
                type="button"
                onClick={handleSearch}
                disabled={!canSearch}
                className="w-full lg:w-auto h-12 sm:h-11 px-6 rounded-xl text-sm font-bold gap-2 shadow-md shadow-primary/20 bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <Search className="h-4 w-4" />
                <span>Search flights</span>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>

    {/* ── Passengers portal dropdown (shared by full + compact forms) ── */}
    {paxOpen && paxCoords && createPortal(
      <div
        id="pax-portal"
        className="fixed z-[9999] bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 w-[280px]"
        style={{ top: paxCoords.top, left: paxCoords.left }}
      >
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Travellers</p>
        <div className="space-y-3">
          {/* Adults row */}
          <div className="flex items-center justify-between py-1">
            <div>
              <p className="text-sm font-semibold text-slate-800">Adults</p>
              <p className="text-[11px] text-slate-400">Age 12+</p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => updateAdults(-1)}
                disabled={adults <= 1}
                className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="text-sm font-bold text-slate-800 w-5 text-center tabular-nums">{adults}</span>
              <button
                type="button"
                onClick={() => updateAdults(1)}
                disabled={passengers >= 9}
                className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Children row */}
          <div className="flex items-center justify-between py-1 border-t border-slate-100">
            <div>
              <p className="text-sm font-semibold text-slate-800">Children</p>
              <p className="text-[11px] text-slate-400">Age 2–11</p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => updateChildren(-1)}
                disabled={children <= 0}
                className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="text-sm font-bold text-slate-800 w-5 text-center tabular-nums">{children}</span>
              <button
                type="button"
                onClick={() => updateChildren(1)}
                disabled={passengers >= 9}
                className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Infants row */}
          <div className="flex items-center justify-between py-1 border-t border-slate-100">
            <div>
              <p className="text-sm font-semibold text-slate-800">Infants</p>
              <p className="text-[11px] text-slate-400">Under 2 (on lap)</p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => updateInfants(-1)}
                disabled={infants <= 0}
                className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="text-sm font-bold text-slate-800 w-5 text-center tabular-nums">{infants}</span>
              <button
                type="button"
                onClick={() => updateInfants(1)}
                disabled={passengers >= 9 || infants >= adults}
                className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all disabled:opacity-30 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setPaxOpen(false)}
          className="mt-4 w-full h-9 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors cursor-pointer"
        >
          Done
        </button>
      </div>,
      document.body
    )}
    </>
  );
}

