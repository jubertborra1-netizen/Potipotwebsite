import React, { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';

const AuthCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();
  const hasProcessed = useRef(false);
  const API_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const hash = location.hash;
    if (!hash || !hash.includes('session_id=')) {
      navigate('/dashboard');
      return;
    }

    const sessionId = hash.split('session_id=')[1]?.split('&')[0];
    if (!sessionId) {
      toast.error('Invalid authentication callback');
      navigate('/login');
      return;
    }

    const processAuth = async () => {
      try {
        const { data } = await axios.post(
          `${API_URL}/api/auth/google/session`,
          { session_id: sessionId },
          { withCredentials: true }
        );
        setUser(data);
        toast.success('Logged in successfully!');
        navigate('/dashboard', { replace: true, state: { user: data } });
      } catch (error) {
        console.error('Auth error:', error);
        toast.error('Authentication failed. Please try again.');
        navigate('/login');
      }
    };

    processAuth();
  }, [location, navigate, setUser, API_URL]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-amber-50">
      <div className="text-center">
        <div className="spinner mx-auto mb-4"></div>
        <p className="text-lg text-gray-600">Completing authentication...</p>
      </div>
    </div>
  );
};

export default AuthCallback;
