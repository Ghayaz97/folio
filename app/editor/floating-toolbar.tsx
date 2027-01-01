"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { TextAlign } from "@/lib/editor/dom-ops";
import { IMAGE_FILE_ACCEPT, type ImageUploadKind } from "@/lib/uploads/image-client";
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  HideIcon,
  ImageIcon,
  LinkIcon,
} from "./editor-icons";
import styles from "./editor.module.css";

export type ToolbarPosition = {
  top: number;
  left: number;
};

export type SelectedElementMeta = {
  kind: "element";
  sectionId: string;
  sectionName: string;
  path: string;
  label: string;
  isBold: boolean;
  isItalic: boolean;
  align: TextAlign;
  canAlign: boolean;
  isLink: boolean;
  href: string;
  isImage: boolean;
  imageKind: ImageUploadKind;
  imageSrc: string;
};

export type SelectedSectionMeta = {
  kind: "section";
  sectionId: string;
  sectionName: string;
  index: number;
  total: number;
};

export type ToolbarTarget = SelectedElementMeta | SelectedSectionMeta;

type FloatingToolbarProps = {
  target: ToolbarTarget;
  position: ToolbarPosition;
  isUploadingImage: boolean;
  onToggleBold: () => void;
  onToggleItalic: () => void;
  onSetAlign: (align: TextAlign) => void;
  onSaveLink: (href: string) => void;
  onUploadImageFile: (file: File) => void;
  onImportImageUrl: (url: string) => Promise<boolean>;
  onHideElement: () => void;
  onSelectParentSection: () => void;
  onMoveSection: (direction: -1 | 1) => void;
  onDuplicateSection: () => void;
  onDeleteSection: () => void;
  onHideSection: () => void;
};

export function FloatingToolbar({
  target,
  position,
  isUploadingImage,
  onToggleBold,
  onToggleItalic,
  onSetAlign,
  onSaveLink,
  onUploadImageFile,
  onImportImageUrl,
  onHideElement,
  onSelectParentSection,
  onMoveSection,
  onDuplicateSection,
  onDeleteSection,
  onHideSection,
}: FloatingToolbarProps) {
  const [editingLinkForKey, setEditingLinkForKey] = useState<string | null>(
    null,
  );
  const [linkDraft, setLinkDraft] = useState("");
  const linkInputRef = useRef<HTMLInputElement>(null);

  const [editingImageUrlForKey, setEditingImageUrlForKey] = useState<
    string | null
  >(null);
  const [imageUrlDraft, setImageUrlDraft] = useState("");
  const imageUrlInputRef = useRef<HTMLInputElement>(null);

  const targetKey =
    target.kind === "element"
      ? `${target.sectionId}:${target.path}`
      : target.sectionId;

  const editingLink = editingLinkForKey === targetKey;
  const editingImageUrl = editingImageUrlForKey === targetKey;

  useEffect(() => {
    if (editingLink) {
      linkInputRef.current?.focus();
      linkInputRef.current?.select();
    }
  }, [editingLink]);

  useEffect(() => {
    if (editingImageUrl) {
      imageUrlInputRef.current?.focus();
      imageUrlInputRef.current?.select();
    }
  }, [editingImageUrl]);

  function openLinkEditor() {
    if (target.kind !== "element") return;
    setLinkDraft(target.href);
    setEditingLinkForKey(targetKey);
  }

  function handleLinkSubmit(event: FormEvent) {
    event.preventDefault();
    onSaveLink(linkDraft);
    setEditingLinkForKey(null);
  }

  function openImageUrlEditor() {
    if (target.kind !== "element") return;
    setImageUrlDraft("");
    setEditingImageUrlForKey(targetKey);
  }

  async function handleImageUrlSubmit(event: FormEvent) {
    event.preventDefault();
    if (!imageUrlDraft.trim() || isUploadingImage) return;
    const ok = await onImportImageUrl(imageUrlDraft.trim());
    if (ok) {
      setImageUrlDraft("");
      setEditingImageUrlForKey(null);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    onUploadImageFile(file);
  }

  return (
    <div
      className={styles.tbar}
      style={{ top: position.top, left: position.left }}
      role="toolbar"
      aria-label={
        target.kind === "element"
          ? `${target.label} formatting`
          : `${target.sectionName} actions`
      }
      onClick={(e) => e.stopPropagation()}
    >
      {target.kind === "element" && target.isImage && editingImageUrl ? (
        <form
          onSubmit={(e) => void handleImageUrlSubmit(e)}
          style={{ display: "flex", alignItems: "center", gap: 4 }}
        >
          <span className={styles.tbarNm}>Image link</span>
          <input
            ref={imageUrlInputRef}
            type="url"
            value={imageUrlDraft}
            disabled={isUploadingImage}
            onChange={(e) => setImageUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                setEditingImageUrlForKey(null);
              }
            }}
            placeholder="https://example.com/photo.jpg"
            aria-label="Image URL"
            className={styles.tbarLinkInput}
          />
          <button
            type="submit"
            disabled={isUploadingImage || !imageUrlDraft.trim()}
            className={`${styles.tbarBtn} ${styles.tbarBtnOn}`}
          >
            {isUploadingImage ? "Importing…" : "Import"}
          </button>
          <button
            type="button"
            disabled={isUploadingImage}
            className={styles.tbarBtn}
            onClick={() => setEditingImageUrlForKey(null)}
          >
            Cancel
          </button>
        </form>
      ) : target.kind === "element" && target.isImage ? (
        <>
          <span className={styles.tbarNm}>{target.label}</span>
          <label
            className={`${styles.tbarBtn} ${styles.tbarUploadLabel} ${
              isUploadingImage ? styles.tbarBtnDisabled : ""
            }`}
            title="Upload an image (up to 4 MB)"
          >
            <ImageIcon />
            <span>{isUploadingImage ? "Uploading…" : "Replace"}</span>
            <input
              type="file"
              accept={IMAGE_FILE_ACCEPT}
              disabled={isUploadingImage}
              hidden
              onChange={handleFileChange}
            />
          </label>
          <button
            type="button"
            className={styles.tbarBtn}
            disabled={isUploadingImage}
            title="Paste an image link to import into our storage"
            onMouseDown={(e) => e.preventDefault()}
            onClick={openImageUrlEditor}
          >
            <LinkIcon />
            <span>Paste link</span>
          </button>
          <span className={styles.tbarSep} />
          <button
            type="button"
            className={styles.tbarBtn}
            disabled={isUploadingImage}
            title="Hide image"
            aria-label="Hide image"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onHideElement}
          >
            <HideIcon />
          </button>
          <span className={styles.tbarSep} />
          <button
            type="button"
            className={styles.tbarBtn}
            title="Select the whole section"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onSelectParentSection}
          >
            Section
          </button>
        </>
      ) : target.kind === "element" && editingLink ? (
        <form
          onSubmit={handleLinkSubmit}
          style={{ display: "flex", alignItems: "center", gap: 4 }}
        >
          <span className={styles.tbarNm}>Link</span>
          <input
            ref={linkInputRef}
            type="text"
            value={linkDraft}
            onChange={(e) => setLinkDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                setEditingLinkForKey(null);
              }
            }}
            placeholder="https://… or mailto:…"
            aria-label="Link URL"
            className={styles.tbarLinkInput}
          />
          <button
            type="submit"
            className={`${styles.tbarBtn} ${styles.tbarBtnOn}`}
          >
            Save
          </button>
          <button
            type="button"
            className={styles.tbarBtn}
            onClick={() => setEditingLinkForKey(null)}
          >
            Cancel
          </button>
        </form>
      ) : target.kind === "element" ? (
        <>
          <span className={styles.tbarNm}>{target.label}</span>
          <button
            type="button"
            className={`${styles.tbarBtn} ${target.isBold ? styles.tbarBtnOn : ""}`}
            title="Bold"
            aria-pressed={target.isBold}
            onMouseDown={(e) => e.preventDefault()}
            onClick={onToggleBold}
          >
            <b>B</b>
          </button>
          <button
            type="button"
            className={`${styles.tbarBtn} ${target.isItalic ? styles.tbarBtnOn : ""}`}
            title="Italic"
            aria-pressed={target.isItalic}
            onMouseDown={(e) => e.preventDefault()}
            onClick={onToggleItalic}
          >
            <i style={{ fontFamily: "Georgia, serif" }}>I</i>
          </button>
          {target.canAlign ? (
            <>
              <span className={styles.tbarSep} />
              <span className={styles.tbarGrp}>
                <button
                  type="button"
                  className={`${styles.tbarBtn} ${
                    target.align === "left" ? styles.tbarBtnOn : ""
                  }`}
                  title="Align left"
                  aria-label="Align left"
                  aria-pressed={target.align === "left"}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onSetAlign("left")}
                >
                  <AlignLeftIcon />
                </button>
                <button
                  type="button"
                  className={`${styles.tbarBtn} ${
                    target.align === "center" ? styles.tbarBtnOn : ""
                  }`}
                  title="Align center"
                  aria-label="Align center"
                  aria-pressed={target.align === "center"}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onSetAlign("center")}
                >
                  <AlignCenterIcon />
                </button>
                <button
                  type="button"
                  className={`${styles.tbarBtn} ${
                    target.align === "right" ? styles.tbarBtnOn : ""
                  }`}
                  title="Align right"
                  aria-label="Align right"
                  aria-pressed={target.align === "right"}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onSetAlign("right")}
                >
                  <AlignRightIcon />
                </button>
              </span>
            </>
          ) : null}
          <span className={styles.tbarSep} />
          {target.isLink ? (
            <button
              type="button"
              className={styles.tbarBtn}
              title="Edit link"
              onMouseDown={(e) => e.preventDefault()}
              onClick={openLinkEditor}
            >
              Link
            </button>
          ) : null}
          <button
            type="button"
            className={styles.tbarBtn}
            title="Hide item"
            aria-label="Hide item"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onHideElement}
          >
            <HideIcon />
          </button>
          <span className={styles.tbarSep} />
          <button
            type="button"
            className={styles.tbarBtn}
            title="Select the whole section"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onSelectParentSection}
          >
            Section
          </button>
        </>
      ) : (
        <>
          <span className={styles.tbarNm}>{target.sectionName}</span>
          <button
            type="button"
            className={styles.tbarBtn}
            disabled={target.index <= 0}
            title="Move section up"
            aria-label="Move section up"
            onClick={() => onMoveSection(-1)}
          >
            <ArrowUpIcon />
          </button>
          <button
            type="button"
            className={styles.tbarBtn}
            disabled={target.index >= target.total - 1}
            title="Move section down"
            aria-label="Move section down"
            onClick={() => onMoveSection(1)}
          >
            <ArrowDownIcon />
          </button>
          <span className={styles.tbarSep} />
          <button
            type="button"
            className={styles.tbarBtn}
            title="Duplicate section"
            onClick={onDuplicateSection}
          >
            Duplicate
          </button>
          <button
            type="button"
            className={styles.tbarBtn}
            title="Delete section"
            onClick={onDeleteSection}
          >
            Delete
          </button>
          <button
            type="button"
            className={styles.tbarBtn}
            title="Hide section"
            aria-label="Hide section"
            onClick={onHideSection}
          >
            <HideIcon />
          </button>
        </>
      )}
    </div>
  );
}
