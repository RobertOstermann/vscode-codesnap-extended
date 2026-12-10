import { describe, expect, it } from "vitest";

import { backgroundOf, palettes } from "@/helpers/palettes";

describe("backgroundOf", () => {
  it("uses the gradient of the palette", () => {
    expect(
      backgroundOf({ backgroundPalette: "sand", containerBackground: "red" }),
    ).toBe(palettes.sand);
  });

  it("uses the background setting with the custom palette", () => {
    expect(
      backgroundOf({ backgroundPalette: "custom", containerBackground: "red" }),
    ).toBe("red");
  });

  it("has a gradient for each palette in package.json but custom", async () => {
    const packageJson = await import("../../package.json");
    const names = packageJson.contributes.configuration[0]?.properties[
      "codesnap.backgroundPalette"
    ].enum.filter((name) => name !== "custom");

    expect(Object.keys(palettes)).toEqual(names);
  });
});
