import React from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";
import { StudentZoneGuidePage } from "@/components/public/StudentZoneGuidePage";
import { getCmsPageByRoute, getSiteSettings } from "@/lib/admin-data";
import { getCurrentAdmin } from "@/lib/auth";
import { isNavbarPageRoute } from "@/lib/navigation";
import type { StudentZonePageData } from "@/lib/student-zone-pages";
import type { SiteSettings } from "@/lib/types";

interface StaticGuideRouteProps {
  page: StudentZonePageData;
  settings?: SiteSettings;
}

export async function StaticGuideRoute({ page, settings }: StaticGuideRouteProps) {
  await connection();
  const [cmsPage, liveSettings] = await Promise.all([
    getCmsPageByRoute(page.route),
    settings ? Promise.resolve(settings) : getSiteSettings(),
  ]);

  if (
    !(await isNavbarPageRoute(page.route)) ||
    cmsPage?.isDeleted ||
    cmsPage?.showInNavbar === false
  ) {
    notFound();
  }

  if (cmsPage && cmsPage.status === "draft") {
    const admin = await getCurrentAdmin();
    if (!admin) {
      notFound();
    }
  }

  const resolvedPage: StudentZonePageData = cmsPage || page;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-sky-500 selection:text-white">
      <Navbar settings={liveSettings} />
      <main className="flex-1 flex flex-col">
        <StudentZoneGuidePage page={resolvedPage} />
      </main>
      <Footer settings={liveSettings} />
    </div>
  );
}
