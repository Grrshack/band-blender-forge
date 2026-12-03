import { ExternalLink, Share2, Star, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bestTake, diffTags, isSunoUrl, newTake, tagPatterns, type Take } from "@/lib/takes";
import { cn } from "@/lib/utils";
import {
  PLAN_LIMITS,
  budget,
  findDuplicate,
  loadEvents,
  loadSettings,
  saveSettings,
  setDownloaded,
  type BudgetSettings,
  type DownloadEvent,
  type SunoPlan,
} from "@/lib/download-budget";
import { ratingDetail } from "@/lib/length-test";
import { track } from "@/lib/stats";
import { TakeCompare } from "./TakeCompare";
import { alreadyLogged, sunoSongLink } from "@/lib/take-import";
import { markStep } from "@/lib/starter-steps";

/** Log each generated take with a rating, see what changed between versions, and restore any prompt. */
export function TakeLog({
  takes,
  onTakes,
  style,
  exclude,
  onRestore,
  onShareRecipe,
  defaultTitle = "",
  takeLabel,
  lengthTest,
}: {
  /** Short vs Full style test: which length is open, so the rating is counted for it. */
  lengthTest?: "short" | "full" | "" | undefined;
  /** Shares a kept take (5 stars, with a Suno link) to the community as a recipe. */
  onShareRecipe?: (take: Take, title: string) => Promise<void>;
  defaultTitle?: string;
  takes: Take[];
  onTakes: (next: Take[]) => void;
  style: string;
  exclude: string;
  onRestore: (style: string, exclude: string) => void;
  /** The open alternate take ("Darker"…), noted on the logged take. */
  takeLabel?: string | undefined;
}) {
  const [rating, setRating] = useState<Take["rating"]>(3);
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [generationTitle, setGenerationTitle] = useState("");
  const linkBad = link.trim() !== "" && !isSunoUrl(link);

  const [plan, setPlan] = useState<BudgetSettings>({ plan: "pro", resetDay: 1 });
  const [events, setEvents] = useState<DownloadEvent[]>([]);
  // Read browser storage after mount (not during server rendering).
  useEffect(() => {
    setPlan(loadSettings());
    setEvents(loadEvents());
  }, []);
  const left = budget(events, plan);
  const changePlan = (next: BudgetSettings) => {
    setPlan(next);
    saveSettings(next);
  };
  const dup = useMemo(() => (style.trim() ? findDuplicate(takes, style, exclude) : null), [takes, style, exclude]);

  const toggleDownloaded = (t: Take, on: boolean) => {
    onTakes(takes.map((x) => (x.id === t.id ? { ...x, downloaded: on } : x)));
    setDownloaded(t, on, defaultTitle || "Untitled song");
    setEvents(loadEvents());
  };

  const best = useMemo(() => bestTake(takes), [takes]);
  const patterns = useMemo(() => tagPatterns(takes), [takes]);

  const log = () => {
    if (!style.trim()) return;
    if (linkBad) return;
    const description = [generationTitle.trim() && `Title: ${generationTitle.trim()}`, note].filter(Boolean).join(" — ");
    const noted = takeLabel ? `[${takeLabel} take] ${description}`.trim() : description;
    onTakes([...takes, newTake(style, exclude, rating, noted, new Date(), link)]);
    track("take_logged", ratingDetail(rating, lengthTest ?? ""));
    markStep("rate");
    setNote("");
    setLink("");
    setGenerationTitle("");
  };

  // Paste a Suno link and the take logs itself with the current prompt; rate it afterwards.
  const quickLog = (raw: string) => {
    const url = sunoSongLink(raw);
    if (!url || !style.trim()) return false;
    if (alreadyLogged(url, takes)) {
      setLink("");
      toast.info("That Suno link is already in your take log.");
      return true;
    }
    const description = [generationTitle.trim() && `Title: ${generationTitle.trim()}`, note].filter(Boolean).join(" — ");
    const noted = takeLabel ? `[${takeLabel} take] ${description}`.trim() : description;
    onTakes([...takes, newTake(style, exclude, rating, noted, new Date(), url)]);
    track("take_logged", ratingDetail(rating, lengthTest ?? ""));
    markStep("rate");
    setNote("");
    setLink("");
    setGenerationTitle("");
    toast.success("Take logged from the Suno link. Rate it or mark it Keeper below.");
    return true;
  };
  const rate = (t: Take, r: Take["rating"]) => onTakes(takes.map((x) => (x.id === t.id ? { ...x, rating: r } : x)));

  const ordered = [...takes].map((t, i) => ({ t, prev: takes[i - 1] ?? null })).reverse();

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card/40 p-3">
        <span className="mb-1 block font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
          Log the take you just generated
        </span>
        <div className="mb-2 flex flex-wrap items-center gap-2 rounded-md border border-border bg-background/40 px-2.5 py-2 text-xs">
          <span className={cn("font-medium", left.left === 0 ? "text-destructive" : left.left <= 3 ? "text-signal-mid" : "text-foreground")}>
            Suno downloads: {left.used} of {left.limit} used{left.monthly ? " this cycle" : ""}
          </span>
          <select
            value={plan.plan}
            onChange={(e) => changePlan({ ...plan, plan: e.target.value as SunoPlan })}
            aria-label="Your Suno plan"
            className="rounded border border-border bg-card px-1.5 py-0.5 text-xs"
          >
            {(Object.keys(PLAN_LIMITS) as SunoPlan[]).map((k) => (
              <option key={k} value={k}>
                {PLAN_LIMITS[k].label} ({PLAN_LIMITS[k].limit}{PLAN_LIMITS[k].monthly ? "/month" : " ever"})
              </option>
            ))}
          </select>
          {left.monthly ? (
            <label className="flex items-center gap-1 text-muted-foreground">
              resets on day
              <input
                type="number"
                min={1}
                max={28}
                value={plan.resetDay}
                onChange={(e) => changePlan({ ...plan, resetDay: Math.max(1, Math.min(28, Number(e.target.value) || 1)) })}
                aria-label="Day of the month your downloads reset"
                className="w-12 rounded border border-border bg-card px-1 py-0.5 text-xs"
              />
            </label>
          ) : null}
          <span className="w-full text-[11px] text-muted-foreground">
            Counts the takes you tick as Downloaded, across all your songs in this browser. Rate takes by
            listening on Suno, and download only the keeper.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Input value={generationTitle} onChange={(e) => setGenerationTitle(e.target.value)} maxLength={120}
            aria-label="Suno generation title" placeholder="Generation title (optional)" className="h-9 min-w-0 w-full sm:w-52" />
          <div className="flex gap-0.5" role="radiogroup" aria-label="Rating">
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => setRating(n)}
                className="rounded p-1"
              >
                <Star
                  className={cn(
                    "size-5 transition-colors",
                    n <= rating ? "fill-accent text-accent" : "text-muted-foreground/50",
                  )}
                />
              </button>
            ))}
          </div>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            placeholder="What was it like? (optional)"
            className="h-9 min-w-[180px] flex-1 border-border bg-card/60 text-sm focus-visible:ring-primary"
          />
          <Input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onPaste={(e) => {
              if (quickLog(e.clipboardData.getData("text"))) e.preventDefault();
            }}
            maxLength={300}
            inputMode="url"
            aria-invalid={linkBad}
            placeholder="Paste Suno link to log instantly"
            className={cn(
              "h-9 min-w-[160px] flex-1 border-border bg-card/60 text-sm focus-visible:ring-primary",
              linkBad && "border-destructive",
            )}
          />
          <Button
            type="button"
            size="sm"
            disabled={!style.trim() || linkBad}
            onClick={log}
            className="h-9 text-xs"
          >
            Log this take
          </Button>
        </div>
        {linkBad ? (
          <p className="mt-2 text-xs text-destructive">Use the song's link from suno.com.</p>
        ) : null}
        {dup ? (
          <p className="mt-2 text-xs text-signal-mid">
            {dup.kind === "same" ? "You already logged this exact prompt" : "You logged a nearly identical prompt"} (
            {dup.take.rating}★, {new Date(dup.take.at).toLocaleDateString()}). Rerunning is fine, since Suno is
            random, but rate this take against that one rather than as a new idea.
          </p>
        ) : null}
        <p className="mt-2 text-[11px] text-muted-foreground">
          A pasted song link logs immediately against the current style above, not a prompt fetched from Suno. A title alone uses Log this take. The diagnosis uses your last few takes, so
          it stops repeating changes that didn't help.
        </p>
      </div>

      <TakeCompare />

      {patterns.enough && (patterns.helped.length > 0 || patterns.hurt.length > 0) ? (
        <div className="rounded-lg border border-accent/40 bg-accent/5 p-3 text-xs">
          <span className="mb-1.5 block font-mono text-[10px] tracking-[0.2em] text-accent uppercase">
            Patterns in your ratings
          </span>
          {patterns.helped.length ? (
            <p className="text-foreground/90">
              In every take you liked, never in one you didn't:{" "}
              <span className="font-mono text-signal-high">{patterns.helped.join(", ")}</span>
            </p>
          ) : null}
          {patterns.hurt.length ? (
            <p className="mt-1 text-foreground/90">
              In every take you disliked, never in one you liked:{" "}
              <span className="font-mono text-destructive">{patterns.hurt.join(", ")}</span>
            </p>
          ) : null}
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            With only a few takes this can be coincidence — treat it as a hint.
          </p>
        </div>
      ) : (
        <p className="text-[11px] text-muted-foreground">
          Patterns appear once you've logged at least two takes you liked (4–5★) and two you didn't
          (1–2★).
        </p>
      )}

      {ordered.length ? (
        <ul className="space-y-2">
          {ordered.map(({ t, prev }) => {
            const d = prev ? diffTags(prev.style, t.style) : null;
            return (
              <li key={t.id} className="rounded-lg border border-border bg-card/60 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex" aria-label={`${t.rating} of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Button key={n} variant="ghost" size="icon" className="size-6" title={`Rate ${n} stars`}
                        aria-label={`Rate take ${n} stars`} aria-pressed={t.rating === n}
                        onClick={() => rate(t, n as Take["rating"])}>
                      <Star
                        className={cn(
                          "size-3.5",
                          n <= t.rating ? "fill-accent text-accent" : "text-muted-foreground/40",
                        )}
                      />
                      </Button>
                    ))}
                  </span>
                  <Button size="sm" variant={t.rating === 5 ? "default" : "outline"} className="h-7 text-xs"
                    onClick={() => rate(t, t.rating === 5 ? 4 : 5)} aria-pressed={t.rating === 5}>
                    {t.rating === 5 ? "Keeper" : "Mark keeper"}
                  </Button>
                  {best?.id === t.id ? (
                    <span className="rounded-full border border-signal-high/40 bg-signal-high/10 px-2 py-0.5 font-mono text-[10px] tracking-wider text-signal-high uppercase">
                      Best so far
                    </span>
                  ) : null}
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {new Date(t.at).toLocaleString()}
                  </span>
                  <span className="ml-auto flex items-center gap-1">
                    <label className="flex h-7 items-center gap-1.5 rounded-md border border-border px-2 text-xs text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={Boolean(t.downloaded)}
                        onChange={(e) => toggleDownloaded(t, e.target.checked)}
                        className="size-3.5 accent-primary"
                      />
                      Downloaded
                    </label>
                    {t.sunoUrl ? (
                      <a
                        href={t.sunoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-7 items-center gap-1 rounded-md border border-border px-2 text-xs text-foreground/90 hover:border-primary/50"
                      >
                        <ExternalLink className="size-3" /> Listen
                      </a>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onRestore(t.style, t.exclude)}
                      className="h-7 text-xs"
                    >
                      Restore prompt
                    </Button>
                    <button
                      type="button"
                      title="Delete this take"
                      onClick={() => onTakes(takes.filter((x) => x.id !== t.id))}
                      className="rounded p-1.5 text-muted-foreground transition-colors hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </span>
                </div>
                {t.note ? <p className="mt-2 text-sm text-foreground/90">{t.note}</p> : null}
                {t.rating === 5 && onShareRecipe ? (
                  <RecipeShare
                    take={t}
                    defaultTitle={defaultTitle}
                    onAddLink={(url) =>
                      onTakes(takes.map((x) => (x.id === t.id ? { ...x, sunoUrl: url } : x)))
                    }
                    onShare={onShareRecipe}
                  />
                ) : null}
                {d && (d.added.length || d.removed.length) ? (
                  <p className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px]">
                    <span className="text-muted-foreground">vs previous:</span>
                    {d.added.map((a) => (
                      <span key={"+" + a} className="text-signal-high">
                        +{a}
                      </span>
                    ))}
                    {d.removed.map((r) => (
                      <span key={"-" + r} className="text-destructive">
                        −{r}
                      </span>
                    ))}
                  </p>
                ) : null}
                <p className="mt-2 font-mono text-[11px] leading-relaxed break-words text-muted-foreground">
                  {t.style}
                </p>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** For a 5-star take: add its Suno link if missing, then share it as a community recipe. */
function RecipeShare({
  take,
  defaultTitle,
  onAddLink,
  onShare,
}: {
  take: Take;
  defaultTitle: string;
  onAddLink: (url: string) => void;
  onShare: (take: Take, title: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState(defaultTitle || "My keeper");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (done) {
    return <p className="mt-2 text-xs text-signal-high">Shared to the community as a recipe.</p>;
  }
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 flex items-center gap-1.5 text-xs text-primary hover:underline"
      >
        <Share2 className="size-3" /> Share this keeper as a recipe
      </button>
    );
  }
  if (!take.sunoUrl) {
    const bad = url.trim() !== "" && !isSunoUrl(url);
    return (
      <div className="mt-2 space-y-1.5 rounded-md border border-primary/30 bg-primary/5 p-2.5">
        <p className="text-xs text-foreground/90">
          Recipes include the song, so others can hear it worked. Paste its suno.com link.
        </p>
        <div className="flex gap-1.5">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://suno.com/song/…"
            aria-invalid={bad}
            className={cn("h-8 text-xs", bad && "border-destructive")}
          />
          <Button size="sm" className="h-8" disabled={!url.trim() || bad} onClick={() => onAddLink(url.trim())}>
            Add link
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-md border border-primary/30 bg-primary/5 p-2.5">
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={80}
        aria-label="Recipe title"
        className="h-8 min-w-[160px] flex-1 text-xs"
      />
      <Button
        size="sm"
        className="h-8"
        disabled={busy || title.trim().length < 3}
        onClick={async () => {
          setBusy(true);
          try {
            await onShare(take, title.trim());
            setDone(true);
          } catch {
            /* the caller shows the error */
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Sharing…" : "Share recipe"}
      </Button>
      <p className="w-full text-[11px] text-muted-foreground">
        Shares the style prompt, exclude list, your note and the Suno link. Everyone can see it.
      </p>
    </div>
  );
}
