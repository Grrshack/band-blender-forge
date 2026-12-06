import { describe, expect, it, vi } from "vitest";

import { prompt } from "@/lib/forge-prompts";
import { runPipeline } from "@/lib/forge-pipeline";
import {
  HOOK_SEEDS,
  MOODS,
  SCENES,
  cleanNextLines,
  moodFor,
  moodRules,
  surpriseMe,
} from "@/lib/lyric-mood";

/** A fixed sequence of "random" numbers, so the picks are predictable. */
const seq = (...values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length]!;
};

describe("moodFor and moodRules", () => {
  it("accepts a known mood and rejects anything else", () => {
    expect(moodFor("hopeful")?.label).toBe("Hopeful");
    expect(moodFor("not-a-mood")).toBeNull();
    expect(moodFor(undefined)).toBeNull();
  });

  it("adds nothing when no mood is chosen", () => {
    expect(moodRules(undefined)).toBe("");
    expect(moodRules("nope")).toBe("");
  });

  it("names the chosen mood and its note in the prompt", () => {
    const rules = moodRules("bittersweet");
    expect(rules).toContain("bittersweet");
    expect(rules).toContain(MOODS.find((m) => m.id === "bittersweet")!.note);
  });
});

describe("surpriseMe", () => {
  it("picks a mood, a scene and sometimes a hook from the lists", () => {
    // mood index 0 (hopeful), scene index 0, hook roll 0.9 means no hook seed
    const pick = surpriseMe(seq(0, 0, 0.9));
    expect(pick.mood).toBe("hopeful");
    expect(pick.theme).toBe(SCENES[0]);
    expect(pick.hook).toBe("");
  });

  it("adds a hook seed when the roll is low", () => {
    const pick = surpriseMe(seq(0.5, 0.5, 0.1, 0.5));
    expect(HOOK_SEEDS).toContain(pick.hook);
    expect(pick.hook).not.toBe("");
  });

  it("never picks past the end of a list, even at the top of the range", () => {
    const pick = surpriseMe(() => 0.999999);
    expect(MOODS.map((m) => m.id)).toContain(pick.mood);
    expect(SCENES).toContain(pick.theme);
  });

  it("always returns a usable mood id", () => {
    for (let i = 0; i < 25; i++) {
      const pick = surpriseMe(Math.random);
      expect(moodFor(pick.mood)).not.toBeNull();
      expect(pick.theme.length).toBeGreaterThan(0);
    }
  });
});

describe("cleanNextLines", () => {
  it("keeps up to three clean lines", () => {
    expect(cleanNextLines({ lines: ["one", "two", "three", "four"] })).toEqual([
      "one",
      "two",
      "three",
    ]);
  });

  it("drops bullets and numbering and extra spaces", () => {
    expect(
      cleanNextLines({ lines: ["1. Say it   softly", "- Hold on", "• Light the way"] }),
    ).toEqual(["Say it softly", "Hold on", "Light the way"]);
  });

  it("removes repeats, ignoring case, and empty lines", () => {
    expect(cleanNextLines({ lines: ["Hold on", "hold on", "", "   ", "Go"] })).toEqual([
      "Hold on",
      "Go",
    ]);
  });

  it("caps very long lines", () => {
    const long = "word ".repeat(100);
    expect(cleanNextLines({ lines: [long] })[0]!.length).toBeLessThanOrEqual(120);
  });

  it("returns nothing for a bad answer", () => {
    expect(cleanNextLines(null)).toEqual([]);
    expect(cleanNextLines({ lines: "not a list" })).toEqual([]);
    expect(cleanNextLines({ lines: [1, 2] })).toEqual([]);
  });
});

describe("prompts for the new features", () => {
  it("adds the mood to a lyric prompt", () => {
    const text = prompt("lyrics", {
      theme: "x",
      hookIdea: "",
      notes: "",
      style: { styleTag: "" },
      mood: "tender",
    });
    expect(text).toContain("Mood: tender.");
  });

  it("builds a next-line prompt from the section so far", () => {
    const text = prompt("nextLine", {
      sectionTag: "[Verse 1]",
      sectionLines: ["I keep the porch light on", "the neighbours never ask"],
      theme: "night shift",
      mood: "wry",
    });
    expect(text).toContain("Section: [Verse 1]");
    expect(text).toContain("I keep the porch light on");
    expect(text).toContain("Song subject: night shift");
    expect(text).toContain("Mood: wry.");
    expect(text).toContain('{"lines":');
  });
});

describe("nextLine pipeline", () => {
  it("returns cleaned options", async () => {
    const ask = vi.fn(async () => ({
      lines: ["1. Look at the sky", "Look at the sky", "Walk me home"],
    }));
    const out = await runPipeline(
      "nextLine",
      { sectionLines: ["a"] },
      { ask, lookup: vi.fn(async () => []) },
    );
    expect(out).toEqual({ lines: ["Look at the sky", "Walk me home"] });
  });
});
