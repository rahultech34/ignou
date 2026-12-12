import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck,
  Award,
  CheckCircle2,
  GraduationCap,
  BookOpen,
  Phone,
  PhoneCall,
  Mail,
} from "lucide-react";
import { SiteSettings } from "@/lib/types";
import { PORTAL_DISCLAIMER } from "@/lib/disclaimer";
import { getDynamicNavigationMenu } from "@/lib/navigation";

interface FooterProps {
  settings?: SiteSettings;
}

export default async function Footer({ settings }: FooterProps) {
  const navigation = await getDynamicNavigationMenu();

  // Use official EduKyu helpline details as default
  const phone =
    settings?.supportPhone && settings.supportPhone !== "1800-11-2345"
      ? settings.supportPhone
      : "+91 83368 89553";

  const email =
    settings?.supportEmail &&
    !settings.supportEmail.includes("distanceeducationschool.com")
      ? settings.supportEmail
      : "hi@edukyu.com";

  return (
    <footer className="bg-[#030619] text-slate-300 font-sans border-t border-slate-900/80 relative overflow-hidden">
      {/* Subtle IGNOU Cyan & Blue Ambient Glow */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#009FE3]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-blue-950/20 rounded-full blur-3xl pointer-events-none" />

      <div className="site-container pt-14 pb-10 relative z-10">
        
        {/* Responsive Grid: 4 cols (mobile), 8 cols (tablet), 12 cols (laptop/desktop) */}
        <div className="site-grid items-start">
          
          {/* COLUMN 1: Brand & Accreditation */}
          <div className="col-span-4 md:col-span-4 lg:col-span-3 min-w-0 space-y-4">
            
            {/* Brand Logo */}
            <div className="flex items-center">
              <div className="bg-white px-2.5 py-1.5 rounded-lg inline-flex items-center shadow-xs shrink-0">
                <Image
                  src="/edukyu-logo.png"
                  alt="EduKyu Logo"
                  width={90}
                  height={24}
                  className="h-5 w-auto object-contain"
                />
              </div>
            </div>

            {/* University Description */}
            <p className="text-xs text-slate-400 leading-relaxed">
              Established in 1985 under an Act of Parliament, offering pioneer distance education programs
              recognized by UGC-DEB and AICTE with NAAC A++ university grade equivalence.
            </p>

            {/* Trust Checkmarks */}
            <div className="space-y-2 pt-1 text-xs text-slate-300 font-medium">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>UGC-DEB & AICTE Recognized Degrees</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#009FE3] shrink-0" />
                <span>NAAC A++ Accredited Central University</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Direct Admissions without CUET Requirement</span>
              </div>
            </div>

          </div>

          {/* COLUMN 2: UG PROGRAMS */}
          <div className="col-span-2 md:col-span-2 lg:col-span-2 min-w-0 space-y-3">
            <div className="flex items-center gap-2 text-white font-bold text-xs sm:text-sm tracking-wider uppercase mb-3.5 sm:whitespace-nowrap">
              <GraduationCap className="w-4 h-4 text-[#009FE3] shrink-0" />
              <span>UG PROGRAMS</span>
            </div>

            <ul className="space-y-2 text-xs sm:text-[13px] text-slate-400 font-medium">
              {navigation.distanceUg.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-white transition-colors block truncate">
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* COLUMN 3: PG PROGRAMS */}
          <div className="col-span-2 md:col-span-2 lg:col-span-2 min-w-0 space-y-3">
            <div className="flex items-center gap-2 text-white font-bold text-xs sm:text-sm tracking-wider uppercase mb-3.5 sm:whitespace-nowrap">
              <BookOpen className="w-4 h-4 text-[#009FE3] shrink-0" />
              <span>PG PROGRAMS</span>
            </div>

            <ul className="space-y-2 text-xs sm:text-[13px] text-slate-400 font-medium">
              {navigation.distancePg.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-white transition-colors block truncate">
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* COLUMN 4: QUICK LINKS */}
          <div className="col-span-4 sm:col-span-2 md:col-span-4 lg:col-span-2 min-w-0 space-y-3">
            <div className="text-white font-bold text-xs sm:text-sm tracking-wider uppercase mb-3.5 sm:whitespace-nowrap">
              QUICK LINKS
            </div>

            <ul className="space-y-2 text-xs sm:text-[13px] text-slate-400 font-medium">
              <li>
                <a href="#disclaimer" className="hover:text-white transition-colors block truncate">
                  Disclaimer Policy
                </a>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-white transition-colors block truncate">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms-conditions" className="hover:text-white transition-colors block truncate">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 5: CONTACT US */}
          <div className="col-span-4 sm:col-span-2 md:col-span-4 lg:col-span-3 min-w-0 space-y-4">
            <div className="flex items-center gap-2 text-white font-bold text-xs sm:text-sm tracking-wider uppercase mb-3.5 sm:whitespace-nowrap">
              <Phone className="w-4 h-4 text-[#009FE3] shrink-0" />
              <span>CONTACT US</span>
            </div>

            {/* Phone Block */}
            <div className="min-w-0">
              <div className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                PHONE NUMBER
              </div>
              <a
                href={`tel:${phone.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-2 text-white hover:text-[#009FE3] font-extrabold text-sm sm:text-base tracking-wide transition-colors"
              >
                <PhoneCall className="w-4 h-4 text-[#009FE3] shrink-0" />
                <span className="break-words sm:whitespace-nowrap">{phone}</span>
              </a>
            </div>

            {/* Email Block */}
            <div className="pt-1 min-w-0">
              <div className="text-[10px] sm:text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                EMAIL ADDRESS
              </div>
              <a
                href={`mailto:${email}`}
                className="inline-flex items-center gap-2 text-white hover:text-[#009FE3] font-extrabold text-xs sm:text-sm tracking-wide transition-colors max-w-full"
              >
                <Mail className="w-4 h-4 text-[#009FE3] shrink-0" />
                <span className="break-all">{email}</span>
              </a>
            </div>
          </div>

        </div>

        {/* Bottom Horizontal Divider & Legal Bar */}
        <div className="mt-10 sm:mt-14 pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 text-center sm:text-left">
          <div>
            © {new Date().getFullYear()} EduKyu • Independent University Information & Admission Guidance Portal.
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
            <Link href="/privacy-policy" className="hover:text-slate-300 transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms-conditions" className="hover:text-slate-300 transition-colors">
              Terms &amp; Conditions
            </Link>
            <Link href="#disclaimer" className="hover:text-slate-300 transition-colors">
              Disclaimer
            </Link>
          </div>
        </div>

        {/* Bottom Disclaimer */}
        <div
          id="disclaimer"
          className="mt-6 pt-5 border-t border-slate-900/80 scroll-mt-24 text-center sm:text-left"
        >
          <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
            <span className="font-bold text-amber-400 uppercase tracking-wider mr-1.5">
              Disclaimer:
            </span>
            {PORTAL_DISCLAIMER}
          </p>
        </div>

      </div>
    </footer>
  );
}
