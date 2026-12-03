import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CHECKER_IMPORT_KEY, type CheckerImport } from "@/lib/prompt-checker";

/** Uses the same short-lived import envelope as the free prompt checker. */
export function StudioHandoff({ data, tab = "lyrics", disabled = false, label = "Open in Studio" }: {
  data: Omit<CheckerImport, "at">;
  tab?: "lyrics" | "suno";
  disabled?: boolean;
  label?: string;
}) {
  return <Button asChild className="gap-2" disabled={disabled}>
    <Link to="/studio" search={() => ({ tab, import: tab === "lyrics" ? "lyrics" : "checker" })}
      aria-disabled={disabled}
      onClick={(e) => {
        if (disabled) { e.preventDefault(); return; }
        try { sessionStorage.setItem(CHECKER_IMPORT_KEY, JSON.stringify({ ...data, at: Date.now() })); }
        catch { e.preventDefault(); toast.error("Browser storage is unavailable. Copy your text before opening Studio."); }
      }}>
      {label}<ArrowRight className="size-4" />
    </Link>
  </Button>;
}