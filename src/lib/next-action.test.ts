import { describe, expect, it } from "vitest";

import { nextActionFor } from "./next-action";
import type { Step } from "./song-status";

const step = (id: Step["id"], tab: string, done: boolean, optional = false): Step => ({
  id, label: id, done, detail: "", tab, action: `do ${id}`, ...(optional ? { optional } : {}),
});
const steps = (doneIds: string[]): Step[] =>
  [
    step("sound", "blend", false),
    step("lyrics", "lyrics", false),
    step("takes", "suno", false),
    step("keeper", "fix", false),
  ].map((s) => ({ ...s, done: doneIds.includes(s.id) }));

describe("next step card", () => {
  it("hides until the tool's own step is done", () => {
    expect(nextActionFor("blend", steps([]))).toBeNull();
  });
  it("points from Band Blender to Lyric Forge once the sound is built", () => {
    expect(nextActionFor("blend", steps(["sound"]))?.tab).toBe("lyrics");
  });
  it("points from Lyric Forge to the Suno Sheet once lyrics exist", () => {
    expect(nextActionFor("lyrics", steps(["sound", "lyrics"]))?.tab).toBe("suno");
  });
  it("points back to an earlier unfinished step", () => {
    expect(nextActionFor("lyrics", steps(["lyrics"]))?.tab).toBe("blend");
  });
  it("stays hidden when the next step is in this same tool or on other tabs", () => {
    expect(nextActionFor("suno", steps(["sound", "lyrics", "takes"]))?.tab).toBe("fix");
    expect(nextActionFor("library", steps(["sound"]))).toBeNull();
  });
});
