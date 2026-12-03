import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { ToolLayout } from "@/components/tools/ToolLayout";
import { Textarea } from "@/components/ui/textarea";
import { APP_NAME } from "@/lib/brand";
import { checkLyrics } from "@/lib/lyric-check";
import { cn } from "@/lib/utils";
import { StudioHandoff } from "@/components/tools/StudioHandoff";

export const Route = createFileRoute("/tools/lyric-checker")({
  head: () => ({
    meta: [
      { title: `Free Suno Lyric Checker: clichés, pronunciation, line length | ${APP_NAME}` },
      {
        name: "description",
        content:
          "Paste your lyrics to find AI clichés, words Suno tends to sing wrong, overused words and lines too long or short for their section. Free, no account, nothing uploaded.",
      },
      { property: "og:title", content: `Free Suno Lyric Checker | ${APP_NAME}` },
      { property: "og:description", content: "Check lyric rhythm, clichés and pronunciation, then carry your draft into Lyric Forge." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LyricChecker,
});

const SAMPLE = `[Verse 1]
You left a bruise along my arm
Said you never meant me harm
Now I'm staring at the door
Wondering what I'm waiting for

[Verse 2]
Neon lights in the city tonight
I'm lost in the shadows, searching for the light
Grey rain on the window at 3 AM
Counting every car that won't come back again and again and again

[Chorus]
Hold on, hold on
Don't let the silence win
Hold on, hold on`;

function LyricChecker() {
  const [text, setText] = useState("");
  const report = useMemo(() => checkLyrics(text), [text]);
  const has = text.trim().length > 0;

  return (
    <ToolLayout
      title="Suno Lyric Checker"
      lede="Paste your lyrics. It shows each section's rhyme scheme and flags the rhyme trap, worn-out AI phrases, words Suno tends to sing wrong, overused words, and lines much longer or shorter than the rest of their section. Checked in your browser; nothing is sent anywhere."
      cta={{
        text: "Want the flagged lines rewritten, or lyrics written hook-first with these checks built in? Lyric Forge does that in the studio.",
        href: "/studio?tab=lyrics",
        label: "Open Lyric Forge",
      }}
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          {has ? <StudioHandoff data={{ title: "", style: "", exclude: "", lyrics: text }} label="Continue with these lyrics" /> : null}
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={16}
            aria-label="Your lyrics"
            placeholder="Paste lyrics here, with [Verse], [Chorus] tags if you have them."
            className="font-mono text-sm"
          />
          {!has ? (
            <button type="button" onClick={() => setText(SAMPLE)} className="text-sm text-primary underline">
              Try an example
            </button>
          ) : null}
        </div>

        <div>
          {!has ? (
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              Results show here as you type.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                {[
                  ["Clichés", report.clicheCount],
                  ["Pronunciation", report.pronunciationCount],
                  ["Odd lengths", report.outlierCount],
                  ["Rhyme traps", report.rhymeTraps],
                ].map(([label, n]) => (
                  <div key={label} className="rounded-lg border border-border p-3">
                    <p className={cn("text-2xl font-bold", n ? "text-amber-400" : "text-emerald-400")}>{n}</p>
                    <p className="text-xs text-muted-foreground">{label}</p>
                  </div>
                ))}
              </div>
              {report.overused.length ? (
                <p className="text-sm">
                  <span className="font-medium">Overused:</span>{" "}
                  {report.overused.map((o) => `"${o.word}" ×${o.count}`).join(", ")}
                </p>
              ) : null}
              <ol className="space-y-1.5">
                {report.lines.map((l, i) => {
                  if (l.text.trim() === "") return <li key={i} className="h-2" aria-hidden="true" />;
                  if (l.isTag)
                    return (
                      <li key={i} className="pt-2 font-mono text-xs text-primary">
                        {l.text.trim()}
                      </li>
                    );
                  const flagged = l.cliches.length || l.pronunciation.length || l.lengthOutlier;
                  return (
                    <li key={i} className={cn("rounded-md border px-3 py-2 text-sm", flagged ? "border-amber-500/40 bg-amber-500/5" : "border-border")}>
                      {l.sectionScheme ? (
                        <p className="mb-1 font-mono text-[11px] text-muted-foreground">
                          Rhyme scheme {l.sectionScheme.scheme}
                          {l.sectionScheme.trap ? (
                            <span className="ml-2 font-sans text-amber-300">
                              Rhyme trap: nearly every line ends on a clean one-syllable rhyme, so it reads like poetry written to a meter. Let some lines not rhyme, or use near rhymes.
                            </span>
                          ) : null}
                        </p>
                      ) : null}
                      <div className="flex justify-between gap-3">
                        <span>{l.text}</span>
                        <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                          {l.rhyme?.letter ? (
                            <span
                              title={l.rhyme.kind === "perfect" ? "Rhymes perfectly with a line above" : l.rhyme.kind === "near" ? "Loosely rhymes with a line above" : "New rhyme sound"}
                              className={cn("mr-2 font-semibold text-primary", l.rhyme.kind === "perfect" && l.rhyme.oneSyllable && "underline")}
                            >
                              {l.rhyme.letter}
                            </span>
                          ) : null}
                          {l.syllables} syl
                        </span>
                      </div>
                      {l.cliches.length ? (
                        <p className="mt-1 text-xs text-amber-300">Cliché: {l.cliches.map((c) => `"${c}"`).join(", ")}</p>
                      ) : null}
                      {l.pronunciation.map((p, k) => (
                        <p key={k} className="mt-1 text-xs text-amber-300">
                          "{p.word}": {p.why} Try: {p.suggestion}
                        </p>
                      ))}
                      {l.lengthOutlier ? (
                        <p className="mt-1 text-xs text-amber-300">Much longer or shorter than the other lines here; Suno may rush or stretch it.</p>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </div>
      </div>
    </ToolLayout>
  );
}
