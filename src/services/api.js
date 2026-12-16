import axios from "axios";

export const SUPERADMIN_TOKEN_KEY = "superadmin-token";
export const RESTAURANT_TOKEN_KEY = "restaurant-token";
export const RESTAURANT_USER_KEY = "restaurant-user";
export const LEGACY_RESTAURANT_TOKEN_KEY = "koppee-token";

const getTokenKey = (url = "") => {
  const path = url.split("?")[0];

  return /^\/?(superadmin\/|restaurants(?:\/|$)|plans(?:\/|$))/.test(path)
    ? SUPERADMIN_TOKEN_KEY
    : RESTAURANT_TOKEN_KEY;
};

export const getRestaurantToken = () => {
  let token = localStorage.getItem(RESTAURANT_TOKEN_KEY);
  if (!token) {
    token = localStorage.getItem(LEGACY_RESTAURANT_TOKEN_KEY);
    if (token) {
      localStorage.setItem(RESTAURANT_TOKEN_KEY, token);
      localStorage.removeItem(LEGACY_RESTAURANT_TOKEN_KEY);
    }
  }
  return token;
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
  const tokenKey = getTokenKey(config.url);
  const token = tokenKey === RESTAURANT_TOKEN_KEY
    ? getRestaurantToken()
    : localStorage.getItem(tokenKey);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// token expired or invalid -> clear it and go to the home page
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const skip = err.config?.url?.includes("/login") || err.config?.url?.endsWith("/me");
    if (err.response?.status === 401 && !skip) {
      const tokenKey = getTokenKey(err.config?.url);
      localStorage.removeItem(tokenKey);
      if (tokenKey === RESTAURANT_TOKEN_KEY) {
        localStorage.removeItem(LEGACY_RESTAURANT_TOKEN_KEY);
        localStorage.removeItem(RESTAURANT_USER_KEY);
        sessionStorage.removeItem(RESTAURANT_USER_KEY);
      }
      window.location.href = "/";
    }
    return Promise.reject(err);
  }
);

// readable error message for the UI
export const errorMessage = (err) => {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.response?.status === 401) return "Your session has expired. Please log in again.";
  if (err.response?.status === 403) return "You do not have permission to perform this action.";
  if (err.code === "ECONNABORTED" || (err.isAxiosError && !err.response)) {
    return "Server not reachable. It may be waking up, try again in a minute.";
  }
  if (err.message) return err.message;
  return "Something went wrong";
};

export default api;