"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Save,
  ArrowLeft,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  GraduationCap,
  Globe,
  Layers,
  HelpCircle,
  ExternalLink,
  LayoutTemplate,
} from "lucide-react";
import { CustomPageSection, NavbarMenuGroup, Program } from "@/lib/types";
import { sanitizeSafeUrl } from "@/lib/sanitize";
import { ImageUploader } from "./ImageUploader";
import { SectionBuilder } from "./SectionBuilder";

const DEFAULT_ADMISSION_HIGHLIGHTS = [
  "Direct Online Admission: Merit-based admission without CUET examination requirement.",
  "Flexible Installments: Pay semester-wise fee starting from low economical rates.",
  "Self-Paced Learning: Printed books delivered home plus 24x7 eGyanKosh digital access.",
  "Government Degree: UGC-DEB entitled degree accepted for UPSC & Govt Jobs.",
];

interface ProgramFormProps {
  type: "ug" | "pg";
  initialData?: Program | null;
  isEdit?: boolean;
}

export function ProgramForm({ type, initialData, isEdit = false }: ProgramFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialData?.title || "");
  const [code, setCode] = useState(initialData?.code || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [level] = useState(
    initialData?.level ||
      (type === "ug" ? "Undergraduate (UG)" : "Postgraduate (PG)")
  );
  const [duration, setDuration] = useState(
    initialData?.duration ||
      (type === "ug" ? "3 Years (Max 6 Years)" : "2 Years (Max 4 Years)")
  );
  const [fee, setFee] = useState(initialData?.fee || "₹18,000 Total (₹6,000/year)");
  const [mode, setMode] = useState<"Distance" | "Online" | "Distance & Online">(
    initialData?.mode || "Distance & Online"
  );
  const [badge, setBadge] = useState(initialData?.badge || "Admissions Open");
  const [heroImage, setHeroImage] = useState(initialData?.heroImage || "");
  const [heroImageAlt, setHeroImageAlt] = useState(initialData?.heroImageAlt || "");
  const [shortDescription, setShortDescription] = useState(
    initialData?.shortDescription || ""
  );
  const [overview, setOverview] = useState(initialData?.overview || "");
  const [eligibility, setEligibility] = useState(
    initialData?.eligibility ||
      (type === "ug"
        ? "10+2 or its equivalent from a recognized board."
        : "Bachelor's degree with minimum 50% marks from a recognized university.")
  );
  const [status, setStatus] = useState<"draft" | "published">(
    initialData?.status || "published"
  );
  const [showInNavbar, setShowInNavbar] = useState<boolean>(
    initialData?.showInNavbar === true
  );
  const [navbarGroup, setNavbarGroup] = useState<NavbarMenuGroup>(
    initialData?.navbarGroup ||
      (type === "ug" ? "distance-ug" : "distance-pg")
  );

  // Admission Hero Checklist (right card in hero)
  const [admissionHighlights, setAdmissionHighlights] = useState<string[]>(
    initialData?.admissionHighlights && initialData.admissionHighlights.length > 0
      ? initialData.admissionHighlights
      : DEFAULT_ADMISSION_HIGHLIGHTS
  );

  // Custom Dynamic Sections
  const [customSections, setCustomSections] = useState<CustomPageSection[]>(
    initialData?.customSections || []
  );

  // Highlights
  const [highlights, setHighlights] = useState<string[]>(
    initialData?.highlights && initialData.highlights.length > 0
      ? initialData.highlights
      : [
          "UGC-DEB approved university degree valid pan-India",
          "Comprehensive printed & digital study material via eGyanKosh",
          "Flexible examination cycle held twice a year (June & December)",
        ]
  );

  // Curriculum (list of semesters with subjects)
  const [curriculum, setCurriculum] = useState<
    { semester: string; subjects: string[] }[]
  >(
    initialData?.curriculum && initialData.curriculum.length > 0
      ? initialData.curriculum
      : [
          {
            semester: "Semester 1",
            subjects: ["Foundation Course 1", "Core Subject 1", "Elective Course 1"],
          },
          {
            semester: "Semester 2",
            subjects: ["Foundation Course 2", "Core Subject 2", "Environmental Studies"],
          },
        ]
  );

  // FAQs
  const [faqs, setFaqs] = useState<{ question: string; answer: string }[]>(
    initialData?.faqs && initialData.faqs.length > 0
      ? initialData.faqs
      : [
          {
            question: `Is the IGNOU ${code || title || "degree"} recognized for government jobs?`,
            answer:
              "Yes. IGNOU is a premier Central University established by an Act of Parliament. Its degrees are recognized by UGC, AIU, and all state/central government bodies.",
          },
        ]
  );

  // SEO fields
  const [metaTitle, setMetaTitle] = useState(
    initialData?.metaTitle || `IGNOU ${code} Admission 2026-27 - Eligibility & Fees`
  );
  const [metaDescription, setMetaDescription] = useState(
    initialData?.metaDescription ||
      `Check IGNOU ${title} admission 2026-27 details, eligibility criteria, fees, curriculum, and registration link.`
  );
  const [canonicalUrl, setCanonicalUrl] = useState(
    initialData?.canonicalUrl || ""
  );

  const [activeTab, setActiveTab] = useState<
    "basic" | "overview" | "curriculum" | "sections" | "faqs" | "seo"
  >("basic");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const slugifyHelper = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  const handleTitleChange = (newTitle: string) => {
    setTitle(newTitle);
    if (!isEdit && (!slug || slug === slugifyHelper(title))) {
      setSlug(slugifyHelper(newTitle));
    }
  };

  // Highlights Handlers
  const addHighlight = () => {
    setHighlights([...highlights, ""]);
  };

  const updateHighlight = (index: number, val: string) => {
    const updated = [...highlights];
    updated[index] = val;
    setHighlights(updated);
  };

  const removeHighlight = (index: number) => {
    setHighlights(highlights.filter((_, idx) => idx !== index));
  };

  // Admission Checklist Handlers
  const addAdmissionHighlight = () => {
    setAdmissionHighlights([...admissionHighlights, ""]);
  };

  const updateAdmissionHighlight = (index: number, val: string) => {
    const updated = [...admissionHighlights];
    updated[index] = val;
    setAdmissionHighlights(updated);
  };

  const removeAdmissionHighlight = (index: number) => {
    setAdmissionHighlights(admissionHighlights.filter((_, idx) => idx !== index));
  };

  // Curriculum Handlers
  const addSemester = () => {
    setCurriculum([
      ...curriculum,
      {
        semester: `Semester ${curriculum.length + 1}`,
        subjects: ["Course Subject 1", "Course Subject 2"],
      },
    ]);
  };

  const updateSemesterTitle = (index: number, titleVal: string) => {
    const updated = [...curriculum];
    updated[index].semester = titleVal;
    setCurriculum(updated);
  };

  const updateSubjects = (index: number, text: string) => {
    const updated = [...curriculum];
    updated[index].subjects = text
      .split("\n")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    setCurriculum(updated);
  };

  const removeSemester = (index: number) => {
    setCurriculum(curriculum.filter((_, idx) => idx !== index));
  };

  // FAQ Handlers
  const addFaq = () => {
    setFaqs([...faqs, { question: "", answer: "" }]);
  };

  const updateFaq = (index: number, field: "question" | "answer", val: string) => {
    const updated = [...faqs];
    updated[index] = { ...updated[index], [field]: val };
    setFaqs(updated);
  };

  const removeFaq = (index: number) => {
    setFaqs(faqs.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    if (!title.trim()) {
      setError("Program title is required.");
      setSaving(false);
      return;
    }

    if (!code.trim()) {
      setError("Program code is required (e.g. BCA, MBA, BAG).");
      setSaving(false);
      return;
    }

    if (canonicalUrl.trim() && !sanitizeSafeUrl(canonicalUrl)) {
      setError("Canonical URL must be a valid https://, http://, or relative / URL.");
      setSaving(false);
      return;
    }

    const payload: Partial<Program> = {
      type,
      title: title.trim(),
      code: code.trim().toUpperCase(),
      slug: slug || slugifyHelper(title),
      level,
      duration,
      fee,
      eligibility,
      mode,
      badge,
      heroImage: heroImage.trim(),
      heroImageAlt: heroImageAlt.trim(),
      shortDescription,
      overview,
      admissionHighlights: admissionHighlights.filter((h) => h.trim().length > 0),
      highlights: highlights.filter((h) => h.trim().length > 0),
      curriculum,
      customSections,
      faqs: faqs.filter((f) => f.question.trim().length > 0),
      metaTitle,
      metaDescription,
      canonicalUrl: canonicalUrl.trim(),
      showInNavbar,
      navbarGroup,
      status,
    };

    try {
      const url = isEdit && initialData
        ? `/api/admin/programs/${initialData.id}`
        : "/api/admin/programs";

      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save program.");
        setSaving(false);
        return;
      }

      setSuccess("Program saved successfully!");
      setSaving(false);

      const targetListUrl =
        type === "ug" ? "/admin/ug-programs" : "/admin/pg-programs";

      setTimeout(() => {
        router.push(targetListUrl);
        router.refresh();
      }, 1000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to connect to admin server.");
      setSaving(false);
    }
  };

  const backUrl =
    type === "ug" ? "/admin/ug-programs" : "/admin/pg-programs";

  const publicPreviewUrl =
    type === "ug"
      ? `/ug-programs/${slug || initialData?.slug || ""}`
      : `/pg-programs/${slug || initialData?.slug || ""}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            href={backUrl}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            title="Back to List"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {isEdit ? `Edit: ${initialData?.title}` : `New ${type.toUpperCase()} Offering`}
            </h2>
            <p className="text-xs text-slate-500">
              {isEdit
                ? "Update curriculum, fees, admission rules, custom sections, and metadata."
                : "Add a new accredited IGNOU program to the database."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isEdit && (slug || initialData?.slug) && (
            <a
              href={publicPreviewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-sky-200 bg-sky-50 text-[#009FE3] font-bold text-xs hover:bg-sky-100 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{status === "draft" ? "Preview Draft" : "View Live Page"}</span>
            </a>
          )}
          <Link
            href={backUrl}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#009FE3] hover:bg-[#0086bf] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#009FE3]/20 transition-all cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Saving Program...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{isEdit ? "Update Program" : "Create Program"}</span>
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

      {/* Where This Data Appears Hint */}
      <div className="px-4 py-2.5 rounded-2xl bg-sky-50/70 border border-sky-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
        <span>
          <strong>Where this appears:</strong> Public URL{" "}
          <code className="px-1.5 py-0.5 rounded bg-white border border-sky-200 font-mono text-[11px] text-[#009FE3]">
            {publicPreviewUrl || "/programs/<slug>"}
          </code>{" "}
          &amp; Home/Directory Course Cards
        </span>
        <span className="text-[11px] font-semibold text-slate-500">
          {customSections.length} Custom Section{customSections.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-px">
        {[
          { id: "basic", label: "Basic Details", icon: GraduationCap },
          { id: "overview", label: "Overview & Highlights", icon: BookOpen },
          { id: "curriculum", label: "Curriculum & Semesters", icon: Layers },
          {
            id: "sections",
            label: `Custom Sections (${customSections.length})`,
            icon: LayoutTemplate,
          },
          { id: "faqs", label: "FAQs & Questions", icon: HelpCircle },
          { id: "seo", label: "SEO Metadata", icon: Globe },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setActiveTab(
                  tab.id as
                    | "basic"
                    | "overview"
                    | "curriculum"
                    | "sections"
                    | "faqs"
                    | "seo"
                )
              }
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                isActive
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

      {/* Tab 1: Basic Details */}
      {activeTab === "basic" && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Program Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Bachelor of Computer Applications (BCA)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] focus:ring-2 focus:ring-[#009FE3]/10 outline-none text-xs sm:text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Program Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="BCA, MBA, BAG, BCOMG"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] focus:ring-2 focus:ring-[#009FE3]/10 outline-none text-xs sm:text-sm font-mono text-slate-900 font-bold uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                URL Slug <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(slugifyHelper(e.target.value))}
                placeholder="bachelor-of-computer-applications-bca"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] focus:ring-2 focus:ring-[#009FE3]/10 outline-none text-xs sm:text-sm font-mono text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Study Mode
              </label>
              <select
                value={mode}
                onChange={(e) =>
                  setMode(e.target.value as "Distance" | "Online" | "Distance & Online")
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs sm:text-sm outline-none focus:border-[#009FE3]"
              >
                <option value="Distance & Online">Distance & Online (ODL + OL)</option>
                <option value="Distance">Distance ODL Only</option>
                <option value="Online">Online Mode Only</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Duration
              </label>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="3 Years (Max 6 Years)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none text-xs sm:text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Fee Structure
              </label>
              <input
                type="text"
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                placeholder="₹46,200 Total (₹7,700/sem)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none text-xs sm:text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Publish Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "draft" | "published")}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs sm:text-sm outline-none focus:border-[#009FE3]"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Badge Tag (Optional)
            </label>
            <input
              type="text"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="e.g. Highest In-Demand, NAAC A++, Popular"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none text-xs sm:text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Short Summary
            </label>
            <textarea
              rows={3}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Brief description displayed on cards and catalogs..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none text-xs sm:text-sm text-slate-900"
            />
          </div>

          <div className="pt-2 border-t border-slate-100">
            <ImageUploader
              label="Hero Banner Image (Optional — defaults to /IGNOU-img.webp)"
              helper="Recommended 1600x700px WebP/JPG/PNG or pick from Media Library"
              value={heroImage}
              onChange={setHeroImage}
              altValue={heroImageAlt}
              onAltChange={setHeroImageAlt}
              altPlaceholder="e.g. IGNOU BCA Distance Learning Campus Banner"
            />
          </div>

          {/* Navbar Dropdown Menu Visibility */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <label className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={showInNavbar}
                onChange={(e) => setShowInNavbar(e.target.checked)}
                className="rounded border-slate-300 text-[#009FE3] w-4 h-4"
              />
              <span>Show this course in Top Navigation Dropdown</span>
            </label>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                Navbar Dropdown Group
              </label>
              <select
                value={navbarGroup}
                disabled={!showInNavbar}
                onChange={(e) =>
                  setNavbarGroup(e.target.value as NavbarMenuGroup)
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold outline-none focus:border-[#009FE3] disabled:opacity-50"
              >
                <option value="distance-ug">Distance Courses → UG</option>
                <option value="distance-pg">Distance Courses → PG</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Overview & Highlights */}
      {activeTab === "overview" && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Program Overview
            </label>
            <textarea
              rows={6}
              value={overview}
              onChange={(e) => setOverview(e.target.value)}
              placeholder="Comprehensive academic overview of this IGNOU course..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none text-xs sm:text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Eligibility Criteria
            </label>
            <textarea
              rows={3}
              value={eligibility}
              onChange={(e) => setEligibility(e.target.value)}
              placeholder="Minimum qualifying examinations, subjects, or marks..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none text-xs sm:text-sm text-slate-900"
            />
          </div>

          {/* Highlights List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Key Highlights (Bullet Points)
              </label>
              <button
                type="button"
                onClick={addHighlight}
                className="text-xs text-[#009FE3] font-bold flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Bullet</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {highlights.map((point, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-6 text-center text-xs text-slate-400 font-bold">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={point}
                    onChange={(e) => updateHighlight(idx, e.target.value)}
                    placeholder="Enter highlight feature..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 outline-none text-xs sm:text-sm text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => removeHighlight(idx)}
                    className="p-2 text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Hero Admission Checklist (Right Card) */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between mb-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Hero Admission Highlights Card
                </label>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Shown inside the right-side card of the hero banner.
                </p>
              </div>
              <button
                type="button"
                onClick={addAdmissionHighlight}
                className="text-xs text-[#009FE3] font-bold flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {admissionHighlights.map((point, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-6 text-center text-xs text-slate-400 font-bold">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={point}
                    onChange={(e) => updateAdmissionHighlight(idx, e.target.value)}
                    placeholder="e.g. Direct Online Admission: Merit-based admission..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 outline-none text-xs sm:text-sm text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => removeAdmissionHighlight(idx)}
                    className="p-2 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Curriculum & Semesters */}
      {activeTab === "curriculum" && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Semester-Wise Syllabus</h3>
              <p className="text-xs text-slate-500">
                Organize coursework and subjects for each semester or year.
              </p>
            </div>
            <button
              type="button"
              onClick={addSemester}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-[#009FE3] hover:bg-sky-100 font-bold text-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Semester</span>
            </button>
          </div>

          <div className="space-y-5">
            {curriculum.map((sem, sIdx) => (
              <div
                key={sIdx}
                className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <input
                    type="text"
                    value={sem.semester}
                    onChange={(e) => updateSemesterTitle(sIdx, e.target.value)}
                    placeholder={`Semester ${sIdx + 1}`}
                    className="font-bold text-sm text-slate-900 bg-white px-3 py-1.5 rounded-lg border border-slate-200 outline-none w-full sm:max-w-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeSemester(sIdx)}
                    className="text-xs text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Subjects (One per line)
                  </label>
                  <textarea
                    rows={4}
                    value={sem.subjects.join("\n")}
                    onChange={(e) => updateSubjects(sIdx, e.target.value)}
                    placeholder="Subject 1&#10;Subject 2&#10;Lab Course"
                    className="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 outline-none font-mono"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Custom Dynamic Sections */}
      {activeTab === "sections" && (
        <SectionBuilder
          sections={customSections}
          onChange={setCustomSections}
          title="Custom Course Page Sections"
          subtitle="Add new sections with rich text, images, or comparison/fee tables. Visible sections automatically appear in the sticky tab bar."
        />
      )}

      {/* Tab 5: FAQs */}
      {activeTab === "faqs" && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Frequently Asked Questions</h3>
              <p className="text-xs text-slate-500">
                Course-specific questions to address student doubts.
              </p>
            </div>
            <button
              type="button"
              onClick={addFaq}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-[#009FE3] hover:bg-sky-100 font-bold text-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add FAQ</span>
            </button>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, fIdx) => (
              <div
                key={fIdx}
                className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-slate-400">FAQ #{fIdx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeFaq(fIdx)}
                    className="text-xs text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>

                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) => updateFaq(fIdx, "question", e.target.value)}
                  placeholder="Question: e.g. What is the assignment submission deadline?"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-semibold text-slate-900 outline-none"
                />

                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) => updateFaq(fIdx, "answer", e.target.value)}
                  placeholder="Answer explanation..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: SEO Metadata */}
      {activeTab === "seo" && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Meta Title Tag
            </label>
            <input
              type="text"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              placeholder="IGNOU BCA Admission 2026-27 - Eligibility & Fees"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none text-xs sm:text-sm text-slate-900"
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
              placeholder="Search engine summary snippet (150-160 characters)..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none text-xs sm:text-sm text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Canonical URL (Optional)
            </label>
            <input
              type="text"
              value={canonicalUrl}
              onChange={(e) => setCanonicalUrl(e.target.value)}
              placeholder={`https://ignouadmission.edukyu.com/${type}-programs/${slug || "program-slug"}`}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none text-xs sm:text-sm text-slate-900"
            />
          </div>
        </div>
      )}
    </form>
  );
}
