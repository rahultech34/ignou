"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  PlusCircle,
  Search,
  Eye,
  EyeOff,
  Edit2,
  Trash2,
  AlertCircle,
  CheckCircle2,
  BookOpen,
  FileText,
  ChevronDown,
  Check,
  X,
} from "lucide-react";
import { AdminLayoutWrapper } from "@/components/admin/AdminLayoutWrapper";
import { BlogPreviewModal } from "@/components/admin/BlogPreviewModal";
import { Blog } from "@/lib/types";
import { BLOG_CATEGORIES, estimateReadingTime } from "@/lib/blog-constants";

type TimeRangeValue =
  | "overall"
  | "weekly"
  | "monthly"
  | "3-monthly"
  | "6-monthly"
  | "1-year"
  | "custom";

type SortValue =
  | "overall"
  | "latest"
  | "oldest"
  | "recently-updated"
  | "manual";

interface DropdownOption {
  value: string;
  label: string;
  count?: number;
}

interface FilterDropdownProps {
  title: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  widthClass: string;
  align?: "left" | "right";
}

function FilterDropdown({
  title,
  value,
  options,
  onChange,
  widthClass,
  align = "left",
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  return (
    <div ref={containerRef} className={`w-full ${widthClass} relative`}>
      <button
        type="button"
        title={title}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white flex items-center justify-between text-left text-gray-900 cursor-pointer"
      >
        <span className="truncate">{selectedOption?.label}</span>
        <span className="flex items-center flex-shrink-0 ml-2 gap-1.5">
          {typeof selectedOption?.count === "number" && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
              {selectedOption.count}
            </span>
          )}
          <ChevronDown className="h-4 w-4 text-gray-500" />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute ${align === "right" ? "left-0 lg:left-auto lg:right-0" : "left-0"
            } mt-1 w-full sm:min-w-full sm:w-max max-w-[calc(100vw-2.5rem)] sm:max-w-[260px] bg-white border border-gray-300 rounded-md shadow-lg z-50 max-h-60 overflow-y-auto py-1 animate-in fade-in slide-in-from-top-1`}
        >
          {options.map((opt) => {
            const selected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between gap-3 transition-colors focus:outline-none focus:bg-indigo-50 cursor-pointer ${selected
                    ? "bg-indigo-50 text-indigo-700 font-medium"
                    : "text-gray-700 hover:bg-gray-100"
                  }`}
              >
                <span className="truncate">{opt.label}</span>
                <span className="flex items-center flex-shrink-0 gap-1.5">
                  {typeof opt.count === "number" && (
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium ${selected
                          ? "bg-indigo-100 text-indigo-700"
                          : "bg-gray-100 text-gray-600"
                        }`}
                    >
                      {opt.count}
                    </span>
                  )}
                  {selected && <Check className="h-4 w-4 text-indigo-600" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const TIME_RANGE_DAYS: Record<Exclude<TimeRangeValue, "overall" | "custom">, number> = {
  weekly: 7,
  monthly: 30,
  "3-monthly": 90,
  "6-monthly": 180,
  "1-year": 365,
};

const TIME_RANGE_LABELS: Record<TimeRangeValue, string> = {
  overall: "Overall",
  weekly: "Weekly",
  monthly: "Monthly",
  "3-monthly": "3 Monthly",
  "6-monthly": "6 Monthly",
  "1-year": "1 Year",
  custom: "Custom Range",
};

function getBlogTimestamp(dateStr?: string): number {
  if (!dateStr) return 0;
  const parsed = Date.parse(dateStr);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function matchesTimeRange(
  blog: Blog,
  range: TimeRangeValue,
  nowMs: number,
  customStart: string,
  customEnd: string
): boolean {
  if (range === "overall") return true;
  const ts = getBlogTimestamp(blog.createdAt || blog.updatedAt);
  if (!ts) return false;

  if (range === "custom") {
    if (customStart) {
      const startMs = Date.parse(`${customStart}T00:00:00`);
      if (!Number.isNaN(startMs) && ts < startMs) return false;
    }
    if (customEnd) {
      const endMs = Date.parse(`${customEnd}T23:59:59.999`);
      if (!Number.isNaN(endMs) && ts > endMs) return false;
    }
    return true;
  }

  if (!nowMs) return true;
  const days = TIME_RANGE_DAYS[range];
  const cutoff = nowMs - days * 24 * 60 * 60 * 1000;
  return ts >= cutoff;
}

export function BlogListPage({ mode = "blog" }: { mode?: "blog" | "news" }) {
  const isNews = mode === "news";
  const apiBasePath = isNews ? "/api/admin/news" : "/api/admin/blogs";
  const adminBasePath = isNews ? "/admin/news" : "/admin/blogs";
  const publicBasePath = isNews ? "/news" : "/blogs";
  const entityTitle = isNews ? "News" : "Article";
  const entityLower = isNews ? "news" : "blogs";

  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [timeRangeFilter, setTimeRangeFilter] = useState<TimeRangeValue>("overall");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [sortBy, setSortBy] = useState<SortValue>("latest");
  const [nowMs, setNowMs] = useState<number>(0);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [previewBlog, setPreviewBlog] = useState<Blog | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch(apiBasePath)
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (active) {
          setNowMs(Date.now());
          if (ok) {
            setBlogs((isNews ? data.news : data.blogs) || []);
          }
        }
      })
      .catch((e) => console.error(`Error fetching ${entityLower}:`, e))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [apiBasePath, entityLower, isNews]);

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      const res = await fetch(`${apiBasePath}/${id}`, { method: "DELETE" });
      if (res.ok) {
        setBlogs(blogs.filter((b) => b.id !== id));
        setFeedback({
          type: "success",
          text: isNews ? "News deleted successfully." : "Blog post deleted successfully.",
        });
      } else {
        setFeedback({
          type: "error",
          text: isNews ? "Failed to delete news." : "Failed to delete blog.",
        });
      }
    } catch {
      setFeedback({ type: "error", text: "Network error while deleting." });
    } finally {
      setDeleting(false);
      setDeleteId(null);
      setTimeout(() => setFeedback(null), 3000);
    }
  };

  const handleTogglePublish = async (blog: Blog) => {
    const nextStatus = blog.status === "published" ? "draft" : "published";
    try {
      const res = await fetch(`${apiBasePath}/${blog.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...blog, status: nextStatus }),
      });
      if (res.ok) {
        setBlogs(blogs.map((b) => (b.id === blog.id ? { ...b, status: nextStatus } : b)));
        setFeedback({
          type: "success",
          text: `${entityTitle} "${blog.title}" ${nextStatus === "published" ? "published" : "moved to drafts"
            }.`,
        });
        setTimeout(() => setFeedback(null), 3000);
      }
    } catch {
      setFeedback({ type: "error", text: "Failed to update status." });
    }
  };

  const publishedCount = useMemo(
    () => blogs.filter((b) => b.status === "published").length,
    [blogs]
  );

  const draftCount = useMemo(
    () => blogs.filter((b) => b.status === "draft").length,
    [blogs]
  );

  const categoryOptions = useMemo<DropdownOption[]>(() => {
    const counts = new Map<string, number>();
    blogs.forEach((b) => {
      if (b.category) {
        counts.set(b.category, (counts.get(b.category) || 0) + 1);
      }
    });
    const sortedCategories = Array.from(counts.keys()).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" })
    );
    return [
      { value: "all", label: "All Categories", count: blogs.length },
      ...sortedCategories.map((cat) => ({
        value: cat,
        label: cat,
        count: counts.get(cat) || 0,
      })),
    ];
  }, [blogs]);

  const statusOptions = useMemo<DropdownOption[]>(
    () => [
      { value: "all", label: "All Status", count: blogs.length },
      { value: "published", label: "Published", count: publishedCount },
      { value: "draft", label: "Draft", count: draftCount },
    ],
    [blogs.length, publishedCount, draftCount]
  );

  const timeRangeOptions = useMemo<DropdownOption[]>(() => {
    const countForRange = (range: Exclude<TimeRangeValue, "overall" | "custom">) =>
      blogs.filter((b) => matchesTimeRange(b, range, nowMs, "", "")).length;

    return [
      { value: "overall", label: "Overall", count: blogs.length },
      { value: "weekly", label: "Weekly", count: countForRange("weekly") },
      { value: "monthly", label: "Monthly", count: countForRange("monthly") },
      { value: "3-monthly", label: "3 Monthly", count: countForRange("3-monthly") },
      { value: "6-monthly", label: "6 Monthly", count: countForRange("6-monthly") },
      { value: "1-year", label: "1 Year", count: countForRange("1-year") },
      { value: "custom", label: "Custom Range" },
    ];
  }, [blogs, nowMs]);

  const sortOptions: DropdownOption[] = [
    { value: "overall", label: "Overall" },
    { value: "latest", label: "Latest Uploaded" },
    { value: "oldest", label: "Oldest Uploaded" },
    { value: "recently-updated", label: "Recently Updated" },
    { value: "manual", label: "Manual Position" },
  ];

  const filteredBlogs = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = blogs.filter((blog) => {
      const matchesSearch =
        !query ||
        blog.title.toLowerCase().includes(query) ||
        blog.slug.toLowerCase().includes(query) ||
        (blog.excerpt || "").toLowerCase().includes(query) ||
        (blog.content || "").toLowerCase().includes(query) ||
        (blog.category || "").toLowerCase().includes(query) ||
        (blog.author || "").toLowerCase().includes(query) ||
        (blog.tags || []).some((tag) => tag.toLowerCase().includes(query));

      const matchesStatus = statusFilter === "all" ? true : blog.status === statusFilter;
      const matchesCategory =
        categoryFilter === "all" ? true : blog.category === categoryFilter;
      const matchesTime = matchesTimeRange(
        blog,
        timeRangeFilter,
        nowMs,
        customStartDate,
        customEndDate
      );

      return matchesSearch && matchesStatus && matchesCategory && matchesTime;
    });

    if (sortBy === "overall") return filtered;

    return [...filtered].sort((a, b) => {
      if (sortBy === "latest") {
        return getBlogTimestamp(b.createdAt) - getBlogTimestamp(a.createdAt);
      }
      if (sortBy === "oldest") {
        return getBlogTimestamp(a.createdAt) - getBlogTimestamp(b.createdAt);
      }
      if (sortBy === "recently-updated") {
        return (
          getBlogTimestamp(b.updatedAt || b.createdAt) -
          getBlogTimestamp(a.updatedAt || a.createdAt)
        );
      }
      if (sortBy === "manual") {
        const orderA = typeof a.displayOrder === "number" ? a.displayOrder : Number.MAX_SAFE_INTEGER;
        const orderB = typeof b.displayOrder === "number" ? b.displayOrder : Number.MAX_SAFE_INTEGER;
        return orderA - orderB;
      }
      return 0;
    });
  }, [
    blogs,
    search,
    statusFilter,
    categoryFilter,
    timeRangeFilter,
    nowMs,
    customStartDate,
    customEndDate,
    sortBy,
  ]);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    categoryFilter !== "all" ||
    statusFilter !== "all" ||
    timeRangeFilter !== "overall";

  return (
    <AdminLayoutWrapper
      title={isNews ? "News & Updates" : "Articles & News Blogs"}
      subtitle={
        isNews
          ? "Publish admission alerts, term-end exam schedules, assignment updates, and official IGNOU news."
          : "Publish admission alerts, term-end exam schedules, assignment updates, and student guides."
      }
    >
      <div className="space-y-6 w-full">
        {/* Hero Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {isNews ? "News Management" : "Article Management"}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {isNews ? "Create and manage your news posts" : "Create and manage your blog posts"}
              <span className="ml-2 text-xs text-gray-400">
                (Database: {isNews ? "news" : "blogs"})
              </span>
            </p>
          </div>

          <div className="flex gap-2">
            <Link
              href={`${adminBasePath}/new`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#009FE3] hover:bg-[#0086bf] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#009FE3]/20 transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{isNews ? "Write New News" : "Write New Article"}</span>
            </Link>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl text-xs sm:text-sm flex items-center gap-2.5 ${feedback.type === "success"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-rose-50 text-rose-800 border border-rose-200"
              }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* 4-Column Stat Cards Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 w-full">
          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">
                      {isNews ? "Total News" : "Total Blogs"}
                    </dt>
                    <dd className="text-lg font-medium text-gray-900">{blogs.length}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Eye className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Published</dt>
                    <dd className="text-lg font-medium text-gray-900">{publishedCount}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <EyeOff className="h-6 w-6 text-yellow-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Drafts</dt>
                    <dd className="text-lg font-medium text-gray-900">{draftCount}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FileText className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Filtered Results</dt>
                    <dd className="text-lg font-medium text-gray-900">{filteredBlogs.length}</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search, Filter & Summary Bar Card */}
        <div className="bg-white p-4 rounded-lg border border-gray-200 mb-6">
          <div className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap gap-3">
            <div className="w-full lg:flex-1 min-w-0 lg:min-w-[200px] relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder={`Search ${entityLower} by title, content, category, or tags...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-9 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm text-gray-900 placeholder:text-gray-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  title="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <FilterDropdown
              title={`Filter ${isNews ? "News" : "Blogs"} by Category`}
              value={categoryFilter}
              options={categoryOptions}
              onChange={setCategoryFilter}
              widthClass="sm:w-52"
              align="left"
            />

            <FilterDropdown
              title={`Filter ${isNews ? "News" : "Blogs"} by Status`}
              value={statusFilter}
              options={statusOptions}
              onChange={setStatusFilter}
              widthClass="sm:w-40"
              align="left"
            />

            <FilterDropdown
              title={`Filter ${isNews ? "News" : "Blogs"} by Time Range`}
              value={timeRangeFilter}
              options={timeRangeOptions}
              onChange={(val) => setTimeRangeFilter(val as TimeRangeValue)}
              widthClass="sm:w-48"
              align="right"
            />

            <FilterDropdown
              title={`Sort ${isNews ? "News" : "Blogs"}`}
              value={sortBy}
              options={sortOptions}
              onChange={(val) => setSortBy(val as SortValue)}
              widthClass="sm:w-44"
              align="right"
            />
          </div>

          {timeRangeFilter === "custom" && (
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-600">
              <label className="flex items-center gap-2">
                <span className="font-medium text-gray-700">From:</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-2.5 py-1.5 border border-gray-300 rounded-md text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="font-medium text-gray-700">To:</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-2.5 py-1.5 border border-gray-300 rounded-md text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </label>
            </div>
          )}

          <div className="mt-3 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
            <div className="flex flex-wrap items-center gap-2">
              {!hasActiveFilters ? (
                <span className="text-gray-500">Showing all {entityLower}</span>
              ) : (
                <>
                  {search.trim() && (
                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">
                      Search: &quot;{search.trim()}&quot;
                    </span>
                  )}
                  {categoryFilter !== "all" && (
                    <span className="bg-indigo-100 text-indigo-800 px-2 py-1 rounded">
                      Category: {categoryFilter}
                    </span>
                  )}
                  {statusFilter !== "all" && (
                    <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded">
                      Status: {statusFilter === "published" ? "Published" : "Draft"}
                    </span>
                  )}
                  {timeRangeFilter !== "overall" && (
                    <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded">
                      Time: {TIME_RANGE_LABELS[timeRangeFilter]}
                    </span>
                  )}
                </>
              )}
            </div>

            <div className="text-gray-600 font-medium ml-auto">
              Showing <span className="text-gray-900 font-semibold">{filteredBlogs.length}</span> of{" "}
              <span className="text-gray-900 font-semibold">{blogs.length}</span> {entityLower}
            </div>
          </div>
        </div>

        {/* Blogs Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
              <span className="w-8 h-8 border-3 border-[#009FE3]/20 border-t-[#009FE3] rounded-full animate-spin" />
              <p className="text-xs text-slate-500 font-medium">
                Loading {isNews ? "news" : "articles"}...
              </p>
            </div>
          ) : filteredBlogs.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#009FE3] flex items-center justify-center">
                <BookOpen className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900">
                No {isNews ? "news" : "articles"} found
              </h4>
              <p className="text-xs text-slate-500 max-w-sm">
                Share admissions news, datesheet alerts, or study guides for IGNOU candidates.
              </p>
              <Link
                href={`${adminBasePath}/new`}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#009FE3] text-white text-xs font-bold shadow-sm"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Write {entityTitle}</span>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase tracking-wider text-[11px] font-bold">
                  <tr>
                    <th className="px-5 py-3.5">Title & Slug</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Author</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Read Time</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBlogs.map((blog) => (
                    <tr key={blog.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-4 max-w-xs sm:max-w-md">
                        <Link
                          href={`${adminBasePath}/${blog.id}`}
                          className="font-bold text-slate-900 hover:text-[#009FE3] block truncate"
                        >
                          {blog.title}
                        </Link>
                        <span className="text-[11px] text-slate-400 font-mono truncate block mt-0.5">
                          {publicBasePath}/{blog.slug}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold text-[11px]">
                          {blog.category}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                        {blog.author}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(blog)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${blog.status === "published"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                              : "bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100"
                            }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${blog.status === "published" ? "bg-emerald-500" : "bg-amber-500"
                              }`}
                          />
                          <span className="capitalize">{blog.status}</span>
                        </button>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-slate-500 text-xs">
                        {blog.readTime || "5 min read"}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewBlog(blog)}
                            className="p-1.5 rounded-lg text-[#009FE3] hover:bg-sky-50 transition-colors cursor-pointer"
                            title={`Preview ${entityTitle}`}
                            aria-label={`Preview ${blog.title}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <Link
                            href={`${adminBasePath}/${blog.id}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#009FE3] hover:bg-sky-50 transition-colors"
                            title={`Edit ${entityTitle}`}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => setDeleteId(blog.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title={`Delete ${entityTitle}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      <BlogPreviewModal
        mode={mode}
        open={Boolean(previewBlog)}
        onClose={() => setPreviewBlog(null)}
        title={previewBlog?.title || ""}
        slug={previewBlog?.slug}
        status={previewBlog?.status || "draft"}
        category={previewBlog?.category || BLOG_CATEGORIES[0]}
        readTime={
          previewBlog?.readTime ||
          (previewBlog ? estimateReadingTime(previewBlog.content) : "5 min read")
        }
        author={previewBlog?.author || "IGNOU EduKyu Editorial Team"}
        coverImage={previewBlog?.coverImage}
        excerpt={previewBlog?.excerpt}
        content={previewBlog?.content || ""}
        tags={previewBlog?.tags || []}
        showPublicLink
      />

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              Delete this {isNews ? "news item" : "article"}?
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              This action cannot be undone. The {isNews ? "news item" : "article"} and its public route will be permanently removed.
            </p>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => handleDelete(deleteId)}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/20 transition-colors cursor-pointer disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayoutWrapper>
  );
}
