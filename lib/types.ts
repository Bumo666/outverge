export type Lang = "zh" | "en";
export type Region = "global" | "china" | "uk" | "switzerland" | "france" | "united-states";
export type A11yMode = "default" | "large-text" | "high-contrast";
export type Leading = "standard" | "relaxed";
export type Tone = "default" | "warm";
export type Category = "opportunity" | "cross_disciplinary" | "pure_curiosity" | "humanities_design";
export type Mood = "opportunity" | "cross" | "curiosity" | "humanities" | "any";
export type ViewId = "today" | "letter" | "explore" | "paths" | "records" | "privacy";
export type PoolId = "starter" | "advanced";
export type SourceRole = "direct_case" | "similar_case" | "mechanism" | "site_exercise";

export type Localized = { zh: string; en: string };

export type Source = {
  url: string;
  source_name: string;
  source_language: string;
  access_status: string;
  where_to_look_first?: Localized;
  region_scope: string;
  verified_date?: string;
  verification_note?: string;
  low_bandwidth_fallback?: Localized;
  role?: string;
  source_role?: SourceRole | string;
  semantic_role?: string;
  source_role_label?: Localized;
  role_note?: Localized;
  scope_note?: Localized;
  country_or_system?: string;
};

export type RegionVariant = {
  zh: { label: string; steps: string[] };
  en: { label: string; steps: string[] };
};

export type Practice = {
  quick_3min: Localized;
  deep_15min: Localized;
  region_variants?: Record<string, RegionVariant>;
};

export type Card = {
  order: number;
  concept_id: string;
  card_id: string;
  category: Category;
  has_practice: boolean;
  non_stem_friendly: boolean;
  question: Localized;
  why_worth_looking: Localized;
  search_terms?: { zh: string[]; en: string[] };
  practice?: Practice;
  caveat: Localized;
  sources: Source[];
  pool?: PoolId;
  starter_rotation_rank?: number | null;
  one_step_earlier?: Localized;
  scope_note?: Localized;
  question_note?: Localized;
  related_path_id?: string;
  open_angles?: { id: string; label: Localized; prompt: Localized }[];
  default_first_card?: boolean;
  rehab_gait_prosthesis_or_coding?: boolean;
};

export type PathNight = {
  night: number;
  mobile_doable: boolean;
  title: Localized;
  steps: { zh: string[]; en: string[] };
  desktop_optional_note?: Localized;
};

export type TeachingPath = {
  path_id: string;
  status: string;
  status_notice: Localized;
  domain: string;
  title: Localized;
  first_screen_summary: {
    zh: {
      what_tonight: string;
      tools: string;
      duration: string;
      deliverable: string;
      how_to_know_right: string;
    };
    en: {
      what_tonight: string;
      tools: string;
      duration: string;
      deliverable: string;
      how_to_know_right: string;
    };
  };
  verifiable_example: Record<string, unknown>;
  nights: PathNight[];
  source_urls: string[];
  calculation_assumption?: {
    title: Localized;
    points: Localized[];
  };
  phone_only_check?: {
    all_core_steps_phone_only: boolean;
    tools: Localized;
    note?: Localized;
  };
  audience_feedback_step?: {
    who: Localized;
    questions: Localized[];
  };
  second_revision_step?: Localized;
};

export type ExploreEvent = {
  id: string;
  label: Localized;
  unfamiliar_direction: Localized;
  real_case: {
    zh: {
      url: string;
      title: Localized;
      source_role: string;
      role_note: Localized;
      country_or_system: string;
    };
    en: {
      url: string;
      title: Localized;
      source_role: string;
      role_note: Localized;
      country_or_system: string;
    };
  };
  searchable_terms: { zh: string[]; en: string[] };
  micro_experience: Localized;
  related_card_ids: string[];
};

export type RegionOption = {
  id: Region;
  label: Localized;
  description: Localized;
};

export type ContentPack = {
  schema_version: string;
  verified_date: string;
  summary_counts: Record<string, number | string>;
  pool_design: {
    pools: {
      starter: { card_ids: string[]; count: number };
      advanced: { card_ids: string[]; count: number };
    };
    default_first_card_id: string;
  };
  source_role_vocabulary: Record<string, Localized>;
  region_options: RegionOption[];
  explore_other_regions: { label: Localized; behavior?: Localized };
  cards: Card[];
  non_stem_route: {
    route_id: string;
    theme: Localized;
    core_promise: Localized;
    branches: {
      id: string;
      title: Localized;
      what_you_actually_do: Localized;
      search_terms: { zh: string[]; en: string[] };
      sources: Source[];
    }[];
  };
  paths: TeachingPath[];
  explore_v41: {
    id: string;
    prompt_title: Localized;
    intro: Localized;
    anti_test_notice: Localized;
    events: ExploreEvent[];
    surprise_entry: {
      id: string;
      label: Localized;
      cycle_card_ids: string[];
    };
  };
  micro_experience?: {
    abilities: { verified_case: { zh: { url: string }; en: { url: string } } }[];
  };
};

export type PracticeLog = Record<string, { at: string }>;
export type RevisitLog = Record<string, { at: string }>;

export type PrivateNote = {
  id: string;
  text: string;
  updatedAt: string;
  cardId?: string | null;
};

export type UserState = {
  notes: PrivateNote[];
  practice: PracticeLog;
  revisit: RevisitLog;
  pathProgress: Record<string, string[]>;
  mood: Mood | null;
  lastCardId: string | null;
  seenFirstVisit: boolean;
  advancedPool: boolean;
  archivedLegacy: string[];
  archivedTimes: PracticeLog;
};

export const DEFAULT_FIRST_CARD_ID = "v41-humanities-museum-label";
export const STORAGE_PREFIX = "outverge.v4.";
export const LEGACY_PREFIX = "outverge.";
