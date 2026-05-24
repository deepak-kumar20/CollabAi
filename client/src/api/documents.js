import { api } from "./axios";

export const documentApi = {
  listByWorkspace: (workspaceId) =>
    api.get(`/workspaces/${workspaceId}/documents`),
  create: (workspaceId, payload) =>
    api.post(`/workspaces/${workspaceId}/documents`, payload),
  get: (id) => api.get(`/documents/${id}`),
  plainText: (id) => api.get(`/documents/${id}/plain-text`),
  rename: (id, title) => api.patch(`/documents/${id}`, { title }),
  remove: (id) => api.delete(`/documents/${id}`),
  versions: (id) => api.get(`/documents/${id}/versions`),
};
