import { describe, expect, it, vi } from "vitest";

import { prompt } from "@/lib/forge-prompts";
import { runPipeline } from "@/lib/forge-pipeline";
import {
  VOICE_PROFILE_MAX_CHARS,
  checkSamples,
  cleanVoiceProfile,
  leakedPhrases,
  splitSamples,
  voiceRules,
} from "@/lib/write-like-me";

const songOne = [
  "I keep the porch light on again",
  "the neighbours never ask me why",
  "I learned to count the empty chairs",
  "and sing to them the way you did",
  "some nights the kettle sings for two",
].join("\n");
const songTwo = [
  "Rain on the tin roof of the shed",
  "I wrote your name in the dust",
  "the river takes what it is given",
  "I let it take the rest of us",
  "tomorrow is a borrowed coat",
].join("\n");

describe("splitSamples", () => {
  it("splits songs on a line of dashes and trims each one", () => {
    const songs = splitSamples(`${songOne}\n---\n\n${songTwo}\n----\n`);
    expect(songs).toHaveLength(2);
    expect(songs[0]!.startsWith("I keep the porch light on again")).toBe(true);
    expect(songs[1]!.endsWith("tomorrow is a borrowed coat")).toBe(true);
  });

  it("returns nothing for an empty box", () => {
    expect(splitSamples("   \n  ")).toEqual([]);
  });

  it("does not split on dashes inside a line", () => {
    expect(splitSamples("well-known words here\n--- and more")).toHaveLength(1);
  });
});

describe("checkSamples", () => {
  it("accepts two to five songs of at least four lines", () => {
    const ok = checkSamples([songOne, songTwo]);
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.count).toBe(2);
  });

  it("asks for at least two songs", () => {
    const r = checkSamples([songOne]);
    expect(r.ok).toBe(false);
  });

  it("refuses more than five songs", () => {
    const r = checkSamples([songOne, songTwo, songOne, songTwo, songOne, songTwo]);
    expect(r.ok).toBe(false);
  });

  it("needs a few lines in each song", () => {
    const r = checkSamples([songOne, "just one line"]);
    expect(r.ok).toBe(false);
  });

  it("caps the total length", () => {
    const long = Array.from({ length: 40 }, () => "a".repeat(200)).join("\n");
    const r = checkSamples([long, long]);
    expect(r.ok).toBe(false);
  });
});

describe("cleanVoiceProfile", () => {
  it("collapses spaces and trims", () => {
    expect(cleanVoiceProfile("  short   lines,\n\n  rhymes  ")).toBe("short lines, rhymes");
  });

  it("returns nothing for a non-text answer", () => {
    expect(cleanVoiceProfile(42)).toBe("");
    expect(cleanVoiceProfile(undefined)).toBe("");
  });

  it("keeps the saved length within the limit, ending on a sentence where it can", () => {
    const text = `${"Short lines. ".repeat(80)}`;
    const out = cleanVoiceProfile(text);
    expect(out.length).toBeLessThanOrEqual(VOICE_PROFILE_MAX_CHARS);
    expect(out.endsWith(".")).toBe(true);
  });
});

describe("leakedPhrases", () => {
  it("finds a run of six words copied from a song", () => {
    const profile = "Uses the phrase the river takes what it is given throughout.";
    expect(leakedPhrases(profile, [songTwo]).length).toBeGreaterThan(0);
  });

  it("finds nothing in a plain description", () => {
    const profile =
      "Short lines, most second lines rhyme, everyday words, and verses open on a question.";
    expect(leakedPhrases(profile, [songOne, songTwo])).toEqual([]);
  });
});

describe("voiceRules", () => {
  it("adds nothing when the style is missing", () => {
    expect(voiceRules(undefined)).toBe("");
    expect(voiceRules("   ")).toBe("");
  });

  it("adds the summary and a reminder not to copy lines", () => {
    const rules = voiceRules("Short lines, plain words.");
    expect(rules).toContain("Short lines, plain words.");
    expect(rules).toContain("never copy their lines");
  });
});

describe("lyric prompts with the writer's style", () => {
  const base = { theme: "night shift", hookIdea: "", notes: "", style: { styleTag: "" } };

  it("adds the style to a lyric prompt when it is on", () => {
    const text = prompt("lyrics", { ...base, voiceProfile: "Short lines, plain words." });
    expect(text).toContain("Write in this writer's own voice");
    expect(text).toContain("Short lines, plain words.");
  });

  it("leaves the lyric prompt unchanged when the style is off", () => {
    const text = prompt("lyrics", base);
    expect(text).not.toContain("own voice");
  });

  it("adds the style to a line rewrite too", () => {
    const text = prompt("regenLine", {
      ...base,
      voiceProfile: "Short lines.",
      lineToRewrite: "x",
      sectionLines: [],
    });
    expect(text).toContain("Short lines.");
  });

  it("asks for the summary from the sample songs without naming them", () => {
    const text = prompt("learnVoice", { samples: [songOne, songTwo] });
    expect(text).toContain("Song 1:");
    expect(text).toContain("Song 2:");
    expect(text).toContain("Do not quote or copy any line");
    expect(text).toContain('{"profile":');
  });
});

describe("learnVoice pipeline", () => {
  const deps = (ask: (text: string) => Promise<Record<string, unknown>>) => ({
    ask,
    lookup: vi.fn(async () => []),
  });

  it("returns the cleaned summary", async () => {
    const ask = vi.fn(async () => ({ profile: "  Short lines.  Plain words. " }));
    const out = await runPipeline("learnVoice", { samples: [songOne, songTwo] }, deps(ask));
    expect(out).toEqual({ profile: "Short lines. Plain words." });
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("asks once more when the summary copies a line", async () => {
    const copied = "The river takes what it is given, and the rest of us follow it.";
    const ask = vi
      .fn()
      .mockResolvedValueOnce({ profile: copied })
      .mockResolvedValueOnce({ profile: "Plain words, short lines." });
    const out = await runPipeline("learnVoice", { samples: [songTwo] }, deps(ask));
    expect(ask).toHaveBeenCalledTimes(2);
    expect(out).toEqual({ profile: "Plain words, short lines." });
  });
});
