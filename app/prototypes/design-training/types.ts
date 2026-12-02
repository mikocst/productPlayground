// Single source of truth for Design Training's unions and entities. No React here.

export const CHALLENGE_MODES = ["design", "strategy"] as const;
export type ChallengeMode = (typeof CHALLENGE_MODES)[number];

/** Structural traits shared by fundamentals, domains, personas and frictions. Matching is tag intersection. */
export const STRUCTURAL_TAGS = [
  "transactional",
  "data_dense",
  "content",
  "creation",
  "collaboration",
  "communication",
  "onboarding",
  "navigation",
  "forms",
  "high_stakes",
  "time_pressure",
  "mobile",
  "physical_world",
  "marketplace",
  "regulated",
  "learning",
  "social",
  "discovery",
  "monetization",
  "growth",
  "enterprise",
  "public_service",
  "trust",
  "personalization",
  "children",
  "adult_only",
  "low_connectivity",
  "accessibility",
] as const;
export type StructuralTag = (typeof STRUCTURAL_TAGS)[number];

export type FrictionKind = "edge_case" | "banned_pattern";

export type Fundamental = {
  id: string;
  name: string;
  /** What practicing it asks of you, in one line. */
  focus: string;
  modes: ChallengeMode[];
  tags: StructuralTag[];
};

export type Domain = {
  id: string;
  name: string;
  /** The product scenario, phrased to follow "Design…" or "Set the strategy for…". */
  scenario: string;
  tags: StructuralTag[];
};

export type Persona = {
  id: string;
  name: string;
  description: string;
  tags: StructuralTag[];
  /** Never paired with a domain carrying any of these tags. */
  excludedTags: StructuralTag[];
};

export type Friction = {
  id: string;
  kind: FrictionKind;
  text: string;
  modes: ChallengeMode[];
  tags: StructuralTag[];
};

export type ChallengeCard = {
  /** Seed and mode together reproduce the card. */
  seed: number;
  mode: ChallengeMode;
  fundamental: Fundamental;
  domain: Domain;
  persona: Persona;
  edgeCase: Friction;
  bannedPattern: Friction;
};

export type PracticeLogEntry = {
  fundamentalId: string;
  mode: ChallengeMode;
  /** Epoch milliseconds. */
  completedAt: number;
};
