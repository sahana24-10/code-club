import type { LanguageId } from "../execution/types";
import { analyzeBrackets, closeLine, lineOf } from "./brackets";

// Turns a raw error message (from the JavaScript worker, Python or gcc/g++ via Judge0,
// or the visualizer's parser) into a clear, beginner-friendly explanation.
// Honest by design: when we cannot identify the cause, we say so instead of guessing.

export interface Explanation {
  /** Short error name, e.g. "SyntaxError". */
  type: string;
  line: number | null;
  column: number | null;
  /** The offending source line, if known. */
  snippet: string | null;
  what: string;
  why: string;
  fix: string;
  /** A corrected line of code, ONLY when we are sure what the fix is. */
  example: string | null;
  /** The original message, unchanged. */
  technical: string;
  /** False when we could not identify the cause and are giving general advice. */
  confident: boolean;
}

interface Hint {
  line?: number | null;
  column?: number | null;
}
interface Parsed {
  type: string;
  message: string;
  line: number | null;
  column: number | null;
}
type Rule = Omit<Partial<Explanation>, "type" | "technical"> & { what: string };

const q = (s: string) => "`" + s + "`";

// ------------------------------------------------------------------ parsing
function parseJs(t: string, hint: Hint): Parsed {
  const m = /(?:^|\n)\s*(?:Uncaught )?(\w*Error): ([^\n]*)/.exec(t) ?? /^(\w*Error)\b[:\s]*([^\n]*)/.exec(t);
  let message = (m?.[2] ?? t).trim();
  let line = hint.line ?? null;
  let column = hint.column ?? null;
  const around = /\(around line (\d+)\)/.exec(message);
  if (around) {
    line = line ?? Number(around[1]);
    message = message.replace(around[0], "").trim();
  }
  const loc = /\s*\((\d+):(\d+)\)\s*$/.exec(message); // acorn style: "(3:5)"
  if (loc) {
    line = line ?? Number(loc[1]);
    column = column ?? Number(loc[2]) + 1;
    message = message.replace(loc[0], "");
  }
  return { type: m?.[1] ?? "Error", message, line, column };
}

function parsePython(t: string, hint: Hint): Parsed {
  const lines = t.split("\n").map((l) => l.replace(/\s+$/, ""));
  let last = "";
  for (let i = lines.length - 1; i >= 0; i--) {
    if (/^\w*(Error|Exception|Exit|Interrupt|Warning)\b/.test(lines[i]) || /^\w+Error:/.test(lines[i])) {
      last = lines[i];
      break;
    }
  }
  const m = /^(\w*(?:Error|Exception))(?::\s*(.*))?$/.exec(last);
  const fileLines = [...t.matchAll(/File "[^"]*", line (\d+)/g)].map((x) => Number(x[1]));
  const line = hint.line ?? (fileLines.length ? fileLines[fileLines.length - 1] : null);
  let column = hint.column ?? null;
  const caret = lines.findIndex((l) => /^\s*\^+\s*$/.test(l));
  if (column === null && caret >= 0) column = lines[caret].indexOf("^") - (/^\s*/.exec(lines[caret - 1] ?? "")?.[0].length ?? 0) + 1;
  return { type: m?.[1] ?? "Error", message: (m?.[2] ?? last ?? t).trim(), line, column: column && column > 0 ? column : null };
}

function parseC(t: string, hint: Hint): Parsed {
  const m = /(?:^|\n)(?:[^\s:]+):(\d+):(?:(\d+):)?\s*(?:fatal )?error:\s*([^\n]*)/.exec(t);
  if (m) return { type: "Compilation error", message: m[3].trim(), line: hint.line ?? Number(m[1]), column: hint.column ?? (m[2] ? Number(m[2]) : null) };
  const ld = /undefined reference to [`'‘]([^'’`]+)['’]/.exec(t);
  if (ld) return { type: "Linker error", message: `undefined reference to '${ld[1]}'`, line: hint.line ?? null, column: null };
  const run = /(Runtime Error \(\w+\)|Segmentation fault|Floating point exception|Aborted|SIGSEGV|SIGFPE|SIGABRT|NZEC)/.exec(t);
  if (run) return { type: "Runtime error", message: run[1], line: hint.line ?? null, column: null };
  return { type: "Error", message: t.split("\n").find((l) => l.trim()) ?? t, line: hint.line ?? null, column: hint.column ?? null };
}

// --------------------------------------------------------------- JavaScript
const similar = (name: string, code: string): string | null => {
  const declared = new Set<string>();
  for (const m of code.matchAll(/\b(?:let|const|var|function|def)\s+([A-Za-z_$][\w$]*)/g)) declared.add(m[1]);
  for (const m of code.matchAll(/\(([^)]*)\)\s*(?:=>|\{)/g)) for (const p of m[1].split(",")) if (/^\s*[A-Za-z_$][\w$]*\s*$/.test(p)) declared.add(p.trim());
  let best: string | null = null;
  let bestD = 3;
  if (name.length < 3) return null; // one or two letters are too short to guess from
  for (const d of declared) {
    if (d === name) continue;
    const dist = lev(name.toLowerCase(), d.toLowerCase());
    if (dist < bestD && dist <= Math.floor(name.length / 3) + (dist === 0 ? 1 : 0) || (dist === 0 && d !== name)) {
      bestD = dist;
      best = d;
    }
  }
  return best;
};
function lev(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

function jsSyntax(p: Parsed, code: string): Rule | null {
  const msg = p.message;
  const br = analyzeBrackets(code, "javascript");
  const unclosed = br.unclosed[br.unclosed.length - 1];
  const names: Record<string, string> = { "(": "parenthesis", "[": "square bracket", "{": "curly bracket" };
  const closers: Record<string, string> = { "(": ")", "[": "]", "{": "}" };

  const unclosedRule = (): Rule | null => {
    if (!unclosed) return null;
    const lineText = lineOf(code, unclosed.line);
    const closer = closers[unclosed.ch];
    const before = lineText ? lineText.slice(0, unclosed.col - 1).trimEnd() : "";
    const callName = unclosed.ch === "(" ? /([A-Za-z_$][\w$.]*)$/.exec(before)?.[1] : null;
    const what = callName
      ? `You opened ${q(callName + "(")} on line ${unclosed.line} but never closed it with ${q(")")}.`
      : `The ${names[unclosed.ch]} ${q(unclosed.ch)} on line ${unclosed.line} is never closed with ${q(closer)}.`;
    const sameLine = unclosed.ch === "(" || unclosed.ch === "[";
    return {
      what,
      why: `Every ${q(unclosed.ch)} needs a matching ${q(closer)}, and JavaScript reached the end of the code (or the next statement) before finding it.`,
      fix: sameLine && lineText ? `Add a closing ${q(closer)} at the end of line ${unclosed.line}.` : `Add the missing ${q(closer)} where that block should end.`,
      example: sameLine && lineText ? closeLine(lineText.trim(), closer, "javascript") : null,
      line: unclosed.line,
      column: unclosed.col,
    };
  };

  if (/missing \) after argument list|missing \) after condition|missing \) in parenthetical/.test(msg) || /^Unexpected end of input/.test(msg)) {
    const r = unclosedRule();
    if (r) return r;
    if (/Unexpected end of input/.test(msg)) return { what: "The code ends too early: JavaScript was still waiting for something to finish.", why: "A bracket, quote or block is probably left open, but I could not find which one.", fix: "Check that every opening ( [ { has a closing partner and every quote is closed.", confident: false };
  }
  let m = /^Unexpected token '?([^']*)'?$/.exec(msg);
  if (m) {
    const tok = m[1];
    if (tok === "}" || tok === ")" || tok === "]") {
      const stray = br.stray.find((s) => s.ch === tok);
      const mm = br.mismatched[0];
      if (stray) return { what: `There is an extra closing ${q(tok)} on line ${stray.line} that has nothing to close.`, why: "A closing bracket must match an opening one before it. Here every opener has already been closed (or there was none).", fix: `Remove the extra ${q(tok)}, or check the opening brackets above it.`, line: stray.line, column: stray.col };
      if (mm) return { what: `The ${q(mm.close.ch)} on line ${mm.close.line} does not match the ${q(mm.open.ch)} opened on line ${mm.open.line}.`, why: "Brackets must be closed in the opposite order that they were opened.", fix: `Change the closing bracket on line ${mm.close.line} to ${q(closers[mm.open.ch])}, or fix the brackets in between.`, line: mm.close.line, column: mm.close.col };
      const r = unclosedRule();
      if (r) return { ...r, what: `${r.what} (JavaScript noticed the problem at the ${q(tok)} near line ${p.line ?? "?"}.)` };
      return { what: `JavaScript found a ${q(tok)} where it did not expect one.`, why: "That usually means the brackets around this place don't match up.", fix: "Check the opening and closing brackets around this line.", confident: false };
    }
    if (tok === "else") return { what: `There is an ${q("else")} without a matching ${q("if")}.`, why: `An else must come straight after the closing } of an if block.`, fix: `Make sure the ${q("if")} block is closed with } just before the else, and no other code is between them.` };
    if (tok === "=") return { what: `JavaScript found ${q("=")} where it did not expect an assignment.`, why: "You can only assign (=) to a variable name or an array item, not to a value or expression.", fix: `To compare two values use ${q("===")} instead of ${q("=")}.` };
    if (tok === ";" || tok === ",") return { what: `A ${q(tok)} appears in a place where JavaScript expected something else.`, why: "Often a value or expression is missing just before it.", fix: "Check the part just before this symbol: is a value or name missing?", confident: false };
    if (tok.length > 0 && /^[A-Za-z_$]/.test(tok)) return { what: `The word ${q(tok)} is not allowed in this position.`, why: `${q(tok)} is a JavaScript keyword with a special meaning, so it can't be used here.`, fix: "Check the line for a missing operator, or rename the variable if you were using that word as a name." };
    return { what: `JavaScript found an unexpected ${q(tok || "symbol")}.`, why: "The code before it is probably unfinished or has a symbol in the wrong place.", fix: "Look at the symbols around this spot and compare them with working examples.", confident: false };
  }
  if ((m = /^Unexpected identifier(?: '(.+)')?$/.exec(msg))) {
    const id = m[1];
    return { what: `${id ? q(id) : "A name"} appears where JavaScript did not expect it.`, why: "Two things are sitting next to each other with nothing between them. For example, a comma, an operator like +, or a closing quote may be missing just before it.", fix: `Look at the text just before ${id ? q(id) : "that name"}: separate the two parts with the right symbol (a ${q(",")}, an operator, or ${q(";")}).`, confident: false };
  }
  if (/^Unexpected (string|number)$/.test(msg) || /Unexpected template string/.test(msg)) return { what: `A ${/string/.test(msg) ? "string" : "number"} appears right after another value with nothing in between.`, why: "JavaScript needs an operator (like +), a comma, or a semicolon between two values.", fix: "Join them with + (for text), separate them with a comma (in a list or function call), or end the first statement with a semicolon.", confident: false };
  if (/Invalid or unexpected token|Unterminated string constant|Unterminated template/.test(msg) || br.unterminatedString) {
    const u = br.unterminatedString;
    if (u) {
      const lt = lineOf(code, u.line);
      return { what: `The text that starts with ${q(u.ch)} on line ${u.line} is never closed.`, why: `A string must end with the same quote character it started with, on the same line.`, fix: `Add a closing ${q(u.ch)} at the end of the text.`, example: lt ? closeLine(lt.trim(), u.ch, "javascript").replace(/;?$/, "") + (lt.trim().endsWith(";") ? "" : ";") : null, line: u.line, column: u.col };
    }
    return { what: "JavaScript found a character it cannot use here.", why: "This is usually a stray symbol, or a 'curly' quote copied from a document instead of a normal quote.", fix: `Retype the quotes as plain ${q('"')} or ${q("'")} and remove unusual characters.`, confident: false };
  }
  if ((m = /Identifier '(.+)' has already been declared/.exec(msg))) return { what: `You declared ${q(m[1])} more than once in the same place.`, why: `let and const don't allow two variables with the same name in one scope.`, fix: `Give the second variable a different name, or remove ${q("let")}/${q("const")} on the second line to just assign a new value.` };
  if (/Missing initializer in const/.test(msg)) return { what: `A ${q("const")} variable was declared without a value.`, why: "A const can never change later, so it must get its value right when it's created.", fix: `Give it a value, e.g. ${q("const x = 5;")}, or use ${q("let")} if you want to assign it later.` };
  if (/missing \) after argument list/.test(msg)) return { what: "A function call is missing its closing parenthesis ).", why: "Every ( needs a matching ).", fix: "Add ) at the end of the function call.", confident: false };
  if (/Illegal return|'return' outside of function/.test(msg)) return { what: `${q("return")} is used outside of a function.`, why: "return only works inside a function body.", fix: "Move the return into a function, or remove it." };
  if (/Unexpected end of input|Unexpected token \(/.test(msg)) return { what: "The code ends before JavaScript expected.", why: "Something is unfinished.", fix: "Check the end of your code for a missing bracket or value.", confident: false };
  const stray = br.stray[0];
  if (stray) return { what: `There is an extra closing ${q(stray.ch)} on line ${stray.line}.`, why: "It has no matching opening bracket.", fix: `Remove it or add the missing opening bracket.`, line: stray.line, column: stray.col };
  const ur = unclosedRule();
  if (ur) return ur;
  return null;
}

function jsRuntime(p: Parsed, code: string): Rule | null {
  const msg = p.message;
  let m: RegExpExecArray | null;
  if ((m = /^(\S+) is not defined$/.exec(msg))) {
    const name = m[1];
    const sug = similar(name, code);
    return { what: `You use ${q(name)}, but no variable, function or parameter called ${q(name)} exists at that point.`, why: sug ? `There is a name called ${q(sug)} in your code. JavaScript is case-sensitive and spelling-sensitive, so ${q(name)} and ${q(sug)} are different things.` : "It may be spelled differently, declared later in the code, or declared inside a different block or function where it can't be seen.", fix: sug ? `If you meant ${q(sug)}, fix the spelling. Otherwise declare ${q(name)} before using it.` : `Declare it before you use it, for example ${q(`let ${name} = 0;`)}.`, example: sug ? null : `let ${name} = 0;` };
  }
  if ((m = /Cannot access '(.+)' before initialization/.exec(msg))) return { what: `You use ${q(m[1])} on a line that runs before the line that creates it.`, why: "let and const variables only exist after their declaration line has run.", fix: `Move the ${q(`let ${m[1]} = ...`)} line above the first place that uses ${q(m[1])}.` };
  if (/Assignment to constant variable/.test(msg)) return { what: `You tried to give a new value to a variable that was declared with ${q("const")}.`, why: "A const keeps its first value forever.", fix: `Declare it with ${q("let")} instead of ${q("const")} if it needs to change.` };
  if ((m = /^(.+) is not a function$/.exec(msg))) return { what: `${q(m[1])} is not a function, but the code tries to call it with ( ).`, why: "The thing in front of the brackets holds something else (a number, text, undefined...), or the method name is misspelled or doesn't exist on this type.", fix: `Check the spelling and capitalisation of ${q(m[1])}. You can print ${q(`typeof ${m[1].split(".")[0]}`)} to see what it really is.`, confident: true };
  if ((m = /Cannot read propert(?:y|ies) of (undefined|null) \(reading '(.+)'\)/.exec(msg))) return { what: `The code reads ${q("." + m[2])} from a value that is ${m[1]}.`, why: `Something before ${q("." + m[2])} has no value. Common reasons: an array index that is past the end, a variable that was never given a value, or a function that returned nothing.`, fix: `Find what comes just before ${q("." + m[2])} on this line and check that it really holds a value there (print it with console.log).` };
  if ((m = /Cannot set propert(?:y|ies) of (undefined|null) \(setting '(.+)'\)/.exec(msg))) return { what: `The code tries to store a value in ${q("." + m[2])} of something that is ${m[1]}.`, why: "The array or object you are writing into does not exist (it is undefined).", fix: "Create the array or object first (for example with [] or {}) before storing into it." };
  if (/Maximum call stack size exceeded/.test(msg)) return { what: "A function kept calling itself and never stopped, until JavaScript ran out of space for calls.", why: "A recursive function needs a base case (a condition that returns without calling itself), and each call must move closer to it.", fix: "Add or fix the base case, and make sure the argument changes (for example n - 1) in every recursive call." };
  if ((m = /^(.+) is not iterable$/.exec(msg))) return { what: `${q(m[1])} cannot be looped over with for...of or spread.`, why: "Only arrays and strings can be used here, but this value is something else.", fix: "Use an array or string, or Object.keys(obj) to loop over an object's keys." };
  if (/Invalid array length/.test(msg)) return { what: "An array was given a length that is not allowed.", why: "Array length must be a whole number from 0 upwards.", fix: "Check the number you pass to new Array(...) or .length." };
  if (/Cannot convert undefined or null to object/.test(msg)) return { what: "A function that needs an object received undefined or null instead.", why: "The variable passed in has no value.", fix: "Check that the variable was created and given a value before using it." };
  return null;
}

// ------------------------------------------------------------------- Python
function pySyntax(p: Parsed, code: string, raw: string): Rule | null {
  const msg = p.message;
  const br = analyzeBrackets(code, "python");
  const closers: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
  let m: RegExpExecArray | null;
  if ((m = /'(.)' was never closed/.exec(msg)) || /unexpected EOF while parsing/.test(msg) || (/invalid syntax|unexpected EOF/.test(msg) && br.unclosed.length)) {
    const o = (m ? br.unclosed.find((s) => s.ch === m![1]) : null) ?? br.unclosed[br.unclosed.length - 1];
    if (o) {
      const lt = lineOf(code, o.line);
      const before = lt ? lt.slice(0, o.col - 1).trimEnd() : "";
      const callName = o.ch === "(" ? /([A-Za-z_][\w.]*)$/.exec(before)?.[1] : null;
      return { what: callName ? `You opened ${q(callName + "(")} on line ${o.line} but never closed it with ${q(")")}.` : `The ${q(o.ch)} on line ${o.line} is never closed with ${q(closers[o.ch])}.`, why: `Every ${q(o.ch)} needs a matching ${q(closers[o.ch])}.`, fix: `Add ${q(closers[o.ch])} at the end of line ${o.line}.`, example: lt ? closeLine(lt.trim(), closers[o.ch], "python") : null, line: o.line, column: o.col };
    }
  }
  if (/unterminated string literal|EOL while scanning string literal/.test(msg) || br.unterminatedString) {
    const u = br.unterminatedString;
    return { what: u ? `The text that starts with ${q(u.ch)} on line ${u.line} is never closed.` : "A piece of text is missing its closing quote.", why: "A string must end with the same quote it started with, on the same line.", fix: `Add the closing ${q(u?.ch ?? '"')} at the end of the text.`, line: u?.line ?? p.line, column: u?.col ?? p.column };
  }
  if (/expected an indented block/.test(msg)) return { what: `After a line ending with ${q(":")}, Python expects the next line to be indented, but it isn't.`, why: "Python uses the spaces at the start of a line to know which code belongs inside an if, for, while or def.", fix: "Indent the line(s) that belong inside, using 4 spaces.", example: null };
  if (/unexpected indent/.test(msg)) return { what: "This line is indented more than the line before it, without a reason.", why: "Indentation in Python must only increase after a line that ends with a colon (:).", fix: "Remove the extra spaces so the line lines up with the code above it." };
  if (/unindent does not match|inconsistent use of tabs/.test(msg)) return { what: "The indentation of this line does not line up with any earlier block.", why: "Lines in the same block must start with exactly the same number of spaces (and don't mix tabs and spaces).", fix: "Line this up with the block it belongs to, using the same number of spaces." };
  if (/expected ':'/.test(msg)) return { what: `A ${q(":")} is missing at the end of the line.`, why: "if, elif, else, for, while, def and class lines must end with a colon.", fix: `Add ${q(":")} at the end of that line.`, example: null };
  if (/Missing parentheses in call to 'print'/.test(msg)) return { what: `${q("print")} needs brackets in Python 3.`, why: "In Python 3, print is a function and is called with ( ).", fix: `Write ${q('print("text")')}.` };
  if (/Perhaps you forgot a comma/.test(msg)) return { what: "Two values are next to each other with nothing between them.", why: "Inside a list, tuple or function call, values must be separated by commas.", fix: "Add a comma between the values on the line shown." };
  if ((m = /unmatched '(.)'/.exec(msg))) return { what: `There is an extra closing ${q(m[1])} that has nothing to close.`, why: "Every closing bracket must match an earlier opening one.", fix: "Remove the extra bracket, or add the missing opening one." };
  if (/cannot assign to (.+?)( here|$)/.test(msg)) return { what: "You can only store a value into a variable name, not into this.", why: `Python found ${q(/cannot assign to (.+?)( here|$)/.exec(msg)![1])} on the left of ${q("=")}.`, fix: `The variable goes on the LEFT of ${q("=")} and the value on the right. To compare, use ${q("==")}.` };
  if (/invalid syntax/.test(msg)) {
    const lt = lineOf(code, p.line);
    return { what: `Python cannot understand line ${p.line ?? "?"}${lt ? `: ${q(lt.trim())}` : ""}.`, why: "The words or symbols on this line are in an order Python does not allow. The exact problem is usually at the spot of the ^ marker, or just before it.", fix: "Compare this line with a working example. Look for a missing colon, operator, or comma, or a keyword used in the wrong place.", confident: false };
  }
  void raw;
  return null;
}

function pyRuntime(p: Parsed, code: string): Rule | null {
  const { type, message: msg } = p;
  let m: RegExpExecArray | null;
  if (type === "NameError" && (m = /name '(.+)' is not defined/.exec(msg))) {
    const sug = similar(m[1], code.replace(/\b(\w+)\s*=/g, "let $1 ="));
    return { what: `You use ${q(m[1])}, but no variable or function called ${q(m[1])} exists at that point.`, why: sug ? `There is a name called ${q(sug)}. Python is case-sensitive, so ${q(m[1])} and ${q(sug)} are different.` : "It may be misspelled, created later in the code, or created inside a different function where it can't be seen.", fix: sug ? `If you meant ${q(sug)}, fix the spelling. Otherwise give ${q(m[1])} a value before this line.` : `Give it a value before this line, for example ${q(`${m[1]} = 0`)}.`, example: sug ? null : `${m[1]} = 0` };
  }
  if (type === "UnboundLocalError" || /local variable '(.+)' referenced before assignment/.test(msg)) { const v = /'(.+)'/.exec(msg)?.[1] ?? "the variable"; return { what: `Inside a function, ${q(v)} is used before it gets a value.`, why: "If a function assigns to a name anywhere, Python treats it as local to that function, so it must be given a value before it is read.", fix: `Give ${q(v)} a value inside the function before using it (or pass it in as a parameter).` }; }
  if (type === "ZeroDivisionError") return { what: "The code divides a number by zero.", why: "Division by zero has no answer, so Python stops with an error.", fix: "Check the value on the right of / // or %. Use an if to avoid dividing when it is 0." };
  if (type === "IndexError") return { what: `The code asks for an item at a position that does not exist${/list index/.test(msg) ? " in the list" : ""}.`, why: "List positions start at 0 and the last valid position is len(list) - 1. The position used here is too big (or too small).", fix: "Check the index. Use len(my_list) to see how many items there are, and keep the index between 0 and len(my_list) - 1." };
  if (type === "KeyError") return { what: `The dictionary does not have the key ${q(msg)}.`, why: "Reading a key that was never added causes a KeyError.", fix: `Check the spelling of the key, add it first, or use ${q("my_dict.get(key, 0)")} which returns a default instead of an error.` };
  if (type === "ValueError" && (m = /invalid literal for int\(\) with base 10: (.+)/.exec(msg))) return { what: `Python cannot turn ${m[1]} into a whole number.`, why: "int() only accepts text that looks like a whole number, like '42'. Spaces, letters or decimal points make it fail.", fix: "Check the text you pass to int(). If it comes from input(), make sure the Input box contains a number." };
  if (type === "ValueError" && (m = /could not convert string to float: (.+)/.exec(msg))) return { what: `Python cannot turn ${m[1]} into a decimal number.`, why: "float() needs text that looks like a number, like '3.5'.", fix: "Check the text you pass to float()." };
  if (type === "ValueError" && /not enough values to unpack|too many values to unpack/.test(msg)) return { what: "The number of names on the left does not match the number of values on the right.", why: msg, fix: "Make both sides have the same number of items." };
  if (type === "TypeError") {
    if ((m = /unsupported operand type\(s\) for (.+?): '(\w+)' and '(\w+)'/.exec(msg))) return { what: `The operator ${q(m[1])} cannot be used between a ${m[2]} and a ${m[3]}.`, why: `One side is ${m[2]} and the other is ${m[3]}. Python does not know how to combine those.`, fix: m[2] === "str" || m[3] === "str" ? `Convert the text to a number with ${q("int()")} or ${q("float()")}, or the number to text with ${q("str()")}.` : "Make sure both sides are the same kind of value." };
    if (/can only concatenate str \(not "(\w+)"\) to str/.test(msg)) { const t = /not "(\w+)"/.exec(msg)![1]; return { what: `You tried to join text with a ${t} using ${q("+")}.`, why: "+ can join text with text, or add numbers to numbers, but not mix them.", fix: `Convert the ${t} to text with ${q("str(value)")}, or use an f-string like ${q('f"Total: {value}"')}.` }; }
    if ((m = /'(\w+)' object is not subscriptable/.exec(msg))) return { what: `You used [ ] on a ${m[1]}, but a ${m[1]} can't be indexed that way.`, why: "Square brackets work on lists, strings, tuples and dictionaries.", fix: "Check that the variable really holds a list/string. Print it (and type(...)) to see." };
    if ((m = /'(\w+)' object is not callable/.exec(msg))) return { what: `You used ( ) after a ${m[1]}, as if it were a function.`, why: `A name that holds a ${m[1]} can't be called. This often happens when a variable has the same name as a function.`, fix: "Rename the variable so it doesn't hide the function." };
    if ((m = /(\w+)\(\) takes (\d+) positional arguments? but (\d+) (?:was|were) given/.exec(msg))) return { what: `The function ${q(m[1])} needs ${m[2]} value${m[2] === "1" ? "" : "s"}, but you gave it ${m[3]}.`, why: "The number of values in the call must match the number of parameters in the def line.", fix: `Call ${q(m[1] + "(...)")} with exactly ${m[2]} value${m[2] === "1" ? "" : "s"}.` };
    if ((m = /(\w+)\(\) missing (\d+) required positional argument/.exec(msg))) return { what: `The call to ${q(m[1])} is missing ${m[2]} value${m[2] === "1" ? "" : "s"}.`, why: "Every parameter without a default needs a value when you call the function.", fix: "Add the missing value(s) to the call." };
    if (/'NoneType'/.test(msg)) return { what: "A value that is None (nothing) was used as if it had a real value.", why: "This usually happens when a function has no return statement, or a variable was never given a value.", fix: "Check that the function returns a value, and print the variable before this line." };
    if (/object of type '(\w+)' has no len/.test(msg)) return { what: "len() was used on something that has no length (like a number).", why: "len() works on strings, lists, tuples and dictionaries.", fix: "Pass a list or string to len()." };
  }
  if (type === "AttributeError" && (m = /'(\w+)' object has no attribute '(\w+)'/.exec(msg))) return { what: `A ${m[1]} does not have ${q(m[2])}.`, why: "The method or attribute name may be misspelled, or it belongs to a different type (for example JavaScript's push is append in Python).", fix: `Check the spelling. For lists use ${q("append")}, ${q("pop")}, ${q("insert")}; for strings ${q("upper")}, ${q("split")}.` };
  if (type === "RecursionError") return { what: "A function kept calling itself and never stopped.", why: "Python stops after about 1000 nested calls. A recursive function needs a base case that returns without calling itself.", fix: "Add or fix the base case, and make sure the input gets smaller on each call." };
  if (type === "EOFError") return { what: "The program asked for input, but there was none left.", why: "input() waits for a line of text, and the Input box did not have enough lines.", fix: "Type the needed values in the Program input box, one per line." };
  if (type === "ModuleNotFoundError" || type === "ImportError") return { what: `Python cannot find the module you imported (${msg}).`, why: "Only Python's standard library is available here. Extra packages like numpy are not installed.", fix: "Use only built-in modules, or remove the import." };
  if (type === "OverflowError") return { what: "A number got too big to handle.", why: msg, fix: "Use smaller numbers." };
  return null;
}

// --------------------------------------------------------------------- C / C++
const HEADERS: Record<string, string> = {
  printf: "<stdio.h>", scanf: "<stdio.h>", puts: "<stdio.h>", getchar: "<stdio.h>", fgets: "<stdio.h>", malloc: "<stdlib.h>", free: "<stdlib.h>", atoi: "<stdlib.h>", rand: "<stdlib.h>", exit: "<stdlib.h>",
  strlen: "<string.h>", strcpy: "<string.h>", strcmp: "<string.h>", strcat: "<string.h>", memset: "<string.h>", sqrt: "<math.h>", pow: "<math.h>", abs: "<stdlib.h>", fabs: "<math.h>", floor: "<math.h>", ceil: "<math.h>",
  cout: "<iostream>", cin: "<iostream>", endl: "<iostream>", cerr: "<iostream>", string: "<string>", vector: "<vector>", sort: "<algorithm>", map: "<map>", set: "<set>", stack: "<stack>", queue: "<queue>",
  unordered_map: "<unordered_map>", max: "<algorithm>", min: "<algorithm>", swap: "<algorithm>", reverse: "<algorithm>",
};

function cRule(p: Parsed, code: string, language: LanguageId): Rule | null {
  const msg = p.message;
  const cpp = language === "cpp";
  const lt = lineOf(code, p.line);
  let m: RegExpExecArray | null;
  if ((m = /expected (?:['‘],['’] or )?['‘]?;['’]? before ['‘]?([^'’]+)['’]?/.exec(msg)) || /expected (?:['‘],['’] or )?['‘]?;['’]? (at end of|after)/.test(msg)) {
    const prev = p.line && p.line > 1 ? lineOf(code, p.line - 1) : null;
    const near = lt && /;\s*$/.test(lt) === false && !/[{}]\s*$/.test(lt) && lt.trim() !== "" ? p.line : p.line && p.line > 1 ? p.line - 1 : p.line;
    return { what: `A semicolon ${q(";")} is missing at the end of a statement, at or just before line ${p.line}.`, why: `In ${cpp ? "C++" : "C"} every statement must end with ${q(";")}. The compiler only notices when it reaches the next line${m ? ` (${q(m[1])})` : ""}.`, fix: `Add ${q(";")} at the end of line ${near}${prev ? `: ${q(((near === p.line ? lt : prev) ?? "").trim() + ";")}` : ""}.`, example: ((near === p.line ? lt : prev) ?? "").trim() ? ((near === p.line ? lt : prev) ?? "").trim() + ";" : null, line: near };
  }
  if ((m = /['‘]([\w:]+)['’] undeclared|['‘]([\w:]+)['’] was not declared in this scope|use of undeclared identifier ['‘]?(\w+)/.exec(msg))) {
    const name = (m[1] ?? m[2] ?? m[3]).replace(/^std::/, "");
    const header = HEADERS[name];
    const sug = similar(name, code.replace(/\b(int|char|float|double|long|bool|auto|string)\s+/g, "let "));
    return { what: `The name ${q(name)} is used, but the compiler does not know what it is.`, why: header ? `${q(name)} comes from ${q(header)}, which is not included${cpp && /^(cout|cin|endl|string|vector)$/.test(name) ? `, or you need ${q("using namespace std;")} (or write ${q("std::" + name)})` : ""}.` : sug ? `There is a name called ${q(sug)}. Names are case-sensitive, so ${q(name)} is different.` : "The name is misspelled, or the variable is declared after this line, or inside a different block where it can't be seen.", fix: header ? `Add ${q("#include " + header)} at the top${cpp && /^(cout|cin|endl|string|vector)$/.test(name) ? ` and ${q("using namespace std;")}` : ""}.` : sug ? `If you meant ${q(sug)}, fix the spelling. Otherwise declare ${q(name)} with a type (like ${q("int " + name + ";")}) before this line.` : `Declare it with a type before this line, for example ${q("int " + name + " = 0;")}.`, example: header ? `#include ${header}` : sug ? null : `int ${name} = 0;` };
  }
  if ((m = /implicit declaration of function ['‘](\w+)['’]/.exec(msg))) return { what: `The function ${q(m[1])} is used before the compiler knows about it.`, why: HEADERS[m[1]] ? `${q(m[1])} lives in ${q(HEADERS[m[1]])}, which is not included.` : "The function is defined later in the file, or its name is misspelled.", fix: HEADERS[m[1]] ? `Add ${q("#include " + HEADERS[m[1]])} at the top.` : "Define the function above main(), or add a declaration (prototype) above main().", example: HEADERS[m[1]] ? `#include ${HEADERS[m[1]]}` : null };
  if ((m = /unknown type name ['‘](\w+)['’]/.exec(msg))) return { what: `${q(m[1])} is used as a type, but the compiler does not know it.`, why: HEADERS[m[1]] ? `${q(m[1])} needs ${q("#include " + HEADERS[m[1]])}${cpp ? ` and ${q("using namespace std;")}` : ""}.` : "The type name is misspelled or its header is not included.", fix: HEADERS[m[1]] ? `Add ${q("#include " + HEADERS[m[1]])} at the top.` : "Check the spelling of the type." };
  if (/expected declaration or statement at end of input|expected ['‘]\}['’] at end of input/.test(msg)) {
    const br = analyzeBrackets(code, language);
    const o = br.unclosed.filter((s) => s.ch === "{").pop();
    return { what: o ? `The block that starts with ${q("{")} on line ${o.line} is never closed.` : "A closing curly bracket } is missing before the end of the file.", why: "Every { needs a matching }. The compiler reached the end of your code still waiting for it.", fix: o ? `Add a ${q("}")} where that block should end.` : `Check that every ${q("{")} has a ${q("}")}.`, line: o?.line ?? p.line, column: o?.col ?? null };
  }
  if ((m = /expected expression before ['‘]?([^'’]+)['’]?/.exec(msg))) return { what: `The compiler expected a value or expression, but found ${q(m[1])}.`, why: "Something is missing just before this spot (for example a value after an operator), or there is an extra symbol.", fix: "Look at the symbols around that position and compare with the same kind of statement that works.", confident: false };
  if (/expected ['‘]\)['’]|expected ['‘]\)['’] before/.test(msg)) { const br = analyzeBrackets(code, language); const o = br.unclosed.filter((s) => s.ch === "(").pop(); return { what: o ? `The ${q("(")} on line ${o.line} is never closed with ${q(")")}.` : "A closing parenthesis ) is missing.", why: "Every ( needs a matching ).", fix: o ? `Add ${q(")")} where it should end, usually before the semicolon.` : "Check the brackets on the line shown.", line: o?.line ?? p.line }; }
  if (/missing terminating . character/.test(msg)) return { what: "A piece of text is missing its closing quote.", why: "Text must start and end with the same quote.", fix: `Add the closing ${q('"')}.` };
  if ((m = /too (few|many) arguments to function ['‘](\w+)['’]/.exec(msg))) return { what: `The function ${q(m[2])} was called with too ${m[1]} values.`, why: "The number of values in the call must match the number of parameters in its definition.", fix: `Check the definition of ${q(m[2])} and make the call match it.` };
  if (/no matching function for call to/.test(msg)) return { what: "No version of this function accepts the kinds of values you passed.", why: msg, fix: "Check the number and types of the values you pass in." };
  if (/invalid operands to binary|no match for ['‘]operator/.test(msg)) return { what: "An operator was used on types that cannot be combined.", why: msg, fix: "Check the types on both sides of the operator." };
  if (/conflicting types for|redefinition of|redeclaration of/.test(msg)) return { what: "The same name is declared twice, or with different types.", why: msg, fix: "Remove the duplicate declaration, or give one of them a new name." };
  if (/assignment to expression with array type/.test(msg)) return { what: "You can't assign to a whole array (or a string array) with =.", why: "Arrays in C can't be copied with =.", fix: `For strings use ${q("strcpy(dest, src);")} from <string.h>.` };
  if ((m = /undefined reference to ['‘]?(\w+)['’]?/.exec(msg))) return { what: m[1] === "main" ? "The program has no main() function." : `The function ${q(m[1])} is used but never defined.`, why: m[1] === "main" ? "Every C/C++ program must contain int main()." : /^(sqrt|pow|floor|ceil|sin|cos|log)$/.test(m[1]) ? "Math functions live in the math library, which was not linked." : "The function is declared but its body is missing or misspelled.", fix: m[1] === "main" ? `Add ${q("int main() { ... }")}.` : "Define the function, or check the name." };
  if (/SIGSEGV|Segmentation fault/.test(msg)) return { what: "The program touched memory it is not allowed to use (a segmentation fault).", why: "Common causes: using an array index outside the array, using a pointer that was not set, or very deep recursion.", fix: "Check array indexes (they go from 0 to size-1), pointers, and recursion base cases." };
  if (/SIGFPE|Floating point exception/.test(msg)) return { what: "The program divided an integer by zero (or did another impossible arithmetic).", why: "Integer division by 0 crashes the program.", fix: "Check the divisor before dividing, e.g. with an if (b != 0)." };
  if (/SIGABRT|Aborted/.test(msg)) return { what: "The program stopped itself because something went badly wrong.", why: "This often comes from memory problems (e.g. freeing memory twice) or an assert/throw.", fix: "Check memory use, array sizes and any exceptions." };
  if (/NZEC|non-zero exit/i.test(msg)) return { what: "The program ended with an error code.", why: "In C/C++ main() should end with return 0; and not crash. A non-zero value means a problem.", fix: `Make sure main returns 0 at the end and that nothing crashed (see the messages above).`, confident: false };
  return null;
}

// ---------------------------------------------------------------------- entry
export function explainError(language: LanguageId, technical: string, code: string, hint: Hint = {}): Explanation {
  const parsed =
    language === "javascript" ? parseJs(technical, hint) : language === "python" ? parsePython(technical, hint) : parseC(technical, hint);

  let rule: Rule | null = null;
  try {
    if (language === "javascript") rule = parsed.type === "SyntaxError" ? jsSyntax(parsed, code) : jsRuntime(parsed, code);
    else if (language === "python") rule = /SyntaxError|IndentationError|TabError/.test(parsed.type) ? pySyntax(parsed, code, technical) : pyRuntime(parsed, code);
    else rule = cRule(parsed, code, language);
  } catch {
    rule = null;
  }

  const line = rule?.line ?? parsed.line;
  const column = rule && "column" in rule && rule.column !== undefined ? rule.column : parsed.column;
  if (rule) {
    return {
      type: parsed.type,
      line,
      column,
      snippet: lineOf(code, line),
      what: rule.what,
      why: rule.why ?? "",
      fix: rule.fix ?? "",
      example: rule.example ?? null,
      technical,
      confident: rule.confident ?? true,
    };
  }
  const label = language === "javascript" ? "JavaScript" : language === "python" ? "Python" : language === "c" ? "C" : "C++";
  return {
    type: parsed.type,
    line,
    column,
    snippet: lineOf(code, line),
    what: `${label} reported ${q(parsed.type)}${line ? ` near line ${line}` : ""}, but I can't tell the exact cause from the message alone.`,
    why: `The message says: ${q(parsed.message.slice(0, 160))}`,
    fix: line ? `Read the message above, then look closely at line ${line} and the lines just before it.` : "Read the message above and check the lines your program was running when it failed.",
    example: null,
    technical,
    confident: false,
  };
}
