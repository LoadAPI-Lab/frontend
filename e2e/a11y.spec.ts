import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const FIXED = '/tests?spec=4f1c2b7a-9e3d-4a51-8c6f-0d2e7b9a1c35&endpoint=GET%20%2Ffixed';

async function expectNoSeriousViolations(page: Page, include?: string) {
    await expect
        .poll(() =>
            page.evaluate(
                "document.getAnimations().filter((animation) => animation.playState === 'running').length",
            ),
        )
        .toBe(0);
    const builder = new AxeBuilder({ page });
    const results = await (include ? builder.include(include) : builder).analyze();
    const serious = results.violations
        .filter((v) => v.impact === 'serious' || v.impact === 'critical')
        .map((v) => ({ id: v.id, targets: v.nodes.map((node) => node.target.join(' ')) }));
    expect(serious).toEqual([]);
}

async function finishRun(page: Page) {
    await page.goto(FIXED);
    await page.getByRole('textbox', { name: /Duration/ }).fill('2');
    await page.getByRole('button', { name: 'Start test' }).click();
    await expect(page.getByText('Test completed')).toBeVisible({ timeout: 10_000 });
}

test('a11y: an endpoint opened on the Tests page', async ({ page }) => {
    await page.goto(FIXED);
    await expect(page.getByRole('heading', { name: '/fixed', level: 2 })).toBeVisible();
    await expectNoSeriousViolations(page);
});

test('a11y: the response of a sent request', async ({ page }) => {
    await page.goto(FIXED);
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Response', exact: true })).toContainText(
        '200 OK',
    );
    await expectNoSeriousViolations(page);
});

test('a11y: a finished run with its charts', async ({ page }) => {
    await finishRun(page);
    await expectNoSeriousViolations(page);
});

test('a11y: History with no runs', async ({ page }) => {
    await page.goto('/history');
    await expect(page.getByRole('heading', { name: 'History', level: 1 })).toBeVisible();
    await expectNoSeriousViolations(page);
});

test('a11y: History with a single run open', async ({ page }) => {
    await finishRun(page);
    await page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: 'History' })
        .click();
    await expect(page.getByRole('heading', { name: '/fixed', level: 2 })).toBeVisible();
    await expect(page.getByText('Avg RPS')).toBeVisible();
    await expectNoSeriousViolations(page);
});

test('a11y: History with a scenario run open', async ({ page }) => {
    await page.goto('/scenarios');
    await page.getByRole('button', { name: 'Run scenario' }).click();
    await expect(page.getByText('4/4')).toBeVisible({ timeout: 10_000 });
    await page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: 'History' })
        .click();
    await expect(page.getByRole('heading', { name: 'Task lifecycle', level: 2 })).toBeVisible();
    await expectNoSeriousViolations(page);
});

test('a11y: the delete confirmation dialog', async ({ page }) => {
    await page.goto('/tests');
    const shop = page
        .getByRole('tree', { name: 'Collections' })
        .getByRole('treeitem', { name: /^Shop API/ });
    await shop.hover();
    await page.getByLabel('Actions for Shop API').click();
    await page.getByRole('menuitem', { name: 'Delete…' }).click();
    await expect(page.getByRole('alertdialog', { name: 'Delete Shop API?' })).toBeVisible();
    await expectNoSeriousViolations(page, '[role="alertdialog"]');
});

test('a11y: the not-found page', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.getByText('Page not found')).toBeVisible();
    await expectNoSeriousViolations(page);
});

test('a11y: login with a sign-in error', async ({ page }) => {
    await page.goto('/oauth/callback?error=OAUTH.PROVIDER_DENIED');
    await expect(page.getByRole('alert')).toHaveText('Sign-in was cancelled at the provider.');
    await expectNoSeriousViolations(page);
});
