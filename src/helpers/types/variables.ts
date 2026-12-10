/** The variables that `codesnap.windowTitle` can use, as in `${fileBasename}`. */
export const variableNames = [
  "workspaceFolder",
  "workspaceFolderBasename",
  "file",
  "relativeFile",
  "fileBasename",
  "fileBasenameNoExtension",
  "fileDirname",
  "fileExtname",
  "lineNumber",
  "selectedText",
  "execPath",
] as const;

export type VariableName = (typeof variableNames)[number];

/** The value of each variable, or `undefined` when it has none. */
export type Variables = Partial<Record<VariableName, string>>;
