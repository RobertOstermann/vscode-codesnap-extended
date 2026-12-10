# Change Log

All notable changes to this project will be documented in this file.

## [Unreleased]

### New

- A new CodeSnap view, which follows the VS Code theme and fits any width, from the side bar to a wide panel
- The preview scales down to fit, so there is no zoom to set; the `codesnap.previewZoom` setting is removed
- The preview shows only what the image will have: no background when it won't be in the image, and a checkerboard where the image is transparent
- Copy and Save buttons; `codesnap.shutterAction` sets which comes first
- Pick the background from the palettes or a color of your own, and set the padding, window controls, title, line numbers, and what the image contains, in the view
- `codesnap.syncSettings`: save the changes made in the view to your VS Code settings. Changes in VS Code show in the view either way.
- **CodeSnap 📸** in the editor's right-click menu, when there is a selection; `codesnap.showInContextMenu` hides it
- Click a line number, or a line with one character such as `}`, to highlight it

### Changed

- CodeSnap puts back the text that was on your clipboard after it copies the selection
- The panel no longer takes the focus from the editor, and stays where you put it when shown again
- The extension starts when you use it, not when VS Code starts
- Settings for a workspace folder, and editor settings for a language such as `[typescript]`, now apply
- The window title leaves out variables without a value, such as the folder when none is open
- In a multi-root workspace, the window title uses the folder of the file
- `${relativeFile}` is the full path for a file outside the workspace
- Images are saved to the workspace folder by default
- Images of the window only have no shadow, which was cut off at the edges
- The view only loads its own files, under a Content Security Policy
- Requires VS Code 1.90 or newer

### Fixed

- The panel and the view staying empty when they open, or when they are shown again
- Changing a setting replacing the code with whatever was on the clipboard
- Settings changed in the view being reset when you select other code
- The window controls only showing when the window title is shown
- Code with `<`, `>` or `&` when the clipboard only has plain text
- The window's resize handle showing in images
- Long lines wrapping in images, and drawing over the next line, when they fit in the preview
- A space before lines with one character, such as `}`
- Real line numbers when empty lines are trimmed from the start of a selection
- The window title when a value contains `$`, such as `$&`
- An error when reading the editor settings without an open editor
- No error shown when an image can't be copied or saved
- Cancelling the save dialog forgetting the last used location

## [1.0.3] - 2023-03-16

- Fix image in README

## [1.0.2] - 2023-01-27

- Update README using md2perpe's [Pull Request](https://github.com/RobertOstermann/vscode-codesnap-extended/pull/1)

## [1.0.1] - 2023-01-27

- Update README. Change activation event.

## [1.0.0] - 2023-01-25

- Initial Release
