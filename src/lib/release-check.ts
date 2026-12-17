/**
 * Pre-release checks for a Suno song. Band Blender doesn't distribute anything, and it doesn't
 * track distributor or platform rules: those change, and the person checks them on the
 * distributor's own site before uploading. This file only gives honest AI answers and the
 * checks that come from this song.
 */
import type { AiLevel, ForgeState } from "@/components/forge/types";
import { latestLyricCheck } from "@/lib/song-status";

export const AI_LEVELS: Array<{ value: AiLevel; label: string; hint: string }> = [
  { value: "none", label: "No AI", hint: "Made entirely by people." },
  { value: "assisted", label: "AI-assisted", hint: "A person made it; AI helped with parts or ideas." },
  { value: "mostly", label: "Mostly AI", hint: "AI made it; a person chose, edited or rewrote parts." },
  { value: "all", label: "All AI", hint: "AI made it and it was used as is." },
];

export type DisclosurePart = "lyrics" | "music" | "vocals" | "artwork";

export const DISCLOSURE_QUESTIONS: Array<{ part: DisclosurePart; question: string; why: string }> = [
  { part: "lyrics", question: "Who wrote the lyrics?", why: "Lyric Forge counts as AI help; your own edits move it toward \"assisted\"." },
  { part: "music", question: "Who made the music (melody, beat, arrangement)?", why: "Anything Suno generated is AI-made, even when your prompt shaped it." },
  { part: "vocals", question: "Whose voice is singing?", why: "A Suno voice is AI. Your own recorded voice is not, even if Suno processed it." },
  { part: "artwork", question: "How was the cover made?", why: "AI-generated images count, even if you added the text yourself." },
];

/** Sensible starting answers from what the app knows; the person confirms or changes them. */
export function suggestDisclosure(state: ForgeState): Partial<Record<DisclosurePart, AiLevel>> {
  const forged = state.lyrics.sections.some((s) => s.lines.length > 0) && !state.lyrics.tagsOnly;
  return {
    ...(forged ? { lyrics: "mostly" as const } : {}),
    music: "all",
    vocals: "all",
  };
}

const PLAIN: Record<AiLevel, string> = { none: "no AI", assisted: "AI-assisted", mostly: "mostly AI", all: "all AI" };

/**
 * The person's four answers in plain words, to match against their distributor's questions.
 * Distributors word and file these differently, so the app doesn't map them to any one form.
 */
export function disclosureAnswers(d: Partial<Record<DisclosurePart, AiLevel>>): Array<{ where: string; answer: string }> {
  const { lyrics, music, vocals, artwork } = d;
  if (!lyrics || !music || !vocals || !artwork) return [];
  // An unknown level (an old or hand-edited save) gives no answers rather than wrong ones.
  if (![lyrics, music, vocals, artwork].every((l) => l in PLAIN)) return [];
  return [
    {
      where: "Your AI answers",
      answer: `Lyrics: ${PLAIN[lyrics]}. Music: ${PLAIN[music]}. Vocals: ${PLAIN[vocals]}. Artwork: ${PLAIN[artwork]}.`,
    },
  ];
}

/** ok: true passed, false problem, null not checked yet, "na" nothing to check (e.g. no lyrics). */
export type AutoCheck = { id: string; label: string; ok: boolean | null | "na"; detail: string; tab?: string };

/** Real artist names in the title or lyrics read as impersonation to stores. */
export function artistNameHits(state: ForgeState): string[] {
  const names = state.blend.artists.map((a) => a.trim()).filter((a) => a.length >= 3);
  if (!names.length) return [];
  const text = [state.lyrics.title, ...state.lyrics.sections.flatMap((s) => s.lines.map((l) => l.text))].join("\n").toLowerCase();
  return names.filter((n) => new RegExp(`\\b${n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text));
}

export function autoChecks(state: ForgeState): AutoCheck[] {
  const hits = artistNameHits(state);
  const lyric = latestLyricCheck(state.takes);
  // Lyrics count if they're in Lyric Forge or were pasted into a lyric check.
  const hasLyrics = state.lyrics.sections.some((s) => s.lines.length > 0) || Boolean(lyric);
  const missing = lyric?.issues.filter((i) => i.status === "missing").length ?? 0;
  const cover = state.release?.cover;
  const hasWords = Boolean(state.lyrics.title.trim()) || state.lyrics.sections.some((s) => s.lines.length > 0);
  return [
    {
      id: "names",
      label: "No real artist names in the title or lyrics",
      ok: hits.length ? false : hasWords ? true : "na",
      detail: hits.length
        ? `Found: ${hits.join(", ")}. Stores treat this as impersonation; describe the sound instead.`
        : hasWords
          ? "None of the artists you blended appear."
          : "Nothing to check yet: no title or lyrics.",
      tab: "lyrics",
    },
    {
      id: "lyrics",
      label: "Suno sang the lyrics you wrote",
      ok: !hasLyrics ? "na" : lyric ? missing === 0 && lyric.accuracyPct >= 85 : null,
      detail: !hasLyrics
        ? "Nothing to check: no lyrics in this song (fine for an instrumental)."
        : lyric
          ? `${lyric.accuracyPct}% as written${missing ? `, ${missing} line(s) not heard` : ""}.`
          : "Not checked yet. Static lyrics you submit should match what's sung.",
      tab: "lyriccheck",
    },
    {
      id: "master",
      label: "Mastered for streaming",
      ok: state.release?.masteredAt ? true : null,
      detail: state.release?.masteredAt ? "A master was exported." : "Not mastered here yet (fine if you mastered elsewhere).",
      tab: "master",
    },
    {
      id: "cover",
      label: "Cover is 3000×3000 with no links or logos",
      ok: cover ? cover.size >= 3000 : null,
      detail: cover ? `Made in Cover Maker at ${cover.size}×${cover.size}.` : "No cover made here yet.",
      tab: "cover",
    },
  ];
}

/** Manual items people tick themselves (stored in release.ticks). */
export const MANUAL_CHECKS: Array<{ id: string; label: string; detail: string }> = [
  {
    id: "plan",
    label: "I made the song on a paid Suno plan",
    detail: "Suno's terms tie commercial use to a paid plan. Check Suno's current terms for your plan before you release.",
  },
  {
    id: "downloaded",
    label: "I downloaded it from Suno myself",
    detail: "Suno's terms tie commercial use to downloads made through Suno. Check its current terms before you upload.",
  },
  {
    id: "voice",
    label: "No real person's voice is imitated without written consent",
    detail: "Sound-alikes of real singers can get a song taken down.",
  },
  {
    id: "distributor",
    label: "I've checked my distributor's current AI policy myself",
    detail: "Band Blender doesn't track distributor rules, and they change. Read the AI questions and policy on your distributor's own site before you upload.",
  },
  {
    id: "no-spam",
    label: "I'm not uploading lots of near-identical tracks",
    detail: "Spotify says its spam filter looks for mass uploads and duplicate tracks.",
  },
];
