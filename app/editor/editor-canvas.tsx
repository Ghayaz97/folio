"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  classifyImageElement,
  cleanEditorArtifacts,
  describeElement,
  findEditableTarget,
  getAlignFromClassList,
  getElementPath,
  isBoldClassList,
  isItalicClassList,
  resolveElementPath,
  supportsTextAlign,
  type TextAlign,
} from "@/lib/editor/dom-ops";
import type { ImageUploadKind } from "@/lib/uploads/image-client";
import { BODY_CLASS, bodyMarkup } from "@/lib/site/markup";
import {
  buildThemeVariablesCss,
  createSiteCssCompiler,
  type SiteCssCompiler,
} from "@/lib/site/tailwind-core";
import {
  getFontStylesheetUrl,
  type SiteDocument,
  type SiteFontName,
} from "@/lib/site/types";
import {
  FloatingToolbar,
  type ToolbarPosition,
  type ToolbarTarget,
} from "./floating-toolbar";
import styles from "./editor.module.css";

export type EditorSelection =
  | { kind: "section"; sectionId: string }
  | { kind: "element"; sectionId: string; path: string };

export type EditorCanvasHandle = {
  /**
   * If the user is currently typing in a contentEditable element and has
   * unsaved text changes, returns `{ sectionId, path, innerHtml }` and ends
   * editing without triggering a duplicate blur commit.
   */
  consumePendingTextEdit: () => {
    sectionId: string;
    path: string;
    innerHtml: string;
  } | null;
  scrollToSection: (sectionId: string) => void;
};

type EditorCanvasProps = {
  site: SiteDocument;
  initialCss: string;
  tailwindBaseCss: string;
  viewport: "desktop" | "mobile";
  previewMode: boolean;
  previewAccent: string | null;
  selection: EditorSelection | null;
  isUploadingImage: boolean;
  onSelect: (selection: EditorSelection | null) => void;
  onCommitText: (sectionId: string, path: string, innerHtml: string) => void;
  onToggleBold: () => void;
  onToggleItalic: () => void;
  onSetAlign: (align: TextAlign) => void;
  onSaveLink: (href: string) => void;
  onUploadImageFile: (file: File) => void;
  onImportImageUrl: (url: string) => Promise<boolean>;
  onDropImageOnElement: (
    sectionId: string,
    path: string,
    file: File,
    kind: ImageUploadKind,
  ) => void;
  onHideElement: () => void;
  onSelectParentSection: () => void;
  onMoveSection: (direction: -1 | 1) => void;
  onDuplicateSection: () => void;
  onDeleteSection: () => void;
  onHideSection: () => void;
  onUndo: () => void;
};

const IFRAME_SHELL_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com https://api.fontshare.com; font-src https://fonts.gstatic.com https://cdn.fontshare.com; img-src 'self' https://*.public.blob.vercel-storage.com;">
    <style id="folio-site-css"></style>
    <style id="folio-theme-override"></style>
    <style id="folio-editor-chrome">
      html, body { margin: 0; min-height: 100%; }
      body[data-folio-mode="edit"] [data-section-id] { cursor: pointer; }
      body[data-folio-mode="edit"] .folio-ed-hov:not(.folio-ed-sel) {
        outline: calc(1.5px / var(--folio-z, 1)) solid rgba(71, 224, 123, 0.72);
        outline-offset: calc(-1px / var(--folio-z, 1));
      }
      body[data-folio-mode="edit"] .folio-ed-sel {
        outline: calc(2px / var(--folio-z, 1)) solid #47e07b;
        outline-offset: calc(2px / var(--folio-z, 1));
      }
      body[data-folio-mode="edit"] .folio-ed-editing {
        outline-style: dashed !important;
        cursor: text !important;
      }
    </style>
  </head>
  <body></body>
</html>`;

type ActiveTextEdit = {
  el: HTMLElement;
  sectionId: string;
  path: string;
  originalHtml: string;
};

function isDomElement(value: unknown): value is Element {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { nodeType?: unknown }).nodeType === 1
  );
}

function isDomHtmlElement(value: unknown): value is HTMLElement {
  return (
    isDomElement(value) &&
    typeof (value as { focus?: unknown }).focus === "function" &&
    typeof (value as { style?: unknown }).style === "object"
  );
}

function toDomElement(value: unknown): Element | null {
  if (typeof value !== "object" || value === null) return null;
  const node = value as { nodeType?: unknown; parentElement?: unknown };
  if (node.nodeType === 1) return value as Element;
  if (node.nodeType === 3 && isDomElement(node.parentElement)) {
    return node.parentElement;
  }
  return null;
}

function syncIframeFonts(doc: Document, fonts: readonly SiteFontName[]): void {
  const wanted = new Set(fonts);
  const existing = doc.querySelectorAll<HTMLLinkElement>("link[data-folio-font]");
  const present = new Set<string>();

  existing.forEach((link) => {
    const name = link.dataset.folioFont ?? "";
    if (!wanted.has(name as SiteFontName)) {
      link.remove();
    } else {
      present.add(name);
    }
  });

  for (const font of wanted) {
    if (present.has(font)) continue;
    const link = doc.createElement("link");
    link.rel = "stylesheet";
    link.href = getFontStylesheetUrl(font);
    link.dataset.folioFont = font;
    doc.head.appendChild(link);
  }
}

export const EditorCanvas = forwardRef<EditorCanvasHandle, EditorCanvasProps>(
  function EditorCanvas(
    {
      site,
      initialCss,
      tailwindBaseCss,
      viewport,
      previewMode,
      previewAccent,
      selection,
      isUploadingImage,
      onSelect,
      onCommitText,
      onToggleBold,
      onToggleItalic,
      onSetAlign,
      onSaveLink,
      onUploadImageFile,
      onImportImageUrl,
      onDropImageOnElement,
      onHideElement,
      onSelectParentSection,
      onMoveSection,
      onDuplicateSection,
      onDeleteSection,
      onHideSection,
      onUndo,
    },
    ref,
  ) {
    const canvasRef = useRef<HTMLElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const compilerRef = useRef<SiteCssCompiler | null>(null);
    const activeEditRef = useRef<ActiveTextEdit | null>(null);
    const hoveredElRef = useRef<Element | null>(null);

    const [iframeReady, setIframeReady] = useState(false);
    const [compilerReady, setCompilerReady] = useState(false);
    const [canvasWidth, setCanvasWidth] = useState(960);
    const [contentHeight, setContentHeight] = useState(900);
    const [toolbarState, setToolbarState] = useState<{
      target: ToolbarTarget;
      position: ToolbarPosition;
    } | null>(null);

    const frameWidth = viewport === "mobile" ? 390 : 1200;
    const scale = Math.max(0.3, Math.min(1, (canvasWidth - 64) / frameWidth));

    // Keep latest callbacks in refs for imperative iframe DOM listeners.
    const callbacksRef = useRef({
      onSelect,
      onCommitText,
      onDropImageOnElement,
      onUndo,
      previewMode,
      site,
    });
    useLayoutEffect(() => {
      callbacksRef.current = {
        onSelect,
        onCommitText,
        onDropImageOnElement,
        onUndo,
        previewMode,
        site,
      };
    });

    // Fallback in case the srcDoc iframe finished loading before React
    // attached the onLoad handler.
    useEffect(() => {
      if (iframeReady) return;
      const doc = iframeRef.current?.contentDocument;
      if (doc?.readyState === "complete" && doc.getElementById("folio-site-css")) {
        setIframeReady(true);
      }
    }, [iframeReady]);

    // Initialize the Tailwind v4 browser compiler once.
    useEffect(() => {
      let cancelled = false;
      createSiteCssCompiler(tailwindBaseCss)
        .then((compiler) => {
          if (cancelled) return;
          compilerRef.current = compiler;
          setCompilerReady(true);
        })
        .catch(() => {
          // Keep using server-rendered initial CSS if compiler fails.
        });
      return () => {
        cancelled = true;
      };
    }, [tailwindBaseCss]);

    // Measure canvas container width so the frame scales smoothly.
    useEffect(() => {
      const el = canvasRef.current;
      if (!el) return;
      const update = () => setCanvasWidth(el.clientWidth);
      update();
      const observer = new ResizeObserver(update);
      observer.observe(el);
      return () => observer.disconnect();
    }, []);

    const measureHeight = useCallback(() => {
      const doc = iframeRef.current?.contentDocument;
      if (!doc?.body) return;
      const next = Math.max(640, doc.body.scrollHeight);
      setContentHeight(next);
    }, []);

    const resolveSelectedDomElement = useCallback(
      (sel: EditorSelection | null): HTMLElement | null => {
        const doc = iframeRef.current?.contentDocument;
        if (!doc || !sel) return null;
        const sectionEl = doc.querySelector<HTMLElement>(
          `section[data-section-id="${CSS.escape(sel.sectionId)}"]`,
        );
        if (!sectionEl) return null;
        if (sel.kind === "section") return sectionEl;
        const target = resolveElementPath(sectionEl, sel.path);
        return isDomHtmlElement(target) ? target : null;
      },
      [],
    );

    const recomputeToolbar = useCallback(() => {
      if (previewMode || !selection) {
        setToolbarState(null);
        return;
      }

      const canvas = canvasRef.current;
      const frame = frameRef.current;
      const el = resolveSelectedDomElement(selection);
      if (!canvas || !frame || !el) {
        setToolbarState(null);
        return;
      }

      const section = site.sections.find((s) => s.id === selection.sectionId);
      if (!section) {
        setToolbarState(null);
        return;
      }

      const canvasRect = canvas.getBoundingClientRect();
      const frameRect = frame.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();

      const elTopInCanvas =
        frameRect.top - canvasRect.top + canvas.scrollTop + elRect.top * scale;
      const elBottomInCanvas =
        frameRect.top -
        canvasRect.top +
        canvas.scrollTop +
        elRect.bottom * scale;
      const elLeftInCanvas =
        frameRect.left -
        canvasRect.left +
        canvas.scrollLeft +
        elRect.left * scale;

      const toolbarHeight = 38;
      const estimatedWidth = selection.kind === "element" ? 360 : 340;

      const visibleTop = canvas.scrollTop + 12;
      let top = elTopInCanvas - toolbarHeight - 10;
      if (top < visibleTop) {
        top = elBottomInCanvas + 10;
      }

      const maxLeft = Math.max(
        8,
        canvas.clientWidth + canvas.scrollLeft - estimatedWidth - 8,
      );
      const left = Math.max(8, Math.min(elLeftInCanvas, maxLeft));

      let target: ToolbarTarget;
      if (selection.kind === "section") {
        const index = site.sections.findIndex((s) => s.id === section.id);
        target = {
          kind: "section",
          sectionId: section.id,
          sectionName: section.name,
          index,
          total: site.sections.length,
        };
      } else {
        const cls = el.getAttribute("class") ?? "";
        const tag = el.tagName.toUpperCase();
        const isImage = tag === "IMG";
        target = {
          kind: "element",
          sectionId: section.id,
          sectionName: section.name,
          path: selection.path,
          label: describeElement(el),
          isBold: isBoldClassList(cls),
          isItalic: isItalicClassList(cls),
          align: getAlignFromClassList(cls),
          canAlign: supportsTextAlign(tag),
          isLink: tag === "A",
          href: tag === "A" ? (el.getAttribute("href") ?? "") : "",
          isImage,
          imageKind: isImage ? classifyImageElement(el, section.id) : "project",
          imageSrc: isImage ? (el.getAttribute("src") ?? "") : "",
        };
      }

      setToolbarState({ target, position: { top, left } });
    }, [previewMode, resolveSelectedDomElement, scale, selection, site]);

    const finishActiveEdit = useCallback(
      (commit: boolean): { sectionId: string; path: string; innerHtml: string } | null => {
        const active = activeEditRef.current;
        if (!active) return null;
        activeEditRef.current = null;

        const { el, sectionId, path, originalHtml } = active;
        el.removeAttribute("contenteditable");
        el.classList.remove("folio-ed-editing");

        if (!commit) {
          el.innerHTML = originalHtml;
          measureHeight();
          return null;
        }

        const clone = el.cloneNode(true) as HTMLElement;
        cleanEditorArtifacts(clone);
        const nextHtml = clone.innerHTML;
        if (nextHtml === originalHtml) {
          return null;
        }
        return { sectionId, path, innerHtml: nextHtml };
      },
      [measureHeight],
    );

    const startInlineEdit = useCallback(
      (el: HTMLElement, sectionId: string, path: string) => {
        if (activeEditRef.current?.el === el) return;

        // Commit any previous active text edit before starting a new one.
        const prev = finishActiveEdit(true);
        if (prev) {
          callbacksRef.current.onCommitText(
            prev.sectionId,
            prev.path,
            prev.innerHtml,
          );
        }

        const clone = el.cloneNode(true) as HTMLElement;
        cleanEditorArtifacts(clone);
        const originalHtml = clone.innerHTML;

        el.setAttribute("contenteditable", "true");
        el.setAttribute("spellcheck", "true");
        el.classList.add("folio-ed-editing");
        el.focus();

        activeEditRef.current = { el, sectionId, path, originalHtml };

        const handleInput = () => {
          measureHeight();
          recomputeToolbar();
        };

        const handleKeyDown = (ev: KeyboardEvent) => {
          if (ev.key === "Enter" && !ev.shiftKey) {
            ev.preventDefault();
            el.blur();
          } else if (ev.key === "Escape") {
            ev.preventDefault();
            ev.stopPropagation();
            el.removeEventListener("blur", handleBlur);
            el.removeEventListener("keydown", handleKeyDown);
            el.removeEventListener("input", handleInput);
            finishActiveEdit(false);
            el.blur();
          }
        };

        const handleBlur = () => {
          el.removeEventListener("blur", handleBlur);
          el.removeEventListener("keydown", handleKeyDown);
          el.removeEventListener("input", handleInput);
          const changed = finishActiveEdit(true);
          if (changed) {
            callbacksRef.current.onCommitText(
              changed.sectionId,
              changed.path,
              changed.innerHtml,
            );
          }
        };

        el.addEventListener("input", handleInput);
        el.addEventListener("keydown", handleKeyDown);
        el.addEventListener("blur", handleBlur);
      },
      [finishActiveEdit, measureHeight, recomputeToolbar],
    );

    useImperativeHandle(
      ref,
      () => ({
        consumePendingTextEdit() {
          return finishActiveEdit(true);
        },
        scrollToSection(sectionId: string) {
          const doc = iframeRef.current?.contentDocument;
          const canvas = canvasRef.current;
          const frame = frameRef.current;
          if (!doc || !canvas || !frame) return;
          const sec = doc.querySelector<HTMLElement>(
            `section[data-section-id="${CSS.escape(sectionId)}"]`,
          );
          if (!sec) return;
          const top =
            frame.offsetTop + sec.getBoundingClientRect().top * scale - 24;
          canvas.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        },
      }),
      [finishActiveEdit, scale],
    );

    const recomputeToolbarRef = useRef(recomputeToolbar);
    useLayoutEffect(() => {
      recomputeToolbarRef.current = recomputeToolbar;
    }, [recomputeToolbar]);

    // Sync edit vs. preview mode attribute without rebuilding the iframe DOM.
    useEffect(() => {
      if (!iframeReady) return;
      const doc = iframeRef.current?.contentDocument;
      if (!doc?.body) return;
      doc.body.dataset.folioMode = previewMode ? "preview" : "edit";
    }, [iframeReady, previewMode]);

    // Sync rendered site HTML, compiled CSS, and fonts into the iframe.
    useEffect(() => {
      if (!iframeReady) return;
      const doc = iframeRef.current?.contentDocument;
      if (!doc?.body) return;

      let cancelled = false;

      // Clear any stale active edit reference before replacing DOM.
      activeEditRef.current = null;
      hoveredElRef.current = null;

      const bodyHtml = bodyMarkup(site);
      doc.documentElement.lang = site.page.lang;
      doc.body.className = BODY_CLASS;
      doc.body.innerHTML = bodyHtml;

      const styleEl = doc.getElementById("folio-site-css");
      if (styleEl) {
        if (compilerRef.current) {
          styleEl.textContent = compilerRef.current.build(
            site.theme,
            `<body class="${BODY_CLASS}">${bodyHtml}</body>`,
          );
        } else {
          styleEl.textContent = `${initialCss}\n${buildThemeVariablesCss(site.theme)}`;
        }
      }

      syncIframeFonts(doc, [site.theme.displayFont, site.theme.bodyFont]);

      const raf = requestAnimationFrame(() => {
        if (cancelled) return;
        measureHeight();
        recomputeToolbarRef.current();
      });

      const onFontsReady = () => {
        if (cancelled) return;
        measureHeight();
        recomputeToolbarRef.current();
      };
      doc.fonts?.ready.then(onFontsReady);

      return () => {
        cancelled = true;
        cancelAnimationFrame(raf);
      };
    }, [compilerReady, iframeReady, initialCss, measureHeight, site]);

    // Live accent color preview override (while dragging color picker).
    useEffect(() => {
      if (!iframeReady) return;
      const doc = iframeRef.current?.contentDocument;
      const overrideEl = doc?.getElementById("folio-theme-override");
      if (!overrideEl) return;
      overrideEl.textContent = previewAccent
        ? buildThemeVariablesCss({ ...site.theme, accent: previewAccent })
        : "";
    }, [iframeReady, previewAccent, site.theme]);

    // Sync scale CSS variable & re-measure height when viewport changes.
    useLayoutEffect(() => {
      if (!iframeReady) return;
      const doc = iframeRef.current?.contentDocument;
      if (doc?.documentElement) {
        doc.documentElement.style.setProperty("--folio-z", String(scale));
      }
      const raf = requestAnimationFrame(() => {
        measureHeight();
        recomputeToolbar();
      });
      return () => cancelAnimationFrame(raf);
    }, [iframeReady, measureHeight, recomputeToolbar, scale, viewport]);

    // Sync selection outline class inside the iframe.
    useEffect(() => {
      if (!iframeReady) return;
      const doc = iframeRef.current?.contentDocument;
      if (!doc) return;

      doc
        .querySelectorAll(".folio-ed-sel")
        .forEach((el) => el.classList.remove("folio-ed-sel"));

      if (!previewMode && selection) {
        const el = resolveSelectedDomElement(selection);
        if (el) {
          el.classList.add("folio-ed-sel");
        }
      }

      recomputeToolbar();
    }, [
      iframeReady,
      previewMode,
      recomputeToolbar,
      resolveSelectedDomElement,
      selection,
      site,
    ]);

    // Attach iframe DOM interaction listeners once when iframe is ready.
    useEffect(() => {
      if (!iframeReady) return;
      const doc = iframeRef.current?.contentDocument;
      if (!doc) return;

      const clearHover = () => {
        if (hoveredElRef.current) {
          hoveredElRef.current.classList.remove("folio-ed-hov");
          hoveredElRef.current = null;
        }
      };

      const handleMouseMove = (event: MouseEvent) => {
        if (callbacksRef.current.previewMode) {
          clearHover();
          return;
        }
        const rawTarget = toDomElement(event.target);
        if (!rawTarget) {
          clearHover();
          return;
        }
        const sectionEl = rawTarget.closest("section[data-section-id]");
        if (!sectionEl) {
          clearHover();
          return;
        }
        const editable = findEditableTarget(sectionEl, rawTarget);
        const nextHover = editable ?? sectionEl;
        if (nextHover !== hoveredElRef.current) {
          clearHover();
          nextHover.classList.add("folio-ed-hov");
          hoveredElRef.current = nextHover;
        }
      };

      const handleClick = (event: MouseEvent) => {
        const rawTarget = toDomElement(event.target);
        if (!rawTarget) return;

        const anchor = rawTarget.closest("a");
        if (callbacksRef.current.previewMode) {
          if (anchor) {
            const href = anchor.getAttribute("href") ?? "";
            if (href.startsWith("http://") || href.startsWith("https://")) {
              event.preventDefault();
              window.open(href, "_blank", "noopener,noreferrer");
            }
          }
          return;
        }

        if (anchor) {
          event.preventDefault();
        }

        // If already editing inside this element, let normal caret placement happen.
        if (
          activeEditRef.current &&
          activeEditRef.current.el.contains(rawTarget)
        ) {
          return;
        }

        const sectionEl = rawTarget.closest("section[data-section-id]");
        if (!sectionEl) {
          callbacksRef.current.onSelect(null);
          return;
        }

        const sectionId = sectionEl.getAttribute("data-section-id");
        if (!sectionId) return;

        const editable = findEditableTarget(sectionEl, rawTarget);
        if (editable && isDomHtmlElement(editable)) {
          const path = getElementPath(sectionEl, editable);
          if (path) {
            if (editable.tagName.toUpperCase() === "IMG") {
              if (activeEditRef.current) {
                activeEditRef.current.el.blur();
              }
              callbacksRef.current.onSelect({
                kind: "element",
                sectionId,
                path,
              });
              return;
            }
            callbacksRef.current.onSelect({
              kind: "element",
              sectionId,
              path,
            });
            startInlineEdit(editable, sectionId, path);
            return;
          }
        }

        // Clicking a non-text area selects the whole section.
        if (activeEditRef.current) {
          activeEditRef.current.el.blur();
        }
        callbacksRef.current.onSelect({ kind: "section", sectionId });
      };

      const handleKeyDown = (event: KeyboardEvent) => {
        if (activeEditRef.current) return;
        if (
          (event.metaKey || event.ctrlKey) &&
          event.key.toLowerCase() === "z" &&
          !event.shiftKey
        ) {
          event.preventDefault();
          callbacksRef.current.onUndo();
        } else if (event.key === "Escape") {
          callbacksRef.current.onSelect(null);
        }
      };

      const handleDragOver = (event: DragEvent) => {
        if (callbacksRef.current.previewMode) return;
        if (
          event.dataTransfer &&
          Array.from(event.dataTransfer.types).includes("Files")
        ) {
          event.preventDefault();
        }
      };

      const handleDrop = (event: DragEvent) => {
        if (callbacksRef.current.previewMode) return;
        const file = event.dataTransfer?.files?.[0];
        if (!file) return;
        event.preventDefault();

        const rawTarget = toDomElement(event.target);
        if (!rawTarget) return;
        const sectionEl = rawTarget.closest("section[data-section-id]");
        if (!sectionEl) return;
        const sectionId = sectionEl.getAttribute("data-section-id");
        if (!sectionId) return;

        const imgEl =
          rawTarget.tagName.toUpperCase() === "IMG"
            ? rawTarget
            : rawTarget.closest("img");
        if (!imgEl) return;

        const path = getElementPath(sectionEl, imgEl);
        if (!path) return;
        callbacksRef.current.onSelect({ kind: "element", sectionId, path });
        callbacksRef.current.onDropImageOnElement(
          sectionId,
          path,
          file,
          classifyImageElement(imgEl, sectionId),
        );
      };

      doc.addEventListener("mousemove", handleMouseMove);
      doc.addEventListener("mouseleave", clearHover);
      doc.addEventListener("click", handleClick);
      doc.addEventListener("keydown", handleKeyDown);
      doc.addEventListener("dragover", handleDragOver);
      doc.addEventListener("drop", handleDrop);

      return () => {
        doc.removeEventListener("mousemove", handleMouseMove);
        doc.removeEventListener("mouseleave", clearHover);
        doc.removeEventListener("click", handleClick);
        doc.removeEventListener("keydown", handleKeyDown);
        doc.removeEventListener("dragover", handleDragOver);
        doc.removeEventListener("drop", handleDrop);
      };
    }, [iframeReady, startInlineEdit]);

    return (
      <main
        ref={canvasRef}
        className={styles.canvas}
        onClick={(e) => {
          if (e.target === canvasRef.current) {
            onSelect(null);
          }
        }}
        onScroll={() => {
          if (toolbarState) recomputeToolbar();
        }}
      >
        <div
          ref={frameRef}
          className={styles.frScale}
          style={{
            width: Math.round(frameWidth * scale),
            height: Math.round(contentHeight * scale),
          }}
        >
          <iframe
            ref={iframeRef}
            title={`${site.page.title} canvas`}
            srcDoc={IFRAME_SHELL_HTML}
            sandbox="allow-same-origin"
            onLoad={() => setIframeReady(true)}
            className={styles.iframe}
            style={{
              width: frameWidth,
              height: contentHeight,
              transform: `scale(${scale})`,
            }}
          />
        </div>

        {toolbarState && !previewMode ? (
          <FloatingToolbar
            target={toolbarState.target}
            position={toolbarState.position}
            isUploadingImage={isUploadingImage}
            onToggleBold={onToggleBold}
            onToggleItalic={onToggleItalic}
            onSetAlign={onSetAlign}
            onSaveLink={onSaveLink}
            onUploadImageFile={onUploadImageFile}
            onImportImageUrl={onImportImageUrl}
            onHideElement={onHideElement}
            onSelectParentSection={onSelectParentSection}
            onMoveSection={onMoveSection}
            onDuplicateSection={onDuplicateSection}
            onDeleteSection={onDeleteSection}
            onHideSection={onHideSection}
          />
        ) : null}
      </main>
    );
  },
);
