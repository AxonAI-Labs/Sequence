import { LayoutGrid, List } from "lucide-react";
import type { TaskView } from "@/lib/tasks";
import { Button } from "@/components/ui/button";

const options = [
  { value: "list", label: "List view", Icon: List },
  { value: "cards", label: "Card view", Icon: LayoutGrid },
] as const;

type ViewSwitcherProps = { view: TaskView; onChange: (view: TaskView) => void };

export function ViewSwitcher({ view, onChange }: ViewSwitcherProps) {
  return (
    <div role="group" aria-label="Task layout" className="flex">
      {options.map(({ value, label, Icon }) => (
        <Button
          key={value}
          variant={value === view ? "secondary" : "ghost"}
          size="icon-lg"
          aria-label={label}
          aria-pressed={value === view}
          title={label}
          onClick={() => onChange(value)}
        >
          <Icon />
        </Button>
      ))}
    </div>
  );
}
