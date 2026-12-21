# FreeWorks MVP

Panel web para que freelancers gestionen sus proyectos y entregables. Proyecto de Taller de Tecnologías Web de la USS, Robinson Tobar.

## Ejecutar con Docker

Desde la raíz del repositorio

```bash
docker compose up --build
```

- Panel Angular en http://localhost:4200
- API Django en http://localhost:8000/api/

Compose aplica las migraciones y guarda SQLite en el volumen `django_data`. El frontend sirve la aplicación y redirige las solicitudes `/api/` al backend.

Para personalizar la ruta de SQLite dentro del contenedor, copia `.env.example` a `.env`. Compose usa la ruta de ejemplo por defecto.

Para detener los servicios

```bash
docker compose down
```

## Ejecutar sin Docker

Backend con Python 3.12 o superior

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Frontend con Node.js 24 y npm, desde otra terminal

```bash
cd frontend
npm ci
npm start
```

## Pruebas

Backend, desde `backend` con el entorno virtual activo

```bash
python manage.py test
```

Frontend, desde `frontend`

```bash
npm test -- --watch=false
npm run build
```

Pruebas E2E con los servicios Docker activos, desde `frontend`

```bash
npx playwright install chromium
npm run test:e2e
```

## API REST

Los recursos están disponibles en `/api/clients/`, `/api/projects/`, `/api/deliverables/` y `/api/comments/`. Cada recurso permite listar, crear, consultar, actualizar y eliminar mediante su identificador.

Los proyectos requieren un cliente y fechas válidas. Un cliente con proyectos asociados se conserva al intentar eliminarlo.

Los proyectos incluyen `progress`, el porcentaje de entregables entregados, y `effective_status`, el estado calculado según la fecha límite. Los proyectos finalizados conservan ese estado aunque la fecha haya pasado. El campo `status` se puede actualizar manualmente.

## Datos de demostración

Para visualizar proyectos ficticios con nombres chilenos, entregables y comentarios

```bash
docker compose exec backend python manage.py seed_demo
```

Abre http://localhost:4200 y entra en Proyectos. El comando puede ejecutarse varias veces sin duplicar los ejemplos. La carga es opcional y conserva los registros existentes.

El listado permite buscar por proyecto, descripción, cliente o entregable y filtrar por cliente, estado, prioridad y rango de vencimiento. El resumen muestra los proyectos atrasados y los que vencen dentro de los próximos siete días.

## Flujo de uso

1. Abre el resumen para consultar indicadores, distribución y vencimientos.
2. En Proyectos, busca o filtra los registros y abre un detalle.
3. Crea o edita proyectos y entregables. Registra comentarios desde el detalle.
4. El progreso se calcula con los entregables marcados como entregados. Un proyecto vencido aparece atrasado salvo que esté finalizado.

## Verificación con Docker

Con los servicios activos

```bash
docker compose ps
docker compose exec backend python manage.py test
docker compose exec backend python manage.py makemigrations --check --dry-run
```

Para las pruebas de navegador, instala las dependencias del frontend y ejecuta desde esa carpeta

```bash
npm ci
npx playwright install chromium
npm run test:e2e
```

Las pruebas E2E crean registros temporales mediante la API y los eliminan al terminar. La carga `seed_demo` es independiente y se conserva en el volumen local.

## Estructura

- `backend/core/` contiene modelos, API, migraciones, pruebas y el comando de demostración.
- `frontend/src/app/` contiene navegación, resumen, proyectos y servicios HTTP.
- `frontend/e2e/` contiene las pruebas de navegador con Playwright.
- `docker-compose.yml` coordina Django, Angular servido por Nginx y el volumen SQLite.

El entorno está preparado para demostración local. La API no incluye autenticación y el servidor Django utiliza configuración de desarrollo.

## Transiciones de estado

Un proyecto nuevo comienza pendiente o en progreso. Desde pendiente puede pasar a progreso o atrasado. Desde progreso puede volver a pendiente, marcarse atrasado o finalizar. Un proyecto atrasado puede volver a progreso o finalizar. Un proyecto finalizado puede reabrirse a progreso.

Para finalizar se requiere al menos un entregable y que todos estén entregados. El estado efectivo también refleja el vencimiento de la fecha límite.
