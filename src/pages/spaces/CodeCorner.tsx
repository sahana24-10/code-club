import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Play, RotateCcw, Info } from "lucide-react";
import SpaceShell from "../../components/spaces/SpaceShell";
import CharacterCompanion from "../../components/character/CharacterCompanion";
import { useCharacter } from "../../components/character/useCharacter";
import CodeEditor from "../../components/codecorner/CodeEditor";
import LanguageSelector from "../../components/codecorner/LanguageSelector";
import ConsolePanel, { type ConsoleStatus } from "../../components/codecorner/ConsolePanel";
import ChallengePanel, { type TestReport } from "../../components/codecorner/ChallengePanel";
import { CHALLENGES, LANGUAGES } from "../../data/codeCorner";
import { backendConfigured, runCode, type LanguageId, type RunResult } from "../../lib/execution";
import { explainRun } from "../../lib/errors/explainRun";
import type { Explanation } from "../../lib/errors/explain";
import { useAuth } from "../../hooks/useAuth";
import { resultToLines, type ConsoleLine } from "../../lib/consoleLines";
import { outputsMatch } from "../../lib/compareOutput";
import { loadJson, saveJson } from "../../lib/storage";

const STORAGE_KEY = "code-club:code-corner:v1";
const FREE = "free";

const draftKey = (challengeId: string | null, language: LanguageId) =>
  `${challengeId ?? FREE}:${language}`;

const starterFor = (challengeId: string | null, language: LanguageId): string => {
  const challenge = CHALLENGES.find((c) => c.id === challengeId);
  return challenge ? challenge.starters[language] : LANGUAGES[language].starter;
};

const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

function statusOf(result: RunResult): ConsoleStatus {
  switch (result.outcome) {
    case "success":
      return "success";
    case "compile-error":
    case "runtime-error":
    case "timeout":
    case "memory-limit":
      return "error";
    default:
      return "unavailable"; // the code was not run (sign-in, service, network...)
  }
}

/** What Blossom says for each kind of result. */
function reactionTo(result: RunResult): { state: "success" | "confused" | "error"; text: string } {
  switch (result.outcome) {
    case "success":
      return { state: "success", text: pick(["You've got this!", "It ran perfectly! Nice!", "Look at that output!"]) };
    case "timeout":
      return { state: "confused", text: "That took too long. Is a loop never ending?" };
    case "memory-limit":
      return { state: "confused", text: "That used too much memory! Let's check it." };
    case "auth-required":
      return { state: "confused", text: "Sign in and I can run that language!" };
    case "rate-limited":
      return { state: "confused", text: "Whoa, slow down a little!" };
    case "invalid-input":
      return { state: "confused", text: "Check the code and the input first!" };
    case "unavailable":
    case "service-error":
    case "network-error":
      return { state: "confused", text: "I can't reach the code engine right now." };
    default:
      return { state: "error", text: "OOPS! Let's fix that!" };
  }
}

export default function CodeCorner() {
  const blossom = useCharacter();
  const { say } = blossom;

  const [language, setLanguage] = useState<LanguageId>("python");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [stdin, setStdin] = useState("");
  const [lines, setLines] = useState<ConsoleLine[]>([]);
  const [status, setStatus] = useState<ConsoleStatus>("idle");
  const [explanation, setExplanation] = useState<Explanation | null>(null);
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<TestReport[] | null>(null);
  const [completed, setCompleted] = useState<Record<string, boolean>>(
    () => loadJson<{ completed?: Record<string, boolean> }>(STORAGE_KEY, {}).completed ?? {},
  );
  const workspace = useRef<HTMLElement>(null);

  const key = draftKey(challengeId, language);
  const code = drafts[key] ?? starterFor(challengeId, language);
  const activeChallenge = CHALLENGES.find((c) => c.id === challengeId) ?? null;
  const info = LANGUAGES[language];
  const { user } = useAuth();
  const needsServer = language !== "javascript";
  const marks: Partial<Record<LanguageId, string>> = !backendConfigured ? { python: "not set up", c: "not set up", cpp: "not set up" } : !user ? { python: "sign in", c: "sign in", cpp: "sign in" } : {};

  useEffect(() => {
    say("excited", "Let's code something awesome!");
  }, [say]);

  const setCode = (value: string) => setDrafts((d) => ({ ...d, [key]: value }));

  const clearConsole = useCallback(() => {
    setLines([]);
    setExplanation(null);
    setStatus("idle");
  }, []);

  const showResult = async (result: RunResult, source: string) => {
    setLines(resultToLines(result));
    setStatus(statusOf(result));
    setExplanation(await explainRun(language, source, result));
  };

  const run = async () => {
    if (running) return;
    setRunning(true);
    setStatus("running");
    setLines([]);
    setExplanation(null);
    say("thinking", "Running your code…", 0);
    const result = await runCode(language, code, stdin);
    setRunning(false);
    await showResult(result, code);
    const reaction = reactionTo(result);
    say(reaction.state, reaction.text);
  };

  const reset = () => {
    setDrafts((d) => {
      const next = { ...d };
      delete next[key];
      return next;
    });
    setReport(null);
    clearConsole();
    say("encouraging", "Fresh start! You've got this!");
  };

  const changeLanguage = (next: LanguageId) => {
    if (next === language) return;
    setLanguage(next);
    setReport(null);
    clearConsole();
    say("happy", `${LANGUAGES[next].label} it is! Let's go!`);
  };

  const startChallenge = (id: string) => {
    setChallengeId(id);
    setReport(null);
    clearConsole();
    say("encouraging", "Let's solve this one together!");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    workspace.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const exitChallenge = () => {
    setChallengeId(null);
    setReport(null);
    clearConsole();
    say("happy", "Back to free coding!");
  };

  const checkChallenge = async () => {
    if (!activeChallenge || running) return;
    setRunning(true);
    setStatus("running");
    setLines([]);
    setExplanation(null);
    setReport(null);
    say("thinking", "Checking your solution…", 0);

    const results: TestReport[] = [];
    for (const test of activeChallenge.tests) {
      const result = await runCode(language, code, test.input);
      if (result.outcome !== "success") {
        setRunning(false);
        await showResult(result, code);
        const reaction = reactionTo(result);
        say(reaction.state, reaction.text);
        return;
      }
      results.push({
        input: test.input,
        expected: test.expected,
        actual: result.stdout,
        passed: outputsMatch(result.stdout, test.expected),
      });
    }

    setRunning(false);
    setStatus("success");
    setLines([]);
    setReport(results);
    const passed = results.filter((r) => r.passed).length;
    if (passed === results.length) {
      const next = { ...completed, [activeChallenge.id]: true };
      setCompleted(next);
      saveJson(STORAGE_KEY, { completed: next });
      say("celebrating", "YAYYY! You did it!", 6000);
    } else {
      say("encouraging", `Nice try! ${passed} of ${results.length} tests passed. Keep going!`);
    }
  };

  return (
    <SpaceShell
      spaceId="code-corner"
      hero={{
        eyebrow: "WITH BLOSSOM · WRITE. RUN. REPEAT.",
        title: "Welcome to Code Corner!",
        subtitle:
          "Pick a language, write a little code and press Run. Mistakes are just part of learning, and Blossom is cheering you on.",
        companion: (
          <CharacterCompanion
            character="blossom"
            state={blossom.state}
            message={blossom.message}
          />
        ),
      }}
    >
      <div className="cc-grid">
        <section className="cc-workspace" ref={workspace} aria-label="Code workspace">
          <div className="cc-toolbar">
            <LanguageSelector value={language} onChange={changeLanguage} marks={marks} />
            <div className="cc-actions">
              <button type="button" className="sp-btn" onClick={reset} disabled={running}>
                <RotateCcw size={18} aria-hidden="true" /> Reset
              </button>
              <button
                type="button"
                className="sp-btn sp-btn-primary"
                onClick={run}
                disabled={running}
                aria-keyshortcuts="Control+Enter"
              >
                <Play size={18} aria-hidden="true" /> {running ? "Running…" : "Run"}
              </button>
            </div>
          </div>

          {needsServer && !backendConfigured && (
            <p className="cc-note" role="note">
              <Info size={18} aria-hidden="true" />
              <span>
                <strong>{info.label} runs on a secure code server (Judge0), and it isn&rsquo;t set up in this copy of the website.</strong>{" "}
                You can still write and edit code here. JavaScript runs right now. See PHASE4.md to set up the server.
              </span>
            </p>
          )}
          {needsServer && backendConfigured && !user && (
            <p className="cc-note" role="note">
              <Info size={18} aria-hidden="true" />
              <span>
                <strong>{info.label} runs on a secure server, so you need to sign in.</strong>{" "}
                <Link to="/sign-in">Sign in</Link> to run Python, C and C++. JavaScript runs in your browser without an account.
              </span>
            </p>
          )}

          {activeChallenge && (
            <p className="cc-banner">
              <strong>Challenge:</strong> {activeChallenge.title}
              <span> · {info.label}</span>
            </p>
          )}

          <div className="ed-frame">
            <div className="ed-tab">{info.fileName}</div>
            <CodeEditor
              value={code}
              language={language}
              indent={info.indent}
              onChange={setCode}
              onRun={run}
              label={`${info.label} code editor`}
            />
          </div>

          <label className="cc-stdin">
            <span>Program input (optional, one value per line)</span>
            <textarea
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              rows={2}
              spellCheck={false}
              placeholder={language === "javascript" ? "Read it with readLine()" : "Read it with input() / scanf / cin"}
            />
          </label>

          <ConsolePanel status={status} lines={lines} explanation={explanation} onClear={clearConsole} />
        </section>

        <ChallengePanel
          challenges={CHALLENGES}
          activeId={challengeId}
          completed={completed}
          checking={running}
          report={report}
          onStart={startChallenge}
          onCheck={checkChallenge}
          onExit={exitChallenge}
        />
      </div>
    </SpaceShell>
  );
}
