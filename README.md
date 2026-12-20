# FreeWorks MVP

Panel web para que freelancers gestionen sus proyectos y entregables. Proyecto de Taller de Tecnologías Web de la USS, Robinson Tobar.

## Backend Django

Requiere Python 3.12 o superior.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Abrir http://127.0.0.1:8000/api/ para ver el mensaje de bienvenida.

Para ejecutar las pruebas desde `backend`

```bash
python manage.py test
```

## Ejecutar con Docker

Desde la raíz del repositorio, con Docker y Docker Compose instalados

```bash
docker compose up --build
```

Abrir http://localhost:8000/api/. Compose aplica las migraciones al iniciar y guarda SQLite en el volumen `django_data`.

Para detener los servicios

```bash
docker compose down
```

Esta configuración utiliza el servidor de desarrollo de Django para el MVP local.
