// "Write like me": the writer pastes a few of their own songs, the AI describes their habits in a
// short summary, and Lyric Forge follows that summary when it writes or rewrites lyrics.
// Only the summary is kept with the song. The sample lyrics are used once and never saved.

export const VOICE_MIN_SAMPLES = 2;
export const VOICE_MAX_SAMPLES = 5;
export const VOICE_MIN_LINES = 4;
export const VOICE_SAMPLE_MAX_CHARS = 4000;
export const VOICE_TOTAL_MAX_CHARS = 12000;
export const VOICE_PROFILE_MAX_CHARS = 700;

const SEPARATOR = /^\s*-{3,}\s*$/;

/** Splits the pasted box into songs. A line of three or more dashes separates two songs. */
export function splitSamples(text: string): string[] {
  const songs: string[] = [];
  let current: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (SEPARATOR.test(line)) {
      songs.push(current.join("\n"));
      current = [];
    } else {
      current.push(line);
    }
  }
  songs.push(current.join("\n"));
  return songs.map((s) => s.trim()).filter(Boolean);
}

const lineCount = (s: string): number => s.split("\n").filter((l) => l.trim()).length;

export type SampleCheck =
  { ok: true; count: number; chars: number } | { ok: false; message: string };

/** Says whether the songs are enough to learn from, and why not if they aren't. */
export function checkSamples(samples: string[]): SampleCheck {
  const chars = samples.reduce((n, s) => n + s.length, 0);
  if (samples.length < VOICE_MIN_SAMPLES) {
    return {
      ok: false,
      message: `Add at least ${VOICE_MIN_SAMPLES} songs. Separate them with a line of ---.`,
    };
  }
  if (samples.length > VOICE_MAX_SAMPLES) {
    return { ok: false, message: `Use up to ${VOICE_MAX_SAMPLES} songs.` };
  }
  if (samples.some((s) => lineCount(s) < VOICE_MIN_LINES)) {
    return {
      ok: false,
      message: `Each song needs at least ${VOICE_MIN_LINES} lines, so there's a pattern to read.`,
    };
  }
  if (samples.some((s) => s.length > VOICE_SAMPLE_MAX_CHARS)) {
    return { ok: false, message: `Keep each song under ${VOICE_SAMPLE_MAX_CHARS} characters.` };
  }
  if (chars > VOICE_TOTAL_MAX_CHARS) {
    return {
      ok: false,
      message: `The songs together are over ${VOICE_TOTAL_MAX_CHARS} characters. Use fewer or shorter ones.`,
    };
  }
  return { ok: true, count: samples.length, chars };
}

/** Tidies the summary the AI wrote and keeps it within the saved length. */
export function cleanVoiceProfile(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const text = raw.replace(/\s+/g, " ").trim();
  if (text.length <= VOICE_PROFILE_MAX_CHARS) return text;
  const cut = text.slice(0, VOICE_PROFILE_MAX_CHARS);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  return end > 0 ? cut.slice(0, end + 1) : cut.trim();
}

const words = (s: string): string[] =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}'\s]+/gu, " ")
    .split(/\s+/)
    .filter(Boolean);

function runs(s: string, n: number): Set<string> {
  const w = words(s);
  const out = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" "));
  return out;
}

/** Phrases of `n` words that the summary shares with the sample lyrics. Empty means it copied nothing. */
export function leakedPhrases(profile: string, samples: string[], n = 6): string[] {
  const source = new Set<string>();
  for (const s of samples) for (const r of runs(s, n)) source.add(r);
  return [...runs(profile, n)].filter((r) => source.has(r));
}

/** The lines added to the lyric prompt when the writer's style is switched on. */
export function voiceRules(profile: unknown): string {
  const text = cleanVoiceProfile(profile);
  if (!text) return "";
  return `\nWrite in this writer's own voice. Match the habits described here, but never copy their lines or images: ${text}\nThe rules above still apply: singable hooks, concrete images, no banned words.`;
}
