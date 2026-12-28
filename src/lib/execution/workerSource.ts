// Source code of the Web Worker that runs student JavaScript.
//
// It is loaded from a data: URL, which gives the worker an OPAQUE origin:
// it cannot read this site's cookies, localStorage, IndexedDB or Supabase
// session, and a Worker has no access to the page's DOM at all.
// The page also terminates the worker if it runs for too long.
//
// IMPORTANT: this is plain JavaScript inside a string. Do not use backticks
// or ${...} in it.
export const JS_WORKER_SOURCE = String.raw`
"use strict";
var post = self.postMessage.bind(self);
var nativeSetTimeout = self.setTimeout.bind(self);
var MAX_LINES = 500;
var MAX_CHARS = 50000;
var lineCount = 0;
var charCount = 0;
var truncated = false;
var pending = 0;
var finished = false;
var stdinLines = [];
var stdinPos = 0;
var userLineCount = 0;

// Defence in depth: take away network and nested-worker access.
["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts",
 "Worker", "SharedWorker", "indexedDB", "caches", "BroadcastChannel"].forEach(function (name) {
  var target = self;
  while (target) {
    try {
      if (Object.prototype.hasOwnProperty.call(target, name)) {
        Object.defineProperty(target, name, { value: undefined, writable: false, configurable: false });
      }
    } catch (e) {}
    target = Object.getPrototypeOf(target);
  }
  try {
    Object.defineProperty(self, name, { value: undefined, writable: false, configurable: false });
  } catch (e) {}
});

function send(message) {
  if (finished) return;
  finished = true;
  post(message);
}

function format(args) {
  return args.map(function (v) {
    if (typeof v === "string") return v;
    if (v instanceof Error) return v.name + ": " + v.message;
    if (typeof v === "function") return "[Function]";
    if (typeof v === "object" && v !== null) {
      try { return JSON.stringify(v); } catch (e) { return String(v); }
    }
    return String(v);
  }).join(" ");
}

function emit(stream, text) {
  if (truncated || finished) return;
  lineCount += 1;
  charCount += text.length + 1;
  if (lineCount > MAX_LINES || charCount > MAX_CHARS) {
    truncated = true;
    post({ type: "chunk", stream: "stderr", text: "[Output limit reached - the rest is hidden]" });
    return;
  }
  post({ type: "chunk", stream: stream, text: text });
}

var fakeConsole = {
  log: function () { emit("stdout", format(Array.prototype.slice.call(arguments))); },
  info: function () { emit("stdout", format(Array.prototype.slice.call(arguments))); },
  warn: function () { emit("stderr", format(Array.prototype.slice.call(arguments))); },
  error: function () { emit("stderr", format(Array.prototype.slice.call(arguments))); }
};

function readLine() {
  return stdinPos < stdinLines.length ? stdinLines[stdinPos++] : "";
}

self.setTimeout = function (fn, ms) {
  var extra = Array.prototype.slice.call(arguments, 2);
  pending += 1;
  return nativeSetTimeout(function () {
    pending -= 1;
    if (typeof fn === "function") fn.apply(null, extra);
  }, ms);
};

function reportError(err) {
  var name = (err && err.name) ? String(err.name) : "Error";
  var message = (err && err.message) ? String(err.message) : String(err);
  var line = null;
  try {
    var m = /<anonymous>:(\d+):\d+/.exec(String(err && err.stack));
    if (m) {
      // new AsyncFunction adds two header lines before the student's code.
      var n = parseInt(m[1], 10) - 2;
      if (n >= 1 && n <= userLineCount) line = n;
    }
  } catch (e) {}
  send({ type: "done", ok: false, name: name, message: message, line: line });
}

function waitForTimers() {
  if (pending > 0) { nativeSetTimeout(waitForTimers, 10); return; }
  send({ type: "done", ok: true });
}

self.onerror = function (message) { reportError({ name: "Error", message: String(message) }); return true; };
self.onunhandledrejection = function (ev) { reportError(ev.reason); };

self.onmessage = function (event) {
  var data = event.data || {};
  var code = String(data.code || "");
  userLineCount = code.split("\n").length;
  stdinLines = String(data.stdin || "").split(/\r?\n/);
  var AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  var fn;
  try {
    fn = new AsyncFunction("console", "readLine", code);
  } catch (err) {
    send({ type: "done", ok: false, name: (err && err.name) || "SyntaxError", message: String(err && err.message), line: null });
    return;
  }
  Promise.resolve().then(function () { return fn(fakeConsole, readLine); }).then(waitForTimers, reportError);
};
`;
