import type { Metadata } from "next";
import ModuleDashboardShell from "@/components/flight-dashboard/ModuleDashboardShell";

export const metadata: Metadata = {
  title: "Booking & Visa Dashboard | AMD Global Travel Admin",
  description: "Dedicated Dashboard for Flights, Bookings, Visa Applications, Routes & Travelers",
};

export default function BookingVisaDashboardPage() {
  return <ModuleDashboardShell fixedModule="booking-visa" />;
}
