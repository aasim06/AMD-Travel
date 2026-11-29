import type { Metadata } from "next";
import ModuleDashboardShell from "@/components/flight-dashboard/ModuleDashboardShell";

export const metadata: Metadata = {
  title: "Rent a Car Dashboard | AMD Global Travel Admin",
  description: "Dedicated Dashboard for Car Rental Bookings, Fleet Availability & Revenue",
};

export default function RentACarDashboardPage() {
  return <ModuleDashboardShell fixedModule="car" />;
}
