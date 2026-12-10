import * as path from "path";
import * as vscode from "vscode";

import type { ConfigurationSettings } from "@/helpers/types/configurationSettings";
import type { EditorSettings } from "@/helpers/types/editorSettings";
import type { ExtensionSettings } from "@/helpers/types/extensionSettings";
import type { Variables } from "@/helpers/types/variables";
import { Utilities } from "@/helpers/utilities";

export class Configuration {
  /**
   * The settings for the webview. They are read for the active file, so folder
   * settings and language settings such as `[typescript]` apply.
   */
  public static getConfigurationSettings(): ConfigurationSettings {
    const editor = vscode.window.activeTextEditor;
    const extensionSettings = Configuration.getExtensionSettings(
      editor?.document,
    );

    return {
      ...Configuration.getEditorSettings(editor),
      ...extensionSettings,
      // Also when hidden, so the webview can show it without asking again
      windowTitle: editor
        ? Utilities.interpolateString(
            extensionSettings.windowTitle,
            Configuration.variables(editor),
          )
            // Without a folder, `${workspaceFolderBasename} - x` becomes `x`
            .replace(/^[\s\-–—|:·]+|[\s\-–—|:·]+$/g, "")
        : "",
    };
  }

  /**
   * The `codesnap.*` settings, with `windowTitle` as written. The defaults are
   * only in `package.json`, which VS Code always applies.
   */
  public static getExtensionSettings(
    scope?: vscode.ConfigurationScope,
  ): ExtensionSettings {
    const configuration = vscode.workspace.getConfiguration("codesnap", scope);
    const get = <K extends keyof ExtensionSettings>(
      key: K,
    ): ExtensionSettings[K] => {
      const value = configuration.get<ExtensionSettings[K]>(key);
      if (value === undefined) {
        throw new Error(`codesnap.${key} is not in package.json`);
      }

      return value;
    };

    return {
      advancedSettings: get("advancedSettings"),
      backgroundPalette: get("backgroundPalette"),
      boxShadow: get("boxShadow"),
      containerBackground: get("containerBackground"),
      containerPadding: get("containerPadding"),
      realLineNumbers: get("realLineNumbers"),
      showLineNumbers: get("showLineNumbers"),
      showWindowTitle: get("showWindowTitle"),
      shutterAction: get("shutterAction"),
      syncSettings: get("syncSettings"),
      target: get("target"),
      transparentBackground: get("transparentBackground"),
      trimEmptyLines: get("trimEmptyLines"),
      windowBorderRadius: get("windowBorderRadius"),
      windowControlStyle: get("windowControlStyle"),
      windowTitle: get("windowTitle"),
    };
  }

  /** The editor settings, with VS Code's defaults when there is no editor. */
  public static getEditorSettings(editor?: vscode.TextEditor): EditorSettings {
    const configuration = vscode.workspace.getConfiguration(
      "editor",
      editor?.document,
    );

    return {
      fontLigatures: configuration.get<boolean | string>(
        "fontLigatures",
        false,
      ),
      letterSpacing: configuration.get<number>("letterSpacing", 0),
      startLine: editor?.selection.start.line ?? 0,
      // The editor's own value, which can come from the file's indentation
      tabSize: editor?.options.tabSize ?? configuration.get("tabSize", 4),
    };
  }

  /** The values of the variables that `codesnap.windowTitle` can use. */
  public static variables(editor: vscode.TextEditor): Variables {
    const { document, selection } = editor;
    const workspaceFolder =
      vscode.workspace.getWorkspaceFolder(document.uri) ??
      vscode.workspace.workspaceFolders?.[0];
    const rootPath = workspaceFolder
      ? Utilities.normalizePath(workspaceFolder.uri.fsPath)
      : undefined;
    const file = Utilities.normalizePath(document.fileName);
    const fileBasename = path.basename(file);

    return {
      workspaceFolder: rootPath,
      workspaceFolderBasename: rootPath ? path.basename(rootPath) : undefined,
      file,
      // Relative to the file's own folder; the full path outside the workspace
      relativeFile: Utilities.normalizePath(
        vscode.workspace.asRelativePath(document.uri, false),
      ),
      fileBasename,
      fileBasenameNoExtension: path.parse(fileBasename).name,
      fileDirname: path.dirname(file),
      fileExtname: path.parse(fileBasename).ext,
      lineNumber: String(selection.active.line + 1),
      selectedText: document.getText(selection),
      execPath: process.execPath,
    };
  }
}
