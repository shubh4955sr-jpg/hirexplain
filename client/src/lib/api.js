import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5055/api",
  timeout: 120000, // 2 min — OCR on image PDFs can be slow
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("hirexplain-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-logout on 401 (expired/invalid token)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("hirexplain-token");
      window.location.href = "/auth";
    }
    return Promise.reject(error);
  }
);

export default api;
