import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import Seo from '../components/Seo.jsx';
import CodeBlock, { OptionText } from '../components/CodeBlock.jsx';

export default function AttemptDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await api.getAttemptDetail(id);
        if (!cancelled) setData(res.data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <>
      <Seo title="Attempt Detail" description="Question-wise answers for a quiz attempt." />
      <section className="admin-page fade-in">
        <Link to="/admin" className="text-link">
          ← Back to dashboard
        </Link>

        {loading && <p className="muted">Loading attempt…</p>}
        {error && <p className="form-error">{error}</p>}

        {data && (
          <>
            <header className="admin-header">
              <div>
                <p className="eyebrow">{data.topic}</p>
                <h1 className="section-title">{data.userName}</h1>
                <p className="muted">
                  {data.score}/{data.totalQuestions} correct · {data.percentage}% ·{' '}
                  {new Date(data.createdAt).toLocaleString()}
                </p>
              </div>
            </header>

            <div className="breakdown-list">
              {data.breakdown?.map((item, index) => (
                <article
                  key={item.questionId}
                  className={`glass-panel breakdown-card ${
                    item.isCorrect ? 'is-correct' : 'is-wrong'
                  }`}
                >
                  <div className="breakdown-head">
                    <h2>
                      Q{index + 1}. {item.questionText}
                    </h2>
                    <span className={`badge ${item.isCorrect ? 'ok' : 'bad'}`}>
                      {item.isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                  </div>
                  {item.codeSnippet?.trim() ? (
                    <CodeBlock code={item.codeSnippet} />
                  ) : null}
                  <ul className="breakdown-options">
                    {item.options.map((opt) => (
                      <li
                        key={opt._id}
                        className={`${opt.isCorrect ? 'correct-opt' : ''} ${
                          opt.isSelected ? 'selected-opt' : ''
                        }`}
                      >
                        <strong>{opt.label}.</strong>{' '}
                        <OptionText
                          text={opt.text}
                          asCode={Boolean(item.codeSnippet?.trim())}
                        />
                        {opt.isSelected && <em> · chosen</em>}
                        {opt.isCorrect && <em> · answer</em>}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
