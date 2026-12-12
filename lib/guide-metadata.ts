import type { Metadata } from "next";
import type { StudentZonePageData } from "@/lib/student-zone-pages";
import { sanitizeSafeUrl } from "@/lib/sanitize";

export function buildGuideMetadata(pageData: StudentZonePageData): Metadata {
  const canonicalUrl =
    sanitizeSafeUrl(pageData.canonicalUrl) || pageData.route;

  return {
    title: pageData.metaTitle,
    description: pageData.metaDescription,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: pageData.metaTitle,
      description: pageData.metaDescription,
      url: canonicalUrl,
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
