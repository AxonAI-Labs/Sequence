export function Wordmark() {
  return (
    <span className="flex items-center gap-2 text-sm tracking-tight">
      <svg viewBox="0 0 32 32" className="size-5 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="7" className="fill-primary" />
        <path
          d="M9 10h14M9 16h10M9 22h6"
          className="stroke-primary-foreground"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
      </svg>
      <span>
        <span className="text-muted-foreground">NeuroBook</span>{" "}
        <span className="font-semibold">Sequence</span>
      </span>
    </span>
  );
}
