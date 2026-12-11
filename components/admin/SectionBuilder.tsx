"use client";

import React, { useState } from "react";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Table as TableIcon,
  FileText,
  Columns,
  Layers,
} from "lucide-react";
import { CustomPageSection, CustomSectionLayout } from "@/lib/types";
import { createEmptyCustomSection } from "@/lib/custom-sections";
import { RichTextEditor } from "./RichTextEditor";
import { ImageUploader } from "./ImageUploader";

interface SectionBuilderProps {
  sections: CustomPageSection[];
  onChange: (sections: CustomPageSection[]) => void;
  title?: string;
  subtitle?: string;
}

const LAYOUT_OPTIONS: {
  value: CustomSectionLayout;
  label: string;
  hint: string;
}[] = [
  {
    value: "rich",
    label: "Rich Content & Media",
    hint: "Full editor with headings, lists, links, tables & inline images",
  },
  {
    value: "image-top",
    label: "Banner Image + Content",
    hint: "Full-width image on top with rich text below",
  },
  {
    value: "image-left",
    label: "Image Left + Content Right",
    hint: "Split 2-column layout with image on the left",
  },
  {
    value: "image-right",
    label: "Content Left + Image Right",
    hint: "Split 2-column layout with image on the right",
  },
  {
    value: "table",
    label: "Structured Data Table",
    hint: "Inline editable table (Fees, Dates, Comparison) + optional note",
  },
];

export function SectionBuilder({
  sections,
  onChange,
  title = "Custom Page Sections Builder",
  subtitle = "Add, edit, reorder, hide, or attach images & tables to custom sections on this page.",
}: SectionBuilderProps) {
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const normalizeOrder = (list: CustomPageSection[]): CustomPageSection[] =>
    list.map((sec, idx) => ({ ...sec, order: idx }));

  const handleAddSection = (layout: CustomSectionLayout = "rich") => {
    const next = createEmptyCustomSection(sections.length, layout);
    onChange(normalizeOrder([...sections, next]));
  };

  const handleUpdateSection = (
    id: string,
    patch: Partial<CustomPageSection>
  ) => {
    onChange(
      sections.map((sec) => (sec.id === id ? { ...sec, ...patch } : sec))
    );
  };

  const handleMoveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(normalizeOrder(copy));
  };

  const handleRemoveSection = (id: string) => {
    onChange(normalizeOrder(sections.filter((sec) => sec.id !== id)));
  };

  const toggleCollapse = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLayoutChange = (
    sec: CustomPageSection,
    nextLayout: CustomSectionLayout
  ) => {
    const patch: Partial<CustomPageSection> = { layout: nextLayout };
    if (
      nextLayout === "table" &&
      (!sec.tableRows || sec.tableRows.length === 0)
    ) {
      patch.tableRows = [
        ["Particular", "Details"],
        ["", ""],
      ];
      patch.hasTableHeader = true;
    }
    handleUpdateSection(sec.id, patch);
  };

  const updateTableCell = (
    sec: CustomPageSection,
    rIdx: number,
    cIdx: number,
    value: string
  ) => {
    const rows = (sec.tableRows || []).map((row, rowIndex) =>
      rowIndex === rIdx
        ? row.map((cell, colIndex) => (colIndex === cIdx ? value : cell))
        : row
    );
    handleUpdateSection(sec.id, { tableRows: rows });
  };

  const addTableRow = (sec: CustomPageSection) => {
    const rows = sec.tableRows && sec.tableRows.length > 0
      ? sec.tableRows
      : [["Particular", "Details"]];
    const colCount = Math.max(2, rows[0]?.length || 2);
    handleUpdateSection(sec.id, {
      tableRows: [...rows, Array.from({ length: colCount }, () => "")],
    });
  };

  const removeTableRow = (sec: CustomPageSection, rIdx: number) => {
    const rows = (sec.tableRows || []).filter((_, idx) => idx !== rIdx);
    handleUpdateSection(sec.id, { tableRows: rows });
  };

  const addTableColumn = (sec: CustomPageSection) => {
    const rows = sec.tableRows && sec.tableRows.length > 0
      ? sec.tableRows
      : [["Column 1"], [""]];
    handleUpdateSection(sec.id, {
      tableRows: rows.map((row, rIdx) => [
        ...row,
        rIdx === 0 ? `Column ${row.length + 1}` : "",
      ]),
    });
  };

  const removeTableColumn = (sec: CustomPageSection, cIdx: number) => {
    const rows = sec.tableRows || [];
    if (!rows[0] || rows[0].length <= 1) return;
    handleUpdateSection(sec.id, {
      tableRows: rows.map((row) => row.filter((_, idx) => idx !== cIdx)),
    });
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#009FE3]" />
            <span>{title}</span>
            <span className="px-2 py-0.5 rounded-full bg-sky-50 text-[#009FE3] text-xs font-bold border border-sky-100">
              {sections.length}
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-1">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleAddSection("rich")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#009FE3] hover:bg-[#0086bf] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Section</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddSection("image-left")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
            <span>+ Image Section</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddSection("table")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
          >
            <TableIcon className="w-3.5 h-3.5 text-indigo-600" />
            <span>+ Data Table</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {sections.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#009FE3] flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">
              No custom sections added yet
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Use custom sections to add career scope, scholarship info, fee breakdown tables, or promotional banners with images anywhere on this page.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => handleAddSection("rich")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#009FE3] hover:bg-[#0086bf] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Rich Content Section</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddSection("image-right")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
              <span>Add Image + Text Section</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddSection("table")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <TableIcon className="w-3.5 h-3.5 text-indigo-600" />
              <span>Add Fee / Info Table</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((sec, idx) => {
            const isCollapsed = Boolean(collapsedIds[sec.id]);
            const isVisible = sec.visible !== false;
            const showImageUploader =
              sec.layout === "image-top" ||
              sec.layout === "image-left" ||
              sec.layout === "image-right";

            return (
              <div
                key={sec.id}
                className={`rounded-2xl border transition-colors ${
                  isVisible
                    ? "border-slate-200 bg-slate-50/40"
                    : "border-amber-200 bg-amber-50/30"
                }`}
              >
                {/* Section Card Toolbar */}
                <div className="px-4 py-3 border-b border-slate-200/80 bg-white rounded-t-2xl flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-extrabold text-xs">
                      #{idx + 1}
                    </span>
                    <span className="font-bold text-xs sm:text-sm text-slate-900 truncate max-w-[220px] sm:max-w-md">
                      {sec.heading?.trim() || "Untitled Section"}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-[#009FE3] border border-sky-100">
                      {LAYOUT_OPTIONS.find((l) => l.value === sec.layout)?.label ||
                        "Rich Content"}
                    </span>
                    {!isVisible && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        Hidden on Site
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveSection(idx, -1)}
                      title="Move Up"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => handleMoveSection(idx, 1)}
                      title="Move Down"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateSection(sec.id, { visible: !isVisible })
                      }
                      title={isVisible ? "Hide Section" : "Show Section"}
                      className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                        isVisible
                          ? "text-emerald-600 hover:bg-emerald-50"
                          : "text-amber-600 hover:bg-amber-100"
                      }`}
                    >
                      {isVisible ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCollapse(sec.id)}
                      title={isCollapsed ? "Expand" : "Collapse"}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                    >
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronUp className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSection(sec.id)}
                      title="Delete Section"
                      className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Section Body */}
                {!isCollapsed && (
                  <div className="p-4 sm:p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Section Heading <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={sec.heading}
                          onChange={(e) =>
                            handleUpdateSection(sec.id, {
                              heading: e.target.value,
                            })
                          }
                          placeholder="e.g. Career Scope & Job Opportunities, Scholarship Details..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-[#009FE3] focus:ring-2 focus:ring-[#009FE3]/10 outline-none text-xs sm:text-sm font-semibold text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                          Section Layout
                        </label>
                        <select
                          value={sec.layout}
                          onChange={(e) =>
                            handleLayoutChange(
                              sec,
                              e.target.value as CustomSectionLayout
                            )
                          }
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs sm:text-sm font-medium outline-none focus:border-[#009FE3]"
                        >
                          {LAYOUT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Optional Image Uploader for Image Layouts */}
                    {showImageUploader && (
                      <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
                        <ImageUploader
                          compact
                          label="Section Image"
                          helper="Upload, pick from Media Library, or paste URL"
                          value={sec.imageUrl || ""}
                          onChange={(url) =>
                            handleUpdateSection(sec.id, { imageUrl: url })
                          }
                          altValue={sec.imageAlt || ""}
                          onAltChange={(alt) =>
                            handleUpdateSection(sec.id, { imageAlt: alt })
                          }
                          altPlaceholder="Describe section image (alt text)"
                        />
                      </div>
                    )}

                    {/* Inline Table Builder for Table Layout */}
                    {sec.layout === "table" && (
                      <div className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={sec.hasTableHeader !== false}
                              onChange={(e) =>
                                handleUpdateSection(sec.id, {
                                  hasTableHeader: e.target.checked,
                                })
                              }
                              className="rounded border-slate-300 text-[#009FE3]"
                            />
                            <span>First row is table header</span>
                          </label>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => addTableColumn(sec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                            >
                              <Columns className="w-3.5 h-3.5" />
                              <span>+ Column</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => addTableRow(sec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#009FE3] text-xs font-bold cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>+ Row</span>
                            </button>
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-xs">
                            <tbody className="divide-y divide-slate-200">
                              {(sec.tableRows || []).map((row, rIdx) => (
                                <tr
                                  key={rIdx}
                                  className={
                                    rIdx === 0 && sec.hasTableHeader !== false
                                      ? "bg-slate-100/80"
                                      : "bg-white"
                                  }
                                >
                                  {row.map((cell, cIdx) => (
                                    <td key={cIdx} className="p-1.5 min-w-[130px]">
                                      <div className="flex items-center gap-1">
                                        <input
                                          type="text"
                                          value={cell}
                                          onChange={(e) =>
                                            updateTableCell(
                                              sec,
                                              rIdx,
                                              cIdx,
                                              e.target.value
                                            )
                                          }
                                          placeholder={
                                            rIdx === 0 &&
                                            sec.hasTableHeader !== false
                                              ? `Header ${cIdx + 1}`
                                              : "Enter value..."
                                          }
                                          className={`w-full px-2.5 py-1.5 rounded-lg border border-slate-200 outline-none focus:border-[#009FE3] text-xs ${
                                            rIdx === 0 &&
                                            sec.hasTableHeader !== false
                                              ? "font-bold text-slate-900 bg-white"
                                              : "text-slate-700"
                                          }`}
                                        />
                                        {rIdx === 0 && row.length > 1 && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              removeTableColumn(sec, cIdx)
                                            }
                                            title="Remove column"
                                            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    </td>
                                  ))}
                                  <td className="p-1.5 w-10 text-right">
                                    {(sec.tableRows?.length || 0) > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => removeTableRow(sec, rIdx)}
                                        title="Remove row"
                                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Rich Text Content Editor */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        {sec.layout === "table"
                          ? "Intro / Additional Notes (Optional)"
                          : "Section Content (Rich Text, Lists, Links & Inline Images)"}
                      </label>
                      <RichTextEditor
                        value={sec.contentHtml || ""}
                        onChange={(html) =>
                          handleUpdateSection(sec.id, { contentHtml: html })
                        }
                        placeholder="Write section details, bullet points, links, or insert images..."
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Bottom Quick-Add Bar */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
            <span className="text-xs text-slate-500">
              Tip: Hidden sections stay saved in Draft/DB without showing on the live website.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleAddSection("rich")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#009FE3] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Section Below</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
