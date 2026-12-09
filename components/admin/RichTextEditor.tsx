"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  List,
  ListOrdered,
  Split,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Quote,
  Code,
  Link as LinkIcon,
  Unlink,
  Image as ImageIcon,
  Video as VideoIcon,
  UploadCloud,
  Table as TableIcon,
  Palette,
  Undo2,
  Redo2,
  SquarePen,
  Eye,
} from "lucide-react";
import { sanitizePastedHtml, sanitizeSafeUrl } from "@/lib/sanitize";
import {
  ALLOWED_IMAGE_ACCEPT,
  MediaLibraryModal,
  validateImageFile,
} from "./MediaLibraryModal";
import {
  ALLOWED_VIDEO_ACCEPT,
  inferVideoMimeType,
  toYouTubeEmbedUrl,
  validateVideoFile,
} from "@/lib/blog-media";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

type ViewMode = "editor" | "preview" | "split";
type BlockFormat = "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "blockquote" | "pre" | null;

interface ActiveFormats {
  block: BlockFormat;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  list: "ul" | "ol" | null;
  align: "left" | "center" | "right" | null;
  link: boolean;
}

const EMPTY_FORMATS: ActiveFormats = {
  block: null,
  bold: false,
  italic: false,
  underline: false,
  list: null,
  align: null,
  link: false,
};

function unwrapBoldTags(root: HTMLElement | null) {
  if (!root) return;
  Array.from(root.querySelectorAll("b, strong")).forEach((el) => {
    const parent = el.parentNode;
    if (!parent) return;
    while (el.firstChild) {
      parent.insertBefore(el.firstChild, el);
    }
    parent.removeChild(el);
  });
}

export function RichTextEditor({
  value = "",
  onChange,
  placeholder = "Start typing your content here...",
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const colorRangeRef = useRef<Range | null>(null);
  const activeLinkRef = useRef<HTMLAnchorElement | null>(null);
  const tablePlaceholderRef = useRef<HTMLSpanElement | null>(null);

  const [viewMode, setViewMode] = useState<ViewMode>("preview");

  // Link Modal
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkText, setLinkText] = useState("");
  const [linkType, setLinkType] = useState<"dofollow" | "nofollow">("dofollow");
  const [linkError, setLinkError] = useState<string | null>(null);

  // Image Modal
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [imageError, setImageError] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);

  // Video Modal
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [videoTab, setVideoTab] = useState<"youtube" | "upload">("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [youtubeTitle, setYoutubeTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoAlt, setVideoAlt] = useState("");
  const [videoMime, setVideoMime] = useState("");
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  // Table Modal
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [tableRows, setTableRows] = useState("3");
  const [tableCols, setTableCols] = useState("3");

  // Color Picker Dropdown
  const [colorOpen, setColorOpen] = useState(false);
  const [selectedColor, setSelectedColor] = useState("#000000");

  // Vertical Spacing Popover
  const [spacingOpen, setSpacingOpen] = useState(false);
  const [verticalSpacing, setVerticalSpacing] = useState("8");
  const spacingRangeRef = useRef<Range | null>(null);

  // Active selection / cursor formatting state
  const [activeFormats, setActiveFormats] = useState<ActiveFormats>(EMPTY_FORMATS);

  const detectActiveFormats = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) {
      setActiveFormats(EMPTY_FORMATS);
      return;
    }
    const anchor = sel.anchorNode;
    const container =
      anchor && editorRef.current?.contains(anchor)
        ? editorRef.current
        : anchor && previewRef.current?.contains(anchor)
          ? previewRef.current
          : null;

    if (!container) {
      return;
    }

    let block: BlockFormat = null;
    let bold = false;
    let italic = false;
    let underline = false;
    let list: "ul" | "ol" | null = null;
    let align: "left" | "center" | "right" | null = null;
    let link = false;

    let cur: Node | null = anchor;
    if (cur?.nodeType === Node.TEXT_NODE) {
      cur = cur.parentElement;
    }

    while (cur && cur !== container) {
      if (cur instanceof HTMLElement) {
        const tag = cur.tagName.toLowerCase();

        if (tag === "b" || tag === "strong") {
          bold = true;
        } else if (!/^h[1-6]$/.test(tag) && cur.style?.fontWeight) {
          const fw = cur.style.fontWeight;
          const parsed = parseInt(fw, 10);
          if (fw === "bold" || fw === "bolder" || (!isNaN(parsed) && parsed >= 600)) {
            bold = true;
          }
        }

        if (tag === "i" || tag === "em" || cur.style?.fontStyle === "italic") {
          italic = true;
        }

        if (tag === "u" || cur.style?.textDecoration?.includes("underline")) {
          underline = true;
        }

        if (tag === "a") {
          link = true;
        }

        if (!list && (tag === "ul" || tag === "ol")) {
          list = tag;
        }

        if (
          !block &&
          ["p", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre"].includes(tag)
        ) {
          block = tag as BlockFormat;
        }

        if (
          !align &&
          ["p", "h1", "h2", "h3", "h4", "h5", "h6", "div", "li", "blockquote"].includes(tag)
        ) {
          const textAlign = (cur.style?.textAlign || cur.getAttribute("align") || "").toLowerCase();
          if (textAlign === "left" || textAlign === "center" || textAlign === "right") {
            align = textAlign;
          }
        }
      }
      cur = cur.parentNode;
    }

    try {
      if (!bold && !/^h[1-6]$/.test(block || "") && document.queryCommandState("bold")) {
        bold = true;
      }
      if (!italic && document.queryCommandState("italic")) {
        italic = true;
      }
      if (!underline && document.queryCommandState("underline")) {
        underline = true;
      }
    } catch {
      // Ignore queryCommandState errors on detached nodes
    }

    setActiveFormats({ block, bold, italic, underline, list, align, link });
  }, []);

  useEffect(() => {
    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || !sel.anchorNode) return;
      if (
        editorRef.current?.contains(sel.anchorNode) ||
        previewRef.current?.contains(sel.anchorNode)
      ) {
        detectActiveFormats();
      }
    };
    document.addEventListener("selectionchange", handleSelectionChange);
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
    };
  }, [detectActiveFormats]);

  // Sync external `value` into active contentEditable refs
  useEffect(() => {
    const next = value || "";
    if (editorRef.current && editorRef.current.innerHTML !== next) {
      editorRef.current.innerHTML = next;
    }
    if (previewRef.current && previewRef.current.innerHTML !== next) {
      previewRef.current.innerHTML = next;
    }
  }, [value, viewMode]);

  const getActiveContainer = useCallback((): HTMLDivElement | null => {
    const active = document.activeElement;
    if (
      active === editorRef.current ||
      (editorRef.current && editorRef.current.contains(active))
    ) {
      return editorRef.current;
    }
    if (
      active === previewRef.current ||
      (previewRef.current && previewRef.current.contains(active)) ||
      (viewMode === "preview" && previewRef.current)
    ) {
      return previewRef.current;
    }
    return editorRef.current || previewRef.current;
  }, [viewMode]);

  const emitHtml = useCallback(
    (sourceEl: HTMLDivElement | null) => {
      if (!sourceEl) return;
      let html = sourceEl.innerHTML;
      if (html === "<br>" || html === "<p><br></p>") {
        sourceEl.innerHTML = "";
        html = "";
      }
      if (html !== value) {
        onChange(html);
      }
      if (viewMode === "split") {
        if (sourceEl === editorRef.current && previewRef.current) {
          previewRef.current.innerHTML = html;
        } else if (sourceEl === previewRef.current && editorRef.current) {
          editorRef.current.innerHTML = html;
        }
      }
      detectActiveFormats();
    },
    [onChange, value, viewMode, detectActiveFormats]
  );

  const handleEditorInput = useCallback(() => {
    emitHtml(editorRef.current);
  }, [emitHtml]);

  const handlePreviewInput = useCallback(() => {
    emitHtml(previewRef.current);
  }, [emitHtml]);

  const handleClickCapture = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a");
      const button = target?.closest?.("button");
      const iframe = target?.closest?.("iframe");
      const interactive = anchor || button || iframe;
      if (interactive) {
        e.preventDefault();
        e.stopPropagation();
        const container = getActiveContainer();
        if (!container) return;
        container.focus();
        try {
          const range = document.createRange();
          range.setStartAfter(interactive);
          range.collapse(true);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
        } catch {
          // Ignore selection errors
        }
      }
    },
    [getActiveContainer]
  );

  const execCommand = useCallback(
    (command: string, commandValue?: string) => {
      const container = getActiveContainer();
      if (!container) return;
      container.focus();
      document.execCommand(command, false, commandValue);
      emitHtml(container);
    },
    [getActiveContainer, emitHtml]
  );

  const insertHtmlAtSelection = useCallback(
    (html: string, explicitRange: Range | null = null) => {
      const container = getActiveContainer();
      if (!container && !explicitRange) return;
      try {
        container?.focus();
      } catch {
        // Ignore focus error
      }

      const sel = window.getSelection();
      let range: Range | null = null;
      if (explicitRange) {
        try {
          range = explicitRange.cloneRange();
        } catch {
          range = null;
        }
      }
      if (!range) {
        if (sel && sel.rangeCount > 0) {
          range = sel.getRangeAt(0);
        } else if (container) {
          range = document.createRange();
          range.selectNodeContents(container);
          range.collapse(false);
          sel?.removeAllRanges();
          sel?.addRange(range);
        }
      }

      if (range) {
        const temp = document.createElement("div");
        temp.innerHTML = html;
        try {
          range.deleteContents();
          const frag = document.createDocumentFragment();
          while (temp.firstChild) {
            frag.appendChild(temp.firstChild);
          }
          range.insertNode(frag);
          range.collapse(false);
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(range);
          }
        } catch {
          if (container) {
            const p = document.createElement("p");
            p.innerHTML = html;
            container.appendChild(p);
          }
        }
      }

      emitHtml(container || editorRef.current);
    },
    [getActiveContainer, emitHtml]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent<HTMLDivElement>) => {
      e.preventDefault();
      const plain = e.clipboardData.getData("text/plain");
      const rawHtml = e.clipboardData.getData("text/html");
      const container = getActiveContainer();
      if (!container) return;
      container.focus();

      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;
      const range = sel.getRangeAt(0);
      range.deleteContents();

      let sanitized = "";
      if (rawHtml) {
        sanitized = sanitizePastedHtml(rawHtml);
      } else if (plain) {
        sanitized = plain
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/\r?\n/g, "<br>");
      }

      const temp = document.createElement("div");
      temp.innerHTML = sanitized;
      temp.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((heading) => {
        unwrapBoldTags(heading as HTMLElement);
      });

      const frag = document.createDocumentFragment();
      while (temp.firstChild) {
        frag.appendChild(temp.firstChild);
      }

      range.insertNode(frag);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);

      emitHtml(container);
    },
    [getActiveContainer, emitHtml]
  );

  const handleParagraph = () => {
    const container = getActiveContainer();
    if (!container) return;
    container.focus();
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    if (range.collapsed) {
      execCommand("formatBlock", "<p>");
      return;
    }

    const extracted = range.extractContents();
    const cleanInlineWrappers = (node: Node): Node => {
      if (node.nodeType === Node.TEXT_NODE) return node;
      const name = node.nodeName.toLowerCase();
      if (["span", "font", "small", "big", "mark", "sub", "sup"].includes(name)) {
        const frag = document.createDocumentFragment();
        while (node.firstChild) {
          frag.appendChild(cleanInlineWrappers(node.firstChild));
        }
        return frag;
      }
      const clone = node.cloneNode(false);
      let child = node.firstChild;
      while (child) {
        clone.appendChild(cleanInlineWrappers(child));
        child = child.nextSibling;
      }
      return clone;
    };

    const cleanedFrag = document.createDocumentFragment();
    let child = extracted.firstChild;
    while (child) {
      const next = child.nextSibling;
      cleanedFrag.appendChild(cleanInlineWrappers(child));
      child = next;
    }

    const p = document.createElement("p");
    p.appendChild(cleanedFrag);
    range.insertNode(p);
    range.setStartAfter(p);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);

    emitHtml(container);
  };

  const handleBold = () => {
    const container = getActiveContainer();
    if (!container) return;
    try {
      container.focus();
    } catch {
      // Ignore
    }
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    if (range.collapsed) {
      execCommand("bold");
      return;
    }

    try {
      const extracted = range.extractContents();
      const isNodeBold = (textNode: Node): boolean => {
        let cur = textNode.parentElement;
        while (cur) {
          const tag = cur.tagName?.toLowerCase();
          if (tag === "strong" || tag === "b") return true;
          const fw = cur.style?.fontWeight || cur.getAttribute?.("data-font-weight");
          if (fw) {
            if (fw === "bold" || fw === "bolder") return true;
            const parsed = parseInt(fw, 10);
            if (!isNaN(parsed) && parsed >= 600) return true;
          }
          cur = cur.parentElement;
        }
        return false;
      };

      const walker = document.createTreeWalker(extracted, NodeFilter.SHOW_TEXT, null);
      let allBold = true;
      while (walker.nextNode()) {
        const t = walker.currentNode;
        if (t.nodeValue && t.nodeValue.trim() && !isNodeBold(t)) {
          allBold = false;
          break;
        }
      }

      let replacement: Node;
      if (allBold) {
        const elWalker = document.createTreeWalker(extracted, NodeFilter.SHOW_ELEMENT, null);
        const els: HTMLElement[] = [];
        while (elWalker.nextNode()) {
          els.push(elWalker.currentNode as HTMLElement);
        }
        els.forEach((el) => {
          const tag = el.tagName?.toLowerCase();
          if (tag === "strong" || tag === "b") {
            const parent = el.parentNode;
            if (!parent) return;
            while (el.firstChild) parent.insertBefore(el.firstChild, el);
            parent.removeChild(el);
          } else if (el.style?.fontWeight) {
            el.style.fontWeight = "";
            if (!el.getAttribute("style")) el.removeAttribute("style");
          }
        });
        replacement = extracted;
      } else {
        const b = document.createElement("b");
        b.appendChild(extracted);
        b.style.fontWeight = "600";
        replacement = b;
      }

      range.insertNode(replacement);
      const nextRange = document.createRange();
      if (replacement.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
        let last: Node | null = replacement.lastChild;
        while (last && last.lastChild) last = last.lastChild;
        if (last) nextRange.setStartAfter(last);
        else nextRange.setStart(range.startContainer, range.startOffset);
      } else {
        nextRange.setStartAfter(replacement);
      }
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
    } catch {
      document.execCommand("bold", false);
    }

    emitHtml(container);
  };

  const applyHeading = (level: 1 | 2 | 3 | 4 | 5 | 6) => {
    const container = getActiveContainer();
    if (!container) return;
    container.focus();
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    const tagName = `h${level}`;

    try {
      if (range.collapsed) {
        let block: Node | null = range.startContainer;
        if (block.nodeType === Node.TEXT_NODE) block = block.parentElement;
        while (block && block !== container) {
          const t = (block as HTMLElement).tagName?.toLowerCase();
          if (t && ["p", "div", "li", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "pre"].includes(t)) {
            break;
          }
          block = block.parentElement;
        }
        if (block && block !== container) {
          const el = block as HTMLElement;
          const curTag = el.tagName.toLowerCase();
          if (curTag !== tagName) {
            const heading = document.createElement(tagName);
            while (el.firstChild) heading.appendChild(el.firstChild);
            unwrapBoldTags(heading);
            if (curTag === "li") {
              el.appendChild(heading);
            } else {
              el.parentNode?.replaceChild(heading, el);
            }
            const nextRange = document.createRange();
            nextRange.setStart(heading, 0);
            nextRange.collapse(true);
            sel.removeAllRanges();
            sel.addRange(nextRange);
          }
        } else {
          const heading = document.createElement(tagName);
          heading.appendChild(document.createTextNode(""));
          range.insertNode(heading);
          const nextRange = document.createRange();
          nextRange.setStart(heading, 0);
          nextRange.collapse(true);
          sel.removeAllRanges();
          sel.addRange(nextRange);
        }
      } else {
        const extracted = range.extractContents();
        const heading = document.createElement(tagName);
        heading.appendChild(extracted);
        unwrapBoldTags(heading);
        range.insertNode(heading);
        const nextRange = document.createRange();
        nextRange.setStartAfter(heading);
        nextRange.collapse(true);
        sel.removeAllRanges();
        sel.addRange(nextRange);
      }
    } catch {
      execCommand("formatBlock", `<${tagName}>`);
    }

    container.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => unwrapBoldTags(h as HTMLElement));
    emitHtml(container);
  };

  const openSpacingPopover = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      spacingRangeRef.current = sel.getRangeAt(0).cloneRange();
    } else {
      spacingRangeRef.current = null;
    }
    setColorOpen(false);
    setSpacingOpen((prev) => !prev);
  };

  const applyVerticalSpacing = () => {
    const px = parseInt(verticalSpacing, 10);
    if (isNaN(px) || px < 0) return;

    const container = getActiveContainer();
    if (!container) return;
    container.focus();

    const sel = window.getSelection();
    if (spacingRangeRef.current && sel) {
      try {
        sel.removeAllRanges();
        sel.addRange(spacingRangeRef.current);
      } catch {
        // Ignore
      }
    }

    if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0).cloneRange();
    const blockTags = new Set([
      "p",
      "div",
      "li",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "blockquote",
      "pre",
      "td",
      "th",
      "tr",
    ]);
    const targets = new Set<HTMLElement>();

    const walker = document.createTreeWalker(container, NodeFilter.SHOW_ELEMENT, null);
    while (walker.nextNode()) {
      const node = walker.currentNode as HTMLElement;
      const tag = node.tagName?.toLowerCase();
      if (!tag) continue;
      if (tag === "ul" || tag === "ol") {
        Array.from(node.querySelectorAll("li")).forEach((li) => {
          try {
            if (range.intersectsNode(li)) targets.add(li);
          } catch {
            // Ignore
          }
        });
        continue;
      }
      try {
        if (blockTags.has(tag) && range.intersectsNode(node)) {
          targets.add(node);
        }
      } catch {
        // Ignore
      }
    }

    if (targets.size === 0) {
      let cur: Node | null = range.startContainer;
      if (cur.nodeType === Node.TEXT_NODE) cur = cur.parentElement;
      while (cur && cur !== container) {
        const tag = (cur as HTMLElement).tagName?.toLowerCase();
        if (tag && (blockTags.has(tag) || tag === "li")) {
          targets.add(cur as HTMLElement);
          break;
        }
        cur = cur.parentElement;
      }
    }

    targets.forEach((el) => {
      el.style.marginBottom = `${px}px`;
    });

    spacingRangeRef.current = null;
    setSpacingOpen(false);
    emitHtml(container);
  };

  const openLinkModal = () => {
    const container = getActiveContainer();
    if (!container) return;
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) {
      container.focus();
    }

    const currentSel = window.getSelection();
    const range = currentSel && currentSel.rangeCount ? currentSel.getRangeAt(0) : null;
    const selectedText = range ? range.toString() : "";
    let existingAnchor: HTMLAnchorElement | null = null;

    const anchorNode = currentSel?.anchorNode;
    if (anchorNode) {
      existingAnchor =
        anchorNode.nodeType === Node.ELEMENT_NODE
          ? (anchorNode as HTMLElement).closest("a")
          : anchorNode.parentElement?.closest("a") || null;
    }

    activeLinkRef.current = existingAnchor;
    if (range) {
      try {
        savedRangeRef.current = range.cloneRange();
      } catch {
        savedRangeRef.current = null;
      }
    } else {
      savedRangeRef.current = null;
    }

    setLinkText(selectedText || existingAnchor?.textContent || "");
    if (existingAnchor) {
      setLinkUrl(existingAnchor.getAttribute("href") || existingAnchor.href || "");
      setLinkType(existingAnchor.rel?.includes("nofollow") ? "nofollow" : "dofollow");
    } else {
      setLinkUrl("");
      setLinkType("dofollow");
    }
    setLinkError(null);
    setLinkModalOpen(true);
  };

  const handleInsertLink = () => {
    if (!linkUrl.trim()) {
      setLinkModalOpen(false);
      return;
    }

    const safeUrl = sanitizeSafeUrl(linkUrl, { allowMailtoTel: true, allowHash: true });
    if (!safeUrl) {
      setLinkError("Invalid URL. Only http://, https://, /, #, mailto:, and tel: links are allowed.");
      return;
    }

    const container = getActiveContainer();
    if (!container) {
      setLinkModalOpen(false);
      return;
    }

    const relValue =
      linkType === "nofollow" ? "nofollow noopener noreferrer" : "noopener noreferrer";

    if (activeLinkRef.current) {
      const a = activeLinkRef.current;
      a.href = safeUrl;
      a.textContent = linkText.trim() || safeUrl;
      a.target = "_blank";
      a.rel = relValue;
      a.style.cursor = "pointer";
      a.style.textDecoration = "underline";
      activeLinkRef.current = null;
      emitHtml(container);
      setLinkModalOpen(false);
      setLinkUrl("");
      setLinkText("");
      setLinkType("dofollow");
      return;
    }

    container.focus();
    const sel = window.getSelection();
    let range: Range | null = null;
    if (savedRangeRef.current) {
      try {
        range = savedRangeRef.current.cloneRange();
      } catch {
        range = null;
      }
    }
    if (!range && sel && sel.rangeCount > 0) {
      range = sel.getRangeAt(0).cloneRange();
    }
    if (!range) {
      range = document.createRange();
      range.selectNodeContents(container);
      range.collapse(false);
    }

    const a = document.createElement("a");
    a.href = safeUrl;
    a.target = "_blank";
    a.rel = relValue;
    a.className = "editor-link";
    a.style.cursor = "pointer";
    a.style.textDecoration = "underline";

    try {
      if (range.collapsed) {
        a.textContent = linkText.trim() || safeUrl;
        range.insertNode(a);
      } else {
        const extracted = range.extractContents();
        if (!extracted || extracted.childNodes.length === 0) {
          a.textContent = linkText.trim() || safeUrl;
        } else {
          a.appendChild(extracted);
        }
        range.insertNode(a);
      }
      range.setStartAfter(a);
      range.collapse(true);
      sel?.removeAllRanges();
      sel?.addRange(range);
    } catch {
      execCommand("createLink", safeUrl);
    }

    savedRangeRef.current = null;
    setLinkModalOpen(false);
    setLinkUrl("");
    setLinkText("");
    setLinkType("dofollow");
    emitHtml(container);
  };

  const handleRemoveLink = () => {
    const container = getActiveContainer();
    if (!container) return;
    try {
      container.focus();
    } catch {
      // Ignore
    }

    const sel = window.getSelection();
    let targetAnchor: HTMLElement | null = null;

    if (sel && sel.rangeCount) {
      const node = sel.anchorNode;
      if (node) {
        targetAnchor =
          node.nodeType === Node.ELEMENT_NODE
            ? (node as HTMLElement).closest("a")
            : node.parentElement?.closest("a") || null;
      }
    }

    if (!targetAnchor && sel && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_ELEMENT, {
        acceptNode: (n) =>
          (n as HTMLElement).tagName?.toLowerCase() === "a"
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_SKIP,
      });
      while (walker.nextNode()) {
        const candidate = walker.currentNode as HTMLElement;
        try {
          if (range.intersectsNode(candidate)) {
            targetAnchor = candidate;
            break;
          }
        } catch {
          // Ignore
        }
      }
    }

    if (targetAnchor && targetAnchor.parentNode) {
      const parent = targetAnchor.parentNode;
      const frag = document.createDocumentFragment();
      while (targetAnchor.firstChild) {
        frag.appendChild(targetAnchor.firstChild);
      }
      parent.replaceChild(frag, targetAnchor);
      if (sel) {
        sel.removeAllRanges();
        const nextRange = document.createRange();
        nextRange.selectNodeContents(parent);
        nextRange.collapse(false);
        sel.addRange(nextRange);
      }
    } else {
      execCommand("unlink");
    }

    emitHtml(container);
  };

  const openImageModal = () => {
    const container = getActiveContainer();
    container?.focus();
    try {
      const sel = window.getSelection();
      savedRangeRef.current =
        sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    } catch {
      savedRangeRef.current = null;
    }
    setImageUrl("");
    setImageAlt("");
    setImageError(null);
    setImageModalOpen(true);
  };

  const insertImageByUrl = (rawUrl: string, altText: string) => {
    const safeSrc = sanitizeSafeUrl(rawUrl);
    if (!safeSrc) {
      setImageError("Invalid image URL. Use https://, http://, or a relative / path.");
      return false;
    }
    const container = getActiveContainer();
    if (!container) return false;
    container.focus();
    const sel = window.getSelection();
    let range: Range | null = null;
    if (savedRangeRef.current) {
      try {
        range = savedRangeRef.current.cloneRange();
      } catch {
        range = null;
      }
    }
    if (!range && sel && sel.rangeCount) {
      range = sel.getRangeAt(0).cloneRange();
    }
    if (!range) {
      range = document.createRange();
      range.selectNodeContents(container);
      range.collapse(false);
    }

    const img = document.createElement("img");
    img.src = safeSrc;
    img.alt = altText || "";
    img.style.maxWidth = "100%";
    img.style.height = "auto";
    img.style.borderRadius = "8px";
    img.style.margin = "10px 0";

    try {
      range.deleteContents();
      range.insertNode(img);
      range.setStartAfter(img);
      range.collapse(true);
      sel?.removeAllRanges();
      sel?.addRange(range);
    } catch {
      const p = document.createElement("p");
      p.appendChild(img);
      range.insertNode(p);
    }

    savedRangeRef.current = null;
    emitHtml(container);
    return true;
  };

  const handleInsertImage = () => {
    if (!imageUrl.trim()) {
      setImageModalOpen(false);
      return;
    }
    if (insertImageByUrl(imageUrl, imageAlt)) {
      setImageModalOpen(false);
      setImageUrl("");
      setImageAlt("");
      setImageError(null);
    }
  };

  const handleUploadInlineImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      setImageError(validationError);
      return;
    }
    setImageError(null);
    setImageUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        setImageError(
          data?.error ||
            (res.status === 413
              ? "Image exceeds server limit (max ~4MB on live)."
              : `Upload failed (${res.status}).`)
        );
        setImageUploading(false);
        return;
      }
      setImageUrl(data.url);
      if (!imageAlt.trim()) {
        setImageAlt(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " "));
      }
    } catch (err: unknown) {
      setImageError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setImageUploading(false);
    }
  };

  const openVideoModal = () => {
    const container = getActiveContainer();
    container?.focus();
    try {
      const sel = window.getSelection();
      savedRangeRef.current =
        sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    } catch {
      savedRangeRef.current = null;
    }
    setVideoTab("youtube");
    setYoutubeUrl("");
    setYoutubeTitle("");
    setVideoUrl("");
    setVideoAlt("");
    setVideoMime("");
    setVideoError(null);
    setVideoModalOpen(true);
  };

  const handleUploadInlineVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const validationError = validateVideoFile(file);
    if (validationError) {
      setVideoError(validationError);
      return;
    }
    setVideoError(null);
    setVideoUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        setVideoError(
          data?.error ||
            (res.status === 413
              ? "Video exceeds server limit (max 4MB)."
              : `Video upload failed (${res.status}).`)
        );
        setVideoUploading(false);
        return;
      }
      setVideoUrl(data.url);
      setVideoMime(file.type || inferVideoMimeType(data.url));
      if (!videoAlt.trim()) {
        setVideoAlt(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " "));
      }
    } catch (err: unknown) {
      setVideoError(err instanceof Error ? err.message : "Video upload failed.");
    } finally {
      setVideoUploading(false);
    }
  };

  const handleInsertVideo = () => {
    if (videoTab === "youtube") {
      const embedUrl = toYouTubeEmbedUrl(youtubeUrl);
      if (!embedUrl) {
        setVideoError("Enter a valid YouTube URL (youtube.com/watch?v=... or youtu.be/...).");
        return;
      }
      const safeTitle = (youtubeTitle.trim() || "YouTube Video")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;");
      const html = `<div style="margin: 16px 0;"><iframe src="${embedUrl}" title="${safeTitle}" style="width: 100%; aspect-ratio: 16/9; border-radius: 12px; border: 0;" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
      insertHtmlAtSelection(html, savedRangeRef.current);
      savedRangeRef.current = null;
      setVideoModalOpen(false);
      return;
    }

    const safeVideoSrc = sanitizeSafeUrl(videoUrl);
    if (!safeVideoSrc) {
      setVideoError("Upload a video or paste a valid https:// or /api/uploads/... video URL.");
      return;
    }
    if (!videoAlt.trim()) {
      setVideoError("Alternative text is required for uploaded videos.");
      return;
    }
    const mime = inferVideoMimeType(safeVideoSrc, videoMime);
    const safeAlt = videoAlt.trim().replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const html = `<figure style="margin: 16px 0;"><video controls preload="metadata" playsinline aria-label="${safeAlt}" style="width: 100%; max-width: 100%; border-radius: 12px;"><source src="${safeVideoSrc}" type="${mime}" /></video><figcaption style="font-size: 12px; color: #64748b; margin-top: 6px;">${safeAlt}</figcaption></figure>`;
    insertHtmlAtSelection(html, savedRangeRef.current);
    savedRangeRef.current = null;
    setVideoModalOpen(false);
  };

  const openTableModal = () => {
    try {
      const sel = window.getSelection();
      savedRangeRef.current =
        sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    } catch {
      savedRangeRef.current = null;
    }

    const container = getActiveContainer();
    let range: Range | null = null;
    if (savedRangeRef.current && container) {
      try {
        const start = savedRangeRef.current.startContainer;
        if (container === start || container.contains(start)) {
          range = savedRangeRef.current.cloneRange();
        }
      } catch {
        range = null;
      }
    }
    if (!range && container) {
      range = document.createRange();
      range.selectNodeContents(container);
      range.collapse(false);
      savedRangeRef.current = range.cloneRange();
    }
    if (range) {
      try {
        range.deleteContents();
        const ph = document.createElement("span");
        ph.setAttribute("data-table-placeholder", `tbl-ph-${Date.now()}`);
        ph.style.display = "inline-block";
        ph.style.minWidth = "1px";
        range.insertNode(ph);
        tablePlaceholderRef.current = ph;
      } catch {
        tablePlaceholderRef.current = null;
      }
    }

    setTableRows("3");
    setTableCols("3");
    setTableModalOpen(true);
  };

  const cancelTableModal = () => {
    if (tablePlaceholderRef.current) {
      try {
        tablePlaceholderRef.current.remove();
      } catch {
        // Ignore
      }
      tablePlaceholderRef.current = null;
    }
    setTableModalOpen(false);
    savedRangeRef.current = null;
  };

  const handleInsertTable = () => {
    const rows = parseInt(tableRows, 10);
    const cols = parseInt(tableCols, 10);
    if (isNaN(rows) || isNaN(cols) || rows < 1 || rows > 200 || cols < 1 || cols > 50) {
      return;
    }

    let html =
      '<table style="width: 100%; border-collapse: collapse; margin: 20px 0; border: 1px solid #e5e7eb;">';
    html += '<thead><tr style="background-color: #f3f4f6;">';
    for (let c = 0; c < cols; c++) {
      html += `<th style="border: 1px solid #e5e7eb; padding: 12px; text-align: left; font-weight: 600; color: #374151;">Header ${c + 1}</th>`;
    }
    html += "</tr></thead><tbody>";
    for (let r = 0; r < rows - 1; r++) {
      html += "<tr>";
      for (let c = 0; c < cols; c++) {
        html += `<td style="border: 1px solid #e5e7eb; padding: 12px; color: #6b7280;">Cell ${r + 1},${c + 1}</td>`;
      }
      html += "</tr>";
    }
    html += "</tbody></table>";

    if (tablePlaceholderRef.current && tablePlaceholderRef.current.parentNode) {
      const ph = tablePlaceholderRef.current;
      const parent = ph.parentNode;
      if (parent) {
        const temp = document.createElement("div");
        temp.innerHTML = html;
        const frag = document.createDocumentFragment();
        while (temp.firstChild) frag.appendChild(temp.firstChild);
        parent.insertBefore(frag, ph);
      }
      ph.remove();
      tablePlaceholderRef.current = null;
      emitHtml(getActiveContainer());
    } else {
      insertHtmlAtSelection(html, savedRangeRef.current);
    }

    setTableModalOpen(false);
    savedRangeRef.current = null;
  };

  const handleApplyColor = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (colorRangeRef.current) {
      try {
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(colorRangeRef.current);
        document.execCommand("foreColor", false, selectedColor);
        colorRangeRef.current = null;
        const container = getActiveContainer();
        if (container) emitHtml(container);
      } catch (err) {
        console.error("Error applying color:", err);
      }
    }
    setColorOpen(false);
  };

  const toolbarBtnClass = (active: boolean) =>
    `p-2 rounded transition-colors cursor-pointer ${active ? "bg-indigo-100 text-indigo-600" : "text-slate-700 hover:bg-slate-100"
    }`;

  const activeFormatLabels: string[] = [];
  if (activeFormats.block) {
    activeFormatLabels.push(
      activeFormats.block === "blockquote"
        ? "Quote"
        : activeFormats.block === "pre"
          ? "Code"
          : activeFormats.block.toUpperCase()
    );
  }
  if (activeFormats.list === "ul") activeFormatLabels.push("Bullet List");
  if (activeFormats.list === "ol") activeFormatLabels.push("Numbered List");
  if (activeFormats.bold) activeFormatLabels.push("Bold");
  if (activeFormats.italic) activeFormatLabels.push("Italic");
  if (activeFormats.underline) activeFormatLabels.push("Underline");
  if (activeFormats.link) activeFormatLabels.push("Link");
  if (activeFormats.align) activeFormatLabels.push(`Align ${activeFormats.align}`);

  return (
    <div className="border border-slate-200 rounded-xl bg-white">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 p-2 border-b border-slate-200 sticky top-16 bg-white z-10 rounded-t-xl">
        {/* Paragraph, Bold, Italic, Underline */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleParagraph}
            title="Paragraph"
            className={toolbarBtnClass(activeFormats.block === "p")}
          >
            <span className="font-semibold text-[15px] leading-none block">P</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleBold}
            title="Bold (Ctrl+B)"
            className={toolbarBtnClass(activeFormats.bold)}
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCommand("italic")}
            title="Italic (Ctrl+I)"
            className={toolbarBtnClass(activeFormats.italic)}
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCommand("underline")}
            title="Underline (Ctrl+U)"
            className={toolbarBtnClass(activeFormats.underline)}
          >
            <UnderlineIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Headings H1 - H6 */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 pr-2 mr-1">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyHeading(1)}
            title="Heading 1"
            className={toolbarBtnClass(activeFormats.block === "h1")}
          >
            <Heading1 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyHeading(2)}
            title="Heading 2"
            className={toolbarBtnClass(activeFormats.block === "h2")}
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyHeading(3)}
            title="Heading 3"
            className={toolbarBtnClass(activeFormats.block === "h3")}
          >
            <Heading3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyHeading(4)}
            title="Heading 4"
            className={toolbarBtnClass(activeFormats.block === "h4")}
          >
            <Heading4 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyHeading(5)}
            title="Heading 5"
            className={toolbarBtnClass(activeFormats.block === "h5")}
          >
            <Heading5 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyHeading(6)}
            title="Heading 6"
            className={toolbarBtnClass(activeFormats.block === "h6")}
          >
            <Heading6 className="w-4 h-4" />
          </button>
        </div>

        {/* Lists & Vertical Spacing */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 pr-2 mr-1 relative">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCommand("insertUnorderedList")}
            title="Bullet List"
            className={toolbarBtnClass(activeFormats.list === "ul")}
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCommand("insertOrderedList")}
            title="Numbered List"
            className={toolbarBtnClass(activeFormats.list === "ol")}
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={openSpacingPopover}
            title="Set Vertical Spacing"
            className={toolbarBtnClass(spacingOpen)}
          >
            <Split className="w-4 h-4" />
          </button>

          {spacingOpen && (
            <div
              onMouseDown={(e) => e.stopPropagation()}
              className="absolute top-full mt-2 left-0 bg-white rounded-lg shadow-lg p-3 z-50 border border-slate-200 w-52 space-y-2"
            >
              <label className="block text-xs font-semibold text-slate-700">
                Vertical Spacing (px)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={verticalSpacing}
                  onChange={(e) => setVerticalSpacing(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      applyVerticalSpacing();
                    }
                  }}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs text-slate-900 outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={applyVerticalSpacing}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Alignment */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 pr-2 mr-1">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCommand("justifyLeft")}
            title="Align Left"
            className={toolbarBtnClass(activeFormats.align === "left")}
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCommand("justifyCenter")}
            title="Align Center"
            className={toolbarBtnClass(activeFormats.align === "center")}
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCommand("justifyRight")}
            title="Align Right"
            className={toolbarBtnClass(activeFormats.align === "right")}
          >
            <AlignRight className="w-4 h-4" />
          </button>
        </div>

        {/* Quote & Code */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 pr-2 mr-1">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCommand("formatBlock", "blockquote")}
            title="Quote"
            className={toolbarBtnClass(activeFormats.block === "blockquote")}
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execCommand("formatBlock", "pre")}
            title="Code Block"
            className={toolbarBtnClass(activeFormats.block === "pre")}
          >
            <Code className="w-4 h-4" />
          </button>
        </div>

        {/* Link, Unlink, Image, Table, Text Color */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 pr-2 mr-1">
          <button
            type="button"
            onClick={openLinkModal}
            title="Insert Link"
            className={toolbarBtnClass(activeFormats.link)}
          >
            <LinkIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleRemoveLink}
            title="Remove Link"
            className={toolbarBtnClass(false)}
          >
            <Unlink className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={openImageModal}
            title="Insert Image"
            className="p-2 text-slate-700 hover:bg-slate-100 rounded transition-colors cursor-pointer"
          >
            <ImageIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={openVideoModal}
            title="Insert Video (YouTube or Upload)"
            className="p-2 text-slate-700 hover:bg-slate-100 rounded transition-colors cursor-pointer"
          >
            <VideoIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={openTableModal}
            title="Insert Table"
            className="p-2 text-slate-700 hover:bg-slate-100 rounded transition-colors cursor-pointer"
          >
            <TableIcon className="w-4 h-4" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                const sel = window.getSelection();
                if (sel && sel.rangeCount > 0) {
                  colorRangeRef.current = sel.getRangeAt(0).cloneRange();
                }
                setSpacingOpen(false);
                setColorOpen((prev) => !prev);
              }}
              title="Change Text Color"
              className={`p-2 rounded transition-colors cursor-pointer ${colorOpen ? "bg-indigo-100 text-indigo-600" : "text-slate-700 hover:bg-slate-100"
                }`}
            >
              <Palette className="w-4 h-4" />
            </button>

            {colorOpen && (
              <div
                onMouseDown={(e) => e.stopPropagation()}
                className="absolute top-full mt-2 left-0 bg-white rounded-lg shadow-lg p-3 z-50 border border-slate-300"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedColor}
                      onChange={(e) => setSelectedColor(e.target.value)}
                      className="w-12 h-10 cursor-pointer border border-slate-300 rounded"
                    />
                    <input
                      type="text"
                      value={selectedColor}
                      onChange={(e) => setSelectedColor(e.target.value)}
                      placeholder="#000000"
                      maxLength={7}
                      className="w-28 px-2 py-1 border border-slate-300 rounded text-slate-900 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onMouseDown={handleApplyColor}
                    className="w-full px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm font-medium cursor-pointer"
                  >
                    Apply Color
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Undo & Redo */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 pr-2 mr-1">
          <button
            type="button"
            onClick={() => execCommand("undo")}
            title="Undo (Ctrl+Z)"
            className="p-2 text-slate-700 hover:bg-slate-100 rounded transition-colors cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCommand("redo")}
            title="Redo (Ctrl+Y)"
            className="p-2 text-slate-700 hover:bg-slate-100 rounded transition-colors cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Editor / Preview / Split Mode Toggles */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewMode("editor")}
            title="Editor Mode"
            className={`p-2 rounded transition-colors cursor-pointer ${viewMode === "editor"
              ? "bg-indigo-100 text-indigo-600"
              : "text-slate-700 hover:bg-slate-100"
              }`}
          >
            <SquarePen className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("preview")}
            title="Preview Mode (Editable)"
            className={`p-2 rounded transition-colors cursor-pointer ${viewMode === "preview"
              ? "bg-indigo-100 text-indigo-600"
              : "text-slate-700 hover:bg-slate-100"
              }`}
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("split")}
            title="Split View"
            className={`p-2 rounded transition-colors cursor-pointer ${viewMode === "split"
              ? "bg-indigo-100 text-indigo-600"
              : "text-slate-700 hover:bg-slate-100"
              }`}
          >
            <Split className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Editor & Preview Surfaces */}
      <div className={viewMode === "split" ? "grid grid-cols-1 md:grid-cols-2" : ""}>
        {(viewMode === "editor" || viewMode === "split") && (
          <div className={viewMode === "split" ? "border-b md:border-b-0 md:border-r border-slate-200 min-w-0" : "min-w-0"}>
            <div className="p-2 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600 flex items-center justify-between gap-2">
              <span>Editor</span>
              {activeFormatLabels.length > 0 && (
                <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                  {activeFormatLabels.join(" · ")}
                </span>
              )}
            </div>
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={handleEditorInput}
              onMouseUp={detectActiveFormats}
              onKeyUp={detectActiveFormats}
              onFocus={detectActiveFormats}
              onClickCapture={handleClickCapture}
              onPaste={handlePaste}
              onBlur={handleEditorInput}
              style={{ lineHeight: "1.6", fontSize: "16px" }}
              data-placeholder={placeholder}
              className="p-4 min-h-[400px] focus:outline-none prose prose-slate max-w-none text-slate-900 prose-headings:text-slate-900 prose-headings:font-bold prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl prose-h4:text-lg prose-h5:text-base prose-h6:text-sm empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none [&_img]:rounded-lg [&_img]:max-w-full [&_img]:h-auto [&_img]:my-2 [&_video]:rounded-lg [&_video]:max-w-full [&_video]:my-2 [&_iframe]:w-full [&_iframe]:aspect-video [&_iframe]:rounded-lg [&_iframe]:my-2 [&_a]:text-[#009FE3] [&_a]:underline [&_pre]:bg-slate-100 [&_pre]:rounded-md [&_pre]:p-3 [&_pre]:my-2 [&_pre]:overflow-x-auto [&_code]:bg-slate-100 [&_code]:rounded [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono"
            />
          </div>
        )}

        {(viewMode === "preview" || viewMode === "split") && (
          <div>
            <div className="p-2 bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600 flex items-center justify-between gap-2">
              <span>Preview (Click to Edit)</span>
              {activeFormatLabels.length > 0 && (
                <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                  {activeFormatLabels.join(" · ")}
                </span>
              )}
            </div>
            <div
              ref={previewRef}
              contentEditable
              suppressContentEditableWarning
              onInput={handlePreviewInput}
              onMouseUp={detectActiveFormats}
              onKeyUp={detectActiveFormats}
              onFocus={detectActiveFormats}
              onClickCapture={handleClickCapture}
              onPaste={handlePaste}
              onBlur={handlePreviewInput}
              style={{ lineHeight: "1.6", fontSize: "16px" }}
              data-placeholder={placeholder}
              className="p-4 min-h-[400px] focus:outline-none prose prose-slate max-w-none text-slate-900 empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 empty:before:pointer-events-none prose-headings:text-slate-900 prose-headings:font-bold prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl prose-h4:text-lg prose-h5:text-base prose-h6:text-sm prose-p:text-slate-700 prose-a:text-[#009FE3] prose-a:underline [&_img]:rounded-lg [&_img]:max-w-full [&_img]:h-auto [&_img]:my-2 [&_video]:rounded-lg [&_video]:max-w-full [&_video]:my-2 [&_iframe]:w-full [&_iframe]:aspect-video [&_iframe]:rounded-lg [&_iframe]:my-2 [&_pre]:bg-slate-100 [&_pre]:rounded-md [&_pre]:p-3 [&_pre]:my-2 [&_pre]:overflow-x-auto [&_code]:bg-slate-100 [&_code]:rounded [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono"
            />
          </div>
        )}
      </div>

      {/* Insert Link Modal */}
      {linkModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-xl p-5 sm:p-6 w-96 max-w-full max-h-[90dvh] overflow-y-auto shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Insert Link</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">URL</label>
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => {
                    setLinkUrl(e.target.value);
                    setLinkError(null);
                  }}
                  placeholder="https://example.com"
                  autoFocus
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Link Text (optional)
                </label>
                <input
                  type="text"
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  placeholder="Link text"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Link Type</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="linkType"
                      value="dofollow"
                      checked={linkType === "dofollow"}
                      onChange={() => setLinkType("dofollow")}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm text-slate-700">Do Follow</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="linkType"
                      value="nofollow"
                      checked={linkType === "nofollow"}
                      onChange={() => setLinkType("nofollow")}
                      className="text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm text-slate-700">No Follow</span>
                  </label>
                </div>
              </div>
              {linkError && <p className="text-xs text-rose-600 font-medium">{linkError}</p>}
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setLinkModalOpen(false);
                    setLinkUrl("");
                    setLinkText("");
                    setLinkType("dofollow");
                    setLinkError(null);
                  }}
                  className="px-4 py-2 border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleInsertLink}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 cursor-pointer"
                >
                  Insert
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Insert Image Modal */}
      {imageModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-xl p-5 sm:p-6 w-96 max-w-full max-h-[90dvh] overflow-y-auto shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Insert Image</h3>
            <div className="space-y-4">
              <div>
                <div className="flex flex-wrap items-center justify-between mb-1 gap-2">
                  <label className="block text-sm font-medium text-slate-700">Image URL</label>
                  <div className="flex items-center gap-2.5">
                    <label className="text-xs font-semibold text-[#009FE3] hover:underline cursor-pointer inline-flex items-center gap-1">
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>{imageUploading ? "Uploading..." : "Upload File"}</span>
                      <input
                        type="file"
                        accept={ALLOWED_IMAGE_ACCEPT}
                        disabled={imageUploading}
                        onChange={handleUploadInlineImage}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setImageModalOpen(false);
                        setMediaOpen(true);
                      }}
                      className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Media Library
                    </button>
                  </div>
                </div>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setImageError(null);
                  }}
                  placeholder="https://example.com/image.jpg or /api/uploads/..."
                  autoFocus
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Alt Text (optional)
                </label>
                <input
                  type="text"
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  placeholder="Image description"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                />
              </div>
              {imageError && <p className="text-xs text-rose-600 font-medium">{imageError}</p>}
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setImageModalOpen(false);
                    setImageUrl("");
                    setImageAlt("");
                    setImageError(null);
                  }}
                  className="px-4 py-2 border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={imageUploading}
                  onClick={handleInsertImage}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
                >
                  Insert
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Insert Video Modal */}
      {videoModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-xl p-5 sm:p-6 w-[28rem] max-w-full max-h-[90dvh] overflow-y-auto shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900 mb-3">Insert Video</h3>
            <div className="flex gap-2 mb-4 border-b border-slate-200 pb-2">
              <button
                type="button"
                onClick={() => {
                  setVideoTab("youtube");
                  setVideoError(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                  videoTab === "youtube"
                    ? "bg-[#009FE3] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                YouTube Embed
              </button>
              <button
                type="button"
                onClick={() => {
                  setVideoTab("upload");
                  setVideoError(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
                  videoTab === "upload"
                    ? "bg-[#009FE3] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                Upload / Video URL
              </button>
            </div>

            {videoTab === "youtube" ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    YouTube URL
                  </label>
                  <input
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => {
                      setYoutubeUrl(e.target.value);
                      setVideoError(null);
                    }}
                    placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                    autoFocus
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Video Title (optional)
                  </label>
                  <input
                    type="text"
                    value={youtubeTitle}
                    onChange={(e) => setYoutubeTitle(e.target.value)}
                    placeholder="e.g. IGNOU Admission Guide Walkthrough"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-slate-700">
                      Video File or URL
                    </label>
                    <label className="text-xs font-semibold text-[#009FE3] hover:underline cursor-pointer inline-flex items-center gap-1">
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>{videoUploading ? "Uploading..." : "Upload Video (Max 4MB)"}</span>
                      <input
                        type="file"
                        accept={ALLOWED_VIDEO_ACCEPT}
                        disabled={videoUploading}
                        onChange={handleUploadInlineVideo}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => {
                      setVideoUrl(e.target.value);
                      setVideoError(null);
                    }}
                    placeholder="https://example.com/video.mp4 or /api/uploads/..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Alternative Text (Required)
                  </label>
                  <input
                    type="text"
                    value={videoAlt}
                    onChange={(e) => {
                      setVideoAlt(e.target.value);
                      setVideoError(null);
                    }}
                    placeholder="Describe the video content"
                    className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                  />
                </div>
              </div>
            )}

            {videoError && <p className="text-xs text-rose-600 font-medium mt-3">{videoError}</p>}

            <div className="flex gap-2 justify-end pt-4">
              <button
                type="button"
                onClick={() => {
                  setVideoModalOpen(false);
                  setVideoError(null);
                }}
                className="px-4 py-2 border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50 cursor-pointer text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={videoUploading}
                onClick={handleInsertVideo}
                className="px-4 py-2 bg-[#009FE3] text-white rounded-md hover:bg-[#0086bf] cursor-pointer text-sm font-semibold disabled:opacity-50"
              >
                Insert Video
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Insert Table Modal */}
      {tableModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-xl shadow-xl p-5 sm:p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Insert Table</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Number of Rows (including header)
                </label>
                <input
                  type="number"
                  min={2}
                  max={200}
                  value={tableRows}
                  onChange={(e) => setTableRows(e.target.value)}
                  placeholder="3"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Number of Columns
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={tableCols}
                  onChange={(e) => setTableCols(e.target.value)}
                  placeholder="3"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="text-xs text-slate-500">
                Preview: {tableRows || 0} rows × {tableCols || 0} columns
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={cancelTableModal}
                className="flex-1 px-4 py-2 border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInsertTable}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 cursor-pointer"
              >
                Insert Table
              </button>
            </div>
          </div>
        </div>
      )}

      <MediaLibraryModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(url) => {
          insertImageByUrl(url, "Article illustration");
        }}
        title="Insert Image into Article"
      />
    </div>
  );
}
