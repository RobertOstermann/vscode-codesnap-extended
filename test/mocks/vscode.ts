/**
 * A small stand-in for the `vscode` module, for the unit tests. It only has
 * what the code under test uses.
 */

import packageJson from "../../package.json";

/** The settings that tests set, by full name, such as `editor.fontLigatures`. */
export const settings = new Map<string, unknown>();

/** The defaults that `package.json` contributes, as VS Code applies them. */
const defaults = new Map<string, unknown>(
  packageJson.contributes.configuration.flatMap((section) =>
    Object.entries(section.properties).map(([key, { default: value }]) => [
      key,
      value,
    ]),
  ),
);

type Folder = { uri: { fsPath: string } };

/** A language scope, such as a `TextDocument`. */
type Scope = { languageId?: string } | null | undefined;

const read = (name: string, scope: Scope): unknown => {
  const language = scope?.languageId
    ? (settings.get(`[${scope.languageId}]`) as
        Record<string, unknown> | undefined)
    : undefined;

  return language?.[name] ?? settings.get(name) ?? defaults.get(name);
};

const folderOf = (fsPath: string) =>
  workspace.workspaceFolders?.find((folder) =>
    fsPath.startsWith(`${folder.uri.fsPath}/`),
  );

/** A function that takes any arguments, which tests can spy on. */
type Stub<T> = (...args: unknown[]) => T;

const resolves: Stub<Promise<unknown>> = async () => undefined;

/** An event that tests can fire, like `vscode.EventEmitter`. */
export function createEvent<T>() {
  const listeners = new Set<(value: T) => unknown>();
  const event = (
    listener: (value: T) => unknown,
    _thisArgs?: unknown,
    disposables?: { dispose: () => void }[],
  ) => {
    listeners.add(listener);
    const disposable = { dispose: () => void listeners.delete(listener) };
    disposables?.push(disposable);

    return disposable;
  };
  const fire = (value: T) => {
    for (const listener of listeners) listener(value);
  };

  return { event, fire, clear: () => listeners.clear() };
}

/** What `update` wrote, by full name and target. */
export const updates: { name: string; value: unknown; target: number }[] = [];

export const ConfigurationTarget = {
  Global: 1,
  Workspace: 2,
  WorkspaceFolder: 3,
} as const;

/** The setting names that tests treat as set in the workspace. */
export const workspaceSettings = new Set<string>();

export const onDidChangeConfiguration = createEvent<{
  affectsConfiguration: (section: string) => boolean;
}>();

export const workspace = {
  workspaceFolders: undefined as Folder[] | undefined,
  getConfiguration: (section?: string, scope?: Scope) => {
    const name = (key: string) => (section ? `${section}.${key}` : key);

    return {
      get: (key: string, defaultValue?: unknown): unknown =>
        read(name(key), scope) ?? defaultValue,
      inspect: (key: string) => ({
        workspaceValue: workspaceSettings.has(name(key))
          ? settings.get(name(key))
          : undefined,
      }),
      update: async (key: string, value: unknown, target: number) => {
        updates.push({ name: name(key), value, target });
        settings.set(name(key), value);
      },
    };
  },
  getWorkspaceFolder: (uri: { fsPath: string }) => folderOf(uri.fsPath),
  asRelativePath: (uri: { fsPath: string }) => {
    const folder = folderOf(uri.fsPath);

    return folder ? uri.fsPath.slice(folder.uri.fsPath.length + 1) : uri.fsPath;
  },
  onDidChangeConfiguration: onDidChangeConfiguration.event,
  fs: {
    writeFile: resolves,
  },
};

export const commands = {
  executeCommand: resolves,
};

/** The text on the clipboard. */
export const env = {
  clipboard: {
    text: "",
    readText: async () => env.clipboard.text,
    writeText: async (text: string) => {
      env.clipboard.text = text;
    },
  },
};

type MockUri = { fsPath: string };

export const Uri = {
  file: (fsPath: string): MockUri => ({ fsPath }),
  joinPath: (base: MockUri, ...paths: string[]): MockUri => ({
    fsPath: [base.fsPath, ...paths].join("/"),
  }),
};

export const onDidChangeTextEditorSelection = createEvent<{
  textEditor: unknown;
  selections: unknown[];
}>();

export const window = {
  activeTextEditor: undefined as unknown,
  onDidChangeTextEditorSelection: onDidChangeTextEditorSelection.event,
  showErrorMessage: resolves,
  showInformationMessage: resolves,
  showSaveDialog: resolves,
};
