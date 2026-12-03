import { Pause, Play, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { matchGains, rms, switchOffset, toDb } from "@/lib/ab-compare";
import { cn } from "@/lib/utils";
import { confirmLargeAudio } from "@/lib/audio/large-file";

type Slot = { name: string; buffer: AudioBuffer; level: number };
type Side = "a" | "b";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Drop in two takes and flip between them at the same spot, level-matched. Stays in this browser. */
export function TakeCompare() {
  const [slots, setSlots] = useState<Record<Side, Slot | null>>({ a: null, b: null });
  const [side, setSide] = useState<Side>("a");
  const [playing, setPlaying] = useState(false);
  const [match, setMatch] = useState(true);
  const [pos, setPos] = useState(0);
  const [error, setError] = useState("");

  const ctxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);
  const startedRef = useRef({ at: 0, offset: 0 });
  const rafRef = useRef(0);
  const gainRef = useRef<GainNode | null>(null);
  const loadIds = useRef({ a: 0, b: 0 });
  const [loading, setLoading] = useState({ a: false, b: false });

  const ctx = () => (ctxRef.current ??= new AudioContext());
  const gains = slots.a && slots.b && match ? matchGains(slots.a.level, slots.b.level) : { a: 1, b: 1 };
  const current = slots[side];
  const now = () => (playing && ctxRef.current ? startedRef.current.offset + ctxRef.current.currentTime - startedRef.current.at : pos);

  const stop = () => {
    try {
      srcRef.current?.stop();
    } catch {
      /* already stopped */
    }
    srcRef.current = null;
    cancelAnimationFrame(rafRef.current);
  };

  const start = (which: Side, offset: number) => {
    const slot = slots[which];
    if (!slot) return;
    stop();
    const c = ctx();
    void c.resume();
    const src = c.createBufferSource();
    src.buffer = slot.buffer;
    const g = c.createGain();
    gainRef.current = g;
    g.gain.value = gains[which];
    src.connect(g).connect(c.destination);
    const from = switchOffset(offset, slot.buffer.duration);
    src.start(0, from);
    src.onended = () => {
      if (srcRef.current === src) {
        setPlaying(false);
        setPos(0);
        cancelAnimationFrame(rafRef.current);
      }
    };
    srcRef.current = src;
    startedRef.current = { at: c.currentTime, offset: from };
    setPos(from);
    setPlaying(true);
    const tick = () => {
      setPos(startedRef.current.offset + c.currentTime - startedRef.current.at);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => {
    stop();
    void ctxRef.current?.close();
  }, []);

  useEffect(() => {
    if (gainRef.current && ctxRef.current) {
      gainRef.current.gain.setTargetAtTime(gains[side], ctxRef.current.currentTime, 0.01);
    }
  }, [gains.a, gains.b, side]);

  const load = async (which: Side, file: File | undefined) => {
    if (!file || !confirmLargeAudio(file)) return;
    const id = ++loadIds.current[which];
    setLoading((s) => ({ ...s, [which]: true }));
    if (which === side) {
      stop();
      setPlaying(false);
      setPos(0);
    }
    setError("");
    try {
      const buffer = await ctx().decodeAudioData(await file.arrayBuffer());
      if (loadIds.current[which] !== id) return;
      const chans = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
      setSlots((s) => ({ ...s, [which]: { name: file.name, buffer, level: rms(chans) } }));
    } catch {
      setError(`Couldn't read ${file.name}. Use an MP3, WAV or M4A file.`);
    } finally {
      if (loadIds.current[which] === id) setLoading((s) => ({ ...s, [which]: false }));
    }
  };

  const flip = (to: Side) => {
    if (to === side || !slots[to]) return;
    const at = now();
    setSide(to);
    if (playing) start(to, at);
    else setPos(switchOffset(at, slots[to]?.buffer.duration ?? 0));
  };

  const toggle = () => {
    if (playing) {
      setPos(now());
      stop();
      setPlaying(false);
    } else start(side, pos);
  };

  const both = Boolean(slots.a && slots.b);

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card/40 p-3" data-testid="take-compare">
      <div>
        <span className="block font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">A/B compare two takes</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {(["a", "b"] as const).map((k) => (
          <label
            key={k}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); void load(k, e.dataTransfer.files[0]); }}
            className={cn(
              "flex min-w-0 cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 py-2 text-xs",
              side === k && slots[k] && "border-primary bg-primary/10",
            )}
          >
            <span className="shrink-0 font-mono font-semibold">Take {k.toUpperCase()}</span>
            <span className="min-w-0 flex-1 truncate text-muted-foreground">{loading[k] ? "Reading audio…" : slots[k]?.name ?? "Drop or choose audio"}</span>
            {slots[k] && match && both ? (
              <span className="shrink-0 font-mono text-[10px] text-muted-foreground">{toDb(gains[k]).toFixed(1)} dB</span>
            ) : (
              <Upload className="size-3.5 shrink-0" />
            )}
            <input
              type="file"
              accept="audio/*"
              aria-label={`Take ${k.toUpperCase()} audio file`}
              className="sr-only"
              onChange={(e) => { void load(k, e.target.files?.[0]); e.target.value = ""; }}
            />
          </label>
        ))}
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      {current ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" disabled={loading[side]} onClick={toggle} className="h-8 gap-1.5 text-xs">
            {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />} {playing ? "Pause" : "Play"}
          </Button>
          <div className="flex overflow-hidden rounded-md border border-border" role="group" aria-label="Which take">
            {(["a", "b"] as const).map((k) => (
              <Button
                key={k}
                type="button"
                disabled={!slots[k] || loading[k]}
                variant={side === k ? "default" : "ghost"}
                size="sm"
                aria-pressed={side === k}
                onClick={() => flip(k)}
                className="h-8 rounded-none px-3 font-mono text-xs"
              >
                {k.toUpperCase()}
              </Button>
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={current.buffer.duration}
            step={0.1}
            value={Math.min(pos, current.buffer.duration)}
            aria-label="Position"
            onChange={(e) => {
              const v = Number(e.target.value);
              if (playing) start(side, v);
              else setPos(v);
            }}
            className="min-w-[120px] flex-1 accent-primary"
          />
          <span className="font-mono text-[11px] text-muted-foreground">
            {fmt(pos)} / {fmt(current.buffer.duration)}
          </span>
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <input type="checkbox" checked={match} onChange={(e) => setMatch(e.target.checked)} className="size-3.5 accent-primary" />
            Match loudness
          </label>
        </div>
      ) : null}
    </div>
  );
}
