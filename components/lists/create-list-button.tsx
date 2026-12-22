"use client";

import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { createList } from "@/lib/actions/lists";
import { ListNameDialog } from "@/components/lists/list-name-dialog";
import { Button } from "@/components/ui/button";

type CreateListButtonProps = ComponentProps<typeof Button> & { onCreated?: () => void };

export function CreateListButton({ onCreated, ...props }: CreateListButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button {...props} onClick={() => setIsOpen(true)} />
      <ListNameDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        title="Create list"
        submitLabel="Create list"
        onSubmit={async (name) => {
          const result = await createList(name);
          if (result.id) {
            router.push(`/lists/${result.id}`);
            onCreated?.();
          }
          return result;
        }}
      />
    </>
  );
}
