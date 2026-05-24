import { api } from './axios';

export const uploadApi = {
  uploadOne: (file, onProgress) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/uploads', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total));
      },
    });
  },
  uploadMany: (files) => {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    return api.post('/uploads/multiple', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};
