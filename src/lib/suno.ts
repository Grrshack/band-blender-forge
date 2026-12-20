/**
 * Suno-specific rules, kept pure (no DOM, no React, no network) so they run on
 * the server, in the browser and in plain-node tests.
 *
 * Limits come from third-party measurements of Suno's fields (style 1,000,
 * exclude 1,000, lyrics 5,000, title 100). Suno can change them; this is the
 * one place to update.
 */

export const SUNO_LIMITS = { style: 1000, exclude: 1000, lyrics: 5000, title: 100 } as const;

/** Keep the style prompt a little under the hard cap so edits have headroom. */
export const STYLE_TARGET = 900;

/**
 * Suno's v6 models (launched Sept 2026): v6-mini for everyone, v6 and v6-wild on Pro/Premier
 * plans. There is no "v6 Pro" model; "Pro" is a subscription plan.
 */
export type SunoVersion = "mini" | "v6" | "wild";

/** Per-version style tag character targets. Suno's box takes 1,000; these aim a little under it.
 * - mini: the free, lighter model; keeps a tighter prompt
 * - v6:   flagship; full detail (players, voice, arc, finish) fits and helps
 * - wild: less predictable by design; enough detail to anchor the genre, room left for surprise
 * Raised in the Dec 2026 prompt update. The app used to aim lower (v6 700), which made briefs thin.
 */
export const STYLE_TARGET_FOR_VERSION: Record<SunoVersion, number> = {
  mini: 400,
  v6: 900,
  wild: 750,
};

/** Human-readable labels for the version selector. */
/** Key order is the display order: the flagship first, then the free and experimental models. */
export const SUNO_VERSION_LABELS: Record<SunoVersion, string> = {
  v6: "v6",
  mini: "v6-mini",
  wild: "v6-wild",
};

/** Full names used in prompts and exports. */
export const SUNO_VERSION_NAMES: Record<SunoVersion, string> = {
  mini: "Suno v6-mini",
  v6: "Suno v6",
  wild: "Suno v6-wild",
};

/** Accepts saved or AI-supplied values; maps the retired "pro" option to v6. */
export function normalizeSunoVersion(raw: unknown): SunoVersion {
  if (raw === "mini" || raw === "v6" || raw === "wild") return raw;
  return raw === "pro" ? "v6" : "mini";
}

type Json = Record<string, unknown>;

/* ------------------------------------------------------------------ */
/* Artist-name detection & scrubbing                                   */
/* ------------------------------------------------------------------ */

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Strips diacritics one UTF-16 unit at a time, so indices stay aligned with the original. */
function fold(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    const d = c.normalize("NFD");
    out += d.length > 1 && /[\u0300-\u036f]/.test(d.slice(1)) ? d[0]! : c;
  }
  return out;
}

const LEAD_INS =
  "in the style of|sounds? like|reminiscent of|inspired by|in the vein of|similar to|a la";
const SUFFIX = "(?:['’]s|-(?:style|esque|like|inspired|influenced))?";

function nameTokens(name: string): string[] {
  return fold(name)
    .toLowerCase()
    .replace(/&/g, " and ")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Regex sources (for the folded text) that match one artist name, with and without "The". */
function nameSources(rawName: string): { source: string; flags: string }[] {
  const name = rawName.trim();
  const tokens = nameTokens(name);
  if (!name || tokens.length === 0) return [];

  const L = "(?<![A-Za-z0-9])";
  const R = "(?![A-Za-z0-9])";

  // Short single words ("Air", "Yes", "Rush", "Cake") are also ordinary English, so
  // only flag the exact casing the user typed — "airy vocals" must not trip "Air".
  if (tokens.length === 1 && tokens[0]!.length < 5) {
    return [{ source: `${L}${escapeRe(fold(name))}${SUFFIX}${R}`, flags: "g" }];
  }

  const build = (t: string[]) =>
    `${L}${t.map((x) => (x === "and" ? "(?:and|&)" : escapeRe(x))).join("[^a-z0-9]+")}${SUFFIX}${R}`;
  const out = [{ source: build(tokens), flags: "gi" }];
  if (tokens[0] === "the" && tokens.length > 1) {
    out.push({ source: build(tokens.slice(1)), flags: "gi" });
  }
  return out;
}

// "in the style of Some Artist" — the capitalised run after the lead-in is treated as a name.
const GENERIC_LEAD =
  "(?:[Ii]n the style of|[Ss]ounds? like|[Rr]eminiscent of|[Ii]n the vein of|[Àà] la)\\s+";
const GENERIC_NAME = "(?:[A-ZÀ-Ý][\\w'’.&-]*(?:[ \\t]+|(?=[,;.)]|$))){1,4}";

type Range = [number, number];

function findRanges(text: string, names: string[]): Range[] {
  const folded = fold(text);
  const ranges: Range[] = [];

  for (const n of names) {
    for (const { source, flags } of nameSources(n)) {
      // swallow a lead-in directly in front of the name ("inspired by X", "à la X")
      const re = new RegExp(`(?:(?:${LEAD_INS})\\s+)?${source}`, flags);
      for (const m of folded.matchAll(re)) ranges.push([m.index!, m.index! + m[0].length]);
    }
  }

  const generic = new RegExp(`${GENERIC_LEAD}${GENERIC_NAME}`, "g");
  for (const m of folded.matchAll(generic)) {
    ranges.push([m.index!, m.index! + m[0].replace(/\s+$/, "").length]);
  }

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Range[] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  return merged;
}

/** Returns the offending snippets (empty array = clean). */
export function findStyleLeaks(text: string, names: string[]): string[] {
  if (!text) return [];
  const hits = findRanges(text, names).map(([a, b]) => text.slice(a, b).trim());
  return [...new Set(hits)];
}

function tidy(s: string): string {
  let out = s
    .replace(
      /\b(?:in the style of|sounds? like|reminiscent of|inspired by|in the vein of|similar to|[àa] la)\s*(?=,|;|$)/gi,
      "",
    )
    .replace(/\s+/g, " ")
    .replace(/\s+([,;.])/g, "$1")
    .replace(/([,;]\s*){2,}/g, ", ")
    .replace(/^[\s,;:-]+|[\s,;:-]+$/g, "");
  out = out
    .replace(/\(\s*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return out;
}

export function scrubArtistNames(
  text: string,
  names: string[],
): { text: string; removed: string[] } {
  const ranges = findRanges(text, names);
  if (!ranges.length) return { text, removed: [] };
  const removed = ranges.map(([a, b]) => text.slice(a, b).trim());
  let out = text;
  for (const [a, b] of [...ranges].reverse()) out = out.slice(0, a) + " " + out.slice(b);
  return { text: tidy(out), removed: [...new Set(removed)] };
}

/** Cuts at the last comma that keeps the text within `max`, so no tag is sliced in half. */
export function fitToLimit(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  // Sentences (a Studio Brief) cut best at a full stop; tag lists at a comma.
  const stop = cut.lastIndexOf(". ");
  if (stop > max * 0.5) return cut.slice(0, stop + 1).trim();
  const comma = cut.lastIndexOf(",");
  return (comma > max * 0.5 ? cut.slice(0, comma) : cut).trim();
}

/* ------------------------------------------------------------------ */
/* Blend result enforcement                                            */
/* ------------------------------------------------------------------ */

const STYLE_KEYS = [
  "genre",
  "tempo",
  "instrumentation",
  "vocals",
  "mood",
  "styleTag",
  "styleBrief",
  "styleAlt",
  "styleShort",
  "excludeStyles",
] as const;
const VOCAL_KEYS = ["voice", "delivery", "harmonies", "effects"] as const;

/** Every field that ends up in a Suno style/vocal/exclude box. `reconciliation` is deliberately absent. */
function mapStyleFields(blend: Json, fn: (text: string, key: string) => string): Json {
  const out: Json = { ...blend };
  for (const k of STYLE_KEYS) {
    if (typeof out[k] === "string") out[k] = fn(out[k] as string, k);
  }
  // Studio Brief parts are shown on screen and joined into the style, so they get the same checks.
  const bp = out["styleBriefParts"];
  if (bp && typeof bp === "object") {
    const next: Json = { ...(bp as Json) };
    for (const k of Object.keys(next)) {
      if (typeof next[k] === "string") next[k] = fn(next[k] as string, `styleBriefParts.${k}`);
    }
    out["styleBriefParts"] = next;
  }
  const vp = out["vocalPrompt"];
  if (vp && typeof vp === "object") {
    const next: Json = { ...(vp as Json) };
    for (const k of VOCAL_KEYS) {
      if (typeof next[k] === "string") next[k] = fn(next[k] as string, `vocalPrompt.${k}`);
    }
    out["vocalPrompt"] = next;
  }
  return out;
}

export function blendLeaks(blend: Json, names: string[]): string[] {
  const found: string[] = [];
  mapStyleFields(blend, (t) => {
    found.push(...findStyleLeaks(t, names));
    return t;
  });
  return [...new Set(found)];
}

export function scrubBlend(blend: Json, names: string[]): { blend: Json; removed: string[] } {
  const removed: string[] = [];
  const out = mapStyleFields(blend, (t, key) => {
    const r = scrubArtistNames(t, names);
    removed.push(...r.removed);
    if (key === "styleTag" || key === "styleBrief" || key === "styleAlt") return fitToLimit(r.text, SUNO_LIMITS.style);
    if (key === "styleShort") return fitToLimit(r.text, SHORT_STYLE_MAX);
    if (key === "excludeStyles") return fitToLimit(r.text, SUNO_LIMITS.exclude);
    return r.text;
  });
  return { blend: out, removed: [...new Set(removed)] };
}

/**
 * Guarantees the style fields carry no artist names. If the model leaked any, it is
 * asked once to rewrite; whatever survives is stripped in code. `styleWarnings`
 * lists anything that had to be stripped so the UI can say so.
 */
export async function enforceNoArtistNames(
  blend: Json,
  names: string[],
  reask: (feedback: string) => Promise<Json>,
): Promise<Json> {
  let current = blend;
  const leaks = blendLeaks(current, names);
  if (leaks.length) {
    try {
      const again = await reask(
        `Your previous answer put these in a style field: ${leaks.map((l) => `"${l}"`).join(", ")}. ` +
          `Style fields must contain zero real artist, band, producer, label or song names. ` +
          `Rewrite the complete JSON, describing the sound only (genre, tempo, instruments, vocal traits, production).`,
      );
      if (again && typeof again === "object") current = again;
    } catch {
      /* fall through: scrub the original */
    }
  }
  const { blend: clean, removed } = scrubBlend(current, names);
  return removed.length ? { ...clean, styleWarnings: removed } : clean;
}

/* ------------------------------------------------------------------ */
/* Suno-format text                                                    */
/* ------------------------------------------------------------------ */

/** Who sings a section: shown in its tag ([Verse 2 | Female Vocal]). "both" is a duet section. */
export type Singer = "male" | "female" | "both";
export const SINGER_TAGS: Record<Singer, string> = { male: "Male Vocal", female: "Female Vocal", both: "Duet" };

export type SunoSection = { tag: string; cue?: string | undefined; singer?: Singer | undefined; lines: { text: string }[] };

/** The Short style in the length test: 4–7 descriptors, about 250 characters. */
export const SHORT_STYLE_MAX = 300;

const bracket = (s: string) => {
  const inner = s
    .trim()
    .replace(/^\[+|\]+$/g, "")
    .trim();
  return inner ? `[${inner}]` : "";
};

/** A cue as tag parts: "belted, full band" → ["Belted", "Full band"]. */
export function cueParts(cue: string | undefined): string[] {
  const seen = new Set<string>();
  return (cue ?? "")
    .replace(/[[\]]/g, "")
    .split(/[,|;]/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .filter((p) => (seen.has(p.toLowerCase()) ? false : (seen.add(p.toLowerCase()), true)))
    .slice(0, 4);
}

/**
 * A section's tag with its singer and cue inside it, pipe-separated, which Suno holds to better
 * than a separate cue line: [Chorus | Female Vocal | Belted | Full band].
 */
export function sectionHeader(s: Pick<SunoSection, "tag" | "cue" | "singer">): string {
  const base = bracket(s.tag);
  if (!base) return "";
  const mods = [s.singer ? SINGER_TAGS[s.singer] : "", ...cueParts(s.cue)].filter(Boolean);
  return mods.length ? `${base.slice(0, -1)} | ${mods.join(" | ")}]` : base;
}

/**
 * Suno's lyrics box: each section's tag (with singer and cue inside it), then its lines.
 * `lead` (e.g. "[Female Vocal]") goes on the first line when no section names its own singer.
 */
export function composeSunoLyrics(sections: SunoSection[], opts: { lead?: string | undefined } = {}): string {
  const body = sections
    .map((s) =>
      [sectionHeader(s), ...s.lines.map((l) => l.text)]
        .filter((x) => x !== "")
        .join("\n"),
    )
    .filter(Boolean)
    .join("\n\n");
  const sung = sections.some((s) => s.lines.some((l) => l.text.trim()));
  const lead = opts.lead && sung && !sections.some((s) => s.singer) ? bracket(opts.lead) : "";
  return lead ? `${lead}\n\n${body}` : body;
}

/**
 * The lead-vocal tag for the top of the lyrics: Suno's vocal gender if chosen, otherwise the
 * gender (or duet) in the blend's voice tags. Only gender: performance tags can fight the style.
 */
export function leadVocalTag(voiceTags: string | undefined, gender?: "male" | "female" | undefined): string {
  if (gender) return `[${SINGER_TAGS[gender]}]`;
  const t = (voiceTags ?? "").toLowerCase();
  if (/\bduet\b/.test(t)) return "[Duet]";
  if (/\bfemale vocals?\b/.test(t)) return "[Female Vocal]";
  if (/\bmale vocals?\b/.test(t)) return "[Male Vocal]";
  return "";
}

export type VocalPrompt = {
  voice?: string;
  delivery?: string;
  harmonies?: string;
  effects?: string;
};

/** One comma-separated line suitable for appending to the style box. */
export function vocalString(vp: VocalPrompt | undefined): string {
  if (!vp) return "";
  return [vp.voice, vp.delivery, vp.harmonies, vp.effects]
    .map((x) => (x ?? "").trim())
    .filter((x) => x && !/^none\.?$/i.test(x))
    .join(", ");
}

// ─── Genre targeting ─────────────────────────────────────────────────────────

export type GenreGroup = { label: string; genres: string[] };

export const GENRE_GROUPS: GenreGroup[] = [
  {
    label: "Electronic",
    genres: ["House", "Techno", "Drum & Bass", "Dubstep", "Ambient", "Synthwave", "Trip-hop", "IDM"],
  },
  {
    label: "Hip-hop & R&B",
    genres: ["Hip-hop", "Trap", "Drill", "R&B", "Neo-Soul", "Lo-fi Hip-hop", "Boom Bap"],
  },
  {
    label: "Rock & Metal",
    genres: ["Rock", "Indie Rock", "Alternative", "Metal", "Post-Rock", "Punk", "Grunge", "Shoegaze"],
  },
  {
    label: "Pop",
    genres: ["Pop", "Synth-pop", "Dream Pop", "Art Pop", "Hyperpop", "K-pop"],
  },
  {
    label: "Folk & Country",
    genres: ["Folk", "Indie Folk", "Country", "Americana", "Bluegrass", "Singer-Songwriter"],
  },
  {
    label: "Jazz & Soul",
    genres: ["Jazz", "Soul", "Funk", "Blues", "Gospel", "Nu-Jazz"],
  },
  {
    label: "World & Classical",
    genres: ["Classical", "Orchestral", "Cinematic", "Afrobeat", "Latin", "Reggae", "Bossa Nova"],
  },
];

/** Flat sorted list for autocomplete / search. */
export const ALL_GENRES: string[] = GENRE_GROUPS.flatMap((g) => g.genres).sort();

// ─── Era targeting ────────────────────────────────────────────────────────────

export const ERA_OPTIONS = [
  { value: "pre-70s", label: "Pre-70s", note: "Motown, early rock, jazz, folk" },
  { value: "70s", label: "70s", note: "Funk, disco, prog rock, punk" },
  { value: "80s", label: "80s", note: "New wave, synth-pop, glam, hip-hop roots" },
  { value: "90s", label: "90s", note: "Grunge, R&B, jungle, Britpop" },
  { value: "00s", label: "00s", note: "Post-punk revival, crunk, indie sleaze" },
  { value: "2010s", label: "2010s", note: "Trap, EDM, bedroom pop" },
  { value: "current", label: "Current", note: "2020s production, modern mix conventions" },
] as const;

export type EraValue = (typeof ERA_OPTIONS)[number]["value"];
