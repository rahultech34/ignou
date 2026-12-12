import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";
import { StudentZoneGuidePage } from "@/components/public/StudentZoneGuidePage";
import { getCmsPageByRoute, getSiteSettings } from "@/lib/admin-data";
import { getCurrentAdmin } from "@/lib/auth";
import { buildGuideMetadata } from "@/lib/guide-metadata";
import { isNavbarPageRoute } from "@/lib/navigation";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const page = await getCmsPageByRoute(`/${slug}`);

  if (
    !page ||
    !(await isNavbarPageRoute(page.route)) ||
    page.isDeleted ||
    page.showInNavbar === false
  ) {
    return {
      title: "Page Not Found | IGNOU Portal",
    };
  }

  if (page.status === "draft") {
    const admin = await getCurrentAdmin();
    if (!admin) {
      return {
        title: "Page Not Found | IGNOU Portal",
      };
    }
  }

  return buildGuideMetadata(page);
}

export default async function DynamicCmsPageRoute({ params }: Props) {
  await connection();
  const { slug } = await params;
  const [page, siteSettings] = await Promise.all([
    getCmsPageByRoute(`/${slug}`),
    getSiteSettings(),
  ]);

  if (
    !page ||
    !(await isNavbarPageRoute(page.route)) ||
    page.isDeleted ||
    page.showInNavbar === false
  ) {
    notFound();
  }

  if (page.status === "draft") {
    const admin = await getCurrentAdmin();
    if (!admin) {
      notFound();
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-sky-500 selection:text-white">
      <Navbar settings={siteSettings} />
      <main className="flex-1 flex flex-col">
        <StudentZoneGuidePage page={page} />
      </main>
      <Footer settings={siteSettings} />
    </div>
  );
}
