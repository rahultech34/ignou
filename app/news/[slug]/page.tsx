import React from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getNewsBySlug, getNewsRedirectBySlug, getNews, getSiteSettings } from "@/lib/admin-data";
import { getCurrentAdmin } from "@/lib/auth";
import { sanitizePublicHtml, sanitizeSafeUrl, sanitizeSchemaMarkup } from "@/lib/sanitize";
import {
  inferVideoMimeType,
  normalizeGoogleFormEmbedUrl,
  toYouTubeEmbedUrl,
} from "@/lib/blog-media";
import {
  Calendar,
  Clock,
  ArrowRight,
  Phone,
  Tag,
  HelpCircle,
} from "lucide-react";
import Navbar from "@/app/components/Navbar";
import Footer from "@/app/components/Footer";
import { AdmissionForm } from "@/components/public/AdmissionForm";
import { OpenEnquiryButton } from "@/components/public/OpenEnquiryButton";
import { calculateReadingTime } from "@/lib/blog-constants";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ preview?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const newsItem = await getNewsBySlug(slug);

  if (!newsItem) {
    return {
      title: "News Not Found | IGNOU Portal",
    };
  }

  if (newsItem.status === "draft") {
    const admin = await getCurrentAdmin();
    if (!admin) {
      return {
        title: "News Not Found | IGNOU Portal",
      };
    }
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://ignouadmission.edukyu.com";

  const keywordList = [
    ...(newsItem.metaKeywords
      ? newsItem.metaKeywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean)
      : []),
    ...(newsItem.tags || []),
  ];

  const explicitCanonical = sanitizeSafeUrl(newsItem.canonicalUrl);
  const resolvedCanonical =
    explicitCanonical ||
    (newsItem.isCanonical ? `${siteUrl}/news/${newsItem.slug}` : undefined);

  return {
    title:
      newsItem.metaTitle ||
      `${newsItem.title} | IGNOU News & Updates 2026`,
    description:
      newsItem.metaDescription ||
      newsItem.excerpt ||
      "Read verified IGNOU news updates, admission announcements, assignment submission steps, and exam schedules.",
    ...(resolvedCanonical
      ? {
          alternates: {
            canonical: resolvedCanonical,
          },
        }
      : {}),
    robots:
      newsItem.status === "draft" ? { index: false, follow: false } : undefined,
    keywords:
      keywordList.length > 0
        ? Array.from(new Set(keywordList))
        : ["IGNOU News", "IGNOU Admission", "IGNOU Assignment", "IGNOU TEE Exam"],
    openGraph: {
      title: newsItem.metaTitle || newsItem.title,
      description: newsItem.metaDescription || newsItem.excerpt,
      url: `${siteUrl}/news/${newsItem.slug}`,
      images: newsItem.coverImage ? [{ url: newsItem.coverImage }] : undefined,
      type: "article",
      publishedTime: newsItem.createdAt,
      modifiedTime: newsItem.updatedAt || newsItem.createdAt,
      authors: [newsItem.author || "IGNOU Advisory Team"],
    },
    twitter: {
      card: "summary_large_image",
      title: newsItem.metaTitle || newsItem.title,
      description: newsItem.metaDescription || newsItem.excerpt,
      images: newsItem.coverImage ? [newsItem.coverImage] : undefined,
    },
  };
}

export default async function NewsDetailPage({ params, searchParams }: Props) {
  await connection();
  const { slug } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const isPreviewQuery = resolvedSearchParams?.preview === "1";

  const [newsItem, allNews, siteSettings] = await Promise.all([
    getNewsBySlug(slug),
    getNews(),
    getSiteSettings(),
  ]);

  if (!newsItem) {
    const redirectRule = await getNewsRedirectBySlug(slug);
    if (redirectRule) {
      if (redirectRule.type === "302") {
        redirect(redirectRule.to);
      }
      permanentRedirect(redirectRule.to);
    }
    notFound();
  }

  if (newsItem.status === "draft") {
    const admin = await getCurrentAdmin();
    if (!admin) {
      notFound();
    }
  } else if (
    !isPreviewQuery &&
    (newsItem.redirectType === "301" || newsItem.redirectType === "302") &&
    newsItem.redirectUrl
  ) {
    const safeRedirectTarget = sanitizeSafeUrl(newsItem.redirectUrl);
    if (safeRedirectTarget) {
      if (newsItem.redirectType === "301") {
        permanentRedirect(safeRedirectTarget);
      }
      redirect(safeRedirectTarget);
    }
  }

  // Related news excluding current item
  const relatedNews = allNews
    .filter((n) => n.id !== newsItem.id && n.status !== "draft")
    .slice(0, 3);
  const readingTime = calculateReadingTime(newsItem.content, newsItem.readTime);

  // Phone from settings
  const phone =
    siteSettings?.supportPhone && siteSettings.supportPhone !== "1800-11-2345"
      ? siteSettings.supportPhone
      : "+91 83368 89553";

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://ignouadmission.edukyu.com";

  const newsJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: newsItem.metaTitle || newsItem.title,
    description: newsItem.metaDescription || newsItem.excerpt || "",
    image: newsItem.coverImage
      ? newsItem.coverImage.startsWith("http")
        ? newsItem.coverImage
        : `${siteUrl}${newsItem.coverImage}`
      : undefined,
    datePublished: newsItem.createdAt,
    dateModified: newsItem.updatedAt || newsItem.createdAt,
    author: {
      "@type": "Person",
      name: newsItem.author || "IGNOU EduKyu Editorial Team",
    },
    publisher: {
      "@type": "Organization",
      name: siteSettings?.portalName || "Edukyu x IGNOU Portal",
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteUrl}/news/${newsItem.slug}`,
    },
    articleSection: newsItem.category || undefined,
    keywords: newsItem.tags && newsItem.tags.length > 0 ? newsItem.tags.join(", ") : undefined,
  };

  const customSchemaJson = sanitizeSchemaMarkup(newsItem.schemaMarkup);
  const validFaqs = (newsItem.faqs || []).filter((f) => f.question?.trim() && f.answer?.trim());
  const faqJsonLd =
    validFaqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: validFaqs.map((f) => ({
            "@type": "Question",
            name: f.question.trim(),
            acceptedAnswer: {
              "@type": "Answer",
              text: f.answer.trim(),
            },
          })),
        }
      : null;

  const extraYoutubeVideos = (newsItem.youtubeVideos || []).filter((v) => {
    const embed = toYouTubeEmbedUrl(v.url);
    return embed && !newsItem.content.includes(embed);
  });
  const extraUploadedVideos = (newsItem.uploadedVideos || []).filter(
    (v) => v.url && !newsItem.content.includes(v.url)
  );
  const googleFormEmbed = newsItem.googleFormUrl
    ? normalizeGoogleFormEmbedUrl(newsItem.googleFormUrl)
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 selection:bg-sky-500 selection:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(newsJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      )}
      {customSchemaJson && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: customSchemaJson.replace(/</g, "\\u003c"),
          }}
        />
      )}
      <Navbar settings={siteSettings} />

      <main className="flex-1 flex flex-col">
        {/* Draft Banner if applicable */}
        {newsItem.status === "draft" && (
          <div className="bg-amber-400 text-slate-950 px-4 py-2 text-center text-xs font-bold tracking-wide">
            Admin Preview Mode — This news item is currently a Draft and hidden from the public.
          </div>
        )}

        {/* 2-Column Main Section: Content on Left (8 cols), Sticky Form on Right (4 cols) */}
        <section className="py-8 sm:py-12 flex-1">
          <div className="site-container">
            <div className="site-grid items-start">

              {/* LEFT COLUMN: Main News Content (8 cols) */}
              <article className="col-span-4 md:col-span-8 lg:col-span-8 bg-white rounded-3xl p-5 sm:p-8 lg:p-10 xl:p-12 border border-slate-200/80 shadow-xs space-y-6 sm:space-y-7 min-w-0">
                {/* Category & Read Time */}
                <div className="flex flex-wrap items-center gap-3">
                  {newsItem.category && (
                    <Link
                      href={`/news?category=${encodeURIComponent(newsItem.category)}`}
                      className="px-3 py-1 rounded-full bg-sky-50 text-[#009FE3] text-xs font-bold hover:bg-sky-100 transition-colors"
                    >
                      {newsItem.category}
                    </Link>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500 font-medium">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{readingTime}</span>
                  </span>
                </div>

                {/* News Main Title */}
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 leading-tight">
                  {newsItem.title}
                </h1>

                {/* Author & Published Date Row */}
                <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-slate-100 text-xs sm:text-sm text-slate-600">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-500 to-[#0b2545] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                      {(newsItem.author || "A")[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">
                        {newsItem.author || "Academic Advisory Team"}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        IGNOU Guidance Division • EduKyu
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-slate-500 text-xs">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>Updated {new Date(newsItem.updatedAt || newsItem.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>
                  </div>
                </div>

                {/* Header Background & Foreground Images */}
                {(newsItem.headerBgImage || newsItem.headerFgImage) && (
                  <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-100 shadow-xs flex items-center justify-center">
                    {newsItem.headerBgImage && (
                      <Image
                        src={newsItem.headerBgImage}
                        alt={newsItem.headerBgAlt || newsItem.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 66vw"
                        className="object-cover"
                      />
                    )}
                    {newsItem.headerFgImage && (
                      <div className="relative z-10 max-w-[65%] max-h-[75%] p-2 sm:p-4">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={newsItem.headerFgImage}
                          alt={newsItem.headerFgAlt || newsItem.title}
                          className="max-h-36 sm:max-h-64 w-auto rounded-xl shadow-2xl object-contain"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Featured / Cover Image */}
                {newsItem.coverImage && (
                  <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-100 shadow-xs">
                    <Image
                      src={newsItem.coverImage}
                      alt={newsItem.coverImageAlt || newsItem.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 66vw"
                      priority
                      className="object-cover"
                    />
                  </div>
                )}

                {/* Excerpt Callout */}
                {newsItem.excerpt && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-sky-50/70 border-l-4 border-[#009FE3] text-slate-700 text-sm sm:text-base leading-relaxed italic">
                    {newsItem.excerpt}
                  </div>
                )}

                {/* Rich News Body Content */}
                <div className="prose prose-slate max-w-none overflow-x-hidden prose-headings:text-slate-900 prose-headings:font-bold prose-h2:text-xl sm:prose-h2:text-2xl prose-h2:mt-8 prose-h2:mb-3 prose-p:text-slate-700 prose-p:leading-relaxed prose-p:text-sm sm:prose-p:text-base prose-li:text-slate-700 prose-a:text-[#009FE3] prose-a:font-semibold hover:prose-a:underline [&_table]:block [&_table]:overflow-x-auto [&_img]:max-w-full [&_img]:h-auto [&_video]:w-full [&_video]:max-w-full [&_video]:rounded-2xl [&_iframe]:w-full [&_iframe]:aspect-video [&_iframe]:rounded-2xl">
                  {newsItem.content.includes("<") && newsItem.content.includes(">") ? (
                    <div dangerouslySetInnerHTML={{ __html: sanitizePublicHtml(newsItem.content) }} />
                  ) : (
                    <div className="space-y-4 text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                      {newsItem.content}
                    </div>
                  )}
                </div>

                {/* Extra Videos (YouTube & Uploaded) */}
                {(extraYoutubeVideos.length > 0 || extraUploadedVideos.length > 0) && (
                  <div className="space-y-4 pt-6 border-t border-slate-100">
                    <h2 className="text-xl font-extrabold text-slate-900">Videos</h2>
                    <div className="space-y-5">
                      {extraYoutubeVideos.map((video, idx) => {
                        const embed = toYouTubeEmbedUrl(video.url);
                        if (!embed) return null;
                        return (
                          <div key={video.id || idx} className="space-y-2">
                            {video.title && (
                              <h3 className="text-sm font-bold text-slate-800">{video.title}</h3>
                            )}
                            <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 bg-black">
                              <iframe
                                src={embed}
                                title={video.title || `${newsItem.title} Video ${idx + 1}`}
                                className="w-full h-full"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                loading="lazy"
                              />
                            </div>
                          </div>
                        );
                      })}
                      {extraUploadedVideos.map((video, idx) => (
                        <figure key={video.id || idx} className="space-y-1.5">
                          <video
                            controls
                            preload="metadata"
                            playsInline
                            aria-label={video.alt || `${newsItem.title} Video ${idx + 1}`}
                            className="w-full rounded-2xl border border-slate-200 bg-black"
                          >
                            <source
                              src={video.url}
                              type={inferVideoMimeType(video.url, video.mimeType)}
                            />
                          </video>
                          {video.alt && (
                            <figcaption className="text-xs text-slate-500">
                              {video.alt}
                            </figcaption>
                          )}
                        </figure>
                      ))}
                    </div>
                  </div>
                )}

                {/* FAQ Section */}
                {validFaqs.length > 0 && !newsItem.content.includes('data-blog-faq="true"') && (
                  <div className="space-y-4 pt-6 border-t border-slate-100">
                    <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
                      <HelpCircle className="w-5 h-5 text-[#009FE3]" />
                      <span>Frequently Asked Questions</span>
                    </h2>
                    <div className="space-y-3">
                      {validFaqs.map((faq, idx) => (
                        <details
                          key={idx}
                          className="group rounded-2xl border border-slate-200 bg-slate-50/70 p-4 open:bg-white open:shadow-xs transition-all"
                        >
                          <summary className="cursor-pointer font-bold text-sm sm:text-base text-slate-900 list-none flex items-center justify-between gap-3">
                            <span>{faq.question}</span>
                            <span className="text-[#009FE3] text-lg font-bold group-open:rotate-45 transition-transform">
                              +
                            </span>
                          </summary>
                          <p className="mt-2.5 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                            {faq.answer}
                          </p>
                        </details>
                      ))}
                    </div>
                  </div>
                )}

                {/* Embedded Google Form */}
                {googleFormEmbed && !newsItem.content.includes(googleFormEmbed) && (
                  <div className="pt-6 border-t border-slate-100">
                    <iframe
                      src={googleFormEmbed}
                      title="Registration Form"
                      className="w-full h-[420px] sm:h-[540px] rounded-2xl border border-slate-200"
                      loading="lazy"
                    />
                  </div>
                )}

                {/* Custom Form HTML */}
                {newsItem.customFormHtml?.trim() && !newsItem.content.includes("<form") && (
                  <div
                    className="pt-6 border-t border-slate-100 prose prose-slate max-w-none overflow-x-auto [&_table]:block [&_table]:overflow-x-auto"
                    dangerouslySetInnerHTML={{
                      __html: sanitizePublicHtml(newsItem.customFormHtml),
                    }}
                  />
                )}

                {/* News Tags */}
                {newsItem.tags && newsItem.tags.length > 0 && (
                  <div className="pt-6 border-t border-slate-100">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-500 flex items-center gap-1 mr-1">
                        <Tag className="w-3.5 h-3.5" /> Tags:
                      </span>
                      {newsItem.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Need Admission Help Bottom Callout */}
                <div className="mt-8 p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-[#0b2545] to-slate-900 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-lg">
                  <div className="space-y-1.5 text-center sm:text-left">
                    <h3 className="text-lg sm:text-xl font-black">
                      Need Direct Assistance with IGNOU Admissions?
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md">
                      Get instant assistance with course eligibility, syllabus books, assignment submissions, and exam hall tickets.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full sm:w-auto">
                    <a
                      href={`tel:${phone.replace(/\s+/g, "")}`}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 backdrop-blur-md transition-colors"
                    >
                      <Phone className="w-4 h-4 text-emerald-400" />
                      <span>{phone}</span>
                    </a>
                    <OpenEnquiryButton
                      course="MBA"
                      source={`News Bottom CTA - ${newsItem.slug}`}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#ffcc00] hover:bg-[#e6b800] text-[#0b2545] text-xs font-extrabold shadow-md transition-all active:scale-95 cursor-pointer"
                    >
                      <span>Get Free Guidance</span>
                      <ArrowRight className="w-4 h-4 text-[#0b2545]" />
                    </OpenEnquiryButton>
                  </div>
                </div>
              </article>

              {/* RIGHT COLUMN: Sticky Sidebar with Form */}
              <aside
                id="counseling-form"
                className="col-span-4 md:col-span-8 lg:col-span-4 lg:sticky lg:top-[96px] self-start z-20 w-full max-w-[420px] lg:max-w-[440px] mx-auto lg:ml-auto scroll-mt-28"
              >
                {/* Quick Admission Counseling Form (Sticks below navbar) */}
                <AdmissionForm
                  formTitle="Get Free IGNOU Counseling"
                  formSubtitle="Direct Admission Assistance · 100% Free Service"
                  source={`News Sidebar - ${newsItem.slug}`}
                />
              </aside>

            </div>
          </div>
        </section>

        {/* RELATED NEWS SECTION AT BOTTOM */}
        {relatedNews.length > 0 && (
          <section className="py-12 bg-white border-t border-slate-200/80">
            <div className="site-container">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
                <div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                    Related News &amp; Updates
                  </h3>
                </div>
                <Link
                  href="/news"
                  className="text-xs font-bold text-[#009FE3] hover:text-sky-700 inline-flex items-center gap-1 transition-colors"
                >
                  <span>View All News</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 site-gutter">
                {relatedNews.map((item) => (
                  <Link
                    key={item.id}
                    href={`/news/${item.slug}`}
                    className="bg-slate-50 hover:bg-white p-6 rounded-2xl border border-slate-200/80 hover:border-sky-300 hover:shadow-lg transition-all group flex flex-col justify-between"
                  >
                    <div>
                      <h4 className="text-base font-bold text-slate-900 group-hover:text-[#009FE3] transition-colors leading-snug line-clamp-2">
                        {item.title}
                      </h4>
                      {item.excerpt && (
                        <p className="mt-2 text-xs text-slate-500 line-clamp-3 leading-relaxed">
                          {item.excerpt}
                        </p>
                      )}
                    </div>
                    <div className="mt-5 pt-3.5 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-[#009FE3]">
                      <span>Read Full News</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer settings={siteSettings} />
    </div>
  );
}
