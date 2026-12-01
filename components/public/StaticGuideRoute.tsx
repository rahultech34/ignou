import React from "react";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";
import { StudentZoneGuidePage } from "@/components/public/StudentZoneGuidePage";
import type { StudentZonePageData } from "@/lib/student-zone-pages";
import type { SiteSettings } from "@/lib/types";

interface StaticGuideRouteProps {
  page: StudentZonePageData;
  settings?: SiteSettings;
}

export function StaticGuideRoute({ page, settings }: StaticGuideRouteProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-sky-500 selection:text-white">
      <Navbar settings={settings} />
      <main className="flex-1 flex flex-col">
        <StudentZoneGuidePage page={page} />
      </main>
      <Footer settings={settings} />
    </div>
  );
}
