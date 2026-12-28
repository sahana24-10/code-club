import { LimitError, StopTrace, StudentError, UnsupportedError } from "./core";
import { LIMITS, type TraceProblem, type TraceResult } from "./types";
import { explainError } from "../errors/explain";
import { limitProblem, tooLong, unsupportedProblem } from "./jsTracer";
import {
  BreakSig, ContinueSig, Frame, Interp, Parser, PyBuiltin, PyDict, PyExc, PyFloat, PyFunc, PyRange, PySyntax, PyTuple, ReturnSig, Scope,
  asBig, assignedNames, friendlyType, isNum, keyOf, numVal, repr, str, tokenize, truthy, typeOf, type Node,
} from "./pyRuntime";

// Executes the Python syntax tree one statement at a time and records events.

const joinNames = (xs: string[]) => xs.join(", ");

class Runner extends Interp {
  run(body: Node[]) {
    const top = new Scope(null);
    this.frames.push(new Frame("main program", "", null, top));
    this.emit(0, "start", "Start", "The program is about to start. Press Next Step to run it one line at a time.");
    for (const st of body) this.exec(st, top);
    this.emit(0, "end", "Finished", "The program has finished. The final values are shown.");
  }

  // ------------------------------------------------------------ statements
  exec(n: Node, scope: Scope): void {
    this.rec.tick();
    this.curLine = n.line;
    this.changes = [];
    this.note = null;
    switch (n.t) {
      case "Pass": return;
      case "Expr": return this.execExpr(n, scope);
      case "Assign": {
        const value = this.ev(n.value, scope);
        for (const t of n.targets) this.assignTarget(t, value, scope, "=");
        this.emitAssign(n, value);
        return;
      }
      case "AugAssign": {
        const cur = this.ev(n.target, scope);
        const rhs = this.ev(n.value, scope);
        let res: unknown;
        if (n.op === "+" && Array.isArray(cur) && Array.isArray(rhs)) { cur.push(...rhs); res = cur; }
        else res = this.binop(n.op, cur, rhs);
        this.assignTarget(n.target, res, scope, n.op + "=", cur, rhs);
        this.emitAssign(n, res);
        return;
      }
      case "If": {
        const ok = this.condition(n.test, scope, "if", n.orelse.length > 0);
        for (const st of ok ? n.body : n.orelse) this.exec(st, scope);
        return;
      }
      case "While": {
        try {
          while (this.condition(n.test, scope, "while")) {
            this.rec.tick();
            try { for (const st of n.body) this.exec(st, scope); } catch (e) { if (!(e instanceof ContinueSig)) throw e; }
          }
        } catch (e) { if (!(e instanceof BreakSig)) throw e; }
        return;
      }
      case "For": return this.execFor(n, scope);
      case "Def": {
        const params = n.params.map((p: { name: string; def?: Node }) => ({ name: p.name, def: p.def }));
        const locals = assignedNames(n.body);
        params.forEach((p: { name: string }) => locals.add(p.name));
        const f = new PyFunc(n.name, params, n.body, false, scope, n.line, locals);
        (f as any).endLine = n.endLine;
        scope.vars.set(n.name, f);
        this.emit(n.line, "declare", `Define ${n.name}`, `Defined the function ${n.name}(${params.map((p: { name: string }) => p.name).join(", ")}). Defining a function does not run it. Its code only runs when the function is called.`);
        return;
      }
      case "Return": {
        if (this.frames.length === 1) this.err("SyntaxError", "'return' outside function");
        const value = n.value ? this.ev(n.value, scope) : null;
        throw new ReturnSig(this.finishReturn(n.line, value));
      }
      case "Break":
        this.emit(n.line, "loop", "break", "The break statement stops the loop immediately and jumps to the code after it.");
        throw new BreakSig();
      case "Continue":
        this.emit(n.line, "loop", "continue", "The continue statement skips the rest of this round and goes straight to the next one.");
        throw new ContinueSig();
      case "Import": {
        scope.vars.set(n.module, this.modules.get(n.module));
        this.emit(n.line, "expr", `import ${n.module}`, `Imported the ${n.module} module, so its tools (like ${n.module}.sqrt) can now be used.`);
        return;
      }
      case "Assert": {
        const ok = truthy(this.ev(n.test, scope));
        if (!ok) this.err("AssertionError", n.msg ? str(this.ev(n.msg, scope)) : "");
        this.emit(n.line, "condition", "assert", "The assert condition is True, so the program continues.");
        return;
      }
      case "Raise": {
        const e = n.exc ? this.ev(n.exc, scope) : null;
        if (e instanceof PyExc) this.err(e.type, e.msg);
        return this.err("TypeError", "exceptions must derive from BaseException");
      }
      default:
        throw new UnsupportedError(n.t, n.line, n.col);
    }
  }

  execExpr(n: Node, scope: Scope) {
    const e = n.e;
    const framesBefore = this.frames.length;
    const printed = this.rec.printCount;
    const value = this.ev(e, scope);
    if (this.frames.length !== framesBefore) return;
    if (this.rec.printCount > printed) {
      this.emit(n.line, "print", "Print", `The program printed: ${this.rec.lastPrint || "(an empty line)"}. It appears in the output box.`);
    } else if (this.note) {
      this.emit(n.line, "array", "Change a collection", this.note, { changed: this.changes.map((c) => c.name).filter(Boolean) as string[] });
    } else if (!(e.t === "Call" && e.fn.t === "Name" && this.lookupQuiet(e.fn.id, scope) instanceof PyFunc)) {
      this.emit(n.line, "expr", "Run", `Ran ${n.src}${value === null ? "" : `, which gave ${repr(value)}`}.`);
    }
  }
  lookupQuiet(name: string, scope: Scope): unknown {
    for (let s: Scope | null = scope; s; s = s.parent) if (s.vars.has(name)) return s.vars.get(name);
    return undefined;
  }

  emitAssign(n: Node, _value: unknown) {
    if (!this.changes.length) return;
    const hasIndex = this.changes.some((c) => c.index);
    const allNew = this.changes.every((c) => c.isNew);
    const names = this.changes.filter((c) => c.name).map((c) => c.name as string);
    let explain = this.changes.map((c) => c.text).join(" ");
    const tupleTarget = n.t === "Assign" && n.targets.length === 1 && n.targets[0].t === "Tuple" && n.targets[0].items.length === 2;
    if (tupleTarget && n.value.t === "Tuple") explain += " Python works out the whole right-hand side first and only then stores the values, so this can swap two values without a temporary variable.";
    this.emit(n.line, hasIndex ? "array" : allNew ? "declare" : "assign", hasIndex ? "Change an item" : allNew ? (names.length === 1 ? `Create ${names[0]}` : "Create variables") : names.length === 1 ? `Update ${names[0]}` : "Update variables", explain, { changed: names });
  }

  assignTarget(t: Node, value: unknown, scope: Scope, op: string, before?: unknown, rhs?: unknown) {
    if (t.t === "Name") {
      const isNew = !scope.vars.has(t.id);
      const old = scope.vars.get(t.id);
      scope.vars.set(t.id, value);
      let text: string;
      if (isNew) {
        text = Array.isArray(value) ? `Created the list ${t.id} with ${value.length} item${value.length === 1 ? "" : "s"}: ${repr(value)}. The first item has index 0.`
          : value instanceof PyDict ? `Created the dictionary ${t.id}: ${repr(value)}. A dictionary stores values under keys.`
          : value instanceof PyFunc ? `Created ${t.id} and stored a function in it.`
          : `Created the variable ${t.id} and stored ${repr(value)} in it. That is ${friendlyType(value)}.`;
        if (op !== "=") text = `${t.id} ${op} ${repr(rhs)}: ${repr(before)} ${op.slice(0, -1)} ${repr(rhs)} = ${repr(value)}.`;
      } else if (op !== "=" && rhs !== undefined) {
        text = Array.isArray(value) && value === before ? `${t.id} ${op} ${repr(rhs)} added the items of ${repr(rhs)} to the end of the list ${t.id}. It is now ${repr(value)}.` : `${t.id} ${op} ${repr(rhs)} means ${t.id} = ${t.id} ${op.slice(0, -1)} ${repr(rhs)}. So ${repr(before)} ${op.slice(0, -1)} ${repr(rhs)} = ${repr(value)}, and ${t.id} is now ${repr(value)}.`;
      } else text = `${t.id} changed from ${repr(old)} to ${repr(value)}. The old value is gone.`;
      this.changes.push({ text, name: t.id, isNew });
      return;
    }
    if (t.t === "Sub") {
      const obj = this.ev(t.obj, scope);
      const name = t.obj.t === "Name" ? (t.obj.id as string) : t.obj.src ?? "the collection";
      if (t.index.t === "Slice") throw new UnsupportedError("assigning to a slice", t.line, t.col);
      const key = this.ev(t.index, scope);
      if (Array.isArray(obj)) {
        if (!(typeof key === "bigint" || typeof key === "boolean")) this.err("TypeError", `list indices must be integers or slices, not ${typeOf(key)}`);
        let i = Number(asBig(key as bigint | boolean));
        if (i < 0) i += obj.length;
        if (i < 0 || i >= obj.length) this.err("IndexError", "list assignment index out of range");
        const old = obj[i];
        obj[i] = value;
        const text = op !== "=" && rhs !== undefined ? `${name}[${repr(key)}] ${op} ${repr(rhs)}: ${repr(before)} ${op.slice(0, -1)} ${repr(rhs)} = ${repr(value)}, so item ${i} of ${name} is now ${repr(value)}.` : `Changed position ${i} of ${name} from ${repr(old)} to ${repr(value)}.`;
        this.changes.push({ text, name, index: { name, i } });
      } else if (obj instanceof PyDict) {
        const k = keyOf(key);
        const had = obj.map.get(k);
        obj.map.set(k, [key, value]);
        const text = had ? `Changed the value stored under the key ${repr(key)} in ${name} from ${repr(had[1])} to ${repr(value)}.` : `Added a new key ${repr(key)} to ${name} with the value ${repr(value)}.`;
        this.changes.push({ text, name });
      } else this.err("TypeError", `'${typeOf(obj)}' object does not support item assignment`);
      return;
    }
    if (t.t === "Tuple" || t.t === "List") {
      const vals = [...this.iter(value)];
      if (vals.length < t.items.length) this.err("ValueError", `not enough values to unpack (expected ${t.items.length}, got ${vals.length})`);
      if (vals.length > t.items.length) this.err("ValueError", `too many values to unpack (expected ${t.items.length})`);
      t.items.forEach((x: Node, i: number) => this.assignTarget(x, vals[i], scope, "="));
      return;
    }
    throw new UnsupportedError("this kind of assignment", t.line, t.col);
  }

  // ----------------------------------------------------------- conditions
  condition(test: Node, scope: Scope, kind: "if" | "while", hasElse = false): boolean {
    this.watch = new Map();
    this.reads = [];
    let result: boolean;
    try { result = truthy(this.ev(test, scope)); } finally { /* keep watch for the message */ }
    const text = test.src ?? "the condition";
    const pairs = [...this.watch].filter(([k]) => k !== text).slice(0, 4).map(([k, v]) => `${k} is ${v}`);
    this.watch = null;
    const withValues = pairs.length ? ` Right now ${pairs.join(", ")}.` : "";
    const why = kind === "if"
      ? result ? "It is True, so the code inside this block runs." : hasElse ? "It is False, so Python skips this block and goes on to the next elif / else." : "It is False, so Python skips the code inside this block."
      : result ? "It is True, so the loop body runs again." : "It is False, so the loop ends here.";
    this.emit(test.line, "condition", `Check: ${text}`, `Python checks the condition ${text}.${withValues} The answer is ${result ? "True" : "False"}. ${why}`, { condition: { text, result } });
    return result;
  }

  execFor(n: Node, scope: Scope) {
    const subject = this.ev(n.iter, scope);
    const items = [...this.iter(subject)];
    const what = n.iter.src ?? "the sequence";
    const isRange = subject instanceof PyRange;
    let round = 0;
    try {
      for (const item of items) {
        this.rec.tick();
        this.changes = [];
        this.assignTarget(n.target, item, scope, "=");
        round++;
        const names = this.changes.map((c) => c.name).filter(Boolean) as string[];
        this.emit(n.line, "loop", `Round ${round}`, `Round ${round} of ${items.length}: the loop takes the next ${isRange ? "number" : typeof subject === "string" ? "character" : subject instanceof PyDict ? "key" : "item"} from ${what} and stores ${repr(item)} in ${n.target.t === "Name" ? n.target.id : "the loop variables"}.`, { changed: names });
        try { for (const st of n.body) this.exec(st, scope); } catch (e) { if (!(e instanceof ContinueSig)) throw e; }
      }
      this.emit(n.line, "loop", "Loop ends", `There is nothing left in ${what}, so the for loop ends and the program moves on.`);
    } catch (e) { if (!(e instanceof BreakSig)) throw e; }
  }

  // ---------------------------------------------------------- expressions
  ev(n: Node, scope: Scope): unknown {
    switch (n.t) {
      case "Num": case "Str": return n.v;
      case "Const": return n.v;
      case "Name": {
        const v = this.lookup(n.id, scope, n);
        if (this.watch && !(v instanceof PyFunc || v instanceof PyBuiltin)) this.watch.set(n.id, repr(v));
        return v;
      }
      case "FStr": {
        let out = "";
        for (const p of n.parts as (string | { expr: Node; spec: string; conv: string })[]) {
          if (typeof p === "string") out += p;
          else {
            const v = this.ev(p.expr, scope);
            out += p.conv === "r" ? repr(v) : this.formatSpec(v, p.spec);
          }
          if (out.length > LIMITS.maxStringLength) this.err("MemoryError", "text too long");
        }
        return out;
      }
      case "List": return n.items.map((x: Node) => this.ev(x, scope));
      case "Tuple": return new PyTuple(n.items.map((x: Node) => this.ev(x, scope)));
      case "Dict": {
        const d = new PyDict();
        for (const [k, v] of n.pairs as [Node, Node][]) { const key = this.ev(k, scope); d.map.set(keyOf(key), [key, this.ev(v, scope)]); }
        return d;
      }
      case "ListComp": return this.listComp(n, scope);
      case "Lambda": {
        const locals = new Set<string>(n.params.map((p: { name: string }) => p.name));
        return new PyFunc("<lambda>", n.params, n.body, true, scope, n.line, locals);
      }
      case "BinOp": return this.binop(n.op, this.ev(n.l, scope), this.ev(n.r, scope));
      case "Unary": {
        const v = this.ev(n.e, scope);
        if (n.op === "-") return isNum(v) ? (v instanceof PyFloat ? new PyFloat(-v.v) : -asBig(v as bigint | boolean)) : this.err("TypeError", `bad operand type for unary -: '${typeOf(v)}'`);
        if (n.op === "+") return isNum(v) ? (v instanceof PyFloat ? v : asBig(v as bigint | boolean)) : this.err("TypeError", `bad operand type for unary +: '${typeOf(v)}'`);
        return typeof v === "bigint" ? ~v : this.err("TypeError", `bad operand type for unary ~: '${typeOf(v)}'`);
      }
      case "Not": return !truthy(this.ev(n.e, scope));
      case "BoolOp": { const a = this.ev(n.l, scope); return n.op === "and" ? (truthy(a) ? this.ev(n.r, scope) : a) : truthy(a) ? a : this.ev(n.r, scope); }
      case "IfExp": return truthy(this.ev(n.test, scope)) ? this.ev(n.body, scope) : this.ev(n.orelse, scope);
      case "Compare": {
        let left = this.ev(n.first, scope);
        for (const { op, e } of n.ops as { op: string; e: Node }[]) {
          const right = this.ev(e, scope);
          if (!this.cmp(op, left, right)) return false;
          left = right;
        }
        return true;
      }
      case "Attr": return this.getAttr(this.ev(n.obj, scope), n.name, n);
      case "Sub": return this.subscript(n, scope);
      case "Call": return this.callExpr(n, scope);
      case "Slice": throw new UnsupportedError("slice here", n.line, n.col);
      default: throw new UnsupportedError(n.t, n.line, n.col);
    }
  }

  cmp(op: string, a: unknown, b: unknown): boolean {
    switch (op) {
      case "==": return this.equals(a, b);
      case "!=": return !this.equals(a, b);
      case "<": return this.compare(a, b, "<") < 0;
      case ">": return this.compare(a, b, ">") > 0;
      case "<=": return this.compare(a, b, "<=") <= 0;
      case ">=": return this.compare(a, b, ">=") >= 0;
      case "is": return a === b || (a instanceof PyFloat && b instanceof PyFloat && a.v === b.v);
      case "is not": return !this.cmp("is", a, b);
      case "in": case "not in": {
        let r: boolean;
        if (typeof b === "string") { if (typeof a !== "string") this.err("TypeError", `'in <string>' requires string as left operand, not ${typeOf(a)}`); r = b.includes(a as string); }
        else if (b instanceof PyDict) r = b.map.has(keyOf(a));
        else r = [...this.iter(b)].some((x) => this.equals(x, a));
        return op === "in" ? r : !r;
      }
    }
    return this.err("TypeError", "bad comparison");
  }

  listComp(n: Node, scope: Scope): unknown[] {
    const inner = new Scope(scope, new Set());
    const out: unknown[] = [];
    const go = (i: number) => {
      if (i === n.clauses.length) { this.rec.tick(); out.push(this.ev(n.elt, inner)); return; }
      const c = n.clauses[i];
      if (c.cond) { if (truthy(this.ev(c.cond, inner))) go(i + 1); return; }
      for (const item of [...this.iter(this.ev(c.iter, inner))]) {
        const saved = this.changes; this.assignTarget(c.target, item, inner, "="); this.changes = saved;
        go(i + 1);
        if (out.length > LIMITS.maxArrayLength) this.err("MemoryError", "list too big for the visualizer");
      }
    };
    go(0);
    return out;
  }

  subscript(n: Node, scope: Scope): unknown {
    const obj = this.ev(n.obj, scope);
    if (n.index.t === "Slice") {
      const num = (x: Node | null) => { if (!x) return null; const v = this.ev(x, scope); if (!(typeof v === "bigint" || typeof v === "boolean")) this.err("TypeError", "slice indices must be integers or None"); return Number(asBig(v as bigint | boolean)); };
      const lo = num(n.index.lo), hi = num(n.index.hi), step = num(n.index.step) ?? 1;
      if (step === 0) this.err("ValueError", "slice step cannot be zero");
      const seq = typeof obj === "string" ? [...obj] : Array.isArray(obj) ? obj : obj instanceof PyTuple ? obj.items : this.err("TypeError", `'${typeOf(obj)}' object is not subscriptable`);
      const len = seq.length;
      const norm = (v: number | null, dflt: number) => (v === null ? dflt : v < 0 ? Math.max(step > 0 ? 0 : -1, v + len) : Math.min(v, step > 0 ? len : len - 1));
      const start = norm(lo, step > 0 ? 0 : len - 1), stop = norm(hi, step > 0 ? len : -1);
      const res: unknown[] = [];
      for (let i = start; step > 0 ? i < stop : i > stop; i += step) res.push(seq[i]);
      return typeof obj === "string" ? res.join("") : obj instanceof PyTuple ? new PyTuple(res) : res;
    }
    const key = this.ev(n.index, scope);
    if (obj instanceof PyDict) {
      const e = obj.map.get(keyOf(key));
      if (!e) this.err("KeyError", repr(key));
      if (this.watch) this.watch.set(n.src ?? "item", repr(e![1]));
      return e![1];
    }
    if (Array.isArray(obj) || typeof obj === "string" || obj instanceof PyTuple) {
      if (!(typeof key === "bigint" || typeof key === "boolean")) this.err("TypeError", `${typeOf(obj)} indices must be integers or slices, not ${typeOf(key)}`);
      const items = typeof obj === "string" ? obj : Array.isArray(obj) ? obj : (obj as PyTuple).items;
      let i = Number(asBig(key as bigint | boolean));
      if (i < 0) i += items.length;
      if (i < 0 || i >= items.length) this.err("IndexError", `${typeOf(obj)} index out of range`);
      if (n.obj.t === "Name") this.reads.push({ name: n.obj.id, index: i });
      const v = typeof obj === "string" ? obj[i] : (items as unknown[])[i];
      if (this.watch) this.watch.set(n.src ?? "item", repr(v));
      return v;
    }
    return this.err("TypeError", `'${typeOf(obj)}' object is not subscriptable`);
  }

  callExpr(n: Node, scope: Scope): unknown {
    const fn = this.ev(n.fn, scope);
    const args = n.args.map((a: Node) => this.ev(a, scope));
    const kw: Record<string, unknown> = {};
    for (const [k, v] of n.kwargs as [string, Node][]) kw[k] = this.ev(v, scope);
    if (!(fn instanceof PyFunc || fn instanceof PyBuiltin)) this.err("TypeError", `'${typeOf(fn)}' object is not callable`);
    return this.callValue(fn as PyFunc | PyBuiltin, args, n.line, kw, n.fn.t === "Name" ? n.fn.id : n.fn.t === "Attr" ? n.fn.name : "function");
  }

  callValue(fn: unknown, args: unknown[], line: number, kw: Record<string, unknown> = {}, label = ""): unknown {
    this.rec.tick();
    if (fn instanceof PyBuiltin) return fn.fn(args, kw);
    if (!(fn instanceof PyFunc)) return this.err("TypeError", `'${typeOf(fn)}' object is not callable`);
    if (this.frames.length >= 400) throw new LimitError("depth");
    const name = fn.name;
    const scope = new Scope(fn.scope, fn.locals);
    const required = fn.params.filter((p) => !p.def).length;
    if (args.length > fn.params.length) this.err("TypeError", `${name}() takes ${fn.params.length} positional argument${fn.params.length === 1 ? "" : "s"} but ${args.length} ${args.length === 1 ? "was" : "were"} given`);
    const bound: string[] = [];
    fn.params.forEach((p, i) => {
      let v: unknown;
      if (i < args.length) v = args[i];
      else if (p.name in kw) v = kw[p.name];
      else if (p.def) v = this.ev(p.def, fn.scope);
      else this.err("TypeError", `${name}() missing ${required - Math.min(args.length, required)} required positional argument${required - args.length === 1 ? "" : "s"}: '${p.name}'`);
      scope.vars.set(p.name, v);
      bound.push(`${p.name} = ${repr(v)}`);
    });
    for (const k of Object.keys(kw)) if (!fn.params.some((p) => p.name === k)) this.err("TypeError", `${name}() got an unexpected keyword argument '${k}'`);
    const recursive = this.frames.some((f) => f.name === name);
    if (recursive) this.frame.selfCalls++;
    this.frames.push(new Frame(name, bound.join(", "), line, scope));
    const depth = this.frames.length - 1;
    try {
      this.emit(fn.line, "call", `Call ${name}(${args.map((a) => repr(a)).join(", ")})`, `Line ${line} calls the function ${name}. A new frame is added to the call stack, and its parameters get the values: ${bound.join(", ") || "(none)"}.${recursive ? ` This function is calling itself (recursion). The stack is now ${depth} call${depth === 1 ? "" : "s"} deep.` : ""}`);
      if (fn.isLambda) {
        const v = this.ev(fn.body as Node, scope);
        this.finishReturn(fn.line, v);
        return v;
      }
      try {
        for (const st of fn.body as Node[]) this.exec(st, scope);
      } catch (e) {
        if (e instanceof ReturnSig) return e.value;
        throw e;
      }
      return this.finishReturn((fn as any).endLine ?? fn.line, null, true);
    } finally {
      this.frames.pop();
      void label;
    }
  }

  finishReturn(line: number, value: unknown, implicit = false): unknown {
    const f = this.frame;
    const rec = this.frames.slice(0, -1).some((x) => x.name === f.name);
    let explain: string;
    if (implicit) explain = `The function ${f.name} reaches its end without a return statement, so it gives back None (nothing). Its frame is removed from the call stack.`;
    else if (rec && f.selfCalls === 0) explain = `This is the base case: the function stops calling itself and returns ${repr(value)}. Now the calls above it can finish one by one (the stack unwinds).`;
    else if (rec) explain = `${f.name} received the answers from the calls it made and returns ${repr(value)}. Its frame is removed from the call stack, and the caller continues.`;
    else explain = `${f.name} returns ${repr(value)} to the code that called it. Its frame is removed from the call stack.`;
    this.emit(line, "return", `${f.name} returns ${repr(value)}`, explain, { returning: repr(value) });
    return value;
  }
}

export function tracePython(code: string): TraceResult {
  const base = { language: "python" as const, events: [], truncated: false };
  if (code.length > LIMITS.maxSourceChars) return { ...base, problem: tooLong() };
  let ast: Node[];
  try {
    ast = new Parser(tokenize(code + "\n"), code).parseModule();
  } catch (e) {
    if (e instanceof UnsupportedError) return { ...base, problem: unsupportedProblem(e) };
    if (e instanceof PySyntax) {
      const technical = `${e.kind}: ${e.message}`;
      const x = explainError("python", technical, code, { line: e.line, column: e.col });
      return { ...base, problem: { kind: "syntax", line: x.line, column: x.column, technical, what: `${x.what} ${x.why}`.trim(), fix: x.fix + (x.example ? `\n${x.example}` : "") } };
    }
    throw e;
  }
  const it = new Runner(code);
  let problem: TraceProblem | null = null;
  try {
    it.run(ast);
  } catch (e) {
    if (e instanceof StopTrace) { /* event limit reached */ }
    else if (e instanceof LimitError) problem = limitProblem(e, it.curLine);
    else if (e instanceof UnsupportedError) return { ...base, problem: unsupportedProblem(e) };
    else if (e instanceof StudentError) {
      const line = e.line || it.curLine;
      const technical = `${e.errorType}: ${e.message}`;
      const x = explainError("python", technical, code, { line });
      problem = { kind: "runtime", line, column: null, technical, what: `${x.what} ${x.why}`.trim(), fix: x.fix + (x.example ? `\n${x.example}` : "") };
      try { it.emit(line, "error", e.errorType, `${x.what} ${x.why}`.trim()); } catch { /* event limit */ }
    } else if (e instanceof BreakSig || e instanceof ContinueSig || e instanceof ReturnSig) problem = null;
    else problem = { kind: "runtime", line: it.curLine, column: null, technical: String((e as Error)?.message ?? e), what: "The visualizer hit an unexpected problem while running this code.", fix: "Try simplifying the code, or run it in Code Corner to see the real result." };
  }
  return { language: "python", events: it.rec.events, problem, truncated: it.rec.truncated };
}

void joinNames; void numVal;
