const API_BASE = 'http://localhost:3001/api';

async function apiCall(endpoint, method = 'GET', body = null) {
  try {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(`${API_BASE}${endpoint}`, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    document.getElementById('apiBanner').classList.add('hidden');
    return data;
  } catch (err) {
    if (err.name === 'TypeError' && err.message.includes('fetch')) {
      document.getElementById('apiBanner').classList.remove('hidden');
    }
    throw err;
  }
}

const API = {
  // Dashboard
  getStats: () => apiCall('/dashboard/stats'),
  getPipeline: (jobId) => apiCall(`/dashboard/pipeline${jobId ? '?job_id=' + jobId : ''}`),

  // Jobs
  getJobs: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiCall(`/jobs${q ? '?' + q : ''}`);
  },
  getJob: (id) => apiCall(`/jobs/${id}`),
  createJob: (data) => apiCall('/jobs', 'POST', data),
  updateJob: (id, data) => apiCall(`/jobs/${id}`, 'PUT', data),
  deleteJob: (id) => apiCall(`/jobs/${id}`, 'DELETE'),

  // Candidates
  getCandidates: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiCall(`/candidates${q ? '?' + q : ''}`);
  },
  getCandidate: (id) => apiCall(`/candidates/${id}`),
  createCandidate: (data) => apiCall('/candidates', 'POST', data),
  updateCandidate: (id, data) => apiCall(`/candidates/${id}`, 'PUT', data),
  deleteCandidate: (id) => apiCall(`/candidates/${id}`, 'DELETE'),
  updateStage: (id, application_id, stage) => apiCall(`/candidates/${id}/stage`, 'PATCH', { application_id, stage }),

  // Interviews
  getInterviews: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiCall(`/interviews${q ? '?' + q : ''}`);
  },
  createInterview: (data) => apiCall('/interviews', 'POST', data),
  updateInterview: (id, data) => apiCall(`/interviews/${id}`, 'PUT', data),
  deleteInterview: (id) => apiCall(`/interviews/${id}`, 'DELETE'),
};
