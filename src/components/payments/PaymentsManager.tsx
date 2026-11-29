"use client";
import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getClientCache, setClientCache } from "@/lib/client-admin-cache";
import PaymentsSummary from "./PaymentsSummary";
import TransactionsTable, { Transaction } from "./TransactionsTable";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";

type ModuleFilter = "all" | "flight" | "car" | "umrah";
const VALID_MODULES: ModuleFilter[] = ["all", "flight", "car", "umrah"];

const dateFilterOptions = [
  { value: "all", label: "All Dates" },
  { value: "today", label: "Today" },
  { value: "7d", label: "Last 7 Days" },
  { value: "month", label: "This Month" },
];

interface LivePaymentRow extends Transaction {
  numericAmount: number;
  createdAtIso: string;
}

function PaymentsModuleSync({ onSync }: { onSync: (mod: ModuleFilter) => void }) {
  const searchParams = useSearchParams();
  const urlModule = (searchParams.get("module") || "").toLowerCase() as ModuleFilter;
  useEffect(() => {
    if (VALID_MODULES.includes(urlModule)) {
      onSync(urlModule);
    }
  }, [urlModule, onSync]);
  return null;
}

export default function PaymentsManager() {
  const router = useRouter();

  const [transactions, setTransactions] = useState<LivePaymentRow[]>(
    () => getClientCache<LivePaymentRow[]>("payments:list") || []
  );
  const [moduleFilter, setModuleFilter] = useState<ModuleFilter>(() => {
    if (typeof window !== "undefined") {
      const m = (new URLSearchParams(window.location.search).get("module") || "").toLowerCase() as ModuleFilter;
      if (VALID_MODULES.includes(m)) return m;
    }
    return "all";
  });
  const [selectedDateFilter, setSelectedDateFilter] = useState(dateFilterOptions[0]);
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);

  useEffect(() => {
    async function loadPayments() {
      try {
        const res = await fetch("/api/admin/bookings");
        const json = await res.json();
        if (json?.data && Array.isArray(json.data)) {
          const mapped: LivePaymentRow[] = json.data.map((b: any) => {
            const lead = b.passengers?.[0];
            const customerName = lead
              ? `${lead.firstName} ${lead.lastName}`.trim()
              : b.user?.name || "Customer";
            const customerEmail = lead?.email || b.user?.email || "—";
            const numericAmount = Number(b.payment?.amount ?? b.totalAmount ?? 0);
            const symbol = b.currency === "EUR" ? "€" : "$";
            const rawPaymentStatus = String(
              b.payment?.status || (b.status === "CONFIRMED" ? "PAID" : b.status || "PENDING")
            ).toUpperCase();
            const mappedStatus: "Successful" | "Pending" | "Refunded" =
              rawPaymentStatus === "PAID"
                ? "Successful"
                : rawPaymentStatus === "REFUNDED" || rawPaymentStatus === "FAILED" || b.status === "CANCELLED"
                  ? "Refunded"
                  : "Pending";
            const moduleType = ((b.type || "flight").toLowerCase() as "flight" | "car" | "umrah");

            return {
              id: b.id,
              txnId: b.payment?.transactionId || `TXN-${b.pnr}`,
              pnr: b.pnr,
              customerName,
              customerEmail,
              amount: `${symbol}${numericAmount.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`,
              gateway: b.payment?.gateway || "Online / Card",
              dateTime: new Date(b.createdAt).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }),
              status: mappedStatus,
              flightRoute: `${b.origin} ➔ ${b.destination}`,
              airline: b.airline || "AMD Global",
              moduleType,
              numericAmount,
              createdAtIso: b.createdAt,
            };
          });
          setTransactions(mapped);
          setClientCache("payments:list", mapped);
        }
      } catch (err) {
        console.error("Failed to fetch live payments", err);
      }
    }
    loadPayments();
  }, []);

  const handleModuleChange = (nextMod: ModuleFilter) => {
    setModuleFilter(nextMod);
    router.replace(nextMod === "all" ? "/admin/payments" : `/admin/payments?module=${nextMod}`, {
      scroll: false,
    });
  };

  // Filter transactions based on Date Filter + Module Filter
  const dateFiltered = useMemo(() => {
    const now = new Date();
    return transactions.filter((txn) => {
      if (selectedDateFilter.value === "all") return true;
      const created = new Date(txn.createdAtIso);
      if (selectedDateFilter.value === "today") {
        return (
          created.getFullYear() === now.getFullYear() &&
          created.getMonth() === now.getMonth() &&
          created.getDate() === now.getDate()
        );
      }
      if (selectedDateFilter.value === "7d") {
        return now.getTime() - created.getTime() <= 7 * 24 * 60 * 60 * 1000;
      }
      if (selectedDateFilter.value === "month") {
        return (
          created.getFullYear() === now.getFullYear() &&
          created.getMonth() === now.getMonth()
        );
      }
      return true;
    });
  }, [transactions, selectedDateFilter]);

  const filteredTransactions = useMemo(() => {
    if (moduleFilter === "all") return dateFiltered;
    return dateFiltered.filter((t) => t.moduleType === moduleFilter);
  }, [dateFiltered, moduleFilter]);

  const summaryProps = useMemo(() => {
    let totalGrossRevenue = 0;
    let successfulCount = 0;
    let pendingAmount = 0;

    for (const txn of filteredTransactions) {
      if (txn.status === "Successful") {
        totalGrossRevenue += txn.numericAmount;
        successfulCount += 1;
      } else {
        pendingAmount += txn.numericAmount;
      }
    }

    const labelMap: Record<ModuleFilter, string> = {
      all: "All Modules",
      flight: "Booking & Visa",
      car: "Rent a Car",
      umrah: "Umrah",
    };

    return {
      totalGrossRevenue,
      successfulCount,
      pendingAmount,
      moduleLabel: labelMap[moduleFilter],
    };
  }, [filteredTransactions, moduleFilter]);

  // Handle Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Module",
      "Transaction ID",
      "PNR Reference",
      "Customer Name",
      "Customer Email",
      "Amount Paid",
      "Payment Gateway",
      "Date & Time",
      "Status",
    ];

    const rows = filteredTransactions.map((t) => [
      t.moduleType === "car" ? "Rent a Car" : t.moduleType === "umrah" ? "Umrah" : "Booking & Visa",
      t.txnId,
      t.pnr,
      `"${t.customerName}"`,
      t.customerEmail,
      `"${t.amount}"`,
      `"${t.gateway}"`,
      `"${t.dateTime}"`,
      t.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `payments_report_${moduleFilter}_${selectedDateFilter.value}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div>
      {/* Header Bar with Action Buttons */}
      <div className="mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">
            Payments &amp; Transactions
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Monitor earnings, successful transactions, and pending settlements by module.
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Module Tab Filter */}
          <div className="inline-flex flex-wrap items-center rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900 gap-1">
            {[
              { key: "all" as ModuleFilter, label: `All (${dateFiltered.length})` },
              {
                key: "flight" as ModuleFilter,
                label: `Booking & Visa (${dateFiltered.filter((t) => t.moduleType === "flight").length})`,
              },
              {
                key: "car" as ModuleFilter,
                label: `Rent a Car (${dateFiltered.filter((t) => t.moduleType === "car").length})`,
              },
              {
                key: "umrah" as ModuleFilter,
                label: `Umrah (${dateFiltered.filter((t) => t.moduleType === "umrah").length})`,
              },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleModuleChange(tab.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${moduleFilter === tab.key
                  ? "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
                  : "text-gray-500 hover:text-gray-800 dark:text-gray-400"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Filter By Date Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsDateDropdownOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-white/[0.05] transition-colors duration-200 cursor-pointer shadow-theme-xs"
            >
              <svg className="w-4 h-4 mr-2 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 9v7.5" />
              </svg>
              <span>{selectedDateFilter.label}</span>
              <svg className={`w-4 h-4 ml-2 text-gray-400 transition-transform duration-200 ${isDateDropdownOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="m19 9-7 7-7-7" />
              </svg>
            </button>

            <Dropdown
              isOpen={isDateDropdownOpen}
              onClose={() => setIsDateDropdownOpen(false)}
              className="w-56 p-1 right-0 left-auto"
            >
              {dateFilterOptions.map((opt) => (
                <DropdownItem
                  key={opt.value}
                  onItemClick={() => {
                    setSelectedDateFilter(opt);
                    setIsDateDropdownOpen(false);
                  }}
                  className={`flex w-full items-center rounded-lg px-3 py-2 text-sm transition-colors duration-150 ${selectedDateFilter.value === opt.value
                    ? "bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 font-semibold"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-800 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-gray-200"
                    }`}
                >
                  {selectedDateFilter.value === opt.value && (
                    <span className="mr-2 text-brand-500">✓</span>
                  )}
                  {opt.label}
                </DropdownItem>
              ))}
            </Dropdown>
          </div>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition-colors duration-200 shadow-theme-xs cursor-pointer"
          >
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-4 md:gap-6">
        {/* Top Financial Summary Cards */}
        <div className="col-span-12">
          <PaymentsSummary {...summaryProps} />
        </div>

        {/* Transactions Data Table */}
        <div className="col-span-12">
          <TransactionsTable
            transactions={filteredTransactions}
            onRefund={(id) =>
              setTransactions((prev) =>
                prev.map((t) => (t.id === id ? { ...t, status: "Refunded" } : t))
              )
            }
          />
        </div>
      </div>
      <Suspense fallback={null}>
        <PaymentsModuleSync onSync={setModuleFilter} />
      </Suspense>
    </div>
  );
}
