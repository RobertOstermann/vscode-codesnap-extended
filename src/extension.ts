import * as vscode from "vscode";

import { CodeSnap } from "@/views/codeSnap";
import { CodeSnapPanel } from "@/views/panel";
import { CodeSnapView } from "@/views/view";

export function activate(context: vscode.ExtensionContext) {
  const codeSnap = new CodeSnap(context.extensionUri);

  context.subscriptions.push(
    codeSnap,
    vscode.window.registerWebviewViewProvider(
      CodeSnapView.viewType,
      new CodeSnapView(codeSnap),
    ),
    vscode.commands.registerCommand("codesnap.start", () => {
      CodeSnapPanel.render(codeSnap);
    }),
  );
}
