"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  PlusCircle,
  Search,
  Filter,
  Edit2,
  Trash2,
  RotateCcw,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Layers,
  Globe,
  GraduationCap,
} from "lucide-react";
import { AdminLayoutWrapper } from "@/components/admin/AdminLayoutWrapper";
import { CmsPage, CmsPageGroup, NavbarMenuGroup } from "@/lib/types";

export type CmsSectionMode =
  | "all"
  | "distance";

interface CmsPageListPageProps {
  sectionMode?: CmsSectionMode;
  initialSubFilter?: "all" | "ug" | "pg";
  secondaryLink?: { href: string; label: string };
}

const GROUP_LABELS: Record<CmsPageGroup, string> = {
  "course-guide": "Distance Course Guide",
  "student-zone": "Student Zone",
  custom: "Custom Page",
};

const GROUP_BADGE_CLASSES: Record<CmsPageGroup, string> = {
  "course-guide": "bg-sky-50 text-sky-700 border-sky-200",
  "student-zone": "bg-emerald-50 text-emerald-700 border-emerald-200",
  custom: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

function getPageNavbarGroup(page: CmsPage): NavbarMenuGroup {
  if (page.navbarGroup) return page.navbarGroup;
  const lower = page.route.toLowerCase();
  if (page.group === "student-zone" || lower.startsWith("/ignou-")) {
    return "student-zone";
  }
  const isUg = /^\/distance-(ba|bba|bca|bcom|bsc|bed|blis|bsw)-/i.test(lower);
  return isUg ? "distance-ug" : "distance-pg";
}

export function CmsPageListPage({
  sectionMode = "all",
  initialSubFilter = "all",
  secondaryLink,
}: CmsPageListPageProps) {
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [levelFilter, setLevelFilter] = useState<"all" | "ug" | "pg">(
    initialSubFilter
  );
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [confirmAction, setConfirmAction] = useState<{
    page: CmsPage;
    kind: "delete" | "reset" | "restore";
  } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const loadPages = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/pages");
      const data = await res.json();
      if (res.ok) {
        setPages(data.pages || []);
      }
    } catch (err) {
      console.error("Failed to fetch CMS pages:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/pages")
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (active && ok) {
          setPages(data.pages || []);
        }
      })
      .catch((err) => console.error("Failed to fetch CMS pages:", err))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const sectionPages = useMemo(() => {
    return pages.filter((p) => {
      const navGroup = getPageNavbarGroup(p);
      if (sectionMode === "distance") {
        return navGroup === "distance-ug" || navGroup === "distance-pg";
      }
      return p.group !== "student-zone" && navGroup !== "student-zone";
    });
  }, [pages, sectionMode]);

  const counts = useMemo(() => {
    const activePages = sectionPages.filter((p) => !p.isDeleted);
    const deletedPages = sectionPages.filter((p) => p.isDeleted);
    const ugCount = activePages.filter((p) => getPageNavbarGroup(p) === "distance-ug").length;
    const pgCount = activePages.filter((p) => getPageNavbarGroup(p) === "distance-pg").length;
    return {
      total: activePages.length,
      ug: ugCount,
      pg: pgCount,
      published: activePages.filter((p) => p.status === "published").length,
      draft: activePages.filter((p) => p.status === "draft").length,
      customizedOrNew: activePages.filter(
        (p) => p.isCustomized || p.isCustomPage
      ).length,
      deleted: deletedPages.length,
    };
  }, [sectionPages]);

  const filteredPages = useMemo(() => {
    const q = search.toLowerCase().trim();
    return sectionPages.filter((p) => {
      const navGroup = getPageNavbarGroup(p);
      if (statusFilter === "deleted") {
        if (!p.isDeleted) return false;
      } else if (p.isDeleted) {
        return false;
      }
      const matchesSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.route.toLowerCase().includes(q) ||
        p.navLabel.toLowerCase().includes(q) ||
        (p.defaultCourse || "").toLowerCase().includes(q);
      const matchesGroup =
        sectionMode !== "all" ||
        groupFilter === "all" ||
        p.group === groupFilter;
      const matchesLevel =
        sectionMode !== "distance" ||
        levelFilter === "all" ||
        (levelFilter === "ug"
          ? navGroup === "distance-ug"
          : navGroup === "distance-pg");
      const matchesStatus =
        statusFilter === "all" || statusFilter === "deleted"
          ? true
          : statusFilter === "customized"
            ? Boolean(p.isCustomized || p.isCustomPage)
            : p.status === statusFilter;
      return matchesSearch && matchesGroup && matchesLevel && matchesStatus;
    });
  }, [sectionPages, search, sectionMode, groupFilter, levelFilter, statusFilter]);

  const handleTogglePublish = async (page: CmsPage) => {
    const nextStatus = page.status === "published" ? "draft" : "published";
    try {
      const res = await fetch(`/api/admin/pages/${page.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...page, status: nextStatus }),
      });
      if (res.ok) {
        setPages((prev) =>
          prev.map((item) =>
            item.id === page.id
              ? { ...item, status: nextStatus, isCustomized: true }
              : item
          )
        );
        setFeedback({
          type: "success",
          text: `"${page.navLabel || page.title}" ${
            nextStatus === "published" ? "published live" : "moved to draft"
          }.`,
        });
      } else {
        setFeedback({ type: "error", text: "Failed to update page status." });
      }
    } catch {
      setFeedback({ type: "error", text: "Network error updating status." });
    } finally {
      setTimeout(() => setFeedback(null), 3000);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    const { page, kind } = confirmAction;
    setProcessing(true);
    try {
      const url =
        kind === "reset" || kind === "restore"
          ? `/api/admin/pages/${page.id}?mode=reset`
          : `/api/admin/pages/${page.id}`;
      const res = await fetch(url, {
        method: "DELETE",
      });
      if (res.ok) {
        setFeedback({
          type: "success",
          text:
            kind === "restore"
              ? `Restored "${page.navLabel || page.title}" back to live list.`
              : kind === "reset"
                ? `Reset "${page.navLabel}" back to original default content.`
                : `Deleted "${page.navLabel || page.title}" from website & admin list.`,
        });
        await loadPages();
      } else {
        setFeedback({ type: "error", text: "Action failed. Please try again." });
      }
    } catch {
      setFeedback({ type: "error", text: "Network error." });
    } finally {
      setProcessing(false);
      setConfirmAction(null);
      setTimeout(() => setFeedback(null), 3500);
    }
  };

  const sectionMeta = useMemo(() => {
    switch (sectionMode) {
      case "distance": {
        const defaultNav =
          levelFilter === "pg" ? "distance-pg" : "distance-ug";
        return {
          title: "Distance Courses (UG & PG)",
          subtitle:
            "Manage all IGNOU Distance UG & PG course pages shown under the Distance Courses menu — edit sections, add images, or launch new distance degrees.",
          createLabel: "Add New Distance Course",
          createHref: `/admin/pages/new?group=course-guide&navbarGroup=${defaultNav}&returnTo=/admin/distance-courses`,
          returnTo: "/admin/distance-courses",
          icon: GraduationCap,
        };
      }
      default:
        return {
          title: "All Site Pages & Custom Pages",
          subtitle:
            "Master directory of all Distance Courses and Custom Pages.",
          createLabel: "Create New Page",
          createHref: "/admin/pages/new?returnTo=/admin/pages",
          returnTo: "/admin/pages",
          icon: Globe,
        };
    }
  }, [sectionMode, levelFilter]);

  const showLevelTabs = sectionMode === "distance";

  return (
    <AdminLayoutWrapper
      title={sectionMeta.title}
      subtitle={sectionMeta.subtitle}
    >
      <div className="space-y-6">
        {/* Top Summary + Create CTA */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-bold text-slate-900">
              Total: {counts.total}
            </span>
            {showLevelTabs && (
              <>
                <span className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 font-semibold text-sky-800">
                  UG: {counts.ug}
                </span>
                <span className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 font-semibold text-indigo-800">
                  PG: {counts.pg}
                </span>
              </>
            )}
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 font-semibold text-emerald-800">
              Published: {counts.published}
            </span>
            {counts.draft > 0 && (
              <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 font-semibold text-amber-800">
                Drafts: {counts.draft}
              </span>
            )}
            <span className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 font-semibold text-slate-700">
              Edited / New: {counts.customizedOrNew}
            </span>
            {counts.deleted > 0 && (
              <button
                type="button"
                onClick={() =>
                  setStatusFilter(
                    statusFilter === "deleted" ? "all" : "deleted"
                  )
                }
                className={`px-3 py-1.5 rounded-xl border font-semibold cursor-pointer transition-colors ${
                  statusFilter === "deleted"
                    ? "bg-rose-600 text-white border-rose-600"
                    : "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100"
                }`}
              >
                Deleted ({counts.deleted})
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {secondaryLink && (
              <Link
                href={secondaryLink.href}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors shadow-2xs"
              >
                <span>{secondaryLink.label}</span>
              </Link>
            )}

            <Link
              href={sectionMeta.createHref}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#009FE3] hover:bg-[#0086bf] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#009FE3]/20 transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{sectionMeta.createLabel}</span>
            </Link>
          </div>
        </div>

        {/* UG / PG Sub-Tabs for Distance & Online Courses */}
        {showLevelTabs && (
          <div className="inline-flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-2xs">
            {[
              { id: "all" as const, label: `All (${counts.total})` },
              { id: "ug" as const, label: `Undergraduate • UG (${counts.ug})` },
              { id: "pg" as const, label: `Postgraduate • PG (${counts.pg})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLevelFilter(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  levelFilter === tab.id
                    ? "bg-[#009FE3] text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {feedback && (
          <div
            className={`p-3.5 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 ${
              feedback.type === "success"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-rose-50 text-rose-800 border border-rose-200"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Search & Filters */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by title, URL slug, or course code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:border-[#009FE3] focus:ring-2 focus:ring-[#009FE3]/10 outline-none text-xs sm:text-sm text-slate-900"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {sectionMode === "all" && (
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                className="flex-1 sm:flex-none px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold outline-none focus:border-[#009FE3]"
              >
                <option value="all">All Page Groups</option>
                <option value="course-guide">Distance Course Guides</option>
                <option value="custom">Custom New Pages</option>
              </select>
            )}

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex-1 sm:flex-none px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold outline-none focus:border-[#009FE3]"
            >
              <option value="all">All Active States</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
              <option value="customized">Edited / New Only</option>
              <option value="deleted">Deleted ({counts.deleted})</option>
            </select>
          </div>
        </div>

        {/* Pages Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
              <span className="w-8 h-8 border-3 border-[#009FE3]/20 border-t-[#009FE3] rounded-full animate-spin" />
              <p className="text-xs text-slate-500 font-medium">
                Loading {sectionMeta.title}...
              </p>
            </div>
          ) : filteredPages.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#009FE3] flex items-center justify-center">
                <sectionMeta.icon className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900">
                No matching items found
              </h4>
              <p className="text-xs text-slate-500">
                Try clearing filters or add a new item using the button above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[11px] font-bold">
                  <tr>
                    <th className="px-5 py-3.5">Course / Page Title &amp; URL</th>
                    <th className="px-4 py-3.5">
                      {showLevelTabs ? "Level" : "Group"}
                    </th>
                    <th className="px-4 py-3.5">Source</th>
                    <th className="px-4 py-3.5">Sections</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPages.map((page) => {
                    const totalSections =
                      (page.sections?.length || 0) +
                      (page.customSections?.length || 0);
                    const navGroup = getPageNavbarGroup(page);
                    const isUgLevel = navGroup === "distance-ug";
                    const editHref = `/admin/pages/${page.id}?returnTo=${encodeURIComponent(
                      sectionMeta.returnTo
                    )}`;

                    return (
                      <tr
                        key={page.id}
                        className="hover:bg-slate-50/60 transition-colors"
                      >
                        <td className="px-5 py-4 max-w-xs sm:max-w-md">
                          <div className="flex items-center gap-2">
                            {page.defaultCourse && (
                              <span className="font-mono text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-[#0b2545] text-white shrink-0">
                                {page.defaultCourse}
                              </span>
                            )}
                            <Link
                              href={editHref}
                              className="font-bold text-slate-900 hover:text-[#009FE3] block truncate"
                            >
                              {page.navLabel || page.title}
                            </Link>
                          </div>
                          <a
                            href={page.route}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-[#009FE3] hover:underline font-mono truncate block mt-1"
                          >
                            {page.route}
                          </a>
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap">
                          {showLevelTabs ? (
                            <span
                              className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                                isUgLevel
                                  ? "bg-sky-50 text-sky-700 border-sky-200"
                                  : "bg-indigo-50 text-indigo-700 border-indigo-200"
                              }`}
                            >
                              {isUgLevel ? "UG (3 Yrs)" : "PG (2 Yrs)"}
                            </span>
                          ) : (
                            <span
                              className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${
                                GROUP_BADGE_CLASSES[page.group] ||
                                GROUP_BADGE_CLASSES.custom
                              }`}
                            >
                              {GROUP_LABELS[page.group] || "Custom Page"}
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap">
                          {page.isCustomPage ? (
                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                              New CMS Page
                            </span>
                          ) : page.isCustomized ? (
                            <span className="px-2 py-0.5 rounded-md bg-sky-50 text-[#009FE3] text-[11px] font-bold">
                              Edited in CMS
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold">
                              Default Template
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap text-xs text-slate-600">
                          <div className="inline-flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5 text-slate-400" />
                            <span>{totalSections} Sections</span>
                          </div>
                          {(page.customSections?.length || 0) > 0 && (
                            <div className="text-[10px] font-semibold text-[#009FE3]">
                              +{page.customSections?.length} Custom
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(page)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                              page.status === "published"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                : "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                page.status === "published"
                                  ? "bg-emerald-500"
                                  : "bg-amber-500"
                              }`}
                            />
                            <span className="capitalize">{page.status}</span>
                          </button>
                        </td>

                        <td className="px-5 py-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {page.isDeleted ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmAction({ page, kind: "restore" })
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer transition-colors"
                                title="Restore Deleted Page"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Restore</span>
                              </button>
                            ) : (
                              <>
                                <a
                                  href={page.route}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                  title={
                                    page.status === "draft"
                                      ? "Preview Draft"
                                      : "View Live Page"
                                  }
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>

                                <Link
                                  href={editHref}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#009FE3] hover:bg-sky-50 transition-colors"
                                  title="Edit Page & Sections"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </Link>

                                {page.isCustomized && !page.isCustomPage && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmAction({ page, kind: "reset" })
                                    }
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                                    title="Reset to Default Template"
                                  >
                                    <RotateCcw className="w-4 h-4" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmAction({ page, kind: "delete" })
                                  }
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                  title="Delete Page"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Delete / Reset / Restore Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl border border-slate-200">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${
                confirmAction.kind === "delete"
                  ? "bg-rose-50 text-rose-600"
                  : confirmAction.kind === "restore"
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-amber-50 text-amber-600"
              }`}
            >
              {confirmAction.kind === "delete" ? (
                <Trash2 className="w-6 h-6" />
              ) : (
                <RotateCcw className="w-6 h-6" />
              )}
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              {confirmAction.kind === "delete"
                ? `Delete "${confirmAction.page.navLabel || confirmAction.page.title}"?`
                : confirmAction.kind === "restore"
                  ? "Restore deleted page?"
                  : "Reset page to default?"}
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              {confirmAction.kind === "delete"
                ? confirmAction.page.isCustomPage
                  ? `This will permanently delete "${confirmAction.page.title}" (${confirmAction.page.route}) from the site and database.`
                  : `This will remove "${confirmAction.page.navLabel || confirmAction.page.title}" (${confirmAction.page.route}) from the live website, Navbar, and active list. You can restore it anytime from the "Deleted" filter.`
                : confirmAction.kind === "restore"
                  ? `This will restore "${confirmAction.page.navLabel || confirmAction.page.title}" (${confirmAction.page.route}) back to the live site and navigation.`
                  : `This will discard your CMS edits for "${confirmAction.page.navLabel}" and restore the original built-in page content.`}
            </p>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={handleConfirmAction}
                className={`flex-1 py-2.5 rounded-xl text-white font-bold text-xs shadow-md transition-colors cursor-pointer disabled:opacity-50 ${
                  confirmAction.kind === "delete"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : confirmAction.kind === "restore"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                {processing
                  ? "Working..."
                  : confirmAction.kind === "delete"
                    ? "Confirm Delete"
                    : confirmAction.kind === "restore"
                      ? "Restore Page"
                      : "Reset to Default"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayoutWrapper>
  );
}
