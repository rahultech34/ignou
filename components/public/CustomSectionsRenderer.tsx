"use client";

import React from "react";
import { CustomPageSection } from "@/lib/types";
import {
  getCustomSectionAnchorId,
  getVisibleCustomSections,
} from "@/lib/custom-sections";
import { sanitizePublicHtml, sanitizeSafeUrl } from "@/lib/sanitize";

interface CustomSectionsRendererProps {
  sections?: CustomPageSection[];
  cardClassName?: string;
}

const RICH_HTML_CLASSES =
  "text-sm sm:text-base text-slate-700 leading-relaxed space-y-3 overflow-x-hidden " +
  "[&_h2]:text-lg [&_h2]:sm:text-xl [&_h2]:font-extrabold [&_h2]:text-slate-900 [&_h2]:pt-2 " +
  "[&_h3]:text-base [&_h3]:sm:text-lg [&_h3]:font-bold [&_h3]:text-slate-900 [&_h3]:pt-1 " +
  "[&_p]:leading-relaxed [&_strong]:text-slate-900 [&_strong]:font-bold " +
  "[&_a]:text-[#009FE3] [&_a]:font-semibold [&_a]:hover:underline " +
  "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 " +
  "[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1.5 " +
  "[&_blockquote]:border-l-4 [&_blockquote]:border-[#009FE3] [&_blockquote]:pl-4 [&_blockquote]:py-1 [&_blockquote]:italic [&_blockquote]:text-slate-600 " +
  "[&_img]:max-w-full [&_img]:h-auto [&_img]:rounded-xl [&_img]:my-3 " +
  "[&_video]:w-full [&_video]:max-w-full [&_video]:rounded-xl " +
  "[&_iframe]:w-full [&_iframe]:aspect-video [&_iframe]:rounded-xl " +
  "[&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_table]:w-full [&_table]:border-collapse [&_table]:text-xs [&_table]:sm:text-sm [&_th]:bg-slate-100 [&_th]:text-left [&_th]:p-3 [&_th]:font-bold [&_th]:border [&_th]:border-slate-200 [&_td]:p-3 [&_td]:border [&_td]:border-slate-200";

function renderSectionImage(imageUrl?: string, alt?: string, className = "") {
  const safeSrc = sanitizeSafeUrl(imageUrl);
  if (!safeSrc) return null;

  return (
    <div className={`overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={safeSrc}
        alt={alt || "IGNOU section visual"}
        loading="lazy"
        className="w-full h-auto max-h-[380px] object-cover"
      />
    </div>
  );
}

function renderSectionTable(
  rows?: string[][],
  hasHeader = true
) {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const headerRow = hasHeader ? rows[0] : null;
  const bodyRows = hasHeader ? rows.slice(1) : rows;

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full text-left border-collapse text-xs sm:text-sm">
        {headerRow && (
          <thead className="bg-slate-100 text-slate-900">
            <tr>
              {headerRow.map((cell, cIdx) => (
                <th
                  key={cIdx}
                  className="px-4 py-3 font-extrabold border-b border-slate-200"
                >
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody className="divide-y divide-slate-100">
          {bodyRows.map((row, rIdx) => (
            <tr key={rIdx} className={rIdx % 2 === 0 ? "bg-white" : "bg-slate-50/60"}>
              {row.map((cell, cIdx) => (
                <td
                  key={cIdx}
                  className={`px-4 py-2.5 text-slate-700 ${
                    cIdx === 0 && hasHeader
                      ? "font-bold text-slate-900"
                      : "font-medium"
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CustomSectionsRenderer({
  sections,
  cardClassName = "bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4 scroll-mt-36",
}: CustomSectionsRendererProps) {
  const visibleSections = getVisibleCustomSections(sections);
  if (visibleSections.length === 0) return null;

  return (
    <>
      {visibleSections.map((sec, idx) => {
        const anchorId = getCustomSectionAnchorId(sec, idx);
        const sanitizedHtml = sec.contentHtml
          ? sanitizePublicHtml(sec.contentHtml)
          : "";
        const hasImage = Boolean(sanitizeSafeUrl(sec.imageUrl));

        return (
          <div key={sec.id || anchorId} id={anchorId} className={cardClassName}>
            {sec.heading && (
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                  {sec.heading}
                </h2>
              </div>
            )}

            {sec.layout === "image-top" && (
              <>
                {renderSectionImage(sec.imageUrl, sec.imageAlt)}
                {sanitizedHtml && (
                  <div
                    className={RICH_HTML_CLASSES}
                    dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
                  />
                )}
              </>
            )}

            {(sec.layout === "image-left" || sec.layout === "image-right") && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {sec.layout === "image-left" && hasImage && (
                  <div className="md:col-span-5">
                    {renderSectionImage(sec.imageUrl, sec.imageAlt)}
                  </div>
                )}

                <div
                  className={
                    hasImage ? "md:col-span-7 min-w-0" : "md:col-span-12 min-w-0"
                  }
                >
                  {sanitizedHtml && (
                    <div
                      className={RICH_HTML_CLASSES}
                      dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
                    />
                  )}
                </div>

                {sec.layout === "image-right" && hasImage && (
                  <div className="md:col-span-5">
                    {renderSectionImage(sec.imageUrl, sec.imageAlt)}
                  </div>
                )}
              </div>
            )}

            {sec.layout === "table" && (
              <>
                {sanitizedHtml && (
                  <div
                    className={RICH_HTML_CLASSES}
                    dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
                  />
                )}
                {renderSectionTable(sec.tableRows, sec.hasTableHeader !== false)}
              </>
            )}

            {(!sec.layout || sec.layout === "rich") && sanitizedHtml && (
              <div
                className={RICH_HTML_CLASSES}
                dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
              />
            )}
          </div>
        );
      })}
    </>
  );
}
