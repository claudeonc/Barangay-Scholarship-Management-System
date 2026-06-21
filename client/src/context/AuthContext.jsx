import { createContext, useState, useEffect, useContext, useRef } from 'react';
import client from '../api/client';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const logoutTimerRef = useRef(null);

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  // Idle Timeout Logic
  const resetLogoutTimer = () => {
    if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    // 30 minutes = 1800000 ms
    logoutTimerRef.current = setTimeout(() => {
      logout();
      // Dispatch an event to optionally show a toast later
      window.dispatchEvent(new CustomEvent('session-timeout'));
    }, 1800000);
  };

  useEffect(() => {
    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart'];
    
    const handleActivity = () => {
      if (user) {
        resetLogoutTimer();
      }
    };

    if (user) {
      resetLogoutTimer();
      events.forEach(event => window.addEventListener(event, handleActivity));
    } else {
      if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    }

    return () => {
      if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
      events.forEach(event => window.removeEventListener(event, handleActivity));
    };
  }, [user]);

  useEffect(() => {
    // Check if user is logged in
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await client.get('/auth/me');
          setUser(res.data);
        } catch (error) {
          console.error("Token invalid or expired");
          localStorage.removeItem('token');
        }
      }
      setLoading(false);
    };

    checkAuth();

    // Listen for global auth errors
    const handleAuthError = () => {
      setUser(null);
    };
    window.addEventListener('auth-error', handleAuthError);
    return () => window.removeEventListener('auth-error', handleAuthError);
  }, []);

  const login = async (email, password) => {
    const res = await client.post('/auth/login', { email, password });
    localStorage.setItem('token', res.data.token);
    setUser({ id: res.data.id, email: res.data.email, role: res.data.role });
    return res.data;
  };

  const register = async (userData) => {
    const res = await client.post('/auth/register', userData);
    localStorage.setItem('token', res.data.token);
    setUser({ id: res.data.id, email: res.data.email, role: res.data.role });
    return res.data;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
