import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Seo from '../components/Seo.jsx';

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [topics, setTopics] = useState([]);
  const [topicFilter, setTopicFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError('');
      try {
        const [statsRes, attemptsRes, topicsRes] = await Promise.all([
          api.getStats(),
          api.getAttempts({ topicId: topicFilter, search, limit: 50 }),
          api.getAdminTopics(),
        ]);
        if (!cancelled) {
          setStats(statsRes.data);
          setAttempts(attemptsRes.data.items || []);
          setTopics(topicsRes.data || []);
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
  }, [topicFilter, search]);

  const topicOptions = topics.map((t) =>
    typeof t === 'string' ? { _id: t, name: t } : t
  );

  return (
    <>
      <Seo title="Admin Dashboard" description="Review quiz attempts, scores, and topic performance." />
      <section className="admin-page fade-in">
        <div className="admin-header">
          <div>
            <p className="eyebrow">Admin</p>
            <h1 className="section-title">Dashboard</h1>
          </div>
          <Link to="/admin/content" className="btn btn-primary">
            Manage content
          </Link>
        </div>

        {error && <p className="form-error">{error}</p>}

        <div className="stat-grid">
          <article className="stat-card">
            <p className="stat-label">Total attempts</p>
            <p className="stat-value">{stats?.attemptCount ?? '—'}</p>
          </article>
          <article className="stat-card">
            <p className="stat-label">Active questions</p>
            <p className="stat-value">{stats?.questionCount ?? '—'}</p>
          </article>
          <article className="stat-card">
            <p className="stat-label">Topics covered</p>
            <p className="stat-value">{stats?.topicStats?.length ?? '—'}</p>
          </article>
        </div>

        {stats?.topicStats?.length > 0 && (
          <div className="glass-panel">
            <h2 className="subheading">Topic performance</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Topic</th>
                    <th>Attempts</th>
                    <th>Avg %</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.topicStats.map((row) => (
                    <tr key={row.topic}>
                      <td>{row.topic}</td>
                      <td>{row.attempts}</td>
                      <td>{row.avgPercentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="glass-panel">
          <div className="panel-toolbar">
            <h2 className="subheading">All attempts</h2>
            <div className="filters">
              <input
                type="search"
                placeholder="Search by name"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search by name"
              />
              <select
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                aria-label="Filter by topic"
              >
                <option value="">All topics</option>
                {topicOptions.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading && <p className="muted">Loading attempts…</p>}

          {!loading && attempts.length === 0 && (
            <p className="muted">No attempts yet.</p>
          )}

          {!loading && attempts.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Topic</th>
                    <th>Score</th>
                    <th>When</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((item) => (
                    <tr key={item._id}>
                      <td data-label="User">{item.userName}</td>
                      <td data-label="Topic">{item.topic}</td>
                      <td data-label="Score">
                        {item.score}/{item.totalQuestions} ({item.percentage}%)
                      </td>
                      <td data-label="When">{formatDate(item.createdAt)}</td>
                      <td>
                        <Link to={`/admin/attempts/${item._id}`} className="text-link">
                          View answers
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
