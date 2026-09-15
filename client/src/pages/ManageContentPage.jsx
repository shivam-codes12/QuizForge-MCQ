import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Seo from '../components/Seo.jsx';
import CodeBlock, { OptionText } from '../components/CodeBlock.jsx';

const blankOptions = () => ['', '', '', ''];

const emptyQuestionForm = (topicId = '') => ({
  text: '',
  topicId,
  hasCode: false,
  codeSnippet: '',
  options: blankOptions(),
  correctOptionIndex: 0,
  isActive: true,
});

export default function ManageContentPage() {
  const [topics, setTopics] = useState([]);
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [topicForm, setTopicForm] = useState({ name: '', description: '' });
  const [editingTopic, setEditingTopic] = useState(null);

  const [questionForm, setQuestionForm] = useState(emptyQuestionForm());
  const [editingQuestionId, setEditingQuestionId] = useState(null);

  const selectedTopic = useMemo(
    () => topics.find((t) => t._id === selectedTopicId) || null,
    [topics, selectedTopicId]
  );

  const loadTopics = useCallback(async () => {
    const res = await api.getAdminTopics();
    const list = res.data || [];
    setTopics(list);
    return list;
  }, []);

  const loadQuestions = useCallback(async (topicId) => {
    if (!topicId) {
      setQuestions([]);
      return;
    }
    const res = await api.getQuestions(topicId);
    setQuestions(res.data || []);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await loadTopics();
      const nextId =
        selectedTopicId && list.some((t) => t._id === selectedTopicId)
          ? selectedTopicId
          : list[0]?._id || '';
      setSelectedTopicId(nextId);
      await loadQuestions(nextId);
      setQuestionForm((prev) => ({ ...prev, topicId: nextId }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [loadQuestions, loadTopics, selectedTopicId]);

  useEffect(() => {
    refresh();
    // initial load only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectTopic = async (id) => {
    setSelectedTopicId(id);
    setEditingQuestionId(null);
    setQuestionForm(emptyQuestionForm(id));
    setSuccess('');
    setError('');
    setBusy(true);
    try {
      await loadQuestions(id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const updateOption = (index, value) => {
    setQuestionForm((prev) => {
      const options = [...prev.options];
      options[index] = value;
      return { ...prev, options };
    });
  };

  const addOption = () => {
    setQuestionForm((prev) => {
      if (prev.options.length >= 6) return prev;
      return { ...prev, options: [...prev.options, ''] };
    });
  };

  const removeOption = (index) => {
    setQuestionForm((prev) => {
      if (prev.options.length <= 2) return prev;
      const options = prev.options.filter((_, i) => i !== index);
      let correctOptionIndex = prev.correctOptionIndex;
      if (correctOptionIndex >= options.length) correctOptionIndex = options.length - 1;
      if (correctOptionIndex === index) correctOptionIndex = 0;
      else if (correctOptionIndex > index) correctOptionIndex -= 1;
      return { ...prev, options, correctOptionIndex };
    });
  };

  const handleCreateTopic = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.createTopic(topicForm);
      setTopicForm({ name: '', description: '' });
      setSuccess(`Topic “${res.data.name}” created.`);
      const list = await loadTopics();
      await selectTopic(res.data._id || list.find((t) => t.name === res.data.name)?._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const startEditTopic = (topic) => {
    setEditingTopic({
      _id: topic._id,
      name: topic.name,
      description: topic.description || '',
      isActive: topic.isActive,
    });
  };

  const handleUpdateTopic = async (e) => {
    e.preventDefault();
    if (!editingTopic) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await api.updateTopic(editingTopic._id, {
        name: editingTopic.name,
        description: editingTopic.description,
        isActive: editingTopic.isActive,
      });
      setEditingTopic(null);
      setSuccess('Topic updated.');
      await loadTopics();
      await loadQuestions(selectedTopicId);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteTopic = async (topic) => {
    const force = topic.questionCount > 0;
    const message = force
      ? `Delete “${topic.name}” and all ${topic.questionCount} question(s)/options?`
      : `Delete topic “${topic.name}”?`;
    if (!window.confirm(message)) return;

    setBusy(true);
    setError('');
    try {
      await api.deleteTopic(topic._id, force);
      setSuccess('Topic deleted.');
      if (editingTopic?._id === topic._id) setEditingTopic(null);
      const list = await loadTopics();
      const next = list[0]?._id || '';
      setSelectedTopicId(next);
      setQuestionForm(emptyQuestionForm(next));
      await loadQuestions(next);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const startEditQuestion = (q) => {
    setEditingQuestionId(q._id);
    setQuestionForm({
      text: q.text,
      topicId: q.topicId,
      hasCode: Boolean(q.codeSnippet?.trim()),
      codeSnippet: q.codeSnippet || '',
      options: q.options?.map((o) => o.text) || blankOptions(),
      correctOptionIndex: Math.max(
        0,
        q.options?.findIndex((o) => String(o._id) === String(q.correctAnswer)) ?? 0
      ),
      isActive: q.isActive !== false,
    });
    setSuccess('');
    setError('');
  };

  const resetQuestionForm = () => {
    setEditingQuestionId(null);
    setQuestionForm(emptyQuestionForm(selectedTopicId));
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (!selectedTopicId) {
      setError('Select or create a topic first.');
      return;
    }

    setBusy(true);
    setError('');
    setSuccess('');

    const payload = {
      text: questionForm.text,
      topicId: selectedTopicId,
      codeSnippet: questionForm.hasCode ? questionForm.codeSnippet : '',
      options: questionForm.options,
      correctOptionIndex: Number(questionForm.correctOptionIndex),
      isActive: questionForm.isActive,
    };

    try {
      if (editingQuestionId) {
        await api.updateQuestion(editingQuestionId, payload);
        setSuccess('Question updated.');
      } else {
        await api.createQuestion(payload);
        setSuccess('Question added.');
      }
      resetQuestionForm();
      await loadTopics();
      await loadQuestions(selectedTopicId);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleQuestion = async (q) => {
    setBusy(true);
    try {
      await api.updateQuestion(q._id, { isActive: !q.isActive });
      await loadQuestions(selectedTopicId);
      await loadTopics();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteQuestion = async (id) => {
    if (!window.confirm('Delete this question and its options?')) return;
    setBusy(true);
    try {
      await api.deleteQuestion(id);
      if (editingQuestionId === id) resetQuestionForm();
      await loadQuestions(selectedTopicId);
      await loadTopics();
      setSuccess('Question deleted.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Seo
        title="Content Manager"
        description="Manage topics, questions, options, and correct answers."
      />
      <section className="admin-page content-page fade-in">
        <div className="admin-header">
          <div>
            <Link to="/admin" className="text-link back-link">
              ← Dashboard
            </Link>
            <p className="eyebrow">Admin workspace</p>
            <h1 className="section-title">Content manager</h1>
            <p className="muted lead-tight">
              Build topics on the left, then craft questions, options, and answers on the right.
            </p>
          </div>
          {selectedTopic ? (
            <div className="admin-hero-chip">
              <span className="chip-label">Editing</span>
              <strong>{selectedTopic.name}</strong>
              <span className="topic-meta">
                {selectedTopic.activeQuestionCount || 0}/{selectedTopic.questionCount || 0} active
              </span>
            </div>
          ) : null}
        </div>

        {error && (
          <p className="form-error banner-msg" role="alert">
            {error}
          </p>
        )}
        {success && <p className="form-success banner-msg">{success}</p>}

        <div className="content-manager">
          <aside className="surface-card topic-sidebar">
            <div className="card-kicker">
              <span>Library</span>
              <h2>Topics</h2>
            </div>

            <form className="stack-form compact-form topic-create-box" onSubmit={handleCreateTopic}>
              <label className="field">
                <span>New topic</span>
                <input
                  value={topicForm.name}
                  onChange={(e) => setTopicForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Node.js"
                  required
                />
              </label>
              <label className="field">
                <span>Description (optional)</span>
                <input
                  value={topicForm.description}
                  onChange={(e) =>
                    setTopicForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Short summary"
                />
              </label>
              <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                Add topic
              </button>
            </form>

            {loading && <p className="muted">Loading topics…</p>}

            <ul className="topic-admin-list">
              {topics.map((topic) => (
                <li key={topic._id} className="topic-admin-row">
                  <button
                    type="button"
                    className={`topic-admin-item ${
                      selectedTopicId === topic._id ? 'is-active' : ''
                    }`}
                    onClick={() => selectTopic(topic._id)}
                  >
                    <span className="topic-initial" aria-hidden="true">
                      {topic.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="topic-body">
                      <span className="topic-name">{topic.name}</span>
                      <span className="topic-meta">
                        {topic.activeQuestionCount}/{topic.questionCount} active
                        {!topic.isActive ? ' · hidden' : ''}
                      </span>
                    </span>
                    <span className="topic-count">{topic.questionCount}</span>
                  </button>
                  <div className="topic-item-actions">
                    <button type="button" className="text-link" onClick={() => startEditTopic(topic)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="text-link danger-link"
                      onClick={() => handleDeleteTopic(topic)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {editingTopic && (
              <form className="stack-form compact-form edit-topic-form" onSubmit={handleUpdateTopic}>
                <div className="card-kicker">
                  <span>Update</span>
                  <h3>Edit topic</h3>
                </div>
                <label className="field">
                  <span>Name</span>
                  <input
                    value={editingTopic.name}
                    onChange={(e) =>
                      setEditingTopic((p) => ({ ...p, name: e.target.value }))
                    }
                    required
                  />
                </label>
                <label className="field">
                  <span>Description</span>
                  <input
                    value={editingTopic.description}
                    onChange={(e) =>
                      setEditingTopic((p) => ({ ...p, description: e.target.value }))
                    }
                  />
                </label>
                <label className="toggle-row">
                  <input
                    type="checkbox"
                    checked={editingTopic.isActive}
                    onChange={(e) =>
                      setEditingTopic((p) => ({ ...p, isActive: e.target.checked }))
                    }
                  />
                  <span>Active (visible for quizzes)</span>
                </label>
                <div className="quiz-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setEditingTopic(null)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    Save topic
                  </button>
                </div>
              </form>
            )}
          </aside>

          <div className="content-main">
            {!selectedTopic ? (
              <div className="surface-card empty-panel">
                <p className="eyebrow">Get started</p>
                <h2 className="section-title">Create a topic</h2>
                <p className="muted">Add your first topic on the left to start writing MCQs.</p>
              </div>
            ) : (
              <>
                <form className="surface-card stack-form question-editor" onSubmit={handleSaveQuestion}>
                  <div className="panel-toolbar">
                    <div className="card-kicker">
                      <span>{editingQuestionId ? 'Edit mode' : 'Composer'}</span>
                      <h2>
                        {editingQuestionId ? 'Edit question' : 'Add question'}
                      </h2>
                      <p className="muted tiny">Topic · {selectedTopic.name}</p>
                    </div>
                    {editingQuestionId && (
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={resetQuestionForm}
                      >
                        New question
                      </button>
                    )}
                  </div>

                  <label className="field">
                    <span>Question text</span>
                    <textarea
                      rows={2}
                      value={questionForm.text}
                      onChange={(e) =>
                        setQuestionForm((p) => ({ ...p, text: e.target.value }))
                      }
                      placeholder="Write the question…"
                      required
                    />
                  </label>

                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={questionForm.hasCode}
                      onChange={(e) =>
                        setQuestionForm((p) => ({
                          ...p,
                          hasCode: e.target.checked,
                          ...(e.target.checked ? {} : { codeSnippet: '' }),
                        }))
                      }
                    />
                    <span>This question includes a code snippet</span>
                  </label>

                  {questionForm.hasCode ? (
                    <div className="code-fields">
                      <label className="field code-snippet-field">
                        <span>Code snippet</span>
                        <textarea
                          rows={8}
                          className="code-textarea"
                          value={questionForm.codeSnippet}
                          onChange={(e) =>
                            setQuestionForm((p) => ({ ...p, codeSnippet: e.target.value }))
                          }
                          placeholder={'let x = 1;\nconsole.log(x + 1);'}
                          spellCheck={false}
                          required
                        />
                      </label>
                      {questionForm.codeSnippet?.trim() ? (
                        <div className="code-preview">
                          <p className="muted tiny">Preview</p>
                          <CodeBlock code={questionForm.codeSnippet} />
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  <fieldset className="options-fieldset options-editor">
                    <legend>Options & correct answer</legend>
                    {questionForm.options.map((opt, index) => (
                      <div key={index} className="option-editor-row">
                        <span className="option-label">{String.fromCharCode(65 + index)}</span>
                        {questionForm.hasCode ? (
                          <textarea
                            rows={opt.includes('\n') ? 3 : 1}
                            className={opt.includes('\n') ? 'code-textarea' : undefined}
                            value={opt}
                            onChange={(e) => updateOption(index, e.target.value)}
                            placeholder={`Option ${String.fromCharCode(65 + index)}`}
                            required
                          />
                        ) : (
                          <input
                            value={opt}
                            onChange={(e) => updateOption(index, e.target.value)}
                            placeholder={`Option ${String.fromCharCode(65 + index)}`}
                            required
                          />
                        )}
                        <label className="correct-pill">
                          <input
                            type="radio"
                            name="correct"
                            checked={Number(questionForm.correctOptionIndex) === index}
                            onChange={() =>
                              setQuestionForm((p) => ({
                                ...p,
                                correctOptionIndex: index,
                              }))
                            }
                          />
                          Correct
                        </label>
                        <button
                          type="button"
                          className="ghost-icon-btn"
                          onClick={() => removeOption(index)}
                          disabled={questionForm.options.length <= 2}
                          aria-label={`Remove option ${String.fromCharCode(65 + index)}`}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={addOption}
                      disabled={questionForm.options.length >= 6}
                    >
                      Add option
                    </button>
                  </fieldset>

                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={questionForm.isActive}
                      onChange={(e) =>
                        setQuestionForm((p) => ({ ...p, isActive: e.target.checked }))
                      }
                    />
                    <span>Active in quizzes</span>
                  </label>

                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    {busy
                      ? 'Saving…'
                      : editingQuestionId
                        ? 'Update question'
                        : 'Save question'}
                  </button>
                </form>

                <div className="surface-card question-bank">
                  <div className="card-kicker">
                    <span>Bank</span>
                    <h2>
                      Questions in {selectedTopic.name}
                      <em className="count-em"> {questions.length}</em>
                    </h2>
                  </div>

                  {busy && loading && <p className="muted">Loading…</p>}
                  {!questions.length && (
                    <div className="empty-inline">
                      <p className="muted">No questions in this topic yet. Add one above.</p>
                    </div>
                  )}

                  <div className="question-admin-list">
                    {questions.map((q, index) => (
                      <article
                        key={q._id}
                        className={`question-card ${q.isActive ? '' : 'is-inactive'}`}
                      >
                        <div className="question-card-top">
                          <span className="q-index">Q{index + 1}</span>
                          <span className={`status-pill ${q.isActive ? 'ok' : 'bad'}`}>
                            {q.isActive ? 'Active' : 'Hidden'}
                          </span>
                          {q.codeSnippet?.trim() ? (
                            <span className="status-pill code">Has code</span>
                          ) : null}
                        </div>
                        <h3>{q.text}</h3>
                        {q.codeSnippet?.trim() ? (
                          <CodeBlock code={q.codeSnippet} />
                        ) : null}
                        <ul className="option-chip-list">
                          {q.options?.map((opt) => {
                            const isCorrect = String(opt._id) === String(q.correctAnswer);
                            return (
                              <li
                                key={opt._id}
                                className={isCorrect ? 'is-correct' : undefined}
                              >
                                <strong>{opt.label}</strong>
                                <OptionText
                                  text={opt.text}
                                  asCode={Boolean(q.codeSnippet?.trim())}
                                />
                                {isCorrect ? <span className="answer-mark">Correct</span> : null}
                              </li>
                            );
                          })}
                        </ul>
                        <div className="question-actions">
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => startEditQuestion(q)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={() => handleToggleQuestion(q)}
                          >
                            {q.isActive ? 'Hide' : 'Show'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => handleDeleteQuestion(q._id)}
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
