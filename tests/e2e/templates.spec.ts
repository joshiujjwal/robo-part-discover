import { expect, test } from '@playwright/test';

test('a starter configuration fills known quantities and becomes custom after a substitution', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('button', {
      name: 'a line-following robot for learning',
      exact: true,
    })
    .click();
  await page
    .getByRole('combobox', { name: 'Purpose', exact: true })
    .selectOption('learning');
  await page
    .getByRole('combobox', { name: 'Morphology', exact: true })
    .selectOption('wheeled');
  await page
    .getByRole('combobox', { name: 'Mobility', exact: true })
    .selectOption('wheeled');
  await page
    .getByRole('checkbox', { name: 'Line following', exact: true })
    .check();
  await page
    .getByRole('combobox', { name: 'Environment', exact: true })
    .selectOption('indoor-flat');
  await page
    .getByRole('combobox', { name: 'Control', exact: true })
    .selectOption('programmed');
  await page
    .getByRole('button', { name: 'Save mission & compare architectures' })
    .click();
  const wheeled = page
    .locator('article')
    .filter({
      has: page.getByRole('heading', {
        name: 'Small wheeled robot',
        exact: true,
      }),
    });
  await wheeled
    .getByRole('button', { name: 'Explore this architecture' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Starter configurations', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText('Pending build review', { exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Use starter configuration', exact: true })
    .click();
  await expect(
    page.getByLabel('Quantity for NiMH AAA cell, 1.2 V, 900 mAh'),
  ).toHaveValue('4');
  await expect(
    page.getByLabel(
      'Quantity for USB A to Micro-B cable, 6 ft, low/full-speed only',
    ),
  ).toHaveValue('1');
  await expect(
    page.getByText('Selected starter; review the complete build below.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText('Exploration-only: conflicts or critical unknowns remain.', {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Parts', exact: true }).click();
  await expect(
    page.getByText('Selected starter; review the complete build below.', {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByLabel('Quantity for NiMH AAA cell, 1.2 V, 900 mAh').fill('3');
  await expect(
    page.getByText(/requires 4 of pololu-1002; selected\/included 3/),
  ).toBeVisible();
  await expect(
    page.getByText('Selected starter; review the complete build below.', {
      exact: true,
    }),
  ).toHaveCount(0);
});
