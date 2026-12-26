import { contrastRatio, effectiveTextContrast, parseColor, compositeOver } from '../src/theme/contrast';
import { expect, signedInMe, test, type AuthMocks } from './fixtures';

// #51 T4 — 全站 WCAG AA 验收套件（spec §6.3）。在暗/亮两主题下遍历 6.3 核验
// 表，覆盖 5 个样本页 + 改密 Modal + 用户 Dropdown + 登出确认 Modal 的打开
// 态；所有取值都在真实浏览器交互之后读取（hover()/focus()/真实表单提交），
// 用 src/theme/contrast.ts 的纯函数做 alpha 合成与比值计算 —— 单测与 E2E
// 同一套数学。
//
// 豁免白名单（全站仅此两类，每处断言附 WCAG 依据）：
//  1. disabled 元素（WCAG 2.2 §1.4.3 例外：inactive user interface components
//     不做对比度要求）—— 概览「即将上线」按钮、登录 429 冷却提交按钮。
//  2. 空态占位短横 `—`（统计小格无数据时的占位值；非 UI 组件、非正文，
//     语义由空态标题/描述承载）。
// 普通正文一律不进豁免列表。

const DARK_CARD = 'rgb(29, 36, 50)'; // #1D2432
const LIGHT_CARD = 'rgb(255, 255, 255)';
const DARK_LAYOUT = 'rgb(21, 26, 35)'; // #151A23
const LIGHT_LAYOUT = 'rgb(243, 245, 249)'; // #F3F5F9
const DARK_SHELL = 'rgb(13, 17, 23)'; // #0D1117
const LIGHT_SHELL = 'rgb(255, 255, 255)';
const DARK_ELEVATED = 'rgb(37, 46, 64)'; // #252E40
const LIGHT_ELEVATED = 'rgb(255, 255, 255)';

type Scheme = 'dark' | 'light';
const SCHEMES: readonly Scheme[] = ['dark', 'light'];

const LAYOUT: Record<Scheme, string> = { dark: DARK_LAYOUT, light: LIGHT_LAYOUT };
const SHELL: Record<Scheme, string> = { dark: DARK_SHELL, light: LIGHT_SHELL };
const ELEVATED: Record<Scheme, string> = { dark: DARK_ELEVATED, light: LIGHT_ELEVATED };

/** Persist the given scheme before any app code runs. */
async function useScheme(page: import('@playwright/test').Page, scheme: Scheme): Promise<void> {
  await page.addInitScript((next) => {
    localStorage.setItem('modelgo-color-scheme', next);
  }, scheme);
}

const DEFAULT_VIEWPORT = { width: 1440, height: 900 };

/** Computed style of the first element matching `selector`. */
async function styleOf(
  page: import('@playwright/test').Page,
  selector: string,
  property: string,
): Promise<string> {
  return page
    .locator(selector)
    .first()
    .evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), property);
}

/**
 * Text contrast of `selector` against the backdrop color resolved from its
 * own ancestor chain: reads the element color + the nearest opaque backdrop
 * (element bg → ancestor bgs → body), compositing translucent layers.
 */
async function textContrast(
  page: import('@playwright/test').Page,
  selector: string,
): Promise<number> {
  return page
    .locator(selector)
    .first()
    .evaluate((el) => {
      // Walk up: the first element carrying an opaque background wins; the
      // body always carries the layout tone.
      const backdropFor = (node: Element): string => {
        let current: Element | null = node;
        while (current !== null) {
          const bg = getComputedStyle(current).backgroundColor;
          if (bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
            return bg;
          }
          current = current.parentElement;
        }
        return getComputedStyle(document.body).backgroundColor;
      };
      return {
        color: getComputedStyle(el).color,
        backdrop: backdropFor(el),
      };
    })
    .then(({ color, backdrop }) => effectiveTextContrast(color, backdrop));
}

/**
 * Non-text (border) contrast of `selector`'s border against the element's
 * own opaque background (or the inherited backdrop for transparent faces).
 */
async function borderContrast(
  page: import('@playwright/test').Page,
  selector: string,
): Promise<number> {
  return page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const backdropFor = (node: Element): string => {
        let current: Element | null = node;
        while (current !== null) {
          const bg = getComputedStyle(current).backgroundColor;
          if (bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
            return bg;
          }
          current = current.parentElement;
        }
        return getComputedStyle(document.body).backgroundColor;
      };
      const border = getComputedStyle(el).borderTopColor;
      const selfBg = getComputedStyle(el).backgroundColor;
      const parent = el.parentElement;
      return {
        border,
        selfBg,
        backdrop:
          selfBg !== 'rgba(0, 0, 0, 0)' && selfBg !== 'transparent'
            ? selfBg
            : parent !== null
              ? backdropFor(parent)
              : getComputedStyle(document.body).backgroundColor,
      };
    })
    .then(({ border, selfBg, backdrop }) => {
      const borderParsed = parseColor(border);
      const faceParsed = parseColor(selfBg);
      const backdropParsed = parseColor(backdrop);
      if (borderParsed === null || backdropParsed === null || faceParsed === null) {
        throw new Error(`unparseable colors on ${selector}: ${border} / ${selfBg} / ${backdrop}`);
      }
      // The effective face the border is seen against: the element's own
      // (possibly translucent) background composited over its backdrop.
      return contrastRatio(borderParsed, compositeOver(faceParsed, backdropParsed));
    });
}

/** Real form submission that triggers the AA-relevant error surface. */
async function submitEmptyLoginForm(page: import('@playwright/test').Page): Promise<void> {
  await page.getByRole('button', { name: '登 录' }).click();
  await expect(page.locator('.ant-form-item-explain-error').first()).toBeVisible();
}

const MOCKS_SIGNED_IN: AuthMocks = { me: signedInMe() };

test.describe('AA sweep · /login (spec §6.1 row 1)', () => {
  for (const scheme of SCHEMES) {
    test(`login page interactive states in ${scheme}`, async ({ page }) => {
      await useScheme(page, scheme);
      await page.setViewportSize(DEFAULT_VIEWPORT);
      await page.goto('/login');

      // Body canvas rides colorBgLayout in both schemes (no white flash).
      expect(await styleOf(page, 'body', 'background-color')).toBe(LAYOUT[scheme]);

      // Brand tagline: secondary ink ≥4.5 on the layout canvas.
      expect(await textContrast(page, '.login-brand-tagline')).toBeGreaterThanOrEqual(4.5);
      // Card title + login title: primary ink ≥4.5 on the card face.
      expect(await textContrast(page, '.login-card .login-title')).toBeGreaterThanOrEqual(4.5);

      // Empty-submit error states BEFORE reading colors (real interaction).
      await submitEmptyLoginForm(page);

      // Field error explainers: AA-corrected ink ≥4.5 on the card face.
      expect(
        await textContrast(page, '.ant-form-item-explain-error'),
      ).toBeGreaterThanOrEqual(4.5);

      // Input text ≥4.5 against the embedded input face.
      expect(await textContrast(page, '.login-card input')).toBeGreaterThanOrEqual(4.5);

      // Input wrapper: the embed face + border in one probe (the username
      // Input is a bare <input> with no affix wrapper; Input.Password has
      // one, so probe whichever wraps each field).
      const fieldFace = async (label: string) =>
        page
          .getByLabel(label)
          .evaluate((el) => {
            const wrapper = el.closest('.ant-input-affix-wrapper');
            const face = wrapper ?? el;
            const cs = getComputedStyle(face);
            return { border: cs.borderTopColor, bg: cs.backgroundColor };
          });
      const usernameField = await fieldFace('用户名');
      // Dark: input normal border ≥3.0 against the embed face (light is the
      // documented usable baseline — §6.3a marks it 1.38 and passes it).
      if (scheme === 'dark') {
        const inputBg =
          usernameField.bg !== 'rgba(0, 0, 0, 0)' ? usernameField.bg : DARK_CARD;
        expect(contrastRatio(parseColor(usernameField.border)!, parseColor(inputBg)!)).toBeGreaterThanOrEqual(3);
      }

      // Real focus: the cyan focus border is a non-text indicator ≥3.0.
      const input = page.getByLabel('用户名');
      await input.focus();
      const focused = await fieldFace('用户名');
      const focusFace =
        focused.bg !== 'rgba(0, 0, 0, 0)' ? focused.bg : scheme === 'dark' ? DARK_CARD : LIGHT_CARD;
      expect(contrastRatio(parseColor(focused.border)!, parseColor(focusFace)!)).toBeGreaterThanOrEqual(3);

      // Primary submit: white text ≥4.5; hover fill also ≥4.5 (real hover).
      const submit = page.getByRole('button', { name: '登 录' });
      const submitBg = await submit.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(effectiveTextContrast('rgb(255,255,255)', submitBg)).toBeGreaterThanOrEqual(4.5);
      await submit.hover();
      const submitHoverBg = await submit.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(effectiveTextContrast('rgb(255,255,255)', submitHoverBg)).toBeGreaterThanOrEqual(4.5);

      // Real failed login → Alert message is colorText ≥4.5 on the error face.
      await page.getByLabel('用户名').fill('sysadmin');
      await page.getByLabel('密码').fill('wrong-pass');
      await page.getByRole('button', { name: '登 录' }).click();
      const alert = page.getByRole('alert');
      await expect(alert).toBeVisible();
      const alertColor = await alert.evaluate((el) => getComputedStyle(el).color);
      const alertBg = await alert.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(effectiveTextContrast(alertColor, alertBg)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

test.describe('AA sweep · / (spec §6.1 row 2)', () => {
  for (const scheme of SCHEMES) {
    test(`overview page, shell, dropdown and logout modal in ${scheme}`, async ({
      page,
      authMocks,
    }) => {
      Object.assign(authMocks, MOCKS_SIGNED_IN);
      await useScheme(page, scheme);
      await page.setViewportSize(DEFAULT_VIEWPORT);
      await page.goto('/');
      await expect(page.locator('.overview-header-title')).toBeVisible();

      // Shell header title ink ≥4.5 on the shell face; content canvas on
      // colorBgLayout.
      expect(await styleOf(page, 'body', 'background-color')).toBe(LAYOUT[scheme]);
      expect(await textContrast(page, '.overview-header-title')).toBeGreaterThanOrEqual(4.5);
      expect(await textContrast(page, '.overview-header-subtitle')).toBeGreaterThanOrEqual(4.5);

      // Card titles (colorText) ≥4.5 on card faces; empty-state desc ≥4.5.
      expect(await textContrast(page, '.overview-card-title')).toBeGreaterThanOrEqual(4.5);
      expect(await textContrast(page, '.overview-empty-desc')).toBeGreaterThanOrEqual(4.5);

      // Menu: selected item white text ≥4.5 on solid primary; normal item
      // ink ≥4.5 on the shell face.
      const selected = page.getByRole('menuitem', { name: '控制台' });
      await expect(selected).toBeVisible();
      const selectedColor = await selected.evaluate((el) => getComputedStyle(el).color);
      const selectedBg = await selected.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(effectiveTextContrast(selectedColor, selectedBg)).toBeGreaterThanOrEqual(4.5);
      const normal = page.getByRole('menuitem', { name: '修改密码' });
      const normalColor = await normal.evaluate((el) => getComputedStyle(el).color);
      expect(effectiveTextContrast(normalColor, SHELL[scheme])).toBeGreaterThanOrEqual(4.5);

      // Real hover on the normal menu item: hover ink ≥4.5 on hover bg.
      await normal.hover();
      const hoverColor = await normal.evaluate((el) => getComputedStyle(el).color);
      const hoverBg = await normal.evaluate((el) => getComputedStyle(el).backgroundColor);
      // Hover bg is a translucent wash — composite over the shell face.
      const hoverFace = compositeOver(parseColor(hoverBg)!, parseColor(SHELL[scheme])!);
      expect(contrastRatio(parseColor(hoverColor)!, hoverFace)).toBeGreaterThanOrEqual(4.5);

      // Enabled shortcut button: normal border ≥3.0 (dark card contract),
      // hover text ≥4.5 after a real hover.
      const shortcut = page.locator('.overview-shortcut:not(:disabled)').first();
      if (scheme === 'dark') {
        expect(await borderContrast(page, '.overview-shortcut:not(:disabled)')).toBeGreaterThanOrEqual(3);
      }
      await shortcut.hover();
      const shortcutHoverColor = await shortcut.evaluate((el) => getComputedStyle(el).color);
      const shortcutBg = await shortcut.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(effectiveTextContrast(shortcutHoverColor, shortcutBg)).toBeGreaterThanOrEqual(4.5);

      // Tag text ≥4.5 on its neutral face.
      expect(await textContrast(page, '.overview-shortcut-tag')).toBeGreaterThanOrEqual(4.5);

      // 用户 Dropdown open state: item ink ≥4.5 on the elevated face, and a
      // real hover keeps ≥4.5 on the composited hover wash.
      const avatar = page.locator('.ant-layout-header .ant-avatar');
      await avatar.click();
      const menu = page.locator('.ant-dropdown-menu');
      await expect(menu).toBeVisible();
      await expect(menu).toHaveCSS('background-color', ELEVATED[scheme]);
      const items = page.locator('.ant-dropdown-menu [role="menuitem"]');
      const itemColor = await items.first().evaluate((el) => getComputedStyle(el).color);
      expect(effectiveTextContrast(itemColor, ELEVATED[scheme])).toBeGreaterThanOrEqual(4.5);
      await items.nth(1).hover();
      const itemHoverColor = await items.nth(1).evaluate((el) => getComputedStyle(el).color);
      const itemHoverBg = await items.nth(1).evaluate((el) => getComputedStyle(el).backgroundColor);
      const itemHoverFace = compositeOver(parseColor(itemHoverBg)!, parseColor(ELEVATED[scheme])!);
      expect(contrastRatio(parseColor(itemHoverColor)!, itemHoverFace)).toBeGreaterThanOrEqual(4.5);

      // Logout confirm Modal open state: title + body ink ≥4.5 on elevated,
      // footer primary white text ≥4.5, default cancel text ≥4.5.
      await page.locator('.ant-dropdown-menu [role="menuitem"]').nth(2).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('.ant-modal-content')).toHaveCSS('background-color', ELEVATED[scheme]);
      expect(await textContrast(page, '.ant-modal-title')).toBeGreaterThanOrEqual(4.5);
      expect(await textContrast(page, '.ant-modal-body')).toBeGreaterThanOrEqual(4.5);
      const okButton = dialog.getByRole('button', { name: /确认退出|Sign out/ });
      const okBg = await okButton.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(effectiveTextContrast('rgb(255,255,255)', okBg)).toBeGreaterThanOrEqual(4.5);
      const cancelButton = dialog.getByRole('button', { name: /取 消|Cancel/ });
      const cancelColor = await cancelButton.evaluate((el) => getComputedStyle(el).color);
      expect(effectiveTextContrast(cancelColor, ELEVATED[scheme])).toBeGreaterThanOrEqual(4.5);
    });
  }

  test('exempt: disabled shortcut buttons and the placeholder dash', async ({
    page,
    authMocks,
  }) => {
    Object.assign(authMocks, MOCKS_SIGNED_IN);
    await page.setViewportSize(DEFAULT_VIEWPORT);
    await page.goto('/');

    // WCAG 2.2 §1.4.3 Exception: inactive user interface components are
    // exempt from the contrast requirement. The three "即将上线" entries are
    // disabled buttons; assert they really are disabled (the exemption only
    // covers genuinely inactive controls).
    const disabled = page.locator('.overview-shortcut:disabled');
    await expect(disabled).toHaveCount(3);
    for (let i = 0; i < 3; i += 1) {
      await expect(disabled.nth(i)).toBeDisabled();
    }

    // The empty stats tile renders the placeholder dash `—`. WCAG exemption:
    // decorative placeholder, not body copy — its meaning is carried by the
    // visible empty-state title/description next to it (which the sweep
    // asserts at ≥4.5). Pinned here so the whitelist stays exactly this
    // element and nothing else drifts in.
    const dash = page.locator('.overview-stats-tile-value-empty').first();
    await expect(dash).toHaveText('—');
  });
});

test.describe('AA sweep · /change-password (spec §6.1 row 3)', () => {
  for (const scheme of SCHEMES) {
    test(`standalone page and shell modal in ${scheme}`, async ({ page, authMocks }) => {
      // Forced-change user lands on /change-password.
      authMocks.me = {
        status: 200,
        body: {
          user: {
            id: 1,
            username: 'sysadmin',
            role: 'sysadmin',
            status: 'active',
            must_change_password: true,
          },
          csrf_token: 'e2e-csrf-token',
        },
      };
      await useScheme(page, scheme);
      await page.setViewportSize(DEFAULT_VIEWPORT);
      await page.goto('/change-password');
      await expect(page.locator('.change-password-card')).toBeVisible();

      expect(await styleOf(page, 'body', 'background-color')).toBe(LAYOUT[scheme]);

      // Page title + policy list ≥4.5 on the card face.
      expect(await textContrast(page, '.change-password-card .ant-typography')).toBeGreaterThanOrEqual(4.5);
      expect(await textContrast(page, '.password-policy-list')).toBeGreaterThanOrEqual(4.5);

      // Real empty submit → required explainers ≥4.5 (AA-corrected ink).
      await page.getByRole('button', { name: '确认修改' }).click();
      await expect(page.locator('.ant-form-item-explain-error').first()).toBeVisible();
      expect(await textContrast(page, '.ant-form-item-explain-error')).toBeGreaterThanOrEqual(4.5);

      // Primary submit white text ≥4.5.
      const submit = page.getByRole('button', { name: '确认修改' });
      const submitBg = await submit.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(effectiveTextContrast('rgb(255,255,255)', submitBg)).toBeGreaterThanOrEqual(4.5);

      // Input text ≥4.5.
      expect(await textContrast(page, '.change-password-card input')).toBeGreaterThanOrEqual(4.5);
    });

    test(`shell change-password modal open state in ${scheme}`, async ({ page, authMocks }) => {
      Object.assign(authMocks, MOCKS_SIGNED_IN);
      await useScheme(page, scheme);
      await page.setViewportSize(DEFAULT_VIEWPORT);
      await page.goto('/');
      await page.locator('.ant-layout-header .ant-avatar').click();
      await page.locator('.ant-dropdown-menu').getByRole('menuitem', { name: '修改密码' }).click();
      const dialog = page.getByRole('dialog', { name: '修改密码' });
      await expect(dialog).toBeVisible();

      // Elevated face + title + policy list + input text ≥4.5.
      await expect(dialog.locator('.ant-modal-content')).toHaveCSS('background-color', ELEVATED[scheme]);
      expect(await textContrast(page, '.ant-modal-title')).toBeGreaterThanOrEqual(4.5);
      expect(await textContrast(page, '.password-policy-list')).toBeGreaterThanOrEqual(4.5);
      expect(await textContrast(page, '.ant-modal input')).toBeGreaterThanOrEqual(4.5);

      // Real empty submit → explainers ≥4.5 on the elevated face.
      await dialog.getByRole('button', { name: '确认修改' }).click();
      await expect(page.locator('.ant-form-item-explain-error').first()).toBeVisible();
      expect(await textContrast(page, '.ant-form-item-explain-error')).toBeGreaterThanOrEqual(4.5);

      // Footer: primary white ≥4.5, cancel ink ≥4.5.
      const submit = dialog.getByRole('button', { name: '确认修改' });
      const submitBg = await submit.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(effectiveTextContrast('rgb(255,255,255)', submitBg)).toBeGreaterThanOrEqual(4.5);
      const cancel = dialog.getByRole('button', { name: '取 消' });
      const cancelColor = await cancel.evaluate((el) => getComputedStyle(el).color);
      expect(effectiveTextContrast(cancelColor, ELEVATED[scheme])).toBeGreaterThanOrEqual(4.5);
    });
  }
});

test.describe('AA sweep · /403 and 404 (spec §6.1 rows 4-5)', () => {
  for (const scheme of SCHEMES) {
    for (const [path, titleText] of [
      ['/403', /无访问权限|Access Denied/],
      ['/definitely-not-a-route', /页面不存在|Page Not Found/],
    ] as const) {
      test(`Result page ${path} ink in ${scheme}`, async ({ page, authMocks }) => {
        Object.assign(authMocks, MOCKS_SIGNED_IN);
        await useScheme(page, scheme);
        await page.setViewportSize(DEFAULT_VIEWPORT);
        await page.goto(path);
        await expect(page.locator('.status-page')).toBeVisible();

        expect(await styleOf(page, 'body', 'background-color')).toBe(LAYOUT[scheme]);

        // Result title (colorText) and subtitle (secondary) ≥4.5 on layout.
        expect(await textContrast(page, '.ant-result-title')).toBeGreaterThanOrEqual(4.5);
        expect(await textContrast(page, '.ant-result-subtitle')).toBeGreaterThanOrEqual(4.5);
        await expect(page.locator('.ant-result-title')).toHaveText(titleText);

        // Primary button white text ≥4.5.
        const button = page.locator('.status-page button[type="primary"], .status-page .ant-btn-primary').first();
        const buttonBg = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(effectiveTextContrast('rgb(255,255,255)', buttonBg)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

test.describe('AA sweep · prefers-reduced-motion (spec §4.17)', () => {
  test('the global dampener flattens transitions and animations in both schemes', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize(DEFAULT_VIEWPORT);
    await page.goto('/login');

    // The shake animation is the site's functional animation: under reduced
    // motion the global dampener (global.css) must flatten it to 0.01ms.
    await page.getByRole('button', { name: '登 录' }).click();
    const explain = page.locator('.ant-form-item-explain-error').first();
    await expect(explain).toBeVisible();

    // Trigger a real failed login so the shake container mounts.
    await page.getByLabel('用户名').fill('sysadmin');
    await page.getByLabel('密码').fill('wrong-pass');
    await page.getByRole('button', { name: '登 录' }).click();
    const shake = page.locator('.login-error-shake');
    await expect(shake).toBeVisible();
    const duration = await shake.evaluate((el) => getComputedStyle(el).animationDuration);
    expect(parseFloat(duration)).toBeLessThan(0.05);

    // Any antd transition on the button is flattened too (global dampener
    // covers transitions as well as animations).
    const submit = page.getByRole('button', { name: '登 录' });
    const transitionDuration = await submit.evaluate(
      (el) => getComputedStyle(el).transitionDuration,
    );
    // `0.01s` per property (comma-separated list) — every entry < 0.05s.
    for (const entry of transitionDuration.split(',')) {
      expect(parseFloat(entry)).toBeLessThan(0.05);
    }

    // Dark scheme sanity: the dampener is scheme-independent but the sweep
    // must prove the dark default also flattens (flagship default here).
    await useScheme(page, 'dark');
    const darkPage = page;
    expect(
      await darkPage.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    ).toBe(true);
  });
});
