import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Pipette } from "lucide-react";

import { palettes } from "@/helpers/palettes";
import type { BackgroundPalette } from "@/helpers/types/extensionSettings";

type BackgroundPickerProps = {
  palette: BackgroundPalette;
  /** The CSS background of the custom palette. */
  customBackground: string;
  onPaletteChange: (palette: BackgroundPalette) => void;
  onCustomBackgroundChange: (background: string) => void;
};

const swatch =
  "size-7 rounded-full border outline-none ring-offset-2 ring-offset-background transition-shadow focus-visible:ring-2 focus-visible:ring-ring data-pressed:ring-2 data-pressed:ring-primary";

/** A color `<input>` only takes `#rrggbb`. */
const isHexColor = (value: string) => /^#[\da-f]{6}$/i.test(value);

/** The palettes as swatches, and a color of your own. */
export function BackgroundPicker({
  palette,
  customBackground,
  onPaletteChange,
  onCustomBackgroundChange,
}: BackgroundPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <ToggleGroup
        aria-label="Background"
        value={[palette]}
        onValueChange={([next]) => {
          if (next !== undefined) onPaletteChange(next as BackgroundPalette);
        }}
        className="flex flex-wrap gap-2"
      >
        {Object.entries(palettes).map(([name, gradient]) => (
          <Toggle
            key={name}
            value={name}
            aria-label={name}
            title={name}
            className={swatch}
            style={{ background: gradient }}
          />
        ))}
        <Toggle
          value="custom"
          aria-label="Custom"
          title="Custom"
          className={`${swatch} flex items-center justify-center`}
          style={{ background: customBackground }}
        >
          <Pipette className="size-3.5 text-foreground mix-blend-difference" />
        </Toggle>
      </ToggleGroup>
      {palette === "custom" && (
        <label className="flex items-center justify-between gap-3">
          <span>Color</span>
          <input
            type="color"
            className="h-6 w-12 cursor-pointer rounded border bg-transparent"
            value={isHexColor(customBackground) ? customBackground : "#000000"}
            onChange={(event) => onCustomBackgroundChange(event.target.value)}
          />
        </label>
      )}
    </div>
  );
}
