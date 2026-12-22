"use client";

import { useState } from "react";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { deleteList, renameList } from "@/lib/actions/lists";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ListNameDialog } from "@/components/lists/list-name-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ListMenu({ list }: { list: { id: string; name: string } }) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const closeDialog = () => setDialog(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-lg" aria-label="List options">
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setDialog("rename")}>
            <Pencil /> Rename list
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
            <Trash2 /> Delete list
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ListNameDialog
        open={dialog === "rename"}
        onOpenChange={closeDialog}
        title="Rename list"
        submitLabel="Save"
        currentName={list.name}
        onSubmit={(name) => renameList(list.id, name)}
      />
      <ConfirmDialog
        open={dialog === "delete"}
        onOpenChange={closeDialog}
        title={`Delete “${list.name}”?`}
        description="The list and all of its tasks will be permanently deleted."
        confirmLabel="Delete list"
        onConfirm={() => deleteList(list.id)}
      />
    </>
  );
}
