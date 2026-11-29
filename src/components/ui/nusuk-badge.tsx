"use client";

import React from "react";
import { ShieldCheck, ExternalLink, CheckCircle2 } from "lucide-react";
import { siteConfig } from "@/config/site";

interface NusukEmblemProps {
  className?: string;
}

/**
 * Minimal architectural emblem representing Masar Nusuk Umrah authorization.
 */
export function NusukEmblem({ className = "h-5 w-5" }: NusukEmblemProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Masar Nusuk Authorized Emblem"
    >
      <rect width="36" height="36" rx="10" fill="#065F46" />
      <rect
        x="1.5"
        y="1.5"
        width="33"
        height="33"
        rx="8.5"
        stroke="#D4AF37"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      {/* Stylized Kaaba silhouette with gold Kiswah band */}
      <rect x="10.5" y="11" width="15" height="15" rx="1.5" fill="#022C22" stroke="#34D399" strokeWidth="1.2" />
      <rect x="10.5" y="14.5" width="15" height="2.4" fill="#FBBF24" />
      {/* Subtle crescent / arch highlight */}
      <path
        d="M15 8.5C16.2 7.5 19.8 7.5 21 8.5"
        stroke="#FBBF24"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface NusukBadgeProps {
  variant?: "pill" | "seal" | "banner" | "card";
  masarId?: string;
  className?: string;
}

/**
 * Reusable Masar Nusuk official Umrah authorization badge for AMD Mobility Solutions UG.
 */
export function NusukBadge({
  variant = "pill",
  masarId = siteConfig.company.nusukMasarId,
  className = "",
}: NusukBadgeProps) {
  const { legalName, iataNumber, commercialRegister, nusukMasarUrl } = siteConfig.company;

  if (variant === "banner") {
    return (
      <div
        className={`rounded-2xl border border-emerald-200/90 bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/50 p-4 sm:p-5 shadow-xs ${className}`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="shrink-0 mt-0.5 sm:mt-0">
              <NusukEmblem className="h-11 w-11 shadow-xs rounded-xl" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  <ShieldCheck className="h-3 w-3 text-emerald-700" />
                  Official Masar Nusuk Listed
                </span>
                <span className="text-[11px] font-mono font-bold text-emerald-900 bg-white border border-emerald-200 px-2 py-0.5 rounded-md">
                  Agent ID: {masarId}
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                {legalName} — Authorized Umrah Operator (Germany)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Officially registered on Saudi Ministry of Hajj &amp; Umrah&apos;s{" "}
                <span className="font-semibold text-emerald-800">masar.nusuk.sa</span> portal
                for Frankfurt am Main · IATA #{iataNumber} · {commercialRegister}.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={nusukMasarUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-all shadow-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-200" />
              <span>Verify on masar.nusuk.sa</span>
              <ExternalLink className="h-3 w-3 opacity-80" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "seal") {
    return (
      <a
        href={nusukMasarUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={`Verify ${legalName} on Masar Nusuk Portal (ID: ${masarId})`}
        className={`bg-white dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 shadow-2xs flex items-center gap-2 hover:border-emerald-400 transition-colors ${className}`}
      >
        <NusukEmblem className="h-5 w-5 shrink-0" />
        <div className="leading-tight">
          <span className="block text-[10px] font-extrabold text-emerald-800 dark:text-emerald-400 tracking-tight">
            Masar Nusuk Authorized
          </span>
          <span className="block text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300">
            ID: {masarId}
          </span>
        </div>
      </a>
    );
  }

  if (variant === "card") {
    return (
      <div
        className={`p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-emerald-200/80 dark:border-emerald-800/60 shadow-sm flex items-center gap-3.5 ${className}`}
      >
        <NusukEmblem className="h-11 w-11 shrink-0" />
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
              Masar Nusuk Listed
            </span>
            <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
              #{masarId}
            </span>
          </div>
          <h4 className="text-sm font-bold text-foreground mt-0.5">{legalName}</h4>
          <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
            Authorized German Umrah service provider on masar.nusuk.sa.
          </p>
        </div>
      </div>
    );
  }

  // default "pill"
  return (
    <a
      href={nusukMasarUrl}
      target="_blank"
      rel="noopener noreferrer"
      title={`Officially listed on Masar Nusuk (${legalName} · ID: ${masarId})`}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/90 text-emerald-800 text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${className}`}
    >
      <NusukEmblem className="h-4 w-4 shrink-0 rounded-md" />
      <span>Masar Nusuk</span>
      <span className="font-mono text-emerald-700">#{masarId}</span>
    </a>
  );
}

export default NusukBadge;
