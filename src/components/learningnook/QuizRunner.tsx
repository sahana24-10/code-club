import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, RotateCcw } from "lucide-react";
import type { LearningPath } from "../../data/learning";
import { useNook } from "../../context/NookContext";
import QuestionCard from "./QuestionCard";

/** A full multiple-choice quiz: questions, score, results, retry. */
export default function QuizRunner({ path }: { path: LearningPath }) {
  const { buttercup, progress, recordQuiz } = useNook();
  const { say } = buttercup;
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [round, setRound] = useState(0); // changes on retry so cards start fresh

  const total = path.quiz.length;
  const best = progress.quizBest[path.id];

  const handleSubmit = (correct: boolean) => {
    if (correct) {
      setScore((s) => s + 1);
      say("success", "THAT'S RIGHT!");
    } else {
      say("encouraging", "Nice try! Keep going!");
    }
  };

  const finish = () => {
    const unlocked = recordQuiz(path.id, score, total);
    setFinished(true);
    if (unlocked.length > 0) say("celebrating", `Achievement unlocked: ${unlocked[unlocked.length - 1].title}!`, 6000);
    else if (score === total) say("celebrating", "PERFECT SCORE! BOOM!", 6000);
    else if (score >= Math.ceil(total / 2)) say("happy", "Great work! Want to beat your score?");
    else say("encouraging", "Good effort! Try the lessons again, then retry!");
  };

  const retry = () => {
    setIndex(0);
    setScore(0);
    setFinished(false);
    setRound((r) => r + 1);
    say("excited", "Let's go again! You've got this!");
  };

  if (finished) {
    const perfect = score === total;
    return (
      <section className="ln-card ln-results" aria-labelledby="quiz-result">
        <h2 id="quiz-result">{perfect ? "Perfect score!" : "Quiz complete!"}</h2>
        <p className="ln-score" aria-live="polite">
          {score} <span>/ {total}</span>
        </p>
        <p>
          {perfect
            ? "You answered every question correctly. Quiz Star!"
            : "Every try makes the ideas stick a little more."}
        </p>
        {best && (
          <p className="ln-best">
            Your best score: {best.score}/{best.total}
          </p>
        )}
        <div className="ln-actions">
          <button type="button" className="sp-btn sp-btn-primary" onClick={retry}>
            <RotateCcw size={18} aria-hidden="true" /> Retry quiz
          </button>
          <Link className="sp-btn" to="/spaces/learning-nook">
            Back to topics
          </Link>
        </div>
      </section>
    );
  }

  const question = path.quiz[index];
  const isLast = index === total - 1;

  return (
    <section className="ln-card" aria-labelledby="quiz-title">
      <div className="ln-quiz-head">
        <h2 id="quiz-title">{path.title} quiz</h2>
        <span className="ln-quiz-count">
          Question {index + 1} of {total} · Score {score}
        </span>
      </div>
      <QuestionCard
        key={`${round}-${question.id}`}
        question={question}
        language={path.language}
        onSubmit={handleSubmit}
        actions={() =>
          isLast ? (
            <button type="button" className="sp-btn sp-btn-primary" onClick={finish}>
              See my score <ArrowRight size={18} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="sp-btn sp-btn-primary" onClick={() => setIndex((i) => i + 1)}>
              Next question <ArrowRight size={18} aria-hidden="true" />
            </button>
          )
        }
      />
    </section>
  );
}
