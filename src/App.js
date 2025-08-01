import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import LoginPage from './pages/loginPage';
import ViewPage from './pages/viewPage';
import HomePage from './pages/homePage';
import { supabase } from './supabase/supabaseClient';
import './index.css';

function AppWrapper() {
  return (
    <Router>
      <App />
    </Router>
  );
}

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [hasCheckedInitialAuth, setHasCheckedInitialAuth] = useState(false);

  useEffect(() => {
    if (!hasCheckedInitialAuth) {
      const checkSession = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          console.log('✅ Logged in:', session.user.email);
          if (location.pathname === '/login' || location.pathname === '/') {
            navigate('/home');
          }
        } else {
          if (location.pathname !== '/login') {
            navigate('/login');
          }
        }
        setLoading(false);
        setHasCheckedInitialAuth(true);
      };
      checkSession();
    }
  }, [navigate, location.pathname, hasCheckedInitialAuth]);

  if (loading) return <div>Loading...</div>;

  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/pdf/:filePath" element={<ViewPage />} />
    </Routes>
  );
}

export default AppWrapper;