import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// T2 #49: the shell/login/change-password dual-theme skin. jsdom does not
// apply real stylesheets, so these tests assert on the colocated CSS files
// themselves (the "source of truth" the browser actually loads) plus the
// components that must NOT branch on colors in TSX. Contrast/math-critical
// values are cross-checked against the spec tables in theme.spec E2E, which
// reads computed styles in a real browser.

const here = dirname(fileURLToPath(import.meta.url));

/** Reads a colocated stylesheet the way the build inlines it (raw text). */
function cssOf(relative: string): string {
  return readFileSync(resolve(here, relative), 'utf8');
}

const shellCss = cssOf('./AppShell.css');
const loginCss = cssOf('../pages/LoginPage.css');
const changePwCss = cssOf('../pages/ChangePasswordPage.css');
const globalCss = cssOf('../styles/global.css');
const modalCss = cssOf('../features/auth/ChangePasswordModal.css');
const policyListCss = cssOf('../features/auth/PasswordPolicyList.css');

/** All whitespace collapsed, so rule lookups survive formatting changes. */
function flat(css: string): string {
  return css.replace(/\s+/g, ' ');
}

/** Comments stripped (rule lookups must never match prose). */
function code(css: string): string {
  return css.replace(/\/\*[^*]*\*\//g, '');
}

/** Full rule bodies (selector + block) whose selector mentions `needle`. */
function rulesFor(css: string, needle: string): string[] {
  return (code(css).match(/[^{}]+\{[^}]*\}/g) ?? []).filter((rule) =>
    rule.split('{')[0]!.includes(needle),
  );
}

describe('shell chrome surfaces (spec §3.1, ticket #49)', () => {
  it('skins header, sider and drawer with --shell-bg instead of the indigo primary', () => {
    const chromeRule = flat(
      shellCss.slice(
        shellCss.indexOf('.ant-layout-header.shell-chrome'),
        shellCss.indexOf('}', shellCss.indexOf('.ant-layout-header.shell-chrome')),
      ),
    );
    expect(chromeRule).toContain('background-color: var(--shell-bg)');
    expect(chromeRule).not.toContain('--ant-color-primary');

    const drawerRule = flat(
      shellCss.slice(
        shellCss.indexOf('.shell-drawer div.ant-drawer-content'),
        shellCss.indexOf('}', shellCss.indexOf('.shell-drawer div.ant-drawer-content')),
      ),
    );
    expect(drawerRule).toContain('background-color: var(--shell-bg)');
    expect(drawerRule).not.toContain('--ant-color-primary');
  });

  it('draws full-length hairlines on the header bottom and sider right edges', () => {
    const flatCss = flat(shellCss);
    expect(flatCss).toMatch(
      /\.ant-layout-header\.shell-chrome\s*,\s*\.ant-layout-sider\.shell-chrome\s*\{[^}]*border-bottom:\s*1px solid var\(--ant-color-border-secondary\)/,
    );
    expect(flatCss).toMatch(
      /\.ant-layout-sider\.shell-chrome\s*\{[^}]*border-right:\s*1px solid var\(--ant-color-border-secondary\)/,
    );
  });

  it('removes the menu half border so the sider hairline owns the separation', () => {
    const flatCss = flat(shellCss);
    // The rule must out-rank antd's `.ant-menu.ant-menu-root.ant-menu-inline`.
    expect(flatCss).toMatch(
      /\.shell-chrome \.ant-menu\.ant-menu-root\.ant-menu-inline \{ border-inline-end: none; \}/,
    );
  });

  it('keeps the inner layout surface on colorBgLayout (content area level)', () => {
    const flatCss = flat(shellCss);
    expect(flatCss).toMatch(
      /\.ant-layout[^{]*\{[^}]*background:\s*var\(--ant-color-bg-layout\)/,
    );
  });
});

describe('shell menu override scoping (spec §3.2b / §4.5)', () => {
  it('has no unscoped global .ant-menu-item-* rules that could pollute the user dropdown', () => {
    for (const rule of shellCss.split('}')) {
      const selector = rule.split('{')[0] ?? '';
      if (selector.includes('.ant-menu-item')) {
        // Every menu-item rule must be scoped under .shell-chrome.
        expect(selector.trim()).toMatch(/\.shell-chrome/);
      }
    }
  });
});

describe('shell avatar mapping (spec §3.3)', () => {
  it('replaces the old shell-ink avatar with the dual-theme indigo-fog mapping', () => {
    const flatCss = flat(shellCss);
    // Base rule keeps the geometry; the per-scheme rules carry the colors.
    expect(flatCss).toContain('html[data-color-scheme=\'dark\'] .shell-user-button .shell-avatar');
    expect(flatCss).toContain('background-color: rgba(47, 84, 235, 0.34)');
    expect(flatCss).toContain('color: #d6e0ff');
    expect(flatCss).toContain('html[data-color-scheme=\'light\'] .shell-user-button .shell-avatar');
    expect(flatCss).toContain('background-color: #eef2ff');
    expect(flatCss).toContain('color: #2f54eb');
    // The old single-surface rule is gone (no avatar colored with shell ink).
    for (const rule of rulesFor(shellCss, '.shell-avatar')) {
      expect(rule).not.toMatch(/background-color:\s*var\(--shell-ink\)/);
      expect(rule).not.toMatch(/color:\s*var\(--ant-color-primary\)/);
    }
    expect(flatCss).toContain('.shell-user-button .shell-avatar { font-weight: 600');
  });
});

describe('shell focus-visible outlines (spec §4.1 a11y row, ticket #49)', () => {
  it('gives chrome icon/user buttons a 2px scheme-aware outline', () => {
    const flatCss = flat(shellCss);
    const darkOutline = flatCss.match(
      /html\[data-color-scheme='dark'\][^{]*\.shell-(icon|user)-button:focus-visible[^{]*\{[^}]*\}/g,
    );
    expect(darkOutline).not.toBeNull();
    expect(flatCss).toContain('outline: 2px solid #2dd4bf');
    // Light scheme outline comes from the primary family, not shell-ink.
    const lightOutline = flatCss.match(
      /html\[data-color-scheme='light'\][^{]*\.shell-(icon|user)-button:focus-visible[^{]*\{[^}]*outline[^}]*\}/g,
    );
    expect(lightOutline).not.toBeNull();
    const lightBlock = lightOutline!.join(' ');
    expect(lightBlock).not.toContain('var(--shell-ink)');
  });
});

describe('mobile drawer chrome details (spec §4.7)', () => {
  it('keeps header hairline on --shell-hairline, close button on --shell-ink', () => {
    const flatCss = flat(shellCss);
    expect(flatCss).toMatch(
      /\.shell-drawer div\.ant-drawer-header[^{]*\{[^}]*border-bottom:\s*1px solid var\(--shell-hairline\)/,
    );
    expect(flatCss).toMatch(
      /\.shell-drawer button\.ant-drawer-close[^{]*\{[^}]*color:\s*var\(--shell-ink\)/,
    );
  });

  it('contains overscroll inside the drawer so the page behind never scrolls', () => {
    expect(flat(shellCss)).toMatch(
      /\.shell-drawer div\.ant-drawer-body[^{]*\{[^}]*overscroll-behavior:\s*contain/,
    );
  });
});

describe('signature gradient (spec §5.2) — the only two gradient sites', () => {
  const GRADIENT_SITES = 2;

  it('applies the dark gradient to exactly the shell brand and login brand titles', () => {
    const flatShell = flat(shellCss);
    const darkBlock = flatShell.match(
      /html\[data-color-scheme='dark'\][^{]*\.shell-header \.shell-brand[^{]*\{[^}]*\}/,
    );
    expect(darkBlock).not.toBeNull();
    expect(darkBlock![0]).toContain('linear-gradient(90deg, #8fa8ff 0%, #2dd4bf 100%)');
    expect(darkBlock![0]).toContain('-webkit-background-clip: text');
    expect(darkBlock![0]).toContain('color: transparent');
    expect(darkBlock![0]).toContain('-webkit-text-fill-color: transparent');
  });

  it('applies the light gradient with the dark teal right end', () => {
    const flatLogin = flat(loginCss);
    const lightBlock = flatLogin.match(
      /html\[data-color-scheme='light'\][^{]*\.login-brand \.login-brand-title[^{]*\{[^}]*\}/,
    );
    expect(lightBlock).not.toBeNull();
    expect(lightBlock![0]).toContain('linear-gradient(90deg, #2f54eb 0%, #0e7c86 100%)');
    expect(lightBlock![0]).toContain('-webkit-text-fill-color: transparent');
  });

  it('exists in exactly two gradient declarations per scheme (no gradient creep)', () => {
    // Count the actual gradient declarations (comments stripped), not raw
    // selector matches — one rule may carry two selectors (the two sites).
    for (const scheme of ['dark', 'light'] as const) {
      let gradientDeclarations = 0;
      for (const css of [shellCss, loginCss, changePwCss, modalCss, globalCss]) {
        const withoutComments = css.replace(/\/\*[^*]*\*\//g, '');
        gradientDeclarations += [
          ...withoutComments.matchAll(
            new RegExp(
              `html\\[data-color-scheme='${scheme}'\\][^{]*\\{[^}]*background-image:\\s*linear-gradient`,
              'g',
            ),
          ),
        ].length;
      }
      expect(gradientDeclarations).toBe(GRADIENT_SITES);
    }
  });

  it('never ships text-shadow, glow or animation on the brand titles', () => {
    for (const css of [shellCss, loginCss]) {
      expect(flat(code(css))).not.toContain('text-shadow');
      // The shake lives on the error wrapper, never on a brand title.
      for (const rule of rulesFor(css, 'brand')) {
        expect(rule).not.toMatch(/animation\s*:/);
      }
    }
  });

  it('drops the old login brand primary-color text rule in favor of the gradient', () => {
    const flatLogin = flat(loginCss);
    const titleRule = flatLogin.slice(
      flatLogin.indexOf('.login-brand-title {'),
      flatLogin.indexOf('}', flatLogin.indexOf('.login-brand-title {')),
    );
    expect(titleRule).not.toContain('color: var(--ant-color-primary');
  });
});

describe('login card treatment (spec §2.7 / §6.1 login row)', () => {
  it('adds the 1px secondary border and the per-scheme light shadow', () => {
    const flatLogin = flat(loginCss);
    const cardRule = flatLogin.slice(
      flatLogin.indexOf('.login-card {'),
      flatLogin.indexOf('}', flatLogin.indexOf('.login-card {')),
    );
    expect(cardRule).toContain('border: 1px solid var(--ant-color-border-secondary)');
    expect(cardRule).toContain('background: var(--ant-color-bg-container)');
    expect(cardRule).not.toMatch(/#[0-9a-fA-F]{6}\s*[,;]/);
    // Shadows live in per-scheme rules next to the base card rule.
    expect(flatLogin).toMatch(
      /html\[data-color-scheme='dark'\] \.login-card \{[^}]*box-shadow:\s*0 1px 2px rgba\(0, 0, 0, 0\.5\)/,
    );
    expect(cardRule).toContain('box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05)');
  });

  it('pins the login tagline to colorTextSecondary (tertiary-ink fix §4.2)', () => {
    const flatLogin = flat(loginCss);
    expect(flatLogin).toMatch(
      /\.login-brand-tagline[^{]*\{[^}]*color:\s*var\(--ant-color-text-secondary\)/,
    );
  });

  it('keeps the shake as a functional feedback animation (≤0.4s, transform only)', () => {
    const flatLogin = flat(loginCss);
    expect(flatLogin).toMatch(/login-error-shake\s+0\.4s ease-in-out/);
    expect(flatLogin).not.toMatch(/transition:\s*all/);
    for (const css of [shellCss, loginCss, changePwCss, modalCss, globalCss]) {
      expect(flat(css)).not.toMatch(/transition:\s*all/);
      const durations = [...flat(css).matchAll(/(?:transition|animation)(?:-duration)?:\s*([^;]+);/g)].map(
        (m) => m[1],
      );
      for (const value of durations) {
        const seconds = [...value.matchAll(/([\d.]+)s/g)].map((m) => Number.parseFloat(m[1]));
        for (const s of seconds) {
          // The shake (0.4s) is the sanctioned functional exception (§4.17).
          expect(s <= 0.2 || (css === loginCss && s === 0.4)).toBe(true);
        }
      }
    }
  });
});

describe('form error explainer AA fix (spec §4.8)', () => {
  it('overrides the field error text per scheme without touching global colorErrorText', () => {
    const flatGlobal = flat(globalCss);
    expect(flatGlobal).toMatch(
      /html\[data-color-scheme='dark'\] \.ant-form-item \.ant-form-item-explain-error \{ color: #ff7a8a; \}/,
    );
    expect(flatGlobal).toMatch(
      /html\[data-color-scheme='light'\] \.ant-form-item \.ant-form-item-explain-error \{ color: #cf1322; \}/,
    );
    expect(flatGlobal).not.toMatch(/--ant-color-error-text/);
  });

  it('pins the password policy list to colorTextSecondary', () => {
    // The rule lives in the shared component's colocated stylesheet (#49
    // review fix): both the modal and the page import it via the component.
    const flatPolicy = flat(policyListCss);
    expect(flatPolicy).toMatch(
      /\.password-policy-list[^{]*\{[^}]*color:\s*var\(--ant-color-text-secondary\)/,
    );
    // Neither surface stylesheet keeps its own copy anymore.
    expect(code(modalCss)).not.toContain('.password-policy-list');
    expect(code(changePwCss)).not.toContain('.password-policy-list');
  });
});

describe('change-password surfaces (spec §2.7 / §4.3 / §4.10)', () => {
  it('skins the standalone page card like the login card (border + light shadow)', () => {
    const flatPw = flat(changePwCss);
    const rule = flatPw.slice(
      flatPw.indexOf('.change-password-card.ant-card {'),
      flatPw.indexOf('}', flatPw.indexOf('.change-password-card.ant-card {')),
    );
    expect(rule).toContain('background: var(--ant-color-bg-container)');
    expect(rule).toContain('border: 1px solid var(--ant-color-border-secondary)');
    expect(rule).toContain('box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05)');
    expect(flatPw).toMatch(
      /html\[data-color-scheme='dark'\] \.change-password-card\.ant-card \{[^}]*box-shadow:\s*0 1px 2px rgba\(0, 0, 0, 0\.5\)/,
    );
  });

  it('gives the change-password modal an elevated face with a hairline border', () => {
    // The hairline is a global floating-layer rule (§2.7) so the logout
    // confirm modal and dropdowns get it too.
    const flatGlobal = flat(globalCss);
    expect(flatGlobal).toMatch(
      /\.ant-modal \.ant-modal-content \{ border: 1px solid var\(--ant-color-border-secondary\); \}/,
    );
    expect(flatGlobal).toMatch(
      /\.ant-dropdown \.ant-dropdown-menu \{ border: 1px solid var\(--ant-color-border-secondary\); \}/,
    );
  });
});

describe('motion rules (spec §4.17)', () => {
  it('scopes custom transitions to explicit properties with ≤0.2s ease-out', () => {
    const combined = flat(shellCss + loginCss + changePwCss + modalCss + globalCss);
    for (const m of combined.matchAll(/transition:\s*([^;}]+);/g)) {
      const value = m[1];
      expect(value).not.toContain('all');
      const seconds = [...value.matchAll(/([\d.]+)s/g)].map((s) => Number.parseFloat(s[1]));
      for (const s of seconds) {
        expect(s).toBeLessThanOrEqual(0.2);
      }
      if (/^\s*[\w-]+/.test(value)) {
        // Every custom transition declares ease-out (or uses an antd motion token).
        expect(value).toMatch(/ease-out|motionEaseOut|var\(--ant-motion/);
      }
    }
  });
});
