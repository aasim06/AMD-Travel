export type SiteConfig = typeof siteConfig;

export const siteConfig = {
  name: "AMD Global Travel",
  shortName: "AMD Travel",
  tagline: "Fly Smarter, Travel Further",
  description:
    "AMD Global Travel is your premium flight aggregator — compare fares, book flights, and manage trips worldwide with confidence.",
  url: "https://amdglobal.de",

  logo: {
    icon: "/brand/logo-icon.svg",
    full: "/brand/logo-full.svg",
    fullDark: "/brand/logo-full-dark.svg",
    favicon: "/favicon.ico",
    ogImage: "/brand/og-image.jpg",
  },

  contact: {
    email: "team@amdglobal.org",
    phone: "+49 69 94548001",
    whatsapp: "491797296856", // digits only, for wa.me links
    whatsappDisplay: "+49 179 7296856",
    address: {
      line1: "Kaiserstraße 61",
      city: "Frankfurt am Main",
      postalCode: "60329",
      country: "Germany",
    },
  },

  social: {
    instagram: "https://instagram.com/amdglobaltravel",
    facebook: "https://facebook.com/amdglobaltravel",
    twitter: "https://x.com/amdglobaltravel",
    linkedin: "https://linkedin.com/company/amdglobaltravel",
  },

  locale: {
    defaultCurrency: "EUR",
    supportedCurrencies: ["EUR", "USD", "GBP", "SAR", "AED", "PKR"],
    defaultLanguage: "en",
    supportedLanguages: ["en", "ar", "fr", "de"],
  },

  theme: {
    defaultMode: "light" as "light" | "dark" | "system",
    radius: "0.75rem",
    colors: {
      primary: "24 100% 62%", // #ff8a3d Warm Orange
      secondary: "38 92% 50%", // Warm Amber
    },
  },

  nav: {
    main: [
      { label: "Flights", href: "/flights" },
      { label: "Umrah Packages", href: "/umrah-packages" },
      { label: "Tour Deals", href: "/tour-deals" },
      { label: "Visa Services", href: "/visa-services" },
    ],
    footerQuickLinks: [
      { label: "Flights", href: "/" },
      { label: "Umrah Packages", href: "/umrah-packages" },
      { label: "Tour Deals", href: "/tour-deals" },
      { label: "Visa Services", href: "/visa" },
      { label: "My Bookings", href: "/bookings" },
    ],
    footerLegal: [
      { label: "Impressum", href: "/legal/impressum" },
      { label: "Privacy Policy", href: "/legal/privacy" },
      { label: "Terms of Service", href: "/legal/terms" },
      { label: "Refund Policy", href: "/legal/refunds" },
      { label: "Cookie Policy", href: "/legal/cookies" },
    ],
  },

  company: {
    legalName: "AMD Mobility Solutions UG",
    tradeName: "AMD Global Travel",
    commercialRegister: "HRB 144523",
    registerCourt: "Amtsgericht Frankfurt am Main",
    vatId: "DE4651 13492", // USt-IdNr.
    iataNumber: "DE-892140",
    nusukMasarId: "1010017",
    nusukMasarUrl: "https://masar.nusuk.sa",
  },

  payments: {
    accepted: ["Visa", "Mastercard", "American Express", "PayPal", "Apple Pay", "PAYONE", "Sofort", "Giropay", "SEPA"],
  },
} as const;
