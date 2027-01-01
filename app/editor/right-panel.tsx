"use client";

import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import {
  ACCENT_SWATCHES,
  FONT_PAIRINGS,
  getThemeMode,
  type HiddenElementInfo,
  type SiteImageInfo,
} from "@/lib/editor/dom-ops";
import {
  getFontStack,
  getFontStylesheetUrl,
  type CornerStyle,
  type SiteDocument,
  type SiteFontName,
} from "@/lib/site/types";
import {
  IMAGE_FILE_ACCEPT,
  type ImageUploadKind,
} from "@/lib/uploads/image-client";
import { ImageIcon, LinkIcon } from "./editor-icons";
import styles from "./editor.module.css";

export type RightPanelTab = "look" | "images" | "sections";

type RightPanelProps = {
  site: SiteDocument;
  activeTab: RightPanelTab;
  hiddenElements: readonly HiddenElementInfo[];
  siteImages: readonly SiteImageInfo[];
  isUploadingImage: boolean;
  onTabChange: (tab: RightPanelTab) => void;
  onPreviewAccent: (hex: string | null) => void;
  onCommitAccent: (hex: string) => void;
  onSelectFonts: (displayFont: SiteFontName, bodyFont: SiteFontName) => void;
  onSelectCorners: (corners: CornerStyle) => void;
  onSelectMode: (mode: "light" | "dark") => void;
  onSelectSection: (sectionId: string) => void;
  onToggleSectionVisible: (sectionId: string) => void;
  onMoveSection: (sectionId: string, direction: -1 | 1) => void;
  onDuplicateSection: (sectionId: string) => void;
  onDeleteSection: (sectionId: string) => void;
  onShowHiddenElement: (sectionId: string, path: string) => void;
  onUploadProfilePhoto: (file: File) => void;
  onImportProfilePhotoUrl: (url: string) => Promise<boolean>;
  onReplaceImageFile: (
    sectionId: string,
    path: string,
    file: File,
    kind: ImageUploadKind,
  ) => void;
  onReplaceImageUrl: (
    sectionId: string,
    path: string,
    url: string,
    kind: ImageUploadKind,
  ) => Promise<boolean>;
  onAddProjectImageFile: (file: File) => void;
  onAddProjectImageUrl: (url: string) => Promise<boolean>;
  onSelectImage: (sectionId: string, path: string) => void;
};

const CORNER_OPTIONS: readonly { id: CornerStyle; label: string }[] = [
  { id: "sharp", label: "Sharp" },
  { id: "soft", label: "Soft" },
  { id: "round", label: "Round" },
];

export function RightPanel({
  site,
  activeTab,
  hiddenElements,
  siteImages,
  isUploadingImage,
  onTabChange,
  onPreviewAccent,
  onCommitAccent,
  onSelectFonts,
  onSelectCorners,
  onSelectMode,
  onSelectSection,
  onToggleSectionVisible,
  onMoveSection,
  onDuplicateSection,
  onDeleteSection,
  onShowHiddenElement,
  onUploadProfilePhoto,
  onImportProfilePhotoUrl,
  onReplaceImageFile,
  onReplaceImageUrl,
  onAddProjectImageFile,
  onAddProjectImageUrl,
  onSelectImage,
}: RightPanelProps) {
  const [draggingAccent, setDraggingAccent] = useState<string | null>(null);
  const [profileUrlDraft, setProfileUrlDraft] = useState("");
  const [projectUrlDraft, setProjectUrlDraft] = useState("");
  const [editingImageKey, setEditingImageKey] = useState<string | null>(null);
  const [replaceUrlDraft, setReplaceUrlDraft] = useState("");
  const [dragTarget, setDragTarget] = useState<"profile" | "project" | null>(
    null,
  );

  const colorInputRef = useRef<HTMLInputElement>(null);
  const accentCallbacksRef = useRef({ onPreviewAccent, onCommitAccent });
  useEffect(() => {
    accentCallbacksRef.current = { onPreviewAccent, onCommitAccent };
  });

  // React maps `onChange` on `<input type="color">` to the native `input`
  // event, which fires continuously while dragging. Listen to the native
  // `change` event instead so only the final chosen color is committed and
  // tracked.
  useEffect(() => {
    const input = colorInputRef.current;
    if (!input) return;
    const handleNativeChange = () => {
      const hex = input.value;
      setDraggingAccent(null);
      accentCallbacksRef.current.onPreviewAccent(null);
      accentCallbacksRef.current.onCommitAccent(hex);
    };
    input.addEventListener("change", handleNativeChange);
    return () => input.removeEventListener("change", handleNativeChange);
  }, [activeTab]);

  // Load preview fonts for the Look tab font-pairing cards once in the editor document.
  useEffect(() => {
    if (activeTab !== "look") return;
    const loaded = new Set<string>();
    for (const pair of FONT_PAIRINGS) {
      if (loaded.has(pair.displayFont)) continue;
      loaded.add(pair.displayFont);
      const href = getFontStylesheetUrl(pair.displayFont);
      if (document.querySelector(`link[data-folio-font="${pair.displayFont}"]`)) {
        continue;
      }
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.folioFont = pair.displayFont;
      document.head.appendChild(link);
    }
  }, [activeTab]);

  const mode = getThemeMode(site.theme.bg);
  const previewWord =
    site.page.title.trim().split(/[\s—–-]+/)[0] || "Folio";

  const profileImage =
    siteImages.find((item) => item.kind === "profile") ?? null;
  const projectImages = siteImages.filter(
    (item) =>
      !profileImage ||
      item.sectionId !== profileImage.sectionId ||
      item.path !== profileImage.path,
  );

  function handleFileInput(
    event: ChangeEvent<HTMLInputElement>,
    handler: (file: File) => void,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    handler(file);
  }

  function handleZoneDragOver(
    event: DragEvent<HTMLDivElement>,
    zone: "profile" | "project",
  ) {
    if (Array.from(event.dataTransfer.types).includes("Files")) {
      event.preventDefault();
      setDragTarget(zone);
    }
  }

  function handleZoneDrop(
    event: DragEvent<HTMLDivElement>,
    zone: "profile" | "project",
  ) {
    event.preventDefault();
    setDragTarget(null);
    const file = event.dataTransfer.files?.[0];
    if (!file || isUploadingImage) return;
    if (zone === "profile") {
      onUploadProfilePhoto(file);
    } else {
      onAddProjectImageFile(file);
    }
  }

  async function handleProfileUrlSubmit(event: FormEvent) {
    event.preventDefault();
    if (!profileUrlDraft.trim() || isUploadingImage) return;
    const ok = await onImportProfilePhotoUrl(profileUrlDraft.trim());
    if (ok) {
      setProfileUrlDraft("");
    }
  }

  async function handleProjectUrlSubmit(event: FormEvent) {
    event.preventDefault();
    if (!projectUrlDraft.trim() || isUploadingImage) return;
    const ok = await onAddProjectImageUrl(projectUrlDraft.trim());
    if (ok) {
      setProjectUrlDraft("");
    }
  }

  async function handleReplaceUrlSubmit(
    event: FormEvent,
    item: SiteImageInfo,
  ) {
    event.preventDefault();
    if (!replaceUrlDraft.trim() || isUploadingImage) return;
    const ok = await onReplaceImageUrl(
      item.sectionId,
      item.path,
      replaceUrlDraft.trim(),
      item.kind,
    );
    if (ok) {
      setReplaceUrlDraft("");
      setEditingImageKey(null);
    }
  }

  return (
    <aside className={styles.right} aria-label="Style, images, and sections">
      <div className={styles.tabs} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "look"}
          className={activeTab === "look" ? styles.on : ""}
          onClick={() => onTabChange("look")}
        >
          Look
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "images"}
          className={activeTab === "images" ? styles.on : ""}
          onClick={() => onTabChange("images")}
        >
          Images
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "sections"}
          className={activeTab === "sections" ? styles.on : ""}
          onClick={() => onTabChange("sections")}
        >
          Sections
        </button>
      </div>

      <div className={styles.pbody}>
        {activeTab === "look" ? (
          <>
            <div className={styles.grpR}>
              <h4>Accent color</h4>
              <div className={styles.sws}>
                {ACCENT_SWATCHES.map((swatch) => {
                  const isActive =
                    site.theme.accent.toUpperCase() === swatch.hex.toUpperCase();
                  return (
                    <button
                      key={swatch.name}
                      type="button"
                      className={`${styles.sw} ${isActive ? styles.swOn : ""}`}
                      style={{ backgroundColor: swatch.hex }}
                      title={swatch.name}
                      aria-label={swatch.name}
                      aria-pressed={isActive}
                      onClick={() => onCommitAccent(swatch.hex)}
                    />
                  );
                })}
                <input
                  ref={colorInputRef}
                  type="color"
                  className={styles.swCustom}
                  value={(draggingAccent ?? site.theme.accent).toLowerCase()}
                  aria-label="Custom accent color"
                  onChange={(e) => {
                    const hex = e.target.value;
                    setDraggingAccent(hex);
                    onPreviewAccent(hex);
                  }}
                />
              </div>
            </div>

            <div className={styles.grpR}>
              <h4>
                Fonts <small>headline / text</small>
              </h4>
              <div className={styles.pairs}>
                {FONT_PAIRINGS.map((pair) => {
                  const isActive =
                    site.theme.displayFont === pair.displayFont &&
                    site.theme.bodyFont === pair.bodyFont;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      className={`${styles.pair} ${isActive ? styles.pairOn : ""}`}
                      aria-pressed={isActive}
                      onClick={() =>
                        onSelectFonts(pair.displayFont, pair.bodyFont)
                      }
                    >
                      <span
                        className={styles.pairPv}
                        style={{ fontFamily: getFontStack(pair.displayFont) }}
                      >
                        {previewWord}
                      </span>
                      <b>{pair.label}</b>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.grpR}>
              <h4>Corners</h4>
              <div className={styles.seg} role="group" aria-label="Corner style">
                {CORNER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={site.theme.corners === opt.id ? styles.on : ""}
                    aria-pressed={site.theme.corners === opt.id}
                    onClick={() => onSelectCorners(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.grpR}>
              <h4>Mode</h4>
              <div className={styles.seg} role="group" aria-label="Color mode">
                <button
                  type="button"
                  className={mode === "light" ? styles.on : ""}
                  aria-pressed={mode === "light"}
                  onClick={() => onSelectMode("light")}
                >
                  Light
                </button>
                <button
                  type="button"
                  className={mode === "dark" ? styles.on : ""}
                  aria-pressed={mode === "dark"}
                  onClick={() => onSelectMode("dark")}
                >
                  Dark
                </button>
              </div>
            </div>
          </>
        ) : activeTab === "images" ? (
          <>
            <div className={styles.grpR}>
              <h4>
                Profile photo <small>up to 4 MB</small>
              </h4>
              <div
                className={`${styles.imgDrop} ${
                  dragTarget === "profile" ? styles.imgDropActive : ""
                }`}
                onDragOver={(e) => handleZoneDragOver(e, "profile")}
                onDragLeave={() => setDragTarget(null)}
                onDrop={(e) => handleZoneDrop(e, "profile")}
              >
                <div className={styles.imgProfileRow}>
                  {profileImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profileImage.src}
                      alt={profileImage.alt || "Profile photo"}
                      className={styles.imgAvatarThumb}
                    />
                  ) : (
                    <div className={styles.imgAvatarEmpty} aria-hidden="true">
                      <ImageIcon />
                    </div>
                  )}
                  <div className={styles.imgActions}>
                    <label
                      className={`${styles.imgUploadBtn} ${
                        isUploadingImage ? styles.tbarBtnDisabled : ""
                      }`}
                    >
                      <ImageIcon />
                      <span>
                        {isUploadingImage
                          ? "Uploading…"
                          : profileImage
                            ? "Replace photo"
                            : "Upload photo"}
                      </span>
                      <input
                        type="file"
                        accept={IMAGE_FILE_ACCEPT}
                        disabled={isUploadingImage}
                        hidden
                        onChange={(e) => handleFileInput(e, onUploadProfilePhoto)}
                      />
                    </label>
                    {profileImage ? (
                      <button
                        type="button"
                        className={styles.srowAct}
                        onClick={() =>
                          onSelectImage(
                            profileImage.sectionId,
                            profileImage.path,
                          )
                        }
                      >
                        Locate
                      </button>
                    ) : null}
                  </div>
                </div>
                <form
                  className={styles.imgUrlForm}
                  onSubmit={(e) => void handleProfileUrlSubmit(e)}
                >
                  <input
                    type="url"
                    value={profileUrlDraft}
                    disabled={isUploadingImage}
                    onChange={(e) => setProfileUrlDraft(e.target.value)}
                    placeholder="Or paste an image link…"
                    aria-label="Profile photo URL"
                    className={styles.imgUrlInput}
                  />
                  <button
                    type="submit"
                    disabled={isUploadingImage || !profileUrlDraft.trim()}
                    className={styles.srowAct}
                  >
                    Import
                  </button>
                </form>
                <p className={styles.imgMetaNote}>
                  JPG, PNG, WebP, GIF, or AVIF. Pasted links are saved into our
                  Blob storage.
                </p>
              </div>
            </div>

            <div className={styles.grpR}>
              <h4>
                Project images <small>{projectImages.length}</small>
              </h4>

              {projectImages.length > 0 ? (
                <div className={styles.imgList}>
                  {projectImages.map((item) => {
                    const key = `${item.sectionId}:${item.path}`;
                    const isEditingUrl = editingImageKey === key;
                    return (
                      <div key={key} className={styles.imgCard}>
                        <div className={styles.imgCardHead}>
                          <button
                            type="button"
                            className={styles.imgCardThumbBtn}
                            title={`Select image in ${item.sectionName}`}
                            onClick={() =>
                              onSelectImage(item.sectionId, item.path)
                            }
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.src}
                              alt={item.alt || item.sectionName}
                            />
                          </button>
                          <div className={styles.imgCardInfo}>
                            <b>{item.sectionName}</b>
                            <span>{item.alt || "Project image"}</span>
                          </div>
                        </div>

                        <div className={styles.imgActions}>
                          <label
                            className={`${styles.imgUploadBtn} ${
                              isUploadingImage ? styles.tbarBtnDisabled : ""
                            }`}
                          >
                            <ImageIcon />
                            <span>Replace</span>
                            <input
                              type="file"
                              accept={IMAGE_FILE_ACCEPT}
                              disabled={isUploadingImage}
                              hidden
                              onChange={(e) =>
                                handleFileInput(e, (file) =>
                                  onReplaceImageFile(
                                    item.sectionId,
                                    item.path,
                                    file,
                                    item.kind,
                                  ),
                                )
                              }
                            />
                          </label>
                          <button
                            type="button"
                            className={styles.imgUploadBtn}
                            disabled={isUploadingImage}
                            onClick={() => {
                              setEditingImageKey(isEditingUrl ? null : key);
                              setReplaceUrlDraft("");
                            }}
                          >
                            <LinkIcon />
                            <span>Paste link</span>
                          </button>
                        </div>

                        {isEditingUrl ? (
                          <form
                            className={styles.imgUrlForm}
                            onSubmit={(e) => void handleReplaceUrlSubmit(e, item)}
                          >
                            <input
                              type="url"
                              value={replaceUrlDraft}
                              disabled={isUploadingImage}
                              onChange={(e) =>
                                setReplaceUrlDraft(e.target.value)
                              }
                              placeholder="https://example.com/project.jpg"
                              aria-label="Replacement image URL"
                              className={styles.imgUrlInput}
                            />
                            <button
                              type="submit"
                              disabled={
                                isUploadingImage || !replaceUrlDraft.trim()
                              }
                              className={styles.srowAct}
                            >
                              Import
                            </button>
                          </form>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}

              <div
                className={`${styles.imgDrop} ${
                  dragTarget === "project" ? styles.imgDropActive : ""
                }`}
                onDragOver={(e) => handleZoneDragOver(e, "project")}
                onDragLeave={() => setDragTarget(null)}
                onDrop={(e) => handleZoneDrop(e, "project")}
              >
                <div className={styles.imgActions}>
                  <label
                    className={`${styles.imgUploadBtn} ${
                      isUploadingImage ? styles.tbarBtnDisabled : ""
                    }`}
                  >
                    <ImageIcon />
                    <span>
                      {isUploadingImage ? "Uploading…" : "Add project image"}
                    </span>
                    <input
                      type="file"
                      accept={IMAGE_FILE_ACCEPT}
                      disabled={isUploadingImage}
                      hidden
                      onChange={(e) =>
                        handleFileInput(e, onAddProjectImageFile)
                      }
                    />
                  </label>
                </div>
                <form
                  className={styles.imgUrlForm}
                  onSubmit={(e) => void handleProjectUrlSubmit(e)}
                >
                  <input
                    type="url"
                    value={projectUrlDraft}
                    disabled={isUploadingImage}
                    onChange={(e) => setProjectUrlDraft(e.target.value)}
                    placeholder="Or paste an image link…"
                    aria-label="Project image URL"
                    className={styles.imgUrlInput}
                  />
                  <button
                    type="submit"
                    disabled={isUploadingImage || !projectUrlDraft.trim()}
                    className={styles.srowAct}
                  >
                    Import
                  </button>
                </form>
                <p className={styles.imgMetaNote}>
                  Drop an image here or click any image on the page to replace
                  it.
                </p>
              </div>
            </div>
          </>
        ) : (
          <>
            <p className={styles.hint}>
              Show, hide and reorder the parts of your page.
            </p>
            {site.sections.map((section, index) => (
              <div
                key={section.id}
                className={`${styles.srow} ${!section.visible ? styles.srowOff : ""}`}
              >
                <button
                  type="button"
                  className={styles.srowName}
                  onClick={() => onSelectSection(section.id)}
                  title={`Select ${section.name}`}
                >
                  {section.name}
                </button>
                <button
                  type="button"
                  className={styles.srowAct}
                  onClick={() => onToggleSectionVisible(section.id)}
                >
                  {section.visible ? "Hide" : "Show"}
                </button>
                <button
                  type="button"
                  className={styles.srowAct}
                  disabled={index === 0}
                  aria-label={`Move ${section.name} up`}
                  title="Move up"
                  onClick={() => onMoveSection(section.id, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.srowAct}
                  disabled={index === site.sections.length - 1}
                  aria-label={`Move ${section.name} down`}
                  title="Move down"
                  onClick={() => onMoveSection(section.id, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={styles.srowAct}
                  aria-label={`Duplicate ${section.name}`}
                  title="Duplicate"
                  onClick={() => onDuplicateSection(section.id)}
                >
                  ⧉
                </button>
                <button
                  type="button"
                  className={styles.srowAct}
                  aria-label={`Delete ${section.name}`}
                  title="Delete"
                  onClick={() => onDeleteSection(section.id)}
                >
                  ✕
                </button>
              </div>
            ))}

            {hiddenElements.length > 0 ? (
              <>
                <p className={styles.hint} style={{ paddingTop: 18 }}>
                  Hidden items
                </p>
                {hiddenElements.map((item) => (
                  <div
                    key={`${item.sectionId}:${item.path}`}
                    className={`${styles.srow} ${styles.srowOff}`}
                  >
                    <span className={styles.srowName} title={item.sectionName}>
                      {item.label}
                    </span>
                    <button
                      type="button"
                      className={styles.srowAct}
                      onClick={() =>
                        onShowHiddenElement(item.sectionId, item.path)
                      }
                    >
                      Show
                    </button>
                  </div>
                ))}
              </>
            ) : null}
          </>
        )}
      </div>
    </aside>
  );
}
