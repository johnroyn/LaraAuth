import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

function formatDate(dateString?: string) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default function DashboardPage() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshStatus, setRefreshStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setRefreshStatus(null);
    try {
      // Explicit live API call to demonstrate protected endpoint communication
      const response = await api.get('/api/user');
      // Also update context state
      await refreshUser().catch(() => {
        // refreshUser already fetched; ignore secondary error
      });
      const name = response.data?.user?.name || user?.name || 'user';
      setRefreshStatus({
        type: 'success',
        message: `Session verified successfully. Profile data is up to date for ${name}.`,
      });
    } catch {
      setRefreshStatus({
        type: 'error',
        message: 'Failed to verify session. Please try signing in again.',
      });
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navigation Bar */}
      <nav className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <span className="text-lg font-semibold text-slate-900">Auth System</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-slate-600 sm:block">{user?.email}</span>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="mt-1 text-slate-600">
            Welcome back, <span className="font-medium text-slate-900">{user?.name}</span>.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Account Information Card */}
          <section className="lg:col-span-2">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="text-base font-semibold text-slate-900">Account Information</h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Your profile details fetched from the protected API.
                </p>
              </div>
              <div className="px-6 py-5">
                <dl className="divide-y divide-slate-100">
                  <div className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-3 sm:gap-4 sm:py-5">
                    <dt className="text-sm font-medium text-slate-500">Full Name</dt>
                    <dd className="text-sm font-medium text-slate-900 sm:col-span-2">
                      {user?.name || '—'}
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-3 sm:gap-4 sm:py-5">
                    <dt className="text-sm font-medium text-slate-500">Email Address</dt>
                    <dd className="text-sm text-slate-900 sm:col-span-2">{user?.email || '—'}</dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-3 sm:gap-4 sm:py-5">
                    <dt className="text-sm font-medium text-slate-500">Account ID</dt>
                    <dd className="text-sm text-slate-900 sm:col-span-2">
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                        #{user?.id ?? '—'}
                      </span>
                    </dd>
                  </div>
                  <div className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-3 sm:gap-4 sm:py-5">
                    <dt className="text-sm font-medium text-slate-500">Member Since</dt>
                    <dd className="text-sm text-slate-900 sm:col-span-2">
                      {formatDate(user?.created_at)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          {/* Session Actions */}
          <section className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">Session</h2>
              <p className="mt-1 text-sm text-slate-500">
                Verify your token and refresh profile data from <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">GET /api/user</code>.
              </p>
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="mt-4 flex w-full items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {refreshing ? (
                  <>
                    <svg className="mr-2 h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Verifying...
                  </>
                ) : (
                  'Verify Session / Refresh Profile'
                )}
              </button>

              {refreshStatus && (
                <div
                  className={`mt-4 rounded-lg border px-3 py-2.5 text-sm ${
                    refreshStatus.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                  role="status"
                >
                  {refreshStatus.message}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-6">
              <h3 className="text-sm font-semibold text-indigo-900">Protected Route</h3>
              <p className="mt-1 text-sm text-indigo-700">
                This page is guarded by <code className="rounded bg-indigo-100 px-1 py-0.5 text-xs">auth:sanctum</code> on the API and a client-side route guard. Your Bearer token is attached to every request automatically.
              </p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
