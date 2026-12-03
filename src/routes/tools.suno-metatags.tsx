import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { CopyButton } from "@/components/forge/CopyButton";
import { ToolLayout } from "@/components/tools/ToolLayout";
import { APP_NAME } from "@/lib/brand";
import { METATAG_GROUPS, METATAG_TIPS } from "@/lib/metatags";
import { Button } from "@/components/ui/button";
import { StudioHandoff } from "@/components/tools/StudioHandoff";
import { Check, Plus, X } from "lucide-react";

export const Route = createFileRoute("/tools/suno-metatags")({
  head: () => ({
    meta: [
      { title: `Suno Metatag Reference: section, vocal and instrumental tags | ${APP_NAME}` },
      {
        name: "description",
        content:
          "A plain list of Suno lyric tags ([Verse], [Chorus], [Bridge], [Drop], [Female Vocal], [Whisper] and more), what each does and where to put it. Copy any tag in one click.",
      },
      { property: "og:title", content: `Suno Metatag Reference | ${APP_NAME}` },
      { property: "og:description", content: "Choose section and vocal tags and carry your structure directly into Lyric Forge." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Metatags,
});

function Metatags() {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <ToolLayout
      title="Suno Metatag Reference"
      lede="Bracket tags in your lyrics tell Suno what each part is and how to sing it. Suno treats them as hints, not commands: they raise the odds, they don't guarantee it."
      cta={{
        text: "Lyric Forge writes lyrics with the section tags already in place, sized to the length you want.",
        href: "/studio?tab=lyrics",
        label: "Open Lyric Forge",
      }}
    >
      <div className="space-y-8">
        {selected.length ? <div className="space-y-3 border-b border-border pb-4">
          <div className="flex flex-wrap gap-2">{selected.map((tag, i) => <Button key={`${tag}-${i}`} variant="outline" size="sm"
            onClick={() => setSelected((s) => s.filter((_, j) => j !== i))} className="gap-2 font-mono text-xs" title={`Remove ${tag}`}>
            {tag}<X className="size-3" />
          </Button>)}</div>
          <StudioHandoff data={{ title: "", style: "", exclude: "", lyrics: selected.join("\n\n") }} label="Use these tags in Lyric Forge" />
        </div> : null}
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          {METATAG_TIPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {METATAG_GROUPS.map((g) => (
          <section key={g.title}>
            <h2 className="font-display text-xl font-semibold">{g.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{g.intro}</p>
            <div className="mt-3 divide-y divide-border rounded-lg border border-border">
              {g.tags.map((t) => (
                <div key={t.tag} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                  <code className="min-w-0 break-words font-mono text-sm text-primary sm:w-40">{t.tag}</code>
                  <span className="min-w-0 flex-1 basis-40 text-sm">{t.use}</span>
                  <CopyButton value={t.tag} size="icon" />
                  <Button variant="ghost" size="icon" aria-label={`Add ${t.tag} to draft`} title={`Add ${t.tag} to draft`}
                    onClick={() => setSelected((s) => [...s, t.tag])}>
                    {selected.includes(t.tag) ? <Check className="size-4" /> : <Plus className="size-4" />}
                  </Button>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </ToolLayout>
  );
}
