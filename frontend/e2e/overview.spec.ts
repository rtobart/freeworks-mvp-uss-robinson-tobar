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

test('la API guarda y actualiza un proyecto desde el servicio web', async ({ request }) => {
  const clientResponse = await request.post('/api/clients/', {
    data: { name: 'Cliente E2E', email: `e2e-${Date.now()}@example.com` },
  });
  expect(clientResponse.status()).toBe(201);
  const client = await clientResponse.json();
  let projectId: number | undefined;

  try {
    const response = await request.post('/api/projects/', {
      data: {
        client: client.id, name: 'Proyecto E2E',
        start_date: '2026-12-01', due_date: '2026-12-20',
      },
    });
    expect(response.status()).toBe(201);
    projectId = (await response.json()).id;
    const deliverable = await request.post('/api/deliverables/', {
      data: { project: projectId, name: 'Entrega E2E', due_date: '2026-12-15', status: 'delivered' },
    });
    expect(deliverable.status()).toBe(201);
    const progress = await request.get(`/api/projects/${projectId}/`);
    expect((await progress.json()).progress).toBe(100);
    const updated = await request.patch(`/api/projects/${projectId}/`, {
      data: { status: 'completed' },
    });
    expect(updated.status()).toBe(200);
    const saved = await request.get(`/api/projects/${projectId}/`);
    expect((await saved.json()).status).toBe('completed');
  } finally {
    if (projectId) await request.delete(`/api/projects/${projectId}/`);
    await request.delete(`/api/clients/${client.id}/`);
  }
});

test('el listado abre el detalle de un proyecto con sus entregables y comentarios', async ({ page, request }) => {
  const client = await (await request.post('/api/clients/', {
    data: { name: 'Antonia Pérez', email: `antonia-${Date.now()}@example.com` },
  })).json();
  let projectId: number | undefined;
  try {
    const response = await request.post('/api/projects/', {
      data: { client: client.id, name: 'Portal de prueba chileno', start_date: '2026-12-01', due_date: '2027-12-20' },
    });
    expect(response.status()).toBe(201);
    projectId = (await response.json()).id;
    expect((await request.post('/api/deliverables/', {
      data: { project: projectId, name: 'Diseño inicial', due_date: '2027-01-10', status: 'delivered' },
    })).status()).toBe(201);
    expect((await request.post('/api/comments/', {
      data: { project: projectId, content: 'Revisión de Antonia.' },
    })).status()).toBe(201);
    await page.goto('/projects');
    await page.getByRole('link', { name: /Portal de prueba chileno/ }).click();
    await expect(page.getByRole('heading', { name: 'Portal de prueba chileno' })).toBeVisible();
    await expect(page.getByText('100% entregado')).toBeVisible();
    await expect(page.getByText('Diseño inicial')).toBeVisible();
    await expect(page.getByText('Revisión de Antonia.')).toBeVisible();
  } finally {
    if (projectId) await request.delete(`/api/projects/${projectId}/`);
    await request.delete(`/api/clients/${client.id}/`);
  }
});
