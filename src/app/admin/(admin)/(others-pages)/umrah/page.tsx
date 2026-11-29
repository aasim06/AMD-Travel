import type { Metadata } from "next";
import ModuleDashboardShell from "@/components/flight-dashboard/ModuleDashboardShell";

export const metadata: Metadata = {
  title: "Umrah Dashboard | AMD Global Travel Admin",
  description: "Dedicated Dashboard for Umrah Pilgrimage Bookings, Packages & Confirmations",
};

export default function UmrahDashboardPage() {
  return <ModuleDashboardShell fixedModule="umrah" />;
}
