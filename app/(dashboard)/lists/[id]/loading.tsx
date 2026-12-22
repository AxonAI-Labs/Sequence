export default function Loading() {
  return (
    <div role="status" className="flex animate-pulse flex-col gap-4 motion-reduce:animate-none">
      <span className="sr-only">Loading list</span>
      <div className="h-8 w-48 rounded-md bg-muted" />
      <div className="h-11 rounded-md bg-muted" />
      <div className="h-11 rounded-md bg-muted" />
      <div className="h-11 rounded-md bg-muted" />
    </div>
  );
}
