import { test, expect } from '@playwright/test';

/** `data-testid` values for the filter checkboxes used below. */
const technology = 'filter-option-department-technology';
const finance = 'filter-option-department-finance';
const usa = 'filter-option-location-usa';
const canada = 'filter-option-location-canada';

test.describe('Role filters', () => {
    test('filters by department', async ({ page }) => {
        await page.goto('/');
        const total = await page.getByTestId('role-card').count();
        await page.getByTestId(technology).check();
        const cards = page.locator('[data-testid="role-card"]:visible');
        await expect(cards).not.toHaveCount(total);
        for (const department of await cards.getByTestId('role-department').allTextContents()) {
            expect(department.trim()).toBe('Technology');
        }
    });

    test('filters by location group', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId(usa).check();
        const locations = page.locator('[data-testid="role-card"]:visible').getByTestId('role-location');
        await expect(locations.first()).toBeVisible();
        for (const location of await locations.allTextContents()) {
            expect(location.trim()).toMatch(/USA$/);
        }
    });

    test('combines department and location, then resets', async ({ page }) => {
        await page.goto('/');
        const total = await page.getByTestId('role-card').count();

        await test.step('combine filters', async () => {
            await page.getByTestId(finance).check();
            const financeCount = await page.locator('[data-testid="role-card"]:visible').count();
            await page.getByTestId(usa).check();
            const combinedCount = await page.locator('[data-testid="role-card"]:visible').count();
            expect(combinedCount).toBeGreaterThan(0);
            expect(combinedCount).toBeLessThanOrEqual(financeCount);
            await expect(page).toHaveURL(/department=Finance/);
            await expect(page).toHaveURL(/location=USA/);
        });

        await test.step('reset', async () => {
            await page.getByTestId('filter-reset').click();
            await expect(page.locator('[data-testid="role-card"]:visible')).toHaveCount(total);
            await expect(page).toHaveURL(/\/$/);
        });
    });

    test('shows an empty state when nothing matches and recovers on reset', async ({ page }) => {
        await page.goto('/');
        const total = await page.getByTestId('role-card').count();
        await page.getByTestId(finance).check();
        await page.getByTestId(canada).check();

        await expect(page.getByTestId('filtered-empty-state-text')).toHaveText(
            'No roles match your filters.',
        );
        await expect(page.getByTestId('roles-grid')).toBeHidden();

        await page.getByTestId('filtered-empty-reset').click();
        await expect(page.getByTestId('filtered-empty-state')).toBeHidden();
        await expect(page.locator('[data-testid="role-card"]:visible')).toHaveCount(total);
    });

    test('restores filters from the URL', async ({ page }) => {
        await page.goto('/?department=Finance');
        await expect(page.getByTestId(finance)).toBeChecked();
        const departments = page
            .locator('[data-testid="role-card"]:visible')
            .getByTestId('role-department');
        for (const department of await departments.allTextContents()) {
            expect(department.trim()).toBe('Finance');
        }
    });
});
