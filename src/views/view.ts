import type { WebviewView, WebviewViewProvider } from "vscode";

import type { CodeSnap } from "@/views/codeSnap";

/** CodeSnap in the activity bar. */
export class CodeSnapView implements WebviewViewProvider {
  public static readonly viewType = "codesnap.snapView";

  constructor(private readonly codeSnap: CodeSnap) {}

  public resolveWebviewView(view: WebviewView) {
    // While hidden, the view gets nothing; when shown again it reloads and
    // sends `ready`
    const attachment = this.codeSnap.attach(view.webview, () => view.visible);
    view.onDidDispose(() => attachment.dispose());
  }
}
