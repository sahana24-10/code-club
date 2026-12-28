import { parse } from "acorn";
import {
  LimitError,
  Recorder,
  StopTrace,
  StudentError,
  UnsupportedError,
  makeView,
  viewText,
  type ViewAdapter,
} from "./core";
import { LIMITS, type FrameView, type TraceProblem, type TraceResult, type VarView } from "./types";
import { explainError } from "../errors/explain";

// A tracer for JavaScript. It does NOT run the student's code with eval or
// new Function. It reads the code with a parser (acorn) and walks the syntax tree
// itself, one step at a time, recording what happens. Every statement, call and
// loop turn is counted, so an infinite loop is stopped after a fixed budget.

type N = { type: string; start: number; end: number; loc: { start: { line: number; column: number }; end: { line: number; column: number } }; [k: string]: any };

class Binding {
  constructor(public value: unknown, public kind: "var" | "let" | "const" | "param" | "func", public init = true) {}
}
class Scope {
  vars = new Map<string, Binding>();
  constructor(public parent: Scope | null) {}
  lookup(name: string): Binding | undefined {
    for (let s: Scope | null = this; s; s = s.parent) {
      const b = s.vars.get(name);
      if (b) return b;
    }
    return undefined;
  }
}
class FuncVal {
  constructor(public name: string, public params: N[], public body: N, public exprBody: boolean, public scope: Scope, public line: number) {}
}
class Builtin {
  constructor(public name: string, public fn: (args: unknown[]) => unknown) {}
}
class Namespace {
  constructor(public name: string, public members: Record<string, unknown>) {}
}
class Frame {
  selfCalls = 0;
  constructor(public name: string, public args: string, public callLine: number | null, public top: Scope, public scope: Scope) {}
}
class BreakSig {}
class ContinueSig {}
class ReturnSig {
  constructor(public value: unknown) {}
}

const hasOwn = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const newObject = (): Record<string, unknown> => Object.create(null);
const isPlainObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v) && Object.getPrototypeOf(v) === null;
const isCallable = (v: unknown): v is FuncVal | Builtin => v instanceof FuncVal || v instanceof Builtin;

// ---- how values are written (close to what console.log prints in Node)
function show(v: unknown, nested = false, depth = 0): string {
  if (typeof v === "string") return nested ? `'${v.replace(/'/g, "\\'")}'` : v;
  if (v === undefined) return "undefined";
  if (v === null) return "null";
  if (isCallable(v)) return v instanceof FuncVal ? `[Function: ${v.name || "anonymous"}]` : `[Function: ${v.name}]`;
  if (Array.isArray(v)) {
    if (depth > 2) return "[Array]";
    if (v.length === 0) return "[]";
    return "[ " + v.slice(0, 100).map((x) => show(x, true, depth + 1)).join(", ") + (v.length > 100 ? ", ..." : "") + " ]";
  }
  if (isPlainObj(v)) {
    if (depth > 2) return "[Object]";
    const keys = Object.keys(v);
    if (keys.length === 0) return "{}";
    return "{ " + keys.map((k) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`}: ${show(v[k], true, depth + 1)}`).join(", ") + " }";
  }
  if (v instanceof Namespace) return `[object ${v.name}]`;
  return Object.is(v, -0) ? "-0" : String(v);
}

const adapter: ViewAdapter = {
  classify(v) {
    if (typeof v === "number") return "num";
    if (typeof v === "string") return "str";
    if (typeof v === "boolean") return "bool";
    if (v === null || v === undefined) return "none";
    if (isCallable(v)) return "func";
    if (Array.isArray(v)) return "list";
    if (isPlainObj(v)) return "obj";
    return "other";
  },
  text(v) {
    return typeof v === "string" ? JSON.stringify(v) : show(v);
  },
  items: (v) => v as unknown[],
  entries: (v) => Object.keys(v as object).map((k) => [k, (v as Record<string, unknown>)[k]] as [string, unknown]),
};

const SUPPORTED = new Set([
  "Program", "VariableDeclaration", "VariableDeclarator", "FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression",
  "ExpressionStatement", "IfStatement", "ForStatement", "WhileStatement", "DoWhileStatement", "ForOfStatement", "ForInStatement",
  "BlockStatement", "ReturnStatement", "BreakStatement", "ContinueStatement", "EmptyStatement", "SwitchStatement", "SwitchCase",
  "Literal", "Identifier", "TemplateLiteral", "TemplateElement", "BinaryExpression", "LogicalExpression", "UnaryExpression",
  "UpdateExpression", "AssignmentExpression", "ConditionalExpression", "CallExpression", "MemberExpression", "ArrayExpression",
  "ObjectExpression", "Property", "NewExpression", "SpreadElement", "ArrayPattern", "AssignmentPattern", "RestElement", "SequenceExpression",
  "ChainExpression",
]);

const FRIENDLY: Record<string, string> = {
  ClassDeclaration: "classes (class ...)", ClassExpression: "classes (class ...)", ClassBody: "classes", MethodDefinition: "classes",
  ThisExpression: "the keyword this", NewExpression: "the new keyword", TryStatement: "try / catch", ThrowStatement: "throw",
  LabeledStatement: "labels", AwaitExpression: "await / async", YieldExpression: "generators (yield)", ObjectPattern: "object destructuring ({ a, b } = ...)",
  TaggedTemplateExpression: "tagged templates", ImportDeclaration: "import", ExportNamedDeclaration: "export", MetaProperty: "meta properties",
  WithStatement: "with", DebuggerStatement: "debugger", Super: "super",
};

function walk(node: N, visit: (n: N) => void) {
  visit(node);
  for (const key of Object.keys(node)) {
    if (key === "loc" || key === "type") continue;
    const child = (node as any)[key];
    if (Array.isArray(child)) child.forEach((c) => c && typeof c.type === "string" && walk(c, visit));
    else if (child && typeof child.type === "string") walk(child, visit);
  }
}

class Interp {
  rec: Recorder;
  frames: Frame[] = [];
  root = new Scope(null);
  note: string | null = null;
  changes: { text: string; name?: string; index?: { name: string; i: number } }[] = [];
  reads: { name: string; index: number }[] = [];
  watch: Map<string, string> | null = null;

  constructor(private src: string) {
    this.rec = new Recorder(() => this.snapshot());
    this.installGlobals();
  }

  text(n: N) {
    return this.src.slice(n.start, n.end);
  }

  // ---------------------------------------------------------------- frames
  snapshot(): FrameView[] {
    return this.frames.map((f) => {
      const merged = new Map<string, unknown>();
      const chain: Scope[] = [];
      for (let s: Scope | null = f.scope; s; s = s.parent) {
        chain.unshift(s);
        if (s === f.top) break;
      }
      for (const s of chain) {
        for (const [name, b] of s.vars) {
          if (!b.init || b.kind === "func" || isCallable(b.value)) merged.delete(name);
          else merged.set(name, b.value);
        }
      }
      const vars: VarView[] = [...merged].map(([name, value]) => ({ name, value: makeView(value, adapter) }));
      return { name: f.name, args: f.args, vars, callLine: f.callLine };
    });
  }

  get frame(): Frame {
    return this.frames[this.frames.length - 1];
  }

  emit(line: number, type: Parameters<Recorder["emit"]>[0]["type"], title: string, explain: string, extra: Partial<Parameters<Recorder["emit"]>[0]> = {}) {
    const touched = new Map<string, number[]>();
    for (const r of this.reads) touched.set(r.name, [...(touched.get(r.name) ?? []), r.index]);
    for (const c of this.changes) if (c.index) touched.set(c.index.name, [...(touched.get(c.index.name) ?? []), c.index.i]);
    this.reads = [];
    this.rec.emit({
      line, type, title, explain,
      touched: [...touched].map(([name, indices]) => ({ name, indices: [...new Set(indices)] })),
      ...extra,
    });
  }

  // --------------------------------------------------------------- globals
  installGlobals() {
    const def = (name: string, value: unknown) => this.root.vars.set(name, new Binding(value, "const"));
    const out = (args: unknown[]) => {
      this.rec.print(args.map((a) => show(a)).join(" ") + "\n");
      return undefined;
    };
    def("console", new Namespace("console", { log: new Builtin("log", out), info: new Builtin("info", out), warn: new Builtin("warn", out), error: new Builtin("error", out) }));
    const num = (v: unknown) => Number(v as any);
    const m = (name: string, f: (...a: number[]) => number) => new Builtin(name, (a) => f(...a.map(num)));
    def("Math", new Namespace("Math", {
      floor: m("floor", Math.floor), ceil: m("ceil", Math.ceil), round: m("round", Math.round), trunc: m("trunc", Math.trunc),
      abs: m("abs", Math.abs), sqrt: m("sqrt", Math.sqrt), pow: m("pow", Math.pow), max: m("max", Math.max), min: m("min", Math.min),
      sign: m("sign", Math.sign), log: m("log", Math.log), log2: m("log2", Math.log2), log10: m("log10", Math.log10), random: m("random", Math.random),
      PI: Math.PI, E: Math.E,
    }));
    def("Number", new Namespace("Number", {
      isInteger: new Builtin("isInteger", (a) => Number.isInteger(a[0])), MAX_SAFE_INTEGER: Number.MAX_SAFE_INTEGER, MIN_SAFE_INTEGER: Number.MIN_SAFE_INTEGER,
      isNaN: new Builtin("isNaN", (a) => Number.isNaN(a[0])),
    }));
    def("String", new Builtin("String", (a) => show(a[0])));
    def("Boolean", new Builtin("Boolean", (a) => !!a[0]));
    def("parseInt", new Builtin("parseInt", (a) => parseInt(String(a[0]), a[1] === undefined ? undefined : Number(a[1]))));
    def("parseFloat", new Builtin("parseFloat", (a) => parseFloat(String(a[0]))));
    def("isNaN", new Builtin("isNaN", (a) => Number.isNaN(Number(a[0]))));
    def("Infinity", Infinity);
    def("NaN", NaN);
    def("undefined", undefined);
    def("Array", new Namespace("Array", {
      isArray: new Builtin("isArray", (a) => Array.isArray(a[0])),
      from: new Builtin("from", (a) => {
        const src = a[0];
        let base: unknown[];
        if (typeof src === "string" || Array.isArray(src)) base = Array.from(src as any);
        else if (isPlainObj(src) && typeof src.length === "number") base = Array.from({ length: Math.min(src.length, LIMITS.maxArrayLength) }, () => undefined);
        else throw new StudentError("TypeError", "Array.from needs an array, a string or { length: n }", this.curLine);
        return isCallable(a[1]) ? base.map((x, i) => this.call(a[1] as any, [x, i], this.curLine, true)) : base;
      }),
    }));
    def("JSON", new Namespace("JSON", {
      stringify: new Builtin("stringify", (a) => {
        const conv = (v: unknown, d: number): unknown => {
          if (d > 20) throw new StudentError("TypeError", "Converting circular structure to JSON", this.curLine);
          if (Array.isArray(v)) return v.map((x) => (x === undefined || isCallable(x) ? null : conv(x, d + 1)));
          if (isPlainObj(v)) {
            const o: Record<string, unknown> = {};
            for (const k of Object.keys(v)) if (v[k] !== undefined && !isCallable(v[k])) o[k] = conv(v[k], d + 1);
            return o;
          }
          return isCallable(v) ? undefined : v;
        };
        return JSON.stringify(conv(a[0], 0));
      }),
    }));
    def("Object", new Namespace("Object", {
      keys: new Builtin("keys", (a) => (isPlainObj(a[0]) ? Object.keys(a[0]) : Array.isArray(a[0]) ? a[0].map((_, i) => String(i)) : [])),
      values: new Builtin("values", (a) => (isPlainObj(a[0]) ? Object.values(a[0]) : Array.isArray(a[0]) ? [...a[0]] : [])),
      entries: new Builtin("entries", (a) => (isPlainObj(a[0]) ? Object.entries(a[0]) : Array.isArray(a[0]) ? a[0].map((x, i) => [String(i), x]) : [])),
    }));
  }

  // --------------------------------------------------------------- running
  curLine = 1;

  run(ast: N) {
    const top = new Scope(this.root);
    this.frames.push(new Frame("main program", "", null, top, top));
    this.hoist(ast.body, top, top);
    this.emit(0, "start", "Start", "The program is about to start. Press Next Step to run it one step at a time.");
    for (const st of ast.body) this.exec(st, top);
    this.emit(0, "end", "Finished", "The program has finished. The final values are shown.");
  }

  hoist(stmts: N[], scope: Scope, fnScope: Scope) {
    for (const st of stmts) {
      if (st.type === "FunctionDeclaration") {
        scope.vars.set(st.id.name, new Binding(new FuncVal(st.id.name, st.params, st.body, false, scope, st.loc.start.line), "func"));
      } else if (st.type === "VariableDeclaration" && st.kind !== "var") {
        for (const d of st.declarations) this.declarePattern(d.id, scope, st.kind, false);
      }
    }
    if (scope === fnScope) for (const st of stmts) this.hoistVars(st, fnScope);
  }
  hoistVars(st: N, fnScope: Scope) {
    walk(st, (n) => {
      if (n.type === "VariableDeclaration" && n.kind === "var") {
        for (const d of n.declarations) this.declarePattern(d.id, fnScope, "var", true, true);
      }
    });
  }
  // note: walk() also enters nested functions; their `var`s are harmless extras that get shadowed on call.
  declarePattern(p: N, scope: Scope, kind: Binding["kind"], init: boolean, onlyIfMissing = false) {
    if (p.type === "Identifier") {
      if (onlyIfMissing && scope.vars.has(p.name)) return;
      scope.vars.set(p.name, new Binding(undefined, kind, init));
    } else if (p.type === "ArrayPattern") {
      for (const e of p.elements) if (e) this.declarePattern(e.type === "RestElement" ? e.argument : e.type === "AssignmentPattern" ? e.left : e, scope, kind, init, onlyIfMissing);
    }
  }

  withScope<T>(scope: Scope, fn: () => T): T {
    const f = this.frame;
    const prev = f.scope;
    f.scope = scope;
    try {
      return fn();
    } finally {
      f.scope = prev;
    }
  }

  execBlockBody(stmts: N[], scope: Scope) {
    this.hoist(stmts, scope, this.frame.top === scope ? scope : this.frame.top);
    for (const st of stmts) this.exec(st, scope);
  }

  exec(node: N, scope: Scope): void {
    this.rec.tick();
    this.curLine = node.loc.start.line;
    this.changes = [];
    this.note = null;
    switch (node.type) {
      case "EmptyStatement":
      case "FunctionDeclaration":
        return;
      case "VariableDeclaration":
        return this.execDeclaration(node, scope);
      case "ExpressionStatement":
        return this.execExpressionStatement(node, scope);
      case "BlockStatement": {
        const inner = new Scope(scope);
        this.withScope(inner, () => this.execBlockBody(node.body, inner));
        return;
      }
      case "IfStatement": {
        const ok = this.condition(node.test, scope, "if", !!node.alternate);
        if (ok) this.exec(node.consequent, scope);
        else if (node.alternate) this.exec(node.alternate, scope);
        return;
      }
      case "WhileStatement":
        return this.execWhile(node, scope);
      case "DoWhileStatement":
        return this.execDoWhile(node, scope);
      case "ForStatement":
        return this.execFor(node, scope);
      case "ForOfStatement":
      case "ForInStatement":
        return this.execForEach(node, scope);
      case "SwitchStatement":
        return this.execSwitch(node, scope);
      case "ReturnStatement": {
        const value = node.argument ? this.ev(node.argument, scope) : undefined;
        throw new ReturnSig(this.finishReturn(node.loc.start.line, value));
      }
      case "BreakStatement":
        this.emit(node.loc.start.line, "loop", "break", "The break statement stops the loop (or switch) immediately and jumps to the code after it.");
        throw new BreakSig();
      case "ContinueStatement":
        this.emit(node.loc.start.line, "loop", "continue", "The continue statement skips the rest of this round and goes straight to the next one.");
        throw new ContinueSig();
      default:
        throw new UnsupportedError(FRIENDLY[node.type] ?? node.type, node.loc.start.line, node.loc.start.column);
    }
  }

  // -------------------------------------------------------- declarations
  execDeclaration(node: N, scope: Scope) {
    for (const d of node.declarations) {
      this.changes = [];
      const line = d.loc.start.line;
      let value: unknown = undefined;
      if (d.init) {
        value = this.ev(d.init, scope);
        if (value instanceof FuncVal && !value.name && d.id.type === "Identifier") value.name = d.id.name;
      } else if (node.kind === "const") {
        throw new StudentError("SyntaxError", "Missing initializer in const declaration", line);
      }
      if (node.kind === "var" && !d.init) continue; // `var x;` does nothing at run time
      this.bindPattern(d.id, value, scope, node.kind, true);
      this.describeDeclaration(line, d.id, value, node.kind);
    }
  }

  bindPattern(p: N, value: unknown, scope: Scope, kind: Binding["kind"], declare: boolean) {
    if (p.type === "Identifier") {
      const existing = declare ? scope.vars.get(p.name) : undefined;
      if (declare && existing && !existing.init) {
        existing.value = value;
        existing.init = true;
        existing.kind = kind;
      } else if (declare && existing && kind === "var") existing.value = value;
      else scope.vars.set(p.name, new Binding(value, kind));
      this.changes.push({ text: p.name, name: p.name });
    } else if (p.type === "ArrayPattern") {
      const arr = Array.isArray(value) ? value : typeof value === "string" ? [...value] : null;
      if (!arr) throw new StudentError("TypeError", `${show(value)} is not iterable`, this.curLine);
      p.elements.forEach((e: N | null, i: number) => {
        if (!e) return;
        if (e.type === "RestElement") this.bindPattern(e.argument, arr.slice(i), scope, kind, declare);
        else if (e.type === "AssignmentPattern") this.bindPattern(e.left, arr[i] === undefined ? this.ev(e.right, scope) : arr[i], scope, kind, declare);
        else this.bindPattern(e, arr[i], scope, kind, declare);
      });
    } else {
      throw new UnsupportedError(FRIENDLY[p.type] ?? p.type, p.loc.start.line, p.loc.start.column);
    }
  }

  describeDeclaration(line: number, id: N, value: unknown, kind: string) {
    const names = this.changes.map((c) => c.name).filter(Boolean) as string[];
    const shown = show(value, true);
    let explain: string;
    if (id.type === "Identifier") {
      if (Array.isArray(value)) explain = `Created the array ${id.name}. It holds ${value.length} item${value.length === 1 ? "" : "s"}: ${shown}. The first item has index 0.`;
      else if (isPlainObj(value)) explain = `Created the object ${id.name} with the contents ${shown}.`;
      else if (isCallable(value)) explain = `Created ${id.name} and stored a function in it. The function runs when you call it.`;
      else explain = `Created the variable ${id.name} and stored ${shown} in it (${typeName(value)}).`;
      if (kind === "const") explain += " Because it is a const, the name cannot be given a new value later.";
    } else {
      explain = `Unpacked the values and stored them in ${names.join(", ")}.`;
    }
    this.emit(line, "declare", names.length === 1 ? `Create ${names[0]}` : "Create variables", explain, { changed: names });
  }

  // ---------------------------------------------------- expression statements
  execExpressionStatement(node: N, scope: Scope) {
    const e = node.expression;
    const line = node.loc.start.line;
    const framesBefore = this.frames.length;
    const printedBefore = this.rec.printCount;
    const value = this.ev(e, scope);
    if (this.frames.length !== framesBefore) return;
    if ((e.type === "AssignmentExpression" || e.type === "UpdateExpression") && this.changes.length) {
      const names = this.changes.filter((c) => c.name).map((c) => c.name as string);
      const isIndex = this.changes.some((c) => c.index);
      this.emit(line, isIndex ? "array" : "assign", isIndex ? "Change an item" : names.length === 1 ? `Update ${names[0]}` : "Update variables", this.changes.map((c) => c.text).join(" "), {
        changed: [...names, ...this.changes.filter((c) => c.index).map((c) => (c.index as { name: string }).name)],
      });
    } else if (this.rec.printCount > printedBefore) {
      this.emit(line, "print", "Print", `The program printed: ${this.rec.lastPrint || "(an empty line)"}. It appears in the output box.`);
    } else if (this.note) {
      this.emit(line, "array", "Change an item", this.note, { changed: this.changes.map((c) => c.name).filter(Boolean) as string[] });
    } else if (e.type !== "CallExpression" || !this.isUserCall(e, scope)) {
      this.emit(line, "expr", "Run", `Ran ${this.text(e)}${value === undefined ? "" : ` which gave ${show(value, true)}`}.`);
    }
  }
  isUserCall(e: N, scope: Scope): boolean {
    if (e.callee.type === "Identifier") return scope.lookup(e.callee.name)?.value instanceof FuncVal;
    return false;
  }

  // ----------------------------------------------------------- conditions
  condition(test: N, scope: Scope, kind: "if" | "while" | "for" | "do", hasElse = false): boolean {
    this.watch = new Map();
    this.reads = [];
    let result: boolean;
    try {
      result = !!this.ev(test, scope);
    } finally {
      // keep this.watch for message below
    }
    const text = this.text(test);
    const pairs = [...this.watch].filter(([k]) => k !== text).slice(0, 4).map(([k, v]) => `${k} is ${v}`);
    this.watch = null;
    const withValues = pairs.length ? ` Right now ${pairs.join(", ")}.` : "";
    let why: string;
    if (kind === "if") why = result ? "It is true, so the code inside this if runs." : hasElse ? "It is false, so JavaScript skips the if part and runs the else part." : "It is false, so JavaScript skips the code inside this if.";
    else if (kind === "while" || kind === "for") why = result ? "It is true, so the loop body runs again." : "It is false, so the loop ends here.";
    else why = result ? "It is true, so the loop goes round again." : "It is false, so the loop ends here.";
    this.emit(test.loc.start.line, "condition", `Check: ${text}`, `JavaScript checks the condition ${text}.${withValues} The answer is ${result}. ${why}`, { condition: { text, result } });
    return result;
  }

  execWhile(node: N, scope: Scope) {
    try {
      while (this.condition(node.test, scope, "while")) {
        this.rec.tick();
        try {
          this.exec(node.body, scope);
        } catch (e) {
          if (!(e instanceof ContinueSig)) throw e;
        }
      }
    } catch (e) {
      if (!(e instanceof BreakSig)) throw e;
    }
  }
  execDoWhile(node: N, scope: Scope) {
    try {
      do {
        this.rec.tick();
        try {
          this.exec(node.body, scope);
        } catch (e) {
          if (!(e instanceof ContinueSig)) throw e;
        }
      } while (this.condition(node.test, scope, "do"));
    } catch (e) {
      if (!(e instanceof BreakSig)) throw e;
    }
  }

  execFor(node: N, scope: Scope) {
    let cur = new Scope(scope);
    const frame = this.frame;
    const prev = frame.scope;
    frame.scope = cur;
    try {
      if (node.init) {
        if (node.init.type === "VariableDeclaration") {
          for (const d of node.init.declarations) this.declarePattern(d.id, cur, node.init.kind === "var" ? "let" : node.init.kind, false);
          this.execDeclaration(node.init, cur);
        } else this.ev(node.init, cur);
      }
      for (;;) {
        this.rec.tick();
        if (node.test && !this.condition(node.test, cur, "for")) break;
        try {
          this.exec(node.body, cur);
        } catch (e) {
          if (!(e instanceof ContinueSig)) throw e;
        }
        const next = new Scope(scope);
        for (const [k, b] of cur.vars) next.vars.set(k, new Binding(b.value, b.kind, b.init));
        cur = next;
        frame.scope = cur;
        if (node.update) this.execUpdate(node.update, cur);
      }
    } catch (e) {
      if (!(e instanceof BreakSig)) throw e;
    } finally {
      frame.scope = prev;
    }
  }
  execUpdate(update: N, scope: Scope) {
    this.changes = [];
    this.curLine = update.loc.start.line;
    this.ev(update, scope);
    const names = this.changes.filter((c) => c.name).map((c) => c.name as string);
    if (this.changes.length) this.emit(update.loc.start.line, "assign", "Loop update", `${this.changes.map((c) => c.text).join(" ")} This is the update step of the for loop, which runs after each round.`, { changed: names });
  }

  execForEach(node: N, scope: Scope) {
    const isOf = node.type === "ForOfStatement";
    const subject = this.ev(node.right, scope);
    let items: unknown[];
    if (isOf) {
      if (Array.isArray(subject)) items = [...subject];
      else if (typeof subject === "string") items = [...subject];
      else throw new StudentError("TypeError", `${show(subject)} is not iterable`, node.loc.start.line);
    } else if (Array.isArray(subject)) items = subject.map((_, i) => String(i));
    else if (isPlainObj(subject)) items = Object.keys(subject);
    else items = [];
    const left = node.left;
    const declKind = left.type === "VariableDeclaration" ? (left.kind === "var" ? "let" : left.kind) : null;
    const target = left.type === "VariableDeclaration" ? left.declarations[0].id : left;
    const what = this.text(node.right);
    const frame = this.frame;
    const prev = frame.scope;
    let n = 0;
    try {
      for (const item of items) {
        this.rec.tick();
        const iter = new Scope(scope);
        frame.scope = iter;
        this.changes = [];
        if (declKind) this.bindPattern(target, item, iter, declKind, true);
        else this.assignTarget(target, item, iter, "=");
        n++;
        const name = target.type === "Identifier" ? target.name : "the loop variables";
        this.emit(node.loc.start.line, "loop", `Round ${n}`, `Round ${n} of ${items.length}: ${isOf ? "the loop takes the next item from" : "the loop takes the next key (position) of"} ${what}, and stores ${show(item, true)} in ${name}.`, { changed: this.changes.map((c) => c.name).filter(Boolean) as string[] });
        try {
          this.exec(node.body, iter);
        } catch (e) {
          if (!(e instanceof ContinueSig)) throw e;
        }
      }
      frame.scope = prev;
      this.emit(node.loc.start.line, "loop", "Loop ends", `There are no more ${isOf ? "items" : "keys"} in ${what}, so the loop ends.`);
    } catch (e) {
      if (!(e instanceof BreakSig)) throw e;
    } finally {
      frame.scope = prev;
    }
  }

  execSwitch(node: N, scope: Scope) {
    const d = this.ev(node.discriminant, scope);
    const line = node.loc.start.line;
    let start = node.cases.findIndex((c: N) => c.test && this.ev(c.test, scope) === d);
    if (start < 0) start = node.cases.findIndex((c: N) => !c.test);
    this.emit(line, "condition", `switch (${this.text(node.discriminant)})`, `The switch looks at ${show(d, true)} and ${start < 0 ? "finds no matching case, so nothing runs" : "jumps to the matching case"}.`);
    if (start < 0) return;
    const inner = new Scope(scope);
    try {
      this.withScope(inner, () => {
        for (const c of node.cases.slice(start)) for (const st of c.consequent) this.exec(st, inner);
      });
    } catch (e) {
      if (!(e instanceof BreakSig)) throw e;
    }
  }

  // ---------------------------------------------------------- expressions
  ev(n: N, scope: Scope): unknown {
    switch (n.type) {
      case "Literal":
        if (n.regex || n.bigint) throw new UnsupportedError(n.regex ? "regular expressions" : "BigInt numbers", n.loc.start.line, n.loc.start.column);
        return n.value;
      case "Identifier": {
        if (n.name === "undefined") return undefined;
        const b = scope.lookup(n.name);
        if (!b) throw new StudentError("ReferenceError", `${n.name} is not defined`, n.loc.start.line);
        if (!b.init) throw new StudentError("ReferenceError", `Cannot access '${n.name}' before initialization`, n.loc.start.line);
        if (this.watch && !isCallable(b.value)) this.watch.set(n.name, show(b.value, true));
        return b.value;
      }
      case "TemplateLiteral": {
        let s = n.quasis[0].value.cooked as string;
        n.expressions.forEach((e: N, i: number) => {
          s += show(this.ev(e, scope)) + (n.quasis[i + 1].value.cooked as string);
        });
        return s;
      }
      case "ArrayExpression": {
        const out: unknown[] = [];
        for (const e of n.elements) {
          if (!e) out.push(undefined);
          else if (e.type === "SpreadElement") out.push(...this.iterate(this.ev(e.argument, scope), e));
          else out.push(this.ev(e, scope));
        }
        return out;
      }
      case "ObjectExpression": {
        const o = newObject();
        for (const p of n.properties) {
          if (p.type !== "Property" || p.kind !== "init" || p.method) throw new UnsupportedError("this kind of object property (methods, getters, spread)", p.loc.start.line, p.loc.start.column);
          const key = p.computed ? String(this.ev(p.key, scope)) : p.key.type === "Identifier" ? p.key.name : String(p.key.value);
          if (key === "__proto__") throw new UnsupportedError("__proto__", p.loc.start.line);
          o[key] = this.ev(p.value, scope);
        }
        return o;
      }
      case "FunctionExpression":
      case "ArrowFunctionExpression": {
        if (n.async || n.generator) throw new UnsupportedError("async functions and generators", n.loc.start.line, n.loc.start.column);
        return new FuncVal(n.id?.name ?? "", n.params, n.body, n.type === "ArrowFunctionExpression" && n.expression, scope, n.loc.start.line);
      }
      case "UnaryExpression":
        return this.unary(n, scope);
      case "UpdateExpression": {
        const before = this.ev(n.argument, scope) as number;
        const after = n.operator === "++" ? Number(before) + 1 : Number(before) - 1;
        this.assignTarget(n.argument, after, scope, n.operator, before);
        return n.prefix ? after : before;
      }
      case "BinaryExpression": {
        const a = this.ev(n.left, scope);
        const b = this.ev(n.right, scope);
        return this.binary(n.operator, a, b, n.loc.start.line);
      }
      case "LogicalExpression": {
        const a = this.ev(n.left, scope);
        if (n.operator === "&&") return a ? this.ev(n.right, scope) : a;
        if (n.operator === "||") return a ? a : this.ev(n.right, scope);
        return a === null || a === undefined ? this.ev(n.right, scope) : a;
      }
      case "ConditionalExpression":
        return this.ev(n.test, scope) ? this.ev(n.consequent, scope) : this.ev(n.alternate, scope);
      case "SequenceExpression": {
        let v: unknown;
        for (const e of n.expressions) v = this.ev(e, scope);
        return v;
      }
      case "ChainExpression":
        try {
          return this.ev(n.expression, scope);
        } catch (e) {
          if (e instanceof StudentError && /Cannot read properties of (undefined|null)/.test(e.message) && n.expression.optionalChain) return undefined;
          throw e;
        }
      case "AssignmentExpression": {
        const op = n.operator as string;
        let value: unknown;
        if (op === "=") value = this.ev(n.right, scope);
        else {
          const cur = this.ev(n.left, scope);
          const rhs = this.ev(n.right, scope);
          const bop = op.slice(0, -1);
          if (bop === "&&") value = cur ? rhs : cur;
          else if (bop === "||") value = cur ? cur : rhs;
          else if (bop === "??") value = cur ?? rhs;
          else value = this.binary(bop, cur, rhs, n.loc.start.line);
          this.assignTarget(n.left, value, scope, op, cur, rhs);
          return value;
        }
        if (value instanceof FuncVal && !value.name && n.left.type === "Identifier") value.name = n.left.name;
        this.assignTarget(n.left, value, scope, "=");
        return value;
      }
      case "MemberExpression":
        return this.member(n, scope);
      case "CallExpression":
        return this.callExpr(n, scope);
      case "NewExpression":
        if (n.callee.type === "Identifier" && n.callee.name === "Array") return this.callExpr({ ...n, type: "CallExpression" }, scope);
        throw new UnsupportedError(FRIENDLY.NewExpression + " (only new Array(n) works)", n.loc.start.line, n.loc.start.column + 1);
      case "SpreadElement":
        throw new UnsupportedError("spread here", n.loc.start.line, n.loc.start.column);
      default:
        throw new UnsupportedError(FRIENDLY[n.type] ?? n.type, n.loc.start.line, n.loc.start.column);
    }
  }

  iterate(v: unknown, at: N): unknown[] {
    if (Array.isArray(v)) return v;
    if (typeof v === "string") return [...v];
    throw new StudentError("TypeError", `${show(v)} is not iterable`, at.loc.start.line);
  }

  unary(n: N, scope: Scope): unknown {
    if (n.operator === "typeof" && n.argument.type === "Identifier" && !scope.lookup(n.argument.name)) return "undefined";
    if (n.operator === "delete") {
      const t = n.argument;
      if (t.type === "MemberExpression") {
        const o = this.ev(t.object, scope);
        const k = t.computed ? String(this.ev(t.property, scope)) : t.property.name;
        if (isPlainObj(o)) return delete o[k];
      }
      throw new UnsupportedError("delete on this value", n.loc.start.line, n.loc.start.column);
    }
    const v = this.ev(n.argument, scope);
    switch (n.operator) {
      case "!": return !v;
      case "-": return -(v as number);
      case "+": return +(v as number);
      case "~": return ~(v as number);
      case "typeof": return isCallable(v) ? "function" : typeof v;
      case "void": return undefined;
      default: throw new UnsupportedError(`the ${n.operator} operator`, n.loc.start.line, n.loc.start.column);
    }
  }

  binary(op: string, a: any, b: any, line: number): unknown {
    if ((typeof a === "object" && a !== null) || (typeof b === "object" && b !== null) || isCallable(a) || isCallable(b)) {
      if (op === "===" ) return a === b;
      if (op === "!==") return a !== b;
      if (op === "==") return a == b;
      if (op === "!=") return a != b;
      if (op === "in") {
        if (isPlainObj(b)) return hasOwn(b, String(a));
        if (Array.isArray(b)) return Number.isInteger(Number(a)) && Number(a) >= 0 && Number(a) < b.length;
        throw new StudentError("TypeError", "Cannot use 'in' operator on this value", line);
      }
      if (op === "+" && (typeof a === "string" || typeof b === "string")) return show(a) + show(b);
      if (op === "+" && Array.isArray(a) && Array.isArray(b)) return String(a.map((x) => show(x))) + String(b.map((x) => show(x)));
      if (["+", "-", "*", "/", "%", "**", "<", ">", "<=", ">="].includes(op)) {
        // objects turn into text or NaN in JavaScript; keep it simple and safe
        const f = (x: unknown) => (typeof x === "object" && x !== null ? (Array.isArray(x) ? String(x.map((y) => show(y))) : "[object Object]") : isCallable(x) ? "function" : x);
        return this.binary(op, f(a), f(b), line);
      }
      throw new UnsupportedError(`the ${op} operator on objects`, line);
    }
    switch (op) {
      case "+": return a + b;
      case "-": return a - b;
      case "*": return a * b;
      case "/": return a / b;
      case "%": return a % b;
      case "**": return a ** b;
      case "==": return a == b; // eslint-disable-line eqeqeq
      case "!=": return a != b; // eslint-disable-line eqeqeq
      case "===": return a === b;
      case "!==": return a !== b;
      case "<": return a < b;
      case ">": return a > b;
      case "<=": return a <= b;
      case ">=": return a >= b;
      case "&": return a & b;
      case "|": return a | b;
      case "^": return a ^ b;
      case "<<": return a << b;
      case ">>": return a >> b;
      case ">>>": return a >>> b;
      case "in": throw new StudentError("TypeError", "Cannot use 'in' operator to search in a non-object", line);
      default: throw new UnsupportedError(`the ${op} operator`, line);
    }
  }

  // ----------------------------------------------------------- assignment
  assignTarget(t: N, value: unknown, scope: Scope, op: string, before?: unknown, rhs?: unknown) {
    if (t.type === "Identifier") {
      const b = scope.lookup(t.name);
      if (!b) throw new StudentError("ReferenceError", `${t.name} is not defined`, t.loc.start.line);
      if (!b.init) throw new StudentError("ReferenceError", `Cannot access '${t.name}' before initialization`, t.loc.start.line);
      if (b.kind === "const") throw new StudentError("TypeError", "Assignment to constant variable.", t.loc.start.line);
      const old = b.value;
      b.value = value;
      this.changes.push({ text: this.describeAssign(t.name, op, old, value, rhs), name: t.name });
    } else if (t.type === "MemberExpression") {
      const obj = this.ev(t.object, scope);
      const key = t.computed ? this.ev(t.property, scope) : t.property.name;
      const objText = this.text(t.object);
      const name = t.object.type === "Identifier" ? t.object.name : objText;
      if (Array.isArray(obj)) {
        const i = Number(key);
        if (key === "length") {
          obj.length = Math.max(0, Math.min(Number(value), LIMITS.maxArrayLength));
          this.changes.push({ text: `Set the length of ${objText} to ${show(value)}.`, name });
        } else if (Number.isInteger(i) && i >= 0) {
          if (i >= LIMITS.maxArrayLength) throw new StudentError("RangeError", "Array index is too large for the visualizer", t.loc.start.line);
          const old = obj[i];
          while (obj.length < i) obj.push(undefined);
          obj[i] = value;
          this.changes.push({ text: this.describeIndex(objText, i, old, value, op, rhs, i >= (obj.length - 1) && old === undefined), name, index: { name, i } });
        } else throw new UnsupportedError("setting non-numeric properties on arrays", t.loc.start.line, t.loc.start.column);
      } else if (isPlainObj(obj)) {
        const k = String(key);
        if (k === "__proto__") throw new UnsupportedError("__proto__", t.loc.start.line);
        const had = hasOwn(obj, k);
        const old = obj[k];
        obj[k] = value;
        this.changes.push({ text: had ? `Changed ${objText}${t.computed ? `[${show(key, true)}]` : "." + k} from ${show(old, true)} to ${show(value, true)}.` : `Added the key ${show(k, true)} to ${objText} with the value ${show(value, true)}.`, name });
      } else if (obj === undefined || obj === null) {
        throw new StudentError("TypeError", `Cannot set properties of ${obj} (setting '${String(key)}')`, t.loc.start.line);
      } else {
        // strings / numbers: silently ignored in JavaScript
        this.changes.push({ text: `${objText} cannot be changed this way (strings and numbers are fixed once created).`, name });
      }
    } else if (t.type === "ArrayPattern") {
      const arr = Array.isArray(value) ? value : null;
      if (!arr) throw new StudentError("TypeError", `${show(value)} is not iterable`, t.loc.start.line);
      const before: string[] = [];
      t.elements.forEach((e: N | null, i: number) => {
        if (!e) return;
        before.push(this.text(e));
        this.assignTarget(e, arr[i], scope, "=");
      });
      if (before.length === 2) this.changes.push({ text: `This swapped or re-assigned ${before[0]} and ${before[1]} at the same time.` });
    } else {
      throw new UnsupportedError(FRIENDLY[t.type] ?? t.type, t.loc.start.line, t.loc.start.column);
    }
  }

  describeAssign(name: string, op: string, old: unknown, value: unknown, rhs?: unknown): string {
    if (op === "++" || op === "--") return `${name}${op} ${op === "++" ? "adds 1 to" : "subtracts 1 from"} ${name}: it changed from ${show(old, true)} to ${show(value, true)}.`;
    if (op !== "=" && rhs !== undefined) return `${name} ${op} ${show(rhs, true)} means ${name} = ${name} ${op.slice(0, -1)} ${show(rhs, true)}. So ${show(old, true)} ${op.slice(0, -1)} ${show(rhs, true)} = ${show(value, true)}, and ${name} is now ${show(value, true)}.`;
    return old === undefined ? `${name} now holds ${show(value, true)}.` : `${name} changed from ${show(old, true)} to ${show(value, true)}. The old value is gone.`;
  }
  describeIndex(arr: string, i: number, old: unknown, value: unknown, op: string, rhs: unknown, fresh: boolean): string {
    if (op !== "=" && rhs !== undefined) return `${arr}[${i}] ${op} ${show(rhs, true)}: ${show(old, true)} ${op.slice(0, -1)} ${show(rhs, true)} = ${show(value, true)}, so item ${i} of ${arr} is now ${show(value, true)}.`;
    return fresh && old === undefined ? `Stored ${show(value, true)} at position ${i} of ${arr}.` : `Changed position ${i} of ${arr} from ${show(old, true)} to ${show(value, true)}.`;
  }

  // ----------------------------------------------------------- member access
  member(n: N, scope: Scope): unknown {
    const obj = this.ev(n.object, scope);
    if (n.optional && (obj === undefined || obj === null)) return undefined;
    const key = n.computed ? this.ev(n.property, scope) : n.property.name;
    const v = this.getProp(obj, key, n.loc.start.line);
    if (Array.isArray(obj) && typeof key === "number" && n.object.type === "Identifier") this.reads.push({ name: n.object.name, index: key });
    if (this.watch && n.computed && !isCallable(v)) this.watch.set(this.text(n), show(v, true));
    return v;
  }

  getProp(obj: unknown, key: unknown, line: number): unknown {
    if (obj === undefined || obj === null) throw new StudentError("TypeError", `Cannot read properties of ${obj} (reading '${String(key)}')`, line);
    if (Array.isArray(obj)) {
      if (key === "length") return obj.length;
      if (typeof key === "number" || (typeof key === "string" && /^\d+$/.test(key))) return obj[Number(key)];
      if (typeof key === "string" && ARRAY_METHODS.has(key)) return this.arrayMethod(key, obj);
      if (typeof key === "string" && key in Array.prototype) throw new UnsupportedError(`the array method ${key}()`, line);
      return undefined;
    }
    if (typeof obj === "string") {
      if (key === "length") return obj.length;
      if (typeof key === "number" || (typeof key === "string" && /^\d+$/.test(key))) return obj[Number(key)];
      if (typeof key === "string" && STRING_METHODS.has(key)) return new Builtin(key, (a) => (obj as any)[key](...a));
      if (typeof key === "string" && key in String.prototype) throw new UnsupportedError(`the string method ${key}()`, line);
      return undefined;
    }
    if (typeof obj === "number") {
      if (key === "toFixed" || key === "toString") return new Builtin(key, (a) => (obj as any)[key](...a));
      if (typeof key === "string" && key in Number.prototype) throw new UnsupportedError(`the number method ${key}()`, line);
      return undefined;
    }
    if (obj instanceof Namespace) return hasOwn(obj.members, String(key)) ? obj.members[String(key)] : undefined;
    if (isPlainObj(obj)) {
      const k = String(key);
      if (hasOwn(obj, k)) return obj[k];
      if (k === "hasOwnProperty") return new Builtin(k, (a) => hasOwn(obj, String(a[0])));
      if (k in Object.prototype) throw new UnsupportedError(`the property ${k}`, line);
      return undefined;
    }
    return undefined;
  }

  arrayMethod(name: string, arr: unknown[]): Builtin {
    const cb = (f: unknown, what: string) => {
      if (!isCallable(f)) throw new StudentError("TypeError", `${show(f)} is not a function (${what} needs a function)`, this.curLine);
      return f;
    };
    const call = (f: FuncVal | Builtin, args: unknown[]) => this.call(f, args, this.curLine, true);
    const impl: Record<string, (a: unknown[]) => unknown> = {
      push: (a) => {
        if (arr.length + a.length > LIMITS.maxArrayLength) throw new StudentError("RangeError", "The array is too big for the visualizer", this.curLine);
        arr.push(...a);
        this.noteIndex(arr.length - 1);
        this.note = `Added ${a.map((x) => show(x, true)).join(", ")} to the end of the array. It now has ${arr.length} item${arr.length === 1 ? "" : "s"}: ${show(arr, true)}.`;
        return arr.length;
      },
      pop: () => {
        const v = arr.pop();
        this.note = arr.length || v !== undefined ? `Removed the last item (${show(v, true)}) from the array. The array is now ${show(arr, true)}.` : "pop() on an empty array does nothing and gives undefined.";
        return v;
      },
      shift: () => {
        const v = arr.shift();
        this.note = `Removed the first item (${show(v, true)}) and moved everything else one place to the left. The array is now ${show(arr, true)}.`;
        return v;
      },
      unshift: (a) => {
        arr.unshift(...a);
        this.noteIndex(0);
        this.note = `Added ${a.map((x) => show(x, true)).join(", ")} to the front of the array. It is now ${show(arr, true)}.`;
        return arr.length;
      },
      reverse: () => {
        arr.reverse();
        this.note = `Reversed the array in place. It is now ${show(arr, true)}.`;
        return arr;
      },
      sort: (a) => {
        if (a[0] === undefined) arr.sort((x, y) => (show(x) < show(y) ? -1 : show(x) > show(y) ? 1 : 0));
        else {
          const f = cb(a[0], "sort");
          arr.sort((x, y) => Number(call(f, [x, y])));
        }
        this.note = `Sorted the array in place. It is now ${show(arr, true)}.`;
        return arr;
      },
      splice: (a) => {
        const removed = (arr.splice as any)(...a);
        this.note = `splice changed the array. Removed ${show(removed, true)}. The array is now ${show(arr, true)}.`;
        return removed;
      },
      fill: (a) => {
        arr.fill(a[0], a[1] as number | undefined, a[2] as number | undefined);
        this.note = `Filled the array with ${show(a[0], true)}. It is now ${show(arr, true)}.`;
        return arr;
      },
      slice: (a) => arr.slice(a[0] as number, a[1] as number),
      concat: (a) => arr.concat(...a.map((x) => (Array.isArray(x) ? x : [x]))),
      indexOf: (a) => arr.indexOf(a[0], a[1] as number),
      lastIndexOf: (a) => arr.lastIndexOf(a[0]),
      includes: (a) => arr.includes(a[0]),
      join: (a) => arr.map((x) => (x === null || x === undefined ? "" : show(x))).join(a[0] === undefined ? "," : String(a[0])),
      forEach: (a) => {
        const f = cb(a[0], "forEach");
        arr.slice().forEach((x, i) => call(f, [x, i, arr]));
        return undefined;
      },
      map: (a) => arr.slice().map((x, i) => call(cb(a[0], "map"), [x, i, arr])),
      filter: (a) => arr.slice().filter((x, i) => !!call(cb(a[0], "filter"), [x, i, arr])),
      find: (a) => arr.slice().find((x, i) => !!call(cb(a[0], "find"), [x, i, arr])),
      findIndex: (a) => arr.slice().findIndex((x, i) => !!call(cb(a[0], "findIndex"), [x, i, arr])),
      some: (a) => arr.slice().some((x, i) => !!call(cb(a[0], "some"), [x, i, arr])),
      every: (a) => arr.slice().every((x, i) => !!call(cb(a[0], "every"), [x, i, arr])),
      reduce: (a) => {
        const f = cb(a[0], "reduce");
        const list = arr.slice();
        if (a.length < 2 && list.length === 0) throw new StudentError("TypeError", "Reduce of empty array with no initial value", this.curLine);
        let acc = a.length >= 2 ? a[1] : list.shift();
        list.forEach((x, i) => (acc = call(f, [acc, x, i, arr])));
        return acc;
      },
    };
    return new Builtin(name, (a) => impl[name](a));
  }
  noteIndex(i: number) {
    this.changes.push({ text: "", index: undefined });
    this.changes.pop();
    this.pendingIndex = i;
  }
  pendingIndex: number | null = null;

  // ----------------------------------------------------------------- calls
  callExpr(n: N, scope: Scope): unknown {
    const line = n.loc.start.line;
    let fn: unknown;
    const args: unknown[] = [];
    let objName: string | null = null;
    let method: string | null = null;
    let target: unknown;
    if (n.callee.type === "MemberExpression") {
      target = this.ev(n.callee.object, scope);
      if (n.callee.optional && (target === undefined || target === null)) return undefined;
      const key = n.callee.computed ? this.ev(n.callee.property, scope) : n.callee.property.name;
      fn = this.getProp(target, key, line);
      if (Array.isArray(target) && n.callee.object.type === "Identifier") objName = n.callee.object.name;
      method = typeof key === "string" ? key : null;
    } else fn = this.ev(n.callee, scope);
    for (const a of n.arguments) {
      if (a.type === "SpreadElement") args.push(...this.iterate(this.ev(a.argument, scope), a));
      else args.push(this.ev(a, scope));
    }
    if (n.optional && (fn === undefined || fn === null)) return undefined;
    if (fn instanceof Namespace && fn.name === "Array") {
      // Array(n) / new Array(n) / Array(1, 2, 3)
      if (args.length === 1 && typeof args[0] === "number") {
        if (!(args[0] >= 0 && Number.isInteger(args[0]) && args[0] <= LIMITS.maxArrayLength)) throw new StudentError("RangeError", "Invalid array length", line);
        return Array.from({ length: args[0] }, () => undefined);
      }
      return [...args];
    }
    if (!isCallable(fn)) throw new StudentError("TypeError", `${this.text(n.callee)} is not a function`, line);
    this.pendingIndex = null;
    const before = Array.isArray(target) ? target.length : 0;
    const result = this.call(fn, args, line, false);
    if (objName && Array.isArray(target) && method) {
      if (this.pendingIndex !== null) this.changes.push({ text: "", name: objName, index: { name: objName, i: this.pendingIndex } });
      else if (["pop", "shift", "reverse", "sort", "splice", "fill"].includes(method)) this.changes.push({ text: "", name: objName });
      if (this.note) this.note = this.note.replace("the array", `the array ${objName}`).replace("The array is", `${objName} is`).replace("It now has", `${objName} now has`).replace("It is now", `${objName} is now`);
      void before;
    }
    return result;
  }

  call(fn: FuncVal | Builtin, args: unknown[], line: number, quiet: boolean): unknown {
    this.rec.tick();
    if (fn instanceof Builtin) return fn.fn(args);
    if (this.frames.length >= 400) throw new LimitError("depth");
    const fnScope = new Scope(fn.scope);
    const argText: string[] = [];
    fn.params.forEach((p, i) => {
      if (p.type === "Identifier") {
        fnScope.vars.set(p.name, new Binding(args[i], "param"));
        argText.push(`${p.name} = ${show(args[i], true)}`);
      } else if (p.type === "AssignmentPattern" && p.left.type === "Identifier") {
        const v = args[i] === undefined ? this.ev(p.right, fnScope) : args[i];
        fnScope.vars.set(p.left.name, new Binding(v, "param"));
        argText.push(`${p.left.name} = ${show(v, true)}`);
      } else if (p.type === "RestElement" && p.argument.type === "Identifier") {
        fnScope.vars.set(p.argument.name, new Binding(args.slice(i), "param"));
        argText.push(`${p.argument.name} = ${show(args.slice(i), true)}`);
      } else throw new UnsupportedError("this kind of parameter (destructuring)", fn.line);
    });
    const name = fn.name || "anonymous function";
    const recursive = this.frames.some((f) => f.name === name);
    if (recursive) this.frame.selfCalls++;
    const frame = new Frame(name, argText.join(", "), line, fnScope, fnScope);
    this.frames.push(frame);
    const depth = this.frames.length - 1;
    try {
      this.emit(fn.line, "call", `Call ${name}(${args.map((a) => show(a, true)).join(", ")})`,
        `${quiet ? "A built-in method calls" : `Line ${line} calls`} the function ${name}. A new frame is added to the call stack, and its parameters get the values: ${argText.join(", ") || "(none)"}.${recursive ? ` This function is calling itself (recursion). The stack is now ${depth} call${depth === 1 ? "" : "s"} deep.` : ""}`);
      let result: unknown = undefined;
      try {
        if (fn.exprBody) {
          result = this.ev(fn.body, fnScope);
          this.finishReturn(fn.body.loc.start.line, result);
        } else {
          this.hoist(fn.body.body, fnScope, fnScope);
          let returned = false;
          try {
            for (const st of fn.body.body) this.exec(st, fnScope);
          } catch (e) {
            if (!(e instanceof ReturnSig)) throw e;
            result = e.value;
            returned = true;
          }
          if (!returned) result = this.finishReturn(fn.body.loc.end.line, undefined, true);
        }
      } finally {
        /* frame is popped below */
      }
      return result;
    } finally {
      this.frames.pop();
    }
  }

  finishReturn(line: number, value: unknown, implicit = false): unknown {
    const f = this.frame;
    const rec = this.frames.slice(0, -1).some((x) => x.name === f.name);
    let explain: string;
    if (implicit) explain = `The function ${f.name} reaches its end without a return statement, so it gives back undefined. Its frame is removed from the call stack.`;
    else if (rec && f.selfCalls === 0) explain = `This is the base case: the function stops calling itself and returns ${show(value, true)}. Now the calls above it can finish one by one (the stack unwinds).`;
    else if (rec) explain = `${f.name} received the answers from the calls it made and returns ${show(value, true)}. Its frame is removed from the call stack, and the caller continues.`;
    else explain = `${f.name} returns ${show(value, true)} to the code that called it. Its frame is removed from the call stack.`;
    this.emit(line, "return", `${f.name} returns ${show(value, true)}`, explain, { returning: show(value, true) });
    return value;
  }
}

const ARRAY_METHODS = new Set(["push", "pop", "shift", "unshift", "reverse", "sort", "splice", "fill", "slice", "concat", "indexOf", "lastIndexOf", "includes", "join", "forEach", "map", "filter", "find", "findIndex", "some", "every", "reduce"]);
const STRING_METHODS = new Set(["charAt", "charCodeAt", "indexOf", "lastIndexOf", "slice", "substring", "toUpperCase", "toLowerCase", "split", "includes", "trim", "repeat", "startsWith", "endsWith", "padStart", "padEnd", "concat", "replace", "replaceAll"]);

function typeName(v: unknown): string {
  if (typeof v === "number") return Number.isInteger(v) ? "a number" : "a decimal number";
  if (typeof v === "string") return "text";
  if (typeof v === "boolean") return "true/false";
  if (v === null) return "null, which means empty on purpose";
  if (v === undefined) return "undefined, which means no value yet";
  return "a value";
}

export function traceJavaScript(code: string): TraceResult {
  const base = { language: "javascript" as const, events: [], truncated: false };
  if (code.length > LIMITS.maxSourceChars) {
    return { ...base, problem: tooLong() };
  }
  let ast: N;
  try {
    ast = parse(code, { ecmaVersion: 2022, locations: true, sourceType: "script" }) as unknown as N;
  } catch (err) {
    const e = err as { message: string; loc?: { line: number; column: number } };
    const x = explainError("javascript", `SyntaxError: ${e.message}`, code, { line: e.loc?.line ?? null, column: e.loc ? e.loc.column + 1 : null });
    return { ...base, problem: { kind: "syntax", line: x.line, column: x.column, technical: x.technical, what: `${x.what} ${x.why}`.trim(), fix: x.fix + (x.example ? `\n${x.example}` : "") } };
  }
  let unsupported: UnsupportedError | null = null;
  walk(ast, (n) => {
    if (unsupported) return;
    if (!SUPPORTED.has(n.type)) unsupported = new UnsupportedError(FRIENDLY[n.type] ?? n.type, n.loc.start.line, n.loc.start.column + 1);
  });
  if (unsupported) return { ...base, problem: unsupportedProblem(unsupported) };

  const it = new Interp(code);
  let problem: TraceProblem | null = null;
  try {
    it.run(ast);
  } catch (e) {
    if (e instanceof StopTrace) {
      /* event limit reached: keep what we have */
    } else if (e instanceof LimitError) {
      problem = limitProblem(e, it.curLine);
    } else if (e instanceof UnsupportedError) {
      return { ...base, problem: unsupportedProblem(e) };
    } else if (e instanceof StudentError) {
      const technical = `${e.errorType}: ${e.message}`;
      const x = explainError("javascript", technical, code, { line: e.line, column: null });
      problem = { kind: "runtime", line: e.line, column: null, technical, what: `${x.what} ${x.why}`.trim(), fix: x.fix + (x.example ? `\n${x.example}` : "") };
      try {
        it.emit(e.line, "error", e.errorType, `${x.what} ${x.why}`.trim());
      } catch {
        /* event limit */
      }
    } else if (e instanceof BreakSig || e instanceof ContinueSig || e instanceof ReturnSig) {
      problem = null;
    } else {
      problem = { kind: "runtime", line: it.curLine, column: null, technical: String((e as Error)?.message ?? e), what: "The visualizer hit an unexpected problem while running this code.", fix: "Try simplifying the code, or run it in Code Corner to see the real result." };
    }
  }
  return { language: "javascript", events: it.rec.events, problem, truncated: it.rec.truncated };
}

export const tooLong = (): TraceProblem => ({
  kind: "limit", line: null, column: null, technical: `Code is longer than ${LIMITS.maxSourceChars} characters`,
  what: "This code is too long for the visualizer.", fix: "Visualize a smaller piece of your program (one function or one loop at a time).",
});
export const unsupportedProblem = (e: UnsupportedError): TraceProblem => ({
  kind: "unsupported", line: e.line, column: e.column, technical: `Unsupported: ${e.construct}`,
  what: `The visualizer can't show ${e.construct} yet, so it did not start. (Your code is not necessarily wrong.)`,
  fix: "Rewrite that part with simpler tools (variables, if, loops, functions, arrays), or run the code in Code Corner to see its output.",
});
export const limitProblem = (e: LimitError, line: number): TraceProblem =>
  e.message === "depth"
    ? { kind: "limit", line, column: null, technical: "Call stack depth limit", what: "The function kept calling itself more than 400 times without stopping.", fix: "Check the base case: every recursive function needs a condition that stops the recursion." }
    : { kind: "limit", line, column: null, technical: `Stopped after ${LIMITS.maxOperations} operations`, what: "The program ran for too many steps, so it was stopped. It may contain an infinite loop (a loop that never ends).", fix: "Check each loop's condition and make sure something inside the loop changes so the condition eventually becomes false." };

export { viewText };
