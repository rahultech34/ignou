import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";
import { IgnouAdmissionPage } from "@/components/public/IgnouAdmissionPage";
import { StudentZoneGuidePage } from "@/components/public/StudentZoneGuidePage";
import { getCmsPageByRoute, getSiteSettings } from "@/lib/admin-data";
import { getCurrentAdmin } from "@/lib/auth";
import { buildGuideMetadata } from "@/lib/guide-metadata";

const META_TITLE = "IGNOU Admission: Eligibility, Process & Programmes";
const META_DESCRIPTION =
  "Explore IGNOU Admission: eligibility, programmes, documents and how IGNOU Online Admission works. A simple step-by-step guide before you apply.";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const cmsPage = await getCmsPageByRoute("/ignou-admission");
  if (cmsPage?.isDeleted) {
    return { title: "Page Not Found | IGNOU Portal" };
  }
  if (cmsPage) {
    if (cmsPage.status === "draft") {
      const admin = await getCurrentAdmin();
      if (!admin) {
        return { title: "Page Not Found | IGNOU Portal" };
      }
    }
    return buildGuideMetadata(cmsPage);
  }

  return {
    title: META_TITLE,
    description: META_DESCRIPTION,
    openGraph: {
      title: META_TITLE,
      description: META_DESCRIPTION,
      images: [{ url: "/IGNOU-img.webp" }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: META_TITLE,
      description: META_DESCRIPTION,
      images: ["/IGNOU-img.webp"],
    },
  };
}

export default async function IgnouAdmissionStaticPage() {
  await connection();
  const [cmsPage, siteSettings] = await Promise.all([
    getCmsPageByRoute("/ignou-admission"),
    getSiteSettings(),
  ]);

  if (cmsPage?.isDeleted) {
    notFound();
  }

  if (cmsPage) {
    if (cmsPage.status === "draft") {
      const admin = await getCurrentAdmin();
      if (!admin) {
        notFound();
      }
    }

    return (
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-sky-500 selection:text-white">
        <Navbar settings={siteSettings} />
        <main className="flex-1 flex flex-col">
          <StudentZoneGuidePage page={cmsPage} />
        </main>
        <Footer settings={siteSettings} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-sky-500 selection:text-white">
      <Navbar settings={siteSettings} />
      <main className="flex-1 flex flex-col">
        <IgnouAdmissionPage />
      </main>
      <Footer settings={siteSettings} />
    </div>
  );
}
