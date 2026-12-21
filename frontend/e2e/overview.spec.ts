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
    expect((await request.patch(`/api/projects/${projectId}/`, {
      data: { status: 'in_progress' },
    })).status()).toBe(200);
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
    await page.getByRole('button', { name: 'Guardar comentario' }).click();
    await expect(page.getByText('Ingresa entre 3 y 2000 caracteres.')).toBeVisible();
    await page.getByLabel('Nuevo comentario').fill('Entrega revisada por Antonia.');
    await page.getByRole('button', { name: 'Guardar comentario' }).click();
    await expect(page.getByText('Entrega revisada por Antonia.')).toBeVisible();
  } finally {
    if (projectId) await request.delete(`/api/projects/${projectId}/`);
    await request.delete(`/api/clients/${client.id}/`);
  }
});

test('los formularios crean y editan proyectos y entregables', async ({ page, request }) => {
  const clientResponse = await request.post('/api/clients/', {
    data: { name: 'Antonia Pérez', email: `form-${Date.now()}@example.com` },
  });
  expect(clientResponse.status()).toBe(201);
  const client = await clientResponse.json();
  let projectId: number | undefined;
  try {
    await page.goto('/projects/new');
    await page.getByRole('button', { name: 'Guardar proyecto' }).click();
    await expect(page.getByText('Selecciona un cliente.')).toBeVisible();
    await page.getByLabel('Nombre del proyecto').fill('Portal de Antonia');
    await page.getByLabel('Cliente', { exact: true }).selectOption({ label: client.name });
    await page.getByLabel('Fecha de inicio').fill('2027-02-10');
    await page.getByLabel('Fecha límite').fill('2027-02-01');
    await page.getByRole('button', { name: 'Guardar proyecto' }).click();
    await expect(page.getByText('La fecha límite debe ser igual o posterior al inicio.')).toBeVisible();
    await page.getByLabel('Fecha límite').fill('2027-03-01');
    await page.getByRole('button', { name: 'Guardar proyecto' }).click();
    await expect(page.getByRole('heading', { name: 'Portal de Antonia' })).toBeVisible();
    projectId = Number(new URL(page.url()).pathname.split('/').pop());
    await page.getByRole('link', { name: 'Editar proyecto' }).click();
    await page.getByLabel('Nombre del proyecto').fill('Portal actualizado');
    await page.getByRole('button', { name: 'Guardar proyecto' }).click();
    await expect(page.getByRole('heading', { name: 'Portal actualizado' })).toBeVisible();
    await page.getByRole('link', { name: 'Agregar entregable' }).click();
    await page.getByLabel('Nombre del entregable').fill('Diseño inicial');
    await page.getByLabel('Fecha límite').fill('2027-02-20');
    await page.getByRole('button', { name: 'Guardar entregable' }).click();
    await expect(page.getByText('Diseño inicial')).toBeVisible();
    await page.getByRole('link', { name: 'Editar', exact: true }).click();
    await page.getByLabel('Estado').selectOption('delivered');
    await page.getByRole('button', { name: 'Guardar entregable' }).click();
    await expect(page.getByText('100% entregado')).toBeVisible();
  } finally {
    if (projectId) await request.delete(`/api/projects/${projectId}/`);
    await request.delete(`/api/clients/${client.id}/`);
  }
});

test('el tablero resume los proyectos reales por estado y progreso', async ({ page, request }) => {
  const response = await request.get('/api/projects/');
  expect(response.status()).toBe(200);
  const projects: { progress: number; effective_status: string }[] = await response.json();
  const average = projects.length
    ? Math.round(projects.reduce((sum, project) => sum + project.progress, 0) / projects.length)
    : 0;
  const delayed = projects.filter((project) => project.effective_status === 'delayed').length;
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Actividad de proyectos' })).toBeVisible();
  await expect(page.locator('.metrics > div').filter({ hasText: 'Progreso promedio' })).toContainText(`${average}%`);
  await expect(page.locator('.metrics > div').filter({ hasText: 'Atrasados' })).toContainText(String(delayed));
  await expect(page.locator('.metrics > div').filter({ hasText: 'Proyectos' })).toContainText(String(projects.length));
});

test('la búsqueda y los filtros encuentran un proyecto por entregable', async ({ page, request }) => {
  const clientResponse = await request.post('/api/clients/', {
    data: { name: 'Ignacio Vega', email: `filter-${Date.now()}@example.com` },
  });
  expect(clientResponse.status()).toBe(201);
  const client = await clientResponse.json();
  let projectId: number | undefined;
  try {
    const response = await request.post('/api/projects/', {
      data: { client: client.id, name: 'Portal de Ignacio', start_date: '2027-01-01',
        due_date: '2027-12-01', priority: 'high', status: 'in_progress' },
    });
    expect(response.status()).toBe(201);
    projectId = (await response.json()).id;
    expect((await request.post('/api/deliverables/', {
      data: { project: projectId, name: 'Prototipo único Ignacio', due_date: '2027-03-01' },
    })).status()).toBe(201);
    await page.goto('/projects');
    await page.getByLabel('Buscar').fill('Prototipo único Ignacio');
    await page.getByLabel('Prioridad').selectOption('high');
    await page.getByRole('button', { name: 'Aplicar filtros' }).click();
    await expect(page.getByRole('link', { name: /Portal de Ignacio/ })).toBeVisible();
    await expect(page.locator('.project-row')).toHaveCount(1);
    await page.getByRole('button', { name: 'Limpiar' }).click();
    await expect(page).not.toHaveURL(/q=/);
  } finally {
    if (projectId) await request.delete(`/api/projects/${projectId}/`);
    await request.delete(`/api/clients/${client.id}/`);
  }
});

test('flujo completo de gestión desde el panel', async ({ page, request }) => {
  const email = `flujo-${Date.now()}@example.com`;
  let projectId: number | undefined;
  let clientId: number | undefined;
  try {
    await page.goto('/projects/new');
    await page.getByRole('button', { name: 'Agregar cliente' }).click();
    await page.getByLabel('Nombre', { exact: true }).fill('Daniela Araya');
    await page.getByLabel('Correo').fill(email);
    await page.getByRole('button', { name: 'Guardar cliente' }).click();
    await expect(page.getByLabel('Cliente', { exact: true }).locator('option:checked')).toHaveText('Daniela Araya');
    await page.getByLabel('Nombre del proyecto').fill('Sitio de Daniela');
    await page.getByLabel('Descripción').fill('Portal de servicios');
    await page.getByLabel('Fecha de inicio').fill('2027-01-01');
    await page.getByLabel('Fecha límite').fill('2027-12-20');
    await page.getByLabel('Prioridad').selectOption('high');
    await page.getByLabel('Estado').selectOption('in_progress');
    await page.getByRole('button', { name: 'Guardar proyecto' }).click();
    await expect(page.getByRole('heading', { name: 'Sitio de Daniela' })).toBeVisible();
    projectId = Number(new URL(page.url()).pathname.split('/').pop());
    const project = await (await request.get(`/api/projects/${projectId}/`)).json();
    clientId = project.client;
    await page.getByRole('link', { name: 'Agregar entregable' }).click();
    await page.getByLabel('Nombre del entregable').fill('Diseño Daniela');
    await page.getByLabel('Fecha límite').fill('2027-04-01');
    await page.getByLabel('Estado').selectOption('delivered');
    await page.getByRole('button', { name: 'Guardar entregable' }).click();
    await expect(page.getByText('100% entregado')).toBeVisible();
    await page.getByLabel('Nuevo comentario').fill('Entrega aprobada por Daniela.');
    await page.getByRole('button', { name: 'Guardar comentario' }).click();
    await expect(page.getByText('Entrega aprobada por Daniela.')).toBeVisible();
    await page.getByRole('link', { name: 'Editar proyecto' }).click();
    await page.getByLabel('Estado').selectOption('completed');
    await page.getByRole('button', { name: 'Guardar proyecto' }).click();
    await expect(page.getByText('Finalizado', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: '← Proyectos' }).click();
    await page.getByLabel('Buscar').fill('Sitio de Daniela');
    await page.getByLabel('Estado').selectOption('completed');
    await page.getByRole('button', { name: 'Aplicar filtros' }).click();
    await expect(page.getByRole('link', { name: /Sitio de Daniela/ })).toBeVisible();
    await page.getByRole('link', { name: 'Resumen', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Actividad de proyectos' })).toBeVisible();
  } finally {
    if (!clientId) {
      const clients: { id: number; email: string }[] = await (await request.get('/api/clients/')).json();
      clientId = clients.find((client) => client.email === email)?.id;
    }
    if (clientId) {
      const projects: { id: number; client: number }[] = await (await request.get('/api/projects/')).json();
      for (const project of projects.filter((item) => item.client === clientId)) {
        await request.delete(`/api/projects/${project.id}/`);
      }
      await request.delete(`/api/clients/${clientId}/`);
    }
  }
});

test('el formulario respeta las transiciones y exige entregables antes de finalizar', async ({ page, request }) => {
  const client = await (await request.post('/api/clients/', {
    data: { name: 'Paula Ríos', email: `transicion-${Date.now()}@example.com` },
  })).json();
  let projectId: number | undefined;
  try {
    const response = await request.post('/api/projects/', {
      data: { client: client.id, name: 'Proyecto de Paula', start_date: '2027-01-01',
        due_date: '2027-12-20', status: 'in_progress' },
    });
    expect(response.status()).toBe(201);
    projectId = (await response.json()).id;
    await page.goto(`/projects/${projectId}/edit`);
    await page.getByLabel('Estado').selectOption('completed');
    await page.getByRole('button', { name: 'Guardar proyecto' }).click();
    await expect(page.getByRole('alert')).toHaveText('Entrega todos los entregables antes de finalizar el proyecto.');
    expect((await request.post('/api/deliverables/', {
      data: { project: projectId, name: 'Entrega de Paula', due_date: '2027-02-01', status: 'delivered' },
    })).status()).toBe(201);
    await page.getByRole('button', { name: 'Guardar proyecto' }).click();
    await expect(page.getByText('Finalizado', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Editar proyecto' }).click();
    await expect(page.getByLabel('Estado').locator('option')).toHaveCount(2);
    await expect(page.getByLabel('Estado').locator('option[value="pending"]')).toHaveCount(0);
  } finally {
    if (projectId) await request.delete(`/api/projects/${projectId}/`);
    await request.delete(`/api/clients/${client.id}/`);
  }
});
