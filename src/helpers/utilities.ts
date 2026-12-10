import type { VariableName, Variables } from "@/helpers/types/variables";
import { variableNames } from "@/helpers/types/variables";

export const DEBOUNCE_TIME = 500;

export class Utilities {
  /**
   * Fills in the `${name}` variables. A known variable without a value becomes
   * empty; an unknown one is kept, so a typo shows.
   */
  public static interpolateString(
    template: string,
    variables: Variables,
  ): string {
    // A function, so `$&` and the like in a value are not replacement patterns
    return template.replace(/\$\{([^}]+)\}/g, (placeholder, name: string) =>
      Utilities.isVariableName(name) ? (variables[name] ?? "") : placeholder,
    );
  }

  private static isVariableName(name: string): name is VariableName {
    return (variableNames as readonly string[]).includes(name);
  }

  public static normalizePath(path: string): string {
    return path.replace(/\\+/g, "/");
  }

  public static debounce(fn: () => void, ms: number) {
    let timeout: NodeJS.Timeout;

    return () => {
      clearTimeout(timeout);
      timeout = setTimeout(fn, ms);
    };
  }
}
