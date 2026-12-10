import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup as BaseToggleGroup } from "@base-ui/react/toggle-group";
import type { ReactNode } from "react";

export type ToggleOption<T extends string> = {
  value: T;
  label: ReactNode;
};

type ToggleGroupProps<T extends string> = {
  label: string;
  value: string;
  options: readonly ToggleOption<T>[];
  onValueChange: (value: T) => void;
};

/** One choice out of a few, as a row of buttons. */
export function ToggleGroup<T extends string>({
  label,
  value,
  options,
  onValueChange,
}: ToggleGroupProps<T>) {
  return (
    <BaseToggleGroup
      aria-label={label}
      value={[value]}
      // Pressing the pressed one again would leave nothing chosen
      onValueChange={([next]) => {
        if (next !== undefined) onValueChange(next as T);
      }}
      className="flex flex-wrap gap-0.5 rounded-md border p-0.5"
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          className="h-6 flex-1 rounded-sm px-2 text-xs whitespace-nowrap transition-colors outline-none hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring data-pressed:bg-primary data-pressed:text-primary-foreground"
        >
          {option.label}
        </Toggle>
      ))}
    </BaseToggleGroup>
  );
}
