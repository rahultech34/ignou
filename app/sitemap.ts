import type { MetadataRoute } from "next";
import { getPrograms, getMbaSpecializations, getBlogs, getNews } from "@/lib/admin-data";
import { COURSE_GUIDE_PAGES } from "@/lib/course-guide-pages";
import {
  MBA_SPECIALIZATION_STATIC_PAGES,
  getCanonicalMbaSlug,
} from "@/lib/mba-specializations-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ignouadmission.edukyu.com";

  // Fetch dynamic collections
  const [programs, mbaSpecs, blogs, news] = await Promise.all([
    getPrograms().catch(() => []),
    getMbaSpecializations().catch(() => []),
    getBlogs().catch(() => []),
    getNews().catch(() => []),
  ]);

  // Static directory & student zone pages
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/programs`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/mba-specializations`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ug-programs`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/pg-programs`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/blogs`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/news`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-admission`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ignou-bed-admission`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ignou-admission-status`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-re-registration`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-hall-ticket`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-gradecard`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-exam-date-sheet`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-exam-result`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-courses-fees-list`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/ignou-assignment`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-deb-id`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-study-material`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-helpline-number`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-previous-year-question-paper`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-regional-center`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/ignou-digital-degree-download-process`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  // Distance & Online Course Guide Pages
  const courseGuideRoutes: MetadataRoute.Sitemap = Object.keys(COURSE_GUIDE_PAGES).map(
    (route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    })
  );

  // Static MBA Specialization Pages (/mba/...)
  const staticMbaRoutes: MetadataRoute.Sitemap = Object.keys(
    MBA_SPECIALIZATION_STATIC_PAGES
  ).map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));
  const staticMbaRouteSet = new Set(Object.keys(MBA_SPECIALIZATION_STATIC_PAGES));

  // Dynamic Programs (UG, PG, Certificates)
  const programRoutes: MetadataRoute.Sitemap = programs
    .filter((p) => p.status === "published" || !p.status)
    .flatMap((p) => {
      const routes: MetadataRoute.Sitemap = [
        {
          url: `${baseUrl}/programs/${p.slug}`,
          lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
          changeFrequency: "weekly",
          priority: 0.8,
        },
      ];
      if (p.type === "ug") {
        routes.push({
          url: `${baseUrl}/ug-programs/${p.slug}`,
          lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
          changeFrequency: "weekly",
          priority: 0.8,
        });
      } else if (p.type === "pg") {
        routes.push({
          url: `${baseUrl}/pg-programs/${p.slug}`,
          lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(),
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
      return routes;
    });

  // Dynamic MBA Specializations (deduplicated against static /mba/... routes)
  const mbaRoutes: MetadataRoute.Sitemap = mbaSpecs
    .filter((m) => m.status === "published" || !m.status)
    .map((m) => ({
      route: `/mba/${getCanonicalMbaSlug(m.slug)}`,
      updatedAt: m.updatedAt,
    }))
    .filter((m) => !staticMbaRouteSet.has(m.route))
    .map((m) => ({
      url: `${baseUrl}${m.route}`,
      lastModified: m.updatedAt ? new Date(m.updatedAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  // Dynamic Blog Posts
  const blogRoutes: MetadataRoute.Sitemap = blogs
    .filter((b) => b.status === "published" || !b.status)
    .map((b) => ({
      url: `${baseUrl}/blogs/${b.slug}`,
      lastModified: b.updatedAt ? new Date(b.updatedAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  // Dynamic News Posts
  const newsRoutes: MetadataRoute.Sitemap = news
    .filter((n) => n.status === "published" || !n.status)
    .map((n) => ({
      url: `${baseUrl}/news/${n.slug}`,
      lastModified: n.updatedAt ? new Date(n.updatedAt) : new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  return [
    ...staticRoutes,
    ...courseGuideRoutes,
    ...staticMbaRoutes,
    ...programRoutes,
    ...mbaRoutes,
    ...blogRoutes,
    ...newsRoutes,
  ];
}
