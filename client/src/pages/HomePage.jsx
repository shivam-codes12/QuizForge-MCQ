import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import Seo from '../components/Seo.jsx';

export default function HomePage() {
  const navigate = useNavigate();
  const [step, setStep] = useState('topic');
  const [name, setName] = useState('');
  const [selected, setSelected] = useState(null);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await api.getTopics();
        if (!cancelled) setTopics(res.data || []);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleTopicContinue = (e) => {
    e.preventDefault();
    if (!selected) {
      setError('Please choose a topic to continue.');
      return;
    }
    setError('');
    setStep('name');
  };

  const handleStart = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your name to continue.');
      return;
    }

    sessionStorage.setItem(
      'quizforge_session',
      JSON.stringify({
        userName: trimmed,
        topic: selected.topic || selected.name,
        topicId: selected._id,
        slug: selected.slug,
        startedAt: Date.now(),
      })
    );
    navigate('/quiz');
  };

  const topicLabel = selected?.topic || selected?.name || '';

  return (
    <>
      <Seo
        title={step === 'topic' ? 'Choose Topic' : 'Enter Name'}
        description="Choose a topic, then enter your name to begin your MCQ quiz on QuizForge."
      />
      <section className="hero-panel fade-in">
        <div className="hero-copy">
          <p className="eyebrow animate-rise">Practice that sticks</p>
          <h1 className="display-title animate-rise delay-1">QuizForge</h1>
          <p className="lead animate-rise delay-2">
            {step === 'topic'
              ? 'Choose a topic first. Then enter your name and begin.'
              : `You’re set for ${topicLabel}. Enter your name to start.`}
          </p>

          <div className="step-rail animate-rise delay-3" aria-label="Quiz setup steps">
            <div className={`step-node ${step === 'topic' ? 'is-active' : 'is-done'}`}>
              <span className="step-num">1</span>
              <span>Topic</span>
            </div>
            <span className="step-line" aria-hidden="true" />
            <div className={`step-node ${step === 'name' ? 'is-active' : ''}`}>
              <span className="step-num">2</span>
              <span>Name</span>
            </div>
          </div>
        </div>

        {step === 'topic' ? (
          <form className="start-form surface-card animate-rise delay-2" onSubmit={handleTopicContinue}>
            <div className="card-kicker">
              <span>Step 1</span>
              <h2>Choose a topic</h2>
            </div>

            {loading && <p className="muted">Loading topics…</p>}
            {!loading && topics.length === 0 && (
              <p className="muted">No topics yet. Add questions from the content manager.</p>
            )}

            <div className="topic-grid">
              {topics.map((item, index) => {
                const active = selected?._id === item._id;
                const label = item.topic || item.name;
                return (
                  <label
                    key={item._id}
                    className={`topic-option ${active ? 'is-active' : ''}`}
                    style={{ animationDelay: `${0.05 * index}s` }}
                  >
                    <input
                      type="radio"
                      name="topic"
                      value={item._id}
                      checked={active}
                      onChange={() => {
                        setSelected(item);
                        setError('');
                      }}
                    />
                    <span className="topic-initial" aria-hidden="true">
                      {label.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="topic-body">
                      <span className="topic-name">{label}</span>
                      {item.description ? (
                        <span className="topic-meta">{item.description}</span>
                      ) : (
                        <span className="topic-meta">Ready when you are</span>
                      )}
                    </span>
                    <span className="topic-count">{item.questionCount}</span>
                  </label>
                );
              })}
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={loading || !topics.length || !selected}
            >
              Continue
            </button>
          </form>
        ) : (
          <form className="start-form surface-card animate-rise" onSubmit={handleStart}>
            <div className="card-kicker">
              <span>Step 2</span>
              <h2>Enter your name</h2>
            </div>

            <div className="selected-topic-chip">
              <span className="chip-label">Topic</span>
              <strong>{topicLabel}</strong>
            </div>

            <label className="field">
              <span>Your name</span>
              <input
                type="text"
                name="name"
                autoComplete="name"
                placeholder="e.g. Priya Sharma"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                maxLength={80}
                autoFocus
                required
              />
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <div className="quiz-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setError('');
                  setStep('topic');
                }}
              >
                Back
              </button>
              <button type="submit" className="btn btn-primary">
                Start quiz
              </button>
            </div>
          </form>
        )}
      </section>
    </>
  );
}
