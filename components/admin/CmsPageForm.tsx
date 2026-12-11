"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Save,
  ArrowLeft,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  BookOpen,
  Layers,
  LayoutTemplate,
  HelpCircle,
  Globe,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Table as TableIcon,
  List,
  ListOrdered,
  FileText,
  Heading2,
  Columns,
  Code2,
} from "lucide-react";
import {
  CmsContentBlock,
  CmsFaqItem,
  CmsPage,
  CmsPageGroup,
  CmsPageSection,
  CustomPageSection,
  NavbarMenuGroup,
} from "@/lib/types";
import { ImageUploader } from "./ImageUploader";
import { RichTextEditor } from "./RichTextEditor";
import { SectionBuilder } from "./SectionBuilder";

interface CmsPageFormProps {
  initialData?: CmsPage | null;
  isEdit?: boolean;
}

type EditorTab = "basic" | "sections" | "custom" | "faqs" | "seo";

function slugifyRouteSegment(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s/-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function createBlock(type: CmsContentBlock["type"]): CmsContentBlock {
  switch (type) {
    case "subheading":
      return { type: "subheading", text: "" };
    case "paragraph":
      return { type: "paragraph", rich: "" };
    case "ul":
      return { type: "ul", items: [""] };
    case "ol":
      return { type: "ol", items: [""] };
    case "table":
      return {
        type: "table",
        hasHeader: true,
        rows: [
          ["Particular", "Details"],
          ["", ""],
        ],
      };
    case "image":
      return { type: "image", src: "", alt: "", caption: "" };
    case "html":
      return { type: "html", html: "" };
  }
}

export function CmsPageForm({ initialData, isEdit = false }: CmsPageFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isBuiltInTemplate = Boolean(isEdit && initialData && !initialData.isCustomPage);

  const queryGroup = searchParams.get("group") as CmsPageGroup | null;
  const queryNavbarGroup = searchParams.get("navbarGroup") as NavbarMenuGroup | null;
  const queryReturnTo = searchParams.get("returnTo");
  const backHref = queryReturnTo || "/admin/pages";

  const [title, setTitle] = useState(initialData?.title || "");
  const [navLabel, setNavLabel] = useState(initialData?.navLabel || "");
  const [group, setGroup] = useState<CmsPageGroup>(
    initialData?.group || queryGroup || "custom"
  );
  const [route, setRoute] = useState(initialData?.route || "");
  const [defaultCourse, setDefaultCourse] = useState(
    initialData?.defaultCourse || "IGNOU"
  );
  const [status, setStatus] = useState<"published" | "draft">(
    initialData?.status || "published"
  );
  const [showInNavbar, setShowInNavbar] = useState<boolean>(
    initialData?.showInNavbar !== false && Boolean(isEdit && !initialData?.isCustomPage)
      ? true
      : initialData?.showInNavbar ?? Boolean(queryNavbarGroup)
  );
  const [navbarGroup, setNavbarGroup] = useState<NavbarMenuGroup>(
    initialData?.navbarGroup ||
      queryNavbarGroup ||
      (initialData?.group === "student-zone" || queryGroup === "student-zone"
        ? "student-zone"
        : "distance-ug")
  );
  const [heroImage, setHeroImage] = useState(initialData?.heroImage || "");
  const [heroImageAlt, setHeroImageAlt] = useState(
    initialData?.heroImageAlt || ""
  );
  const [heroIntro, setHeroIntro] = useState<string[]>(
    initialData?.heroIntro && initialData.heroIntro.length > 0
      ? initialData.heroIntro
      : [""]
  );

  const [sections, setSections] = useState<CmsPageSection[]>(
    initialData?.sections || []
  );
  const [customSections, setCustomSections] = useState<CustomPageSection[]>(
    initialData?.customSections || []
  );
  const [faqs, setFaqs] = useState<CmsFaqItem[]>(initialData?.faqs || []);

  const [metaTitle, setMetaTitle] = useState(initialData?.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(
    initialData?.metaDescription || ""
  );
  const [canonicalUrl, setCanonicalUrl] = useState(
    initialData?.canonicalUrl || ""
  );

  const [activeTab, setActiveTab] = useState<EditorTab>("basic");
  const [collapsedSections, setCollapsedSections] = useState<
    Record<number, boolean>
  >({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const computeSuggestedRoute = (
    rawTitle: string,
    _nextGroup?: CmsPageGroup,
    _nextNavGroup?: NavbarMenuGroup
  ) => {
    void _nextGroup;
    void _nextNavGroup;
    const seg = slugifyRouteSegment(rawTitle).replace(/^\/+/, "");
    if (!seg) return "";
    return `/${seg}`;
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (
      !isEdit &&
      (!route || route === computeSuggestedRoute(title, group, navbarGroup))
    ) {
      setRoute(computeSuggestedRoute(val, group, navbarGroup));
    }
    if (!navLabel || navLabel === title) {
      setNavLabel(val);
    }
  };

  const handleGroupChange = (nextGroup: CmsPageGroup) => {
    setGroup(nextGroup);
    if (nextGroup === "student-zone") {
      setNavbarGroup("student-zone");
    } else if (nextGroup === "course-guide" && navbarGroup === "student-zone") {
      setNavbarGroup("distance-ug");
    }
  };

  const handleNavbarGroupChange = (nextNavGroup: NavbarMenuGroup) => {
    setNavbarGroup(nextNavGroup);
    if (!isBuiltInTemplate) {
      if (nextNavGroup === "student-zone") {
        setGroup("student-zone");
      } else {
        setGroup("course-guide");
      }
    }
  };

  // Structured Section Helpers
  const addStructuredSection = () => {
    setSections((prev) => [
      ...prev,
      {
        heading: "",
        blocks: [{ type: "paragraph", rich: "" }],
      },
    ]);
  };

  const moveStructuredSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= sections.length) return;
    setSections((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const updateSectionHeading = (sIdx: number, heading: string) => {
    setSections((prev) =>
      prev.map((sec, idx) => (idx === sIdx ? { ...sec, heading } : sec))
    );
  };

  const removeStructuredSection = (sIdx: number) => {
    setSections((prev) => prev.filter((_, idx) => idx !== sIdx));
  };

  const addBlockToSection = (
    sIdx: number,
    blockType: CmsContentBlock["type"]
  ) => {
    setSections((prev) =>
      prev.map((sec, idx) =>
        idx === sIdx
          ? { ...sec, blocks: [...sec.blocks, createBlock(blockType)] }
          : sec
      )
    );
  };

  const updateBlock = (
    sIdx: number,
    bIdx: number,
    nextBlock: CmsContentBlock
  ) => {
    setSections((prev) =>
      prev.map((sec, idx) =>
        idx === sIdx
          ? {
              ...sec,
              blocks: sec.blocks.map((blk, blockIdx) =>
                blockIdx === bIdx ? nextBlock : blk
              ),
            }
          : sec
      )
    );
  };

  const moveBlock = (sIdx: number, bIdx: number, dir: -1 | 1) => {
    setSections((prev) =>
      prev.map((sec, idx) => {
        if (idx !== sIdx) return sec;
        const target = bIdx + dir;
        if (target < 0 || target >= sec.blocks.length) return sec;
        const nextBlocks = [...sec.blocks];
        const [moved] = nextBlocks.splice(bIdx, 1);
        nextBlocks.splice(target, 0, moved);
        return { ...sec, blocks: nextBlocks };
      })
    );
  };

  const removeBlock = (sIdx: number, bIdx: number) => {
    setSections((prev) =>
      prev.map((sec, idx) =>
        idx === sIdx
          ? { ...sec, blocks: sec.blocks.filter((_, bi) => bi !== bIdx) }
          : sec
      )
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    if (!title.trim()) {
      setError("Page title is required.");
      setSaving(false);
      return;
    }

    const finalRoute =
      route.trim() || computeSuggestedRoute(title, group) || "/new-page";

    const payload: Partial<CmsPage> = {
      ...(initialData?.id ? { id: initialData.id } : {}),
      key: initialData?.key || slugifyRouteSegment(finalRoute),
      route: finalRoute.startsWith("/") ? finalRoute : `/${finalRoute}`,
      group,
      title: title.trim(),
      navLabel: (navLabel || title).trim(),
      defaultCourse: defaultCourse.trim() || "IGNOU",
      status,
      heroImage: heroImage.trim(),
      heroImageAlt: heroImageAlt.trim(),
      heroIntro: heroIntro.map((p) => p.trim()).filter(Boolean),
      sections,
      customSections,
      faqs: faqs.filter((f) => f.question.trim().length > 0),
      metaTitle: (metaTitle || title).trim(),
      metaDescription: metaDescription.trim(),
      canonicalUrl: canonicalUrl.trim(),
      isDeleted: false,
      showInNavbar,
      navbarGroup,
      createdAt: initialData?.createdAt,
    };

    try {
      const url =
        isEdit && initialData?.id
          ? `/api/admin/pages/${initialData.id}`
          : "/api/admin/pages";
      const method = isEdit && initialData?.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save page.");
        setSaving(false);
        return;
      }

      setSuccess("Page saved successfully!");
      setSaving(false);

      if (!isEdit && data.page?.id) {
        const suffix = queryReturnTo
          ? `?returnTo=${encodeURIComponent(queryReturnTo)}`
          : "";
        setTimeout(() => {
          router.push(`/admin/pages/${data.page.id}${suffix}`);
          router.refresh();
        }, 700);
      } else {
        router.refresh();
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Network error while saving."
      );
      setSaving(false);
    }
  };

  const previewUrl = route || initialData?.route || "/";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            href={backHref}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            title="Back to List"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {isEdit
                ? `Edit: ${initialData?.navLabel || initialData?.title}`
                : "Create New Page / Guide"}
            </h2>
            <p className="text-xs text-slate-500">
              Edit structured content, add custom sections &amp; images, update FAQs, and publish.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isEdit && (
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-sky-200 bg-sky-50 text-[#009FE3] font-bold text-xs hover:bg-sky-100 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{status === "draft" ? "Preview Draft" : "View Live Page"}</span>
            </a>
          )}
          <Link
            href={backHref}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors"
          >
            Back
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#009FE3] hover:bg-[#0086bf] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#009FE3]/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>
                  {status === "published" ? "Save & Publish" : "Save as Draft"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Where This Appears Hint */}
      <div className="px-4 py-2.5 rounded-2xl bg-sky-50/70 border border-sky-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
        <span>
          <strong>Live Route:</strong>{" "}
          <code className="px-1.5 py-0.5 rounded bg-white border border-sky-200 font-mono text-[11px] text-[#009FE3]">
            {previewUrl}
          </code>
          {isBuiltInTemplate && (
            <span className="ml-2 text-slate-500">
              (Built-in route preserved — your CMS edits override default text safely)
            </span>
          )}
        </span>
        <span className="text-[11px] font-semibold text-slate-500">
          {sections.length} Structured + {customSections.length} Custom Sections
        </span>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-px">
        {[
          { id: "basic", label: "Basic & Hero Banner", icon: BookOpen },
          {
            id: "sections",
            label: `Page Sections (${sections.length})`,
            icon: Layers,
          },
          {
            id: "custom",
            label: `Add Custom Sections + Images (${customSections.length})`,
            icon: LayoutTemplate,
          },
          { id: "faqs", label: `FAQs (${faqs.length})`, icon: HelpCircle },
          { id: "seo", label: "SEO Metadata", icon: Globe },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as EditorTab)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? "border-[#009FE3] text-[#009FE3]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Basic & Hero */}
      {activeTab === "basic" && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Page H1 Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Distance BCA from IGNOU: Eligibility, Fees & Admission"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Publish Status
              </label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "published" | "draft")
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs sm:text-sm font-semibold outline-none focus:border-[#009FE3]"
              >
                <option value="published">Published Live</option>
                <option value="draft">Draft (Hidden from Public)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Page Group
              </label>
              <select
                value={group}
                disabled={isBuiltInTemplate}
                onChange={(e) =>
                  handleGroupChange(e.target.value as CmsPageGroup)
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs sm:text-sm outline-none focus:border-[#009FE3] disabled:bg-slate-50 disabled:text-slate-500"
              >
                <option value="custom">Custom Page (/slug)</option>
                <option value="course-guide">Distance Course Guide (/distance-*)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                URL Route <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                readOnly={isBuiltInTemplate}
                value={route}
                onChange={(e) => setRoute(e.target.value)}
                placeholder="/ignou-scholarship or /distance-bca-from-ignou"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs sm:text-sm text-slate-900 outline-none focus:border-[#009FE3] read-only:bg-slate-50 read-only:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Short Nav / Label
              </label>
              <input
                type="text"
                value={navLabel}
                onChange={(e) => setNavLabel(e.target.value)}
                placeholder="Distance BCA from IGNOU"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 outline-none focus:border-[#009FE3]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Default Course Code (for Inquiry Sidebar Form)
              </label>
              <input
                type="text"
                value={defaultCourse}
                onChange={(e) => setDefaultCourse(e.target.value)}
                placeholder="BCA, MBA, BAG, IGNOU"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs sm:text-sm text-slate-900 outline-none focus:border-[#009FE3]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Navbar Dropdown Menu Sync
              </label>
              <div className="flex flex-wrap items-center gap-3 p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showInNavbar}
                    onChange={(e) => setShowInNavbar(e.target.checked)}
                    className="rounded border-slate-300 text-[#009FE3] w-4 h-4"
                  />
                  <span>Show in Navbar</span>
                </label>

                <select
                  value={navbarGroup}
                  disabled={!showInNavbar}
                  onChange={(e) =>
                    handleNavbarGroupChange(e.target.value as NavbarMenuGroup)
                  }
                  className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs font-semibold outline-none focus:border-[#009FE3] disabled:opacity-50"
                >
                  <option value="distance-ug">Distance → UG</option>
                  <option value="distance-pg">Distance → PG</option>
                </select>
              </div>
            </div>
          </div>

          {/* Hero Intro Paragraphs */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Hero Intro Paragraphs
              </label>
              <button
                type="button"
                onClick={() => setHeroIntro((prev) => [...prev, ""])}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#009FE3] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Intro Paragraph</span>
              </button>
            </div>

            {heroIntro.map((para, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <textarea
                  rows={2}
                  value={para}
                  onChange={(e) =>
                    setHeroIntro((prev) =>
                      prev.map((p, i) => (i === idx ? e.target.value : p))
                    )
                  }
                  placeholder="Intro paragraph shown right below the Hero title..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 outline-none focus:border-[#009FE3]"
                />
                {heroIntro.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setHeroIntro((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Hero Banner Image */}
          <div className="pt-2 border-t border-slate-100">
            <ImageUploader
              label="Hero Banner Image (Optional — defaults to /IGNOU-img.webp)"
              helper="Upload, pick from Media Library, or paste URL"
              value={heroImage}
              onChange={setHeroImage}
              altValue={heroImageAlt}
              onAltChange={setHeroImageAlt}
              altPlaceholder="Describe hero image for SEO..."
            />
          </div>
        </div>
      )}

      {/* TAB 2: Structured Sections */}
      {activeTab === "sections" && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Existing &amp; Structured Page Sections
              </h3>
              <p className="text-xs text-slate-500">
                Edit existing headings, paragraphs, lists, tables, or insert images inside any section.
              </p>
            </div>
            <button
              type="button"
              onClick={addStructuredSection}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#009FE3] hover:bg-[#0086bf] text-white text-xs font-bold cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Structured Section</span>
            </button>
          </div>

          {sections.length === 0 ? (
            <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 text-center text-xs text-slate-500">
              No structured sections yet. Click &quot;Add Structured Section&quot; or use the &quot;Add Custom Sections + Images&quot; tab.
            </div>
          ) : (
            <div className="space-y-4">
              {sections.map((sec, sIdx) => {
                const collapsed = Boolean(collapsedSections[sIdx]);
                return (
                  <div
                    key={sIdx}
                    className="rounded-2xl border border-slate-200 bg-slate-50/40 overflow-hidden"
                  >
                    {/* Section Card Header */}
                    <div className="px-4 py-3 bg-white border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs">
                          #{sIdx + 1}
                        </span>
                        <span className="font-bold text-xs sm:text-sm text-slate-900 truncate max-w-[240px] sm:max-w-md">
                          {sec.heading || "Untitled Section"}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          ({sec.blocks.length} blocks)
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={sIdx === 0}
                          onClick={() => moveStructuredSection(sIdx, -1)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={sIdx === sections.length - 1}
                          onClick={() => moveStructuredSection(sIdx, 1)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsedSections((prev) => ({
                              ...prev,
                              [sIdx]: !prev[sIdx],
                            }))
                          }
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                          title={collapsed ? "Expand" : "Collapse"}
                        >
                          {collapsed ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronUp className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeStructuredSection(sIdx)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                          title="Delete Section"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {!collapsed && (
                      <div className="p-4 sm:p-5 space-y-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                            Section Heading
                          </label>
                          <input
                            type="text"
                            value={sec.heading}
                            onChange={(e) =>
                              updateSectionHeading(sIdx, e.target.value)
                            }
                            placeholder="Section title..."
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-xs sm:text-sm text-slate-900 outline-none focus:border-[#009FE3]"
                          />
                        </div>

                        {/* Blocks List */}
                        <div className="space-y-3">
                          {sec.blocks.map((blk, bIdx) => (
                            <div
                              key={bIdx}
                              className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#009FE3]">
                                  {blk.type === "ul"
                                    ? "Bullet List"
                                    : blk.type === "ol"
                                      ? "Numbered Steps"
                                      : blk.type}
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={bIdx === 0}
                                    onClick={() => moveBlock(sIdx, bIdx, -1)}
                                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={bIdx === sec.blocks.length - 1}
                                    onClick={() => moveBlock(sIdx, bIdx, 1)}
                                    className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => removeBlock(sIdx, bIdx)}
                                    className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {blk.type === "subheading" && (
                                <input
                                  type="text"
                                  value={blk.text}
                                  onChange={(e) =>
                                    updateBlock(sIdx, bIdx, {
                                      type: "subheading",
                                      text: e.target.value,
                                    })
                                  }
                                  placeholder="Subheading text..."
                                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm font-bold text-slate-900 outline-none focus:border-[#009FE3]"
                                />
                              )}

                              {blk.type === "paragraph" && (
                                <textarea
                                  rows={3}
                                  value={blk.rich}
                                  onChange={(e) =>
                                    updateBlock(sIdx, bIdx, {
                                      type: "paragraph",
                                      rich: e.target.value,
                                    })
                                  }
                                  placeholder="Paragraph text (supports <b>bold</b> and <LINK:/route>Label</LINK>)..."
                                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs sm:text-sm text-slate-800 outline-none focus:border-[#009FE3]"
                                />
                              )}

                              {(blk.type === "ul" || blk.type === "ol") && (
                                <div className="space-y-2">
                                  {blk.items.map((item, itemIdx) => (
                                    <div key={itemIdx} className="flex items-center gap-2">
                                      <span className="text-xs font-bold text-slate-400 w-5">
                                        {blk.type === "ol" ? `${itemIdx + 1}.` : "•"}
                                      </span>
                                      <input
                                        type="text"
                                        value={item}
                                        onChange={(e) => {
                                          const nextItems = blk.items.map((it, ii) =>
                                            ii === itemIdx ? e.target.value : it
                                          );
                                          updateBlock(sIdx, bIdx, {
                                            type: blk.type,
                                            items: nextItems,
                                          });
                                        }}
                                        placeholder="List item..."
                                        className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs sm:text-sm text-slate-800 outline-none focus:border-[#009FE3]"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const nextItems = blk.items.filter(
                                            (_, ii) => ii !== itemIdx
                                          );
                                          updateBlock(sIdx, bIdx, {
                                            type: blk.type,
                                            items: nextItems,
                                          });
                                        }}
                                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  ))}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(sIdx, bIdx, {
                                        type: blk.type,
                                        items: [...blk.items, ""],
                                      })
                                    }
                                    className="text-xs font-bold text-[#009FE3] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Add Item</span>
                                  </button>
                                </div>
                              )}

                              {blk.type === "table" && (
                                <div className="space-y-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                                      <input
                                        type="checkbox"
                                        checked={blk.hasHeader !== false}
                                        onChange={(e) =>
                                          updateBlock(sIdx, bIdx, {
                                            ...blk,
                                            hasHeader: e.target.checked,
                                          })
                                        }
                                      />
                                      <span>Header row</span>
                                    </label>
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(sIdx, bIdx, {
                                            ...blk,
                                            rows: blk.rows.map((r, ri) => [
                                              ...r,
                                              ri === 0 ? `Col ${r.length + 1}` : "",
                                            ]),
                                          })
                                        }
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                                      >
                                        <Columns className="w-3 h-3" />
                                        <span>+ Col</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const colLen = Math.max(
                                            2,
                                            blk.rows[0]?.length || 2
                                          );
                                          updateBlock(sIdx, bIdx, {
                                            ...blk,
                                            rows: [
                                              ...blk.rows,
                                              Array.from({ length: colLen }, () => ""),
                                            ],
                                          });
                                        }}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-50 text-[#009FE3] text-xs font-bold cursor-pointer"
                                      >
                                        <Plus className="w-3 h-3" />
                                        <span>+ Row</span>
                                      </button>
                                    </div>
                                  </div>
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-xs border-collapse">
                                      <tbody>
                                        {blk.rows.map((row, rIdx) => (
                                          <tr key={rIdx}>
                                            {row.map((cell, cIdx) => (
                                              <td key={cIdx} className="p-1 min-w-[120px]">
                                                <input
                                                  type="text"
                                                  value={cell}
                                                  onChange={(e) =>
                                                    updateBlock(sIdx, bIdx, {
                                                      ...blk,
                                                      rows: blk.rows.map((r, ri) =>
                                                        ri === rIdx
                                                          ? r.map((c, ci) =>
                                                              ci === cIdx
                                                                ? e.target.value
                                                                : c
                                                            )
                                                          : r
                                                      ),
                                                    })
                                                  }
                                                  className={`w-full px-2 py-1.5 rounded border border-slate-200 outline-none ${
                                                    rIdx === 0 &&
                                                    blk.hasHeader !== false
                                                      ? "font-bold bg-slate-50"
                                                      : ""
                                                  }`}
                                                />
                                              </td>
                                            ))}
                                            <td className="p-1 w-8">
                                              {blk.rows.length > 1 && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    updateBlock(sIdx, bIdx, {
                                                      ...blk,
                                                      rows: blk.rows.filter(
                                                        (_, ri) => ri !== rIdx
                                                      ),
                                                    })
                                                  }
                                                  className="p-1 text-rose-500 cursor-pointer"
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

                              {blk.type === "image" && (
                                <div className="space-y-2">
                                  <ImageUploader
                                    compact
                                    label="Section Block Image"
                                    value={blk.src}
                                    onChange={(url) =>
                                      updateBlock(sIdx, bIdx, {
                                        ...blk,
                                        src: url,
                                      })
                                    }
                                    altValue={blk.alt || ""}
                                    onAltChange={(alt) =>
                                      updateBlock(sIdx, bIdx, {
                                        ...blk,
                                        alt,
                                      })
                                    }
                                  />
                                  <input
                                    type="text"
                                    value={blk.caption || ""}
                                    onChange={(e) =>
                                      updateBlock(sIdx, bIdx, {
                                        ...blk,
                                        caption: e.target.value,
                                      })
                                    }
                                    placeholder="Optional image caption..."
                                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 outline-none"
                                  />
                                </div>
                              )}

                              {blk.type === "html" && (
                                <RichTextEditor
                                  value={blk.html}
                                  onChange={(html) =>
                                    updateBlock(sIdx, bIdx, {
                                      type: "html",
                                      html,
                                    })
                                  }
                                />
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Add Block Buttons inside section */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70">
                          <span className="text-[11px] font-bold text-slate-400 mr-1">
                            Add Block:
                          </span>
                          {[
                            { type: "paragraph" as const, label: "Paragraph", icon: FileText },
                            { type: "subheading" as const, label: "Subheading", icon: Heading2 },
                            { type: "ul" as const, label: "Bullet List", icon: List },
                            { type: "ol" as const, label: "Steps", icon: ListOrdered },
                            { type: "table" as const, label: "Table", icon: TableIcon },
                            { type: "image" as const, label: "Image", icon: ImageIcon },
                            { type: "html" as const, label: "Rich HTML", icon: Code2 },
                          ].map((btn) => {
                            const Icon = btn.icon;
                            return (
                              <button
                                key={btn.type}
                                type="button"
                                onClick={() => addBlockToSection(sIdx, btn.type)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-[#009FE3] hover:text-[#009FE3] text-slate-700 text-[11px] font-semibold cursor-pointer transition-colors"
                              >
                                <Icon className="w-3 h-3" />
                                <span>{btn.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Custom Sections Builder */}
      {activeTab === "custom" && (
        <SectionBuilder
          sections={customSections}
          onChange={setCustomSections}
          title="Custom Sections & Visual Blocks"
          subtitle="Add new rich-text sections, side-by-side image + text cards, banner images, or fee tables to this page."
        />
      )}

      {/* TAB 4: FAQs */}
      {activeTab === "faqs" && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Frequently Asked Questions
              </h3>
              <p className="text-xs text-slate-500">
                Add, edit, or reorder accordion FAQs for this page.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setFaqs((prev) => [...prev, { question: "", answer: "" }])
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-[#009FE3] hover:bg-sky-100 font-bold text-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add FAQ</span>
            </button>
          </div>

          {faqs.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              No FAQs added yet.
            </p>
          ) : (
            <div className="space-y-4">
              {faqs.map((faq, fIdx) => (
                <div
                  key={fIdx}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-400">
                      FAQ #{fIdx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFaqs((prev) => prev.filter((_, idx) => idx !== fIdx))
                      }
                      className="text-xs text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((item, idx) =>
                          idx === fIdx
                            ? { ...item, question: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Question..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-900 outline-none focus:border-[#009FE3]"
                  />
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) =>
                      setFaqs((prev) =>
                        prev.map((item, idx) =>
                          idx === fIdx
                            ? { ...item, answer: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Answer..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 outline-none focus:border-[#009FE3]"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: SEO */}
      {activeTab === "seo" && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Meta Title
            </label>
            <input
              type="text"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              placeholder="SEO title shown in Google results..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 outline-none focus:border-[#009FE3]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Meta Description
            </label>
            <textarea
              rows={3}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="120-160 character Google search snippet..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 outline-none focus:border-[#009FE3]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Canonical URL (Optional)
            </label>
            <input
              type="url"
              value={canonicalUrl}
              onChange={(e) => setCanonicalUrl(e.target.value)}
              placeholder={`https://ignouadmission.edukyu.com${previewUrl}`}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 outline-none focus:border-[#009FE3]"
            />
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Google Search Preview
            </div>
            <div className="text-xs text-emerald-700 truncate">
              https://ignouadmission.edukyu.com{previewUrl}
            </div>
            <div className="text-base font-semibold text-blue-700 truncate">
              {metaTitle || title || "Page Title"}
            </div>
            <p className="text-xs text-slate-600 line-clamp-2">
              {metaDescription || heroIntro[0] || "Page summary preview..."}
            </p>
          </div>
        </div>
      )}
    </form>
  );
}
