/** Click-track timing for the Lyric Forge beat preview. Pure, so it can be tested. */

export const clampBpm = (bpm: number) => Math.min(220, Math.max(40, Math.round(bpm) || 100));

/** Seconds between beats. */
export const beatSeconds = (bpm: number) => 60 / clampBpm(bpm);

/** Beat 1 of every bar (4/4) is accented. */
export const isAccent = (beatIndex: number, beatsPerBar = 4) => beatIndex % beatsPerBar === 0;
