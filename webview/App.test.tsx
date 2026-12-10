// @vitest-environment happy-dom
import { App } from "@webview/App";
import { act } from "react";
import type { Root } from "react-dom/client";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ConfigurationSettings } from "@/helpers/types/configurationSettings";
import type { WebviewMessage } from "@/helpers/types/messages";

const posted = vi.hoisted(() => [] as WebviewMessage[]);

vi.mock("@webview/utilities/vscode", () => ({
  vscode: { postMessage: (message: WebviewMessage) => posted.push(message) },
}));

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const defaults: ConfigurationSettings = {
  advancedSettings: true,
  backgroundPalette: "magnum",
  boxShadow: "none",
  containerBackground: "red",
  containerPadding: "2rem",
  fontLigatures: false,
  letterSpacing: 0,
  realLineNumbers: false,
  showLineNumbers: true,
  showWindowTitle: false,
  shutterAction: "copy",
  startLine: 0,
  syncSettings: false,
  tabSize: 4,
  target: "container",
  transparentBackground: false,
  trimEmptyLines: true,
  windowBorderRadius: "10px",
  windowControlStyle: "OS X",
  windowTitle: "project - index.ts",
};

let root: Root;

const sendSettings = (settings: Partial<ConfigurationSettings> = {}) =>
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "settings", settings: { ...defaults, ...settings } },
      }),
    );
  });

/** The label of the switch named `text`. */
const labelFor = (text: string) => {
  const label = Array.from(document.querySelectorAll<HTMLElement>("[id]")).find(
    (node) =>
      node.textContent.startsWith(text) &&
      document.querySelector(`[aria-labelledby="${node.id}"]`),
  );
  if (!label) throw new Error(`No switch "${text}"`);
  return label;
};

/** The switch named `text`. */
const switchFor = (text: string) =>
  document.querySelector<HTMLElement>(
    `[aria-labelledby="${labelFor(text).id}"]`,
  ) as HTMLElement;

const click = (element: HTMLElement) =>
  act(() => {
    element.click();
  });

const background = () =>
  document.body.style.getPropertyValue("--container-background");

beforeEach(() => {
  posted.length = 0;
  document.body.innerHTML = '<div id="root"></div>';
  root = createRoot(document.getElementById("root") as HTMLElement);
  act(() => root.render(<App />));
});

afterEach(() => {
  act(() => root.unmount());
});

describe("App", () => {
  it("says it is ready", () => {
    expect(posted).toEqual([{ type: "ready" }]);
  });

  it("can't snap before there is code", () => {
    sendSettings();

    const buttons = Array.from(document.querySelectorAll("button"));
    const copy = buttons.find((button) => button.textContent === "Copy");
    expect(copy?.disabled).toBe(true);
    expect(document.body.textContent).toContain("Select code in an editor");
  });

  it("keeps changes in the webview without syncing", () => {
    sendSettings();

    click(switchFor("Line numbers"));

    expect(switchFor("Line numbers").getAttribute("aria-checked")).toBe(
      "false",
    );
    expect(posted.filter((message) => message.type === "setSetting")).toEqual(
      [],
    );

    // The extension's settings don't undo it
    sendSettings();
    expect(switchFor("Line numbers").getAttribute("aria-checked")).toBe(
      "false",
    );
  });

  it("toggles a switch once when its label is clicked", () => {
    sendSettings();

    click(labelFor("Line numbers"));

    expect(switchFor("Line numbers").getAttribute("aria-checked")).toBe(
      "false",
    );
  });

  it("saves changes to the settings when syncing", () => {
    sendSettings({ syncSettings: true });

    click(switchFor("Line numbers"));

    expect(posted).toContainEqual({
      type: "setSetting",
      key: "showLineNumbers",
      value: false,
    });

    // The settings now have it, and then follow the extension again
    sendSettings({ syncSettings: true, showLineNumbers: false });
    sendSettings({ syncSettings: true, showLineNumbers: true });
    expect(switchFor("Line numbers").getAttribute("aria-checked")).toBe("true");
  });

  it("saves the changes so far when syncing is turned on", () => {
    sendSettings();
    click(switchFor("Trim empty lines"));

    click(switchFor("Save changes to VS Code settings"));

    expect(posted.slice(-2)).toEqual([
      { type: "setSetting", key: "trimEmptyLines", value: false },
      { type: "setSetting", key: "syncSettings", value: true },
    ]);
  });

  it("shows the palette's background, or the custom one", () => {
    sendSettings();
    expect(background()).toContain("linear-gradient");

    const custom = document.querySelector<HTMLElement>('[aria-label="Custom"]');
    if (!custom) throw new Error("No custom swatch");
    click(custom);

    expect(background()).toBe("red");
  });
});
