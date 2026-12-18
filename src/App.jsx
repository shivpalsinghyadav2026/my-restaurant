import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import { PosProvider } from './store/PosStore';
import LoginModal from './components/LoginModal';
import ConfirmationDialog from './components/ConfirmationDialog';
import {
  RESTAURANT_TOKEN_KEY,
  RESTAURANT_USER_KEY,
  LEGACY_RESTAURANT_TOKEN_KEY,
  getRestaurantToken,
} from './services/api';
import api from './services/api';
import Footer from './components/Footer';
import About from './pages/About';
import Home from './pages/Home';
import Menu from './pages/Menu';
import NotFound from './pages/NotFound';
import Services from './pages/Services';

const AdminPanel = lazy(() => import('./pages/admin/AdminPanel'));
const SuperAdmin = lazy(() => import('./pages/admin/SuperAdmin'));

const initialManagerPermissions = {
  orders: true,
  tables: true,
  billing: false,
  kitchen: false,
  inventory: false,
  ledger: false,
  expenses: false,
  staff: false,
  reports: true,
};

const getStoredRestaurantUser = () => {
  if (!getRestaurantToken()) return null;

  try {
    const savedUser =
      localStorage.getItem(RESTAURANT_USER_KEY) ||
      sessionStorage.getItem(RESTAURANT_USER_KEY);

    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    localStorage.removeItem(RESTAURANT_USER_KEY);
    sessionStorage.removeItem(RESTAURANT_USER_KEY);
    return null;
  }
};

function AppContent() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(getStoredRestaurantUser);
  const [managerPermissions, setManagerPermissions] = useState(initialManagerPermissions);
  const location = useLocation();
  const navigate = useNavigate();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const showPublicLayout = !isAdminRoute && location.pathname !== '/super-admin';
  const resolvedUser = currentUser || getStoredRestaurantUser();

  useEffect(() => {
    if (!resolvedUser || !getRestaurantToken()) return undefined;
    let stopped = false;
    let abortController;
    let retryTimer;
    let retryDelay = 1000;
    const connect = async () => {
      retryTimer = null;
      abortController = new AbortController();
      try {
        const base = (api.defaults.baseURL || '').replace(/\/$/, '');
        const response = await fetch(`${base}/events`, {
          headers: { Authorization: `Bearer ${getRestaurantToken()}`, Accept: 'text/event-stream' },
          signal: abortController.signal,
        });
        if (!response.ok || !response.body) throw new Error('Realtime stream unavailable');
        retryDelay = 1000;
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (!stopped) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const messages = buffer.split('\n\n');
          buffer = messages.pop() || '';
          for (const message of messages) {
            const data = message.split('\n').find((line) => line.startsWith('data:'))?.slice(5).trim();
            if (!data) continue;
            try { window.dispatchEvent(new CustomEvent('pos:refresh', { detail: JSON.parse(data) })); } catch { /* ignore malformed event */ }
          }
        }
      } catch (error) {
        if (error.name !== 'AbortError' && !stopped) retryTimer = window.setTimeout(connect, retryDelay);
        retryDelay = Math.min(30000, retryDelay * 2);
      }
      if (!stopped && !retryTimer) retryTimer = window.setTimeout(connect, retryDelay);
    };
    connect();
    return () => {
      stopped = true;
      abortController?.abort();
      window.clearTimeout(retryTimer);
    };
  }, [resolvedUser]);

  const handleLogin = (user) => {
    const savedUser = JSON.stringify(user);
    localStorage.setItem(RESTAURANT_USER_KEY, savedUser);
    sessionStorage.setItem(RESTAURANT_USER_KEY, savedUser);
    setCurrentUser(user);
    setIsLoginOpen(false);
    navigate('/admin');
  };

  const handleLogout = () => {
    localStorage.removeItem(RESTAURANT_TOKEN_KEY);
    localStorage.removeItem(LEGACY_RESTAURANT_TOKEN_KEY);
    localStorage.removeItem(RESTAURANT_USER_KEY);
    sessionStorage.removeItem(RESTAURANT_USER_KEY);
    setCurrentUser(null);
    setIsLoginOpen(false);
    navigate('/');
  };

  const handleUserUpdate = (user) => {
    if (!user) return;

    const savedUser = JSON.stringify(user);
    localStorage.setItem(RESTAURANT_USER_KEY, savedUser);
    sessionStorage.setItem(RESTAURANT_USER_KEY, savedUser);
    setCurrentUser(user);
  };

  return (
    <div className="min-h-screen font-sans antialiased text-gray-800">
      {showPublicLayout && <Navbar onLoginClick={() => setIsLoginOpen(true)} />}
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/services" element={<Services />} />
          <Route path="/super-admin" element={<Suspense fallback={<p className="p-8 text-center text-sm text-stone-500">Loading admin panel...</p>}><SuperAdmin /></Suspense>} />
          <Route
            path="/admin"
            element={
              <Suspense fallback={<p className="p-8 text-center text-sm text-stone-500">Loading restaurant workspace...</p>}><AdminPanel
                user={resolvedUser}
                onLogout={handleLogout}
                onUserUpdate={handleUserUpdate}
                managerPermissions={managerPermissions}
                onManagerPermissionsChange={setManagerPermissions}
              /></Suspense>
            }
          />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      {showPublicLayout && <Footer />}
      {isLoginOpen && (
        <LoginModal
          isOpen={isLoginOpen}
          onClose={() => setIsLoginOpen(false)}
          onLogin={handleLogin}
        />
      )}
      <ConfirmationDialog />
    </div>
  );
}

function App() {
  return (
    <PosProvider><BrowserRouter>
      <AppContent />
    </BrowserRouter></PosProvider>
  );
}

export default App;
