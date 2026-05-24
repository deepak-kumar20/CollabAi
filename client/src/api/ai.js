import { api } from './axios';

export const aiApi = {
  status: () => api.get('/ai/status'),
  list: () => api.get('/ai/conversations'),
  create: () => api.post('/ai/conversations'),
  get: (id) => api.get(`/ai/conversations/${id}`),
  rename: (id, title) => api.patch(`/ai/conversations/${id}`, { title }),
  remove: (id) => api.delete(`/ai/conversations/${id}`),
  send: (id, content) => api.post(`/ai/conversations/${id}/messages`, { content }),
  quick: (action, text) => api.post('/ai/quick', { action, text }),
};
