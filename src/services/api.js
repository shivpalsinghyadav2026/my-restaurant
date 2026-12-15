import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "https://myrestaurant-backend-wa0i.onrender.com/api",
  headers: { "Content-Type": "application/json" },
  timeout: 60000, // Render free plan can take up to a minute to wake up
});

// send the saved token with every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("koppee-token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// token expired or invalid -> clear it and go to the home page
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const skip = err.config?.url?.includes("/login") || err.config?.url?.endsWith("/me");
    if (err.response?.status === 401 && !skip) {
      localStorage.removeItem("koppee-token");
      window.location.href = "/";
    }
    return Promise.reject(err);
  }
);

// readable error message for the UI
export const errorMessage = (err) =>
  err.response?.data?.message ||
  (err.code === "ECONNABORTED" || !err.response
    ? "Server not reachable. It may be waking up, try again in a minute."
    : "Something went wrong");

export default api;