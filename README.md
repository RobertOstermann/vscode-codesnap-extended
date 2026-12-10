<p align="center">
  <img src="https://raw.githubusercontent.com/RobertOstermann/vscode-codesnap-extended/master/images/logo/icon.png" alt="CodeSnap Extended logo" width="128">
</p>

<h1 align="center">CodeSnap Extended</h1>

<p align="center">
  <strong>📸 Take beautiful screenshots of your code in VS Code, and highlight the lines that matter.</strong>
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=RobertOstermann.vscode-codesnap-extended"><img src="https://img.shields.io/badge/VS%20Code%20Marketplace-install-0078d4" alt="Install from the VS Code Marketplace"></a>
  <a href="https://github.com/RobertOstermann/vscode-codesnap-extended/blob/master/LICENSE.md"><img src="https://img.shields.io/badge/license-MIT-22c55e" alt="MIT license"></a>
  <a href="https://github.com/RobertOstermann/vscode-codesnap-extended"><img src="https://img.shields.io/badge/source-GitHub-24292f" alt="Source on GitHub"></a>
</p>

<p align="center">
  <a href="#-features">Features</a> ·
  <a href="#-quick-start">Quick start</a> ·
  <a href="#-highlighting-lines">Highlighting lines</a> ·
  <a href="#-gallery">Gallery</a> ·
  <a href="#-settings">Settings</a> ·
  <a href="#-credits">Credits</a>
</p>

![The CodeSnap view](https://raw.githubusercontent.com/RobertOstermann/vscode-codesnap-extended/master/images/ui.png)

## ✨ Features

|     |                                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 🖼️  | **A live preview** of the selection that fits anywhere, from the side bar to a wide panel, and shows exactly what the image will have |
| 📋  | **Copy or save:** copy the image to the clipboard, or save it as a PNG                                                                |
| 🖍️  | **Highlight lines** by clicking them, in three styles: focus, git-add and git-remove                                                  |
| 🎨  | **Your style:** 8 background palettes or your own color, padding, window controls, window title, line numbers and transparency        |
| 🌗  | **Follows your theme**, your editor font and its ligatures                                                                            |
| 🔄  | **Keep your changes:** optionally save what you change in the view to your VS Code settings                                           |

## 🚀 Quick start

1. **Select** the code you'd like to snap.
2. **Open CodeSnap** in any of these ways:
   - Run **CodeSnap 📸** from the command palette (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>, or <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> on macOS).
   - Right-click the selection and choose **CodeSnap 📸**.
   - Open **CodeSnap** in the activity bar.
3. **Style it** under **Settings**, if you like.
4. Click **Copy** or **Save**. 🎉

While CodeSnap is open, it follows your selection. To get the syntax highlighting, it copies the selection, then puts back what was on your clipboard.

### 💡 Tips

- **Wrap long lines:** drag the bottom-right corner of the window to make it narrower.
- **Use a shortcut:** bind `codesnap.start` in your keyboard shortcuts, for example:

  ```json
  {
    "key": "ctrl+alt+s",
    "command": "codesnap.start",
    "when": "editorHasSelection"
  }
  ```

- **Pick the main button:** `codesnap.shutterAction` sets which button comes first, `copy` or `save`.
- **Keep your changes:** turn on **Save changes to VS Code settings** (`codesnap.syncSettings`) in the view. Otherwise, changes made in the view last until CodeSnap closes.
- **Tidy the right-click menu:** set `codesnap.showInContextMenu` to `false` to remove **CodeSnap 📸** from it.

## 🎯 Highlighting lines

Click a line, or its number, to cycle through the styles:

| Clicks | Style          |
| :----: | -------------- |
|   1    | **Focus**      |
|   2    | **Git-add**    |
|   3    | **Git-remove** |
|   4    | No highlight   |

| Focus                                                                                                                            | Git-add                                                                                                                          | Git-remove                                                                                                                             |
| -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| ![Focus highlight](https://raw.githubusercontent.com/RobertOstermann/vscode-codesnap-extended/master/images/highlight-focus.png) | ![Git-add highlight](https://raw.githubusercontent.com/RobertOstermann/vscode-codesnap-extended/master/images/highlight-add.png) | ![Git-remove highlight](https://raw.githubusercontent.com/RobertOstermann/vscode-codesnap-extended/master/images/highlight-remove.png) |

## 🌈 Gallery

CodeSnap uses your theme and editor font, so every snap looks like your editor.

**[Material Theme](https://marketplace.visualstudio.com/items?itemName=Equinusocio.vsc-material-theme) + [Operator Mono](https://www.typography.com/fonts/operator/styles/operatormono)**

![Material Theme with Operator Mono](https://raw.githubusercontent.com/RobertOstermann/vscode-codesnap-extended/master/images/material_operator-mono.png)

**[Nord](https://github.com/arcticicestudio/nord-visual-studio-code) + [Cascadia Code](https://github.com/microsoft/cascadia-code)**

![Nord with Cascadia Code](https://raw.githubusercontent.com/RobertOstermann/vscode-codesnap-extended/master/images/nord_cascadia-code.png)

**Monokai + [Fira Code](https://github.com/tonsky/FiraCode)**

![Monokai with Fira Code](https://raw.githubusercontent.com/RobertOstermann/vscode-codesnap-extended/master/images/monokai_fira-code.png)

## 🔧 Settings

Most of these can also be changed in the CodeSnap view, under **Settings**. They can be set per workspace folder too.

<details>
<summary><strong>All settings</strong></summary>

<br>

**The image**

| Setting                          | Default                               | Description                                                                                              |
| -------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `codesnap.target`                | `"window"`                            | What the image contains: the `window` alone, or the `container` (the window on its background)           |
| `codesnap.backgroundPalette`     | `"magnum"`                            | The background: `magnum`, `pinky`, `passion`, `steel`, `tropic`, `forest`, `blueman`, `sand` or `custom` |
| `codesnap.containerBackground`   | `"rgba(0, 0, 0, 0)"`                  | The background when the palette is `custom`                                                              |
| `codesnap.containerPadding`      | `"2rem"`                              | The space around the window                                                                              |
| `codesnap.transparentBackground` | `false`                               | Leave the background out of the image                                                                    |
| `codesnap.boxShadow`             | `"rgba(0, 0, 0, 0.55) 0px 20px 68px"` | The window's shadow, as a CSS `box-shadow`                                                               |

**The window**

| Setting                       | Default                                          | Description                                                          |
| ----------------------------- | ------------------------------------------------ | -------------------------------------------------------------------- |
| `codesnap.windowControlStyle` | `"Windows"`                                      | The window controls: `Windows`, `OS X`, `Gray dots` or `None`        |
| `codesnap.showWindowTitle`    | `false`                                          | Show a title in the window                                           |
| `codesnap.windowTitle`        | `"${workspaceFolderBasename} - ${fileBasename}"` | The title; it can use the [variables](#window-title-variables) below |
| `codesnap.windowBorderRadius` | `"10px"`                                         | The window's rounded corners                                         |

**The lines**

| Setting                    | Default | Description                                         |
| -------------------------- | ------- | --------------------------------------------------- |
| `codesnap.showLineNumbers` | `true`  | Show line numbers                                   |
| `codesnap.realLineNumbers` | `false` | Start from the selection's line number instead of 1 |
| `codesnap.trimEmptyLines`  | `true`  | Trim empty lines at the start and the end           |

**CodeSnap**

| Setting                      | Default  | Description                                                                |
| ---------------------------- | -------- | -------------------------------------------------------------------------- |
| `codesnap.shutterAction`     | `"copy"` | The main button: `copy` the image to the clipboard, or `save` it as a file |
| `codesnap.advancedSettings`  | `false`  | Open the settings in the CodeSnap view when it starts                      |
| `codesnap.syncSettings`      | `false`  | Save the changes made in the view to your VS Code settings                 |
| `codesnap.showInContextMenu` | `true`   | Show **CodeSnap 📸** in the editor's right-click menu                      |

#### Window title variables

Use these in `codesnap.windowTitle`, as in `${fileBasename}`:

`${workspaceFolder}` · `${workspaceFolderBasename}` · `${file}` · `${relativeFile}` · `${fileBasename}` · `${fileBasenameNoExtension}` · `${fileDirname}` · `${fileExtname}` · `${lineNumber}` · `${selectedText}` · `${execPath}`

</details>

## 🙏 Credits

- [Polacode](https://github.com/octref/polacode), for the initial concept
- [Carbon](https://carbon.now.sh), for design inspiration
- [kufii/CodeSnap](https://github.com/kufii/CodeSnap) and [luisllamasbinaburo/VSCodeSnap](https://github.com/luisllamasbinaburo/VSCodeSnap)
- [VS Code's extension samples](https://github.com/microsoft/vscode-extension-samples/tree/master/decorator-sample), which were a huge help to get started
- [Everyone who contributed](https://github.com/RobertOstermann/vscode-codesnap-extended/graphs/contributors)

## 📄 License

[MIT](https://github.com/RobertOstermann/vscode-codesnap-extended/blob/master/LICENSE.md) © Robert Ostermann
