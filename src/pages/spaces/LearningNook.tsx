import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useParams } from "react-router-dom";
import { ArrowRight, BookOpen, Check, ClipboardCheck, RotateCcw } from "lucide-react";
import SpaceShell from "../../components/spaces/SpaceShell";
import CharacterCompanion from "../../components/character/CharacterCompanion";
import { NookProvider, useNook } from "../../context/NookContext";
import { LEVELS, findPath, lessonKey, pathsOfLevel, type Level } from "../../data/learning";
import { levelProgress, nextLessonId, pathProgress } from "../../lib/progress";
import ProgressBar from "../../components/learningnook/ProgressBar";
import AchievementList from "../../components/learningnook/AchievementList";
import AchievementToast from "../../components/learningnook/AchievementToast";
import LessonView from "../../components/learningnook/LessonView";
import QuizRunner from "../../components/learningnook/QuizRunner";

const base = "/spaces/learning-nook";

// ------------------------------------------------------------------- home

function NookHome() {
  const { progress, buttercup, resetProgress } = useNook();
  const { say } = buttercup;
  const last = progress.lastLesson ? findPath(progress.lastLesson.pathId) : undefined;
  const lastLesson = last?.lessons.find((l) => l.id === progress.lastLesson?.lessonId);
  const resumeOpen = !!last && !!lastLesson && !progress.completedLessons[lessonKey(last.id, lastLesson.id)];

  const [level, setLevel] = useState<Level>(last?.level ?? 1);
  const levelPaths = pathsOfLevel(level);
  const [selectedId, setSelectedId] = useState<string>(last?.id ?? "python");
  const selected = levelPaths.find((p) => p.id === selectedId) ?? levelPaths[0];
  const nextId = nextLessonId(selected, progress);

  useEffect(() => {
    say("excited", "Ready to learn something new?");
  }, [say]);

  const chooseLevel = (next: Level) => {
    setLevel(next);
    setSelectedId(pathsOfLevel(next)[0].id);
  };

  const handleReset = () => {
    if (window.confirm("Clear all lessons, quiz scores and achievements saved in this browser?")) {
      resetProgress();
      say("encouraging", "Fresh start! Let's learn together!");
    }
  };

  return (
    <>
      {resumeOpen && last && lastLesson && (
        <section className="ln-resume" aria-labelledby="resume-title">
          <div>
            <span className="sp-eyebrow">CONTINUE WHERE YOU LEFT OFF</span>
            <h2 id="resume-title">{lastLesson.title}</h2>
            <p>{last.title}</p>
          </div>
          <Link className="sp-btn sp-btn-primary" to={`${base}/${last.id}/lesson/${lastLesson.id}`}>
            Resume lesson <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </section>
      )}

      <section aria-labelledby="levels-title" className="ln-section">
        <h2 id="levels-title" className="sp-section-title">Your learning journey</h2>
        <div className="ln-levels" role="tablist" aria-label="Learning levels">
          {LEVELS.map((l) => {
            const lp = levelProgress(l.id, progress);
            return (
              <button key={l.id} type="button" role="tab" aria-selected={level === l.id} aria-controls="ln-level-panel" className={"ln-level" + (level === l.id ? " active" : "")} onClick={() => chooseLevel(l.id)}>
                <span className="ln-level-tag">{l.tag}</span>
                <strong>{l.title}</strong>
                <span className="ln-level-blurb">{l.blurb}</span>
                <span className="ln-level-meta">
                  {lp.done} of {lp.total} lessons · {lp.percent}%
                </span>
                <ProgressBar percent={lp.percent} label={`${l.title} progress`} />
              </button>
            );
          })}
        </div>
      </section>

      <div id="ln-level-panel" role="tabpanel">
        <section aria-labelledby="paths-title" className="ln-section">
          <h2 id="paths-title" className="sp-section-title">
            {LEVELS.find((l) => l.id === level)?.title} paths
          </h2>
          <div className="ln-paths">
            {levelPaths.map((path) => {
              const { done, total, percent } = pathProgress(path, progress);
              const active = path.id === selected.id;
              return (
                <article key={path.id} className={"ln-path" + (active ? " active" : "")}>
                  <span className="ln-path-badge" aria-hidden="true">{path.badge}</span>
                  <h3>{path.title}</h3>
                  <p>{path.description}</p>
                  <p className="ln-path-meta">
                    {total} lessons · {done} done · {percent}%
                  </p>
                  <ProgressBar percent={percent} label={`${path.title} progress`} />
                  <div className="ln-path-actions">
                    <Link className="sp-btn sp-btn-primary" to={`${base}/${path.id}/lesson/${nextLessonId(path, progress)}`}>
                      {done === 0 ? "Start Learning" : done === total ? "Review lessons" : "Continue"}
                      <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                    <button type="button" className="sp-btn" aria-pressed={active} onClick={() => setSelectedId(path.id)}>
                      View topics
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="topics-title" className="ln-section">
          <div className="ln-topics-head">
            <h2 id="topics-title" className="sp-section-title">
              {selected.title} topics
            </h2>
            <div className="ln-topics-actions">
              <Link className="sp-btn" to={`${base}/${selected.id}/quiz`}>
                <ClipboardCheck size={18} aria-hidden="true" /> Take the quiz
                {progress.quizBest[selected.id] && (
                  <small>
                    best {progress.quizBest[selected.id].score}/{progress.quizBest[selected.id].total}
                  </small>
                )}
              </Link>
            </div>
          </div>
          <ul className="ln-topics">
            {selected.lessons.map((lesson, i) => {
              const done = Boolean(progress.completedLessons[lessonKey(selected.id, lesson.id)]);
              const isNext = !done && lesson.id === nextId;
              return (
                <li key={lesson.id}>
                  <Link className={"ln-topic" + (done ? " done" : "") + (isNext ? " next" : "")} to={`${base}/${selected.id}/lesson/${lesson.id}`}>
                    <span className="ln-topic-num" aria-hidden="true">
                      {done ? <Check size={18} /> : i + 1}
                    </span>
                    <strong>{lesson.title}</strong>
                    <span className="ln-topic-state">{done ? "Completed" : isNext ? "Up next" : "Not started"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section aria-labelledby="ach-title" className="ln-section">
        <div className="ln-topics-head">
          <h2 id="ach-title" className="sp-section-title">Achievements</h2>
          <button type="button" className="ln-reset" onClick={handleReset}>
            <RotateCcw size={16} aria-hidden="true" /> Reset my progress
          </button>
        </div>
        <AchievementList progress={progress} />
      </section>
    </>
  );
}

// ----------------------------------------------------------- lesson / quiz

function NotFound() {
  return (
    <section className="ln-card ln-missing">
      <h2>We couldn't find that page</h2>
      <p>The lesson or quiz you're looking for doesn't exist.</p>
      <Link className="sp-btn sp-btn-primary" to={base}>
        <BookOpen size={18} aria-hidden="true" /> Back to Learning Nook
      </Link>
    </section>
  );
}

function LessonPage() {
  const { pathId, lessonId } = useParams();
  const path = findPath(pathId);
  const index = path ? path.lessons.findIndex((l) => l.id === lessonId) : -1;
  if (!path || index < 0) return <NotFound />;
  return <LessonView path={path} lesson={path.lessons[index]} index={index} />;
}

function QuizPage() {
  const { pathId } = useParams();
  const path = findPath(pathId);
  const { buttercup } = useNook();
  const { say } = buttercup;
  useEffect(() => {
    if (path) say("excited", "Quiz time! You've got this!");
  }, [say, path]);
  if (!path) return <NotFound />;
  return <QuizRunner path={path} />;
}

// -------------------------------------------------------------- page shell

function NookRoutes() {
  const { buttercup } = useNook();
  const home = <NookHome />;
  const companionHero = (
    <CharacterCompanion character="buttercup" state={buttercup.state} message={buttercup.message} />
  );
  const companionDock = (
    <CharacterCompanion character="buttercup" state={buttercup.state} message={buttercup.message} size="dock" />
  );

  return (
    <Routes>
      <Route
        index
        element={
          <SpaceShell
            spaceId="learning-nook"
            hero={{
              eyebrow: "WITH BUTTERCUP · SMALL STEPS. REAL SKILLS.",
              title: "Welcome to Learning Nook!",
              subtitle:
                "Cosy, bite-sized lessons, quick quizzes and little wins that add up. Pick a path and learn at your own pace.",
              companion: companionHero,
            }}
          >
            {home}
          </SpaceShell>
        }
      />
      <Route
        path=":pathId/lesson/:lessonId"
        element={
          <SpaceShell spaceId="learning-nook" dock={companionDock}>
            <LessonPage />
          </SpaceShell>
        }
      />
      <Route
        path=":pathId/quiz"
        element={
          <SpaceShell spaceId="learning-nook" dock={companionDock}>
            <QuizPage />
          </SpaceShell>
        }
      />
      <Route path="*" element={<Navigate to={base} replace />} />
    </Routes>
  );
}

export default function LearningNook() {
  return (
    <NookProvider>
      <NookRoutes />
      <AchievementToast />
    </NookProvider>
  );
}
