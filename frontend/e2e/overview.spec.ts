import { expect, test } from '@playwright/test';

test('el resumen se conecta a Django desde el panel', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Resumen general' })).toBeVisible();
  await expect(page.getByText('Conectado', { exact: true })).toBeVisible();
  await expect(page.getByText('Hola mundo desde FreeWorks')).toBeVisible();

  const responsePromise = page.waitForResponse((response) => response.url().endsWith('/api/'));
  await page.getByRole('button', { name: 'Actualizar' }).click();
  expect((await responsePromise).status()).toBe(200);
  await expect(page.getByText('Conectado', { exact: true })).toBeVisible();

  const apiResponse = await request.get('/api/');
  expect(await apiResponse.json()).toEqual({ message: 'Hola mundo desde FreeWorks' });
});

test('el resumen se adapta a una pantalla móvil', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Resumen general' })).toBeVisible();
  await expect(page.getByText('Conectado', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
