import type { MetadataRoute } from "next";
import { getPrograms, getBlogs, getNews } from "@/lib/admin-data";
import { COURSE_GUIDE_PAGES } from "@/lib/course-guide-pages";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ignouadmission.edukyu.com";

  // Fetch dynamic collections
  const [programs, blogs, news] = await Promise.all([
    getPrograms().catch(() => []),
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

  // Distance Course Guide Pages
  const courseGuideRoutes: MetadataRoute.Sitemap = Object.keys(COURSE_GUIDE_PAGES).map(
    (route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    })
  );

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
    ...programRoutes,
    ...blogRoutes,
    ...newsRoutes,
  ];
}
