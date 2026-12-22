"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Sidebar, type SidebarProps } from "@/components/lists/sidebar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Wordmark } from "@/components/wordmark";

export function MobileHeader({ lists, email }: Omit<SidebarProps, "onNavigate">) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-background px-2 md:hidden">
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon-lg" aria-label="Open menu">
            <Menu />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 bg-sidebar">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Your lists and account</SheetDescription>
          <Sidebar lists={lists} email={email} onNavigate={() => setIsOpen(false)} />
        </SheetContent>
      </Sheet>
      <Wordmark />
    </header>
  );
}
