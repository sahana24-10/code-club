/**
 * Tag for multi-line code samples: src`...` keeps backslashes (like \n in C)
 * exactly as typed and trims the first/last blank line.
 * Do not use backticks or ${...} inside these samples.
 */
export const src = (strings: TemplateStringsArray): string =>
  String.raw(strings).replace(/^\n/, "").replace(/\s+$/, "");
