import { afterEach, describe, expect, it } from "vitest";

import { Configuration } from "@/helpers/configuration";
import { settings, window, workspace } from "~/mocks/vscode";

/** An editor on `fileName`, with `text` selected on line 5. */
function createEditor(fileName: string, text = "const a = 1;") {
  const selection = { isEmpty: false, start: { line: 4 }, active: { line: 4 } };

  return {
    selection,
    selections: [selection],
    options: {},
    document: {
      languageId: "typescript",
      fileName,
      uri: { fsPath: fileName },
      getText: () => text,
    },
  };
}

const open = (fileName: string, text?: string) => {
  window.activeTextEditor = createEditor(fileName, text);
};

afterEach(() => {
  settings.clear();
  window.activeTextEditor = undefined;
  workspace.workspaceFolders = undefined;
});

describe("getExtensionSettings", () => {
  it("uses the defaults from package.json", () => {
    expect(Configuration.getExtensionSettings()).toMatchObject({
      containerPadding: "2rem",
      syncSettings: false,
      showLineNumbers: true,
      target: "window",
    });
  });
});

describe("getEditorSettings", () => {
  it("reads the editor settings without an open editor", () => {
    settings.set("editor.letterSpacing", 2);

    expect(Configuration.getEditorSettings()).toEqual({
      fontLigatures: false,
      letterSpacing: 2,
      startLine: 0,
      tabSize: 4,
    });
  });

  it("prefers the setting of the file's language", () => {
    open("/project/index.ts");
    settings.set("editor.letterSpacing", 2);
    settings.set("[typescript]", { "editor.letterSpacing": 3 });

    expect(Configuration.getConfigurationSettings().letterSpacing).toBe(3);
  });

  it("starts from the selection's line", () => {
    open("/project/index.ts");

    expect(Configuration.getConfigurationSettings().startLine).toBe(4);
  });
});

describe("windowTitle", () => {
  const title = () => Configuration.getConfigurationSettings().windowTitle;

  it("is empty without an editor", () => {
    expect(title()).toBe("");
  });

  it("is filled in when hidden, so the webview can show it", () => {
    open("/project/index.ts");

    expect(title()).toBe("index.ts");
  });

  it("fills in the variables", () => {
    workspace.workspaceFolders = [{ uri: { fsPath: "/project" } }];
    open("/project/src/index.ts");
    settings.set(
      "codesnap.windowTitle",
      "${workspaceFolderBasename}: ${relativeFile} (${fileExtname}, line ${lineNumber})",
    );

    expect(title()).toBe("project: src/index.ts (.ts, line 5)");
  });

  it("uses the folder of the file in a multi-root workspace", () => {
    workspace.workspaceFolders = [
      { uri: { fsPath: "/client" } },
      { uri: { fsPath: "/server" } },
    ];
    open("/server/main.ts");
    settings.set(
      "codesnap.windowTitle",
      "${workspaceFolderBasename} - ${relativeFile}",
    );

    expect(title()).toBe("server - main.ts");
  });

  it("leaves out the folder without a workspace", () => {
    open("Untitled-1");
    settings.set(
      "codesnap.windowTitle",
      "${workspaceFolderBasename} ${fileBasename}",
    );

    expect(title()).toBe("Untitled-1");
  });

  it("keeps $ patterns in values", () => {
    open("/project/index.ts", "a$&b");
    settings.set("codesnap.windowTitle", "${selectedText}");

    expect(title()).toBe("a$&b");
  });
});
