const API_BASE = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(payload.message || 'Something went wrong');
  }

  return payload;
}

export const api = {
  getTopics: () => request('/api/topics'),
  getQuiz: (topic) => request(`/api/quiz/${encodeURIComponent(topic)}`),
  submitAttempt: (body) =>
    request('/api/submit', { method: 'POST', body: JSON.stringify(body) }),

  getStats: () => request('/api/admin/stats'),

  getAttempts: (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v != null)
    ).toString();
    return request(`/api/admin/attempts${query ? `?${query}` : ''}`);
  },

  getAttemptDetail: (id) => request(`/api/admin/attempts/${id}`),

  getAdminTopics: () => request('/api/admin/topics'),

  createTopic: (body) =>
    request('/api/admin/topics', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateTopic: (id, body) =>
    request(`/api/admin/topics/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  deleteTopic: (id, force = false) =>
    request(`/api/admin/topics/${id}${force ? '?force=true' : ''}`, {
      method: 'DELETE',
    }),

  getQuestions: (topicId = '') =>
    request(
      `/api/admin/questions${topicId ? `?topicId=${encodeURIComponent(topicId)}` : ''}`
    ),

  createQuestion: (body) =>
    request('/api/admin/questions', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateQuestion: (id, body) =>
    request(`/api/admin/questions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  deleteQuestion: (id) =>
    request(`/api/admin/questions/${id}`, {
      method: 'DELETE',
    }),
};
