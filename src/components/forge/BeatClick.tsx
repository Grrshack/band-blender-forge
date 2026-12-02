import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { beatSeconds, clampBpm, isAccent } from "@/lib/beat-click";
import { cn } from "@/lib/utils";

/** A click track at the song's tempo, to read or sing the lyrics against before spending Suno credits. */
export function BeatClick({ bpm: songBpm }: { bpm: number }) {
  const [bpm, setBpm] = useState(clampBpm(songBpm));
  const [on, setOn] = useState(false);
  const [beat, setBeat] = useState(-1);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;

  useEffect(() => setBpm(clampBpm(songBpm)), [songBpm]);

  const stop = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    setOn(false);
    setBeat(-1);
  };

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    void ctxRef.current?.close();
  }, []);

  const start = () => {
    const c = (ctxRef.current ??= new AudioContext());
    void c.resume();
    let next = c.currentTime + 0.05;
    let i = 0;
    // Look-ahead scheduler: queue clicks slightly ahead so timing stays tight.
    const schedule = () => {
      while (next < c.currentTime + 0.12) {
        const accent = isAccent(i);
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.frequency.value = accent ? 1600 : 1000;
        g.gain.setValueAtTime(accent ? 0.5 : 0.3, next);
        g.gain.exponentialRampToValueAtTime(0.001, next + 0.05);
        osc.connect(g).connect(c.destination);
        osc.start(next);
        osc.stop(next + 0.06);
        const idx = i;
        window.setTimeout(() => setBeat(idx % 4), Math.max(0, (next - c.currentTime) * 1000));
        next += beatSeconds(bpmRef.current);
        i++;
      }
    };
    schedule();
    timerRef.current = window.setInterval(schedule, 25);
    setOn(true);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-card/40 px-3 py-2 text-xs" data-testid="beat-click">
      <Button type="button" size="sm" variant={on ? "default" : "outline"} onClick={on ? stop : start} className="h-7 gap-1.5 text-xs">
        {on ? <Pause className="size-3.5" /> : <Play className="size-3.5" />} {on ? "Stop beat" : "Play beat"}
      </Button>
      <label className="flex items-center gap-1 text-muted-foreground">
        <input
          type="number"
          min={40}
          max={220}
          value={bpm}
          onChange={(e) => setBpm(clampBpm(Number(e.target.value)))}
          aria-label="Beat tempo (BPM)"
          className="w-14 rounded border border-border bg-card px-1 py-0.5 text-xs"
        />
        BPM
      </label>
      <span className="flex gap-1" aria-hidden="true">
        {[0, 1, 2, 3].map((n) => (
          <span key={n} className={cn("size-2 rounded-full bg-muted-foreground/30", beat === n && (n === 0 ? "bg-primary" : "bg-accent"))} />
        ))}
      </span>
      <span className="text-muted-foreground">Sing or read along. Lines that won't fit the beat need trimming.</span>
    </div>
  );
}
