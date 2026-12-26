import { test as base, expect } from '@playwright/test';
import type { Page, Route } from '@playwright/test';

import { COLOR_SCHEME_STORAGE_KEY } from '../src/theme/colorScheme';

/**
 * Shared E2E harness for the console (#33, spec #32 Testing Decisions):
 * every test runs against the production build served by `vite preview`
 * (see webServer in playwright.config.ts) and stubs the auth API at the
 * network layer, so no real apiserver is involved.
 */

/** Response template for one /api/v1/auth/* endpoint. */
export type AuthReply = {
  status?: number;
  body?: unknown;
  /** Extra response headers (e.g. Retry-After on a 429). */
  headers?: Record<string, string>;
  /** Hold the response this long before answering (loading-state tests). */
  delayMs?: number;
};

/**
 * Per-endpoint overrides. Endpoints left unmocked fall back to
 * contract-faithful defaults (see DEFAULT_REPLIES below).
 */
export type AuthMocks = Partial<Record<'me' | 'login' | 'password' | 'logout', AuthReply>>;

/** The two color schemes the theme suite sweeps. */
export type Scheme = 'dark' | 'light';

/**
 * A signed-in /auth/me response for an active user (no forced password
 * change). Pass displayName to exercise the shell avatar's display_name
 * derivation (#36); the current backend contract omits the field.
 */
export function signedInMe(username = 'sysadmin', displayName?: string): AuthReply {
  return {
    status: 200,
    body: {
      user: {
        id: 1,
        username,
        ...(displayName !== undefined ? { display_name: displayName } : {}),
        role: 'sysadmin',
        status: 'active',
        must_change_password: false,
      },
      csrf_token: 'e2e-csrf-token',
    },
  };
}

/**
 * A signed-in /auth/me response for a user flagged `must_change_password`:
 * the route guard lands them on /change-password. One source for the three
 * specs that exercise the forced-change surface.
 */
export function forcedChangeMe(username = 'sysadmin'): AuthReply {
  return {
    status: 200,
    body: {
      user: {
        id: 1,
        username,
        role: 'sysadmin',
        status: 'active',
        must_change_password: true,
      },
      csrf_token: 'e2e-csrf-token',
    },
  };
}

const DEFAULT_REPLIES: Record<string, AuthReply> = {
  me: { status: 401, body: { code: 'SESSION_EXPIRED', message: 'no session' } },
  login: {
    status: 401,
    body: { code: 'INVALID_CREDENTIALS', message: 'incorrect username or password' },
  },
  password: {
    status: 400,
    body: {
      code: 'VALIDATION_ERROR',
      message: 'validation failed',
      errors: [{ field: 'new_password', message: 'does not satisfy the password policy' }],
    },
  },
  logout: { status: 204 },
};

async function fulfillReply(route: Route, reply: AuthReply): Promise<void> {
  if (reply.delayMs !== undefined) {
    await new Promise((resolve) => setTimeout(resolve, reply.delayMs));
  }
  const status = reply.status ?? 200;
  if (reply.body === undefined) {
    await route.fulfill({ status, headers: reply.headers, body: '' });
    return;
  }
  await route.fulfill({
    status,
    headers: reply.headers,
    contentType: 'application/json',
    body: JSON.stringify(reply.body),
  });
}

/**
 * Intercept every /api/v1/auth/* request and answer from `mocks`. The mocks
 * object is read at request time, so tests may reconfigure it mid-flight
 * (e.g. sign in after exercising the logged-out state).
 */
export async function mockAuthApi(page: Page, mocks: AuthMocks): Promise<void> {
  await page.route('**/api/v1/auth/**', (route) => {
    const endpoint = new URL(route.request().url()).pathname.replace('/api/v1/auth/', '');
    const reply =
      mocks[endpoint as keyof AuthMocks] ??
      DEFAULT_REPLIES[endpoint] ?? {
        status: 404,
        body: { code: 'NOT_FOUND', message: `unmocked auth endpoint: ${endpoint}` },
      };
    return fulfillReply(route, reply);
  });
}

/**
 * Computed surface colors per scheme, canonicalized to the browser's
 * `rgb(r, g, b)` serialization (spaces after commas). The theme specs
 * assert against these instead of re-declaring constant maps.
 */
export const schemeSurfaceColor: Record<Scheme, Record<string, string>> = {
  dark: {
    shell: 'rgb(13, 17, 23)', // #0D1117 colorBgBase
    layout: 'rgb(21, 26, 35)', // #151A23 colorBgLayout
    card: 'rgb(29, 36, 50)', // #1D2432 colorBgContainer
    elevated: 'rgb(37, 46, 64)', // #252E40 colorBgElevated
  },
  light: {
    shell: 'rgb(255, 255, 255)', // #FFFFFF colorBgBase
    layout: 'rgb(243, 245, 249)', // #F3F5F9 colorBgLayout
    card: 'rgb(255, 255, 255)', // colorBgContainer
    elevated: 'rgb(255, 255, 255)', // colorBgElevated
  },
};

/**
 * Persist the given color scheme before any app code runs: registers an init
 * script that writes the storage key on the next navigation. Call it BEFORE
 * page.goto — the script does nothing on the current document. Both the key
 * and the value travel as arguments: the script body is serialized to the
 * browser, so page-side closures over Node imports don't exist there.
 */
export async function useScheme(page: Page, scheme: Scheme): Promise<void> {
  await page.addInitScript(
    ({ key, next }) => {
      localStorage.setItem(key, next);
    },
    { key: COLOR_SCHEME_STORAGE_KEY, next: scheme },
  );
}

type ConsoleFixtures = {
  /** Per-test overrides for the auth API stubs (see mockAuthApi). */
  authMocks: AuthMocks;
};

export const test = base.extend<ConsoleFixtures>({
  // A factory (not the shared `{}` literal) so every test gets its own mocks
  // object — a constant default would leak per-test overrides across specs
  // running on the same worker. Playwright requires the object-destructuring
  // first argument (plain `({})` trips no-empty-pattern), so we destructure
  // the context fixture and void it to keep both tools happy.
  authMocks: [
    async ({ context: _context }, use) => {
      void _context;
      await use({});
    },
    { option: true },
  ],
  // The network layer is the API boundary: every test gets the auth stubs.
  page: async ({ page, authMocks }, use) => {
    await mockAuthApi(page, authMocks);
    await use(page);
  },
});

export { expect };
