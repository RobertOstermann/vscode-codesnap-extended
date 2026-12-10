import { randomBytes } from "crypto";
import { homedir } from "os";
import type { Disposable, TextEditor, Webview, WebviewOptions } from "vscode";
import {
  commands,
  ConfigurationTarget,
  env,
  Uri,
  window,
  workspace,
} from "vscode";

import { Configuration } from "@/helpers/configuration";
import type { ConfigurationSettings } from "@/helpers/types/configurationSettings";
import type {
  ExtensionMessage,
  SettingChange,
  WebviewMessage,
} from "@/helpers/types/messages";
import { DEBOUNCE_TIME, Utilities } from "@/helpers/utilities";

/** How long to wait for a webview to paste before restoring the clipboard. */
export const PASTE_TIMEOUT = 2000;

/** A webview that shows CodeSnap, and whether the user can see it now. */
type Target = {
  webview: Webview;
  isVisible: () => boolean;
};

const hasOneSelection = (
  editor: TextEditor | undefined,
): editor is TextEditor =>
  editor?.selections.length === 1 && !editor.selection.isEmpty;

/**
 * Shows CodeSnap in the editor panel and the activity bar view. One instance
 * listens to the selection and the settings for both, so a selection is copied
 * once however many are open.
 */
export class CodeSnap implements Disposable {
  private readonly targets = new Set<Target>();
  /** Resolves the wait for a webview's `pasted` reply. */
  private readonly pasteWaits = new Map<Webview, () => void>();
  /** Copies run one after another, so they don't restore each other's text. */
  private queue: Promise<void> = Promise.resolve();
  private lastUsedImageUri: Uri | undefined;
  private readonly disposables: Disposable[] = [];

  constructor(private readonly extensionUri: Uri) {
    const snapDebounced = Utilities.debounce(() => {
      void this.snap(this.visibleWebviews());
    }, DEBOUNCE_TIME);

    window.onDidChangeTextEditorSelection(
      (event) => {
        // The copy command copies from the active editor only
        if (
          event.textEditor === window.activeTextEditor &&
          hasOneSelection(event.textEditor) &&
          this.visibleWebviews().length > 0
        ) {
          snapDebounced();
        }
      },
      null,
      this.disposables,
    );

    workspace.onDidChangeConfiguration(
      (event) => {
        if (
          event.affectsConfiguration("codesnap") ||
          event.affectsConfiguration("editor")
        ) {
          const settings = Configuration.getConfigurationSettings();
          for (const webview of this.visibleWebviews()) {
            void this.post(webview, { type: "settings", settings });
          }
        }
      },
      null,
      this.disposables,
    );
  }

  /** The options for a webview: scripts, and only the webview's own files. */
  public get webviewOptions(): WebviewOptions {
    return {
      enableScripts: true,
      localResourceRoots: [Uri.joinPath(this.extensionUri, "dist", "webview")],
    };
  }

  /**
   * Shows CodeSnap in `webview`, until the result is disposed. The webview asks
   * for the settings with `ready` each time it loads, also after it was hidden,
   * because a message sent before its script runs is lost.
   */
  public attach(webview: Webview, isVisible: () => boolean): Disposable {
    const target = { webview, isVisible };
    webview.options = this.webviewOptions;
    webview.html = this.html(webview);
    this.targets.add(target);

    const listener = webview.onDidReceiveMessage((message: WebviewMessage) =>
      this.onMessage(webview, message),
    );

    return {
      dispose: () => {
        this.targets.delete(target);
        this.pasteWaits.get(webview)?.();
        listener.dispose();
      },
    };
  }

  public dispose() {
    for (const disposable of this.disposables.splice(0)) disposable.dispose();
  }

  private visibleWebviews(): Webview[] {
    return Array.from(this.targets)
      .filter((target) => target.isVisible())
      .map((target) => target.webview);
  }

  private post(webview: Webview, message: ExtensionMessage) {
    return webview.postMessage(message);
  }

  private async onMessage(webview: Webview, message: WebviewMessage) {
    try {
      switch (message.type) {
        case "ready":
          if (hasOneSelection(window.activeTextEditor)) {
            await this.snap([webview]);
          } else {
            // The controls work before there is code
            await this.post(webview, {
              type: "settings",
              settings: Configuration.getConfigurationSettings(),
            });
          }
          break;
        case "pasted":
          this.pasteWaits.get(webview)?.();
          break;
        case "save":
          await this.saveImage(message.data);
          break;
        case "error":
          await window.showErrorMessage(message.message);
          break;
        case "setSetting":
          await this.setSetting(message);
          break;
        default:
          // Ignore anything else, such as a message from an older webview
          break;
      }
    } catch (error) {
      await window.showErrorMessage(`CodeSnap: ${String(error)}`);
    }
  }

  /**
   * Copies the selection with its highlighting, has the webviews paste it, then
   * puts back the text that was on the clipboard.
   */
  private snap(webviews: Webview[]): Promise<void> {
    this.queue = this.queue.then(async () => {
      if (webviews.length === 0 || !hasOneSelection(window.activeTextEditor)) {
        return;
      }

      const previous = await env.clipboard.readText();
      try {
        await commands.executeCommand(
          "editor.action.clipboardCopyWithSyntaxHighlightingAction",
        );
        const settings = Configuration.getConfigurationSettings();
        await Promise.all(
          webviews.map((webview) =>
            this.postAndWaitForPaste(webview, settings),
          ),
        );
      } finally {
        await env.clipboard.writeText(previous);
      }
    });

    return this.queue;
  }

  private postAndWaitForPaste(
    webview: Webview,
    settings: ConfigurationSettings,
  ): Promise<void> {
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timeout);
        this.pasteWaits.delete(webview);
        resolve();
      };
      const timeout = setTimeout(done, PASTE_TIMEOUT);
      this.pasteWaits.set(webview, done);

      void this.post(webview, { type: "update", settings }).then(
        (isDelivered) => {
          if (!isDelivered) done();
        },
        done,
      );
    });
  }

  /**
   * Saves a setting where it is set now: the folder, the workspace, or else the
   * user settings.
   */
  private async setSetting({ key, value }: SettingChange) {
    const scope = window.activeTextEditor?.document;
    const configuration = workspace.getConfiguration("codesnap", scope);
    const inspected = configuration.inspect(key);

    let target = ConfigurationTarget.Global;
    if (inspected?.workspaceFolderValue !== undefined) {
      target = ConfigurationTarget.WorkspaceFolder;
    } else if (inspected?.workspaceValue !== undefined) {
      target = ConfigurationTarget.Workspace;
    }

    await configuration.update(key, value, target);
  }

  private async saveImage(data: string) {
    const uri = await window.showSaveDialog({
      filters: { Images: ["png"] },
      defaultUri: this.lastUsedImageUri ?? this.defaultImageUri(),
    });
    if (!uri) return;

    this.lastUsedImageUri = uri;
    await workspace.fs.writeFile(uri, Buffer.from(data, "base64"));
  }

  /** `code.png` in the workspace folder, or else in the home folder. */
  private defaultImageUri(): Uri {
    const document = window.activeTextEditor?.document;
    const folder =
      (document && workspace.getWorkspaceFolder(document.uri)) ??
      workspace.workspaceFolders?.[0];

    return Uri.joinPath(folder?.uri ?? Uri.file(homedir()), "code.png");
  }

  private html(webview: Webview) {
    const root = [this.extensionUri, "dist", "webview"] as const;
    const stylesUri = webview.asWebviewUri(Uri.joinPath(...root, "main.css"));
    const scriptUri = webview.asWebviewUri(Uri.joinPath(...root, "main.js"));
    const nonce = randomBytes(16).toString("base64");

    // Inline styles, because the pasted code has `style` attributes. Images
    // from `data:` and `blob:`, because `dom-to-image-more` renders through
    // them.
    const policy = [
      "default-src 'none'",
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `img-src ${webview.cspSource} data: blob:`,
      `font-src ${webview.cspSource} data:`,
      `script-src 'nonce-${nonce}'`,
    ].join("; ");

    return /*html*/ `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="${policy}">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="stylesheet" href="${stylesUri.toString()}">
    <title>CodeSnap</title>
  </head>
  <body>
    <div id="root"></div>
    <script nonce="${nonce}" src="${scriptUri.toString()}"></script>
  </body>
</html>`;
  }
}
