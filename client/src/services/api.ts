import axios from 'axios';

export const apiBaseUrl: string = import.meta.env.VITE_APP_BACKEND_URL || '/api/v1';

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message || error.message || 'Something went wrong';

    const err = new Error(message) as Error & { status?: number };
    err.status = error.response?.status;

    return Promise.reject(err);
  },
);

export default api;
