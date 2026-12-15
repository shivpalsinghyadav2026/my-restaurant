import axios from "axios";

export const SUPERADMIN_TOKEN_KEY = "superadmin-token";
export const RESTAURANT_TOKEN_KEY = "restaurant-token";
export const RESTAURANT_USER_KEY = "restaurant-user";

const getTokenKey = (url = "") => {
  const path = url.split("?")[0];

  return /^\/?(superadmin\/|restaurants(?:\/|$)|plans(?:\/|$))/.test(path)
    ? SUPERADMIN_TOKEN_KEY
    : RESTAURANT_TOKEN_KEY;
};

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "https://myrestaurant-backend-wa0i.onrender.com/api",
  headers: { "Content-Type": "application/json" },
  timeout: 60000, // Render free plan can take up to a minute to wake up
});

// send the token for the requested app area
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(getTokenKey(config.url));
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// token expired or invalid -> clear it and go to the home page
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const skip = err.config?.url?.includes("/login") || err.config?.url?.endsWith("/me");
    if (err.response?.status === 401 && !skip) {
      localStorage.removeItem(getTokenKey(err.config?.url));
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