import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { cn } from "cn";
import type { ReactNode } from "react";
import { useId } from "react";

type SwitchProps = {
  label: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (checked: boolean) => void;
};

/**
 * A switch with its label on the left, as in the VS Code settings. The label is
 * not a `<label>` around the switch, which can toggle it twice per click; it
 * names the switch, and toggles it when clicked.
 */
export function Switch({
  label,
  checked,
  disabled = false,
  onCheckedChange,
}: SwitchProps) {
  const labelId = useId();

  return (
    <div
      className={cn(
        "flex min-h-7 items-center justify-between gap-3",
        disabled && "opacity-50",
      )}
    >
      <span
        id={labelId}
        className={cn(!disabled && "cursor-pointer")}
        onClick={() => {
          if (!disabled) onCheckedChange(!checked);
        }}
      >
        {label}
      </span>
      <BaseSwitch.Root
        aria-labelledby={labelId}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(value) => onCheckedChange(value)}
        className="inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-muted p-0.5 transition-colors outline-none focus-visible:ring-1 focus-visible:ring-ring data-checked:bg-primary"
      >
        <BaseSwitch.Thumb className="size-4 rounded-full bg-foreground transition-transform data-checked:translate-x-4 data-checked:bg-primary-foreground" />
      </BaseSwitch.Root>
    </div>
  );
}
