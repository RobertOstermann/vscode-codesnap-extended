import type { Disposable, WebviewPanel } from "vscode";
import { ViewColumn, window } from "vscode";

import type { CodeSnap } from "@/views/codeSnap";

/** CodeSnap in an editor tab, opened with the `codesnap.start` command. */
export class CodeSnapPanel {
  private static current: CodeSnapPanel | undefined;

  private constructor(
    private readonly panel: WebviewPanel,
    private readonly attachment: Disposable,
  ) {
    panel.onDidDispose(() => this.dispose());
  }

  public static render(codeSnap: CodeSnap) {
    if (CodeSnapPanel.current) {
      // Where the user put it, and without focus, like below
      CodeSnapPanel.current.panel.reveal(undefined, true);
      return;
    }

    const panel = window.createWebviewPanel(
      "showCodeSnap",
      "CodeSnap",
      // The editor keeps the focus, so that the copy command, which runs when
      // the webview is ready, copies its selection
      { viewColumn: ViewColumn.Beside, preserveFocus: true },
      codeSnap.webviewOptions,
    );
    const attachment = codeSnap.attach(panel.webview, () => panel.visible);

    CodeSnapPanel.current = new CodeSnapPanel(panel, attachment);
  }

  private dispose() {
    CodeSnapPanel.current = undefined;
    this.attachment.dispose();
  }
}
