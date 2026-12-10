import { BackgroundPicker } from "@webview/components/BackgroundPicker";
import { Switch } from "@webview/components/ui/Switch";
import { ToggleGroup } from "@webview/components/ui/ToggleGroup";
import type { PropsWithChildren } from "react";

import type { ConfigurationSettings } from "@/helpers/types/configurationSettings";
import type { ExtensionSettings } from "@/helpers/types/extensionSettings";

/** Changes one setting, in the webview or also in VS Code. */
export type ChangeSetting = <K extends keyof ExtensionSettings>(
  key: K,
  value: ExtensionSettings[K],
) => void;

type SettingsPanelProps = {
  config: ConfigurationSettings;
  change: ChangeSetting;
};

const paddings = [
  { value: "0", label: "None" },
  { value: "1rem", label: "S" },
  { value: "2rem", label: "M" },
  { value: "4rem", label: "L" },
] as const;

const windowControls = [
  { value: "OS X", label: "macOS" },
  { value: "Gray dots", label: "Gray" },
  { value: "Windows", label: "Windows" },
  { value: "None", label: "None" },
] as const;

const targets = [
  { value: "container", label: "With background" },
  { value: "window", label: "Window only" },
] as const;

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function Field({ label, children }: PropsWithChildren<{ label: string }>) {
  return (
    <div className="flex flex-col gap-1">
      <span>{label}</span>
      {children}
    </div>
  );
}

/** The settings, laid out in as many columns as fit. */
export function SettingsPanel({ config, change }: SettingsPanelProps) {
  const hasBackground = config.target === "container";

  return (
    <div className="flex flex-col gap-4 rounded-md border p-3">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-x-6 gap-y-4">
        <Section title="Background">
          <BackgroundPicker
            palette={config.backgroundPalette}
            customBackground={config.containerBackground}
            onPaletteChange={(palette) => change("backgroundPalette", palette)}
            onCustomBackgroundChange={(background) =>
              change("containerBackground", background)
            }
          />
          <Field label="Padding">
            <ToggleGroup
              label="Padding"
              value={config.containerPadding}
              options={paddings}
              onValueChange={(padding) => change("containerPadding", padding)}
            />
          </Field>
        </Section>

        <Section title="Window">
          <Field label="Controls">
            <ToggleGroup
              label="Window controls"
              value={config.windowControlStyle}
              options={windowControls}
              onValueChange={(style) => change("windowControlStyle", style)}
            />
          </Field>
          <Switch
            label="Title"
            checked={config.showWindowTitle}
            onCheckedChange={(checked) => change("showWindowTitle", checked)}
          />
        </Section>

        <Section title="Lines">
          <Switch
            label="Line numbers"
            checked={config.showLineNumbers}
            onCheckedChange={(checked) => change("showLineNumbers", checked)}
          />
          <Switch
            label="Start from the file's line"
            checked={config.realLineNumbers}
            disabled={!config.showLineNumbers}
            onCheckedChange={(checked) => change("realLineNumbers", checked)}
          />
          <Switch
            label="Trim empty lines"
            checked={config.trimEmptyLines}
            onCheckedChange={(checked) => change("trimEmptyLines", checked)}
          />
        </Section>

        <Section title="Image">
          <Field label="Contents">
            <ToggleGroup
              label="Image contents"
              value={config.target}
              options={targets}
              onValueChange={(target) => change("target", target)}
            />
          </Field>
          <Switch
            label="Transparent background"
            checked={config.transparentBackground}
            disabled={!hasBackground}
            onCheckedChange={(checked) =>
              change("transparentBackground", checked)
            }
          />
        </Section>
      </div>

      <div className="border-t pt-3">
        <Switch
          label={
            <span className="flex flex-col">
              <span>Save changes to VS Code settings</span>
              <span className="text-muted-foreground">
                {config.syncSettings
                  ? "Changes here update your settings, and the other way round."
                  : "Changes here last until CodeSnap closes."}
              </span>
            </span>
          }
          checked={config.syncSettings}
          onCheckedChange={(checked) => change("syncSettings", checked)}
        />
      </div>
    </div>
  );
}
