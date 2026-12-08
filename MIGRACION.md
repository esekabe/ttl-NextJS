# Migración de ttl-api + ttl-comunidad a Next.js

Resumen de cómo se trasladó cada pieza y qué decisiones cambiaron. Los proyectos originales no se modificaron.

## Backend: NestJS → route handlers

| NestJS (ttl-api) | Next.js (ttl-NextJs) |
|---|---|
| `*.controller.ts` | `src/app/api/v1/**/route.ts` (mismas rutas, métodos y códigos: POST → 201, logout → 204, etc.) |
| `*.service.ts` | `src/server/*.ts` (funciones, misma lógica y mismos mensajes) |
| DTOs con class-validator + `ValidationPipe` | Esquemas Zod en `src/server/validation.ts`, estrictos (propiedad desconocida → 400) y con mensajes en español en todos los campos |
| `AuthGuard` / `RolesGuard` / `@Public()` / `@Roles()` | Envoltorio `route({ access, roles })` en `src/server/http.ts` |
| `@nestjs/throttler` | Límite en memoria por IP en `src/server/http.ts` (mismos límites en login, registro y recuperación) |
| `helmet` | Cabeceras en `next.config.ts` |
| `enableCors` | `src/proxy.ts` (sólo para clientes en otro origen) |
| `@Interval` de `@nestjs/schedule` | `src/instrumentation.ts` + `POST /api/v1/cron/reminders` para serverless |
| `PrismaService` (Prisma 6) | `src/server/db.ts` (Prisma 7 + adaptador libSQL) y `src/server/bootstrap.ts` (migraciones y datos de demostración al iniciar) |
| Swagger en `/docs` | No incluido (ver Pendiente en el README) |
| Pruebas e2e con supertest | `tests/api.test.ts` con Vitest, llamando a los route handlers reales |

### Cambios de comportamiento

1. **Sesión web por cookie httpOnly.** Si la petición trae `x-ttl-client: web`, login y registro devuelven la sesión como cookie y no incluyen el token en el cuerpo. Sin ese header (app Expo, curl) la respuesta es igual que antes.
2. **Cupos sin candado en memoria.** NestJS serializaba inscripciones con un `Map` de promesas (válido sólo con una instancia). Ahora el cupo se verifica dentro de un único `INSERT … SELECT … WHERE` atómico, que también funciona con varios procesos.
3. **Push.** Se agregó Web Push (estándar del navegador, como pedía el brief) además de Expo Push. Nueva migración `20261207170000_web_push`: columnas `p256dh` y `auth` en `PushToken`. `POST /notifications/devices` acepta también `{ platform: 'WEB', subscription }`, y `DELETE /notifications/devices` acepta el token en el cuerpo (los endpoints Web Push son URLs).
4. **Enlace de recuperación de contraseña.** Por defecto apunta a `${APP_URL}/restablecer?token=…`. Si la app Expo sigue en uso, se puede volver al esquema nativo con `RESET_URL_BASE=ttlcomunidad://reset-password?token=`.
5. **CSV de inscriptos** con BOM (Excel muestra bien los acentos) y protección contra inyección de fórmulas.
6. **Endpoints nuevos:** `GET /users/me` (perfil), `GET /users/me/organized-events` (líder), `GET /notifications/vapid-public-key`, `POST /cron/reminders`.
7. **Base lista sola.** Al iniciar se aplican las migraciones y, en desarrollo con la base vacía, se cargan los datos de demostración. Se eligió libSQL como driver de SQLite porque no necesita scripts de instalación (npm 11+ los bloquea y `better-sqlite3` quedaba sin su binario en Windows).
8. **Prisma 7.** La URL de la base va en `prisma.config.ts` (CLI) y `src/server/db.ts` (aplicación); el cliente se genera en `src/generated/prisma`. Se usa el formato de fechas de Prisma 6 (`unixepoch-ms`), por eso el `dev.db` existente sirve sin conversión.

## Frontend: Expo Router → App Router

| React Native (ttl-comunidad) | Next.js |
|---|---|
| `(tabs)/index` | `/` |
| `(tabs)/agenda`, `event/[id]` | `/agenda`, `/agenda/[id]` |
| `(tabs)/comunidad` | `/comunidad` |
| `(tabs)/contenido`, `sermon/[id]` | `/contenido` (`?tab=noticias`, `?q=`, `?tag=`), `/contenido/predicas/[id]` |
| `prayer/index`, `prayer/new` | `/oracion`, `/oracion/nueva` |
| `(tabs)/perfil` | `/perfil` |
| `auth`, `forgot-password`, `reset-password` | `/ingresar`, `/recuperar`, `/restablecer` |
| `admin/*` | `/admin/*` (contenidos, agenda, en-vivo, notificaciones, oracion, personas, solicitudes, auditoria) |
| — | `/pastoral` (bandeja pastoral: la API la tenía, la app no) |

- `AppStore` (contexto con estado global) ya no hace falta: las páginas son **Server Components** que leen los datos en el servidor con la sesión de la cookie, y los componentes interactivos llaman a `/api/v1` y refrescan con `router.refresh()`.
- `expo-secure-store` → cookie httpOnly. `expo-notifications` → Web Push + service worker. `Alert` → diálogos del navegador y avisos en la página. `Share` → Web Share API (o copiar enlace).
- Barra de pestañas inferior en el teléfono y barra superior en pantallas grandes. Instalable como PWA (manifiesto, íconos, página sin conexión).
- **Agregados:** bandeja pastoral; vista de líder en el panel (sus actividades, inscriptos y CSV); filtro de prédicas por etiqueta; consentimiento para compartir cada petición desde *Casa de Oración*; descarga de CSV de inscriptos desde cualquier dispositivo.

## Qué se verificó

- `npm test`: 35 pruebas (las 23 de la e2e original + cookie web, CSRF, Web Push, CSV, cron, desactivación de cuentas, publicación de contenido).
- `tsc`, ESLint y `next build` sin errores.
- Recorrido en navegador (teléfono y escritorio) con cada rol: inscripción y cancelación, favoritos, búsqueda, petición de oración, bandeja pastoral, panel de editor/admin y vista de líder, sin errores de consola.

## Qué no se pudo probar acá

- Envío real de Web Push y de correos (requieren claves VAPID y un SMTP).
- `prisma migrate deploy` con la CLI de Prisma (el entorno de trabajo no podía descargar su motor); las migraciones se aplicaron con el migrador propio (`src/server/migrate.ts`), que es equivalente.
