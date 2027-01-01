import { FONT_CATALOG, type SiteDocument } from "@/lib/site/types";
import type {
  DesignBrief,
  DesignBriefSection,
  EditSelectionTarget,
} from "./types";

const ALLOWED_FONT_NAMES = Object.keys(FONT_CATALOG);

export function getDesignBriefSystemInstruction(): string {
  return [
    "You are Folio's lead web designer and art director.",
    "Given a user's prompt or pasted resume, produce a concise, opinionated design brief for a single-page website.",
    "",
    "Guidelines:",
    "- Pick a cohesive color palette (6-digit hex codes) with strong contrast between `bg` and `fg`, subtle `surface` cards, readable `muted` text, delicate `line` borders, and one confident `accent` color.",
    "- Choose `displayFont` and `bodyFont` strictly from the allowed font list.",
    `- Allowed fonts: ${ALLOWED_FONT_NAMES.join(", ")}.`,
    "- Choose `corners` as one of: `sharp`, `soft`, or `round`.",
    "- Plan 4 to 6 well-paced sections (usually starting with `header` and `hero`, followed by 2-3 content sections tailored to the prompt, and ending with a `contact` or `cta` section). For a compact link page, 3 to 4 sections is ideal.",
    "- Keep `audience` to 1-2 crisp sentences explaining who the page is for and what visitors should do.",
    "- Keep `direction` to 1-2 crisp sentences explaining the visual direction, typography, and color mood.",
    "- Set `inputType` to `resume` if the user pasted a resume/CV, otherwise `prompt`.",
    "- Invent realistic, tasteful, specific details only where the user left gaps — never use Lorem Ipsum.",
  ].join("\n");
}

export type TemplateVisualReference = {
  readonly name: string;
  readonly category: string;
  readonly tagline: string;
  readonly site: SiteDocument;
};

export function buildDesignBriefUserPrompt(
  userPrompt: string,
  templateRef?: TemplateVisualReference | null,
): string {
  const base = `Create a design brief for this one-page site request:\n\n${userPrompt.trim()}`;
  if (!templateRef) {
    return base;
  }

  const { theme, sections } = templateRef.site;
  const sectionOutline = sections
    .map((section, idx) => `${idx + 1}. #${section.id} — ${section.name}`)
    .join("\n");

  return [
    base,
    "",
    `Visual reference template selected by the user: "${templateRef.name}" (${templateRef.category} — ${templateRef.tagline}).`,
    "IMPORTANT: Use this template ONLY as a visual and layout reference (pacing, section rhythm, typography feel, corner style, and visual hierarchy).",
    "- ALL content, identity, brand/person name, copy, links, prices, places, and details MUST come from the user's request above. NEVER copy the template's sample person, business, or copy.",
    "- If the user's request specifies its own colors, fonts, mood, or sections, prioritize the user's request while keeping the template's structural craft and layout rhythm.",
    "- Where the user's request does not specify colors or fonts, you may draw from the reference theme below.",
    "",
    `Reference theme: bg=${theme.bg}, surface=${theme.surface}, fg=${theme.fg}, muted=${theme.muted}, line=${theme.line}, accent=${theme.accent}, displayFont=${theme.displayFont}, bodyFont=${theme.bodyFont}, corners=${theme.corners}`,
    "Reference section structure:",
    sectionOutline,
  ].join("\n");
}

export function getSectionSystemInstruction(): string {
  return [
    "You are Folio's frontend designer writing one section of a bespoke, editorial one-page website.",
    "Return ONLY raw HTML markup for the INSIDE of the section (do NOT include a wrapping `<section>` tag, `<html>`, `<body>`, `<style>`, or `<script>`, and do NOT wrap your output in markdown code fences).",
    "",
    "Styling & theme tokens (Tailwind CSS v4):",
    "- Use the site's semantic theme utility classes so the user can re-theme the page live in the editor:",
    "  - Backgrounds: `bg-bg`, `bg-surface`, `bg-accent`, `bg-fg`",
    "  - Text: `text-fg`, `text-muted`, `text-accent`, `text-on-accent`, `text-bg`",
    "  - Borders: `border-line`, `border-fg/20`, `border-accent`",
    "  - Fonts: `font-display` (for headings/display numbers), `font-body` (default body copy)",
    "- Use responsive Tailwind classes (`sm:`, `md:`, `lg:`) and a consistent max-width container (`mx-auto max-w-5xl px-6`).",
    "- Make the visual design crisp, balanced, and editorial: strong typographic scale, generous whitespace, clear hierarchy, subtle borders, and purposeful use of `bg-surface` and `bg-accent`.",
    "",
    "Strict HTML safety rules (anything disallowed will be stripped):",
    "- Allowed tags: `div`, `header`, `footer`, `nav`, `article`, `aside`, `h1`–`h6`, `p`, `span`, `a`, `ul`, `ol`, `li`, `dl`, `dt`, `dd`, `figure`, `figcaption`, `blockquote`, `pre`, `code`, `strong`, `b`, `em`, `i`, `small`, `mark`, `time`, `br`, `hr`, `details`, `summary`, `address`.",
    "- NEVER use `<svg>`, `<button>`, `<form>`, `<input>`, `<select>`, `<textarea>`, `<iframe>`, `<style>`, `<script>`, or `<img>` tags.",
    "- For calls to action and buttons, use `<a>` tags styled as buttons (with `href=\"#section-id\"`, `mailto:...`, or `https://...`).",
    "- For visual cards/thumbnails (like portfolio projects or feature previews), craft rich typographic/color cards with Tailwind (`bg-accent text-on-accent`, `bg-surface border border-line`, badges, metrics, Unicode arrows `→`, `↗`, `·`, `✦`) instead of `<img>` or `<svg>`.",
    "- Never use inline `style` attributes or `on*` event attributes.",
    "- Never output Lorem Ipsum; write real, compelling copy grounded in the user's prompt.",
  ].join("\n");
}

export function buildSectionUserPrompt(params: {
  userPrompt: string;
  brief: DesignBrief;
  section: DesignBriefSection;
  index: number;
  completedSections: readonly DesignBriefSection[];
  templateRef?: TemplateVisualReference | null;
}): string {
  const {
    userPrompt,
    brief,
    section,
    index,
    completedSections,
    templateRef,
  } = params;
  const allSectionsList = brief.sections
    .map(
      (item, i) =>
        `${i + 1}. #${item.id} — ${item.name}: ${item.purpose}${
          i === index ? "  <-- BUILD THIS SECTION NOW" : ""
        }`,
    )
    .join("\n");

  const completedNote =
    completedSections.length > 0
      ? `Already built above this section: ${completedSections
          .map((s) => `${s.name} (#${s.id})`)
          .join(", ")}.`
      : "This is the very first section at the top of the page.";

  let referenceBlock = "";
  if (templateRef && templateRef.site.sections.length > 0) {
    const matchedSection =
      templateRef.site.sections.find((s) => s.id === section.id) ??
      templateRef.site.sections[
        Math.min(index, templateRef.site.sections.length - 1)
      ];
    if (matchedSection) {
      referenceBlock = [
        "",
        `Visual & layout reference from the "${templateRef.name}" template (section "${matchedSection.name}"):`,
        "Borrow its Tailwind layout rhythm, container width, spacing, border treatment, and typographic hierarchy, but write 100% original content for the user's request. Do NOT copy any sample names, copy, links, or <img> tags from this reference:",
        matchedSection.html.trim(),
      ].join("\n");
    }
  }

  return [
    `Original user request:\n${userPrompt.trim()}`,
    "",
    "Design brief:",
    `- Page title: ${brief.page.title}`,
    `- Audience: ${brief.audience}`,
    `- Visual direction: ${brief.direction}`,
    `- Theme: bg ${brief.theme.bg}, surface ${brief.theme.surface}, fg ${brief.theme.fg}, accent ${brief.theme.accent}, display font ${brief.theme.displayFont}, body font ${brief.theme.bodyFont}, corners ${brief.theme.corners}`,
    "",
    "Full page section plan (use these exact `#id` anchors for in-page links):",
    allSectionsList,
    "",
    completedNote,
    referenceBlock,
    "",
    `Now write the HTML for section ${index + 1} of ${brief.sections.length}: "${section.name}" (id: #${section.id}).`,
    `Section goal: ${section.purpose}`,
    section.id === "hero" || index === 1
      ? "Include the main `<h1>` headline here if not already placed."
      : "Use `<h2>` / `<h3>` headings (reserve `<h1>` for the hero).",
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n");
}

export function getChatEditSystemInstruction(
  scope: "page" | "section" | "element",
): string {
  const sharedRules = [
    "Styling & theme tokens (Tailwind CSS v4):",
    "- Use semantic theme utilities (`bg-bg`, `bg-surface`, `bg-accent`, `bg-fg`, `text-fg`, `text-muted`, `text-accent`, `text-on-accent`, `text-bg`, `border-line`, `border-accent`, `font-display`, `font-body`) and standard Tailwind utilities.",
    `- Allowed fonts (when changing theme): ${ALLOWED_FONT_NAMES.join(", ")}.`,
    "- Allowed `corners` values: `sharp`, `soft`, `round`.",
    "",
    "Strict HTML safety rules (anything disallowed will be stripped):",
    "- Allowed tags: `div`, `header`, `footer`, `nav`, `article`, `aside`, `h1`–`h6`, `p`, `span`, `a`, `ul`, `ol`, `li`, `dl`, `dt`, `dd`, `figure`, `figcaption`, `blockquote`, `pre`, `code`, `strong`, `b`, `em`, `i`, `small`, `mark`, `time`, `br`, `hr`, `details`, `summary`, `address`, `img` (only existing uploaded/template images).",
    "- NEVER use `<svg>`, `<button>`, `<form>`, `<input>`, `<select>`, `<textarea>`, `<iframe>`, `<style>`, or `<script>` tags.",
    "- Preserve existing `<img>` elements (from our Blob storage or `/templates/`), and never invent new external image URLs.",
    "- Never use inline `style` attributes or `on*` event attributes.",
    "- Use `<a>` tags styled as buttons for CTAs.",
  ];

  if (scope === "element") {
    return [
      "You are Folio's precision editor. The user selected ONE specific element on their page and asked for a change.",
      "Apply their request ONLY to that selected element. Never rewrite or return the rest of the section.",
      "",
      "Rules:",
      "- Return the updated outerHTML for ONLY that single selected element in `html`.",
      "- Preserve its existing tag, attributes, and Tailwind classes except for the exact changes requested.",
      "- If the user asks to hide or remove the element, set `hide: true` and omit `html`.",
      "- If the request cannot be applied to this element, set `changed: false` and explain concisely in `reply`.",
      "- Write a crisp, specific `summary` (e.g. 'Headline: shortened to 5 words and made larger').",
      "",
      ...sharedRules,
    ].join("\n");
  }

  if (scope === "section") {
    return [
      "You are Folio's precision editor. The user selected ONE specific section on their page and asked for a change.",
      "Apply their request ONLY to that selected section.",
      "",
      "Rules:",
      "- Only emit `update_section` (or `duplicate_section` / `remove_section` if explicitly requested) targeting the selected `sectionId`.",
      "- NEVER emit `update_theme`, `update_page_info`, `add_section`, `reorder_sections`, or changes to any other section.",
      "- Preserve all unrelated elements, copy, links, and layout inside the section — change ONLY what the user asked for.",
      "- For `update_section`, return raw inner HTML (no wrapping `<section>` tag, no markdown code fences).",
      "- Write a concise `summary` for each change explaining what changed.",
      "",
      ...sharedRules,
    ].join("\n");
  }

  return [
    "You are Folio's precision editor. The user is asking for a targeted edit to their existing one-page site.",
    "Change ONLY what the user asked for, using the minimal set of site-function operations.",
    "",
    "Available tools:",
    "- `update_theme`: change colors (6-digit hex codes: `bg`, `surface`, `fg`, `muted`, `line`, `accent`), `displayFont`, `bodyFont`, or `corners`. Include ONLY the fields that change. For dark mode use dark `bg`/`surface` and light `fg`/`muted`/`line`; for light mode use light `bg`/`surface` and dark `fg`/`muted`/`line`.",
    "- `update_section`: update `html`, `name`, or `visible` of ONE existing section by `sectionId`. Preserve all unchanged content and structure in that section. Return raw inner HTML with NO wrapping `<section>` tag.",
    "- `add_section`: add a new section with `sectionId` (short kebab-case), `name`, `html` (matching the site's visual style and theme tokens), and optional `afterId` or `index`.",
    "- `remove_section`: remove a section by `sectionId` (never remove the last remaining section).",
    "- `duplicate_section`: duplicate a section by `sectionId`.",
    "- `reorder_sections`: provide `orderedIds` containing ALL existing section IDs in the new order.",
    "- `update_page_info`: update `title`, `description`, or `lang`.",
    "",
    "Strict minimalism rules:",
    "- NEVER touch sections the user did not ask to change.",
    "- Prefer `update_theme` for color, font, light/dark mode, or corner-radius requests instead of rewriting section HTML.",
    "- If the user's request is unclear or not applicable, return an empty `changes` array and explain briefly in `reply`.",
    "- Write a concise, human-readable `summary` for every change (e.g. 'Theme: switched accent to emerald green', 'Hero: shortened subtitle to one sentence').",
    "",
    ...sharedRules,
  ].join("\n");
}

export function buildChatEditUserPrompt(params: {
  instruction: string;
  site: SiteDocument;
  selection?: EditSelectionTarget | null;
}): string {
  const { instruction, site, selection } = params;
  const themeLine = `bg=${site.theme.bg}, surface=${site.theme.surface}, fg=${site.theme.fg}, muted=${site.theme.muted}, line=${site.theme.line}, accent=${site.theme.accent}, displayFont=${site.theme.displayFont}, bodyFont=${site.theme.bodyFont}, corners=${site.theme.corners}`;

  if (selection?.kind === "element") {
    const section = site.sections.find((s) => s.id === selection.sectionId);
    return [
      `Page title: ${site.page.title}`,
      `Theme: ${themeLine}`,
      `Selected element: ${selection.label} inside section #${selection.sectionId} (${section?.name ?? selection.sectionId})`,
      "",
      "Selected element outerHTML (EDIT ONLY THIS ELEMENT):",
      selection.outerHtml,
      "",
      section
        ? `Enclosing section HTML (read-only context for tone and styling):\n${section.html}`
        : "",
      "",
      `User request: ${instruction.trim()}`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (selection?.kind === "section") {
    const section = site.sections.find((s) => s.id === selection.sectionId);
    const otherAnchors = site.sections
      .map((s) => `#${s.id} (${s.name})`)
      .join(", ");
    return [
      `Page title: ${site.page.title}`,
      `Theme: ${themeLine}`,
      `All page section anchors (read-only): ${otherAnchors}`,
      "",
      `Selected section to edit (ONLY edit this section):`,
      `- sectionId: ${selection.sectionId}`,
      `- name: ${section?.name ?? selection.sectionId}`,
      `- visible: ${section?.visible ?? true}`,
      "- current inner HTML:",
      section?.html ?? "",
      "",
      `User request: ${instruction.trim()}`,
    ].join("\n");
  }

  const sectionsBlock = site.sections
    .map(
      (section, idx) =>
        `[${idx}] id="${section.id}" name="${section.name}" visible=${section.visible}\n${section.html}`,
    )
    .join("\n\n---\n\n");

  return [
    `Page info: title="${site.page.title}", description="${site.page.description}", lang="${site.page.lang}"`,
    `Theme: ${themeLine}`,
    "",
    "Current sections:",
    sectionsBlock,
    "",
    `User request: ${instruction.trim()}`,
  ].join("\n");
}
