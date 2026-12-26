import { expect, signedInMe, test } from './fixtures';

// #51 T4 — 视觉走查证据：每个样本页暗/亮代表截图。产物写到仓库外的临时目录
// （环境变量 AA_SHOT_DIR，默认 /private/tmp/mg-t4-artifacts），绝不进 git；
// 源码树不含任何截图二进制。CI 可将该目录作为 artifact 上传供人工走查。

const SHOT_DIR = process.env.AA_SHOT_DIR ?? '/private/tmp/mg-t4-artifacts';

async function useScheme(page: import('@playwright/test').Page, scheme: 'dark' | 'light') {
  await page.addInitScript((next) => {
    localStorage.setItem('modelgo-color-scheme', next);
  }, scheme);
}

const FORCED_CHANGE_ME = {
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

for (const scheme of ['dark', 'light'] as const) {
  test(`screenshots · ${scheme} · all sample pages`, async ({ page, authMocks }) => {
    await useScheme(page, scheme);
    await page.setViewportSize({ width: 1440, height: 900 });

    // /login with a real failed-login error Alert visible.
    await page.goto('/login');
    await page.getByLabel('用户名').fill('sysadmin');
    await page.getByLabel('密码').fill('wrong-pass');
    await page.getByRole('button', { name: '登 录' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await page.screenshot({
      path: `${SHOT_DIR}/${scheme}-login.png`,
      fullPage: true,
    });

    // / overview (signed in, production empty state).
    authMocks.me = signedInMe();
    await page.goto('/');
    await expect(page.locator('.overview-header-title')).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/${scheme}-overview.png`, fullPage: true });

    // User Dropdown open state.
    await page.locator('.ant-layout-header .ant-avatar').click();
    await expect(page.locator('.ant-dropdown-menu')).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/${scheme}-overview-dropdown.png` });
    await page.keyboard.press('Escape');

    // Change-password Modal open state.
    await page.locator('.ant-layout-header .ant-avatar').click();
    await page.locator('.ant-dropdown-menu').getByRole('menuitem', { name: '修改密码' }).click();
    await expect(page.getByRole('dialog', { name: '修改密码' })).toBeVisible();
    await page.waitForTimeout(350); // modal open animation settle for a clean shot
    await page.screenshot({ path: `${SHOT_DIR}/${scheme}-change-password-modal.png` });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: '修改密码' })).toBeHidden();

    // Logout confirm Modal open state.
    await page.locator('.ant-layout-header .ant-avatar').click();
    await page.locator('.ant-dropdown-menu [role="menuitem"]').nth(2).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${SHOT_DIR}/${scheme}-logout-confirm.png` });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();

    // /change-password standalone (forced-change user) — reuse this context.
    authMocks.me = FORCED_CHANGE_ME;
    await page.goto('/change-password');
    await expect(page.locator('.change-password-card')).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/${scheme}-change-password.png`, fullPage: true });

    // /403.
    authMocks.me = signedInMe();
    await page.goto('/403');
    await expect(page.locator('.status-page')).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/${scheme}-403.png`, fullPage: true });

    // 404 (unknown path).
    await page.goto('/definitely-not-a-route');
    await expect(page.locator('.status-page')).toBeVisible();
    await page.screenshot({ path: `${SHOT_DIR}/${scheme}-404.png`, fullPage: true });
  });
}
