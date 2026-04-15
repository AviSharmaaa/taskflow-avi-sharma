import { Loader2 } from "lucide-react";

export function FullPageSpinner() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-[60vh] items-center justify-center"
    >
      <Loader2
        aria-hidden
        className="size-6 animate-spin text-muted-foreground"
      />
      <span className="sr-only">Loading</span>
    </div>
  );
}
