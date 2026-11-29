import type { Metadata } from "next";
import ModuleDashboardShell from "@/components/flight-dashboard/ModuleDashboardShell";

export const metadata: Metadata = {
  title: "Operations Dashboard | AMD Global Travel Admin",
  description: "Overview of Booking & Visa, Rent a Car, and Umrah modules",
};

export default function AdminOverviewDashboard() {
  return <ModuleDashboardShell fixedModule="all" />;
}
