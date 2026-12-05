import { expect, type Page, test } from '@playwright/test';

type Violation = { directive: string; blocked: string; source: string };

async function collectViolations(page: Page) {
    await page.addInitScript(`
        window.__cspViolations = [];
        document.addEventListener('securitypolicyviolation', (event) => {
            window.__cspViolations.push({
                directive: event.violatedDirective,
                blocked: event.blockedURI,
                source: event.sourceFile + ':' + event.lineNumber,
            });
        });
    `);
    return async () => {
        const violations: Violation[] = await page.evaluate('window.__cspViolations');
        return violations;
    };
}

test('the preview server sends the production Content-Security-Policy', async ({ request }) => {
    const response = await request.get('/login');
    expect(response.headers()['content-security-policy']).toContain("default-src 'self'");
});

test('no Content-Security-Policy violations across the main flows', async ({ page }) => {
    const violations = await collectViolations(page);

    await page.goto('/login');
    await expect(page.getByRole('link', { name: 'Continue with Google' })).toBeVisible();

    await page.goto('/tests?spec=4f1c2b7a-9e3d-4a51-8c6f-0d2e7b9a1c35&endpoint=GET%20%2Ffixed');
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Response', exact: true })).toContainText(
        '200 OK',
    );
    await page.getByRole('textbox', { name: /Duration/ }).fill('2');
    await page.getByRole('button', { name: 'Start test' }).click();
    await expect(page.getByText('Test completed')).toBeVisible({ timeout: 10_000 });

    await page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: 'Scenarios' })
        .click();
    await page.getByRole('button', { name: 'Run scenario' }).click();
    await expect(page.getByText('4/4')).toBeVisible({ timeout: 10_000 });

    await page
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: 'History' })
        .click();
    await expect(page.getByRole('heading', { name: 'Task lifecycle', level: 2 })).toBeVisible();

    expect(await violations()).toEqual([]);
});
