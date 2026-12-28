import type { LanguageId } from "./execution/types";

// A small syntax highlighter (no dependencies). It only needs to look good
// and be readable for beginner-sized programs.

export type TokenType =
  | "plain" | "keyword" | "string" | "number"
  | "comment" | "function" | "type" | "builtin" | "preproc";
export interface Token {
  text: string;
  type: TokenType;
}

const words = (s: string) => new Set(s.split(" "));

const KEYWORDS: Record<LanguageId, Set<string>> = {
  python: words("and as assert break class continue def del elif else except finally for from global if import in is lambda None nonlocal not or pass raise return True False try while with yield"),
  c: words("auto break case const continue default do else enum extern for goto if register return sizeof static struct switch typedef union volatile while"),
  cpp: words("auto break case catch class const continue default delete do else enum explicit for friend goto if inline namespace new nullptr operator private protected public return sizeof static struct switch template this throw true false try typedef typename union using virtual while"),
  javascript: words("async await break case catch class const continue default delete do else export extends finally for function if import in instanceof let new of return super switch this throw try typeof var void while yield null undefined true false"),
};
const TYPES: Record<LanguageId, Set<string>> = {
  python: new Set(),
  c: words("int char float double void long short unsigned signed bool size_t"),
  cpp: words("int char float double void long short unsigned signed bool size_t string vector"),
  javascript: new Set(),
};
const BUILTINS: Record<LanguageId, Set<string>> = {
  python: words("print input len range int str float list dict set tuple bool abs max min sum round sorted type enumerate"),
  c: words("printf scanf puts main"),
  cpp: words("cout cin endl cerr std main printf"),
  javascript: words("console Math Number String Array Object JSON readLine parseInt parseFloat isNaN Boolean"),
};

const DQ = /"(?:\\.|[^"\\\n])*"?/.source;
const SQ = /'(?:\\.|[^'\\\n])*'?/.source;
const BACKTICK = /`(?:\\[\s\S]|[^`\\])*`?/.source;
const TRIPLE = /"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)/.source;
const HASH_COMMENT = /#[^\n]*/.source;
const SLASH_COMMENT = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/.source;
const PREPROC = /(?:^|(?<=\n))[ \t]*#[^\n]*/.source;
const NEVER = "(?!)";
const NUMBER = /\b(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/.source;
const WORD = /[A-Za-z_]\w*/.source;

// Groups: 1 comment, 2 string, 3 preprocessor, 4 number, 5 word
const build = (comment: string, string: string, preproc: string) =>
  new RegExp(`(${comment})|(${string})|(${preproc})|(${NUMBER})|(${WORD})`, "g");

const PATTERNS: Record<LanguageId, RegExp> = {
  python: build(HASH_COMMENT, [TRIPLE, DQ, SQ].join("|"), NEVER),
  c: build(SLASH_COMMENT, [DQ, SQ].join("|"), PREPROC),
  cpp: build(SLASH_COMMENT, [DQ, SQ].join("|"), PREPROC),
  javascript: build(SLASH_COMMENT, [DQ, SQ, BACKTICK].join("|"), NEVER),
};

function classifyWord(word: string, after: string, language: LanguageId): TokenType {
  if (KEYWORDS[language].has(word)) return "keyword";
  if (TYPES[language].has(word)) return "type";
  if (BUILTINS[language].has(word)) return "builtin";
  if (/^[ \t]*\(/.test(after)) return "function";
  return "plain";
}

export function highlight(code: string, language: LanguageId): Token[] {
  const pattern = PATTERNS[language];
  pattern.lastIndex = 0;
  const tokens: Token[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(code)) !== null) {
    if (match[0].length === 0) {
      pattern.lastIndex += 1;
      continue;
    }
    if (match.index > last) tokens.push({ text: code.slice(last, match.index), type: "plain" });
    let type: TokenType;
    if (match[1]) type = "comment";
    else if (match[2]) type = "string";
    else if (match[3]) type = "preproc";
    else if (match[4]) type = "number";
    else type = classifyWord(match[0], code.slice(pattern.lastIndex, pattern.lastIndex + 40), language);
    tokens.push({ text: match[0], type });
    last = pattern.lastIndex;
  }
  if (last < code.length) tokens.push({ text: code.slice(last), type: "plain" });
  return tokens;
}
