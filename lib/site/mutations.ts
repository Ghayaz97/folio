import {
  cleanPageInfo,
  cleanPlainText,
  cleanSection,
  cleanSectionHtml,
  cleanSite,
  cleanTheme,
  makeUniqueSectionId,
  type SanitizeOptions,
} from "./sanitize";
import {
  SITE_LIMITS,
  SiteMutationError,
  type CreateSiteInput,
  type NewSectionInput,
  type SectionPatch,
  type SiteDocument,
  type SiteOperation,
  type SitePageInfo,
  type SiteSection,
  type SiteTheme,
} from "./types";

/**
 * The single set of pure, immutable functions allowed to create or modify a
 * `SiteDocument`. Both the visual editor and the AI agent call these functions
 * so every change passes through the safety layer before it can be stored.
 */

function cloneSite(site: SiteDocument): SiteDocument {
  return {
    version: 1,
    page: { ...site.page },
    theme: { ...site.theme },
    sections: site.sections.map((section) => ({ ...section })),
  };
}

export function createSite(
  input: CreateSiteInput = {},
  options?: SanitizeOptions,
): SiteDocument {
  return cleanSite(
    {
      page: input.page,
      theme: input.theme,
      sections: input.sections ?? [],
    },
    options,
  );
}

export function addSection(
  site: SiteDocument,
  section: NewSectionInput,
  placement?: { index?: number; afterId?: string },
  options?: SanitizeOptions,
): SiteDocument {
  if (site.sections.length >= SITE_LIMITS.maxSections) {
    throw new SiteMutationError(
      "MAX_SECTIONS_EXCEEDED",
      `Cannot add more than ${SITE_LIMITS.maxSections} sections to a site.`,
    );
  }

  const next = cloneSite(site);
  const existingIds = new Set(next.sections.map((item) => item.id));
  const cleaned = cleanSection(
    section,
    `section-${next.sections.length + 1}`,
    options,
  );
  const newSection: SiteSection = {
    ...cleaned,
    id: makeUniqueSectionId(cleaned.id, existingIds),
  };

  let insertIndex = next.sections.length;

  if (placement?.afterId !== undefined) {
    const afterIndex = next.sections.findIndex(
      (item) => item.id === placement.afterId,
    );
    if (afterIndex === -1) {
      throw new SiteMutationError(
        "SECTION_NOT_FOUND",
        `Cannot insert after unknown section "${placement.afterId}".`,
      );
    }
    insertIndex = afterIndex + 1;
  } else if (placement?.index !== undefined) {
    if (
      !Number.isInteger(placement.index) ||
      placement.index < 0 ||
      placement.index > next.sections.length
    ) {
      throw new SiteMutationError(
        "INVALID_INDEX",
        `Section insert index ${placement.index} is out of bounds.`,
      );
    }
    insertIndex = placement.index;
  }

  next.sections.splice(insertIndex, 0, newSection);
  return next;
}

export function updateSection(
  site: SiteDocument,
  sectionId: string,
  patch: SectionPatch,
  options?: SanitizeOptions,
): SiteDocument {
  const index = site.sections.findIndex((item) => item.id === sectionId);
  if (index === -1) {
    throw new SiteMutationError(
      "SECTION_NOT_FOUND",
      `Unknown section "${sectionId}".`,
    );
  }

  const next = cloneSite(site);
  const current = next.sections[index];

  next.sections[index] = {
    id: current.id,
    name:
      patch.name !== undefined
        ? cleanPlainText(patch.name, SITE_LIMITS.maxSectionNameLength) ||
          current.name
        : current.name,
    html:
      patch.html !== undefined
        ? cleanSectionHtml(patch.html, options)
        : current.html,
    visible:
      patch.visible !== undefined ? Boolean(patch.visible) : current.visible,
  };

  return next;
}

export function removeSection(
  site: SiteDocument,
  sectionId: string,
): SiteDocument {
  const index = site.sections.findIndex((item) => item.id === sectionId);
  if (index === -1) {
    throw new SiteMutationError(
      "SECTION_NOT_FOUND",
      `Unknown section "${sectionId}".`,
    );
  }

  const next = cloneSite(site);
  next.sections.splice(index, 1);
  return next;
}

export function reorderSections(
  site: SiteDocument,
  orderedIds: readonly string[],
): SiteDocument {
  if (orderedIds.length !== site.sections.length) {
    throw new SiteMutationError(
      "INVALID_REORDER",
      `Expected ${site.sections.length} section IDs, received ${orderedIds.length}.`,
    );
  }

  const byId = new Map(site.sections.map((section) => [section.id, section]));
  const seen = new Set<string>();
  const reordered: SiteSection[] = [];

  for (const id of orderedIds) {
    if (seen.has(id)) {
      throw new SiteMutationError(
        "INVALID_REORDER",
        `Duplicate section ID "${id}" in reorder list.`,
      );
    }
    const found = byId.get(id);
    if (!found) {
      throw new SiteMutationError(
        "INVALID_REORDER",
        `Unknown section ID "${id}" in reorder list.`,
      );
    }
    seen.add(id);
    reordered.push({ ...found });
  }

  return {
    version: 1,
    page: { ...site.page },
    theme: { ...site.theme },
    sections: reordered,
  };
}

export function duplicateSection(
  site: SiteDocument,
  sectionId: string,
  options?: SanitizeOptions,
): SiteDocument {
  const source = site.sections.find((item) => item.id === sectionId);
  if (!source) {
    throw new SiteMutationError(
      "SECTION_NOT_FOUND",
      `Unknown section "${sectionId}".`,
    );
  }

  return addSection(
    site,
    {
      id: `${source.id}-copy`,
      name: `${source.name} (copy)`,
      html: source.html,
      visible: source.visible,
    },
    { afterId: sectionId },
    options,
  );
}

export function updateTheme(
  site: SiteDocument,
  patch: Partial<SiteTheme>,
): SiteDocument {
  const next = cloneSite(site);
  next.theme = cleanTheme(patch, next.theme);
  return next;
}

export function updatePageInfo(
  site: SiteDocument,
  patch: Partial<SitePageInfo>,
  options?: SanitizeOptions,
): SiteDocument {
  const next = cloneSite(site);
  next.page = cleanPageInfo(patch, next.page, options);
  return next;
}

export function replaceSite(
  site: SiteDocument,
  options?: SanitizeOptions,
): SiteDocument {
  return cleanSite(site, options);
}

export function applySiteOperation(
  site: SiteDocument,
  operation: SiteOperation,
  options?: SanitizeOptions,
): SiteDocument {
  switch (operation.type) {
    case "add_section":
      return addSection(
        site,
        operation.section,
        { index: operation.index, afterId: operation.afterId },
        options,
      );
    case "update_section":
      return updateSection(site, operation.sectionId, operation.patch, options);
    case "remove_section":
      return removeSection(site, operation.sectionId);
    case "reorder_sections":
      return reorderSections(site, operation.orderedIds);
    case "duplicate_section":
      return duplicateSection(site, operation.sectionId, options);
    case "update_theme":
      return updateTheme(site, operation.patch);
    case "update_page_info":
      return updatePageInfo(site, operation.patch, options);
    case "replace_site":
      return replaceSite(operation.site, options);
  }
}

export function applySiteOperations(
  site: SiteDocument,
  operations: readonly SiteOperation[],
  options?: SanitizeOptions,
): SiteDocument {
  return operations.reduce(
    (current, op) => applySiteOperation(current, op, options),
    site,
  );
}
