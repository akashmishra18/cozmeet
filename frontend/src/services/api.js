import axios from "axios";
export const baseURL = __COZMEET_API__;
export const api = axios.create({ baseURL, timeout: 90000 });
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("session");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
api.interceptors.response.use(
  (res) => res.data,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.url?.startsWith("/auth/login") &&
      error.config?.headers?.Authorization ===
        "Bearer " + localStorage.getItem("session")
    )
      window.dispatchEvent(new Event("signed-out"));
    return Promise.reject(
      new Error(
        error.response?.data?.message || "Unable to connect. Please try again.",
      ),
    );
  },
);
