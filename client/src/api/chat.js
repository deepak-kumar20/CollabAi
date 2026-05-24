import { api } from './axios';

export const chatApi = {
  listChannels: (workspaceId) => api.get(`/workspaces/${workspaceId}/channels`),
  createChannel: (workspaceId, payload) =>
    api.post(`/workspaces/${workspaceId}/channels`, payload),
  getChannel: (id) => api.get(`/channels/${id}`),
  renameChannel: (id, payload) => api.patch(`/channels/${id}`, payload),
  deleteChannel: (id) => api.delete(`/channels/${id}`),
  joinChannel: (id) => api.post(`/channels/${id}/join`),
  startDM: (workspaceId, userId) => api.post('/dm', { workspaceId, userId }),

  history: (channelId, params = {}) =>
    api.get(`/channels/${channelId}/messages`, { params }),
};
