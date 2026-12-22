import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="text-sm text-muted-foreground">
        This page does not exist, or the list has been deleted.
      </p>
      <Button asChild>
        <Link href="/">Back to my lists</Link>
      </Button>
    </main>
  );
}
