"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { LogOut, Plus } from "lucide-react";
import { logout } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import { CreateListButton } from "@/components/lists/create-list-button";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import { Wordmark } from "@/components/wordmark";

export type SidebarProps = {
  lists: { id: string; name: string; openCount: number }[];
  email: string;
  onNavigate?: () => void;
};

export function Sidebar({ lists, email, onNavigate }: SidebarProps) {
  const { id: activeId } = useParams<{ id?: string }>();

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link href="/" onClick={onNavigate} className="self-start rounded-md px-2 py-1">
        <Wordmark />
      </Link>

      <nav aria-labelledby="my-lists" className="flex min-h-0 flex-1 flex-col gap-1">
        <div className="flex items-center justify-between pl-2">
          <h2 id="my-lists" className="text-xs font-medium text-muted-foreground">
            My Lists
          </h2>
          <CreateListButton
            variant="ghost"
            size="icon"
            aria-label="Create list"
            onCreated={onNavigate}
          >
            <Plus />
          </CreateListButton>
        </div>

        <ul className="-mx-1 flex flex-col gap-0.5 overflow-y-auto p-1">
          {lists.map(({ id, name, openCount }) => (
            <li key={id}>
              <Link
                href={`/lists/${id}`}
                onClick={onNavigate}
                aria-current={id === activeId ? "page" : undefined}
                className={cn(
                  "flex min-h-10 items-center justify-between gap-3 rounded-md px-2 text-sm transition-colors hover:bg-accent md:min-h-9",
                  id === activeId && "bg-accent font-medium",
                )}
              >
                <span className="truncate">{name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {openCount}
                  <span className="sr-only"> open</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {lists.length === 0 && (
          <p className="px-2 text-sm text-muted-foreground">No lists yet.</p>
        )}
      </nav>

      <div className="flex items-center gap-1 border-t pt-3">
        <p className="min-w-0 flex-1 truncate pl-2 text-sm text-muted-foreground" title={email}>
          {email}
        </p>
        <ThemeSwitcher />
        <form action={logout}>
          <Button type="submit" variant="ghost" size="icon" aria-label="Log out" title="Log out">
            <LogOut />
          </Button>
        </form>
      </div>
    </div>
  );
}
