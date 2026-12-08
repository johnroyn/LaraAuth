import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

/**
 * Demo/Mock adapter: simulates the Laravel Sanctum API in-browser so the
 * full auth flow works without a running backend. Enabled when VITE_DEMO_MODE=true.
 * This combines frontend + backend behavior into a single working output.
 */
function createMockAdapter() {
  type MockUser = {
    id: number;
    name: string;
    email: string;
    password: string;
    created_at: string;
    updated_at: string;
  };

  const USERS_KEY = 'demo_users';
  const TOKENS_KEY = 'demo_tokens';

  const read = <T>(key: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  };
  const write = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));

  const jsonResponse = (config: InternalAxiosRequestConfig, status: number, data: any): AxiosResponse => ({
    data,
    status,
    statusText: status === 201 ? 'Created' : status === 200 ? 'OK' : status === 401 ? 'Unauthorized' : status === 422 ? 'Unprocessable Entity' : 'Error',
    headers: {},
    config,
  });

  const reject = (config: InternalAxiosRequestConfig, status: number, data: any) => {
    const response = jsonResponse(config, status, data);
    const error = new AxiosError(
      data?.message || 'Request failed',
      status === 401 ? 'ERR_BAD_REQUEST' : 'ERR_BAD_RESPONSE',
      config,
      undefined,
      response
    );
    return Promise.reject(error);
  };

  const publicUser = (u: MockUser) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    created_at: u.created_at,
    updated_at: u.updated_at,
  });

  const getBearerToken = (config: InternalAxiosRequestConfig): string | null => {
    const auth = (config.headers?.Authorization as string) || (config.headers as any)?.authorization || '';
    if (typeof auth === 'string' && auth.startsWith('Bearer ')) return auth.slice(7);
    return null;
  };

  return async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    // small delay for realism
    await new Promise((r) => setTimeout(r, 350));

    const url = (config.url || '').replace(config.baseURL || '', '');
    const method = (config.method || 'get').toLowerCase();
    let body: any = config.data;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    body = body || {};

    const users = read<MockUser[]>(USERS_KEY, []);
    const tokens = read<Record<string, number>>(TOKENS_KEY, {}); // token -> userId

    // POST /api/register
    if (method === 'post' && url.includes('/api/register')) {
      const errors: Record<string, string[]> = {};
      const name = (body.name || '').trim();
      const email = (body.email || '').trim().toLowerCase();
      const password = body.password || '';
      const password_confirmation = body.password_confirmation || '';

      if (!name) errors.name = ['Full name is required.'];
      else if (name.length > 255) errors.name = ['The name field must not be greater than 255 characters.'];
      if (!email) errors.email = ['Email address is required.'];
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = ['Please provide a valid email address.'];
      else if (users.some((u) => u.email === email)) errors.email = ['This email address is already registered.'];
      if (!password) errors.password = ['Password is required.'];
      else if (password.length < 8) errors.password = ['Password must be at least 8 characters.'];
      else if (password !== password_confirmation) errors.password = ['Password confirmation does not match.'];

      if (Object.keys(errors).length > 0) {
        return reject(config, 422, { message: 'The given data was invalid.', errors });
      }

      const now = new Date().toISOString();
      const user: MockUser = {
        id: users.length ? Math.max(...users.map((u) => u.id)) + 1 : 1,
        name,
        email,
        password,
        created_at: now,
        updated_at: now,
      };
      users.push(user);
      write(USERS_KEY, users);

      const token = `demo_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      tokens[token] = user.id;
      write(TOKENS_KEY, tokens);

      return jsonResponse(config, 201, {
        message: 'Registration successful.',
        user: publicUser(user),
        token,
      });
    }

    // POST /api/login
    if (method === 'post' && url.includes('/api/login')) {
      const email = (body.email || '').trim().toLowerCase();
      const password = body.password || '';
      const user = users.find((u) => u.email === email && u.password === password);
      if (!user) {
        return reject(config, 401, { message: 'Invalid credentials' });
      }
      // Revoke old tokens for this user (clean session), issue fresh token
      for (const t of Object.keys(tokens)) {
        if (tokens[t] === user.id) delete tokens[t];
      }
      const token = `demo_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
      tokens[token] = user.id;
      write(TOKENS_KEY, tokens);

      return jsonResponse(config, 200, {
        message: 'Login successful.',
        user: publicUser(user),
        token,
      });
    }

    // Authenticated routes
    if (url.includes('/api/user') || url.includes('/api/logout')) {
      const token = getBearerToken(config);
      const userId = token ? tokens[token] : null;
      const user = userId ? users.find((u) => u.id === userId) : null;
      if (!token || !user) {
        return reject(config, 401, { message: 'Unauthenticated.' });
      }

      // GET /api/user
      if (method === 'get' && url.includes('/api/user')) {
        return jsonResponse(config, 200, { user: publicUser(user) });
      }

      // POST /api/logout
      if (method === 'post' && url.includes('/api/logout')) {
        delete tokens[token];
        write(TOKENS_KEY, tokens);
        return jsonResponse(config, 200, { message: 'Logged out successfully' });
      }
    }

    return reject(config, 404, { message: 'Not found.' });
  };
}

if (DEMO_MODE) {
  api.defaults.adapter = createMockAdapter() as any;
  (window as any).__AUTH_DEMO_MODE__ = true;
}

// Attach Bearer token from localStorage on every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 Unauthorized globally: clear auth state and redirect to /login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadToken = localStorage.getItem('auth_token');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      // Avoid redirect loop if already on login or if it was a login attempt failing
      const isLoginRequest = error.config?.url?.includes('/api/login');
      if (hadToken && !isLoginRequest && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const isDemoMode = DEMO_MODE;
export default api;
