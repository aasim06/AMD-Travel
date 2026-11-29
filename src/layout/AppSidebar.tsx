"use client";
import React, { Suspense, useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import {
  CalenderIcon,
  ChevronDownIcon,
  GridIcon,
  HorizontaLDots,
  UserCircleIcon,
} from "../icons/index";
import SidebarWidget from "./SidebarWidget";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  isMatch?: (pathname: string, tab: string | null) => boolean;
  subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
};

type NavGroup = {
  id: string;
  title: string;
  items: NavItem[];
};

const navGroups: NavGroup[] = [
  {
    id: "menu",
    title: "Menu",
    items: [
      {
        icon: <GridIcon />,
        name: "Dashboard",
        path: "/admin",
        isMatch: (pathname) => pathname === "/admin",
      },
    ],
  },
  {
    id: "booking-visa",
    title: "Booking & Visa",
    items: [
      {
        icon: <GridIcon />,
        name: "Booking & Visa Dashboard",
        path: "/admin/booking-visa",
        isMatch: (pathname) => pathname === "/admin/booking-visa",
      },
      {
        name: "Flight Bookings",
        path: "/admin/bookings?tab=flight",
        isMatch: (pathname, tab) =>
          pathname === "/admin/bookings" && tab !== "inquiries",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-12v.75m0 3v.75m0 3v.75m0 3V18m-3-12h15a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-15A2.25 2.25 0 0 1 2.25 18V8.25A2.25 2.25 0 0 1 4.5 6Z" />
          </svg>
        ),
      },
      {
        name: "Visa Applications",
        path: "/admin/visa",
        isMatch: (pathname) => pathname === "/admin/visa",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" />
          </svg>
        ),
      },
      {
        icon: <CalenderIcon />,
        name: "Flights Schedule",
        path: "/admin/calendar",
        isMatch: (pathname) => pathname === "/admin/calendar",
      },
      {
        name: "Add / Edit Routes",
        path: "/admin/form-elements",
        isMatch: (pathname) => pathname === "/admin/form-elements",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
          </svg>
        ),
      },
      {
        icon: <UserCircleIcon />,
        name: "Travelers",
        path: "/admin/profile",
        isMatch: (pathname) => pathname === "/admin/profile",
      },
      {
        name: "Customer Inquiries",
        path: "/admin/bookings?tab=inquiries",
        isMatch: (pathname, tab) =>
          pathname === "/admin/bookings" && tab === "inquiries",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a.75.75 0 0 1-.75-.75v-2.02A7.95 7.95 0 0 1 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z" />
          </svg>
        ),
      },
    ],
  },
  {
    id: "rent-a-car",
    title: "Rent a Car",
    items: [
      {
        icon: <GridIcon />,
        name: "Rent a Car Dashboard",
        path: "/admin/rent-a-car",
        isMatch: (pathname) => pathname === "/admin/rent-a-car",
      },
      {
        name: "Car Bookings",
        path: "/admin/cars?tab=reservations",
        isMatch: (pathname, tab) =>
          pathname === "/admin/cars" && tab !== "manage",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM15.75 18.75a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM3.75 12l1.35-3.375A2.25 2.25 0 0 1 7.19 7.125h9.62a2.25 2.25 0 0 1 2.09 1.5L20.25 12M3.75 12h16.5m-16.5 0v3.75A1.5 1.5 0 0 0 5.25 17.25h1.5m10.5 0h1.5a1.5 1.5 0 0 0 1.5-1.5V12" />
          </svg>
        ),
      },
      {
        name: "Manage Fleet",
        path: "/admin/cars?tab=manage",
        isMatch: (pathname, tab) =>
          pathname === "/admin/cars" && tab === "manage",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 0 0 3 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 0 0 5.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 0 0 9.568 3Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6Z" />
          </svg>
        ),
      },
    ],
  },
  {
    id: "umrah",
    title: "Umrah",
    items: [
      {
        icon: <GridIcon />,
        name: "Umrah Dashboard",
        path: "/admin/umrah",
        isMatch: (pathname) => pathname === "/admin/umrah",
      },
      {
        name: "Umrah Bookings",
        path: "/admin/umrah-packages?tab=reservations",
        isMatch: (pathname, tab) =>
          pathname === "/admin/umrah-packages" && tab !== "manage",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
          </svg>
        ),
      },
      {
        name: "Umrah Packages",
        path: "/admin/umrah-packages?tab=manage",
        isMatch: (pathname, tab) =>
          pathname === "/admin/umrah-packages" && tab === "manage",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
          </svg>
        ),
      },
    ],
  },
  {
    id: "platform",
    title: "Finance & Platform",
    items: [
      {
        name: "Payments & Transactions",
        path: "/admin/payments",
        isMatch: (pathname) => pathname === "/admin/payments",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5M3.75 6A2.25 2.25 0 0 0 1.5 8.25v10.5A2.25 2.25 0 0 0 3.75 21h16.5a2.25 2.25 0 0 0 2.25-2.25V8.25A2.25 2.25 0 0 0 20.25 6H3.75Z" />
          </svg>
        ),
      },
      {
        name: "Website CMS",
        path: "/admin/cms",
        isMatch: (pathname) => pathname === "/admin/cms",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253m-18.432-6.7C2.099 8.28 2 9.035 2 12c0 .778.099 1.533.284 2.253m0 0A17.919 17.919 0 0 0 12 16.5c3.162 0 6.133-.815 8.716-2.247m-17.432 0A8.997 8.997 0 0 0 12 21" />
          </svg>
        ),
      },
      {
        name: "WhatsApp Gateway",
        path: "/admin/whatsapp",
        isMatch: (pathname) => pathname === "/admin/whatsapp",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a.75.75 0 0 1-.75-.75v-2.02A7.95 7.95 0 0 1 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z" />
          </svg>
        ),
      },
      {
        name: "System Settings",
        path: "/admin/settings",
        isMatch: (pathname) => pathname === "/admin/settings",
        icon: (
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 0 1 0 .255c-.007.378.138.75.43.991l1.004.827c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 0 1 0-.255c.007-.378-.138-.75-.43-.991l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
          </svg>
        ),
      },
    ],
  },
];

const allNavItems: NavItem[] = navGroups.flatMap((g) => g.items);

const AppSidebarInner: React.FC = () => {
  const { isExpanded, isMobileOpen } = useSidebar();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeTabParam = searchParams.get("tab");

  const isVisible = isExpanded || isMobileOpen;

  const isActive = useCallback(
    (nav: NavItem) => {
      if (nav.isMatch) return nav.isMatch(pathname, activeTabParam);
      return nav.path === pathname;
    },
    [pathname, activeTabParam]
  );

  const isPathActive = useCallback((path: string) => path === pathname, [pathname]);

  const renderMenuItems = (
    items: NavItem[],
    menuType: string
  ) => (
    <ul className="flex flex-col gap-2.5">
      {items.map((nav, index) => {
        const active = isActive(nav);
        return (
          <li key={nav.name}>
            {nav.subItems ? (
              <button
                onClick={() => handleSubmenuToggle(index, menuType)}
                className={`menu-item group ${openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
                  } cursor-pointer ${!isExpanded
                    ? "lg:justify-center"
                    : "lg:justify-start"
                  }`}
              >
                <span
                  className={`shrink-0 ${openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                    }`}
                >
                  {nav.icon}
                </span>
                <span
                  className={`menu-item-text whitespace-nowrap overflow-hidden transition-all duration-300 ease-in-out ${isVisible
                    ? "opacity-100 max-w-[200px]"
                    : "opacity-0 max-w-0 pointer-events-none"
                    }`}
                >
                  {nav.name}
                </span>
                <ChevronDownIcon
                  className={`ml-auto w-5 h-5 shrink-0 transition-all duration-300 ease-in-out ${openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "rotate-180 text-brand-500"
                    : ""
                    } ${isVisible
                      ? "opacity-100 max-w-[20px]"
                      : "opacity-0 max-w-0 overflow-hidden pointer-events-none"
                    }`}
                />
              </button>
            ) : (
              nav.path && (
                <Link
                  href={nav.path}
                  className={`menu-item group ${active ? "menu-item-active" : "menu-item-inactive"
                    }`}
                >
                  <span
                    className={`shrink-0 ${active
                      ? "menu-item-icon-active"
                      : "menu-item-icon-inactive"
                      }`}
                  >
                    {nav.icon}
                  </span>
                  <span
                    className={`menu-item-text whitespace-nowrap overflow-hidden transition-all duration-300 ease-in-out ${isVisible
                      ? "opacity-100 max-w-[200px]"
                      : "opacity-0 max-w-0 pointer-events-none"
                      }`}
                  >
                    {nav.name}
                  </span>
                </Link>
              )
            )}
            {nav.subItems && isVisible && (
              <div
                ref={(el) => {
                  subMenuRefs.current[`${menuType}-${index}`] = el;
                }}
                className="overflow-hidden transition-all duration-300"
                style={{
                  height:
                    openSubmenu?.type === menuType && openSubmenu?.index === index
                      ? `${subMenuHeight[`${menuType}-${index}`]}px`
                      : "0px",
                }}
              >
                <ul className="mt-2 space-y-1 ml-9">
                  {nav.subItems.map((subItem) => (
                    <li key={subItem.name}>
                      <Link
                        href={subItem.path}
                        className={`menu-dropdown-item ${isPathActive(subItem.path)
                          ? "menu-dropdown-item-active"
                          : "menu-dropdown-item-inactive"
                          }`}
                      >
                        {subItem.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: string;
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>(
    {}
  );
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    let submenuMatched = false;
    allNavItems.forEach((nav, index) => {
      if (nav.subItems) {
        nav.subItems.forEach((subItem) => {
          if (isPathActive(subItem.path)) {
            setOpenSubmenu({
              type: "main",
              index,
            });
            submenuMatched = true;
          }
        });
      }
    });

    if (!submenuMatched) {
      setOpenSubmenu(null);
    }
  }, [pathname, isPathActive]);

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: string) => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (
        prevOpenSubmenu &&
        prevOpenSubmenu.type === menuType &&
        prevOpenSubmenu.index === index
      ) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-[width,transform] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] z-50 border-r border-gray-200 
        ${isVisible
          ? "w-[290px]"
          : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
    >
      <div
        className={`py-8 flex ${!isExpanded ? "lg:justify-center" : "justify-start"
          }`}
      >
        <Link href="/admin" className="overflow-hidden">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-brand-500 text-white shadow-md shadow-brand-500/20 shrink-0">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
              </svg>
            </div>
            <div
              className={`flex flex-col leading-none whitespace-nowrap overflow-hidden transition-all duration-300 ease-in-out ${isVisible
                ? "opacity-100 max-w-[200px]"
                : "opacity-0 max-w-0 pointer-events-none"
                }`}
            >
              <span className="text-lg font-bold tracking-tight text-gray-900 dark:text-white font-outfit">
                AMD <span className="text-brand-500">Global</span>
              </span>
              <span className="text-[10px] font-semibold tracking-widest uppercase text-gray-400 dark:text-gray-400 mt-0.5">
                Travel Portal
              </span>
            </div>
          </div>
        </Link>
      </div>
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar grow">
        <nav className="mb-6">
          <div className="flex flex-col gap-6">
            {navGroups.map((group) => (
              <div key={group.id}>
                <h2
                  className={`mb-3 text-xs uppercase flex leading-[20px] text-gray-400 ${!isExpanded ? "lg:justify-center" : "justify-start"
                    }`}
                >
                  {isVisible ? group.title : <HorizontaLDots />}
                </h2>
                {renderMenuItems(group.items, group.id)}
              </div>
            ))}
          </div>
        </nav>
        <div
          className={`transition-all duration-300 ease-in-out overflow-hidden mt-auto ${isVisible
            ? "opacity-100 max-h-[300px]"
            : "opacity-0 max-h-0 pointer-events-none"
            }`}
        >
          <SidebarWidget />
        </div>
      </div>
    </aside>
  );
};

const AppSidebar: React.FC = () => {
  return (
    <Suspense fallback={<aside className="hidden lg:block w-[290px] h-screen border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900" />}>
      <AppSidebarInner />
    </Suspense>
  );
};

export default AppSidebar;
