"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";

const FloatingSupport = dynamic(
  () => import("@/components/ui/floating-support").then((m) => m.FloatingSupport),
  { ssr: false }
);
const FloatingAiTypewriterPill = dynamic(
  () => import("@/components/ai/FloatingAiTypewriterPill").then((m) => m.FloatingAiTypewriterPill),
  { ssr: false }
);
const CookieConsent = dynamic(
  () => import("@/components/ui/cookie-consent").then((m) => m.CookieConsent),
  { ssr: false }
);

export function MainLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  const isSearchPage = pathname?.startsWith("/search") || pathname?.startsWith("/checkout");

  return (
    <>
      <Header />
      <div className={`min-h-[calc(100vh-4rem)] ${isSearchPage ? "pb-20 md:pb-6" : ""}`}>{children}</div>
      <Footer />
      <MobileBottomNav />
      <FloatingSupport />
      <FloatingAiTypewriterPill />
      <CookieConsent />
    </>
  );
}
