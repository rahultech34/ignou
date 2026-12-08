import React from "react";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getNews, getSiteSettings } from "@/lib/admin-data";
import { ArrowRight, Newspaper, Clock } from "lucide-react";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";

export const metadata: Metadata = {
  title: "IGNOU News & Admission Updates 2026-27 | Latest Announcements",
  description:
    "Stay updated with the latest IGNOU news, admission dates, syllabus revisions, assignment submission guidelines, exam datesheets, hall tickets, and official student announcements.",
  alternates: {
    canonical: "/news",
  },
};

export default async function PublicNewsPage({
  searchParams,
}: {
  searchParams?: Promise<{ category?: string }>;
}) {
  await connection();
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const selectedCategory = resolvedSearchParams.category?.trim() || "all";

  const [newsList, siteSettings] = await Promise.all([
    getNews(),
    getSiteSettings(),
  ]);

  const publishedNews = newsList.filter((n) => n.status !== "draft");
  const categories = Array.from(
    new Set(publishedNews.map((n) => n.category).filter(Boolean))
  );
  const displayedNews =
    selectedCategory === "all"
      ? publishedNews
      : publishedNews.filter(
          (n) => n.category?.toLowerCase() === selectedCategory.toLowerCase()
        );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-sky-500 selection:text-white">
      <Navbar settings={siteSettings} />

      <main className="flex-1 flex flex-col">
        {/* Hero Header */}
        <section className="relative overflow-hidden bg-slate-950 text-white py-14 sm:py-20">
          <Image
            src="/IGNOU-img.webp"
            alt="Indira Gandhi National Open University (IGNOU)"
            fill
            sizes="100vw"
            quality={75}
            priority
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-slate-950/75" />

          <div className="site-container text-center relative z-10">
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
              IGNOU Student News &amp; Updates
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Comprehensive updates on Indira Gandhi National Open University admissions, syllabus revisions, assignment submissions, TEE hall tickets, and official announcements.
            </p>
          </div>
        </section>

        {/* News Cards Grid */}
        <section className="py-12 sm:py-16 flex-1">
          <div className="site-container">
            {categories.length > 0 && (
              <div className="mb-8 flex flex-wrap items-center gap-2">
                <Link
                  href="/news"
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                    selectedCategory === "all"
                      ? "bg-[#009FE3] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-600 hover:border-sky-300 hover:text-[#009FE3]"
                  }`}
                >
                  All News ({publishedNews.length})
                </Link>
                {categories.map((cat) => {
                  const active = selectedCategory.toLowerCase() === cat.toLowerCase();
                  return (
                    <Link
                      key={cat}
                      href={`/news?category=${encodeURIComponent(cat)}`}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                        active
                          ? "bg-[#009FE3] text-white shadow-xs"
                          : "bg-white border border-slate-200 text-slate-600 hover:border-sky-300 hover:text-[#009FE3]"
                      }`}
                    >
                      {cat}
                    </Link>
                  );
                })}
              </div>
            )}

            {displayedNews.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border border-slate-200 p-8 max-w-md mx-auto shadow-sm">
                <Newspaper className="w-12 h-12 text-[#009FE3] mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-900">News Coming Soon</h3>
                <p className="text-xs text-slate-500 mt-1">
                  New student news and official IGNOU updates will be published soon.
                </p>
                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                  <Link
                    href="/mba-specializations"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#009FE3] text-white text-xs font-bold shadow-md hover:bg-sky-600 transition-colors"
                  >
                    <span>MBA Specializations</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="/"
                    className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition-colors"
                  >
                    Return to Home
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 min-[1920px]:grid-cols-4 site-gutter">
                {displayedNews.map((item) => (
                  <article
                    key={item.id}
                    className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-xl hover:border-sky-300 transition-all duration-300 flex flex-col justify-between group"
                  >
                    <div>
                      {/* Featured / Cover Image */}
                      {item.coverImage ? (
                        <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                          <Image
                            src={item.coverImage}
                            alt={item.title}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      ) : (
                        <div className="aspect-video w-full bg-gradient-to-tr from-sky-100 via-indigo-50 to-blue-50 flex items-center justify-center text-[#009FE3]">
                          <Newspaper className="w-10 h-10 opacity-50" />
                        </div>
                      )}

                      <div className="p-6">
                        {item.category && (
                          <Link
                            href={`/news?category=${encodeURIComponent(item.category)}`}
                            className="inline-block mb-2.5 px-2.5 py-0.5 rounded-full bg-sky-50 text-[#009FE3] text-[11px] font-bold hover:bg-sky-100 transition-colors"
                          >
                            {item.category}
                          </Link>
                        )}
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-[#009FE3] transition-colors leading-snug">
                          <Link href={`/news/${item.slug}`}>{item.title}</Link>
                        </h2>

                        <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
                          <Clock className="w-3 h-3" />
                          <span>
                            {item.readTime ||
                              `${Math.max(2, Math.ceil((item.content || "").split(/\s+/).length / 200))} min read`}
                          </span>
                        </div>

                        {item.excerpt && (
                          <p className="mt-2 text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                            {item.excerpt}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-500 truncate max-w-[150px]">
                        By {item.author || "Academic Team"}
                      </span>
                      <Link
                        href={`/news/${item.slug}`}
                        className="font-bold text-[#009FE3] hover:text-sky-700 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                      >
                        <span>Read News</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer settings={siteSettings} />
    </div>
  );
}
