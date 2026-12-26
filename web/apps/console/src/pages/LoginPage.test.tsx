import { afterEach, beforeEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AuthProvider } from '../auth/AuthProvider';
import { setCsrfToken } from '../lib/auth';
import '../i18n';
import LoginPage from './LoginPage';

function renderLoginPage() {
  render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/change-password" element={<div>CHANGE_PASSWORD_LANDING</div>} />
          <Route path="/" element={<div>ROOT_LANDING</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

function fillAndSubmit(username: string, password: string) {
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: username } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

function okBody(mustChangePassword: boolean): string {
  return JSON.stringify({
    user: {
      id: 1,
      username: 'alice',
      role: 'user',
      status: 'active',
      must_change_password: mustChangePassword,
    },
    csrf_token: 'tok-abc',
  });
}

/**
 * Routes the fetch mock the way the app talks to the backend: the AuthProvider
 * bootstrap GET /auth/me has no session, and POST /auth/login answers through
 * the provided responder.
 */
function stubAuthRoutes(
  loginResponse?: () => Response | Promise<Response>,
): ReturnType<typeof vi.fn> {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    const method = (init?.method ?? 'GET').toUpperCase();
    if (method === 'GET' && path === '/api/v1/auth/me') {
      return new Response(JSON.stringify({ code: 'SESSION_EXPIRED', message: 'no session' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (method === 'POST' && path === '/api/v1/auth/login') {
      if (loginResponse === undefined) {
        throw new Error('unexpected login call');
      }
      return loginResponse();
    }
    throw new Error(`unexpected fetch: ${method} ${path}`);
  });
}

describe('LoginPage', () => {
  const originalFetch = globalThis.fetch;

  beforeAll(() => {
    // antd's responsive observer requires matchMedia, which jsdom lacks.
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  });

  beforeEach(() => {
    setCsrfToken(null);
    globalThis.fetch = (async () => {
      throw new Error('unexpected fetch call');
    }) as typeof fetch;
  });

  afterEach(() => {
    cleanup();
    setCsrfToken(null);
    globalThis.fetch = originalFetch;
  });

  it('renders the username and password fields with a submit button', async () => {
    renderLoginPage();

    await screen.findByText('Sign in to Console');
    screen.getByLabelText('Username');
    screen.getByLabelText('Password');
    screen.getByRole('button', { name: 'Sign in' });
  });

  it('validates empty fields locally without calling the API', async () => {
    const fetchMock = stubAuthRoutes();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    renderLoginPage();

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Username is required')).toBeTruthy();
    expect(await screen.findByText('Password is required')).toBeTruthy();
    const loginCalls = fetchMock.mock.calls.filter(
      ([input]) => String(input) === '/api/v1/auth/login',
    );
    expect(loginCalls).toHaveLength(0);
  });

  it('POSTs /api/v1/auth/login with the JSON credentials on valid submit', async () => {
    const fetchMock = stubAuthRoutes(() => new Response(okBody(false), { status: 200 }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    renderLoginPage();

    fillAndSubmit('alice', 'secret');

    await waitFor(() => {
      expect(
        fetchMock.mock.calls.some(([input]) => String(input) === '/api/v1/auth/login'),
      ).toBe(true);
    });
    const loginCall = fetchMock.mock.calls.find(
      ([input]) => String(input) === '/api/v1/auth/login',
    );
    expect(loginCall).toBeDefined();
    const [input, init] = loginCall as [RequestInfo | URL, RequestInit];
    expect(String(input)).toBe('/api/v1/auth/login');
    expect(init).toMatchObject({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    expect(JSON.parse(String(init?.body))).toEqual({ username: 'alice', password: 'secret' });
  });

  it('redirects to /change-password when must_change_password is true', async () => {
    globalThis.fetch = stubAuthRoutes(() => new Response(okBody(true), { status: 200 })) as unknown as typeof fetch;
    renderLoginPage();

    fillAndSubmit('alice', 'secret');

    await screen.findByText('CHANGE_PASSWORD_LANDING');
  });

  it('redirects to / when must_change_password is false', async () => {
    globalThis.fetch = stubAuthRoutes(() => new Response(okBody(false), { status: 200 })) as unknown as typeof fetch;
    renderLoginPage();

    fillAndSubmit('alice', 'secret');

    await screen.findByText('ROOT_LANDING');
  });

  it.each([
    ['INVALID_CREDENTIALS', 401, 'Incorrect username or password'],
    ['ACCOUNT_PENDING', 403, 'Account is pending approval by a security administrator'],
    ['ACCOUNT_DISABLED', 403, 'Account is disabled, contact the administrator'],
    ['ACCOUNT_LOCKED', 403, 'Too many failed login attempts, account locked for 15 minutes'],
    ['VALIDATION_ERROR', 400, 'The submitted information is invalid, please check and try again'],
    // RATE_LIMITED renders the live countdown copy instead of the static one.
    ['RATE_LIMITED', 429, /try again in 60s/],
  ])('shows the mapped copy for the %s error', async (code, status, copy) => {
    globalThis.fetch = stubAuthRoutes(
      () =>
        new Response(JSON.stringify({ code, message: 'server message' }), {
          status,
        }),
    ) as unknown as typeof fetch;
    renderLoginPage();

    fillAndSubmit('alice', 'secret');

    await screen.findByText(copy);
  });

  it('spins the submit button while the login request is pending', async () => {
    let resolveLogin!: (response: Response) => void;
    const gate = new Promise<Response>((resolve) => {
      resolveLogin = resolve;
    });
    globalThis.fetch = stubAuthRoutes(() => gate) as unknown as typeof fetch;
    renderLoginPage();

    fillAndSubmit('alice', 'secret');

    // antd Button `loading` swaps in the LoadingOutlined spin (its loading
    // icon slot) for the whole in-flight window.
    const button = (await screen.findByRole('button', { name: 'Sign in' })) as HTMLButtonElement;
    await waitFor(() => {
      expect(button.className).toContain('ant-btn-loading');
    });
    expect(button.querySelector('.ant-btn-loading-icon')).not.toBeNull();

    resolveLogin(new Response(okBody(false), { status: 200 }));
    await screen.findByText('ROOT_LANDING');
  });

  it('shakes the error alert on invalid credentials', async () => {
    globalThis.fetch = stubAuthRoutes(
      () =>
        new Response(JSON.stringify({ code: 'INVALID_CREDENTIALS', message: 'server message' }), {
          status: 401,
        }),
    ) as unknown as typeof fetch;
    renderLoginPage();

    fillAndSubmit('alice', 'secret');

    const copy = await screen.findByText('Incorrect username or password');
    expect(copy.closest('.login-error-shake')).not.toBeNull();
  });

  it('does not shake for a network error', async () => {
    globalThis.fetch = stubAuthRoutes(() => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    renderLoginPage();

    fillAndSubmit('alice', 'secret');

    const copy = await screen.findByText('Network error, please try again later');
    expect(copy.closest('.login-error-shake')).toBeNull();
  });

  it('shows a retry countdown and disables resubmission when rate limited', async () => {
    globalThis.fetch = stubAuthRoutes(
      () =>
        new Response(JSON.stringify({ code: 'RATE_LIMITED', message: 'rate limited' }), {
          status: 429,
        }),
    ) as unknown as typeof fetch;
    renderLoginPage();

    fillAndSubmit('alice', 'secret');

    await screen.findByText(/try again in 60s/);
    // T4 (#51, spec §4.8): the 429 countdown digits ride `.tnum` so the
    // per-second tick never shifts the line horizontally.
    const countdown = screen.getByText(/try again in 60s/);
    expect(countdown.closest('.tnum')).not.toBeNull();
    const button = screen.getByRole('button', { name: 'Sign in' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it('shows the network error copy when the request cannot reach the server', async () => {
    globalThis.fetch = stubAuthRoutes(() => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    renderLoginPage();

    fillAndSubmit('alice', 'secret');

    await screen.findByText('Network error, please try again later');
  });
});
