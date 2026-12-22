"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const oneYear = 60 * 60 * 24 * 365;

export function ThemeSwitcher() {
  const [theme, setTheme] = useState("system");

  function changeTheme(nextTheme: string) {
    const isSystem = nextTheme === "system";
    document.cookie = `theme=${nextTheme}; path=/; max-age=${isSystem ? 0 : oneYear}; samesite=lax`;
    if (isSystem) delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = nextTheme;
  }

  return (
    <DropdownMenu
      onOpenChange={(isOpen) => {
        // The root element holds the current theme, whichever switcher last changed it.
        if (isOpen) setTheme(document.documentElement.dataset.theme ?? "system");
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change theme" title="Change theme">
          <Sun className="dark:hidden" />
          <Moon className="hidden dark:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={theme} onValueChange={changeTheme}>
          <DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">System</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
