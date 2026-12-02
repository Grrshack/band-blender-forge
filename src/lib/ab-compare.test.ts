import { describe, expect, it } from "vitest";
import { matchGains, rms, switchOffset } from "./ab-compare";
import { beatSeconds, clampBpm, isAccent } from "./beat-click";
import { isSunoUrl } from "./takes";

describe("A/B level matching", () => {
  it("turns the louder take down to match the quieter one", () => {
    expect(matchGains(0.4, 0.2)).toEqual({ a: 0.5, b: 1 });
    expect(matchGains(0.1, 0.3).b).toBeCloseTo(1 / 3);
  });
  it("never boosts and leaves silence alone", () => {
    expect(matchGains(0, 0.3)).toEqual({ a: 1, b: 1 });
  });
  it("measures RMS", () => {
    expect(rms([new Float32Array([1, -1, 1, -1])])).toBe(1);
  });
});

describe("A/B shared playhead", () => {
  it("keeps the position when switching, inside the other take's length", () => {
    expect(switchOffset(42, 180)).toBe(42);
    expect(switchOffset(200, 180)).toBeCloseTo(179.95);
    expect(switchOffset(-3, 180)).toBe(0);
  });
});

describe("beat click", () => {
  it("plays at the song's tempo with beat 1 accented", () => {
    expect(beatSeconds(120)).toBe(0.5);
    expect(clampBpm(400)).toBe(220);
    expect(isAccent(0)).toBe(true);
    expect(isAccent(3)).toBe(false);
    expect(isAccent(4)).toBe(true);
  });
});

describe("quick log from a Suno link", () => {
  it("accepts only suno.com song links", () => {
    expect(isSunoUrl("https://suno.com/song/abc")).toBe(true);
    expect(isSunoUrl("https://evil.com/suno.com")).toBe(false);
  });
});
