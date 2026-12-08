import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import GuestRoute from './components/GuestRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import { isDemoMode } from './api/axios';

function DemoBanner() {
  if (!isDemoMode) return null;
  return (
    <div className="bg-amber-500 px-4 py-2 text-center text-xs font-medium text-amber-950 sm:text-sm">
      <span className="font-semibold">Demo Mode:</span> Combined frontend + simulated Laravel Sanctum API running in-browser.
      Set <code className="rounded bg-amber-400/50 px-1 py-0.5">VITE_DEMO_MODE=false</code> and point{' '}
      <code className="rounded bg-amber-400/50 px-1 py-0.5">VITE_API_BASE_URL</code> to your backend for real API integration.
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col">
          <DemoBanner />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route
                path="/login"
                element={
                  <GuestRoute>
                    <LoginPage />
                  </GuestRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <GuestRoute>
                    <RegisterPage />
                  </GuestRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
