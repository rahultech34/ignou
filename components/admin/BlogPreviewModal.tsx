"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, X, Clock, ExternalLink } from "lucide-react";
import { sanitizePublicHtml } from "@/lib/sanitize";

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
  excerpt?: string;
  content: string;
  tags?: string[];
  showPublicLink?: boolean;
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
  excerpt,
  content,
  tags = [],
  showPublicLink = false,
}: BlogPreviewModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#009FE3]" />
            <span className="text-sm font-extrabold text-slate-900">Article Preview</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold uppercase">
              {status}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {showPublicLink && status === "published" && slug && (
              <Link
                href={`/blogs/${slug}`}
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

        <div className="p-6 sm:p-10 overflow-y-auto space-y-6">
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
            {title.trim() || "Untitled Article"}
          </h1>

          <div className="text-xs text-slate-500 pb-4 border-b border-slate-100">
            By <strong className="text-slate-800">{author.trim() || "Editorial Team"}</strong>
          </div>

          {coverImage && (
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
              <Image
                src={coverImage}
                alt={title || "Cover preview"}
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
            className="prose prose-slate max-w-none prose-headings:text-slate-900 prose-headings:font-bold prose-a:text-[#009FE3]"
            dangerouslySetInnerHTML={{
              __html: sanitizePublicHtml(
                content || '<p class="text-slate-400">No article body yet.</p>'
              ),
            }}
          />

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
