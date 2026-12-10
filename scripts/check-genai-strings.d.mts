export const GENAI_GUARD_STRINGS: string[];
export function scanDir(
  dir: string,
  strings?: string[]
): { file: string; string: string }[];
