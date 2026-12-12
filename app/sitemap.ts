import type { MetadataRoute } from "next";
import { getBlogs, getNews, getPrograms } from "@/lib/admin-data";
import { getDynamicNavigationMenu } from "@/lib/navigation";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://ignouadmission.edukyu.com";
  const [navigation, programs, blogs, news] = await Promise.all([
    getDynamicNavigationMenu(),
    getPrograms().catch(() => []),
    getBlogs().catch(() => []),
    getNews().catch(() => []),
  ]);
  const now = new Date();
  const fixedRoutes = [
    "/",
    "/programs",
    "/ug-programs",
    "/pg-programs",
    "/blogs",
    "/news",
    "/ignou-admission-status",
    "/privacy-policy",
    "/terms-conditions",
  ];
  const navbarRoutes = [
    ...navigation.distanceUg.map((item) => item.href),
    ...navigation.distancePg.map((item) => item.href),
  ];
  const visibleRoutes = [...new Set([...fixedRoutes, ...navbarRoutes])];
  const staticRoutes: MetadataRoute.Sitemap = visibleRoutes.map((route) => ({
    url: `${baseUrl}${route === "/" ? "" : route}`,
    lastModified: now,
    changeFrequency: route === "/" || route === "/blogs" || route === "/news"
      ? "daily"
      : "weekly",
    priority: route === "/" ? 1 : 0.8,
  }));
  const programRoutes: MetadataRoute.Sitemap = programs
    .filter((program) => program.status === "published" || !program.status)
    .flatMap((program) => {
      const routes: MetadataRoute.Sitemap = [
        {
          url: `${baseUrl}/programs/${program.slug}`,
          lastModified: program.updatedAt ? new Date(program.updatedAt) : now,
          changeFrequency: "weekly",
          priority: 0.8,
        },
      ];
      if (program.type === "ug") {
        routes.push({
          url: `${baseUrl}/ug-programs/${program.slug}`,
          lastModified: program.updatedAt ? new Date(program.updatedAt) : now,
          changeFrequency: "weekly",
          priority: 0.8,
        });
      } else if (program.type === "pg") {
        routes.push({
          url: `${baseUrl}/pg-programs/${program.slug}`,
          lastModified: program.updatedAt ? new Date(program.updatedAt) : now,
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
      return routes;
    });
  const blogRoutes: MetadataRoute.Sitemap = blogs
    .filter((blog) => blog.status === "published")
    .map((blog) => ({
      url: `${baseUrl}/blogs/${blog.slug}`,
      lastModified: blog.updatedAt ? new Date(blog.updatedAt) : now,
      changeFrequency: "weekly",
      priority: 0.7,
    }));
  const newsRoutes: MetadataRoute.Sitemap = news
    .filter((article) => article.status === "published")
    .map((article) => ({
      url: `${baseUrl}/news/${article.slug}`,
      lastModified: article.updatedAt ? new Date(article.updatedAt) : now,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  return [...staticRoutes, ...programRoutes, ...blogRoutes, ...newsRoutes];
}
