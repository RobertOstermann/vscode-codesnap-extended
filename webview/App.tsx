import { Preview } from "@webview/components/Preview";
import type { ChangeSetting } from "@webview/components/SettingsPanel";
import { SettingsPanel } from "@webview/components/SettingsPanel";
import { Snippet } from "@webview/components/Snippet";
import { Button } from "@webview/components/ui/Button";
import { $, setVar } from "@webview/utilities/dom";
import type { SnapAction } from "@webview/utilities/snap";
import { takeSnap } from "@webview/utilities/snap";
import { getClipboardHtml, renderSnippet } from "@webview/utilities/snippet";
import { vscode } from "@webview/utilities/vscode";
import { cn } from "cn";
import { Copy, Download, Settings2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { backgroundOf } from "@/helpers/palettes";
import type { ConfigurationSettings } from "@/helpers/types/configurationSettings";
import type { ExtensionSettings } from "@/helpers/types/extensionSettings";
import type { ExtensionMessage, SettingChange } from "@/helpers/types/messages";

/** The settings changed in the webview, which win over the extension's. */
type Overrides = Partial<ExtensionSettings>;

/** The settings that belong to the pasted code, not to the active file. */
type CodeSettings = Pick<ConfigurationSettings, "startLine" | "windowTitle">;

function updateVariables(configuration: ConfigurationSettings) {
  setVar("ligatures", configuration.fontLigatures ? "normal" : "none");
  setVar(
    "font-features",
    typeof configuration.fontLigatures === "string"
      ? configuration.fontLigatures
      : "normal",
  );
  setVar("letter-spacing", configuration.letterSpacing);
  setVar("tab-size", configuration.tabSize);
  setVar("container-background", backgroundOf(configuration));
  setVar("box-shadow", configuration.boxShadow);
  setVar("container-padding", configuration.containerPadding);
  setVar("window-border-radius", configuration.windowBorderRadius);

  const isGray = configuration.windowControlStyle === "Gray dots";
  setVar("red-dot-background", isGray ? "#555555" : "#ff5f5a");
  setVar("yellow-dot-background", isGray ? "#555555" : "#ffbe2e");
  setVar("green-dot-background", isGray ? "#555555" : "#2aca44");
}

/** The overrides whose value differs from `settings`, so still pending. */
const pendingOverrides = (overrides: Overrides, settings: ExtensionSettings) =>
  Object.fromEntries(
    Object.entries(overrides).filter(
      ([key, value]) => settings[key as keyof ExtensionSettings] !== value,
    ),
  ) as Overrides;

export function App() {
  /** The settings from the extension. Undefined until the first message. */
  const [settings, setSettings] = useState<ConfigurationSettings>();
  const [overrides, setOverrides] = useState<Overrides>({});
  const [codeSettings, setCodeSettings] = useState<CodeSettings>();
  /** The code from the last paste, rendered again when a setting changes. */
  const [html, setHtml] = useState<string>();
  /** Counts the updates; each one pastes the clipboard once. */
  const [pasteRequest, setPasteRequest] = useState(0);
  /** The settings of the last update, applied with the code it pastes. */
  const pendingSettings = useRef<ConfigurationSettings>(undefined);
  /** Undefined until toggled, so the setting decides at first. */
  const [showSettings, setShowSettings] = useState<boolean>();
  const hasSentReady = useRef(false);

  const config = useMemo(
    () => settings && { ...settings, ...overrides, ...codeSettings },
    [settings, overrides, codeSettings],
  );
  const isSettingsOpen = showSettings ?? settings?.advancedSettings ?? false;

  useEffect(() => {
    const onMessage = (event: MessageEvent<ExtensionMessage>) => {
      const { data } = event;
      switch (data.type) {
        case "update":
          pendingSettings.current = data.settings;
          setPasteRequest((count) => count + 1);
          break;
        case "settings":
          setSettings(data.settings);
          // Synced changes are done once the settings have them
          if (data.settings.syncSettings) {
            setOverrides((previous) =>
              pendingOverrides(previous, data.settings),
            );
          }
          break;
        default:
          break;
      }
    };

    const onPaste = (event: ClipboardEvent) => {
      if (event.clipboardData) setHtml(getClipboardHtml(event.clipboardData));
    };

    window.addEventListener("message", onMessage);
    document.addEventListener("paste", onPaste);

    // After the listeners, so the reply is not lost. Only once, because
    // StrictMode runs effects twice in development.
    if (!hasSentReady.current) {
      hasSentReady.current = true;
      vscode.postMessage({ type: "ready" });
    }

    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("paste", onPaste);
    };
  }, []);

  // The extension copied the selection just before the update. The paste event
  // runs during `execCommand`, so the code and its settings render together.
  useEffect(() => {
    const pending = pendingSettings.current;
    if (!pending) return;

    pendingSettings.current = undefined;
    document.execCommand("paste");
    vscode.postMessage({ type: "pasted" });
    setSettings(pending);
    setCodeSettings({
      startLine: pending.startLine,
      windowTitle: pending.windowTitle,
    });
  }, [pasteRequest]);

  useEffect(() => {
    if (config) updateVariables(config);
  }, [config]);

  // Only the settings that change the lines, because rendering again removes
  // the highlights
  const realLineNumbers = config?.realLineNumbers;
  const showLineNumbers = config?.showLineNumbers;
  const startLine = config?.startLine;
  const trimEmptyLines = config?.trimEmptyLines;
  useEffect(() => {
    const snippetNode = $("#snippet");
    // All are set together, by the first message
    if (
      !snippetNode ||
      html === undefined ||
      realLineNumbers === undefined ||
      showLineNumbers === undefined ||
      startLine === undefined ||
      trimEmptyLines === undefined
    ) {
      return;
    }

    renderSnippet(snippetNode, html, {
      realLineNumbers,
      showLineNumbers,
      startLine,
      trimEmptyLines,
    });
  }, [html, realLineNumbers, showLineNumbers, startLine, trimEmptyLines]);

  const change: ChangeSetting = (key, value) => {
    const postSetting = (k: typeof key, v: typeof value) =>
      vscode.postMessage({
        type: "setSetting",
        key: k,
        value: v,
      } as SettingChange);

    if (key === "syncSettings") {
      // Turning it on saves what was changed here so far
      if (value) {
        for (const [k, v] of Object.entries(overrides)) {
          postSetting(k as typeof key, v as typeof value);
        }
      }
      postSetting(key, value);
      return;
    }

    // At once here; in VS Code too when synced, and then it is cleared
    setOverrides((previous) => ({ ...previous, [key]: value }));
    if (config?.syncSettings) postSetting(key, value);
  };

  const snap = (action: SnapAction) => {
    void takeSnap(action);
  };

  const hasCode = html !== undefined;
  const actions = [
    { action: "copy", label: "Copy", icon: <Copy /> },
    { action: "save", label: "Save", icon: <Download /> },
  ] as const;
  const primary = config?.shutterAction ?? "copy";

  return (
    <main className="flex min-h-screen flex-col gap-3 p-3">
      <div className="flex flex-wrap items-center gap-2">
        {(primary === "copy" ? actions : [...actions].reverse()).map(
          ({ action, label, icon }) => (
            <Button
              key={action}
              variant={action === primary ? "default" : "outline"}
              disabled={!config || !hasCode}
              onClick={() => snap(action)}
            >
              {icon}
              {label}
            </Button>
          ),
        )}
        <Button
          className="ml-auto"
          variant={isSettingsOpen ? "outline" : "ghost"}
          aria-expanded={isSettingsOpen}
          onClick={() => setShowSettings(!isSettingsOpen)}
        >
          <Settings2 />
          Settings
        </Button>
      </div>

      {isSettingsOpen && config && (
        <SettingsPanel config={config} change={change} />
      )}

      {!hasCode && (
        <p className="py-8 text-center text-muted-foreground">
          Select code in an editor to snap it.
        </p>
      )}
      <Preview className={cn(!hasCode && "hidden")}>
        <Snippet configuration={config} />
      </Preview>
      <div id="flash-fx" />
    </main>
  );
}
