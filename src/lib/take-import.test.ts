import { expect, it } from "vitest";
import { alreadyLogged, sunoSongLink } from "./take-import";

it("logs only HTTPS Suno song links, never a homepage or another site", () => {
  expect(sunoSongLink("https://suno.com/song/test-song?share=1")).toBe("https://suno.com/song/test-song");
  expect(sunoSongLink("https://suno.com/create")).toBeNull();
  expect(sunoSongLink("https://evil.com/song/test-song")).toBeNull();
  expect(sunoSongLink("http://suno.com/song/test-song")).toBeNull();
});

it("does not log the same song twice through different share links", () => {
  expect(alreadyLogged("https://www.suno.com/song/test-song?share=2", [{ sunoUrl: "https://suno.com/song/test-song" }])).toBe(true);
  expect(alreadyLogged("https://suno.com/song/another", [{ sunoUrl: "https://suno.com/song/test-song" }])).toBe(false);
});