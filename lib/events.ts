/**
 * Single source of truth for every analytics event in Folio.
 *
 * Nothing should send an event by typing its name elsewhere. The browser and
 * server helpers are typed against `EventMap`, so an unknown event name or a
 * missing/mistyped property is a compile-time error.
 */

export type Environment = "dev" | "prod";

export type TemplateId = "portfolio" | "landing" | "link";
export type PlanId = "free" | "pro";
export type ModelVariant = "fast" | "strong";

/** What a single hand edit in the editor changed. */
export type HandEditKind =
  | "text"
  | "text_style"
  | "link"
  | "image"
  | "element_hide"
  | "element_show"
  | "section_move"
  | "section_hide"
  | "section_show"
  | "section_duplicate"
  | "section_delete"
  | "theme_accent"
  | "theme_fonts"
  | "theme_corners"
  | "theme_mode"
  | "undo";

export type AiEditKind = "ai_chat";

export type SiteEditKind = HandEditKind | AiEditKind;

export type EventMap = {
  // Funnel: prompt_submitted -> signed_up -> site_generated -> site_edited -> site_published
  prompt_submitted: {
    source: "prompt" | "example" | "resume";
    prompt_length: number;
    template: TemplateId | null;
  };
  signed_up: {
    method: "email" | "oauth";
    provider?: string;
    has_prompt: boolean;
  };
  site_generated: {
    site_id: string;
    model: string;
    template: TemplateId | null;
    input_type: "prompt" | "resume";
    section_count: number;
    duration_ms: number;
    is_team_site: boolean;
    experiment_variant?: ModelVariant;
  };
  site_edited: {
    site_id: string;
    edit_type: "hand" | "ai";
    edit_kind: SiteEditKind;
    section_count: number;
  };
  site_published: {
    site_id: string;
    is_first_publish: boolean;
    plan: PlanId;
    is_team_site: boolean;
  };

  // Also tracked
  ai_edit_applied: {
    site_id: string;
    model: string;
    sections_changed: number;
    credits_remaining: number;
    duration_ms: number;
  };
  site_viewed: {
    site_id: string;
    slug: string;
    source: string | null;
    referrer: string | null;
  };
  paywall_shown: {
    reason: "ai_edit_limit" | "pro_feature";
    plan: PlanId;
    ai_edits_used?: number;
    ai_edits_limit?: number;
  };
  checkout_started: {
    plan: PlanId;
    interval: "monthly";
    source: "paywall" | "settings" | "pricing";
  };
  subscription_started: {
    plan: PlanId;
    interval: "monthly";
    checkout_id?: string;
  };
};

export type EventName = keyof EventMap;

export type BaseEventProperties = {
  environment: Environment;
  simulated: boolean;
};

/** Properties supplied by callers for a specific event (no base properties). */
export type EventPayload<K extends EventName> = EventMap[K];

/** Full event properties, including the required base properties. */
export type EventProperties<K extends EventName> = EventMap[K] & BaseEventProperties;

export type AnalyticsEvent<K extends EventName = EventName> = {
  event: K;
  properties: EventProperties<K>;
};

export const EVENT_NAMES = [
  "prompt_submitted",
  "signed_up",
  "site_generated",
  "site_edited",
  "site_published",
  "ai_edit_applied",
  "site_viewed",
  "paywall_shown",
  "checkout_started",
  "subscription_started",
] as const satisfies readonly EventName[];

export function getEnvironment(): Environment {
  return process.env.NODE_ENV === "production" ? "prod" : "dev";
}

export function getBaseProperties(simulated = false): BaseEventProperties {
  return {
    environment: getEnvironment(),
    simulated,
  };
}
