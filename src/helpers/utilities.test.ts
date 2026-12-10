import { describe, expect, it } from "vitest";

import { Utilities } from "@/helpers/utilities";

describe("interpolateString", () => {
  it("replaces the known variables", () => {
    const title = Utilities.interpolateString(
      "${workspaceFolderBasename} - ${fileBasename}",
      { workspaceFolderBasename: "project", fileBasename: "index.ts" },
    );

    expect(title).toBe("project - index.ts");
  });

  it("empties a known variable without a value", () => {
    expect(Utilities.interpolateString("[${file}]", {})).toBe("[]");
  });

  it("keeps an unknown variable", () => {
    expect(Utilities.interpolateString("${fil}", { file: "a" })).toBe("${fil}");
  });

  it("does not treat $ in a value as a pattern", () => {
    expect(Utilities.interpolateString("${file}", { file: "$&$'" })).toBe(
      "$&$'",
    );
  });
});

describe("normalizePath", () => {
  it("turns backslashes into slashes", () => {
    expect(Utilities.normalizePath("C:\\\\project\\file")).toBe(
      "C:/project/file",
    );
  });
});
