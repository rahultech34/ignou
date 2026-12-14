"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Save,
  ArrowLeft,
  Globe,
  AlertCircle,
  CheckCircle2,
  Eye,
  X,
  Plus,
  Minus,
  Clock,
  Sparkles,
  RotateCcw,
  FileText,
  Loader2,
  Image as ImageIcon,
  Video as VideoIcon,
  PlayCircle,
  UploadCloud,
  Copy,
  Check,
  HelpCircle,
  Table as TableIcon,
  Code2,
  Link2,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  Layers,
} from "lucide-react";
import { RichTextEditor } from "./RichTextEditor";
import { ImageUploader } from "./ImageUploader";
import {
  ALLOWED_IMAGE_ACCEPT,
  MediaLibraryModal,
  validateImageFile,
} from "./MediaLibraryModal";
import { BlogPreviewModal } from "./BlogPreviewModal";
import {
  Blog,
  BlogContentImage,
  BlogFAQ,
  BlogSection,
  BlogUploadedVideo,
  BlogUrlRedirect,
  BlogYouTubeVideo,
} from "@/lib/types";
import { normalizeSlugInput, slugify } from "@/lib/slug";
import { BLOG_CATEGORIES, estimateReadingTime } from "@/lib/blog-constants";
import {
  ALLOWED_VIDEO_ACCEPT,
  inferVideoMimeType,
  normalizeGoogleFormEmbedUrl,
  PRESET_BLOG_TAGS,
  toYouTubeEmbedUrl,
  validateVideoFile,
} from "@/lib/blog-media";
import { sanitizeSafeUrl, sanitizeSchemaMarkup } from "@/lib/sanitize";

function serializeSectionsToHtml(sections: BlogSection[]): string {
  const hasAnyContent = sections.some(
    (s) =>
      s.content.replace(/<[^>]*>/g, " ").trim().length > 0 ||
      s.content.includes("<img")
  );
  if (!hasAnyContent) return "";
  return sections
    .map((s) => {
      const spacing = Number.isFinite(Number(s.spacing)) ? Number(s.spacing) : 64;
      return `<div class="blog-section" style="margin-bottom:${spacing}px">${s.content || ""}</div>`;
    })
    .join("\n");
}

function getInitialSections(initialData?: Blog | null): BlogSection[] {
  if (initialData?.sections && Array.isArray(initialData.sections) && initialData.sections.length > 0) {
    return initialData.sections.map((s, idx) => ({
      id: s.id ?? `section-${idx + 1}`,
      content: String(s.content || ""),
      spacing: Number.isFinite(Number(s.spacing)) ? Number(s.spacing) : 64,
      innerSpacing: Number.isFinite(Number(s.innerSpacing)) ? Number(s.innerSpacing) : 16,
    }));
  }
  return [
    {
      id: "section-1",
      content: initialData?.content || "",
      spacing: 64,
      innerSpacing: 16,
    },
  ];
}

interface BlogFormProps {
  initialData?: Blog | null;
  isEdit?: boolean;
  mode?: "blog" | "news";
}

interface StoredDraftPayload {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  sections?: BlogSection[];
  coverImage: string;
  coverImageAlt?: string;
  headerBgImage?: string;
  headerBgAlt?: string;
  headerFgImage?: string;
  headerFgAlt?: string;
  contentImages?: BlogContentImage[];
  youtubeVideos?: BlogYouTubeVideo[];
  uploadedVideos?: BlogUploadedVideo[];
  faqs?: BlogFAQ[];
  customFormHtml?: string;
  googleFormUrl?: string;
  author: string;
  category: string;
  readTime: string;
  autoReadTime: boolean;
  tags: string[];
  displayOrder: string;
  status: "draft" | "published";
  metaTitle: string;
  metaDescription: string;
  metaKeywords?: string;
  isCanonical?: boolean;
  canonicalUrl?: string;
  redirectType?: "none" | "301" | "302";
  redirectUrl?: string;
  urlRedirects?: BlogUrlRedirect[];
  schemaMarkup?: string;
  savedAt: string;
}

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function createClientId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function BlogForm({ initialData, isEdit = false, mode = "blog" }: BlogFormProps) {
  const router = useRouter();
  const isNews = mode === "news";
  const adminBasePath = isNews ? "/admin/news" : "/admin/blogs";
  const apiBasePath = isNews ? "/api/admin/news" : "/api/admin/blogs";
  const publicBasePath = isNews ? "/news" : "/blogs";
  const siteBaseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://ignouadmission.edukyu.com"
  ).replace(/\/+$/, "");
  const isSelfCanonicalUrl = (urlVal: string, targetSlug: string) => {
    const cleaned = urlVal.trim().toLowerCase().replace(/\/+$/, "");
    if (!cleaned) return false;
    const cleanSlug = slugify(targetSlug) || targetSlug.trim().toLowerCase();
    if (!cleanSlug) return false;
    const fullSelf = `${siteBaseUrl}${publicBasePath}/${cleanSlug}`.toLowerCase();
    const relSelf = `${publicBasePath}/${cleanSlug}`.toLowerCase();
    return cleaned === fullSelf || cleaned === relSelf;
  };
  const entityLabel = isNews ? "News" : "Article";
  const entityLower = isNews ? "news" : "article";
  const draftStorageKey =
    isEdit && initialData
      ? `${isNews ? "news" : "blog"}_draft_${initialData.id}`
      : `${isNews ? "news" : "blog"}_draft_new`;

  const [title, setTitle] = useState(initialData?.title || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [excerpt, setExcerpt] = useState(initialData?.excerpt || "");
  const [sections, setSections] = useState<BlogSection[]>(() =>
    getInitialSections(initialData)
  );
  const [content, setContent] = useState(initialData?.content || "");
  const [extractingDoc, setExtractingDoc] = useState(false);
  const docFileInputRef = useRef<HTMLInputElement>(null);
  const [coverImage, setCoverImage] = useState(initialData?.coverImage || "");
  const [coverImageAlt, setCoverImageAlt] = useState(initialData?.coverImageAlt || "");
  const [headerBgImage, setHeaderBgImage] = useState(initialData?.headerBgImage || "");
  const [headerBgAlt, setHeaderBgAlt] = useState(initialData?.headerBgAlt || "");
  const [headerFgImage, setHeaderFgImage] = useState(initialData?.headerFgImage || "");
  const [headerFgAlt, setHeaderFgAlt] = useState(initialData?.headerFgAlt || "");
  const [showHeaderImages, setShowHeaderImages] = useState(
    Boolean(initialData?.headerBgImage || initialData?.headerFgImage)
  );

  // Content Images
  const [contentImages, setContentImages] = useState<BlogContentImage[]>(
    initialData?.contentImages || []
  );
  const [contentImageUrlInput, setContentImageUrlInput] = useState("");
  const [uploadingContentImages, setUploadingContentImages] = useState(false);
  const [contentMediaModalOpen, setContentMediaModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const contentImagesInputRef = useRef<HTMLInputElement>(null);

  // Videos (YouTube & Direct Upload)
  const [youtubeVideos, setYoutubeVideos] = useState<BlogYouTubeVideo[]>(
    initialData?.youtubeVideos || []
  );
  const [youtubeUrlInput, setYoutubeUrlInput] = useState("");
  const [youtubeTitleInput, setYoutubeTitleInput] = useState("");
  const [uploadedVideos, setUploadedVideos] = useState<BlogUploadedVideo[]>(
    initialData?.uploadedVideos || []
  );
  const [videoUrlInput, setVideoUrlInput] = useState("");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const videoFileInputRef = useRef<HTMLInputElement>(null);

  // FAQs & Forms
  const [faqs, setFaqs] = useState<BlogFAQ[]>(initialData?.faqs || []);
  const [customFormHtml, setCustomFormHtml] = useState(initialData?.customFormHtml || "");
  const [googleFormUrl, setGoogleFormUrl] = useState(initialData?.googleFormUrl || "");
  const [openComponentsSectionId, setOpenComponentsSectionId] = useState<string | number | null>(null);
  const [showPresetTags, setShowPresetTags] = useState(false);
  const [customCategoryMode, setCustomCategoryMode] = useState(
    Boolean(
      initialData?.category &&
      !(BLOG_CATEGORIES as readonly string[]).includes(initialData.category)
    )
  );

  const [author, setAuthor] = useState(
    initialData?.author || "IGNOU EduKyu Editorial Team"
  );
  const [category, setCategory] = useState(
    initialData?.category || BLOG_CATEGORIES[0]
  );
  const [readTime, setReadTime] = useState(initialData?.readTime || "");
  const [autoReadTime, setAutoReadTime] = useState(!initialData?.readTime);
  const [tags, setTags] = useState<string[]>(initialData?.tags || []);
  const [tagInput, setTagInput] = useState("");
  const [displayOrder, setDisplayOrder] = useState<string>(
    initialData?.displayOrder !== undefined ? String(initialData.displayOrder) : ""
  );
  const [status, setStatus] = useState<"draft" | "published">(
    initialData?.status || "published"
  );

  // SEO fields
  const [metaTitle, setMetaTitle] = useState(initialData?.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(
    initialData?.metaDescription || ""
  );
  const [showAdvancedSeo, setShowAdvancedSeo] = useState(
    Boolean(
      initialData?.metaKeywords ||
      initialData?.canonicalUrl ||
      initialData?.schemaMarkup ||
      (initialData?.redirectType && initialData.redirectType !== "none") ||
      (initialData?.urlRedirects && initialData.urlRedirects.length > 0)
    )
  );
  const [metaKeywords, setMetaKeywords] = useState(initialData?.metaKeywords || "");
  const [canonicalUrl, setCanonicalUrl] = useState(initialData?.canonicalUrl || "");
  const [isCanonical, setIsCanonical] = useState<boolean>(() => {
    if (typeof initialData?.isCanonical === "boolean") {
      return initialData.isCanonical;
    }
    if (initialData?.canonicalUrl && initialData?.slug) {
      return isSelfCanonicalUrl(initialData.canonicalUrl, initialData.slug);
    }
    return false;
  });
  const [redirectType, setRedirectType] = useState<"none" | "301" | "302">(
    initialData?.redirectType || "none"
  );
  const [redirectUrl, setRedirectUrl] = useState(initialData?.redirectUrl || "");
  const [urlRedirects, setUrlRedirects] = useState<BlogUrlRedirect[]>(
    initialData?.urlRedirects || []
  );
  const [schemaMarkup, setSchemaMarkup] = useState(initialData?.schemaMarkup || "");

  const [saving, setSaving] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [restorableDraft, setRestorableDraft] = useState<StoredDraftPayload | null>(null);
  const [autoSaveNote, setAutoSaveNote] = useState<string | null>(null);

  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasInteractedRef = useRef(false);

  const computedReadTime = useMemo(() => estimateReadingTime(content), [content]);
  const effectiveReadTime = autoReadTime
    ? computedReadTime
    : readTime.trim() || computedReadTime;

  const categoryOptions = useMemo(() => {
    const list: string[] = [...BLOG_CATEGORIES];
    if (category && !list.includes(category)) {
      list.unshift(category);
    }
    return list;
  }, [category]);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  // Check for saved local draft once on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(draftStorageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw) as StoredDraftPayload;
        const hasUsefulData = Boolean(
          parsed.title?.trim() ||
          parsed.content?.replace(/<[^>]*>/g, "").trim() ||
          parsed.excerpt?.trim()
        );
        if (hasUsefulData) {
          setRestorableDraft(parsed);
        }
      } catch {
        // Ignore corrupted local draft
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [draftStorageKey]);

  // Debounced localStorage auto-save while editing
  useEffect(() => {
    if (!hasInteractedRef.current || redirecting) return;
    const timer = setTimeout(() => {
      try {
        const snapshot: StoredDraftPayload = {
          title,
          slug,
          excerpt,
          content,
          sections,
          coverImage,
          coverImageAlt,
          headerBgImage,
          headerBgAlt,
          headerFgImage,
          headerFgAlt,
          contentImages,
          youtubeVideos,
          uploadedVideos,
          faqs,
          customFormHtml,
          googleFormUrl,
          author,
          category,
          readTime,
          autoReadTime,
          tags,
          displayOrder,
          status,
          metaTitle,
          metaDescription,
          metaKeywords,
          isCanonical,
          canonicalUrl,
          redirectType,
          redirectUrl,
          urlRedirects,
          schemaMarkup,
          savedAt: new Date().toISOString(),
        };
        window.localStorage.setItem(draftStorageKey, JSON.stringify(snapshot));
        setAutoSaveNote("Draft auto-saved locally");
      } catch {
        // Ignore storage quota errors
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [
    title,
    slug,
    excerpt,
    content,
    sections,
    coverImage,
    coverImageAlt,
    headerBgImage,
    headerBgAlt,
    headerFgImage,
    headerFgAlt,
    contentImages,
    youtubeVideos,
    uploadedVideos,
    faqs,
    customFormHtml,
    googleFormUrl,
    author,
    category,
    readTime,
    autoReadTime,
    tags,
    displayOrder,
    status,
    metaTitle,
    metaDescription,
    metaKeywords,
    isCanonical,
    canonicalUrl,
    redirectType,
    redirectUrl,
    urlRedirects,
    schemaMarkup,
    draftStorageKey,
    redirecting,
  ]);

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    if (!isDirty || redirecting) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, redirecting]);

  const markDirty = () => {
    hasInteractedRef.current = true;
    if (!isDirty) setIsDirty(true);
  };

  const updateSections = (updater: (prev: BlogSection[]) => BlogSection[]) => {
    markDirty();
    setSections((prev) => {
      const next = updater(prev);
      setContent(serializeSectionsToHtml(next));
      return next;
    });
  };

  const handleExtractDocument = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const isPdf = file.type === "application/pdf" || lowerName.endsWith(".pdf");
    const isDocx =
      file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      lowerName.endsWith(".docx");

    if (!isPdf && !isDocx) {
      setError("Please select a valid PDF or DOCX file.");
      e.target.value = "";
      return;
    }

    setError(null);
    setExtractingDoc(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/extract-document", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || `Failed to extract document (${res.status})`);
      }

      if (data?.text) {
        updateSections((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last && !last.content.replace(/<[^>]*>/g, "").trim()) {
            next[next.length - 1] = { ...last, content: data.text };
          } else {
            next.push({
              id: `section-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              content: data.text,
              spacing: 64,
              innerSpacing: 16,
            });
          }
          return next;
        });
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to extract document."
      );
    } finally {
      setExtractingDoc(false);
      e.target.value = "";
    }
  };

  const handleRestoreDraft = () => {
    if (!restorableDraft) return;
    setTitle(restorableDraft.title || "");
    setSlug(restorableDraft.slug || "");
    setExcerpt(restorableDraft.excerpt || "");
    const restoredSections =
      restorableDraft.sections && restorableDraft.sections.length > 0
        ? restorableDraft.sections
        : [
          {
            id: "section-1",
            content: restorableDraft.content || "",
            spacing: 64,
            innerSpacing: 16,
          },
        ];
    setSections(restoredSections);
    setContent(restorableDraft.content || serializeSectionsToHtml(restoredSections));
    setCoverImage(restorableDraft.coverImage || "");
    setCoverImageAlt(restorableDraft.coverImageAlt || "");
    setHeaderBgImage(restorableDraft.headerBgImage || "");
    setHeaderBgAlt(restorableDraft.headerBgAlt || "");
    setHeaderFgImage(restorableDraft.headerFgImage || "");
    setHeaderFgAlt(restorableDraft.headerFgAlt || "");
    setContentImages(restorableDraft.contentImages || []);
    setYoutubeVideos(restorableDraft.youtubeVideos || []);
    setUploadedVideos(restorableDraft.uploadedVideos || []);
    setFaqs(restorableDraft.faqs || []);
    setCustomFormHtml(restorableDraft.customFormHtml || "");
    setGoogleFormUrl(restorableDraft.googleFormUrl || "");
    setAuthor(restorableDraft.author || "IGNOU EduKyu Editorial Team");
    setCategory(restorableDraft.category || BLOG_CATEGORIES[0]);
    setReadTime(restorableDraft.readTime || "");
    setAutoReadTime(restorableDraft.autoReadTime ?? true);
    setTags(Array.isArray(restorableDraft.tags) ? restorableDraft.tags : []);
    setDisplayOrder(restorableDraft.displayOrder || "");
    setStatus(restorableDraft.status || "published");
    setMetaTitle(restorableDraft.metaTitle || "");
    setMetaDescription(restorableDraft.metaDescription || "");
    setMetaKeywords(restorableDraft.metaKeywords || "");
    const restoredCanonical = restorableDraft.canonicalUrl || "";
    setCanonicalUrl(restoredCanonical);
    setIsCanonical(
      typeof restorableDraft.isCanonical === "boolean"
        ? restorableDraft.isCanonical
        : Boolean(
            restoredCanonical &&
              restorableDraft.slug &&
              isSelfCanonicalUrl(restoredCanonical, restorableDraft.slug)
          )
    );
    setRedirectType(restorableDraft.redirectType || "none");
    setRedirectUrl(restorableDraft.redirectUrl || "");
    setUrlRedirects(restorableDraft.urlRedirects || []);
    setSchemaMarkup(restorableDraft.schemaMarkup || "");
    setRestorableDraft(null);
    markDirty();
  };

  const handleDiscardDraft = () => {
    try {
      window.localStorage.removeItem(draftStorageKey);
    } catch {
      // Ignore storage errors
    }
    setRestorableDraft(null);
  };

  const effectivePreviewSlug =
    slugify(slug) || slug.trim() || `your-${entityLower}-slug`;
  const selfCanonicalUrl = `${siteBaseUrl}${publicBasePath}/${effectivePreviewSlug}`;

  const syncSelfCanonicalForSlug = (nextSlugRaw: string, prevSlugRaw: string) => {
    if (!isCanonical) return;
    const prevWasSelfOrEmpty =
      !canonicalUrl.trim() ||
      isSelfCanonicalUrl(canonicalUrl, prevSlugRaw) ||
      canonicalUrl
        .trim()
        .toLowerCase()
        .startsWith(`${siteBaseUrl}${publicBasePath}/`.toLowerCase());
    if (!prevWasSelfOrEmpty) return;
    const cleanNext = slugify(nextSlugRaw);
    setCanonicalUrl(cleanNext ? `${siteBaseUrl}${publicBasePath}/${cleanNext}` : "");
  };

  const handleToggleCanonical = (checked: boolean) => {
    markDirty();
    setIsCanonical(checked);
    const currentSlug = slugify(slug || title);
    if (checked) {
      if (currentSlug) {
        setCanonicalUrl(`${siteBaseUrl}${publicBasePath}/${currentSlug}`);
      }
    } else if (
      !canonicalUrl.trim() ||
      isSelfCanonicalUrl(canonicalUrl, slug || title) ||
      canonicalUrl
        .trim()
        .toLowerCase()
        .startsWith(`${siteBaseUrl}${publicBasePath}/`.toLowerCase())
    ) {
      setCanonicalUrl("");
    }
  };

  const handleTitleChange = (newTitle: string) => {
    markDirty();
    setTitle(newTitle);
    if (!isEdit && (!slug || slug === slugify(title))) {
      const nextSlug = slugify(newTitle);
      setSlug(nextSlug);
      syncSelfCanonicalForSlug(nextSlug, slug);
    }
  };

  const addTagsFromInput = (raw: string) => {
    const incoming = raw
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
    if (incoming.length === 0) return;

    markDirty();
    setTags((prev) => {
      const seen = new Set(prev.map((p) => p.toLowerCase()));
      const next = [...prev];
      for (const item of incoming) {
        if (!seen.has(item.toLowerCase())) {
          seen.add(item.toLowerCase());
          next.push(item);
        }
      }
      return next;
    });
    setTagInput("");
  };

  const removeTag = (tagToRemove: string) => {
    markDirty();
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const appendHtmlToSection = (sectionId: string | number | null, snippet: string) => {
    updateSections((prev) => {
      if (prev.length === 0) {
        return [
          {
            id: `section-${Date.now()}`,
            content: snippet,
            spacing: 64,
            innerSpacing: 16,
          },
        ];
      }
      const targetId = sectionId ?? prev[prev.length - 1].id;
      return prev.map((s) =>
        s.id === targetId
          ? {
            ...s,
            content: s.content ? `${s.content}\n${snippet}` : snippet,
          }
          : s
      );
    });
  };

  const handleUploadContentImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    setError(null);
    setUploadingContentImages(true);
    try {
      const uploaded: BlogContentImage[] = [];
      for (const file of files) {
        const validationError = validateImageFile(file);
        if (validationError) {
          throw new Error(`${file.name}: ${validationError}`);
        }
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.url) {
          throw new Error(
            data?.error ||
            (res.status === 413
              ? `${file.name} exceeds server upload limit (max ~4MB on live).`
              : `Failed to upload ${file.name} (${res.status})`)
          );
        }
        uploaded.push({
          id: createClientId("img"),
          url: data.url,
          alt: file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " "),
        });
      }
      if (uploaded.length > 0) {
        markDirty();
        setContentImages((prev) => [...prev, ...uploaded]);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to upload content images.");
    } finally {
      setUploadingContentImages(false);
    }
  };

  const handleAddContentImageUrl = () => {
    const safe = sanitizeSafeUrl(contentImageUrlInput);
    if (!safe) {
      setError("Enter a valid https://, http://, or /api/uploads/... content image URL.");
      return;
    }
    setError(null);
    markDirty();
    setContentImages((prev) => [
      ...prev,
      {
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: safe,
        alt: "",
      },
    ]);
    setContentImageUrlInput("");
  };

  const handleAddYouTubeVideo = () => {
    const embed = toYouTubeEmbedUrl(youtubeUrlInput);
    if (!embed) {
      setError("Please enter a valid YouTube URL (youtube.com/watch?v=... or youtu.be/...).");
      return;
    }
    setError(null);
    markDirty();
    setYoutubeVideos((prev) => [
      ...prev,
      {
        id: `yt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: youtubeUrlInput.trim(),
        title: youtubeTitleInput.trim(),
      },
    ]);
    setYoutubeUrlInput("");
    setYoutubeTitleInput("");
  };

  const handleUploadVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const validationError = validateVideoFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError(null);
    setUploadingVideo(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        throw new Error(
          data?.error ||
          (res.status === 413
            ? "Video exceeds server limit (max 4MB)."
            : `Video upload failed (${res.status}).`)
        );
      }
      markDirty();
      setUploadedVideos((prev) => [
        ...prev,
        {
          id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: data.url,
          alt: "",
          name: file.name,
          mimeType: file.type || inferVideoMimeType(data.url),
        },
      ]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to upload video.");
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleAddVideoUrl = () => {
    const safe = sanitizeSafeUrl(videoUrlInput);
    if (!safe) {
      setError("Enter a valid https://, http://, or /api/uploads/... video URL.");
      return;
    }
    setError(null);
    markDirty();
    setUploadedVideos((prev) => [
      ...prev,
      {
        id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: safe,
        alt: "",
        mimeType: inferVideoMimeType(safe),
      },
    ]);
    setVideoUrlInput("");
  };

  const handleInsertComponentIntoSection = (
    sectionId: string | number,
    componentType: "custom-form" | "google-form" | "faq" | "table"
  ) => {
    if (componentType === "table") {
      const tableHtml =
        '<table style="width: 100%; border-collapse: collapse; margin: 20px 0; border: 1px solid #e5e7eb;"><thead><tr style="background-color: #f3f4f6;"><th style="border: 1px solid #e5e7eb; padding: 12px; text-align: left; font-weight: 600; color: #374151;">Header 1</th><th style="border: 1px solid #e5e7eb; padding: 12px; text-align: left; font-weight: 600; color: #374151;">Header 2</th><th style="border: 1px solid #e5e7eb; padding: 12px; text-align: left; font-weight: 600; color: #374151;">Header 3</th></tr></thead><tbody><tr><td style="border: 1px solid #e5e7eb; padding: 12px; color: #6b7280;">Row 1, Col 1</td><td style="border: 1px solid #e5e7eb; padding: 12px; color: #6b7280;">Row 1, Col 2</td><td style="border: 1px solid #e5e7eb; padding: 12px; color: #6b7280;">Row 1, Col 3</td></tr><tr><td style="border: 1px solid #e5e7eb; padding: 12px; color: #6b7280;">Row 2, Col 1</td><td style="border: 1px solid #e5e7eb; padding: 12px; color: #6b7280;">Row 2, Col 2</td><td style="border: 1px solid #e5e7eb; padding: 12px; color: #6b7280;">Row 2, Col 3</td></tr></tbody></table>';
      appendHtmlToSection(sectionId, tableHtml);
      setOpenComponentsSectionId(null);
      return;
    }

    if (componentType === "custom-form") {
      if (!customFormHtml.trim()) return;
      appendHtmlToSection(sectionId, customFormHtml.trim());
      setOpenComponentsSectionId(null);
      return;
    }

    if (componentType === "google-form") {
      const embed = normalizeGoogleFormEmbedUrl(googleFormUrl);
      if (!embed) {
        setError("Enter a valid Google Form URL (https://docs.google.com/forms/...) first.");
        return;
      }
      const iframeHtml = `<div style="margin: 20px 0;"><iframe src="${escapeHtmlAttr(embed)}" title="Google Form" style="width: 100%; height: 540px; border-radius: 12px; border: 1px solid #e2e8f0;" loading="lazy"></iframe></div>`;
      appendHtmlToSection(sectionId, iframeHtml);
      setOpenComponentsSectionId(null);
      return;
    }

    if (componentType === "faq") {
      const valid = faqs.filter((f) => f.question.trim() && f.answer.trim());
      if (valid.length === 0) return;
      const faqHtml = `<div data-blog-faq="true" style="margin: 24px 0;"><h2>Frequently Asked Questions</h2>${valid
        .map(
          (f) =>
            `<div style="margin-bottom: 12px; padding: 14px; border: 1px solid #e2e8f0; border-radius: 12px;"><h3 style="margin: 0 0 6px 0;">${escapeHtmlText(f.question.trim())}</h3><p style="margin: 0;">${escapeHtmlText(f.answer.trim())}</p></div>`
        )
        .join("")}</div>`;
      appendHtmlToSection(sectionId, faqHtml);
      setOpenComponentsSectionId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || redirecting) return;

    setError(null);
    setSuccess(null);

    if (!title.trim()) {
      setError(`${entityLabel} title is required.`);
      return;
    }

    const finalSlug = slugify(slug || title);
    if (!finalSlug) {
      setError("A valid URL slug (using letters, numbers, or hyphens) is required.");
      return;
    }
    setSlug(finalSlug);

    const plainBodyText = content.replace(/<[^>]*>/g, " ").trim();
    const hasEmbeddedMedia =
      content.includes("<img") ||
      content.includes("<video") ||
      content.includes("<iframe");
    if (!plainBodyText && !hasEmbeddedMedia) {
      setError(`${entityLabel} body content cannot be empty.`);
      return;
    }

    const missingVideoAlt = uploadedVideos.some((v) => !v.alt.trim());
    if (missingVideoAlt) {
      setError("Alternative text is required for every uploaded video.");
      return;
    }

    if (googleFormUrl.trim() && !normalizeGoogleFormEmbedUrl(googleFormUrl)) {
      setError("Google Form URL must be a valid https://docs.google.com/forms/... link.");
      return;
    }

    const resolvedSelfCanonical = `${siteBaseUrl}${publicBasePath}/${finalSlug}`;
    const finalCanonicalUrl = isCanonical
      ? canonicalUrl.trim() || resolvedSelfCanonical
      : canonicalUrl.trim();

    if (finalCanonicalUrl && !sanitizeSafeUrl(finalCanonicalUrl)) {
      setError("Canonical URL must be a valid https://, http://, or relative / URL.");
      return;
    }

    if (redirectType !== "none") {
      if (!redirectUrl.trim() || !sanitizeSafeUrl(redirectUrl)) {
        setError("Please enter a valid Redirect URL when 301/302 redirection is enabled.");
        return;
      }
    }

    if (schemaMarkup.trim() && !sanitizeSchemaMarkup(schemaMarkup)) {
      setError("Schema Markup (JSON-LD) contains invalid JSON. Please fix it or clear the field.");
      return;
    }

    const parsedOrder =
      displayOrder.trim() !== "" && Number.isFinite(Number(displayOrder))
        ? Number(displayOrder)
        : undefined;

    setSaving(true);

    const payload: Partial<Blog> = {
      title: title.trim(),
      slug: finalSlug,
      excerpt: excerpt.trim(),
      content,
      sections,
      coverImage,
      coverImageAlt: coverImageAlt.trim(),
      headerBgImage,
      headerBgAlt: headerBgAlt.trim(),
      headerFgImage,
      headerFgAlt: headerFgAlt.trim(),
      contentImages,
      youtubeVideos,
      uploadedVideos,
      faqs: faqs.filter((f) => f.question.trim() && f.answer.trim()),
      customFormHtml: customFormHtml.trim(),
      googleFormUrl: googleFormUrl.trim(),
      author: author.trim() || "IGNOU EduKyu Editorial Team",
      category: category.trim() || BLOG_CATEGORIES[0],
      readTime: effectiveReadTime,
      tags,
      displayOrder: parsedOrder,
      metaTitle: metaTitle.trim() || title.trim(),
      metaDescription: metaDescription.trim() || excerpt.trim(),
      metaKeywords: metaKeywords.trim(),
      isCanonical,
      canonicalUrl: finalCanonicalUrl,
      redirectType,
      redirectUrl: redirectType === "none" ? "" : redirectUrl.trim(),
      urlRedirects: urlRedirects.filter((r) => r.from.trim() && r.to.trim()),
      schemaMarkup: schemaMarkup.trim(),
      status,
    };

    try {
      const url =
        isEdit && initialData
          ? `${apiBasePath}/${initialData.id}`
          : apiBasePath;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Failed to save ${isNews ? "news" : "blog post"}.`);
        setSaving(false);
        return;
      }

      try {
        window.localStorage.removeItem(draftStorageKey);
      } catch {
        // Ignore storage errors
      }

      setIsDirty(false);
      setAutoSaveNote(null);
      setSuccess(`${entityLabel} saved successfully! Redirecting...`);
      setSaving(false);
      setRedirecting(true);

      redirectTimerRef.current = setTimeout(() => {
        router.push(adminBasePath);
        router.refresh();
      }, 1000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to connect to admin server.");
      setSaving(false);
    }
  };

  const previewMetaTitle = (metaTitle.trim() || title.trim() || `${entityLabel} Title | IGNOU Portal`).slice(0, 70);
  const previewMetaDesc = (
    metaDescription.trim() ||
    excerpt.trim() ||
    `Add a concise meta description to preview how this ${isNews ? "news item" : "article"} appears in Google Search.`
  ).slice(0, 165);
  const metaTitleLen = metaTitle.trim().length;
  const metaDescLen = metaDescription.trim().length;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Compact Action Bar (avoids duplicate page heading under AdminHeader) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            href={adminBasePath}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {isNews ? "News" : "Articles"}</span>
          </Link>
          {autoSaveNote && (
            <span className="text-[11px] font-medium text-slate-500 hidden sm:inline">
              {autoSaveNote}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[#009FE3]" />
            <span>Preview</span>
          </button>
          <Link
            href={adminBasePath}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving || redirecting}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-[#009FE3] hover:bg-[#0086bf] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#009FE3]/20 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>{status === "draft" ? "Saving Draft..." : "Publishing..."}</span>
              </>
            ) : redirecting ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Redirecting...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>
                  {isEdit
                    ? `Update ${entityLabel}`
                    : status === "draft"
                      ? "Save Draft"
                      : `Publish ${entityLabel}`}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Restore Local Draft Banner */}
      {restorableDraft && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <RotateCcw className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              An unsaved local draft from{" "}
              <strong>{new Date(restorableDraft.savedAt).toLocaleString("en-IN")}</strong> was
              found.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRestoreDraft}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
            >
              Restore Draft
            </button>
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-amber-800 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
            >
              Discard
            </button>
          </div>
        </div>
      )}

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

      {/* Main Form Grid: 4 cols (mobile), 8 cols (tablet), 12 cols (laptop/desktop) */}
      <div className="site-grid items-start">
        {/* Left Column: Title, Excerpt, Content */}
        <div className="col-span-4 md:col-span-8 lg:col-span-8 space-y-6 min-w-0">
          <div className="bg-white p-4 sm:p-6 lg:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                {entityLabel} Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. IGNOU Admission July 2026-27: Registration Link & Documents"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] focus:ring-2 focus:ring-[#009FE3]/10 outline-none text-sm sm:text-base font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                URL Slug <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center rounded-xl border border-slate-200 focus-within:border-[#009FE3] focus-within:ring-2 focus-within:ring-[#009FE3]/10 overflow-hidden">
                <span className="px-2.5 sm:px-3 py-2.5 bg-slate-50 border-r border-slate-200 text-[11px] sm:text-xs font-mono text-slate-400 shrink-0 max-w-[35%] truncate">
                  {publicBasePath}/
                </span>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => {
                    markDirty();
                    const nextSlug = normalizeSlugInput(e.target.value);
                    syncSelfCanonicalForSlug(nextSlug, slug);
                    setSlug(nextSlug);
                  }}
                  onBlur={() => {
                    const nextSlug = slugify(slug);
                    syncSelfCanonicalForSlug(nextSlug, slug);
                    setSlug(nextSlug);
                  }}
                  placeholder={isNews ? "ignou-admission-news-july-2026-27" : "ignou-admission-july-2026-27"}
                  className="w-full min-w-0 flex-1 px-3 sm:px-3.5 py-2.5 outline-none text-xs sm:text-sm font-mono text-slate-900"
                />
              </div>
              <div className="mt-3">
                <label className="inline-flex items-start gap-2.5 cursor-pointer select-none group">
                  <input
                    type="checkbox"
                    checked={isCanonical}
                    onChange={(e) => handleToggleCanonical(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#009FE3] focus:ring-2 focus:ring-[#009FE3]/20 cursor-pointer accent-[#009FE3]"
                  />
                  <span className="flex flex-col">
                    <span className="text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-slate-950">
                      Make this link canonical
                    </span>
                    <span className="text-[11px] sm:text-xs text-slate-500 break-all">
                      Adds &lt;link rel=&quot;canonical&quot;&gt; for {selfCanonicalUrl}
                    </span>
                  </span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Short Excerpt
              </label>
              <textarea
                rows={3}
                value={excerpt}
                onChange={(e) => {
                  markDirty();
                  setExcerpt(e.target.value);
                }}
                placeholder={`Summary snippet displayed on ${entityLower} cards...`}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] focus:ring-2 focus:ring-[#009FE3]/10 outline-none text-xs sm:text-sm text-slate-900"
              />
            </div>

            <div>
              <div className="flex flex-wrap justify-between items-center gap-3 mb-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Content Sections (HTML Editor) <span className="text-rose-500">*</span>
                </label>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-xs text-slate-500">
                    Heading gap fixed to 16px · Section gap fixed to 64px
                  </div>
                  <input
                    type="file"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    ref={docFileInputRef}
                    onChange={handleExtractDocument}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => docFileInputRef.current?.click()}
                    disabled={extractingDoc}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md flex items-center gap-2 text-xs sm:text-sm font-medium disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {extractingDoc ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                    <span>Extract Document</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSections((prev) => [
                        ...prev,
                        {
                          id: `section-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          content: "",
                          spacing: 64,
                          innerSpacing: 16,
                        },
                      ])
                    }
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md flex items-center gap-1.5 text-xs sm:text-sm font-medium cursor-pointer transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add Section</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {sections.map((section, idx) => (
                  <div
                    key={section.id}
                    className="border border-slate-200 rounded-xl p-3 bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="text-sm font-semibold text-slate-900">
                        Section {idx + 1}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="text-xs text-slate-500">Spacing (px)</label>
                        <input
                          type="number"
                          value={section.spacing}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            updateSections((prev) =>
                              prev.map((s) =>
                                s.id === section.id ? { ...s, spacing: val } : s
                              )
                            );
                          }}
                          className="w-20 px-2 py-1 border border-slate-300 rounded text-xs text-slate-900"
                        />
                        <label className="text-xs text-slate-500">
                          Heading Gap (fixed)
                        </label>
                        <input
                          type="number"
                          value={section.innerSpacing}
                          readOnly
                          className="w-20 px-2 py-1 border border-slate-300 rounded text-xs text-slate-700 bg-slate-50"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSections((prev) =>
                              prev.length <= 1
                                ? [
                                  {
                                    id: `section-${Date.now()}`,
                                    content: "",
                                    spacing: 64,
                                    innerSpacing: 16,
                                  },
                                ]
                                : prev.filter((s) => s.id !== section.id)
                            )
                          }
                          className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-medium cursor-pointer transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <RichTextEditor
                      value={section.content}
                      onChange={(nextVal) =>
                        updateSections((prev) =>
                          prev.map((s) =>
                            s.id === section.id ? { ...s, content: nextVal } : s
                          )
                        )
                      }
                      placeholder={`Content for section ${idx + 1}`}
                    />

                    {/* Per-section Insert Components */}
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenComponentsSectionId((prev) =>
                            prev === section.id ? null : section.id
                          )
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-[#009FE3] cursor-pointer"
                      >
                        {openComponentsSectionId === section.id ? (
                          <Minus className="w-3.5 h-3.5 text-[#009FE3]" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-[#009FE3]" />
                        )}
                        <span>Insert Components</span>
                      </button>

                      {openComponentsSectionId === section.id && (
                        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                          <button
                            type="button"
                            disabled={!customFormHtml.trim()}
                            onClick={() =>
                              handleInsertComponentIntoSection(section.id, "custom-form")
                            }
                            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-[#009FE3]/40 text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                              <Code2 className="w-3.5 h-3.5 text-[#009FE3]" />
                              <span>Custom Form</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {customFormHtml.trim()
                                ? "Insert custom HTML form"
                                : "Add form in Forms section first"}
                            </p>
                          </button>

                          <button
                            type="button"
                            disabled={!googleFormUrl.trim()}
                            onClick={() =>
                              handleInsertComponentIntoSection(section.id, "google-form")
                            }
                            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-[#009FE3]/40 text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                              <Link2 className="w-3.5 h-3.5 text-[#009FE3]" />
                              <span>Google Form</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {googleFormUrl.trim()
                                ? "Embed Google Form iframe"
                                : "Add Google Form URL first"}
                            </p>
                          </button>

                          <button
                            type="button"
                            disabled={
                              faqs.filter((f) => f.question.trim() && f.answer.trim())
                                .length === 0
                            }
                            onClick={() =>
                              handleInsertComponentIntoSection(section.id, "faq")
                            }
                            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-[#009FE3]/40 text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                              <HelpCircle className="w-3.5 h-3.5 text-[#009FE3]" />
                              <span>FAQ Section</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {faqs.filter((f) => f.question.trim() && f.answer.trim())
                                .length > 0
                                ? `${faqs.filter((f) => f.question.trim() && f.answer.trim()).length} items available`
                                : "Add FAQ items first"}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleInsertComponentIntoSection(section.id, "table")
                            }
                            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-[#009FE3]/40 text-left transition-colors cursor-pointer"
                          >
                            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                              <TableIcon className="w-3.5 h-3.5 text-[#009FE3]" />
                              <span>Table</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Insert a data table
                            </p>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                <p className="text-xs text-slate-500">
                  <strong>HTML Editor:</strong> Each section is an editable block. Use
                  spacing to add vertical space between sections and Insert Components as needed.
                </p>
              </div>
            </div>
          </div>

          {/* Content Images Gallery */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#009FE3]" />
                  <span>Content Images</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload or paste images for your {entityLower} body, then insert directly or copy URL.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={contentImagesInputRef}
                  type="file"
                  accept={ALLOWED_IMAGE_ACCEPT}
                  multiple
                  onChange={handleUploadContentImages}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => contentImagesInputRef.current?.click()}
                  disabled={uploadingContentImages}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#009FE3] hover:bg-[#0086bf] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {uploadingContentImages ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-3.5 h-3.5" />
                  )}
                  <span>{uploadingContentImages ? "Uploading..." : "Add Content Images"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setContentMediaModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-[#009FE3]" />
                  <span>Media Library</span>
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={contentImageUrlInput}
                onChange={(e) => setContentImageUrlInput(e.target.value)}
                placeholder="Or paste a content image URL (https://... or /api/uploads/...)"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
              />
              <button
                type="button"
                onClick={handleAddContentImageUrl}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer shrink-0"
              >
                Add
              </button>
            </div>

            {contentImages.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {contentImages.map((img, idx) => {
                  const key = img.id || `${img.url}-${idx}`;
                  return (
                    <div
                      key={key}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
                    >
                      <div className="flex items-start gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.url}
                          alt={img.alt || `Content image ${idx + 1}`}
                          className="w-20 h-16 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <input
                            type="text"
                            value={img.alt || ""}
                            onChange={(e) => {
                              markDirty();
                              const val = e.target.value;
                              setContentImages((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, alt: val } : item
                                )
                              );
                            }}
                            placeholder="Alt text for image"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 outline-none focus:border-[#009FE3]"
                          />
                          <p className="text-[11px] font-mono text-slate-400 truncate">
                            {img.url}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const safeAlt = escapeHtmlAttr(img.alt?.trim() || `${entityLabel} image`);
                            appendHtmlToSection(
                              null,
                              `<p><img src="${escapeHtmlAttr(img.url)}" alt="${safeAlt}" style="max-width: 100%; height: auto; border-radius: 8px; margin: 10px 0;" /></p>`
                            );
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#009FE3] hover:bg-[#0086bf] text-white text-[11px] font-bold cursor-pointer"
                        >
                          Insert in {entityLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => void copyText(img.url, `url-${key}`)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === `url-${key}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedId === `url-${key}` ? "Copied" : "Copy URL"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void copyText(
                              `![${img.alt?.trim() || "Image"}](${img.url})`,
                              `md-${key}`
                            )
                          }
                          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold cursor-pointer"
                        >
                          {copiedId === `md-${key}` ? "Copied MD" : "Copy MD"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            markDirty();
                            setContentImages((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="ml-auto px-2 py-1 rounded-lg text-rose-600 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Videos: YouTube & Direct Video Upload */}
          <div className="bg-white p-4 sm:p-6 lg:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <VideoIcon className="w-4 h-4 text-[#009FE3]" />
                <span>Videos (YouTube &amp; Direct Upload)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Embed YouTube videos or upload MP4/WebM/OGG/MOV videos directly (max 4MB per video).
              </p>
            </div>

            {/* YouTube Videos */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                YouTube Videos
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="url"
                  value={youtubeUrlInput}
                  onChange={(e) => setYoutubeUrlInput(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  className="sm:col-span-7 px-3.5 py-2 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
                />
                <input
                  type="text"
                  value={youtubeTitleInput}
                  onChange={(e) => setYoutubeTitleInput(e.target.value)}
                  placeholder="Optional title"
                  className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleAddYouTubeVideo}
                  className="sm:col-span-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </div>

              {youtubeVideos.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {youtubeVideos.map((vid, idx) => {
                    const embed = toYouTubeEmbedUrl(vid.url);
                    return (
                      <div
                        key={vid.id || idx}
                        className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2"
                      >
                        {embed && (
                          <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                            <iframe
                              src={embed}
                              title={vid.title || `YouTube ${idx + 1}`}
                              className="w-full h-full"
                              allowFullScreen
                            />
                          </div>
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-700 truncate">
                            {vid.title || vid.url}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {embed && (
                              <button
                                type="button"
                                onClick={() =>
                                  appendHtmlToSection(
                                    null,
                                    `<div style="margin: 16px 0;"><iframe src="${escapeHtmlAttr(embed)}" title="${escapeHtmlAttr(vid.title || "YouTube Video")}" style="width: 100%; aspect-ratio: 16/9; border-radius: 12px; border: 0;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
                                  )
                                }
                                className="px-2.5 py-1 rounded-lg bg-[#009FE3] hover:bg-[#0086bf] text-white text-[11px] font-bold cursor-pointer"
                              >
                                Insert
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                markDirty();
                                setYoutubeVideos((prev) => prev.filter((_, i) => i !== idx));
                              }}
                              className="px-2 py-1 rounded-lg text-rose-600 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Direct Video Upload */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Upload Videos (Max 4MB per video)
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Alternative text is required for each uploaded video.
                  </p>
                </div>
                <div>
                  <input
                    ref={videoFileInputRef}
                    type="file"
                    accept={ALLOWED_VIDEO_ACCEPT}
                    onChange={handleUploadVideoFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => videoFileInputRef.current?.click()}
                    disabled={uploadingVideo}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#009FE3] hover:bg-[#0086bf] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {uploadingVideo ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingVideo ? "Uploading Video..." : "Upload Video"}</span>
                  </button>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
                  placeholder="Or paste direct video URL (https://...mp4 or /api/uploads/...)"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
                />
                <button
                  type="button"
                  onClick={handleAddVideoUrl}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer shrink-0"
                >
                  Add
                </button>
              </div>

              {uploadedVideos.length > 0 && (
                <div className="space-y-3 pt-1">
                  {uploadedVideos.map((vid, idx) => {
                    const key = vid.id || `${vid.url}-${idx}`;
                    return (
                      <div
                        key={key}
                        className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5"
                      >
                        <video
                          controls
                          preload="metadata"
                          playsInline
                          className="w-full max-h-60 rounded-xl bg-black"
                        >
                          <source
                            src={vid.url}
                            type={inferVideoMimeType(vid.url, vid.mimeType)}
                          />
                        </video>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Video Alternative Text <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={vid.alt}
                            onChange={(e) => {
                              markDirty();
                              const val = e.target.value;
                              setUploadedVideos((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, alt: val } : item
                                )
                              );
                            }}
                            placeholder="Describe what happens in this video (required)"
                            className={`w-full px-3 py-2 rounded-xl border bg-white text-xs text-slate-900 outline-none focus:border-[#009FE3] ${!vid.alt.trim() ? "border-amber-300" : "border-slate-200"
                              }`}
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const safeAlt = escapeHtmlAttr(
                                vid.alt.trim() || vid.name || "Uploaded video"
                              );
                              const mime = inferVideoMimeType(vid.url, vid.mimeType);
                              appendHtmlToSection(
                                null,
                                `<figure style="margin: 16px 0;"><video controls preload="metadata" playsinline aria-label="${safeAlt}" style="width: 100%; max-width: 100%; border-radius: 12px;"><source src="${escapeHtmlAttr(vid.url)}" type="${mime}" /></video><figcaption style="font-size: 12px; color: #64748b; margin-top: 6px;">${escapeHtmlText(vid.alt.trim() || vid.name || "Video")}</figcaption></figure>`
                              );
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#009FE3] hover:bg-[#0086bf] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Insert in {entityLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => void copyText(vid.url, `vid-${key}`)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === `vid-${key}` ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedId === `vid-${key}` ? "Copied" : "Copy URL"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              markDirty();
                              setUploadedVideos((prev) => prev.filter((_, i) => i !== idx));
                            }}
                            className="ml-auto px-2 py-1 rounded-lg text-rose-600 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* FAQs & Interactive Forms */}
          <div className="bg-white p-4 sm:p-6 lg:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#009FE3]" />
                  <span>FAQ Section &amp; Forms</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Add {entityLower} FAQs (also generates FAQ Schema) and optional Google or Custom HTML forms.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  markDirty();
                  setFaqs((prev) => [...prev, { question: "", answer: "" }]);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 text-[#009FE3] hover:bg-sky-100 border border-sky-200 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add FAQ</span>
              </button>
            </div>

            {faqs.length > 0 && (
              <div className="space-y-3">
                {faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">FAQ #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          markDirty();
                          setFaqs((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => {
                        markDirty();
                        const val = e.target.value;
                        setFaqs((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, question: val } : item
                          )
                        );
                      }}
                      placeholder="Enter question"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 outline-none focus:border-[#009FE3]"
                    />
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        markDirty();
                        const val = e.target.value;
                        setFaqs((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, answer: val } : item
                          )
                        );
                      }}
                      placeholder="Enter answer"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-900 outline-none focus:border-[#009FE3]"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Google Form URL (Optional)
                </label>
                <input
                  type="url"
                  value={googleFormUrl}
                  onChange={(e) => {
                    markDirty();
                    setGoogleFormUrl(e.target.value);
                  }}
                  placeholder="https://docs.google.com/forms/d/e/.../viewform?usp=sf_link"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Custom Form (HTML)
                </label>
                <textarea
                  rows={4}
                  value={customFormHtml}
                  onChange={(e) => {
                    markDirty();
                    setCustomFormHtml(e.target.value);
                  }}
                  placeholder='<form action="/api/enquiries" method="post">...</form>'
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs font-mono text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* SEO Box with Counters, Google SERP Preview & Advanced SEO Options */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#009FE3]" />
                <span>Search Engine Optimization (SEO)</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAdvancedSeo((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#009FE3] hover:underline cursor-pointer"
              >
                <span>{showAdvancedSeo ? "Hide Advanced SEO Options" : "Show Advanced SEO Options"}</span>
                {showAdvancedSeo ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Meta Title
                </label>
                <span
                  className={`text-[11px] font-semibold ${metaTitleLen === 0
                    ? "text-slate-400"
                    : metaTitleLen <= 60
                      ? "text-emerald-600"
                      : "text-amber-600"
                    }`}
                >
                  {metaTitleLen}/60 chars
                </span>
              </div>
              <input
                type="text"
                value={metaTitle}
                onChange={(e) => {
                  markDirty();
                  setMetaTitle(e.target.value);
                }}
                placeholder="Custom browser tab and search title (recommended 50–60 chars)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] focus:ring-2 focus:ring-[#009FE3]/10 outline-none text-xs sm:text-sm text-slate-900"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Meta Description
                </label>
                <span
                  className={`text-[11px] font-semibold ${metaDescLen === 0
                    ? "text-slate-400"
                    : metaDescLen <= 160
                      ? "text-emerald-600"
                      : "text-amber-600"
                    }`}
                >
                  {metaDescLen}/160 chars
                </span>
              </div>
              <textarea
                rows={2}
                value={metaDescription}
                onChange={(e) => {
                  markDirty();
                  setMetaDescription(e.target.value);
                }}
                placeholder="Google search results snippet (recommended 120–160 chars)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] focus:ring-2 focus:ring-[#009FE3]/10 outline-none text-xs sm:text-sm text-slate-900"
              />
            </div>

            {showAdvancedSeo && (
              <div className="space-y-4 pt-3 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Meta Keywords
                  </label>
                  <input
                    type="text"
                    value={metaKeywords}
                    onChange={(e) => {
                      markDirty();
                      setMetaKeywords(e.target.value);
                    }}
                    placeholder="online mba, ignou admission, distance education, tee exam"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Canonical URL
                  </label>
                  <input
                    type="url"
                    value={canonicalUrl}
                    onChange={(e) => {
                      markDirty();
                      const nextVal = e.target.value;
                      setCanonicalUrl(nextVal);
                      if (!nextVal.trim()) {
                        setIsCanonical(false);
                      } else {
                        setIsCanonical(isSelfCanonicalUrl(nextVal, slug || title));
                      }
                    }}
                    placeholder={`https://ignouadmission.edukyu.com${publicBasePath}/your-${entityLower}-slug`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Redirection Type
                    </label>
                    <select
                      value={redirectType}
                      onChange={(e) => {
                        markDirty();
                        setRedirectType(e.target.value as "none" | "301" | "302");
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs sm:text-sm outline-none focus:border-[#009FE3]"
                    >
                      <option value="none">None</option>
                      <option value="301">301 (Permanent)</option>
                      <option value="302">302 (Temporary)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Redirect URL
                    </label>
                    <input
                      type="url"
                      value={redirectUrl}
                      disabled={redirectType === "none"}
                      onChange={(e) => {
                        markDirty();
                        setRedirectUrl(e.target.value);
                      }}
                      placeholder={`https://example.com/redirect-to or ${publicBasePath}/new-slug`}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-400"
                    />
                  </div>
                </div>

                {/* URL Redirects (Old to New) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      URL Redirects (Old to New)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        markDirty();
                        setUrlRedirects((prev) => [...prev, { from: "", to: "" }]);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Redirect</span>
                    </button>
                  </div>

                  {urlRedirects.map((rule, idx) => (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-11 gap-2 items-center">
                      <input
                        type="text"
                        value={rule.from}
                        onChange={(e) => {
                          markDirty();
                          const val = e.target.value;
                          setUrlRedirects((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, from: val } : r))
                          );
                        }}
                        placeholder={`Old URL slug (e.g. old-${entityLower}-slug)`}
                        className="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 outline-none focus:border-[#009FE3]"
                      />
                      <input
                        type="text"
                        value={rule.to}
                        onChange={(e) => {
                          markDirty();
                          const val = e.target.value;
                          setUrlRedirects((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, to: val } : r))
                          );
                        }}
                        placeholder={`New URL slug (e.g. new-${entityLower}-slug)`}
                        className="sm:col-span-5 px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 outline-none focus:border-[#009FE3]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          markDirty();
                          setUrlRedirects((prev) => prev.filter((_, i) => i !== idx));
                        }}
                        className="sm:col-span-1 p-2 rounded-xl text-rose-600 hover:bg-rose-50 flex items-center justify-center cursor-pointer"
                        aria-label="Remove redirect"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Schema Markup (JSON-LD) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Schema Markup (JSON-LD)
                    </label>
                    {schemaMarkup.trim() && (
                      <span
                        className={`text-[11px] font-semibold ${sanitizeSchemaMarkup(schemaMarkup)
                            ? "text-emerald-600"
                            : "text-rose-600"
                          }`}
                      >
                        {sanitizeSchemaMarkup(schemaMarkup) ? "Valid JSON-LD" : "Invalid JSON"}
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={5}
                    value={schemaMarkup}
                    onChange={(e) => {
                      markDirty();
                      setSchemaMarkup(e.target.value);
                    }}
                    placeholder={`{\n  "@context": "https://schema.org",\n  "@type": "${isNews ? "NewsArticle" : "BlogPosting"}"\n}`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs font-mono text-slate-900"
                  />
                </div>
              </div>
            )}

            {/* SERP Preview */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Google Search Preview
              </div>
              <div className="text-xs text-emerald-700 truncate">
                https://ignouadmission.edukyu.com{publicBasePath}/{slug || `your-${entityLower}-slug`}
              </div>
              <div className="text-base font-semibold text-blue-700 leading-snug truncate">
                {previewMetaTitle}
              </div>
              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {previewMetaDesc}
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Metadata, Featured Image, Status */}
        <div className="col-span-4 md:col-span-8 lg:col-span-4 space-y-6 min-w-0">
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-5">
            <h3 className="text-sm font-bold text-slate-900 pb-3 border-b border-slate-100">
              Publishing Settings
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => {
                  markDirty();
                  setStatus(e.target.value as "published" | "draft");
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs sm:text-sm outline-none focus:border-[#009FE3]"
              >
                <option value="published">Published Live</option>
                <option value="draft">Save as Draft</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Category
                </label>
                <button
                  type="button"
                  onClick={() => setCustomCategoryMode((prev) => !prev)}
                  className="text-[11px] font-semibold text-[#009FE3] hover:underline cursor-pointer"
                >
                  {customCategoryMode ? "Use Preset List" : "Type Custom"}
                </button>
              </div>
              {customCategoryMode ? (
                <input
                  type="text"
                  value={category}
                  onChange={(e) => {
                    markDirty();
                    setCategory(e.target.value);
                  }}
                  placeholder="Enter category"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
                />
              ) : (
                <select
                  value={category}
                  onChange={(e) => {
                    markDirty();
                    setCategory(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs sm:text-sm outline-none focus:border-[#009FE3]"
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Author
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => {
                  markDirty();
                  setAuthor(e.target.value);
                }}
                placeholder="e.g. IGNOU EduKyu Editorial Team"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Read Time
                </label>
                <button
                  type="button"
                  onClick={() => {
                    markDirty();
                    if (autoReadTime) {
                      setReadTime(computedReadTime);
                      setAutoReadTime(false);
                    } else {
                      setAutoReadTime(true);
                    }
                  }}
                  className="text-[11px] font-semibold text-[#009FE3] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{autoReadTime ? "Override manually" : "Use Auto-calc"}</span>
                </button>
              </div>
              {autoReadTime ? (
                <div className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-700 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-[#009FE3]" />
                    {computedReadTime}
                  </span>
                  <span className="text-[11px] text-slate-400">Auto-calculated</span>
                </div>
              ) : (
                <input
                  type="text"
                  value={readTime}
                  onChange={(e) => {
                    markDirty();
                    setReadTime(e.target.value);
                  }}
                  placeholder="e.g. 5 min read"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                Display Order / Trending (Optional)
              </label>
              <input
                type="number"
                min={0}
                value={displayOrder}
                onChange={(e) => {
                  markDirty();
                  setDisplayOrder(e.target.value);
                }}
                placeholder="Lower number shows first (e.g. 1)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
              />
            </div>

            {/* Tags Pill Input + Preset Tag Suggestions */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Tags
                </label>
                <button
                  type="button"
                  onClick={() => setShowPresetTags((prev) => !prev)}
                  className="text-[11px] font-semibold text-[#009FE3] hover:underline cursor-pointer"
                >
                  {showPresetTags ? "Hide Presets" : "Suggested Tags"}
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onFocus={() => setShowPresetTags(true)}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTagsFromInput(tagInput);
                    }
                  }}
                  placeholder="Select or type tags..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs sm:text-sm text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => addTagsFromInput(tagInput)}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              {showPresetTags && (
                <div className="mt-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 max-h-36 overflow-y-auto flex flex-wrap gap-1.5">
                  {PRESET_BLOG_TAGS.filter(
                    (preset) => !tags.some((t) => t.toLowerCase() === preset.toLowerCase())
                  ).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => addTagsFromInput(preset)}
                      className="px-2 py-0.5 rounded-full bg-white border border-slate-200 hover:border-[#009FE3] hover:text-[#009FE3] text-[11px] font-medium text-slate-600 cursor-pointer transition-colors"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              )}
              {tags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200/80 text-sky-800 text-[11px] font-semibold"
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="text-sky-600 hover:text-rose-600 cursor-pointer"
                        aria-label={`Remove ${tag}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
            <ImageUploader
              value={coverImage}
              onChange={(url) => {
                markDirty();
                setCoverImage(url);
              }}
              label={`${entityLabel} Cover Image`}
              helper="Recommended size: 1200x630 (JPG, PNG, WebP, GIF)"
            />
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                Cover Image Alt Text (Optional)
              </label>
              <input
                type="text"
                value={coverImageAlt}
                onChange={(e) => {
                  markDirty();
                  setCoverImageAlt(e.target.value);
                }}
                placeholder="Alternative text for the cover image"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs text-slate-900"
              />
            </div>
          </div>

          {/* Header Background & Foreground Images */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-2xs space-y-4">
            <button
              type="button"
              onClick={() => setShowHeaderImages((prev) => !prev)}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#009FE3]" />
                <span>Header Banner Images</span>
              </span>
              {showHeaderImages ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {showHeaderImages && (
              <div className="space-y-5 pt-2 border-t border-slate-100">
                <div className="space-y-2">
                  <ImageUploader
                    value={headerBgImage}
                    onChange={(url) => {
                      markDirty();
                      setHeaderBgImage(url);
                    }}
                    label="Header Background Image"
                    helper={`Appears as the background in the ${entityLower} header`}
                  />
                  <input
                    type="text"
                    value={headerBgAlt}
                    onChange={(e) => {
                      markDirty();
                      setHeaderBgAlt(e.target.value);
                    }}
                    placeholder="Background image alt text (optional)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs text-slate-900"
                  />
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-100">
                  <ImageUploader
                    value={headerFgImage}
                    onChange={(url) => {
                      markDirty();
                      setHeaderFgImage(url);
                    }}
                    label="Header Foreground Image"
                    helper="Appears positioned over the header background"
                  />
                  <input
                    type="text"
                    value={headerFgAlt}
                    onChange={(e) => {
                      markDirty();
                      setHeaderFgAlt(e.target.value);
                    }}
                    placeholder="Foreground image alt text (optional)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-[#009FE3] outline-none text-xs text-slate-900"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <MediaLibraryModal
        open={contentMediaModalOpen}
        onClose={() => setContentMediaModalOpen(false)}
        onSelect={(url) => {
          markDirty();
          setContentImages((prev) => [
            ...prev,
            {
              id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              url,
              alt: "",
            },
          ]);
        }}
        title="Add Image from Media Library"
      />

      {/* Live Preview Modal */}
      <BlogPreviewModal
        mode={mode}
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={title}
        slug={slug}
        status={status}
        category={category}
        readTime={effectiveReadTime}
        author={author}
        coverImage={coverImage}
        coverImageAlt={coverImageAlt}
        headerBgImage={headerBgImage}
        headerBgAlt={headerBgAlt}
        headerFgImage={headerFgImage}
        headerFgAlt={headerFgAlt}
        excerpt={excerpt}
        content={content}
        tags={tags}
        youtubeVideos={youtubeVideos}
        uploadedVideos={uploadedVideos}
        faqs={faqs}
        customFormHtml={customFormHtml}
        googleFormUrl={googleFormUrl}
      />
    </form>
  );
}
