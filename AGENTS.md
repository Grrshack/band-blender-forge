<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep studio presentation in semantic global tokens and existing shared controls so visual refreshes preserve music workflows.

- Next-step cards derive from `songSteps` in src/lib/song-status.ts via src/lib/next-action.ts — one source of truth for song progress.

- Free-tool imports use the existing expiring session handoff and open a new song; never overwrite a saved workspace or transmit audio.
- Quick Suno imports validate and deduplicate song URLs and snapshot the current prompt; a URL alone cannot establish which historical prompt produced it.
- A/B comparison and cadence previews use browser Web Audio with explicit playback and cleanup; audio stays local and never enters workspace saves or API calls.
