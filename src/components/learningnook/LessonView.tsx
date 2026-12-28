import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import type { LearningPath, Lesson } from "../../data/learning";
import { lessonKey } from "../../data/learning";
import { useNook } from "../../context/NookContext";
import HighlightedCode from "../code/HighlightedCode";
import QuestionCard from "./QuestionCard";
import DeepLessonBody from "./DeepLessonBody";
import ProgressBar from "./ProgressBar";
import { pathProgress } from "../../lib/progress";

interface Props {
  path: LearningPath;
  lesson: Lesson;
  index: number;
}

const base = "/spaces/learning-nook";
const LEVEL_TAG: Record<number, string> = { 1: "Level 1", 2: "Level 2", 3: "Level 3" };

export default function LessonView({ path, lesson, index }: Props) {
  const { progress, buttercup, completeLesson, markVisited } = useNook();
  const { say } = buttercup;
  const done = Boolean(progress.completedLessons[lessonKey(path.id, lesson.id)]);
  const previous = index > 0 ? path.lessons[index - 1] : null;
  const next = index < path.lessons.length - 1 ? path.lessons[index + 1] : null;
  const { percent } = pathProgress(path, progress);

  useEffect(() => {
    say("excited", "Ready to learn something new?");
    markVisited(path.id, lesson.id);
  }, [say, markVisited, path.id, lesson.id]);

  const handleCheck = (correct: boolean) => {
    if (!correct) {
      say("encouraging", "Nice try! Keep going!");
      return;
    }
    const wasDone = done;
    const unlocked = completeLesson(path.id, lesson.id);
    if (unlocked.length > 0) {
      say("celebrating", `Achievement unlocked: ${unlocked[unlocked.length - 1].title}!`, 6000);
    } else if (wasDone) {
      say("success", "THAT'S RIGHT!");
    } else {
      say("celebrating", "Another lesson completed! BOOM!", 5000);
    }
  };

  return (
    <article className="ln-lesson">
      <div className="ln-crumbs">
        <Link to={base}>
          <ArrowLeft size={16} aria-hidden="true" /> All topics
        </Link>
        <span>
          {LEVEL_TAG[path.level]} · {path.title} · Lesson {index + 1} of {path.lessons.length}
        </span>
      </div>
      <ProgressBar percent={percent} label={`${path.title} progress`} />

      <header className="ln-lesson-head">
        <h1>{lesson.title}</h1>
        {done && (
          <span className="ln-done">
            <Check size={16} aria-hidden="true" /> Completed
          </span>
        )}
      </header>

      {lesson.deep ? (
        <DeepLessonBody deep={lesson.deep} />
      ) : (
        <>
      <section className="ln-card" aria-labelledby="l-explain">
        <h2 id="l-explain">The simple idea</h2>
        <p className="ln-lead">{lesson.summary}</p>
      </section>

      <section className="ln-card" aria-labelledby="l-concepts">
        <h2 id="l-concepts">Key ideas &amp; syntax</h2>
        <ul className="ln-concepts">
          {lesson.concepts.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>

      <section className="ln-card" aria-labelledby="l-example">
        <h2 id="l-example">Example</h2>
        <pre className="ln-code" aria-label="Code example">
          <code>
            <HighlightedCode code={lesson.code} language={path.language} />
          </code>
        </pre>
        <h3 className="ln-output-title">Expected output</h3>
        <pre className="ln-output" aria-label="Expected output">
          {lesson.output}
        </pre>
      </section>

      <section className="ln-card ln-notes" aria-labelledby="l-notes">
        <h2 id="l-notes">Good to know</h2>
        <ul>
          {lesson.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>

        </>
      )}

      <section className="ln-card" aria-labelledby="l-check">
        <h2 id="l-check">Quick check</h2>
        <QuestionCard
          key={lesson.id}
          question={lesson.check}
          language={path.language}
          onSubmit={handleCheck}
          actions={({ correct, retry }) =>
            correct ? (
              <span className="ln-done">
                <Check size={16} aria-hidden="true" /> Lesson completed
              </span>
            ) : (
              <button type="button" className="sp-btn" onClick={retry}>
                Try again
              </button>
            )
          }
        />
      </section>

      <nav className="ln-lesson-nav" aria-label="Lesson navigation">
        {previous ? (
          <Link className="sp-btn" to={`${base}/${path.id}/lesson/${previous.id}`}>
            <ArrowLeft size={18} aria-hidden="true" /> Previous lesson
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link className="sp-btn sp-btn-primary" to={`${base}/${path.id}/lesson/${next.id}`}>
            Next Lesson <ArrowRight size={18} aria-hidden="true" />
          </Link>
        ) : (
          <Link className="sp-btn sp-btn-primary" to={`${base}/${path.id}/quiz`}>
            Take the {path.title} quiz <ArrowRight size={18} aria-hidden="true" />
          </Link>
        )}
      </nav>
    </article>
  );
}
