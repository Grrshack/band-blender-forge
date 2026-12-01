/**
 * The "Next step" card at the bottom of a studio tool: once the step this tool does is done,
 * point to the song's next unfinished step. Pure, so it's tested.
 */
import { nextStep, type Step } from "./song-status";

/** Tools that do a song step, mapped to the steps they finish. */
const TAB_STEPS: Record<string, string[]> = {
  quick: ["sound", "lyrics"],
  blend: ["sound"],
  lyrics: ["lyrics"],
  suno: ["takes", "keeper"],
  fix: ["keeper"],
  lyriccheck: ["lyriccheck"],
  master: ["master"],
  cover: ["cover"],
  releasecheck: ["releasecheck"],
};

/** The step to suggest from `tab`, or null when the tool's own work isn't done or nothing is left. */
export function nextActionFor(tab: string, steps: Step[]): Step | null {
  const mine = TAB_STEPS[tab];
  if (!mine) return null;
  const own = steps.filter((s) => mine.includes(s.id));
  // Show once this tool has done at least its first job.
  if (!own.some((s) => s.done)) return null;
  const next = nextStep(steps);
  if (!next || next.tab === tab) return null;
  return next;
}
