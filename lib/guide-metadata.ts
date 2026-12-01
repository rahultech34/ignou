import type { Metadata } from "next";
import type { StudentZonePageData } from "@/lib/student-zone-pages";

export function buildGuideMetadata(pageData: StudentZonePageData): Metadata {
  return {
    title: pageData.metaTitle,
    description: pageData.metaDescription,
    alternates: {
      canonical: pageData.route,
    },
    openGraph: {
      title: pageData.metaTitle,
      description: pageData.metaDescription,
      url: pageData.route,
      images: [{ url: "/IGNOU-img.webp" }],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: pageData.metaTitle,
      description: pageData.metaDescription,
      images: ["/IGNOU-img.webp"],
    },
  };
}
