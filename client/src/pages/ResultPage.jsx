import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo.jsx';
import CodeBlock, { OptionText } from '../components/CodeBlock.jsx';

export default function ResultPage() {
  const result = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem('quizforge_result') || 'null');
    } catch {
      return null;
    }
  }, []);

  if (!result) {
    return (
      <div className="surface-card narrow fade-in">
        <h1 className="section-title">No result found</h1>
        <p className="muted">Start a quiz to see your score here.</p>
        <Link to="/" className="btn btn-primary">
          Take a quiz
        </Link>
      </div>
    );
  }

  const breakdown = result.breakdown || [];

  return (
    <>
      <Seo title="Your Score" description="View your quiz score and answer review on QuizForge." />
      <section className="result-page fade-in">
        <div className="result-panel surface-card">
          <p className="eyebrow">Quiz complete</p>
          <div className="score-ring" style={{ '--score': `${result.percentage}%` }}>
            <span className="score-value">{result.percentage}%</span>
          </div>
          <p className="lead result-lead">
            Nice work, <strong>{result.userName}</strong>. You scored {result.score} of{' '}
            {result.totalQuestions} on {result.topic}.
          </p>
          <dl className="result-meta">
            <div>
              <dt>Topic</dt>
              <dd>{result.topic}</dd>
            </div>
            <div>
              <dt>Score</dt>
              <dd>
                {result.score}/{result.totalQuestions}
              </dd>
            </div>
            <div>
              <dt>Submitted</dt>
              <dd>{new Date(result.submittedAt).toLocaleString()}</dd>
            </div>
          </dl>
          <div className="quiz-actions">
            <Link to="/" className="btn btn-secondary">
              Home
            </Link>
            <Link to="/" className="btn btn-primary">
              Take another quiz
            </Link>
          </div>
        </div>

        {breakdown.length > 0 && (
          <div className="surface-card result-review">
            <div className="card-kicker">
              <span>Review</span>
              <h2>Your answers</h2>
            </div>
            <p className="muted tiny">
              Green marks the correct option. Amber marks what you chose when it was wrong.
            </p>

            <div className="breakdown-list">
              {breakdown.map((item, index) => {
                const hasCode = Boolean(item.codeSnippet?.trim());
                const selected = item.options?.find((o) => o.isSelected);
                const correct = item.options?.find((o) => o.isCorrect);

                return (
                  <article
                    key={item.questionId}
                    className={`breakdown-card ${item.isCorrect ? 'is-correct' : 'is-wrong'}`}
                  >
                    <div className="breakdown-head">
                      <h3>
                        Q{index + 1}. {item.questionText}
                      </h3>
                      <span className={`badge ${item.isCorrect ? 'ok' : 'bad'}`}>
                        {item.isCorrect ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>

                    {hasCode ? <CodeBlock code={item.codeSnippet} /> : null}

                    <div className="answer-summary">
                      <p>
                        <span className="chip-label">Your answer</span>
                        {selected ? (
                          <strong>
                            {selected.label}. {selected.text}
                          </strong>
                        ) : (
                          <strong className="muted">Not answered</strong>
                        )}
                      </p>
                      <p>
                        <span className="chip-label">Correct answer</span>
                        <strong>
                          {correct ? `${correct.label}. ${correct.text}` : '—'}
                        </strong>
                      </p>
                    </div>

                    <ul className="breakdown-options">
                      {item.options?.map((opt) => (
                        <li
                          key={opt._id}
                          className={`${opt.isCorrect ? 'correct-opt' : ''} ${
                            opt.isSelected ? 'selected-opt' : ''
                          }`}
                        >
                          <strong>{opt.label}.</strong>{' '}
                          <OptionText text={opt.text} asCode={hasCode} />
                          {opt.isSelected && <em> · your choice</em>}
                          {opt.isCorrect && <em> · correct</em>}
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>

            <div className="quiz-actions result-footer-actions">
              <Link to="/" className="btn btn-secondary">
                Home
              </Link>
              <Link to="/" className="btn btn-primary">
                Take another quiz
              </Link>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
