import { describe, expect, it } from "vitest";

import { checkPrompt } from "./prompt-checker";
import { BRIEF_PART_MAX } from "./forge-pipeline";
import { BRIEF_PART_SPECS, styleFieldSpec } from "./prompt-craft";
import { STYLE_TARGET, STYLE_TARGET_FOR_VERSION, SUNO_LIMITS } from "./suno";

describe("music prompt update: room to write well, still inside Suno's box", () => {
  it("raises the targets so the brief is not thin", () => {
    expect(STYLE_TARGET_FOR_VERSION.v6).toBe(900);
    expect(STYLE_TARGET_FOR_VERSION.wild).toBe(750);
    expect(STYLE_TARGET_FOR_VERSION.mini).toBe(400);
    expect(STYLE_TARGET).toBe(900);
  });

  it("keeps every target and the six part caps inside Suno's 1,000-character style box", () => {
    for (const v of Object.values(STYLE_TARGET_FOR_VERSION)) expect(v).toBeLessThanOrEqual(SUNO_LIMITS.style);
    const total = Object.values(BRIEF_PART_MAX).reduce((a, b) => a + b, 0);
    expect(total).toBeLessThanOrEqual(950);
    expect(total).toBeLessThanOrEqual(SUNO_LIMITS.style);
  });

  it("gives arc and players the most room", () => {
    expect(BRIEF_PART_MAX.arc).toBeGreaterThanOrEqual(BRIEF_PART_MAX.sound);
    expect(BRIEF_PART_MAX.players).toBeGreaterThanOrEqual(BRIEF_PART_MAX.finish);
  });

  it("asks for role and sound in players, two singers named in voice, and the shape in arc", () => {
    expect(BRIEF_PART_SPECS.players).toMatch(/role/);
    expect(BRIEF_PART_SPECS.voice).toMatch(/two singers/);
    expect(BRIEF_PART_SPECS.arc).toMatch(/shape of the song/);
    expect(BRIEF_PART_SPECS.arc).toMatch(/lyrics/);
  });

  it("no longer asks for a short phrase or 3-6 short sentences", () => {
    expect(BRIEF_PART_SPECS.arc).not.toMatch(/short phrase/);
    expect(styleFieldSpec("brief", 900)).not.toMatch(/3-6 short/);
    expect(styleFieldSpec("brief", 900)).toMatch(/4-6 plain sentences/);
  });

  it("nudges a thin v6 style toward more detail, but not for mini", () => {
    const thin = { title: "t", style: "dream pop, 90 BPM, shimmering synths", exclude: "", lyrics: "", artists: [], version: "v6" as const };
    expect(checkPrompt(thin).issues.some((i) => /Thin:/.test(i.message))).toBe(true);
    expect(checkPrompt({ ...thin, version: "mini" }).issues.some((i) => /Thin:/.test(i.message))).toBe(false);
  });
});
