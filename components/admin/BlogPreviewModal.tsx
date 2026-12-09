"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, X, Clock, ExternalLink, HelpCircle } from "lucide-react";
import { sanitizePublicHtml } from "@/lib/sanitize";
import { BlogFAQ, BlogUploadedVideo, BlogYouTubeVideo } from "@/lib/types";
import {
  inferVideoMimeType,
  normalizeGoogleFormEmbedUrl,
  toYouTubeEmbedUrl,
} from "@/lib/blog-media";

interface BlogPreviewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  slug?: string;
  status: "draft" | "published";
  category: string;
  readTime: string;
  author: string;
  coverImage?: string;
  coverImageAlt?: string;
  headerBgImage?: string;
  headerBgAlt?: string;
  headerFgImage?: string;
  headerFgAlt?: string;
  excerpt?: string;
  content: string;
  tags?: string[];
  youtubeVideos?: BlogYouTubeVideo[];
  uploadedVideos?: BlogUploadedVideo[];
  faqs?: BlogFAQ[];
  customFormHtml?: string;
  googleFormUrl?: string;
  showPublicLink?: boolean;
  mode?: "blog" | "news";
}

export function BlogPreviewModal({
  open,
  onClose,
  title,
  slug,
  status,
  category,
  readTime,
  author,
  coverImage,
  coverImageAlt,
  headerBgImage,
  headerBgAlt,
  headerFgImage,
  headerFgAlt,
  excerpt,
  content,
  tags = [],
  youtubeVideos = [],
  uploadedVideos = [],
  faqs = [],
  customFormHtml,
  googleFormUrl,
  showPublicLink = false,
  mode = "blog",
}: BlogPreviewModalProps) {
  if (!open) return null;
  const isNews = mode === "news";
  const publicBasePath = isNews ? "/news" : "/blogs";

  const extraYoutube = youtubeVideos.filter((v) => {
    const embed = toYouTubeEmbedUrl(v.url);
    return embed && !content.includes(embed);
  });

  const extraUploadedVideos = uploadedVideos.filter(
    (v) => v.url && !content.includes(v.url)
  );

  const validFaqs = faqs.filter((f) => f.question.trim() && f.answer.trim());
  const googleEmbed = googleFormUrl ? normalizeGoogleFormEmbedUrl(googleFormUrl) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#009FE3]" />
            <span className="text-sm font-extrabold text-slate-900">
              {isNews ? "News Preview" : "Article Preview"}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold uppercase">
              {status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {showPublicLink && status === "published" && slug && (
              <Link
                href={`${publicBasePath}/${slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-[#009FE3] hover:border-[#009FE3]/40 text-xs font-semibold transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Live</span>
              </Link>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-200 cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 lg:p-10 overflow-y-auto space-y-6">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-sky-50 text-[#009FE3] font-bold">
              {category}
            </span>
            <span className="text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {readTime}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
            {title.trim() || (isNews ? "Untitled News" : "Untitled Article")}
          </h1>

          <div className="text-xs text-slate-500 pb-4 border-b border-slate-100">
            By <strong className="text-slate-800">{author.trim() || "Editorial Team"}</strong>
          </div>

          {(headerBgImage || headerFgImage) && (
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 flex items-center justify-center">
              {headerBgImage && (
                <Image
                  src={headerBgImage}
                  alt={headerBgAlt || title || "Header background"}
                  fill
                  className="object-cover"
                  unoptimized
                />
              )}
              {headerFgImage && (
                <div className="relative z-10 max-w-[65%] max-h-[75%] p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={headerFgImage}
                    alt={headerFgAlt || title || "Header foreground"}
                    className="max-h-56 w-auto rounded-xl shadow-2xl object-contain"
                  />
                </div>
              )}
            </div>
          )}

          {coverImage && (
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
              <Image
                src={coverImage}
                alt={coverImageAlt || title || "Cover preview"}
                fill
                className="object-cover"
                unoptimized
              />
            </div>
          )}

          {excerpt?.trim() && (
            <div className="p-4 rounded-2xl bg-sky-50/70 border-l-4 border-[#009FE3] text-slate-700 text-sm italic">
              {excerpt}
            </div>
          )}

          <div
            className="prose prose-slate max-w-none prose-headings:text-slate-900 prose-headings:font-bold prose-a:text-[#009FE3] [&_video]:rounded-xl [&_video]:max-w-full [&_iframe]:w-full [&_iframe]:aspect-video [&_iframe]:rounded-xl"
            dangerouslySetInnerHTML={{
              __html: sanitizePublicHtml(
                content || `<p class="text-slate-400">No ${isNews ? "news" : "article"} body yet.</p>`
              ),
            }}
          />

          {(extraYoutube.length > 0 || extraUploadedVideos.length > 0) && (
            <div className="space-y-4 pt-4 border-t border-slate-100">
              <h3 className="text-base font-extrabold text-slate-900">Videos</h3>
              <div className="space-y-4">
                {extraYoutube.map((video, idx) => {
                  const embed = toYouTubeEmbedUrl(video.url);
                  if (!embed) return null;
                  return (
                    <div key={video.id || idx} className="space-y-1.5">
                      {video.title && (
                        <p className="text-xs font-bold text-slate-700">{video.title}</p>
                      )}
                      <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 bg-black">
                        <iframe
                          src={embed}
                          title={video.title || `Video ${idx + 1}`}
                          className="w-full h-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    </div>
                  );
                })}
                {extraUploadedVideos.map((video, idx) => (
                  <div key={video.id || idx} className="space-y-1.5">
                    <video
                      controls
                      preload="metadata"
                      playsInline
                      aria-label={video.alt || `Uploaded video ${idx + 1}`}
                      className="w-full rounded-2xl border border-slate-200 bg-black"
                    >
                      <source
                        src={video.url}
                        type={inferVideoMimeType(video.url, video.mimeType)}
                      />
                    </video>
                    {video.alt && (
                      <p className="text-xs text-slate-500">{video.alt}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {validFaqs.length > 0 && !content.includes('data-blog-faq="true"') && (
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#009FE3]" />
                <span>Frequently Asked Questions</span>
              </h3>
              <div className="space-y-2.5">
                {validFaqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1"
                  >
                    <p className="text-sm font-bold text-slate-900">{faq.question}</p>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {googleEmbed && !content.includes(googleEmbed) && (
            <div className="space-y-2 pt-4 border-t border-slate-100">
              <h3 className="text-base font-extrabold text-slate-900">Form</h3>
              <iframe
                src={googleEmbed}
                title="Embedded Google Form"
                className="w-full h-[420px] sm:h-[520px] rounded-2xl border border-slate-200"
              />
            </div>
          )}

          {customFormHtml?.trim() && !content.includes("<form") && (
            <div
              className="pt-4 border-t border-slate-100 prose prose-slate max-w-none"
              dangerouslySetInnerHTML={{
                __html: sanitizePublicHtml(customFormHtml),
              }}
            />
          )}

          {tags.length > 0 && (
            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
