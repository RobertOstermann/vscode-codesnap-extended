import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Uri, Webview } from "vscode";

import type {
  ExtensionMessage,
  WebviewMessage,
} from "@/helpers/types/messages";
import { DEBOUNCE_TIME } from "@/helpers/utilities";
import { CodeSnap, PASTE_TIMEOUT } from "@/views/codeSnap";
import {
  commands,
  ConfigurationTarget,
  env,
  onDidChangeConfiguration,
  onDidChangeTextEditorSelection,
  settings,
  updates,
  window,
  workspace,
  workspaceSettings,
} from "~/mocks/vscode";

let codeSnap: CodeSnap;

/** A webview that records what it gets, and replies `pasted` to updates. */
function createWebview({ isVisible = true, replies = true } = {}) {
  let receive: (message: WebviewMessage) => Promise<void> = async () => {};
  const posted: ExtensionMessage[] = [];
  /** The clipboard's text when each message arrived. */
  const clipboardAtPost: string[] = [];

  const webview = {
    options: {},
    html: "",
    cspSource: "vscode-webview:",
    asWebviewUri: (uri: { fsPath: string }) => ({
      toString: () => `vscode-webview:${uri.fsPath}`,
    }),
    postMessage: async (message: ExtensionMessage) => {
      posted.push(message);
      clipboardAtPost.push(env.clipboard.text);
      if (replies && message.type === "update") {
        queueMicrotask(() => void receive({ type: "pasted" }));
      }
      return true;
    },
    onDidReceiveMessage: (listener: typeof receive) => {
      receive = listener;
      return { dispose: () => undefined };
    },
  };

  codeSnap.attach(webview as unknown as Webview, () => isVisible);

  return {
    webview,
    posted,
    clipboardAtPost,
    send: (message: WebviewMessage) => receive(message),
  };
}

/** An editor with one selection, which is empty when `isEmpty`. */
function createEditor(isEmpty = false) {
  const selection = { isEmpty, start: { line: 0 }, active: { line: 0 } };

  return {
    selection,
    selections: [selection],
    options: { tabSize: 2 },
    document: {
      languageId: "typescript",
      fileName: "/project/index.ts",
      uri: { fsPath: "/project/index.ts" },
      getText: () => "const a = 1;",
    },
  };
}

beforeEach(() => {
  codeSnap = new CodeSnap({ fsPath: "/extension" } as unknown as Uri);
  env.clipboard.text = "copied by the user";
  // The copy command puts the selection on the clipboard
  vi.spyOn(commands, "executeCommand").mockImplementation(async () => {
    env.clipboard.text = "<code>";
  });
});

afterEach(() => {
  codeSnap.dispose();
  vi.useRealTimers();
  vi.restoreAllMocks();
  settings.clear();
  workspaceSettings.clear();
  updates.length = 0;
  window.activeTextEditor = undefined;
});

describe("ready", () => {
  it("sends nothing before the webview is ready", () => {
    window.activeTextEditor = createEditor();
    const { posted } = createWebview();

    expect(posted).toEqual([]);
  });

  it("copies the selection, sends it, and restores the clipboard", async () => {
    window.activeTextEditor = createEditor();
    const { posted, clipboardAtPost, send } = createWebview();

    await send({ type: "ready" });

    expect(posted).toEqual([
      expect.objectContaining({
        type: "update",
        settings: expect.objectContaining({ startLine: 0, tabSize: 2 }),
      }),
    ]);
    expect(clipboardAtPost).toEqual(["<code>"]);
    expect(env.clipboard.text).toBe("copied by the user");
  });

  it("restores the clipboard when the webview does not reply", async () => {
    vi.useFakeTimers();
    window.activeTextEditor = createEditor();
    const { send } = createWebview({ replies: false });

    const ready = send({ type: "ready" });
    await vi.advanceTimersByTimeAsync(PASTE_TIMEOUT);
    await ready;

    expect(env.clipboard.text).toBe("copied by the user");
  });

  it("sends only the settings without a selection", async () => {
    window.activeTextEditor = createEditor(true);
    const { posted, send } = createWebview();

    await send({ type: "ready" });

    expect(commands.executeCommand).not.toHaveBeenCalled();
    expect(posted).toEqual([expect.objectContaining({ type: "settings" })]);
  });
});

describe("selection", () => {
  const select = (textEditor = window.activeTextEditor) =>
    onDidChangeTextEditorSelection.fire({ textEditor, selections: [] });

  it("copies once for all visible webviews", async () => {
    vi.useFakeTimers();
    window.activeTextEditor = createEditor();
    const panel = createWebview();
    const view = createWebview();
    const hidden = createWebview({ isVisible: false });

    select();
    select();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_TIME);

    expect(commands.executeCommand).toHaveBeenCalledTimes(1);
    expect(panel.posted).toHaveLength(1);
    expect(view.posted).toHaveLength(1);
    expect(hidden.posted).toHaveLength(0);
    expect(env.clipboard.text).toBe("copied by the user");
  });

  it("ignores an editor that is not active", async () => {
    vi.useFakeTimers();
    window.activeTextEditor = createEditor();
    const { posted } = createWebview();

    select(createEditor());
    await vi.advanceTimersByTimeAsync(DEBOUNCE_TIME);

    expect(posted).toEqual([]);
  });
});

describe("settings", () => {
  it("sends the settings when they change", () => {
    const { posted } = createWebview();

    onDidChangeConfiguration.fire({
      affectsConfiguration: (section) => section === "codesnap",
    });

    expect(posted).toEqual([expect.objectContaining({ type: "settings" })]);
  });

  it("saves a change to the user settings", async () => {
    const { send } = createWebview();

    await send({ type: "setSetting", key: "showLineNumbers", value: false });

    expect(updates).toEqual([
      {
        name: "codesnap.showLineNumbers",
        value: false,
        target: ConfigurationTarget.Global,
      },
    ]);
  });

  it("saves a change where the setting is set", async () => {
    settings.set("codesnap.target", "window");
    workspaceSettings.add("codesnap.target");
    const { send } = createWebview();

    await send({ type: "setSetting", key: "target", value: "container" });

    expect(updates[0]?.target).toBe(ConfigurationTarget.Workspace);
  });
});

describe("messages", () => {
  it("saves the image where the user picks", async () => {
    vi.spyOn(window, "showSaveDialog").mockResolvedValue({
      fsPath: "/images/code.png",
    });
    const writeFile = vi.spyOn(workspace.fs, "writeFile");
    const { send } = createWebview();

    await send({ type: "save", data: btoa("png") });

    expect(writeFile).toHaveBeenCalledWith(
      { fsPath: "/images/code.png" },
      Buffer.from("png"),
    );
  });

  it("saves nothing when the dialog is cancelled", async () => {
    const writeFile = vi.spyOn(workspace.fs, "writeFile");
    const { send } = createWebview();

    await send({ type: "save", data: btoa("png") });

    expect(writeFile).not.toHaveBeenCalled();
  });

  it("shows an error when saving fails", async () => {
    vi.spyOn(window, "showSaveDialog").mockResolvedValue({ fsPath: "/a.png" });
    vi.spyOn(workspace.fs, "writeFile").mockRejectedValue(new Error("EACCES"));
    const showErrorMessage = vi.spyOn(window, "showErrorMessage");
    const { send } = createWebview();

    await send({ type: "save", data: "" });

    expect(showErrorMessage).toHaveBeenCalledWith("CodeSnap: Error: EACCES");
  });

  it("shows the errors of the webview", async () => {
    const showErrorMessage = vi.spyOn(window, "showErrorMessage");
    const { send } = createWebview();

    await send({ type: "error", message: "Copy failed" });

    expect(showErrorMessage).toHaveBeenCalledWith("Copy failed");
  });

  it("ignores unknown messages", async () => {
    const showInformationMessage = vi.spyOn(window, "showInformationMessage");
    const { posted, send } = createWebview();

    await send({ type: "copy" } as unknown as WebviewMessage);

    expect(showInformationMessage).not.toHaveBeenCalled();
    expect(posted).toEqual([]);
  });
});

describe("html", () => {
  it("only runs its own script", () => {
    const { webview } = createWebview();
    const nonce = /nonce="([^"]+)"/.exec(webview.html)?.[1];

    expect(nonce).toBeDefined();
    expect(webview.html).toContain(`script-src 'nonce-${nonce}'`);
    expect(webview.html).toContain("default-src 'none'");
  });

  it("only loads the webview's files", () => {
    const { webview } = createWebview();

    expect(webview.options).toEqual({
      enableScripts: true,
      localResourceRoots: [{ fsPath: "/extension/dist/webview" }],
    });
  });
});
