import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import { PosProvider } from './store/PosStore';
import LoginModal from './components/LoginModal';
import ConfirmationDialog from './components/ConfirmationDialog';
import Footer from './components/Footer';
import AdminPanel from './pages/admin/AdminPanel';
import About from './pages/About';
import Home from './pages/Home';
import Menu from './pages/Menu';
import NotFound from './pages/NotFound';
import SuperAdmin from './pages/admin/SuperAdmin';
import Services from './pages/Services';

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

function AppContent() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [managerPermissions, setManagerPermissions] = useState(initialManagerPermissions);
  const location = useLocation();
  const navigate = useNavigate();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const showPublicLayout = !isAdminRoute && location.pathname !== '/super-admin';

  const handleLogin = (user) => {
    setCurrentUser(user);
    setIsLoginOpen(false);
    navigate('/admin');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsLoginOpen(false);
    navigate('/');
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
          <Route path="/super-admin" element={<SuperAdmin />} />
          <Route
            path="/admin"
            element={
              <AdminPanel
                user={currentUser}
                onLogout={handleLogout}
                managerPermissions={managerPermissions}
                onManagerPermissionsChange={setManagerPermissions}
              />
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