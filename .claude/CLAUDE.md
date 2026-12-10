# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A public VS Code extension (`vscode-codesnap-extended`, publisher `RobertOstermann`) that takes screenshots of code, with line highlighting.

## Commands

- `npm run build`: bundle `src/extension.ts` to `dist/extension.cjs` with esbuild, and the webview to `dist/webview/` with Vite (`vite.config.ts`), through `scripts/build.ts`. `-- --minify` and `-- --watch` are supported.
- `npm run watch`: rebuild on change. Press F5 ("Run Extension") to launch a development host.
- `npm run ts:check`: type check with TypeScript 7, for the extension and for `webview/`.
- `npm run lint` / `npm run fix`: ESLint (Prettier runs through ESLint).
- `npm test`: unit tests (Vitest).
- `npm run checks`: the same checks as the PR workflow (types, lint, tests, build, audit). Run it before finishing work. `-- --fix` fixes what it can.
- `npx @vscode/vsce package`: build a `.vsix` for local testing.

`.vscode/settings.json` and `.vscode/tasks.json` are local and not tracked: copy them from `.vscode/recommended/`. F5 needs the tasks.

## Structure

- `src/extension.ts`: `activate`, wiring only.
- `src/views/`: `codeSnap.ts` is one `CodeSnap` instance that serves every webview: the HTML, the messages, the selection and settings listeners. The editor panel (`panel.ts`) and the activity bar view (`view.ts`) only `attach` to it.
- `src/helpers/`: settings (`configuration.ts`), small helpers, and the types and `palettes.ts`, which the webview also imports (so they must not import `vscode`). The messages between the two sides are typed in `types/messages.ts`.
- `webview/`: the React UI, with Tailwind 4 and shadcn-style components over Base UI (`components/ui/`). Colors come from VS Code theme variables, mapped to shadcn tokens in `styles.css`. It runs in a browser, so it must not import `vscode` or node modules. Imports inside it use `@webview/`.
- `scripts/`: dev tooling, not part of the extension bundle.
- `test/`: the `vscode` mock for unit tests, and `example.md`, which F5 opens.

## How a snapshot works

The webview sends `ready` when it loads. The extension saves the clipboard's text, runs "Copy With Syntax Highlighting" on the selection, and posts an `update` with the settings. The webview pastes the clipboard once, keeps the HTML, replies `pasted` (and the extension puts the text back), and builds the lines with `renderSnippet` (`webview/utilities/snippet.ts`), again when a setting that changes the lines changes. `settings` messages carry setting changes without new code. The PNG is rendered with `dom-to-image-more` (`webview/utilities/snap.ts`); The image is always `#snippet-container`; for each image option, `styles.css` shapes it from its `data-` attributes, so the preview shows only what the image has. `Preview.tsx` scales it, and draws the frame and checkerboard, from outside the snapped element, so they are not in the image and the image is full size. Check changes to this by hand in the development host.

Changes made in the view are kept in the webview, or with `codesnap.syncSettings` sent as `setSetting` and saved to the VS Code settings.

## Conventions

- Use npm only (`save-exact` is on, so versions are pinned). Node is pinned in `.nvmrc`.
- Imports from `src` use the `@/` alias.
- No default exports (except config files). File names are camelCase, and files with JSX are PascalCase.
- Everything is bundled, so all packages are dev dependencies. The TanStack and Tailwind ESLint plugins are installed only because `@ostermann/eslint-config` imports them.
- Setting defaults are only in `package.json` (`contributes.configuration`); the `vscode` mock reads them from there.
- Tests live next to the code (`*.test.ts`, `*.test.tsx`). Webview tests that need a DOM start with `// @vitest-environment happy-dom`.
- Update `CHANGELOG.md` for user-facing changes.
- Do not commit unless asked.
