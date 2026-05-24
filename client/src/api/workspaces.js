import { api } from './axios';

export const workspaceApi = {
  list: () => api.get('/workspaces'),
  create: (payload) => api.post('/workspaces', payload),
  get: (id) => api.get(`/workspaces/${id}`),
  update: (id, payload) => api.patch(`/workspaces/${id}`, payload),
  remove: (id) => api.delete(`/workspaces/${id}`),
  invite: (id, payload) => api.post(`/workspaces/${id}/members`, payload),
  updateMember: (id, userId, payload) =>
    api.patch(`/workspaces/${id}/members/${userId}`, payload),
  removeMember: (id, userId) => api.delete(`/workspaces/${id}/members/${userId}`),
};
