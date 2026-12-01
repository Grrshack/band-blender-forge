import { ArrowRight } from "lucide-react";

import type { ForgeState } from "./types";
import { Button } from "@/components/ui/button";
import { nextActionFor } from "@/lib/next-action";
import { readinessPct, songSteps } from "@/lib/song-status";

/** Bottom-of-tool prompt: this part is done, here's the song's next step. */
export function NextStepCard({ tab, state, onGoTab }: { tab: string; state: ForgeState; onGoTab: (tab: string) => void }) {
  const steps = songSteps(state);
  const next = nextActionFor(tab, steps);
  if (!next) return null;
  return (
    <div
      data-testid="next-step-card"
      className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4 sm:flex sm:justify-between"
    >
      <div className="min-w-0">
        <p className="font-mono text-[11px] uppercase tracking-widest text-primary">Next step · {readinessPct(steps)}% ready</p>
        <p className="mt-0.5 truncate font-display text-base font-semibold">{next.action}</p>
      </div>
      <Button onClick={() => onGoTab(next.tab)} className="shrink-0">
        Go <ArrowRight className="size-4" />
      </Button>
    </div>
  );
}
