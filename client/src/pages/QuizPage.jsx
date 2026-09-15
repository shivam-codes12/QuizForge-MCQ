import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import Seo from '../components/Seo.jsx';
import CodeBlock, { OptionText } from '../components/CodeBlock.jsx';

export default function QuizPage() {
  const navigate = useNavigate();
  const session = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem('quizforge_session') || 'null');
    } catch {
      return null;
    }
  }, []);

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!session?.userName || !session?.topic) {
      navigate('/', { replace: true });
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const quizKey = session.topicId || session.slug || session.topic;
        const res = await api.getQuiz(quizKey);
        if (!cancelled) {
          setQuestions(res.data.questions || []);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [navigate, session]);

  if (!session?.userName || !session?.topic) return null;

  const question = questions[current];
  const answeredCount = Object.keys(answers).length;
  const progress = questions.length
    ? Math.round(((current + 1) / questions.length) * 100)
    : 0;

  const selectOption = (questionId, optionId) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleSubmit = async () => {
    if (answeredCount < questions.length) {
      const confirmSubmit = window.confirm(
        `You have answered ${answeredCount} of ${questions.length} questions. Submit anyway?`
      );
      if (!confirmSubmit) return;
    }

    setSubmitting(true);
    setError('');

    try {
      const payload = {
        userName: session.userName,
        topic: session.topic,
        topicId: session.topicId,
        durationSeconds: Math.max(
          0,
          Math.round((Date.now() - (session.startedAt || Date.now())) / 1000)
        ),
        answers: questions.map((q) => ({
          questionId: q._id,
          selectedOptionId: answers[q._id] || null,
        })),
      };

      const res = await api.submitAttempt(payload);
      sessionStorage.setItem('quizforge_result', JSON.stringify(res.data));
      sessionStorage.removeItem('quizforge_session');
      navigate('/result', { replace: true });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <>
      <Seo title={`${session.topic} Quiz`} description={`Take the ${session.topic} MCQ quiz.`} />

      {loading && <p className="muted center-msg">Loading questions…</p>}
      {!loading && error && !question && (
        <div className="surface-card narrow">
          <p className="form-error">{error}</p>
          <Link to="/" className="btn btn-secondary">
            Back home
          </Link>
        </div>
      )}

      {!loading && question && (
        <section className="quiz-layout fade-in">
          <div className="quiz-meta">
            <div>
              <p className="eyebrow">{session.topic}</p>
              <h1 className="section-title">Hi, {session.userName}</h1>
            </div>
            <div className="quiz-progress-block">
              <div className="progress-row">
                <span>
                  Question {current + 1} / {questions.length}
                </span>
                <span>{answeredCount} answered</span>
              </div>
              <div className="progress-track" aria-hidden="true">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </div>

          <article className="question-panel surface-card">
            <h2 className="question-text">{question.text}</h2>
            {question.codeSnippet?.trim() ? (
              <CodeBlock code={question.codeSnippet} />
            ) : null}
            <div className="options-list" role="radiogroup" aria-label="Answer options">
              {question.options.map((opt) => {
                const selected = answers[question._id] === opt._id;
                const hasCode = Boolean(question.codeSnippet?.trim());
                return (
                  <button
                    key={opt._id}
                    type="button"
                    className={`option-btn ${selected ? 'is-selected' : ''}`}
                    onClick={() => selectOption(question._id, opt._id)}
                    aria-pressed={selected}
                  >
                    <span className="option-label">{opt.label}</span>
                    <OptionText text={opt.text} asCode={hasCode} />
                  </button>
                );
              })}
            </div>
          </article>

          <div className="quiz-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={current === 0}
              onClick={() => setCurrent((c) => c - 1)}
            >
              Previous
            </button>
            {current < questions.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setCurrent((c) => c + 1)}
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                disabled={submitting}
                onClick={handleSubmit}
              >
                {submitting ? 'Submitting…' : 'Submit all answers'}
              </button>
            )}
          </div>

          <div className="question-dots" aria-label="Question navigator">
            {questions.map((q, index) => (
              <button
                key={q._id}
                type="button"
                className={`dot ${index === current ? 'is-current' : ''} ${
                  answers[q._id] ? 'is-answered' : ''
                }`}
                onClick={() => setCurrent(index)}
                aria-label={`Go to question ${index + 1}`}
              />
            ))}
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}
        </section>
      )}
    </>
  );
}
