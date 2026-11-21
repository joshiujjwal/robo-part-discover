import { expect, test } from '@playwright/test';

test('humanoid discovery clarifies the mission before subsystems and preserves a local draft', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'humanoid that talks and waves', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Define the mission' }),
  ).toBeVisible();
  await expect(
    page.getByRole('combobox', { name: 'Purpose', exact: true }),
  ).toHaveValue('unknown');
  await expect(
    page.getByRole('combobox', { name: 'Morphology', exact: true }),
  ).toHaveValue('unknown');
  await expect(page.getByRole('table')).toHaveCount(0);
  await page
    .getByRole('combobox', { name: 'Purpose', exact: true })
    .selectOption('interaction');
  await page
    .getByRole('combobox', { name: 'Morphology', exact: true })
    .selectOption('humanoid');
  await page
    .getByRole('combobox', { name: 'Mobility', exact: true })
    .selectOption('stationary');
  await page.getByLabel('Speech', { exact: true }).check();
  await page.getByLabel('Gestures', { exact: true }).check();
  await page.getByLabel('Budget (USD)').fill('1000.01');
  await page
    .getByRole('combobox', { name: 'Environment', exact: true })
    .selectOption('tabletop');
  await page
    .getByRole('combobox', { name: 'Control', exact: true })
    .selectOption('programmed');
  await page
    .getByRole('combobox', { name: 'Build experience', exact: true })
    .selectOption('beginner');
  await page
    .getByRole('combobox', {
      name: 'Speech and perception privacy',
      exact: true,
    })
    .selectOption('local-only');
  await page
    .getByRole('button', { name: 'Save mission & compare architectures' })
    .click();
  const torso = page
    .locator('article')
    .filter({
      has: page.getByRole('heading', {
        name: 'Stationary head and torso',
        exact: true,
      }),
    });
  await expect(
    torso.getByText('Exploration only', { exact: true }),
  ).toBeVisible();
  await torso
    .getByRole('button', { name: 'Explore this architecture' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Plan the subsystems' }),
  ).toBeVisible();
  await expect(page.getByRole('table')).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Review plan & explore parts' })
    .click();
  await expect(
    page.getByText(
      'No matching catalog parts. Missing coverage is not a complete build.',
    ),
  ).toBeVisible();
  await expect(
    page.getByText('Exploration-only: conflicts or critical unknowns remain.'),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Define the mission' }),
  ).toBeVisible();
  await expect(
    page.getByRole('combobox', { name: 'Purpose', exact: true }),
  ).toHaveValue('interaction');
  await expect(page.getByLabel('Budget (USD)')).toHaveValue('1000.01');
});

test('wheeled parts show missing accessories, revalidation and honest export', async ({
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
  await page.getByLabel('Line following', { exact: true }).check();
  await page
    .getByRole('combobox', { name: 'Environment', exact: true })
    .selectOption('indoor-flat');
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
  await page
    .getByRole('button', { name: 'Review plan & explore parts' })
    .click();
  await page
    .getByRole('button', {
      name: 'Add 3pi+ 32U4 OLED Turtle Edition, assembled',
      exact: true,
    })
    .click();
  await expect(
    page.getByText(/requires 4 of pololu-1002; selected\/included 0/),
  ).toBeVisible();
  await expect(
    page.getByText('Price coverage incomplete — unknown prices are not zero.'),
  ).toBeVisible();
  await page
    .getByRole('button', {
      name: 'Add NiMH AAA cell, 1.2 V, 900 mAh',
      exact: true,
    })
    .click();
  await page.getByLabel('Quantity for NiMH AAA cell, 1.2 V, 900 mAh').fill('4');
  await expect(
    page.getByText(/requires 4 of pololu-1002; selected\/included 4/),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Advanced mode', exact: true })
    .click();
  await expect(
    page.getByText('Advanced: inspect validated draft'),
  ).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('robot-plan.csv');
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const csv = Buffer.concat(chunks).toString('utf8');
  expect(csv).toContain('Unresolved');
  expect(csv).toContain('pololu-1002');
  expect(csv).toContain('unknown');
});

test('walking requirements do not make a wheeled alternative eligible', async ({
  page,
}) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: 'humanoid that talks and waves', exact: true })
    .click();
  await page
    .getByRole('combobox', { name: 'Purpose', exact: true })
    .selectOption('research');
  await page
    .getByRole('combobox', { name: 'Morphology', exact: true })
    .selectOption('humanoid');
  await page
    .getByRole('combobox', { name: 'Mobility', exact: true })
    .selectOption('walking');
  await page.getByRole('checkbox', { name: 'Walking', exact: true }).check();
  await page
    .getByRole('button', { name: 'Save mission & compare architectures' })
    .click();
  const biped = page
    .locator('article')
    .filter({
      has: page.getByRole('heading', { name: 'Walking humanoid', exact: true }),
    });
  await expect(
    biped.getByRole('button', { name: 'Explore this architecture' }),
  ).toBeEnabled();
  await expect(
    biped.getByText('Exploration only', { exact: true }),
  ).toBeVisible();
  const wheeled = page
    .locator('article')
    .filter({
      has: page.getByRole('heading', {
        name: 'Small wheeled robot',
        exact: true,
      }),
    });
  await expect(
    wheeled.getByRole('button', { name: 'Explore this architecture' }),
  ).toBeDisabled();
});
