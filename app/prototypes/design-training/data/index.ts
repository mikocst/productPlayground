import type { Dataset } from "../assemble";
import { DOMAINS } from "./domains";
import { FRICTIONS } from "./frictions";
import { FUNDAMENTALS } from "./fundamentals";
import { PERSONAS } from "./personas";

export const DATASET: Dataset = { fundamentals: FUNDAMENTALS, domains: DOMAINS, personas: PERSONAS, frictions: FRICTIONS };

export const FUNDAMENTAL_IDS: ReadonlySet<string> = new Set(FUNDAMENTALS.map((f) => f.id));
