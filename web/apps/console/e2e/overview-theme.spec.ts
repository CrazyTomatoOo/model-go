import { contrastRatio } from '../src/theme/contrast';
import { GPU_DOT_CSS_VARS, statusDotColors } from '../src/features/overview/statusDotColors';
import {
  expect,
  schemeSurfaceColor,
  signedInMe,
  test,
  useScheme,
} from './fixtures';

// #50 T3 概览主题视觉：卡片明度阶梯 + 1px 发线、图标 chip 双主题、GPU 状态点
// 契约色、墨色修正、Tag/按钮/浮层协同。断言只打生产空态 DOM 的用户可观察面
// （计算样式）；有数据的 GPU 列表与统计小格视觉由组件 props 单测覆盖
// （GpuStatusCard.test.tsx / ResourceStatsCard.test.tsx）。
//
// 对比度阈值全部取自《Console 视觉设计规范》第 6.3a 节实测核验表（副标题
// 7.35–7.93、空态标题 11.57 起的实测值），门槛仍是 §1.3/§6.2 的 AA 下限
// 4.5/4.5（非文字 3.0）—— E2E 的 ≥6.5 / ≥11 是在规范下限之上的工程余量，
// 计算公式复用 src/theme/contrast.ts —— 单测与 E2E 同一套数学，不重复实现。

const DARK_CARD = schemeSurfaceColor.dark.card; // #1D2432
const LIGHT_CARD = schemeSurfaceColor.light.card;
const DARK_LAYOUT = schemeSurfaceColor.dark.layout; // #151A23
const LIGHT_LAYOUT = schemeSurfaceColor.light.layout; // #F3F5F9
const DARK_SECONDARY = 'rgba(255, 255, 255, 0.65)';
const LIGHT_SECONDARY = 'rgba(0, 0, 0, 0.65)';

test.beforeEach(async ({ authMocks }) => {
  authMocks.me = signedInMe();
});

test.afterEach(({ authMocks }) => {
  authMocks.me = undefined;
});

/** Reads a computed style property from the first element matching `selector`. */
function computedStyle(
  page: import('@playwright/test').Page,
  selector: string,
  property: string,
): Promise<string> {
  return page
    .locator(selector)
    .first()
    .evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), property);
}

test('overview cards layer by lightness steps with hairlines, no shadows or lift transitions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const cards = page.locator('.overview-card.ant-card');
  await expect(cards).toHaveCount(3);

  for (let i = 0; i < 3; i += 1) {
    const card = cards.nth(i);
    await expect(card).toHaveCSS('background-color', DARK_CARD);
    await expect(card).toHaveCSS('border-top-width', '1px');
    await expect(card).toHaveCSS('border-top-color', 'rgba(148, 163, 184, 0.12)');
    await expect(card).toHaveCSS('box-shadow', 'none');
    // §4.17: no hover lift/scale/glow — computed transition-property must
    // not include `all` (the antd Card default) or transform decorations.
    const transitionProperty = await card.evaluate((el) =>
      getComputedStyle(el).transitionProperty,
    );
    expect(transitionProperty).not.toMatch(/\ball\b|transform|scale/);
  }

  // The content canvas is transparent over the body's layout tone, one step
  // darker than the card face (lightness ladder, spec §2.3). antd Content
  // renders <main class="ant-layout-content shell-content">.
  await expect(page.locator('main.shell-content')).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  );
  const contentBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(contentBg).toBe(DARK_LAYOUT);
});

test('the same card contract holds on white cards in the light scheme', async ({ page }) => {
  await useScheme(page, 'light');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const cards = page.locator('.overview-card.ant-card');
  await expect(cards).toHaveCount(3);
  for (let i = 0; i < 3; i += 1) {
    const card = cards.nth(i);
    await expect(card).toHaveCSS('background-color', LIGHT_CARD);
    await expect(card).toHaveCSS('border-top-color', 'rgb(230, 234, 242)');
    await expect(card).toHaveCSS('box-shadow', 'none');
  }
  // Light canvas: #F3F5F9 layout behind white cards.
  const contentBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(contentBg).toBe(LIGHT_LAYOUT);
});

test('subtitle and empty-state ink resolve to secondary/primary with AA headroom', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  // §2.5: antd `type="secondary"` would fall to 0.45 tertiary; the explicit
  // override must land exactly on 0.65 secondary in dark…
  await expect(page.locator('.overview-header-subtitle')).toHaveCSS('color', DARK_SECONDARY);
  await expect(page.locator('.overview-empty-title').first()).toHaveCSS(
    'color',
    'rgba(255, 255, 255, 0.85)',
  );
  await expect(page.locator('.overview-empty-desc').first()).toHaveCSS('color', DARK_SECONDARY);

  // …and the same fix in light, measured against each real backdrop with the
  // shared contrast math (E2E gate: ≥6.5 text / ≥11 title — engineering
  // headroom over the §1.3/§6.2 AA floor of 4.5; measured values 7.35–7.93
  // text / 11.57 title per the spec §6.3a table).
  const darkSubtitle = await page.locator('.overview-header-subtitle').evaluate((el) => ({
    color: getComputedStyle(el).color,
    backdrop: getComputedStyle(document.body).backgroundColor,
  }));
  expect(contrastRatio(darkSubtitle.color, darkSubtitle.backdrop)).toBeGreaterThanOrEqual(6.5);
  const darkDesc = await page.locator('.overview-empty-desc').first().evaluate((el) => ({
    color: getComputedStyle(el).color,
    backdrop: getComputedStyle(el.closest('.ant-card')!).backgroundColor,
  }));
  expect(contrastRatio(darkDesc.color, darkDesc.backdrop)).toBeGreaterThanOrEqual(6.5);
  const darkTitle = await page.locator('.overview-empty-title').first().evaluate((el) => ({
    color: getComputedStyle(el).color,
    backdrop: getComputedStyle(el.closest('.ant-card')!).backgroundColor,
  }));
  expect(contrastRatio(darkTitle.color, darkTitle.backdrop)).toBeGreaterThanOrEqual(11);

  await page.locator('.ant-layout-header .ant-avatar').click();
  await page.locator('.ant-dropdown-menu [role="menuitem"]').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-color-scheme', 'light');

  await expect(page.locator('.overview-header-subtitle')).toHaveCSS('color', LIGHT_SECONDARY);
  await expect(page.locator('.overview-empty-desc').first()).toHaveCSS('color', LIGHT_SECONDARY);
  const lightSubtitle = await page.locator('.overview-header-subtitle').evaluate((el) => ({
    color: getComputedStyle(el).color,
    backdrop: getComputedStyle(document.body).backgroundColor,
  }));
  expect(contrastRatio(lightSubtitle.color, lightSubtitle.backdrop)).toBeGreaterThanOrEqual(6.5);
  const lightDesc = await page.locator('.overview-empty-desc').first().evaluate((el) => ({
    color: getComputedStyle(el).color,
    backdrop: getComputedStyle(el.closest('.ant-card')!).backgroundColor,
  }));
  expect(contrastRatio(lightDesc.color, lightDesc.backdrop)).toBeGreaterThanOrEqual(6.5);
  const lightTitle = await page.locator('.overview-empty-title').first().evaluate((el) => ({
    color: getComputedStyle(el).color,
    backdrop: getComputedStyle(el.closest('.ant-card')!).backgroundColor,
  }));
  expect(contrastRatio(lightTitle.color, lightTitle.backdrop)).toBeGreaterThanOrEqual(11);
});

test('icon chips use the cyan data-entry pair per scheme at 28px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const chip = page.locator('.overview-card-icon').first();
  // Dark: #2DD4BF icon on rgba(19,194,194,0.12) wash (§2.4.2).
  await expect(chip).toHaveCSS('color', 'rgb(45, 212, 191)');
  await expect(chip).toHaveCSS('background-color', 'rgba(19, 194, 194, 0.12)');
  const size = await chip.evaluate((el) => ({
    w: getComputedStyle(el).width,
    h: getComputedStyle(el).height,
  }));
  expect(size).toEqual({ w: '28px', h: '28px' });

  // Icon-over-chip-face contrast ≥4.5 (wash composited onto the card).
  const darkChip = await chip.evaluate((el) => ({
    icon: getComputedStyle(el).color,
    chipBg: getComputedStyle(el).backgroundColor,
  }));
  // Composite the translucent chip face over the card before measuring.
  const darkCardFace = await page
    .locator('.overview-card.ant-card')
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  const { compositeOver, parseColor } = await import('../src/theme/contrast');
  const darkChipParsed = parseColor(darkChip.chipBg);
  const darkCardParsed = parseColor(darkCardFace);
  expect(darkChipParsed).not.toBeNull();
  expect(darkCardParsed).not.toBeNull();
  const composite = compositeOver(darkChipParsed!, darkCardParsed!);
  expect(contrastRatio(darkChip.icon, composite)).toBeGreaterThanOrEqual(4.5);

  // Light: #0B7A72 icon on rgba(13,148,136,0.10).
  await page.locator('.ant-layout-header .ant-avatar').click();
  await page.locator('.ant-dropdown-menu [role="menuitem"]').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-color-scheme', 'light');
  await expect(chip).toHaveCSS('color', 'rgb(11, 122, 114)');
  await expect(chip).toHaveCSS('background-color', 'rgba(13, 148, 136, 0.1)');
  const lightCardFace = await page
    .locator('.overview-card.ant-card')
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  const lightComposite = compositeOver(
    parseColor('rgba(13, 148, 136, 0.1)')!,
    parseColor(lightCardFace)!,
  );
  expect(contrastRatio('rgb(11, 122, 114)', lightComposite)).toBeGreaterThanOrEqual(4.5);
});

test('stats tiles sit on quaternary fill with tabular primary values', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const tile = page.locator('.overview-stats-tile').first();
  // Dark: fill-quaternary resolves to the white 0.04 wash, not the 0.02
  // black light-mode fallback.
  await expect(tile).toHaveCSS('background-color', 'rgba(255, 255, 255, 0.04)');

  // Placeholder dash keeps the disabled ink (WCAG inactive exemption)…
  await expect(page.locator('.overview-stats-tile-value-empty').first()).toHaveCSS(
    'color',
    'rgba(255, 255, 255, 0.25)',
  );
  // …while a data-bearing value would use primary ink + tabular figures
  // (asserted on the empty DOM via the utility class and the non-empty
  // color rule, which the component tests pin exactly).
  const valueEl = page.locator('.overview-stats-tile-value').first();
  await expect(valueEl).toHaveCSS('font-variant-numeric', 'tabular-nums');
  const fvnClass = await valueEl.evaluate((el) => el.classList.contains('tnum'));
  expect(fvnClass).toBe(true);

  // Labels: secondary ink.
  await expect(page.locator('.overview-stats-tile-label').first()).toHaveCSS(
    'color',
    DARK_SECONDARY,
  );
});

test('GPU dot contract values and card-face contrast hold in both schemes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  // The production DOM has no GPU rows (empty state), so assert the wiring
  // that the E2E-visible DOM exposes: the contract module's colors (already
  // pinned exactly by statusDotColors.test.ts) contrast-checked against the
  // real computed card face, plus the offline-never-disabled/red rule on the
  // stylesheet text itself.
  const cardFace = await computedStyle(page, '.overview-card.ant-card', 'background-color');
  expect(contrastRatio(statusDotColors.online.dark, cardFace)).toBeGreaterThanOrEqual(3);
  expect(contrastRatio(statusDotColors.offline.dark, cardFace)).toBeGreaterThanOrEqual(3.2);

  // §4.16: the dot rules must exist in the served CSS reading the contract
  // custom properties (the values themselves are pinned by
  // statusDotColors.test.ts and injected inline by GpuStatusCard), and the
  // offline rule must never reference the disabled gray token nor an error
  // red. Scan the CSSOM (Vite emits .css files, not inline <style> blocks)
  // via the fetched stylesheet text.
  const css = await page.evaluate(async () => {
    const sheets = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
      .map((link) => (link as HTMLLinkElement).href)
      .filter((href) => href.startsWith(location.origin));
    const texts = await Promise.all(
      sheets.map(async (href) => await (await fetch(href)).text()),
    );
    return texts.join('\n');
  });
  expect(css).toContain('.overview-gpu-dot[data-status=online]');
  for (const varName of Object.values(GPU_DOT_CSS_VARS)) {
    expect(css).toContain(`var(${varName})`);
  }
  // The offline dot rule must not consume the disabled gray token (the
  // variable appears nowhere in the overview dot rules).
  const dotRules = css
    .split('}')
    .filter((rule) => rule.includes('.overview-gpu-dot'))
    .join('\n');
  expect(dotRules).not.toContain('--ant-color-text-disabled');
  expect(dotRules).not.toMatch(/#dc4446|#ff4d4f/i);

  // Light scheme floors (§2.6b: online 3.46 / offline 4.76 on white).
  expect(contrastRatio(statusDotColors.online.light, '#FFFFFF')).toBeGreaterThanOrEqual(3);
  expect(contrastRatio(statusDotColors.offline.light, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
});

test('default Tag keeps neutral ink with ≥10 contrast and the shortcut button honors T1 tokens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  // Tag: default neutral colors (dark bg #262D3A, text colorText → 10.42:1).
  const tag = page.locator('.overview-shortcut-tag').first();
  await expect(tag).toHaveCSS('background-color', 'rgb(38, 45, 58)');
  const tagDark = await tag.evaluate((el) => ({
    color: getComputedStyle(el).color,
    bg: getComputedStyle(el).backgroundColor,
  }));
  expect(contrastRatio(tagDark.color, tagDark.bg)).toBeGreaterThanOrEqual(10);

  // margin-left: auto pins the tag to the button's right edge — computed
  // style resolves `auto` to a pixel value, so assert the rule survived the
  // build (the .overview-shortcut-tag rule with margin-left:auto) and that
  // the tag actually sits at the button's trailing edge.
  const pinned = await tag.evaluate((el) => {
    const button = el.closest('button')!;
    const b = button.getBoundingClientRect();
    const t = el.getBoundingClientRect();
    const bcs = getComputedStyle(button);
    const tcs = getComputedStyle(el);
    return {
      // margin-left:auto consumed the row slack (resolves to a positive px
      // value; a missing rule would compute 0px and drop the tag next to the
      // label). The residual gap to the button's edge is exactly the button
      // trailing padding + the tag's own inline-end margin + border.
      marginLeftResolved: parseFloat(tcs.marginLeft),
      gapAccounted:
        Math.abs(
          b.right -
            t.right -
            (parseFloat(bcs.paddingRight) +
              parseFloat(tcs.marginRight) +
              parseFloat(bcs.borderRightWidth)),
        ) < 2,
    };
  });
  expect(pinned.marginLeftResolved).toBeGreaterThan(8);
  expect(pinned.gapAccounted).toBe(true);

  // Enabled default button: T1 token border on the dark card (≥3:1 non-text).
  const btn = page.locator('.overview-shortcut:not(:disabled)').first();
  const btnNormal = await btn.evaluate((el) => ({
    border: getComputedStyle(el).borderTopColor,
    color: getComputedStyle(el).color,
    bg: getComputedStyle(el).backgroundColor,
  }));
  expect(btnNormal.border).toBe('rgba(148, 163, 184, 0.66)');
  expect(contrastRatio(btnNormal.border, btnNormal.bg)).toBeGreaterThanOrEqual(3);

  // Real hover: text + border flip to the T1 hover token (≥4.5 text).
  await btn.hover();
  await expect(btn).toHaveCSS('color', 'rgb(133, 165, 255)');
  await expect(btn).toHaveCSS('border-top-color', 'rgb(133, 165, 255)');
  const hoverRatio = contrastRatio('rgb(133, 165, 255)', btnNormal.bg);
  expect(hoverRatio).toBeGreaterThanOrEqual(4.5);

  // Real active: T1 active token (≥4.5 text).
  const box = await btn.boundingBox();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await expect(btn).toHaveCSS('color', 'rgb(173, 198, 255)');
  const activeColor = await btn.evaluate((el) => getComputedStyle(el).color);
  expect(contrastRatio(activeColor, btnNormal.bg)).toBeGreaterThanOrEqual(4.5);
  await page.mouse.up();

  // Ticket #50 AC: the ≥10 Tag contract holds in LIGHT too (spec §4.11: the
  // neutral default Tag reads >15:1 on white). Live toggle at the end so the
  // dark T1 reads above stay unpolluted by a mid-test theme switch.
  await page.locator('.ant-layout-header .ant-avatar').click();
  await page.locator('.ant-dropdown-menu [role="menuitem"]').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-color-scheme', 'light');
  const tagLight = await tag.evaluate((el) => ({
    color: getComputedStyle(el).color,
    bg: getComputedStyle(el).backgroundColor,
  }));
  expect(contrastRatio(tagLight.color, tagLight.bg)).toBeGreaterThanOrEqual(10);
});

test('user dropdown gains a hairline edge without double borders on dividers', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await page.locator('.ant-layout-header .ant-avatar').click();
  const menu = page.locator('.ant-dropdown-menu');
  await expect(menu).toBeVisible();

  // Menu face on colorBgElevated (dark #252E40) + the 1px hairline.
  await expect(menu).toHaveCSS('background-color', 'rgb(37, 46, 64)');
  await expect(menu).toHaveCSS('border-top-width', '1px');
  await expect(menu).toHaveCSS('border-top-color', 'rgba(148, 163, 184, 0.12)');

  // Items keep antd default ink (shell Menu tokens must not pollute the
  // portal): normal text ≥4.5 and hover text ≥4.5 on the elevated face.
  const items = page.locator('.ant-dropdown-menu [role="menuitem"]');
  const itemColor = await items.first().evaluate((el) => getComputedStyle(el).color);
  expect(contrastRatio(itemColor, 'rgb(37, 46, 64)')).toBeGreaterThanOrEqual(4.5);

  await items.nth(1).hover();
  await expect(items.nth(1)).toHaveCSS('background-color', 'rgba(255, 255, 255, 0.08)');
  const hoverColor = await items.nth(1).evaluate((el) => getComputedStyle(el).color);
  const hoverFace = await items.nth(1).evaluate((el) => getComputedStyle(el).backgroundColor);
  // Composite the 0.08 white hover wash over the elevated face, then measure.
  const { compositeOver, parseColor } = await import('../src/theme/contrast');
  const hoverFaceParsed = parseColor(hoverFace);
  const elevatedParsed = parseColor('rgb(37, 46, 64)');
  expect(hoverFaceParsed).not.toBeNull();
  expect(elevatedParsed).not.toBeNull();
  const face = compositeOver(hoverFaceParsed!, elevatedParsed!);
  expect(contrastRatio(hoverColor, face)).toBeGreaterThanOrEqual(4.5);

  // Divider stays a plain 1px rule INSIDE the bordered menu — no doubled
  // border stack (§4.5 caution).
  const divider = page.locator('.ant-dropdown-menu-item-divider').first();
  await expect(divider).toHaveCSS('height', '1px');
});

test('logout modal face gains the same hairline in both schemes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await page.locator('.ant-layout-header .ant-avatar').click();
  await page.locator('.ant-dropdown-menu [role="menuitem"]').nth(2).click();
  const modal = page.locator('.ant-modal-content');
  await expect(modal).toBeVisible();
  await expect(modal).toHaveCSS('background-color', 'rgb(37, 46, 64)');
  await expect(modal).toHaveCSS('border-top-width', '1px');
  await expect(modal).toHaveCSS('border-top-color', 'rgba(148, 163, 184, 0.12)');

  // Close via the cancel button (keyboard Escape does not reach the dialog
  // while focus sits on the trigger button); antd keeps the modal subtree in
  // the DOM through its exit animation, so wait for invisibility instead of
  // removal.
  await page.getByRole('button', { name: '取 消' }).click();
  await expect(modal).toBeHidden();
  await page.waitForTimeout(400);

  // Light scheme: white face with the light hairline.
  await page.locator('.ant-layout-header .ant-avatar').click();
  await page.locator('.ant-dropdown-menu [role="menuitem"]').first().click();
  await expect(page.locator('html')).toHaveAttribute('data-color-scheme', 'light');

  await page.locator('.ant-layout-header .ant-avatar').click();
  await page.locator('.ant-dropdown-menu [role="menuitem"]').nth(2).click();
  await expect(modal).toBeVisible();
  await expect(modal).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(modal).toHaveCSS('border-top-color', 'rgb(230, 234, 242)');
});
