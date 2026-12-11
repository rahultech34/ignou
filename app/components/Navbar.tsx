"use client";

import React, { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Menu,
  X,
  Scale,
  Phone,
  User,
  GraduationCap,
  Award,
  ArrowRight,
} from "lucide-react";
import { HomePageData, SiteSettings } from "@/lib/types";
import {
  CourseNavItem,
  getDefaultNavigationMenu,
  NavigationMenuData,
} from "@/lib/navigation-defaults";
import DisclaimerBroll from "./DisclaimerBroll";

const EnquiryModal = dynamic(() => import("./EnquiryModal"), { ssr: false });

interface NavbarProps {
  settings?: SiteSettings;
  homePageData?: HomePageData;
}

function CourseDropdownPanel({
  ugCourses,
  pgCourses,
  footerLabel,
  onSelect,
}: {
  ugCourses: CourseNavItem[];
  pgCourses: CourseNavItem[];
  footerLabel: string;
  onSelect: () => void;
}) {
  return (
    <div className="absolute top-full left-1/2 -translate-x-1/2 pt-2 z-50">
      <div className="w-[520px] max-w-[calc(100vw-2rem)] max-h-[78vh] overflow-y-auto overscroll-contain bg-white rounded-2xl shadow-2xl shadow-slate-900/15 border border-slate-200/90 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-150">
        {/* Column 1: Undergraduate (UG) */}
        <div>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
            <span className="flex items-center gap-1.5 text-xs font-bold text-sky-700 uppercase tracking-wider">
              <GraduationCap className="w-4 h-4 text-sky-600" />
              Undergraduate (UG)
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-100">
              3 Years
            </span>
          </div>
          <ul className="space-y-1">
            {ugCourses.map((item) => (
              <li key={item.code}>
                <Link
                  href={item.href}
                  onClick={onSelect}
                  className="group flex items-center justify-between p-2 rounded-xl hover:bg-sky-50/70 border border-transparent hover:border-sky-100 transition-all duration-150"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="shrink-0 px-2 py-0.5 text-[11px] font-extrabold rounded-md bg-sky-100/80 text-sky-800 group-hover:bg-sky-200 group-hover:text-sky-900 transition-colors">
                      {item.code}
                    </span>
                    <span className="text-xs font-medium text-slate-700 group-hover:text-slate-900 truncate">
                      {item.title}
                    </span>
                  </div>
                  <ArrowRight className="w-3 h-3 text-slate-300 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-sky-600 transition-all shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 2: Postgraduate (PG) */}
        <div>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
            <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 uppercase tracking-wider">
              <Award className="w-4 h-4 text-indigo-600" />
              Postgraduate (PG)
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
              2 Years
            </span>
          </div>
          <ul className="space-y-1">
            {pgCourses.map((item) => (
              <li key={item.code}>
                <Link
                  href={item.href}
                  onClick={onSelect}
                  className="group flex items-center justify-between p-2 rounded-xl hover:bg-indigo-50/70 border border-transparent hover:border-indigo-100 transition-all duration-150"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="shrink-0 px-2 py-0.5 text-[11px] font-extrabold rounded-md bg-indigo-100/80 text-indigo-800 group-hover:bg-indigo-200 group-hover:text-indigo-900 transition-colors">
                      {item.code}
                    </span>
                    <span className="text-xs font-medium text-slate-700 group-hover:text-slate-900 truncate">
                      {item.title}
                    </span>
                  </div>
                  <ArrowRight className="w-3 h-3 text-slate-300 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-indigo-600 transition-all shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom Quick Action Bar */}
        <div className="sm:col-span-2 pt-2.5 mt-1 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50/70 -mx-4 -mb-4 px-4 py-2.5 rounded-b-2xl">
          <span className="text-slate-500 font-medium">{footerLabel}</span>
          <Link
            href="/programs"
            onClick={onSelect}
            className="font-bold text-[#009FE3] hover:underline inline-flex items-center gap-1"
          >
            <span>Explore All Programs</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function Navbar({ settings }: NavbarProps = {}) {
  const supportPhone =
    settings?.supportPhone && settings.supportPhone !== "1800-11-2345"
      ? settings.supportPhone
      : "+91 83368 89553";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>(null);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState("MBA");
  const [enquirySource, setEnquirySource] = useState("Navbar");
  const [isScrolled, setIsScrolled] = useState(false);
  const [navMenu, setNavMenu] = useState<NavigationMenuData>(
    getDefaultNavigationMenu
  );

  useEffect(() => {
    let active = true;
    fetch("/api/navigation")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.navigation) {
          setNavMenu(json.navigation as NavigationMenuData);
        }
      })
      .catch(() => {
        // Retain static defaults if network fails
      });
    return () => {
      active = false;
    };
  }, []);

  const pathname = usePathname() || "";
  const isRecurringPopupRoute =
    pathname === "/blogs" ||
    pathname.startsWith("/blogs/") ||
    pathname === "/news" ||
    pathname.startsWith("/news/");

  const navRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pathnameRef = useRef(pathname);
  const isRecurringPopupRouteRef = useRef(isRecurringPopupRoute);
  const initialAutoPopupPathRef = useRef<string | null>(null);

  useEffect(() => {
    pathnameRef.current = pathname;
    isRecurringPopupRouteRef.current = isRecurringPopupRoute;
  }, [pathname, isRecurringPopupRoute]);

  // Track scroll position for shadow enhancement (rAF-throttled)
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const next = window.scrollY > 20;
        setIsScrolled((prev) => (prev === next ? prev : next));
        ticking = false;
      });
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll when mobile menu drawer is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
    return undefined;
  }, [mobileMenuOpen]);

  // Global event listener for modal triggers across the page
  useEffect(() => {
    const handleOpenEnquiry = (e: Event) => {
      const customEvent = e as CustomEvent<{ course?: string; source?: string }>;
      setSelectedCourse(customEvent.detail?.course || "MBA");
      setEnquirySource(customEvent.detail?.source || "Navbar");
      if (isRecurringPopupRouteRef.current) {
        initialAutoPopupPathRef.current = pathnameRef.current;
      }
      setIsEnquiryOpen(true);
    };

    window.addEventListener("open-enquiry-modal", handleOpenEnquiry);

    return () => {
      window.removeEventListener("open-enquiry-modal", handleOpenEnquiry);
    };
  }, []);

  // Auto-popup Enquiry Modal:
  // - On blog & news pages (/blogs, /blogs/[slug], /news, /news/[slug]):
  //   opens 1st time after 3 seconds on page open, then re-opens after a 10 second delay until submitted in this session
  // - On all other pages: opens once per session after 10 seconds unless already submitted
  useEffect(() => {
    if (isEnquiryOpen) {
      return;
    }

    if (isRecurringPopupRoute) {
      try {
        if (sessionStorage.getItem("ignou_session_enquiry_submitted") === "true") {
          return;
        }
      } catch {
        // Ignore storage access errors
      }

      const isInitialForRoute = initialAutoPopupPathRef.current !== pathname;
      const delayMs = isInitialForRoute ? 3000 : 10000;

      const timer = setTimeout(() => {
        try {
          if (sessionStorage.getItem("ignou_session_enquiry_submitted") === "true") {
            return;
          }
        } catch {
          // Ignore storage access errors
        }
        initialAutoPopupPathRef.current = pathname;
        const isNews = pathname === "/news" || pathname.startsWith("/news/");
        const routePrefix = isNews ? "/news" : "/blogs";
        const delayLabel = isInitialForRoute ? "3s" : "10s";
        const sourcePrefix = isNews
          ? `News Auto Popup (${delayLabel})`
          : `Blog Auto Popup (${delayLabel})`;
        const itemSlug = pathname.slice(routePrefix.length).replace(/^\/+/, "").trim();
        setSelectedCourse("MBA");
        setEnquirySource(
          itemSlug ? `${sourcePrefix} - ${itemSlug}` : sourcePrefix
        );
        setIsEnquiryOpen(true);
      }, delayMs);

      return () => clearTimeout(timer);
    }

    try {
      const alreadySubmitted = localStorage.getItem("ignou_enquiry_submitted");
      if (alreadySubmitted === "true") {
        return;
      }
      const alreadyAutoOpened = sessionStorage.getItem("ignou_modal_auto_opened");
      if (alreadyAutoOpened === "true") {
        return;
      }
    } catch {
      // Ignore storage access errors
    }

    const timer = setTimeout(() => {
      try {
        const alreadySubmitted = localStorage.getItem("ignou_enquiry_submitted");
        if (alreadySubmitted === "true") {
          return;
        }
        sessionStorage.setItem("ignou_modal_auto_opened", "true");
        setEnquirySource("Auto Popup (10s)");
        setIsEnquiryOpen(true);
      } catch {
        setIsEnquiryOpen(true);
      }
    }, 10000); // exactly 10 seconds

    return () => clearTimeout(timer);
  }, [isRecurringPopupRoute, pathname, isEnquiryOpen]);

  // Close dropdown when pressing Escape key or clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveDropdown(null);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Dropdown hover handlers with forgiving delay and no jitter
  const handleMouseEnter = (menu: string) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setActiveDropdown(menu);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 250);
  };

  const toggleMobileAccordion = (menu: string) => {
    setMobileAccordion(mobileAccordion === menu ? null : menu);
  };

  return (
    <>
      {/* MAIN HEADER NAVIGATION BAR - ALL IN ONE SINGLE LINE */}
      <header
        ref={navRef}
        className={`sticky top-0 z-40 bg-white/95 backdrop-blur-md transition-all duration-200 border-b ${isScrolled
          ? "border-slate-200/90 shadow-md shadow-slate-900/5 py-2.5"
          : "border-slate-100 shadow-xs py-3"
          }`}
      >
        <div className="site-container">
          <div className="flex items-center justify-between gap-2 sm:gap-3 lg:gap-3 xl:gap-5 flex-nowrap whitespace-nowrap">

            {/* BRAND LOGO AREA (LEFT: EDUKYU LOGO) */}
            <Link
              href="/"
              className="shrink-0 flex items-center group focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-lg p-0.5 whitespace-nowrap"
            >
              {/* Edukyu Official Logo */}
              <div className="shrink-0 flex items-center">
                <Image
                  src="/edukyu-logo.png"
                  alt="EduKyu Logo"
                  width={110}
                  height={32}
                  className="h-7 sm:h-8 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                  priority
                />
              </div>
            </Link>

            {/* DESKTOP NAVIGATION LINKS (MIDDLE - STRICTLY ONE LINE) */}
            <nav className="hidden lg:flex items-center gap-0.5 xl:gap-2 font-sans shrink-0 whitespace-nowrap">

              {/* 1. Distance Courses */}
              <div
                className="relative shrink-0"
                onMouseEnter={() => handleMouseEnter("distance")}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  type="button"
                  onClick={() => setActiveDropdown(activeDropdown === "distance" ? null : "distance")}
                  className={`flex items-center gap-1 xl:gap-1.5 px-1.5 xl:px-3 py-2 text-[12.5px] xl:text-[14px] font-semibold rounded-lg transition-colors whitespace-nowrap ${activeDropdown === "distance"
                    ? "text-[#009FE3] bg-sky-50 shadow-2xs"
                    : "text-slate-800 hover:text-[#009FE3] hover:bg-slate-50"
                    }`}
                >
                  <span>Distance Courses</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${activeDropdown === "distance" ? "rotate-180 text-[#009FE3]" : ""
                      }`}
                  />
                </button>

                {/* Dropdown Menu - Distance Courses (2 Columns, Centered in Middle of Menu) */}
                {activeDropdown === "distance" && (
                  <CourseDropdownPanel
                    ugCourses={navMenu.distanceUg}
                    pgCourses={navMenu.distancePg}
                    footerLabel="UGC-DEB Approved Distance Degrees"
                    onSelect={() => setActiveDropdown(null)}
                  />
                )}
              </div>

              {/* 5. Blogs */}
              <Link
                href="/blogs"
                className="px-1.5 xl:px-3 py-2 text-[12.5px] xl:text-[14px] font-semibold text-slate-800 hover:text-[#009FE3] hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Blogs
              </Link>

              {/* 6. News */}
              <Link
                href="/news"
                className="px-1.5 xl:px-3 py-2 text-[12.5px] xl:text-[14px] font-semibold text-slate-800 hover:text-[#009FE3] hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                News
              </Link>
            </nav>

            {/* RIGHT ACTION BUTTON (COMPARE UNIVERSITIES & MOBILE TRIGGER - ONE LINE) */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0 whitespace-nowrap">
              {/* "Compare Universities" Primary Button - Hidden on mobile to prevent overlapping hamburger */}
              <a
                href="https://edukyu.com/compare-colleges"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex items-center justify-center px-3.5 lg:px-4 xl:px-5 py-2 sm:py-2.5 text-xs xl:text-sm font-bold text-white bg-[#009FE3] hover:bg-[#008ec9] rounded-lg shadow-xs hover:shadow transition-all whitespace-nowrap shrink-0 active:scale-[0.98] cursor-pointer"
              >
                Compare Universities
              </a>

              {/* Mobile Menu Hamburger Trigger */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-lg text-slate-700 hover:text-sky-600 hover:bg-slate-100 border border-slate-200 transition-colors shrink-0"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* MOBILE RESPONSIVE DRAWER / PANEL */}
        {mobileMenuOpen && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileMenuOpen(false);
            }}
            className="lg:hidden absolute inset-x-0 top-full h-[calc(100dvh-56px)] sm:h-[calc(100dvh-60px)] bg-slate-900/40 backdrop-blur-xs z-50 overflow-y-auto overscroll-contain animate-in fade-in duration-200"
          >
            <div className="bg-white border-b border-slate-200 shadow-xl px-4 sm:px-5 py-4 md:py-6 space-y-4 max-h-full overflow-y-auto animate-in slide-in-from-top-2">

              {/* Accordion Menu List */}
              <div className="space-y-1 divide-y divide-slate-100 font-sans">
                {/* Accordion 1: Distance Courses */}
                <div className="pt-2">
                  <button
                    onClick={() => toggleMobileAccordion("distance")}
                    className="w-full flex items-center justify-between py-2 text-left font-bold text-slate-900 text-base"
                  >
                    <span>Distance Courses</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 transition-transform ${mobileAccordion === "distance" ? "rotate-180 text-sky-600" : ""
                        }`}
                    />
                  </button>
                  {mobileAccordion === "distance" && (
                    <div className="pl-3 pr-2 py-2 space-y-2 text-sm text-slate-600 animate-in slide-in-from-top-1">
                      <div className="font-semibold text-xs text-sky-700 uppercase">Undergraduate (UG)</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {navMenu.distanceUg.map((item) => (
                          <Link
                            key={`${item.href}-${item.code}`}
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className="p-2.5 rounded-lg bg-slate-50 font-medium text-slate-800 truncate"
                          >
                            {item.title}
                          </Link>
                        ))}
                        <Link href="/ug-programs" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-lg bg-slate-50 font-medium text-[#009FE3]">All UG Programs →</Link>
                      </div>
                      <div className="font-semibold text-xs text-indigo-700 uppercase pt-2">Postgraduate (PG)</div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        {navMenu.distancePg.map((item) => (
                          <Link
                            key={`${item.href}-${item.code}`}
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className="p-2.5 rounded-lg bg-slate-50 font-medium text-slate-800 truncate"
                          >
                            {item.title}
                          </Link>
                        ))}
                        <Link href="/pg-programs" onClick={() => setMobileMenuOpen(false)} className="p-2.5 rounded-lg bg-slate-50 font-medium text-indigo-600">All PG Programs →</Link>
                      </div>
                    </div>
                  )}
                </div>

                {/* Blogs Link */}
                <div className="pt-2">
                  <Link
                    href="/blogs"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-base font-bold text-slate-900 hover:text-sky-600"
                  >
                    Blogs &amp; Admission Guides
                  </Link>
                </div>

                {/* News Link */}
                <div className="pt-2">
                  <Link
                    href="/news"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2 text-base font-bold text-slate-900 hover:text-sky-600"
                  >
                    News &amp; Updates
                  </Link>
                </div>
              </div>

              {/* Mobile Quick Action Buttons */}
              <div className="pt-4 border-t border-slate-200 space-y-2.5">
                <a
                  href="https://edukyu.com/compare-colleges"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-[#009FE3] shadow-md cursor-pointer"
                >
                  <Scale className="w-4 h-4" />
                  Compare Top Universities
                </a>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold">
                  <Link
                    href="/ignou-admission-status"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                  >
                    <User className="w-3.5 h-3.5 text-sky-600" /> Student Portal
                  </Link>
                  <a
                    href={`tel:${supportPhone.replace(/\s+/g, "")}`}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600" /> {supportPhone}
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      <DisclaimerBroll />

      {/* MODALS */}
      {isEnquiryOpen && (
        <EnquiryModal
          isOpen={isEnquiryOpen}
          onClose={() => setIsEnquiryOpen(false)}
          defaultCourse={selectedCourse}
          source={enquirySource}
        />
      )}
    </>
  );
}
