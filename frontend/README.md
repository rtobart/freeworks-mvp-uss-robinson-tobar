# Frontend FreeWorks

Aplicación Angular del panel de trabajo. Desde esta carpeta, con Node.js 24 y npm

```bash
npm ci
npm start
```

El servidor de desarrollo está disponible en http://localhost:4200 y redirige `/api/` a Django en el puerto 8000.

```bash
npm test -- --watch=false
npm run build
```

Para ejecutar las pruebas E2E con los servicios Docker activos

```bash
npx playwright install chromium
npm run test:e2e
```
