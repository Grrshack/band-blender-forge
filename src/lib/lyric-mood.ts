// Mood picker, "Surprise me" and "Suggest next line" for Lyric Forge.
// Everything here is local except the generation itself, which uses the user's own key.

export const MOODS = [
  {
    id: "hopeful",
    label: "Hopeful",
    note: "lift at the end, light images, a sense that things can turn",
  },
  {
    id: "bittersweet",
    label: "Bittersweet",
    note: "warmth and loss in the same line; no neat resolution",
  },
  { id: "tender", label: "Tender", note: "soft, close and personal; quiet words, small details" },
  { id: "defiant", label: "Defiant", note: "direct, short lines; a refusal to back down" },
  { id: "dark", label: "Dark", note: "heavy, night-toned images; unsettling but controlled" },
  { id: "playful", label: "Playful", note: "wordplay, bounce and a grin; never mean-spirited" },
  {
    id: "nostalgic",
    label: "Nostalgic",
    note: "looking back; specific old places, objects and seasons",
  },
  { id: "dreamy", label: "Dreamy", note: "drifting, sensory and weightless; blurred edges" },
  {
    id: "romantic",
    label: "Romantic",
    note: "longing and closeness; concrete moments with one person",
  },
  {
    id: "angry",
    label: "Angry",
    note: "hard consonants, clipped rhythm, frustration with a target",
  },
  { id: "peaceful", label: "Peaceful", note: "slow, calm and open; still water and long breaths" },
  { id: "wry", label: "Wry", note: "dry, self-aware and a little ironic; understatement" },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];

const MOOD_IDS: readonly string[] = MOODS.map((m) => m.id);

/** The mood the writer picked, or nothing if it's unknown or blank. */
export function moodFor(id: unknown): (typeof MOODS)[number] | null {
  if (typeof id !== "string" || !MOOD_IDS.includes(id)) return null;
  return MOODS.find((m) => m.id === id) ?? null;
}

/** Concrete situations for "Surprise me". Each is a short scene, not a finished idea. */
export const SCENES = [
  "a night-shift nurse driving home as the sun comes up",
  "a town after the factory closes",
  "two siblings clearing out a parent's kitchen",
  "a busker who keeps playing after the crowd leaves",
  "a long-haul trucker calling home from a rest stop",
  "the last ferry of the season",
  "an old phone with voicemails nobody deleted",
  "a summer job at a seaside arcade",
  "a wedding where the couple is both nervous and sure",
  "a bus route nobody rides anymore",
  "a kid counting stars from a balcony in a city",
  "a lighthouse keeper who hears someone knocking",
  "a farmer's market stall at closing time",
  "a road trip that was supposed to be one night",
  "a dog waiting by a window for someone who isn't coming back",
  "a city rooftop after a storm",
  "a letter that was never sent",
  "a first apartment with boxes still unpacked",
  "a late train, the last carriage, one other passenger",
  "a rainy Sunday in a laundromat",
] as const;

export const HOOK_SEEDS = [
  "Keep the light on",
  "Say it louder",
  "We were never done",
  "Hold on till morning",
  "Everywhere but here",
  "Not yet, not now",
  "Call me when it's over",
  "Dust on the open road",
] as const;

export type Surprise = { mood: MoodId; theme: string; hook: string };

/**
 * Picks a mood, a scene and (sometimes) a hook seed. `rand` returns a number in [0, 1);
 * tests pass a fixed sequence, and the app passes Math.random.
 */
export function surpriseMe(rand: () => number = Math.random): Surprise {
  const pick = <T>(list: readonly T[]): T =>
    list[Math.min(list.length - 1, Math.floor(rand() * list.length))]!;
  return {
    mood: pick(MOODS).id,
    theme: pick(SCENES),
    hook: rand() < 0.5 ? pick(HOOK_SEEDS) : "",
  };
}

/** The lines added to a lyric prompt when a mood is chosen. */
export function moodRules(mood: unknown): string {
  const m = moodFor(mood);
  if (!m) return "";
  return `\nMood: ${m.label.toLowerCase()}. Let the mood shape the images, the rhythm and the ending (${m.note}).`;
}

/** Turns the AI's answer into up to `max` clean, distinct next lines. */
export function cleanNextLines(raw: unknown, max = 3): string[] {
  if (!raw || typeof raw !== "object") return [];
  const list = (raw as { lines?: unknown }).lines;
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== "string") continue;
    const line = item
      .replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "") // drop bullets and numbering
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
    const key = line.toLowerCase();
    if (!line || seen.has(key)) continue;
    seen.add(key);
    out.push(line);
    if (out.length >= max) break;
  }
  return out;
}
