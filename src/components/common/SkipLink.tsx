export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only fixed top-2 left-2 z-[100] rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow focus:not-sr-only focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      Skip to main content
    </a>
  );
}
