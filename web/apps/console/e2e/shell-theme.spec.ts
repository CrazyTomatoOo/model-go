import { contrastRatio, effectiveTextContrast, parseColor } from '../src/theme/contrast';
import {
  expect,
  forcedChangeMe,
  schemeSurfaceColor,
  signedInMe,
  test,
  useScheme,
} from './fixtures';

// #49 T2: the shell / login / change-password dual-theme skin. Spec #44
// chapters 3/4/5.2 acceptance criteria, checked in a real browser via
// computed styles (jsdom cannot resolve the cascade). Runs against the
// production build with the auth API stubbed at the network layer.

const DARK = 'dark' as const;
const LIGHT = 'light' as const;

type Scheme = typeof DARK | typeof LIGHT;

const SHELL_BG: Record<Scheme, string> = {
  dark: schemeSurfaceColor.dark.shell,
  light: schemeSurfaceColor.light.shell,
};
const CONTENT_BG: Record<Scheme, string> = {
  dark: schemeSurfaceColor.dark.layout,
  light: schemeSurfaceColor.light.layout,
};
const MENU_SELECTED_BG: Record<Scheme, string> = {
  dark: 'rgb(43,74,203)',
  light: 'rgb(47,84,235)',
};

/** CSS custom property value resolved on the element. */
function cssVar(el: import('@playwright/test').Locator, name: string): Promise<string> {
  return el.evaluate((node, prop) => getComputedStyle(node).getPropertyValue(prop), name);
}

/** Normalizes computed colors the way assertions compare them: collapses
 * whitespace AND drops the space after commas, because the browser prints
 * `rgba(148, 163, 184, 0.12)` while CSS custom properties keep the compact
 * source form `rgba(148,163,184,0.12)`. */
function norm(value: string): string {
  return value
    .replace(/\s+/g, ' ')
    .replace(/,\s+/g, ',')
    .trim();
}

/**
 * Canonical rgb(r, g, b) form of any parseable color string: computed styles
 * serialize hex sources to `rgb(...)`, so raw var() tokens and computed
 * values only compare equal through the shared parse (see e2e fixtures'
 * schemeSurfaceColor for the same canonicalization at rest).
 */
function parseColorToRgb(value: string): string {
  const parsed = parseColor(value);
  if (parsed === null) {
    throw new Error(`unparseable color: ${value}`);
  }
  const { r, g, b, a } = parsed;
  return a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
}

async function bg(el: import('@playwright/test').Locator): Promise<string> {
  return norm(await el.evaluate((node) => getComputedStyle(node).backgroundColor));
}

async function color(el: import('@playwright/test').Locator): Promise<string> {
  return norm(await el.evaluate((node) => getComputedStyle(node).color));
}

/**
 * toHaveCSS with both sides run through norm(): the browser serializes
 * computed colors with spaces after commas while token sources stay compact,
 * so raw toHaveCSS comparisons depend on a formatting accident.
 */
async function toHaveCSSNorm(
  el: import('@playwright/test').Locator,
  prop: string,
  expected: string,
): Promise<void> {
  await expect
    .poll(
      async () =>
        norm(await el.evaluate((node, p) => getComputedStyle(node).getPropertyValue(p), prop)),
      { timeout: 5000 },
    )
    .toBe(norm(expected));
}


/** Simple synchronous helper value used to keep expectations honest. */
function ratioOf(foreground: string, backdrop: string): number {
  return contrastRatio(parseColor(foreground)!, parseColor(backdrop)!);
}

test.describe('shell surfaces (spec §3.1)', () => {
  for (const scheme of [DARK, LIGHT] as const) {
    test(`header, sider and content ladder in ${scheme}`, async ({ page, authMocks }) => {
      authMocks.me = signedInMe();
      await useScheme(page, scheme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/');

      await expect(page.locator('.ant-layout-header')).toBeVisible();
      await toHaveCSSNorm(page.locator('.ant-layout-header'), 'background-color',
        SHELL_BG[scheme],
      );
      await toHaveCSSNorm(page.locator('.ant-layout-sider'), 'background-color',
        SHELL_BG[scheme],
      );
      // The inner layout carries colorBgLayout; .shell-content (a <main>)
      // rides on it transparently.
      await toHaveCSSNorm(
        page.locator('.shell-content').locator('xpath=..'),
        'background-color',
        CONTENT_BG[scheme],
      );

      // Full-length hairlines: header bottom, sider right; no half border left
      // on the menu list.
      await toHaveCSSNorm(page.locator('.ant-layout-header'), 'border-bottom-width', '1px');
      await toHaveCSSNorm(page.locator('.ant-layout-sider'), 'border-right-width', '1px');
      await toHaveCSSNorm(
        page.locator('.shell-chrome .ant-menu.ant-menu-root.ant-menu-inline'),
        'border-inline-end-width',
        '0px',
      );
    });
  }

  for (const scheme of [DARK, LIGHT] as const) {
    test(`mobile drawer shares the shell face and contains overscroll in ${scheme}`, async ({
      page,
      authMocks,
    }) => {
      authMocks.me = signedInMe();
      await useScheme(page, scheme);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto('/');

      await page.getByRole('button', { name: '打开导航菜单' }).click();
      const drawer = page.locator('.ant-drawer-open');
      await expect(drawer).toBeVisible();

      await expect(bg(page.locator('.shell-drawer div.ant-drawer-content'))).resolves.toBe(
        norm(SHELL_BG[scheme]),
      );
      await expect(
        page
          .locator('.shell-drawer div.ant-drawer-body')
          .evaluate((el) => getComputedStyle(el).overscrollBehaviorY),
      ).resolves.toBe('contain');
      // Drawer header/actions separators ride the chrome hairline variable.
      // The computed border and the raw var() source serialize differently
      // (rgb() vs hex/compact rgba), so both sides go through parseColor →
      // canonical rgb before comparing.
      const { headerBorder, hairline } = await page
        .locator('.shell-drawer div.ant-drawer-header')
        .evaluate((el) => ({
          headerBorder: getComputedStyle(el).borderBottomColor,
          hairline: getComputedStyle(el).getPropertyValue('--shell-hairline'),
        }));
      expect(parseColorToRgb(headerBorder)).toBe(parseColorToRgb(hairline));
    });
  }
});

test.describe('shell menu tokens (spec §3.2b)', () => {
  for (const scheme of [DARK, LIGHT] as const) {
    test(`menu selection is solid primary with white text in ${scheme}`, async ({
      page,
      authMocks,
    }) => {
      authMocks.me = signedInMe();
      await useScheme(page, scheme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/');

      const selected = page.getByRole('menuitem', { name: '控制台' });
      await expect(selected).toBeVisible();
      await expect(bg(selected)).resolves.toBe(MENU_SELECTED_BG[scheme]);
      await expect(color(selected)).resolves.toBe('rgb(255,255,255)');
      // White text on the solid selection stays ≥4.5 (7.13 dark / 5.85 light).
      expect(ratioOf('rgb(255,255,255)', MENU_SELECTED_BG[scheme])).toBeGreaterThanOrEqual(4.5);

      // Normal item ink passes on the shell surface (7.75 dark / 5.57 light).
      const normal = page.getByRole('menuitem', { name: '修改密码' });
      await expect(normal).toBeVisible();
      const normalColor = await color(normal);
      const itemColor = norm(await cssVar(normal, '--shell-ink-dim'));
      expect(effectiveTextContrast(itemColor, SHELL_BG[scheme])).toBeGreaterThanOrEqual(4.5);
      // The computed item color must equal the scheme ink (no stale white
      // ink surviving the theme switch on a white shell).
      expect(normalColor).toBe(itemColor);
    });
  }

  test('switching theme re-skins the menu tokens immediately (no stale white ink)', async ({
    page,
    authMocks,
  }) => {
    authMocks.me = signedInMe();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    // Dark default: selected item solid derived indigo.
    const selected = page.getByRole('menuitem', { name: '控制台' });
    await toHaveCSSNorm(selected, 'background-color', MENU_SELECTED_BG.dark);

    // Toggle to light via the user menu first entry.
    await page.locator('.ant-layout-header .ant-avatar').click();
    await page.locator('.ant-dropdown-menu [role="menuitem"]').first().click();
    await toHaveCSSNorm(selected, 'background-color', MENU_SELECTED_BG.light);

    // And back.
    await page.locator('.ant-layout-header .ant-avatar').click();
    await page.locator('.ant-dropdown-menu [role="menuitem"]').first().click();
    await toHaveCSSNorm(selected, 'background-color', MENU_SELECTED_BG.dark);
  });
});

test.describe('language Segmented ink (spec §4.6, #49 T2 AC)', () => {
  for (const scheme of [DARK, LIGHT] as const) {
    test(`unselected and selected item text ≥4.5 on their faces in ${scheme}`, async ({
      page,
      authMocks,
    }) => {
      authMocks.me = signedInMe();
      await useScheme(page, scheme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/');

      // §4.6: Segmented ships no custom token or CSS override — antd's
      // defaults over brandThemeFor must pass. Read the real computed faces
      // (track bg = colorBgLayout, selected face = colorBgElevated).
      const track = page.locator('.shell-header .ant-segmented');
      await expect(track).toBeVisible();
      const trackBg = await track.evaluate((el) => getComputedStyle(el).backgroundColor);

      // Unselected item ink: labels inherit the root itemColor
      // (colorTextLabel = 0.65 secondary), measured against the track.
      const unselected = track.locator(
        '.ant-segmented-item:not(.ant-segmented-item-selected)',
      );
      await expect(unselected).toHaveCount(1);
      const unselectedColor = await color(unselected);
      expect(effectiveTextContrast(unselectedColor, trackBg)).toBeGreaterThanOrEqual(4.5);

      // Selected item ink (colorText) on its own elevated face
      // (10.26 dark / 16.56 light per the §4.6 table).
      const selected = track.locator('.ant-segmented-item-selected');
      await expect(selected).toHaveCount(1);
      const selectedColor = await color(selected);
      const selectedBg = await selected.evaluate(
        (el) => getComputedStyle(el).backgroundColor,
      );
      expect(effectiveTextContrast(selectedColor, selectedBg)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

test.describe('avatar + focus rings (spec §3.3 / §4.1)', () => {
  for (const scheme of [DARK, LIGHT] as const) {
    test(`avatar mapping and focus-visible outline in ${scheme}`, async ({ page, authMocks }) => {
      authMocks.me = signedInMe();
      await useScheme(page, scheme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/');

      const avatar = page.locator('.ant-layout-header .ant-avatar');
      await expect(avatar).toBeVisible();
      const avatarBg = await bg(avatar);
      const expected = scheme === DARK ? 'rgba(47,84,235,0.34)' : 'rgb(238,242,255)';
      expect(avatarBg).toBe(expected);

      // Composited avatar text ≥4.5 on its own fog face (§3.3).
      const avatarColor = await color(avatar);
      expect(
        effectiveTextContrast(avatarColor, scheme === DARK ? 'rgb(13,17,23)' : 'rgb(255,255,255)'),
      ).toBeGreaterThanOrEqual(4.5);

      // Keyboard focus: a visible 2px scheme-aware outline on chrome buttons.
      // Programmatic focus() keeps :focus-visible in Chromium, so the chrome
      // rule (not a Tab-order expedition) is what gets asserted.
      const userButton = page.locator('.shell-header .shell-user-button');
      await userButton.focus();
      await toHaveCSSNorm(userButton, 'outline-width', '2px');
      if (scheme === DARK) {
        await toHaveCSSNorm(userButton, 'outline-color', 'rgb(45, 212, 191)'); // #2DD4BF
      } else {
        await toHaveCSSNorm(userButton, 'outline-color', 'rgb(47, 84, 235)'); // #2F54EB
      }
    });
  }
});

test.describe('signature gradient (spec §5.2) — exactly two sites', () => {
  for (const scheme of [DARK, LIGHT] as const) {
    test(`both brand titles carry the ${scheme} gradient, nothing else does`, async ({
      page,
      authMocks,
    }) => {
      // /auth/me stays unauthenticated so /login actually renders the login
      // page; the shell brand is reached through the mocked login below.
      await useScheme(page, scheme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/login');

      // Chromium serializes the computed gradient without the 0%/100%
      // position keywords.
      const gradient: string =
        scheme === DARK
          ? 'linear-gradient(90deg, rgb(143, 168, 255), rgb(45, 212, 191))'
          : 'linear-gradient(90deg, rgb(47, 84, 235), rgb(14, 124, 134))';

      const brandTitle = page.locator('.login-brand .login-brand-title');
      await expect(brandTitle).toBeVisible();
      await toHaveCSSNorm(brandTitle, 'background-image', gradient);
      await toHaveCSSNorm(brandTitle, '-webkit-text-fill-color', 'rgba(0, 0, 0, 0)');

      // Log into the shell: the header brand is the second (and last) site.
      authMocks.me = signedInMe();
      authMocks.login = { status: 200, body: signedInMe().body };
      await page.getByLabel('用户名').fill('sysadmin');
      await page.getByLabel('密码').fill('pass-not-checked');
      await page.getByRole('button', { name: '登 录' }).click();
      const shellBrand = page.locator('.shell-header .shell-brand');
      await expect(shellBrand).toBeVisible();
      await toHaveCSSNorm(shellBrand, 'background-image', gradient);
      await toHaveCSSNorm(shellBrand, '-webkit-text-fill-color', 'rgba(0, 0, 0, 0)');

      // No other heading ever turns transparent (no gradient creep).
      const contentTitle = page.locator('.overview-header-title');
      await expect(contentTitle).toBeVisible();
      const fill = await contentTitle.evaluate((el) => getComputedStyle(el).webkitTextFillColor);
      expect(norm(fill)).not.toBe('rgba(0,0,0,0)');
      const shadow = await contentTitle.evaluate((el) => getComputedStyle(el).textShadow);
      expect(shadow).toBe('none');
    });
  }
});

test.describe('login page AA surface (spec §6.1 login row)', () => {
  for (const scheme of [DARK, LIGHT] as const) {
    test(`tagline, card and inputs meet contrast in ${scheme}`, async ({ page }) => {
      await useScheme(page, scheme);
      await page.goto('/login');

      // Tagline: colorTextSecondary, ≥4.5 (7.93 dark / 6.76 light per spec).
      const tagline = page.locator('.login-brand-tagline');
      await expect(tagline).toBeVisible();
      const taglineColor = await color(tagline);
      const pageBg = CONTENT_BG[scheme];
      expect(effectiveTextContrast(taglineColor, pageBg)).toBeGreaterThanOrEqual(4.5);

      // Card: token container + 1px secondary hairline; no white fallback.
      const card = page.locator('.login-card');
      await expect(card).toBeVisible();
      const expectedCard = scheme === DARK ? 'rgb(29, 36, 50)' : 'rgb(255, 255, 255)';
      await toHaveCSSNorm(card, 'background-color', expectedCard);
      await toHaveCSSNorm(card, 'border-top-width', '1px');

      // Inputs: dark embeds #151A23 and keeps ≥3:1 borders on the norm state.
      const input = page.getByLabel('用户名');
      if (scheme === DARK) {
        await toHaveCSSNorm(input, 'background-color', 'rgb(21, 26, 35)');
        const inputBg = await input.evaluate((el) => getComputedStyle(el).backgroundColor);
        const borderColor = await input.evaluate((el) => getComputedStyle(el).borderColor);
        // Border vs the embedded input background (non-text ≥3:1).
        expect(ratioOf(borderColor, inputBg)).toBeGreaterThanOrEqual(3);
      }

      // Primary submit: white text ≥4.5 in the rest state.
      const submit = page.getByRole('button', { name: '登 录' });
      const submitBg = await bg(submit);
      expect(effectiveTextContrast('rgb(255,255,255)', submitBg)).toBeGreaterThanOrEqual(4.5);
    });
  }

  test('hover and focus states keep the token-corrected colors (dark)', async ({ page }) => {
    await page.goto('/login');

    // The username field autofocuses, so hover on it would read the focus
    // border; move focus to the password field first, then hover username.
    await page.getByLabel('密码').click();
    const input = page.getByLabel('用户名');
    await input.hover();
    // antd transitions the border color (motionDurationMid); poll until the
    // hover override settles, then read it.
    await toHaveCSSNorm(input, 'border-color', 'rgb(143, 168, 255)'); // #8FA8FF

    // Focus (the field was hovered): the active border wins, cyan #2DD4BF.
    await input.focus();
    await toHaveCSSNorm(input, 'border-color', 'rgb(45, 212, 191)');
    const focusBorder = await input.evaluate((el) => getComputedStyle(el).borderColor);
    expect(ratioOf(focusBorder, 'rgb(21, 26, 35)')).toBeGreaterThanOrEqual(5.2);

    // Primary button hover fill stays on the map override, not the algorithm.
    const submit = page.getByRole('button', { name: '登 录' });
    await submit.hover();
    await toHaveCSSNorm(submit, 'background-color', 'rgb(61, 90, 241)'); // #3D5AF1
    const submitHoverBg = await bg(submit);
    expect(effectiveTextContrast('rgb(255,255,255)', submitHoverBg)).toBeGreaterThanOrEqual(4.5);
  });

  test('a real failed login shows an Alert with colorText message and ≥4.5', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('用户名').fill('sysadmin');
    await page.getByLabel('密码').fill('wrong-password');
    await page.getByRole('button', { name: '登 录' }).click();

    const alert = page.getByRole('alert');
    await expect(alert).toBeVisible();
    const alertBg = await bg(alert);
    // Dark error face is the derived #2c1618; assert the message reads ≥4.5.
    const messageColor = await color(alert);
    expect(effectiveTextContrast(messageColor, alertBg)).toBeGreaterThanOrEqual(4.5);
    // Message must NOT be the low-contrast colorErrorText (§4.9).
    const errorTextVar = await cssVar(alert, '--ant-color-error-text');
    expect(messageColor.toLowerCase()).not.toBe(errorTextVar.trim().toLowerCase());
  });

  test('field validation errors use the scheme AA explainer colors', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: '登 录' }).click();

    const explain = page.locator('.ant-form-item-explain-error').first();
    await expect(explain).toBeVisible();
    // Dark AA override #ff7a8a (≥6:1 on the card), never the raw colorError.
    await toHaveCSSNorm(explain, 'color', 'rgb(255, 122, 138)');
    const explainColor = await color(explain);
    expect(effectiveTextContrast(explainColor, 'rgb(29, 36, 50)')).toBeGreaterThanOrEqual(4.5);
  });

  test('reduced motion flattens the login error shake', async ({ page, authMocks }) => {
    authMocks.login = { status: 429, body: { code: 'RATE_LIMITED', message: 'rate limited' } };
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/login');
    await page.getByLabel('用户名').fill('sysadmin');
    await page.getByLabel('密码').fill('pass');
    await page.getByRole('button', { name: '登 录' }).click();

    const shake = page.locator('.login-error-shake');
    await expect(shake).toBeVisible();
    const duration = await shake.evaluate((el) => getComputedStyle(el).animationDuration);
    // The global dampener (global.css) flattens the 0.4s shake.
    expect(parseFloat(duration)).toBeLessThan(0.05);
  });
});

test.describe('change-password entries (spec §6.1 row 3)', () => {
  for (const scheme of [DARK, LIGHT] as const) {
    test(`standalone page card, policy list and errors in ${scheme}`, async ({
      page,
      authMocks,
    }) => {
      // Forced-change user lands on /change-password.
      authMocks.me = forcedChangeMe();
      await useScheme(page, scheme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/change-password');

      const card = page.locator('.change-password-card');
      await expect(card).toBeVisible();
      const expectedCard = scheme === DARK ? 'rgb(29, 36, 50)' : 'rgb(255, 255, 255)';
      await toHaveCSSNorm(card, 'background-color', expectedCard);

      // Policy list rides colorTextSecondary (≥4.5 on the card).
      const policy = page.locator('.password-policy-list');
      await expect(policy).toBeVisible();
      const policyColor = await color(policy);
      expect(effectiveTextContrast(policyColor, expectedCard)).toBeGreaterThanOrEqual(4.5);

      // Server field error lands on the old-password field with AA explainer ink.
      authMocks.password = {
        status: 400,
        body: {
          code: 'VALIDATION_ERROR',
          message: 'validation failed',
          errors: [{ field: 'old_password', message: '初始密码不正确' }],
        },
      };
      await page.getByLabel('初始密码', { exact: true }).fill('wrong-old-pass');
      await page.getByLabel('新密码', { exact: true }).fill('new-pass-12345678');
      await page.getByLabel('确认新密码', { exact: true }).fill('new-pass-12345678');
      await page.getByRole('button', { name: '确认修改' }).click();

      const explain = page.locator('.change-password-card .ant-form-item-explain-error');
      await expect(explain).toBeVisible();
      const expectedExplain = scheme === DARK ? 'rgb(255, 122, 138)' : 'rgb(207, 19, 34)';
      await toHaveCSSNorm(explain, 'color', expectedExplain);
      const explainColor = await color(explain);
      expect(effectiveTextContrast(explainColor, expectedCard)).toBeGreaterThanOrEqual(4.5);
    });

    test(`modal surface and footer buttons in ${scheme}`, async ({ page, authMocks }) => {
      authMocks.me = signedInMe();
      await useScheme(page, scheme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/');

      await page.locator('.ant-layout-header .ant-avatar').click();
      await page.locator('.ant-dropdown-menu').getByRole('menuitem', { name: '修改密码' }).click();
      const dialog = page.getByRole('dialog', { name: '修改密码' });
      await expect(dialog).toBeVisible();

      // Elevated face (§4.10): dark #252E40 / light white, with the hairline.
      const content = dialog.locator('.ant-modal-content');
      const expectedFace = scheme === DARK ? 'rgb(37, 46, 64)' : 'rgb(255, 255, 255)';
      await toHaveCSSNorm(content, 'background-color', expectedFace);
      await toHaveCSSNorm(content, 'border-top-width', '1px');

      // Footer buttons read ≥4.5 (primary white on solid primary; default text).
      const submit = dialog.getByRole('button', { name: '确认修改' });
      const submitBg = await bg(submit);
      expect(effectiveTextContrast('rgb(255,255,255)', submitBg)).toBeGreaterThanOrEqual(4.5);
      const cancel = dialog.getByRole('button', { name: '取 消' });
      const cancelColor = await color(cancel);
      expect(effectiveTextContrast(cancelColor, expectedFace)).toBeGreaterThanOrEqual(4.5);
    });
  }
});
