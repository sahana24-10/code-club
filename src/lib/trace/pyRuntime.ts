import { Recorder, StudentError, UnsupportedError, makeView, type ViewAdapter } from "./core";
import { LIMITS, type FrameView, type VarView } from "./types";

// A tracer for Python. Python code is read by our own small parser and run by a
// step-by-step interpreter that records every meaningful event. Nothing is ever
// passed to eval / exec, and every statement, call and loop turn is counted.
// Supported: variables, numbers, text, lists, tuples, dicts, if/elif/else, while, for,
// def, return, recursion, lambda, list comprehensions, f-strings, math, common methods.

// ------------------------------------------------------------------ values
class PyFloat {
  constructor(public v: number) {}
}
class PyTuple {
  constructor(public items: unknown[]) {}
}
class PyRange {
  constructor(public start: bigint, public stop: bigint, public step: bigint) {}
  values(): bigint[] {
    const out: bigint[] = [];
    if (this.step === 0n) throw new StudentError("ValueError", "range() arg 3 must not be zero", 0);
    for (let i = this.start; this.step > 0n ? i < this.stop : i > this.stop; i += this.step) {
      out.push(i);
      if (out.length > LIMITS.maxArrayLength) throw new StudentError("MemoryError", "range is too big for the visualizer", 0);
    }
    return out;
  }
}
class PyDict {
  map = new Map<string, [unknown, unknown]>();
  get size() {
    return this.map.size;
  }
}
class PyFunc {
  constructor(public name: string, public params: { name: string; def?: Node }[], public body: Node[] | Node, public isLambda: boolean, public scope: Scope, public line: number, public locals: Set<string>) {}
}
class PyBuiltin {
  constructor(public name: string, public fn: (args: unknown[], kw: Record<string, unknown>) => unknown) {}
}
class PyModule {
  constructor(public name: string, public members: Record<string, unknown>) {}
}
class PyExc {
  constructor(public type: string, public msg: string) {}
}
class PyType {
  constructor(public name: string) {}
}

const isNum = (v: unknown): v is bigint | PyFloat | boolean => typeof v === "bigint" || v instanceof PyFloat || typeof v === "boolean";
const numVal = (v: bigint | PyFloat | boolean): number => (typeof v === "bigint" ? Number(v) : typeof v === "boolean" ? (v ? 1 : 0) : v.v);
const asBig = (v: bigint | boolean): bigint => (typeof v === "boolean" ? (v ? 1n : 0n) : v);

function typeOf(v: unknown): string {
  if (typeof v === "bigint") return "int";
  if (v instanceof PyFloat) return "float";
  if (typeof v === "string") return "str";
  if (typeof v === "boolean") return "bool";
  if (v === null) return "NoneType";
  if (Array.isArray(v)) return "list";
  if (v instanceof PyTuple) return "tuple";
  if (v instanceof PyDict) return "dict";
  if (v instanceof PyRange) return "range";
  if (v instanceof PyFunc || v instanceof PyBuiltin) return "function";
  if (v instanceof PyModule) return "module";
  return "object";
}

function floatRepr(x: number): string {
  if (Number.isNaN(x)) return "nan";
  if (!Number.isFinite(x)) return x < 0 ? "-inf" : "inf";
  if (x === 0) return Object.is(x, -0) ? "-0.0" : "0.0";
  const [mant, e] = x.toExponential().split("e");
  const exp = Number(e);
  if (exp < -4 || exp >= 16) return `${mant}e${exp < 0 ? "-" : "+"}${String(Math.abs(exp)).padStart(2, "0")}`;
  const s = String(x);
  return /[.e]/.test(s) ? s : s + ".0";
}

function strRepr(s: string): string {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  let out = q;
  for (const ch of s) {
    if (ch === "\\") out += "\\\\";
    else if (ch === "\n") out += "\\n";
    else if (ch === "\t") out += "\\t";
    else if (ch === "\r") out += "\\r";
    else if (ch === q) out += "\\" + q;
    else out += ch;
  }
  return out + q;
}

function repr(v: unknown, depth = 0): string {
  if (typeof v === "string") return strRepr(v);
  if (depth > 4) return "...";
  if (Array.isArray(v)) return "[" + v.map((x) => (x === v ? "[...]" : repr(x, depth + 1))).join(", ") + "]";
  if (v instanceof PyTuple) return "(" + v.items.map((x) => repr(x, depth + 1)).join(", ") + (v.items.length === 1 ? ",)" : ")");
  if (v instanceof PyDict) return "{" + [...v.map.values()].map(([k, x]) => `${repr(k, depth + 1)}: ${repr(x, depth + 1)}`).join(", ") + "}";
  return str(v);
}
function str(v: unknown): string {
  if (typeof v === "string") return v;
  if (typeof v === "bigint") return v.toString();
  if (v instanceof PyFloat) return floatRepr(v.v);
  if (typeof v === "boolean") return v ? "True" : "False";
  if (v === null) return "None";
  if (v instanceof PyRange) return v.step === 1n ? `range(${v.start}, ${v.stop})` : `range(${v.start}, ${v.stop}, ${v.step})`;
  if (v instanceof PyFunc) return `<function ${v.name}>`;
  if (v instanceof PyBuiltin) return `<built-in function ${v.name}>`;
  if (v instanceof PyModule) return `<module '${v.name}'>`;
  if (v instanceof PyType) return `<class '${v.name}'>`;
  return repr(v);
}

const keyOf = (k: unknown): string => {
  if (typeof k === "bigint") return "n:" + k;
  if (typeof k === "boolean") return "n:" + (k ? 1 : 0);
  if (k instanceof PyFloat) return Number.isInteger(k.v) ? "n:" + BigInt(k.v) : "f:" + k.v;
  if (typeof k === "string") return "s:" + k;
  if (k === null) return "none";
  if (k instanceof PyTuple) return "t:(" + k.items.map(keyOf).join(",") + ")";
  throw new StudentError("TypeError", `unhashable type: '${typeOf(k)}'`, 0);
};

const adapter: ViewAdapter = {
  classify(v) {
    if (typeof v === "bigint" || v instanceof PyFloat) return "num";
    if (typeof v === "string") return "str";
    if (typeof v === "boolean") return "bool";
    if (v === null) return "none";
    if (v instanceof PyFunc || v instanceof PyBuiltin) return "func";
    if (Array.isArray(v) || v instanceof PyTuple || v instanceof PyRange) return "list";
    if (v instanceof PyDict) return "obj";
    return "other";
  },
  text: (v) => repr(v),
  items: (v) => (Array.isArray(v) ? v : v instanceof PyTuple ? v.items : (v as PyRange).values().slice(0, 40)),
  entries: (v) => [...(v as PyDict).map.values()].map(([k, x]) => [repr(k), x] as [string, unknown]),
};

// ---------------------------------------------------------------- tokenizer
type Tok = { t: "NAME" | "NUM" | "STR" | "FSTR" | "OP" | "NEWLINE" | "INDENT" | "DEDENT" | "EOF"; v: string; n?: bigint | number; line: number; col: number; pos: number; end: number };
class PySyntax extends Error {
  constructor(public kind: "SyntaxError" | "IndentationError", message: string, public line: number, public col: number) {
    super(message);
  }
}

const OPS3 = ["**=", "//=", ">>=", "<<=", "..."];
const OPS2 = ["==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", "**", "//", "<<", ">>", "&=", "|=", "^=", "->", ":="];
const ESC: Record<string, string> = { n: "\n", t: "\t", r: "\r", "\\": "\\", "'": "'", '"': '"', "0": "\0" };

function tokenize(src: string): Tok[] {
  const toks: Tok[] = [];
  const indents = [0];
  const opens: { ch: string; line: number; col: number }[] = [];
  let i = 0, line = 1, lineStart = 0, atLineStart = true;
  const push = (t: Tok["t"], v: string, start: number, extra: Partial<Tok> = {}) => toks.push({ t, v, line, col: start - lineStart + 1, pos: start, end: i, ...extra });
  while (i < src.length) {
    if (atLineStart && opens.length === 0) {
      let width = 0, j = i;
      while (j < src.length && (src[j] === " " || src[j] === "\t")) { width += src[j] === "\t" ? 8 - (width % 8) : 1; j++; }
      if (j >= src.length) { i = j; break; }
      if (src[j] === "\n" || src[j] === "#" || src[j] === "\r") {
        while (j < src.length && src[j] !== "\n") j++;
        i = j + 1; line++; lineStart = i; continue;
      }
      i = j;
      const cur = indents[indents.length - 1];
      if (width > cur) { indents.push(width); push("INDENT", "", i); }
      else if (width < cur) {
        while (width < indents[indents.length - 1]) { indents.pop(); push("DEDENT", "", i); }
        if (width !== indents[indents.length - 1]) throw new PySyntax("IndentationError", "unindent does not match any outer indentation level", line, 1);
      }
      atLineStart = false;
    }
    const c = src[i];
    if (c === " " || c === "\t" || c === "\r") { i++; continue; }
    if (c === "#") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (c === "\\" && src[i + 1] === "\n") { i += 2; line++; lineStart = i; continue; }
    if (c === "\n") {
      const at = i; i++;
      if (opens.length === 0) { if (toks.length && toks[toks.length - 1].t !== "NEWLINE") push("NEWLINE", "", at); atLineStart = true; }
      line++; lineStart = i; continue;
    }
    const start = i;
    // strings (with optional prefix)
    const sm = /^([rRfFbBuU]{0,2})("""|'''|"|')/.exec(src.slice(i, i + 5));
    if (sm && (sm[1] === "" || /^[rRfFbBuU]+$/.test(sm[1])) && !(sm[1] && /[A-Za-z0-9_]/.test(src[i - 1] ?? ""))) {
      const prefix = sm[1].toLowerCase(), quote = sm[2];
      if (prefix.includes("b")) throw new UnsupportedError("bytes literals", line, i - lineStart + 1);
      const startLine = line, startCol = i - lineStart + 1;
      i += sm[0].length;
      let out = "";
      let closed = false;
      while (i < src.length) {
        if (src.startsWith(quote, i)) { i += quote.length; closed = true; break; }
        const ch = src[i];
        if (ch === "\n" && quote.length === 1) break;
        if (ch === "\\" && !prefix.includes("r")) {
          const nx = src[i + 1];
          if (nx === "\n") { i += 2; line++; lineStart = i; continue; }
          out += prefix.includes("f") && (nx === "{" || nx === "}") ? "\\" + nx : ESC[nx] ?? "\\" + nx;
          i += 2; continue;
        }
        if (ch === "\n") { line++; lineStart = i + 1; }
        out += ch; i++;
      }
      if (!closed) throw new PySyntax("SyntaxError", `unterminated string literal (detected at line ${line})`, startLine, startCol);
      toks.push({ t: prefix.includes("f") ? "FSTR" : "STR", v: out, line: startLine, col: startCol, pos: start, end: i });
      continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      const m = /^(0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*)?\.?\d[\d_]*(?:[eE][+-]?\d+)?|\d[\d_]*\.)/.exec(src.slice(i))!;
      const text = m[0].replace(/_/g, "");
      i += m[0].length;
      if (/[A-Za-z_]/.test(src[i] ?? "")) throw new PySyntax("SyntaxError", "invalid decimal literal", line, start - lineStart + 1);
      const isFloat = /[.eE]/.test(text) && !/^0[xX]/.test(text);
      push("NUM", text, start, { n: isFloat ? Number(text) : BigInt(text.replace(/^0([oO])/, "0o")) });
      toks[toks.length - 1].v = isFloat ? "f" : "i";
      continue;
    }
    if (/[A-Za-z_]/.test(c) || c.charCodeAt(0) > 127) {
      const m = /^[A-Za-z_\u0080-\uffff][\w\u0080-\uffff]*/.exec(src.slice(i))!;
      i += m[0].length; push("NAME", m[0], start); continue;
    }
    const op3 = OPS3.find((o) => src.startsWith(o, i)), op2 = OPS2.find((o) => src.startsWith(o, i));
    const op = op3 ?? op2 ?? (/[+\-*/%<>=()[\]{},:.;@&|^~]/.test(c) ? c : null);
    if (!op) throw new PySyntax("SyntaxError", "invalid syntax", line, start - lineStart + 1);
    i += op.length;
    if ("([{".includes(op)) opens.push({ ch: op, line, col: start - lineStart + 1 });
    else if (")]}".includes(op)) {
      const o = opens.pop();
      if (!o) throw new PySyntax("SyntaxError", `unmatched '${op}'`, line, start - lineStart + 1);
      if ({ "(": ")", "[": "]", "{": "}" }[o.ch] !== op) throw new PySyntax("SyntaxError", `closing parenthesis '${op}' does not match opening parenthesis '${o.ch}'`, line, start - lineStart + 1);
    }
    push("OP", op, start);
  }
  if (opens.length) { const o = opens[opens.length - 1]; throw new PySyntax("SyntaxError", `'${o.ch}' was never closed`, o.line, o.col); }
  if (toks.length && toks[toks.length - 1].t !== "NEWLINE") push("NEWLINE", "", i);
  while (indents.length > 1) { indents.pop(); push("DEDENT", "", i); }
  push("EOF", "", i);
  return toks;
}

// ------------------------------------------------------------------- parser
type Node = { t: string; line: number; col: number; src?: string; [k: string]: any };

const KEYWORDS = new Set(["False", "None", "True", "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del", "elif", "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "try", "while", "with", "yield"]);
const UNSUPPORTED_STMT: Record<string, string> = { class: "classes (class ...)", try: "try / except", with: "with", global: "global / nonlocal", nonlocal: "global / nonlocal", del: "del", yield: "generators (yield)", async: "async / await", await: "async / await" };

class Parser {
  p = 0;
  constructor(private toks: Tok[], private src: string) {}
  get tok() { return this.toks[this.p]; }
  next() { return this.toks[this.p++]; }
  isOp(v: string) { return this.tok.t === "OP" && this.tok.v === v; }
  isKw(v: string) { return this.tok.t === "NAME" && this.tok.v === v; }
  err(msg = "invalid syntax", tok = this.tok): never { throw new PySyntax("SyntaxError", msg, tok.line, tok.col); }
  eatOp(v: string) { if (this.isOp(v)) { this.p++; return true; } return false; }
  eatKw(v: string) { if (this.isKw(v)) { this.p++; return true; } return false; }
  expectOp(v: string, msg?: string) { if (!this.eatOp(v)) this.err(msg); }
  node(t: string, tok: Tok, extra: object = {}): Node { return { t, line: tok.line, col: tok.col, ...extra }; }
  lastLine(): number {
    for (let k = this.p - 1; k >= 0; k--) if (!["DEDENT", "NEWLINE", "INDENT"].includes(this.toks[k].t)) return this.toks[k].line;
    return 0;
  }
  span(from: number): string { return this.src.slice(this.toks[from].pos, this.toks[this.p - 1].end); }

  parseModule(): Node[] {
    const out: Node[] = [];
    while (this.tok.t !== "EOF") {
      if (this.tok.t === "NEWLINE") { this.p++; continue; }
      if (this.tok.t === "INDENT") throw new PySyntax("IndentationError", "unexpected indent", this.tok.line, this.tok.col);
      out.push(...this.statement());
    }
    return out;
  }

  /** The token under the cursor, read fresh each time (so TypeScript does not assume it never changes). */
  cur(): Tok {
    return this.toks[this.p];
  }

  block(kw: string, headerLine: number): Node[] {
    if (!this.isOp(":")) this.err("expected ':'");
    this.p++;
    if (this.cur().t === "NEWLINE") {
      this.p++;
      if (this.cur().t !== "INDENT") throw new PySyntax("IndentationError", `expected an indented block after '${kw}' statement on line ${headerLine}`, this.cur().line, this.cur().col);
      this.p++;
      const body: Node[] = [];
      while (this.cur().t !== "DEDENT" && this.cur().t !== "EOF") {
        if (this.cur().t === "NEWLINE") { this.p++; continue; }
        if (this.cur().t === "INDENT") throw new PySyntax("IndentationError", "unexpected indent", this.cur().line, this.cur().col);
        body.push(...this.statement());
      }
      if (this.cur().t === "DEDENT") this.p++;
      return body;
    }
    return this.simpleLine();
  }

  statement(): Node[] {
    const tk = this.tok;
    if (tk.t === "NAME") {
      if (UNSUPPORTED_STMT[tk.v]) throw new UnsupportedError(UNSUPPORTED_STMT[tk.v], tk.line, tk.col);
      switch (tk.v) {
        case "if": return [this.ifStmt()];
        case "while": {
          this.p++;
          const s = this.p; const test = this.test(); test.src = this.span(s);
          const body = this.block("while", tk.line);
          if (this.isKw("else")) throw new UnsupportedError("while ... else", this.tok.line, this.tok.col);
          return [this.node("While", tk, { test, body })];
        }
        case "for": {
          this.p++;
          const target = this.targetList();
          if (!this.eatKw("in")) this.err();
          const s = this.p; const iter = this.testList(); iter.src = this.span(s);
          const body = this.block("for", tk.line);
          if (this.isKw("else")) throw new UnsupportedError("for ... else", this.tok.line, this.tok.col);
          return [this.node("For", tk, { target, iter, body })];
        }
        case "def": {
          this.p++;
          if (this.tok.t !== "NAME" || KEYWORDS.has(this.tok.v)) this.err();
          const name = this.next().v;
          this.expectOp("(");
          const params: { name: string; def?: Node }[] = [];
          while (!this.isOp(")")) {
            if (this.isOp("*") || this.isOp("**")) throw new UnsupportedError("*args / **kwargs", this.tok.line, this.tok.col);
            if (this.tok.t !== "NAME") this.err();
            const pn = this.next().v;
            let def: Node | undefined;
            if (this.eatOp("=")) def = this.test();
            params.push({ name: pn, def });
            if (!this.eatOp(",")) break;
          }
          this.expectOp(")");
          if (this.isOp("->")) { this.p++; this.test(); }
          const body = this.block("def", tk.line);
          return [this.node("Def", tk, { name, params, body, endLine: this.lastLine() })];
        }
      }
    }
    return this.simpleLine();
  }

  ifStmt(): Node {
    const tk = this.next(); // if / elif
    const s = this.p; const test = this.test(); test.src = this.span(s);
    const body = this.block(tk.v, tk.line);
    let orelse: Node[] = [];
    if (this.isKw("elif")) orelse = [this.ifStmt()];
    else if (this.isKw("else")) { const e = this.next(); orelse = this.block("else", e.line); }
    return this.node("If", tk, { test, body, orelse });
  }

  simpleLine(): Node[] {
    const out = [this.simple()];
    while (this.eatOp(";")) { if (this.tok.t === "NEWLINE") break; out.push(this.simple()); }
    if (this.tok.t === "NEWLINE") this.p++;
    else if (this.tok.t !== "EOF" && this.tok.t !== "DEDENT") this.err();
    return out;
  }

  simple(): Node {
    const tk = this.tok;
    const s = this.p;
    if (tk.t === "NAME") {
      if (UNSUPPORTED_STMT[tk.v]) throw new UnsupportedError(UNSUPPORTED_STMT[tk.v], tk.line, tk.col);
      switch (tk.v) {
        case "pass": this.p++; return this.node("Pass", tk);
        case "break": this.p++; return this.node("Break", tk);
        case "continue": this.p++; return this.node("Continue", tk);
        case "return": { this.p++; const value = this.tok.t === "NEWLINE" || this.isOp(";") ? null : this.testList(); return this.node("Return", tk, { value }); }
        case "import": {
          this.p++;
          if (this.tok.t !== "NAME") this.err();
          const m = this.next().v;
          if (m !== "math") throw new UnsupportedError(`importing ${m} (only math is available)`, tk.line, tk.col);
          if (this.isKw("as")) throw new UnsupportedError("import ... as", tk.line, tk.col);
          return this.node("Import", tk, { module: m });
        }
        case "from": throw new UnsupportedError("from ... import", tk.line, tk.col);
        case "assert": { this.p++; const test = this.test(); const msg = this.eatOp(",") ? this.test() : null; return this.node("Assert", tk, { test, msg }); }
        case "raise": { this.p++; const exc = this.tok.t === "NEWLINE" ? null : this.test(); return this.node("Raise", tk, { exc }); }
      }
    }
    const first = this.testList();
    if (this.tok.t === "OP" && /^(\+|-|\*|\/|\/\/|%|\*\*|>>|<<|&|\||\^)=$/.test(this.tok.v)) {
      const op = this.next().v.slice(0, -1);
      this.checkTarget(first);
      const value = this.testList();
      return this.node("AugAssign", tk, { target: first, op, value, src: this.span(s) });
    }
    if (this.isOp("=")) {
      const targets = [first];
      let value: Node = first;
      while (this.eatOp("=")) { value = this.testList(); targets.push(value); }
      targets.pop();
      targets.forEach((t) => this.checkTarget(t));
      return this.node("Assign", tk, { targets, value, src: this.span(s) });
    }
    if (this.isOp(":") ) this.err();
    return this.node("Expr", tk, { e: first, src: this.span(s) });
  }

  checkTarget(n: Node) {
    if (n.t === "Name" || n.t === "Sub") return;
    if (n.t === "Tuple" || n.t === "List") { n.items.forEach((x: Node) => this.checkTarget(x)); return; }
    throw new PySyntax("SyntaxError", `cannot assign to ${n.t === "Call" ? "function call" : n.t === "Const" ? "literal" : "expression"} here. Maybe you meant '==' instead of '='?`, n.line, n.col);
  }

  targetList(): Node {
    const tk = this.tok;
    const items = [this.orExpr()];
    let tuple = false;
    while (this.eatOp(",")) { tuple = true; if (this.isKw("in")) break; items.push(this.orExpr()); }
    const t = tuple ? this.node("Tuple", tk, { items }) : items[0];
    this.checkTarget(t);
    return t;
  }

  testList(): Node {
    const tk = this.tok;
    const first = this.test();
    if (!this.isOp(",")) return first;
    const items = [first];
    while (this.eatOp(",")) {
      if (this.tok.t === "NEWLINE" || this.isOp("=") || this.isOp(")") || this.isOp(":") || this.isOp(";")) break;
      items.push(this.test());
    }
    return this.node("Tuple", tk, { items });
  }

  test(): Node {
    const tk = this.tok;
    if (this.isKw("lambda")) {
      this.p++;
      const params: { name: string; def?: Node }[] = [];
      while (!this.isOp(":")) {
        if (this.tok.t !== "NAME") this.err();
        const name = this.next().v;
        let def: Node | undefined;
        if (this.eatOp("=")) def = this.test();
        params.push({ name, def });
        if (!this.eatOp(",")) break;
      }
      this.expectOp(":");
      return this.node("Lambda", tk, { params, body: this.test() });
    }
    const body = this.orTest();
    if (this.isKw("if")) {
      this.p++;
      const test = this.orTest();
      if (!this.eatKw("else")) this.err("expected 'else' after 'if' expression");
      const orelse = this.test();
      return this.node("IfExp", tk, { test, body, orelse });
    }
    return body;
  }
  orTest(): Node {
    let l = this.andTest();
    while (this.isKw("or")) { const tk = this.next(); l = this.node("BoolOp", tk, { op: "or", l, r: this.andTest() }); }
    return l;
  }
  andTest(): Node {
    let l = this.notTest();
    while (this.isKw("and")) { const tk = this.next(); l = this.node("BoolOp", tk, { op: "and", l, r: this.notTest() }); }
    return l;
  }
  notTest(): Node {
    if (this.isKw("not")) { const tk = this.next(); return this.node("Not", tk, { e: this.notTest() }); }
    return this.comparison();
  }
  comparison(): Node {
    const tk = this.tok;
    const first = this.orExpr();
    const ops: { op: string; e: Node }[] = [];
    for (;;) {
      let op: string | null = null;
      if (this.tok.t === "OP" && ["<", ">", "==", "!=", "<=", ">="].includes(this.tok.v)) op = this.next().v;
      else if (this.isKw("in")) { this.p++; op = "in"; }
      else if (this.isKw("not") && this.toks[this.p + 1].v === "in") { this.p += 2; op = "not in"; }
      else if (this.isKw("is")) { this.p++; op = this.eatKw("not") ? "is not" : "is"; }
      if (!op) break;
      ops.push({ op, e: this.orExpr() });
    }
    return ops.length ? this.node("Compare", tk, { first, ops }) : first;
  }
  binLevel(next: () => Node, ops: string[]): Node {
    let l = next();
    while (this.tok.t === "OP" && ops.includes(this.tok.v)) { const tk = this.next(); l = this.node("BinOp", tk, { op: tk.v, l, r: next() }); }
    return l;
  }
  orExpr() { return this.binLevel(() => this.xorExpr(), ["|"]); }
  xorExpr() { return this.binLevel(() => this.andExpr(), ["^"]); }
  andExpr() { return this.binLevel(() => this.shiftExpr(), ["&"]); }
  shiftExpr() { return this.binLevel(() => this.arith(), ["<<", ">>"]); }
  arith() { return this.binLevel(() => this.term(), ["+", "-"]); }
  term() { return this.binLevel(() => this.factor(), ["*", "/", "//", "%"]); }
  factor(): Node {
    if (this.tok.t === "OP" && ["+", "-", "~"].includes(this.tok.v)) { const tk = this.next(); return this.node("Unary", tk, { op: tk.v, e: this.factor() }); }
    return this.power();
  }
  power(): Node {
    const base = this.postfix();
    if (this.isOp("**")) { const tk = this.next(); return this.node("BinOp", tk, { op: "**", l: base, r: this.factor() }); }
    return base;
  }
  postfix(): Node {
    const startIdx = this.p;
    let n = this.atom();
    for (;;) {
      const tk = this.tok;
      if (this.isOp("(")) {
        this.p++;
        const args: Node[] = [];
        const kwargs: [string, Node][] = [];
        while (!this.isOp(")")) {
          if (this.isOp("*") || this.isOp("**")) throw new UnsupportedError("* / ** in a call", this.tok.line, this.tok.col);
          if (this.tok.t === "NAME" && this.toks[this.p + 1].t === "OP" && this.toks[this.p + 1].v === "=") { const name = this.next().v; this.p++; kwargs.push([name, this.test()]); }
          else {
            const a = this.test();
            if (this.isKw("for")) throw new UnsupportedError("generator expressions", this.tok.line, this.tok.col);
            args.push(a);
          }
          if (!this.eatOp(",")) break;
        }
        if (!this.isOp(")")) this.err(this.tok.t === "NEWLINE" || this.tok.t === "EOF" ? "invalid syntax" : "invalid syntax");
        this.p++;
        n = this.node("Call", tk, { fn: n, args, kwargs, line: n.line, col: n.col });
      } else if (this.isOp("[")) {
        this.p++;
        const index = this.subscript();
        this.expectOp("]");
        n = this.node("Sub", tk, { obj: n, index, line: n.line, col: n.col });
      } else if (this.isOp(".")) {
        this.p++;
        if (this.tok.t !== "NAME") this.err();
        n = this.node("Attr", tk, { obj: n, name: this.next().v, line: n.line, col: n.col });
      } else break;
      n.src = this.span(startIdx);
    }
    return n;
  }
  subscript(): Node {
    const tk = this.tok;
    const part = () => (this.isOp(":") || this.isOp("]") ? null : this.test());
    const lo = part();
    if (!this.isOp(":")) return lo as Node;
    this.p++;
    const hi = part();
    let step: Node | null = null;
    if (this.eatOp(":")) step = part();
    return this.node("Slice", tk, { lo, hi, step });
  }
  atom(): Node {
    const tk = this.tok;
    switch (tk.t) {
      case "NUM": this.p++; return this.node("Num", tk, { v: tk.v === "f" ? new PyFloat(tk.n as number) : (tk.n as bigint) });
      case "STR": {
        this.p++;
        let s = tk.v;
        while (this.tok.t === "STR") s += this.next().v;
        return this.node("Str", tk, { v: s });
      }
      case "FSTR": { this.p++; return this.fstring(tk); }
      case "NAME": {
        if (tk.v === "True" || tk.v === "False") { this.p++; return this.node("Const", tk, { v: tk.v === "True" }); }
        if (tk.v === "None") { this.p++; return this.node("Const", tk, { v: null }); }
        if (KEYWORDS.has(tk.v)) this.err();
        this.p++;
        return this.node("Name", tk, { id: tk.v, src: tk.v });
      }
      case "OP": {
        if (tk.v === "(") {
          this.p++;
          if (this.eatOp(")")) return this.node("Tuple", tk, { items: [] });
          const first = this.test();
          if (this.isKw("for")) throw new UnsupportedError("generator expressions", this.tok.line, this.tok.col);
          if (this.isOp(",")) {
            const items = [first];
            while (this.eatOp(",")) { if (this.isOp(")")) break; items.push(this.test()); }
            this.expectOp(")");
            return this.node("Tuple", tk, { items });
          }
          this.expectOp(")");
          return first;
        }
        if (tk.v === "[") {
          this.p++;
          if (this.eatOp("]")) return this.node("List", tk, { items: [] });
          const first = this.test();
          if (this.isKw("for")) { const clauses = this.compClauses(); this.expectOp("]"); return this.node("ListComp", tk, { elt: first, clauses }); }
          const items = [first];
          while (this.eatOp(",")) { if (this.isOp("]")) break; items.push(this.test()); }
          this.expectOp("]");
          return this.node("List", tk, { items });
        }
        if (tk.v === "{") {
          this.p++;
          const pairs: [Node, Node][] = [];
          while (!this.isOp("}")) {
            const k = this.test();
            if (!this.isOp(":")) throw new UnsupportedError("sets ({1, 2, 3})", tk.line, tk.col);
            this.p++;
            const v = this.test();
            if (this.isKw("for")) throw new UnsupportedError("dictionary comprehensions", this.tok.line, this.tok.col);
            pairs.push([k, v]);
            if (!this.eatOp(",")) break;
          }
          this.expectOp("}");
          return this.node("Dict", tk, { pairs });
        }
        if (tk.v === "...") throw new UnsupportedError("...", tk.line, tk.col);
        this.err();
      }
    }
    if (tk.t === "NEWLINE" || tk.t === "EOF") this.err("invalid syntax");
    return this.err();
  }
  compClauses(): { target?: Node; iter?: Node; cond?: Node }[] {
    const out: { target?: Node; iter?: Node; cond?: Node }[] = [];
    while (this.isKw("for") || this.isKw("if")) {
      if (this.eatKw("for")) { const target = this.targetList(); if (!this.eatKw("in")) this.err(); out.push({ target, iter: this.orTest() }); }
      else { this.p++; out.push({ cond: this.orTest() }); }
    }
    return out;
  }
  fstring(tk: Tok): Node {
    const raw = tk.v;
    const parts: (string | { expr: Node; spec: string; conv: string; text: string })[] = [];
    let i = 0, buf = "";
    while (i < raw.length) {
      const c = raw[i];
      if (c === "\\" && (raw[i + 1] === "{" || raw[i + 1] === "}")) { buf += raw[i + 1]; i += 2; continue; }
      if (c === "{" && raw[i + 1] === "{") { buf += "{"; i += 2; continue; }
      if (c === "}" && raw[i + 1] === "}") { buf += "}"; i += 2; continue; }
      if (c === "}") throw new PySyntax("SyntaxError", "f-string: single '}' is not allowed", tk.line, tk.col);
      if (c === "{") {
        let depth = 1, j = i + 1;
        while (j < raw.length && depth) { if (raw[j] === "{") depth++; else if (raw[j] === "}") depth--; j++; }
        if (depth) throw new PySyntax("SyntaxError", "f-string: expecting '}'", tk.line, tk.col);
        const inner = raw.slice(i + 1, j - 1);
        let exprText = inner, spec = "", conv = "";
        let d = 0;
        for (let k = 0; k < inner.length; k++) {
          const ch = inner[k];
          if ("([{".includes(ch)) d++; else if (")]}".includes(ch)) d--;
          else if (d === 0 && ch === "!" && inner[k + 1] !== "=") { exprText = inner.slice(0, k); const rest = inner.slice(k + 1); conv = rest[0]; spec = rest.slice(2); break; }
          else if (d === 0 && ch === ":") { exprText = inner.slice(0, k); spec = inner.slice(k + 1); break; }
        }
        if (!exprText.trim()) throw new PySyntax("SyntaxError", "f-string: empty expression not allowed", tk.line, tk.col);
        const sub = new Parser(tokenize(exprText.trim() + "\n").map((t) => ({ ...t, line: tk.line, col: tk.col })), exprText.trim());
        const expr = sub.test();
        if (sub.tok.t !== "NEWLINE" && sub.tok.t !== "EOF") sub.err();
        if (buf) parts.push(buf);
        buf = "";
        parts.push({ expr, spec, conv, text: exprText.trim() });
        i = j;
        continue;
      }
      buf += c; i++;
    }
    if (buf) parts.push(buf);
    return this.node("FStr", tk, { parts });
  }
}

// -------------------------------------------------------------- interpreter
class Scope {
  vars = new Map<string, unknown>();
  constructor(public parent: Scope | null, public locals: Set<string> | null = null) {}
}
class Frame {
  selfCalls = 0;
  constructor(public name: string, public args: string, public callLine: number | null, public scope: Scope) {}
}
class BreakSig {}
class ContinueSig {}
class ReturnSig { constructor(public value: unknown) {} }

function assignedNames(body: Node[] | Node, out = new Set<string>()): Set<string> {
  const addTarget = (t: Node) => { if (t.t === "Name") out.add(t.id); else if (t.t === "Tuple" || t.t === "List") t.items.forEach(addTarget); };
  const visit = (n: Node) => {
    switch (n.t) {
      case "Assign": n.targets.forEach(addTarget); break;
      case "AugAssign": addTarget(n.target); break;
      case "For": addTarget(n.target); n.body.forEach(visit); break;
      case "Def": out.add(n.name); break;
      case "If": n.body.forEach(visit); n.orelse.forEach(visit); break;
      case "While": n.body.forEach(visit); break;
    }
  };
  (Array.isArray(body) ? body : []).forEach(visit);
  return out;
}

const tname = (v: unknown) => typeOf(v);
const friendlyType = (v: unknown): string => ({ int: "a whole number (int)", float: "a decimal number (float)", str: "text (str)", bool: "a True/False value (bool)", NoneType: "None, which means nothing", list: "a list", tuple: "a tuple", dict: "a dictionary", range: "a range", function: "a function" } as Record<string, string>)[tname(v)] ?? "a value";

class Interp {
  rec: Recorder;
  frames: Frame[] = [];
  builtins = new Scope(null);
  changes: { text: string; name?: string; isNew?: boolean; index?: { name: string; i: number } }[] = [];
  reads: { name: string; index: number }[] = [];
  note: string | null = null;
  curLine = 1;
  watch: Map<string, string> | null = null;
  modules = new Map<string, PyModule>();

  constructor(protected src: string) {
    this.rec = new Recorder(() => this.snapshot());
    this.installBuiltins();
  }

  get frame(): Frame { return this.frames[this.frames.length - 1]; }

  /** Calls a Python function value. Implemented by the Runner (pyTracer.ts), which owns statement execution. */
  callValue(_fn: unknown, _args: unknown[], _line: number, _kw: Record<string, unknown> = {}, _label = ""): unknown {
    throw new Error("callValue is provided by the Runner");
  }

  snapshot(): FrameView[] {
    return this.frames.map((f) => {
      const vars: VarView[] = [];
      for (const [name, value] of f.scope.vars) {
        if (value instanceof PyFunc || value instanceof PyBuiltin || value instanceof PyModule) continue;
        vars.push({ name, value: makeView(value, adapter) });
      }
      return { name: f.name, args: f.args, vars, callLine: f.callLine };
    });
  }

  emit(line: number, type: Parameters<Recorder["emit"]>[0]["type"], title: string, explain: string, extra: Partial<Parameters<Recorder["emit"]>[0]> = {}) {
    const touched = new Map<string, number[]>();
    for (const r of this.reads) touched.set(r.name, [...(touched.get(r.name) ?? []), r.index]);
    for (const c of this.changes) if (c.index) touched.set(c.index.name, [...(touched.get(c.index.name) ?? []), c.index.i]);
    this.reads = [];
    this.rec.emit({ line, type, title, explain, touched: [...touched].map(([name, indices]) => ({ name, indices: [...new Set(indices)] })), ...extra });
  }

  err(type: string, msg: string): never { throw new StudentError(type, msg, this.curLine); }

  installBuiltins() {
    const def = (name: string, fn: PyBuiltin["fn"]) => this.builtins.vars.set(name, new PyBuiltin(name, fn));
    def("print", (a, kw) => {
      const sep = kw.sep === undefined || kw.sep === null ? " " : String(kw.sep);
      const end = kw.end === undefined || kw.end === null ? "\n" : String(kw.end);
      this.rec.print(a.map(str).join(sep) + end);
      return null;
    });
    def("len", (a) => {
      const v = a[0];
      if (typeof v === "string" || Array.isArray(v)) return BigInt(v.length);
      if (v instanceof PyTuple) return BigInt(v.items.length);
      if (v instanceof PyDict) return BigInt(v.size);
      if (v instanceof PyRange) return BigInt(v.values().length);
      return this.err("TypeError", `object of type '${tname(v)}' has no len()`);
    });
    def("range", (a) => {
      if (a.length < 1 || a.length > 3) this.err("TypeError", `range expected 1 to 3 arguments, got ${a.length}`);
      const n = a.map((x) => { if (!(typeof x === "bigint" || typeof x === "boolean")) this.err("TypeError", `'${tname(x)}' object cannot be interpreted as an integer`); return asBig(x as bigint | boolean); });
      return a.length === 1 ? new PyRange(0n, n[0], 1n) : new PyRange(n[0], n[1], n[2] ?? 1n);
    });
    def("int", (a) => {
      const v = a[0];
      if (v === undefined) return 0n;
      if (typeof v === "bigint") return v;
      if (typeof v === "boolean") return asBig(v);
      if (v instanceof PyFloat) { if (!Number.isFinite(v.v)) this.err("OverflowError", "cannot convert float infinity to integer"); return BigInt(Math.trunc(v.v)); }
      if (typeof v === "string") { const t = v.trim().replace(/_/g, ""); if (/^[+-]?\d+$/.test(t)) return BigInt(t); this.err("ValueError", `invalid literal for int() with base 10: ${strRepr(v)}`); }
      return this.err("TypeError", `int() argument must be a string or a number, not '${tname(v)}'`);
    });
    def("float", (a) => {
      const v = a[0];
      if (v === undefined) return new PyFloat(0);
      if (isNum(v)) return new PyFloat(numVal(v));
      if (typeof v === "string") { const t = v.trim(); if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t)) return new PyFloat(Number(t)); this.err("ValueError", `could not convert string to float: ${strRepr(v)}`); }
      return this.err("TypeError", `float() argument must be a string or a number, not '${tname(v)}'`);
    });
    def("str", (a) => (a.length ? str(a[0]) : ""));
    def("bool", (a) => truthy(a[0]));
    def("list", (a) => (a.length ? [...this.iter(a[0])] : []));
    def("tuple", (a) => new PyTuple(a.length ? [...this.iter(a[0])] : []));
    def("dict", (a) => { if (a.length) this.err("TypeError", "dict(...) with arguments is not supported by the visualizer; use {} instead"); return new PyDict(); });
    def("abs", (a) => (typeof a[0] === "bigint" ? (a[0] < 0n ? -a[0] : a[0]) : a[0] instanceof PyFloat ? new PyFloat(Math.abs(a[0].v)) : typeof a[0] === "boolean" ? asBig(a[0]) : this.err("TypeError", `bad operand type for abs(): '${tname(a[0])}'`)));
    const minmax = (name: string, pick: (c: number) => boolean) => def(name, (a, kw) => {
      const items = a.length === 1 ? [...this.iter(a[0])] : a;
      if (items.length === 0) this.err("ValueError", `${name}() arg is an empty sequence`);
      const key = kw.key as PyFunc | undefined;
      let best = items[0];
      let bestK = key ? this.callValue(key, [best], this.curLine) : best;
      for (const x of items.slice(1)) { const k = key ? this.callValue(key, [x], this.curLine) : x; if (pick(this.compare(k, bestK))) { best = x; bestK = k; } }
      return best;
    });
    minmax("max", (c) => c > 0);
    minmax("min", (c) => c < 0);
    def("sum", (a) => { let t: unknown = a[1] ?? 0n; for (const x of this.iter(a[0])) t = this.binop("+", t, x); return t; });
    def("sorted", (a, kw) => this.sortList([...this.iter(a[0])], kw.key, truthy(kw.reverse)));
    def("reversed", (a) => [...this.iter(a[0])].reverse());
    def("enumerate", (a) => [...this.iter(a[0])].map((x, i) => new PyTuple([BigInt(i + Number(a[1] ?? 0n)), x])));
    def("zip", (a) => { const ls = a.map((x) => [...this.iter(x)]); const n = Math.min(...ls.map((l) => l.length)); return Array.from({ length: ls.length ? n : 0 }, (_, i) => new PyTuple(ls.map((l) => l[i]))); });
    def("round", (a) => {
      const x = a[0];
      if (!isNum(x)) this.err("TypeError", `type ${tname(x)} doesn't define __round__ method`);
      const v = numVal(x);
      if (a[1] === undefined || a[1] === null) { const r = Math.round(v); const even = Math.abs(v % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r; return BigInt(even); }
      const d = Number(a[1]); const f = 10 ** d; const av = Math.abs(v);
      const exact = av.toFixed(Math.min(100, Math.max(0, d) + 30)); // exact decimal expansion
      const tail = (exact.split(".")[1] ?? "").slice(Math.max(0, d));
      if (/^50*$/.test(tail)) { const fl = Math.floor(av * f); const r = fl % 2 === 0 ? fl : fl + 1; return new PyFloat((Math.sign(v) * r) / f); }
      return new PyFloat(Number(v.toFixed(Math.max(0, d))));
    });
    def("pow", (a) => this.binop("**", a[0], a[1]));
    def("divmod", (a) => new PyTuple([this.binop("//", a[0], a[1]), this.binop("%", a[0], a[1])]));
    def("chr", (a) => String.fromCodePoint(Number(a[0])));
    def("ord", (a) => BigInt((a[0] as string).codePointAt(0) ?? 0));
    def("type", (a) => new PyType(tname(a[0])));
    def("input", () => { throw new UnsupportedError("input() (the visualizer has no keyboard input; set the value in the code instead, like n = 5)", this.curLine); });
    for (const name of ["Exception", "ValueError", "TypeError", "IndexError", "KeyError", "ZeroDivisionError", "RuntimeError", "AssertionError", "NameError", "AttributeError"]) {
      def(name, (a) => new PyExc(name, a.length ? str(a[0]) : ""));
    }
    const math = (name: string, f: (...x: number[]) => number, asInt = false) => (a: unknown[]) => { const r = f(...a.map((x) => (isNum(x as any) ? numVal(x as any) : this.err("TypeError", `must be real number, not ${tname(x)}`)))); return asInt ? BigInt(r) : new PyFloat(r); };
    this.modules.set("math", new PyModule("math", {
      sqrt: new PyBuiltin("sqrt", (a) => { const v = numVal(a[0] as any); if (v < 0) this.err("ValueError", "math domain error"); return new PyFloat(Math.sqrt(v)); }),
      floor: new PyBuiltin("floor", math("floor", Math.floor, true)), ceil: new PyBuiltin("ceil", math("ceil", Math.ceil, true)),
      fabs: new PyBuiltin("fabs", math("fabs", Math.abs)), sin: new PyBuiltin("sin", math("sin", Math.sin)), cos: new PyBuiltin("cos", math("cos", Math.cos)),
      log: new PyBuiltin("log", math("log", Math.log)), pow: new PyBuiltin("pow", math("pow", Math.pow)),
      gcd: new PyBuiltin("gcd", (a) => { let x = asBig(a[0] as bigint), y = asBig(a[1] as bigint); x = x < 0n ? -x : x; y = y < 0n ? -y : y; while (y) [x, y] = [y, x % y]; return x; }),
      factorial: new PyBuiltin("factorial", (a) => { let r = 1n; for (let i = 2n; i <= (a[0] as bigint); i++) r *= i; return r; }),
      pi: new PyFloat(Math.PI), e: new PyFloat(Math.E), inf: new PyFloat(Infinity),
    }));
  }

  // ---- helpers
  *iter(v: unknown): Iterable<unknown> {
    if (Array.isArray(v)) { yield* [...v]; return; }
    if (v instanceof PyTuple) { yield* v.items; return; }
    if (typeof v === "string") { yield* [...v]; return; }
    if (v instanceof PyRange) { yield* v.values(); return; }
    if (v instanceof PyDict) { yield* [...v.map.values()].map(([k]) => k); return; }
    this.err("TypeError", `'${tname(v)}' object is not iterable`);
  }

  equals(a: unknown, b: unknown): boolean {
    if (isNum(a) && isNum(b)) return numVal(a) === numVal(b) && (typeof a !== "bigint" || typeof b !== "bigint" || a === b);
    if (typeof a === "string" || typeof b === "string") return a === b;
    if (a === null || b === null) return a === b;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => this.equals(x, b[i]));
    if (a instanceof PyTuple && b instanceof PyTuple) return a.items.length === b.items.length && a.items.every((x, i) => this.equals(x, b.items[i]));
    if (a instanceof PyDict && b instanceof PyDict) return a.size === b.size && [...a.map].every(([k, [, v]]) => b.map.has(k) && this.equals(v, b.map.get(k)![1]));
    return a === b;
  }
  compare(a: unknown, b: unknown, op = "<"): number {
    if (isNum(a) && isNum(b)) { const x = numVal(a), y = numVal(b); if (typeof a === "bigint" && typeof b === "bigint") return a < b ? -1 : a > b ? 1 : 0; return x < y ? -1 : x > y ? 1 : 0; }
    if (typeof a === "string" && typeof b === "string") return a < b ? -1 : a > b ? 1 : 0;
    const la = Array.isArray(a) ? a : a instanceof PyTuple ? a.items : null, lb = Array.isArray(b) ? b : b instanceof PyTuple ? b.items : null;
    if (la && lb && Array.isArray(a) === Array.isArray(b)) { for (let i = 0; i < Math.min(la.length, lb.length); i++) { const c = this.compare(la[i], lb[i], op); if (c) return c; } return la.length - lb.length < 0 ? -1 : la.length > lb.length ? 1 : 0; }
    return this.err("TypeError", `'${op}' not supported between instances of '${tname(a)}' and '${tname(b)}'`);
  }
  sortList(list: unknown[], key: unknown, reverse: boolean): unknown[] {
    const keyed = list.map((x) => ({ x, k: key ? this.callValue(key as PyFunc, [x], this.curLine) : x }));
    keyed.sort((p, q) => this.compare(p.k, q.k));
    if (reverse) keyed.reverse();
    return keyed.map((p) => p.x);
  }

  binop(op: string, a: unknown, b: unknown): unknown {
    const bad = () => this.err("TypeError", `unsupported operand type(s) for ${op}: '${tname(a)}' and '${tname(b)}'`);
    if (isNum(a) && isNum(b)) {
      const bothInt = !(a instanceof PyFloat) && !(b instanceof PyFloat);
      if (bothInt) {
        const x = asBig(a as bigint | boolean), y = asBig(b as bigint | boolean);
        switch (op) {
          case "+": return x + y; case "-": return x - y; case "*": return x * y;
          case "/": if (y === 0n) this.err("ZeroDivisionError", "division by zero"); return new PyFloat(Number(x) / Number(y));
          case "//": { if (y === 0n) this.err("ZeroDivisionError", "integer division or modulo by zero"); let q = x / y; if ((x % y !== 0n) && ((x < 0n) !== (y < 0n))) q -= 1n; return q; }
          case "%": { if (y === 0n) this.err("ZeroDivisionError", "integer division or modulo by zero"); const r = x % y; return r !== 0n && (r < 0n) !== (y < 0n) ? r + y : r; }
          case "**": if (y < 0n) return new PyFloat(Number(x) ** Number(y)); if (y > 2000n) this.err("OverflowError", "exponent too large for the visualizer"); return x ** y;
          case "&": return x & y; case "|": return x | y; case "^": return x ^ y;
          case "<<": if (y > 2000n) this.err("OverflowError", "shift too large"); return x << y; case ">>": return x >> y;
        }
        return bad();
      }
      const x = numVal(a), y = numVal(b);
      switch (op) {
        case "+": return new PyFloat(x + y); case "-": return new PyFloat(x - y); case "*": return new PyFloat(x * y);
        case "/": if (y === 0) this.err("ZeroDivisionError", "float division by zero"); return new PyFloat(x / y);
        case "//": if (y === 0) this.err("ZeroDivisionError", "float floor division by zero"); return new PyFloat(Math.floor(x / y));
        case "%": { if (y === 0) this.err("ZeroDivisionError", "float modulo"); const r = x % y; return new PyFloat(r !== 0 && (r < 0) !== (y < 0) ? r + y : r); }
        case "**": return new PyFloat(x ** y);
      }
      return bad();
    }
    if (op === "+") {
      if (typeof a === "string" && typeof b === "string") { if (a.length + b.length > LIMITS.maxStringLength) this.err("MemoryError", "text too long for the visualizer"); return a + b; }
      if (typeof a === "string") this.err("TypeError", `can only concatenate str (not "${tname(b)}") to str`);
      if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
      if (a instanceof PyTuple && b instanceof PyTuple) return new PyTuple([...a.items, ...b.items]);
      if (Array.isArray(a)) this.err("TypeError", `can only concatenate list (not "${tname(b)}") to list`);
    }
    if (op === "*") {
      const rep = (s: unknown, n: unknown) => (typeof n === "bigint" || typeof n === "boolean" ? Math.max(0, Number(asBig(n as bigint | boolean))) : null);
      for (const [s, n] of [[a, b], [b, a]] as const) {
        const k = rep(s, n);
        if (k !== null) {
          if (typeof s === "string") { if (s.length * k > LIMITS.maxStringLength) this.err("MemoryError", "text too long for the visualizer"); return s.repeat(k); }
          if (Array.isArray(s)) { if (s.length * k > LIMITS.maxArrayLength) this.err("MemoryError", "list too big for the visualizer"); return Array.from({ length: s.length * k }, (_, i) => s[i % s.length]); }
          if (s instanceof PyTuple) return new PyTuple(Array.from({ length: s.items.length * k }, (_, i) => s.items[i % s.items.length]));
        }
      }
    }
    if (op === "%" && typeof a === "string") this.err("UnsupportedError", "% string formatting");
    return bad();
  }

  getAttr(obj: unknown, name: string, n: Node): unknown {
    const bind = (fn: (a: unknown[], kw: Record<string, unknown>) => unknown) => new PyBuiltin(name, fn);
    if (obj instanceof PyModule) { if (name in obj.members) return obj.members[name]; this.err("AttributeError", `module '${obj.name}' has no attribute '${name}'`); }
    if (Array.isArray(obj)) return this.listMethod(obj, name, n) ?? this.err("AttributeError", `'list' object has no attribute '${name}'`);
    if (typeof obj === "string") return this.strMethod(obj, name) ?? this.err("AttributeError", `'str' object has no attribute '${name}'`);
    if (obj instanceof PyDict) return this.dictMethod(obj, name, n) ?? this.err("AttributeError", `'dict' object has no attribute '${name}'`);
    if (obj instanceof PyTuple && (name === "index" || name === "count")) return bind((a) => (name === "count" ? BigInt(obj.items.filter((x) => this.equals(x, a[0])).length) : BigInt(obj.items.findIndex((x) => this.equals(x, a[0])))));
    return this.err("AttributeError", `'${tname(obj)}' object has no attribute '${name}'`);
  }

  noteChange(name: string | null, text: string, index?: number) {
    this.note = text;
    if (name) this.changes.push({ text, name, index: index !== undefined ? { name, i: index } : undefined });
  }

  listMethod(arr: unknown[], name: string, n: Node): PyBuiltin | null {
    const obj = n.obj?.t === "Name" ? (n.obj.id as string) : null;
    const nm = obj ?? "the list";
    const B = (fn: (a: unknown[], kw: Record<string, unknown>) => unknown) => new PyBuiltin(name, fn);
    switch (name) {
      case "append": return B((a) => { if (arr.length >= LIMITS.maxArrayLength) this.err("MemoryError", "list too big"); arr.push(a[0]); this.noteChange(obj, `Added ${repr(a[0])} to the end of ${nm}. It now has ${arr.length} item${arr.length === 1 ? "" : "s"}: ${repr(arr)}.`, arr.length - 1); return null; });
      case "pop": return B((a) => { if (!arr.length) this.err("IndexError", "pop from empty list"); let i = a.length ? Number(a[0]) : arr.length - 1; if (i < 0) i += arr.length; if (i < 0 || i >= arr.length) this.err("IndexError", "pop index out of range"); const [v] = arr.splice(i, 1); this.noteChange(obj, `Removed ${repr(v)} (the item at index ${i}) from ${nm}. It is now ${repr(arr)}.`); return v; });
      case "insert": return B((a) => { let i = Number(a[0]); if (i < 0) i = Math.max(0, arr.length + i); i = Math.min(i, arr.length); arr.splice(i, 0, a[1]); this.noteChange(obj, `Inserted ${repr(a[1])} at index ${i} of ${nm}. Items after it moved one place to the right. It is now ${repr(arr)}.`, i); return null; });
      case "extend": return B((a) => { arr.push(...this.iter(a[0])); this.noteChange(obj, `Added all items of ${repr(a[0])} to the end of ${nm}. It is now ${repr(arr)}.`); return null; });
      case "remove": return B((a) => { const i = arr.findIndex((x) => this.equals(x, a[0])); if (i < 0) this.err("ValueError", "list.remove(x): x not in list"); arr.splice(i, 1); this.noteChange(obj, `Removed the first ${repr(a[0])} from ${nm}. It is now ${repr(arr)}.`); return null; });
      case "reverse": return B(() => { arr.reverse(); this.noteChange(obj, `Reversed ${nm} in place. It is now ${repr(arr)}.`); return null; });
      case "sort": return B((_a, kw) => { const s = this.sortList([...arr], kw.key, truthy(kw.reverse)); arr.splice(0, arr.length, ...s); this.noteChange(obj, `Sorted ${nm} in place. It is now ${repr(arr)}.`); return null; });
      case "clear": return B(() => { arr.length = 0; this.noteChange(obj, `Removed every item from ${nm}. It is now empty.`); return null; });
      case "copy": return B(() => [...arr]);
      case "index": return B((a) => { const i = arr.findIndex((x) => this.equals(x, a[0])); if (i < 0) this.err("ValueError", `${repr(a[0])} is not in list`); return BigInt(i); });
      case "count": return B((a) => BigInt(arr.filter((x) => this.equals(x, a[0])).length));
    }
    return null;
  }
  strMethod(s: string, name: string): PyBuiltin | null {
    const B = (fn: (a: unknown[]) => unknown) => new PyBuiltin(name, fn);
    const S = (v: unknown) => { if (typeof v !== "string") this.err("TypeError", `must be str, not ${tname(v)}`); return v as string; };
    switch (name) {
      case "upper": return B(() => s.toUpperCase()); case "lower": return B(() => s.toLowerCase());
      case "strip": return B((a) => (a.length ? s.replace(new RegExp(`^[${escapeRe(S(a[0]))}]+|[${escapeRe(S(a[0]))}]+$`, "g"), "") : s.trim()));
      case "lstrip": return B(() => s.trimStart()); case "rstrip": return B(() => s.trimEnd());
      case "capitalize": return B(() => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase());
      case "title": return B(() => s.replace(/\b\w/g, (c) => c.toUpperCase()));
      case "split": return B((a) => (a.length && a[0] !== null ? s.split(S(a[0])) : s.trim().split(/\s+/).filter(Boolean)));
      case "join": return B((a) => [...this.iter(a[0])].map((x) => { if (typeof x !== "string") this.err("TypeError", `sequence item: expected str instance, ${tname(x)} found`); return x as string; }).join(s));
      case "replace": return B((a) => s.split(S(a[0])).join(S(a[1])));
      case "startswith": return B((a) => s.startsWith(S(a[0]))); case "endswith": return B((a) => s.endsWith(S(a[0])));
      case "find": return B((a) => BigInt(s.indexOf(S(a[0])))); case "count": return B((a) => BigInt(S(a[0]) ? s.split(S(a[0])).length - 1 : s.length + 1));
      case "index": return B((a) => { const i = s.indexOf(S(a[0])); if (i < 0) this.err("ValueError", "substring not found"); return BigInt(i); });
      case "isdigit": return B(() => /^\d+$/.test(s)); case "isalpha": return B(() => /^[A-Za-z]+$/.test(s));
      case "isalnum": return B(() => /^[A-Za-z0-9]+$/.test(s)); case "isspace": return B(() => /^\s+$/.test(s));
      case "isupper": return B(() => /[A-Z]/.test(s) && s === s.toUpperCase()); case "islower": return B(() => /[a-z]/.test(s) && s === s.toLowerCase());
      case "zfill": return B((a) => s.padStart(Number(a[0]), "0"));
      case "format": return B((a) => { let i = 0; return s.replace(/\{(\d*)(?::([^}]*))?\}/g, (_m, idx, spec) => this.formatSpec(a[idx === "" ? i++ : Number(idx)], spec ?? "")); });
    }
    return null;
  }
  dictMethod(d: PyDict, name: string, n: Node): PyBuiltin | null {
    const obj = n.obj?.t === "Name" ? (n.obj.id as string) : null;
    const B = (fn: (a: unknown[]) => unknown) => new PyBuiltin(name, fn);
    switch (name) {
      case "keys": return B(() => [...d.map.values()].map(([k]) => k));
      case "values": return B(() => [...d.map.values()].map(([, v]) => v));
      case "items": return B(() => [...d.map.values()].map(([k, v]) => new PyTuple([k, v])));
      case "get": return B((a) => { const e = d.map.get(keyOf(a[0])); return e ? e[1] : a.length > 1 ? a[1] : null; });
      case "pop": return B((a) => { const k = keyOf(a[0]); const e = d.map.get(k); if (!e) { if (a.length > 1) return a[1]; this.err("KeyError", repr(a[0])); } d.map.delete(k); this.noteChange(obj, `Removed the key ${repr(a[0])} from the dictionary.`); return e![1]; });
      case "setdefault": return B((a) => { const k = keyOf(a[0]); if (!d.map.has(k)) d.map.set(k, [a[0], a[1] ?? null]); return d.map.get(k)![1]; });
      case "update": return B((a) => { if (a[0] instanceof PyDict) for (const [k, e] of a[0].map) d.map.set(k, e); this.noteChange(obj, "Updated the dictionary with the new keys and values."); return null; });
    }
    return null;
  }

  formatSpec(v: unknown, spec: string): string {
    if (!spec) return str(v);
    const m = /^(?:(.)?([<>^]))?([+-])?(0)?(\d+)?(,)?(?:\.(\d+))?([dfsex%])?$/.exec(spec);
    if (!m) this.err("ValueError", `Invalid format specifier '${spec}'`);
    const [, fill, align, sign, zero, width, comma, prec, type] = m!;
    let body: string;
    if (type === "f" || type === "e" || type === "%") { if (!isNum(v as any)) this.err("ValueError", `Unknown format code '${type}' for object of type '${tname(v)}'`); const x = numVal(v as any); body = type === "f" ? x.toFixed(prec === undefined ? 6 : Number(prec)) : type === "%" ? (x * 100).toFixed(prec === undefined ? 6 : Number(prec)) + "%" : x.toExponential(prec === undefined ? 6 : Number(prec)).replace(/e([+-])(\d)$/, "e$10$2"); }
    else if (type === "d") { if (typeof v !== "bigint" && typeof v !== "boolean") this.err("ValueError", `Unknown format code 'd' for object of type '${tname(v)}'`); body = str(asBig(v as bigint | boolean)); }
    else { body = str(v); if (prec !== undefined && typeof v === "string") body = body.slice(0, Number(prec)); }
    if (comma) body = body.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    if (sign === "+" && isNum(v as any) && !body.startsWith("-")) body = "+" + body;
    const w = Number(width ?? 0);
    const pad = fill ?? (zero ? "0" : " ");
    const al = align ?? (zero ? "=" : isNum(v as any) ? ">" : "<");
    if (body.length >= w) return body;
    const gap = w - body.length;
    if (al === "=") { const sg = /^[+-]/.test(body) ? body[0] : ""; return sg + pad.repeat(gap) + body.slice(sg.length); }
    if (al === ">") return pad.repeat(gap) + body;
    if (al === "^") return pad.repeat(Math.floor(gap / 2)) + body + pad.repeat(Math.ceil(gap / 2));
    return body + pad.repeat(gap);
  }

  lookup(name: string, scope: Scope, n: Node): unknown {
    for (let s: Scope | null = scope; s; s = s.parent) {
      if (s.vars.has(name)) return s.vars.get(name);
      if (s.locals?.has(name)) this.err("UnboundLocalError", `local variable '${name}' referenced before assignment`);
    }
    if (this.builtins.vars.has(name)) return this.builtins.vars.get(name);
    return this.err("NameError", `name '${name}' is not defined`), n;
  }
}

const escapeRe = (s: string) => s.replace(/[\\\]^-]/g, "\\$&");
function truthy(v: unknown): boolean {
  if (v === null || v === undefined) return false;
  if (typeof v === "boolean") return v;
  if (typeof v === "bigint") return v !== 0n;
  if (v instanceof PyFloat) return v.v !== 0;
  if (typeof v === "string") return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (v instanceof PyTuple) return v.items.length > 0;
  if (v instanceof PyDict) return v.size > 0;
  if (v instanceof PyRange) return v.values().length > 0;
  return true;
}

export { Interp, Scope, Frame, BreakSig, ContinueSig, ReturnSig, PyFloat, PyTuple, PyRange, PyDict, PyFunc, PyBuiltin, PyModule, PyExc, PyType, PySyntax, Parser, tokenize, repr, str, typeOf, truthy, keyOf, assignedNames, friendlyType, isNum, numVal, asBig, strRepr };
export type { Node };
