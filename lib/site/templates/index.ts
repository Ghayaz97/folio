import type { SiteDocument } from "../types";
import { createLinkInBioTemplate } from "./link-in-bio";
import { createPortfolioTemplate } from "./portfolio";
import { createProductTemplate } from "./product";

export type TemplateId = "portfolio" | "product" | "link-in-bio";

export type SiteTemplate = {
  readonly id: TemplateId;
  readonly name: string;
  readonly category: string;
  readonly tagline: string;
  readonly description: string;
  readonly previewImage: string;
  readonly create: () => SiteDocument;
};

export const SITE_TEMPLATES: readonly SiteTemplate[] = [
  {
    id: "portfolio",
    name: "Monograph Portfolio",
    category: "Portfolio",
    tagline: "Dark gallery monograph with technical project plates",
    description:
      "Built for designers, architects, and creative studios. Features a split hero, practice figures, alternating project plates with specs, studio bio, press ledger, and commission inquiry.",
    previewImage: "/templates/portfolio/hero-cloister.jpg",
    create: createPortfolioTemplate,
  },
  {
    id: "product",
    name: "Hardware Launch",
    category: "Landing page",
    tagline: "Warm catalog page with dark spec blueprint and editions",
    description:
      "Built for physical products, small-batch goods, and indie launches. Includes an announcement bar, split hero, workshop story, dark spec blueprint, 3-tier editions, reviews, and zero-JS FAQ.",
    previewImage: "/templates/product/hero-timer.jpg",
    create: createProductTemplate,
  },
  {
    id: "link-in-bio",
    name: "Pocket Zine Bio",
    category: "Link page",
    tagline: "Phone-first bento link page with featured drop and menu",
    description:
      "Built for creators, shops, and pop-ups. Combines a sticky jump bar, profile header, featured drop card, 2-column photo bento, link stack, menu receipt, workshops, and map card.",
    previewImage: "/templates/link-in-bio/bento-sourdough.jpg",
    create: createLinkInBioTemplate,
  },
];

const TEMPLATE_BY_ID: Record<TemplateId, SiteTemplate> = {
  portfolio: SITE_TEMPLATES[0],
  product: SITE_TEMPLATES[1],
  "link-in-bio": SITE_TEMPLATES[2],
};

export function isTemplateId(value: unknown): value is TemplateId {
  return (
    value === "portfolio" || value === "product" || value === "link-in-bio"
  );
}

export function getSiteTemplate(id: TemplateId): SiteTemplate {
  return TEMPLATE_BY_ID[id];
}

export type EventTemplateId = "portfolio" | "landing" | "link";

export function isEventTemplateId(value: unknown): value is EventTemplateId {
  return value === "portfolio" || value === "landing" || value === "link";
}

export function resolveEventTemplateId(id: EventTemplateId): TemplateId {
  if (id === "landing") return "product";
  if (id === "link") return "link-in-bio";
  return "portfolio";
}

export function getSiteTemplateByEventId(id: EventTemplateId): SiteTemplate {
  return TEMPLATE_BY_ID[resolveEventTemplateId(id)];
}

export function createSiteFromTemplate(id: TemplateId): SiteDocument {
  return TEMPLATE_BY_ID[id].create();
}

export {
  createPortfolioTemplate,
  createProductTemplate,
  createLinkInBioTemplate,
};
