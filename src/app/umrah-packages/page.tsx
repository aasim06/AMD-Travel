"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Hero } from "@/components/home/hero";
import { UmrahBookingModal } from "@/components/umrah/UmrahBookingModal";
import { NusukBadge } from "@/components/ui/nusuk-badge";
import {
  MapPin, Clock, Users, Star, ArrowRight, MessageCircle,
  Shield, HeartHandshake, Filter, Calendar,
  Plane, Hotel, Bus, Utensils, CheckCircle2, Moon,
} from "lucide-react";

const CATEGORIES = ["All", "Economy", "Standard", "Premium", "Luxury"];

const PACKAGES = [
  {
    id: 1,
    category: "Economy",
    title: "Noor Economy Package",
    duration: "10 Days / 9 Nights",
    groupSize: "Up to 30 People",
    departure: "Frankfurt, Germany",
    rating: 4.7,
    reviews: 312,
    price: 1199,
    originalPrice: 1499,
    badge: "Most Popular",
    badgeColor: "bg-amber-400 text-amber-900",
    makkahNights: 5,
    madinahNights: 4,
    hotel: { makkah: "Al Safwah Royale Orchid ★★★", madinah: "Dallah Taibah ★★★" },
    image: "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=600&q=80",
    includes: ["Return Flights", "Hotel", "Transfers", "Visa"],
  },
  {
    id: 2,
    category: "Standard",
    title: "Barakah Standard Package",
    duration: "12 Days / 11 Nights",
    groupSize: "Up to 25 People",
    departure: "Frankfurt, Germany",
    rating: 4.8,
    reviews: 245,
    price: 1699,
    originalPrice: 2099,
    badge: "Best Value",
    badgeColor: "bg-emerald-500 text-white",
    makkahNights: 7,
    madinahNights: 4,
    hotel: { makkah: "Hilton Suites Makkah ★★★★", madinah: "Anwar Al Madinah Mövenpick ★★★★" },
    image: "https://images.unsplash.com/photo-1564769625905-50e93615e769?w=600&q=80",
    includes: ["Return Flights", "4★ Hotel", "Transfers", "Visa", "Guided Ziyarat"],
  },
  {
    id: 3,
    category: "Premium",
    title: "Rahma Premium Package",
    duration: "14 Days / 13 Nights",
    groupSize: "Up to 20 People",
    departure: "Frankfurt, Germany",
    rating: 4.9,
    reviews: 178,
    price: 2499,
    originalPrice: 3099,
    badge: "Top Rated",
    badgeColor: "bg-violet-500 text-white",
    makkahNights: 8,
    madinahNights: 5,
    hotel: { makkah: "Swissôtel Makkah ★★★★★", madinah: "Oberoi Madinah ★★★★★" },
    image: "https://images.unsplash.com/photo-1519817650390-64a93db51149?w=600&q=80",
    includes: ["Return Flights", "5★ Hotel", "Private Transfers", "Visa", "Ziyarat", "Breakfast"],
  },
  {
    id: 4,
    category: "Luxury",
    title: "Al Noor Luxury Package",
    duration: "15 Days / 14 Nights",
    groupSize: "Up to 10 People",
    departure: "Frankfurt, Germany",
    rating: 5.0,
    reviews: 94,
    price: 3999,
    originalPrice: 4999,
    badge: "Luxury",
    badgeColor: "bg-rose-500 text-white",
    makkahNights: 9,
    madinahNights: 5,
    hotel: { makkah: "Conrad Makkah ★★★★★", madinah: "Anwar Al Madinah ★★★★★" },
    image: "https://images.unsplash.com/photo-1580418827493-f2b22c0a76cb?w=600&q=80",
    includes: ["Business Class Flights", "5★ Haramain View", "VIP Transfers", "Visa", "Full Board", "Personal Guide"],
  },
  {
    id: 5,
    category: "Economy",
    title: "Safa Economy Package",
    duration: "8 Days / 7 Nights",
    groupSize: "Up to 35 People",
    departure: "Düsseldorf, Germany",
    rating: 4.6,
    reviews: 198,
    price: 999,
    originalPrice: 1299,
    badge: "Budget Friendly",
    badgeColor: "bg-sky-500 text-white",
    makkahNights: 4,
    madinahNights: 3,
    hotel: { makkah: "Al Kiswah Tower ★★★", madinah: "Dallah Taibah ★★★" },
    image: "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=600&q=80",
    includes: ["Return Flights", "Hotel", "Transfers", "Visa"],
  },
  {
    id: 6,
    category: "Standard",
    title: "Tawakkul Standard Package",
    duration: "10 Days / 9 Nights",
    groupSize: "Up to 25 People",
    departure: "Berlin, Germany",
    rating: 4.7,
    reviews: 156,
    price: 1549,
    originalPrice: 1899,
    badge: "New",
    badgeColor: "bg-indigo-500 text-white",
    makkahNights: 6,
    madinahNights: 3,
    hotel: { makkah: "Mövenpick Hotel Makkah ★★★★", madinah: "Crowne Plaza Madinah ★★★★" },
    image: "https://images.unsplash.com/photo-1564769625905-50e93615e769?w=600&q=80",
    includes: ["Return Flights", "4★ Hotel", "Transfers", "Visa", "Ziyarat"],
  },
];

const SERVICES = [
  { icon: <Plane className="h-5 w-5 text-blue-500" />, bg: "bg-blue-50 border-blue-100", title: "Return Flights", desc: "Direct & connecting from major German cities" },
  { icon: <Hotel className="h-5 w-5 text-violet-500" />, bg: "bg-violet-50 border-violet-100", title: "Hotel Accommodation", desc: "3★ to 5★ hotels near Haram" },
  { icon: <Bus className="h-5 w-5 text-emerald-500" />, bg: "bg-emerald-50 border-emerald-100", title: "All Transfers", desc: "Airport, hotel & Haramain transfers" },
  { icon: <Utensils className="h-5 w-5 text-amber-500" />, bg: "bg-amber-50 border-amber-100", title: "Meals (Select)", desc: "Breakfast or full board on premium plans" },
  { icon: <Shield className="h-5 w-5 text-rose-500" />, bg: "bg-rose-50 border-rose-100", title: "Visa Processing", desc: "Official Saudi Umrah visa & Masar Nusuk handling" },
  { icon: <HeartHandshake className="h-5 w-5 text-sky-500" />, bg: "bg-sky-50 border-sky-100", title: "24/7 Support", desc: "Dedicated guide throughout your journey" },
];

export default function UmrahPackagesPage() {
  const [active, setActive] = useState("All");
  const [dbPackages, setDbPackages] = useState<any[]>([]);
  const [selectedPackageForBooking, setSelectedPackageForBooking] = useState<any | null>(null);

  useEffect(() => {
    async function loadLivePackages() {
      try {
        const res = await fetch("/api/cms/packages?type=UMRAH");
        const json = await res.json();
        if (json?.data && json.data.length > 0) {
          const mapped = json.data.map((pkg: any) => ({
            id: pkg.id,
            category: pkg.category || "Economy",
            title: pkg.title,
            duration: pkg.durationDays || `${(pkg.makkahNights || 5) + (pkg.madinahNights || 4)} Days / ${(pkg.makkahNights || 5) + (pkg.madinahNights || 4) - 1} Nights`,
            groupSize: pkg.groupSize || "Up to 25 People",
            departure: pkg.departureCity || "Frankfurt / Islamabad",
            rating: 4.9,
            reviews: 120,
            price: pkg.price,
            originalPrice: pkg.originalPrice || Math.round(pkg.price * 1.3),
            badge: pkg.badge || "Live Package",
            badgeColor: pkg.badgeColor || "bg-emerald-500 text-white",
            makkahNights: pkg.makkahNights || 5,
            madinahNights: pkg.madinahNights || 4,
            hotel: {
              makkah: pkg.makkahHotel || pkg.destination || "Al Safwah Royale Orchid ★★★",
              madinah: pkg.madinahHotel || "Dallah Taibah ★★★",
            },
            image: pkg.image || "https://images.unsplash.com/photo-1591604466107-ec97de577aff?w=600&q=80",
            includes: pkg.includes ? pkg.includes.split(", ") : ["Return Flights", "Hotel", "Transfers", "Visa"],
          }));
          setDbPackages(mapped);
        }
      } catch (err) {
        console.error("Failed to load Umrah DB packages", err);
      }
    }
    loadLivePackages();
  }, []);

  const allPackages = [...dbPackages, ...PACKAGES];
  const filtered = active === "All" ? allPackages : allPackages.filter(p => p.category === active);

  return (
    <main className="min-h-screen bg-slate-50">

      <Hero initialCategory="umrah" />

      {/* ── Official Masar Nusuk Accreditation Banner ── */}
      <div className="container pt-8">
        <NusukBadge variant="banner" />
      </div>

      {/* ── What's Included ── */}
      <div className="container pt-7 pb-10">
        <div className="mb-6">
          <h2 className="text-lg font-bold text-slate-800">What&apos;s Included in Every Package</h2>
          <p className="text-sm text-slate-400 mt-1">All packages cover the essentials — premium tiers add more.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {SERVICES.map(s => (
            <div
              key={s.title}
              className={`rounded-2xl border p-4 flex flex-col gap-2.5 ${s.bg}`}
              style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}
            >
              <div className="h-9 w-9 rounded-xl bg-white/70 flex items-center justify-center">
                {s.icon}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-700">{s.title}</p>
                <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Filter Bar ── */}
      <div className="container pb-5">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 text-slate-400 text-sm mr-1">
            <Filter className="h-4 w-4" />
            <span className="font-medium">Filter:</span>
          </div>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActive(cat)}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition-all ${
                active === cat
                  ? "bg-primary text-white border-primary shadow-sm"
                  : "bg-white text-slate-600 border-slate-200 hover:border-primary/40 hover:text-primary"
              }`}
            >
              {cat}
            </button>
          ))}
          <span className="ml-auto text-xs text-slate-400 font-medium">{filtered.length} packages found</span>
        </div>
      </div>

      {/* ── Packages Grid ── */}
      <div className="container pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(pkg => (
            <div
              key={pkg.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col group hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              style={{ boxShadow: "0 2px 12px rgba(0,0,0,0.06)" }}
            >
              {/* Image */}
              <div className="relative h-48 overflow-hidden">
                <Image
                  src={pkg.image}
                  alt={pkg.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

                <span className={`absolute top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-full ${pkg.badgeColor}`}>
                  {pkg.badge}
                </span>
                <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-rose-600 text-[10px] font-bold px-2 py-1 rounded-full">
                  {Math.round((1 - pkg.price / pkg.originalPrice) * 100)}% OFF
                </span>

                {/* Nights overlay */}
                <div className="absolute bottom-3 left-3 flex items-center gap-3">
                  <span className="flex items-center gap-1 bg-black/40 backdrop-blur-sm text-white text-[10px] font-semibold px-2.5 py-1 rounded-full">
                    <Moon className="h-3 w-3" /> {pkg.makkahNights}N Makkah
                  </span>
                  <span className="flex items-center gap-1 bg-black/40 backdrop-blur-sm text-white text-[10px] font-semibold px-2.5 py-1 rounded-full">
                    <Moon className="h-3 w-3" /> {pkg.madinahNights}N Madinah
                  </span>
                </div>
              </div>

              {/* Body */}
              <div className="p-5 flex flex-col flex-1">
                <h3 className="text-base font-bold text-slate-800 mb-1">{pkg.title}</h3>

                {/* Meta */}
                <div className="flex items-center gap-3 text-[11px] text-slate-400 mb-3">
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{pkg.duration}</span>
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" />{pkg.groupSize}</span>
                </div>

                {/* Departure */}
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mb-3">
                  <MapPin className="h-3 w-3 text-primary shrink-0" />
                  <span>Departing from <span className="font-semibold text-slate-700">{pkg.departure}</span></span>
                </div>

                {/* Hotels */}
                <div className="bg-slate-50 rounded-xl border border-slate-100 p-3 mb-3 space-y-1.5">
                  <div className="flex items-start gap-2">
                    <Hotel className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Makkah</p>
                      <p className="text-xs text-slate-700 font-medium">{pkg.hotel.makkah}</p>
                    </div>
                  </div>
                  <div className="border-t border-slate-100" />
                  <div className="flex items-start gap-2">
                    <Hotel className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Madinah</p>
                      <p className="text-xs text-slate-700 font-medium">{pkg.hotel.madinah}</p>
                    </div>
                  </div>
                </div>

                {/* Includes */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {pkg.includes.map((inc: string) => (
                    <span key={inc} className="flex items-center gap-1 text-[10px] font-semibold text-primary bg-primary/8 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="h-2.5 w-2.5" />{inc}
                    </span>
                  ))}
                </div>

                {/* Rating */}
                <div className="flex items-center gap-1.5 mb-4">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span className="text-xs font-bold text-slate-700">{pkg.rating}</span>
                  <span className="text-[11px] text-slate-400">({pkg.reviews} reviews)</span>
                </div>

                {/* Price + CTA */}
                <div className="mt-auto flex items-end justify-between">
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xl font-bold text-slate-800">€{pkg.price.toLocaleString()}</span>
                      <span className="text-xs text-slate-400 line-through">€{pkg.originalPrice.toLocaleString()}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                      <Calendar className="h-2.5 w-2.5" /> per person
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPackageForBooking(pkg)}
                    className="flex items-center gap-1.5 bg-primary hover:bg-primary/90 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all hover:scale-105 shadow-sm cursor-pointer"
                  >
                    Book Now <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* ── Umrah Package Booking Modal ── */}
      <UmrahBookingModal
        packageItem={selectedPackageForBooking}
        isOpen={!!selectedPackageForBooking}
        onClose={() => setSelectedPackageForBooking(null)}
      />

    </main>
  );
}
