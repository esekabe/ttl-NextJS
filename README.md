# TTL Comunidad · Next.js

Plataforma de **Toma Tu Lugar (TTL)** en un solo proyecto **Next.js 16** (App Router + TypeScript): la **PWA** pública, el **panel de administración** y la **API REST** (`/api/v1`). Reemplaza a dos proyectos anteriores:

| Antes | Ahora |
|---|---|
| `ttl-api` (NestJS 11 + Prisma 6) | Route handlers en `src/app/api/v1/` + lógica en `src/server/` |
| `ttl-comunidad` (React Native + Expo) | Páginas en `src/app/` (PWA instalable desde el navegador) |

El contrato de la API se mantiene (mismas rutas, códigos y formato de errores), así que la app Expo puede seguir funcionando apuntando `EXPO_PUBLIC_API_URL` a `https://<dominio>/api/v1`. Ver [MIGRACION.md](./MIGRACION.md) para el detalle de qué cambió.

## Stack

- **Next.js 16** (App Router, Server Components, route handlers, `proxy.ts`, `instrumentation.ts`)
- **Prisma 7** + **SQLite** con el adaptador **libSQL** (sin motor nativo de Prisma en ejecución; el driver trae su binario por plataforma y no necesita scripts de instalación ni compilar)
- **Tailwind CSS 4**, **Zod 4** (validación con mensajes en español), **web-push**, **nodemailer**
- **Vitest** para las pruebas de los flujos críticos

## Puesta en marcha

Requisitos: Node 22 o superior.

```bash
npm install
npm run dev                 # http://localhost:3000
```

Eso es todo: al iniciar, la app crea `prisma/dev.db`, aplica las migraciones y, en desarrollo, si la base está vacía carga los usuarios de prueba y el contenido de ejemplo (verás líneas `[ttl]` en la consola). El `.env` es opcional; copialo desde `.env.example` (`copy .env.example .env` en Windows) para configurar correo, Web Push, etc.

Comandos manuales, por si los necesitás:

```bash
npm run db:migrate:sqlite   # aplica migraciones sin descargar el motor de Prisma
npm run db:deploy           # lo mismo con la CLI de Prisma (prisma migrate deploy)
npm run db:seed             # vuelve a cargar los datos de demostración (no corre en producción)
```

Variables para desactivar la preparación automática: `DB_AUTO_MIGRATE=false` y `DB_AUTO_SEED=false`.

> **npm 11+ bloquea scripts de instalación.** La app no depende de ellos (por eso se usa libSQL y no `better-sqlite3`, que necesitaba descargar su binario con un script). Si `npm install` avisa que omitió scripts, no hace falta aprobarlos.

### Reutilizar la base de `ttl-api`

El esquema es el mismo. Copiá `ttl-api/prisma/dev.db` a `ttl-NextJs/prisma/dev.db` antes de `npm run dev`: al arrancar sólo se agrega la migración de Web Push (dos columnas nuevas en `PushToken`) y no se cargan datos de ejemplo porque la base ya tiene usuarios. Las fechas se leen en el mismo formato que usaba Prisma 6.

## Diseño y acceso

El diseño sigue la maqueta **TTL Córdoba v7**: monocromo (#f4f4f4 / #111), tipografía Barlow (archivos en `public/fonts`, sin depender de Google Fonts) y el logo en `public/ttl-logo.svg`. Los estilos de la maqueta están en `src/app/ttl-site.css` (sitio público, todo bajo `.ttl-site`) y `src/app/ttl-portal.css` (portal Mi TTL, clases `pt-*` y calendario `ttl-cal-*`); Tailwind se usa para el resto.

- **Sitio público** (`/` sin sesión, y siempre en `/sitio`): portada, Nuestra casa, Vida de la casa (Hechos 2:42), encuentros reales de la agenda con filtros y panel de detalle, mensajes, visita y preguntas frecuentes. **Ingresar a Mi TTL** lleva a `/ingresar`; **Inscribirme** pide iniciar sesión y vuelve a la actividad.
- **Mi TTL** (con sesión): barra lateral oscura con *Mi espacio* (Inicio, Agenda, Formación y mensajes, Conectar y oración, Bandeja pastoral, Mi perfil) y *Gestión* según el rol (Resumen, Gestión de actividades, Comunicaciones y contenido, Notificaciones, Transmisión en vivo, Personas, Peticiones de oración, Solicitudes de datos, Seguimiento). En celulares la barra se abre con el botón ☰.
- Sin sesión sólo se ven `/`, `/sitio`, `/ingresar`, `/recuperar` y `/restablecer` (lo controlan `src/proxy.ts` y `src/app/layout.tsx`). Cerrar sesión vuelve al sitio público. La API `/api/v1` mantiene sus endpoints públicos para otros clientes.
- **Mi perfil** (arriba a la derecha) muestra **Editar perfil** y **Cerrar sesión** al pasar el mouse o tocarlo.

## Agenda (vista de calendario)

`/agenda` tiene estética de calendario: botón **Hoy**, flechas, vistas **Mes**, **Semana** (franjas horarias 07–23) y **Lista**, filtros por tipo (Reuniones, Eventos, Conferencias, en tonos de gris) y ✓ en las actividades en las que estás inscripto. Al tocar un día se abre un panel lateral con la lista de sus actividades. Editores y administradores ven **+ Crear actividad** (también con el **+** de cada franja horaria en la vista Semana, que carga fecha y hora) y **Editar** en cada actividad; un líder ve **Editar** sólo en las que organiza. Al guardar se vuelve al calendario en ese día. El estado vive en la URL (`/agenda?vista=semana&fecha=2026-12-08&tipos=REUNION,EVENTO`).

## Usuarios de prueba

Contraseña de todas: **`TTL-Demo-2026`** (sólo existen en desarrollo).

| Rol | Email | Qué puede probar |
|---|---|---|
| USUARIO | `usuario@ttl.test` | Inscribirse, favoritos, peticiones propias |
| MIEMBRO | `miembro@ttl.test` | Igual que usuario |
| LIDER | `lider@ttl.test` | Panel → Agenda: sus actividades, inscriptos y CSV |
| PASTORAL | `pastoral@ttl.test` | Perfil → Bandeja pastoral: peticiones asignadas |
| EDITOR | `editor@ttl.test` | Panel: contenidos, agenda, en vivo, notificaciones |
| ADMIN | `admin@ttl.test` | Panel completo: personas, roles, oración, auditoría |

El taller de formación tiene **3 cupos** para probar que se llena. Las fechas del seed se calculan desde el día en que se corre, así la agenda siempre tiene actividades próximas.

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` / `build` / `start` | Desarrollo, build y servidor de producción |
| `npm test` | 35 pruebas de los flujos críticos contra una base SQLite temporal (no toca `dev.db`) |
| `npm run typecheck` / `lint` | TypeScript y ESLint |
| `npm run db:deploy` | Aplica migraciones (`prisma migrate deploy`) |
| `npm run db:migrate` | Crea una migración nueva al cambiar `schema.prisma` (`prisma migrate dev`) |
| `npm run db:migrate:sqlite` | Aplica migraciones sin los binarios de Prisma |
| `npm run db:seed` | Datos de demostración |
| `npm run vapid` | Genera las claves VAPID para Web Push |

## Estructura

```
prisma/
  schema.prisma           Modelo de datos (mismo que ttl-api)
  migrations/             init (de ttl-api) + web_push
  seed.ts                 Usuarios por rol y contenido de ejemplo
src/
  app/
    api/v1/               API REST: un route.ts por endpoint (mismo contrato que NestJS)
    (páginas)             Inicio, agenda, contenido, comunidad, oración, perfil, ingresar, etc.
    admin/                Panel de administración
    pastoral/             Bandeja del equipo pastoral
    manifest.ts           Manifiesto de la PWA
  server/                 Lógica de negocio (ex servicios NestJS): auth, events, content, prayer,
                          notifications, admin, audit, mail, reminders, validation (Zod), http (guards)
  components/             UI compartida, componentes interactivos y del panel
  lib/                    Cliente HTTP del navegador, tipos, fechas, Web Push
  proxy.ts                CORS de /api/v1 para clientes externos
  instrumentation.ts      Job de recordatorios cada 5 minutos
public/sw.js              Service worker: instalación, página sin conexión y notificaciones
tests/                    Suite de pruebas (port de la e2e de ttl-api + casos nuevos)
```

## Seguridad y privacidad (se mantienen todas las reglas de ttl-api)

- Contraseñas con **scrypt** y sal por usuario. Sesiones con token opaco: en la base sólo se guarda su hash SHA-256.
- La web usa una **cookie httpOnly** (`SameSite=Lax`, `Secure` en producción): el token nunca queda al alcance de JavaScript. Las escrituras con cookie exigen el mismo origen (protección CSRF). Otros clientes usan `Authorization: Bearer`.
- **RBAC en el servidor** en cada endpoint y en cada página del panel; control por recurso (líder sólo sus actividades, pastoral sólo lo asignado, el admin asigna oraciones sin leer el texto).
- **Cupos**: la inscripción se hace en una sola sentencia SQL atómica que verifica el cupo, más la restricción única (evento, usuario). Probado con 8 inscripciones simultáneas para 3 lugares.
- Textos de oración fuera de logs, auditoría y notificaciones. CSV con protección contra inyección de fórmulas.
- Cabeceras de seguridad (equivalente a helmet), límite de intentos en login/registro/recuperación, validación estricta (propiedades desconocidas → 400).

## Notificaciones push

- **Web (PWA)**: generar claves con `npm run vapid` y completar `NEXT_PUBLIC_VAPID_PUBLIC_KEY` y `VAPID_PRIVATE_KEY`. Al activar un aviso en *Mi perfil*, el navegador pide permiso y registra la suscripción. En iPhone funciona con la app instalada en la pantalla de inicio (iOS 16.4+). El service worker se registra en producción (`npm run build && npm start`); en desarrollo, con `NEXT_PUBLIC_SW_IN_DEV=1`.
- **App Expo** (si se sigue usando): los tokens `ExponentPushToken[...]` siguen funcionando con Expo Push.
- Preferencias opt-in (todas apagadas por defecto); la oración nunca se difunde.

## Recordatorios

Con `npm start` corren solos cada 5 minutos (24 h y 2 h antes, idempotentes). En plataformas serverless, programar `POST /api/v1/cron/reminders` con `Authorization: Bearer <CRON_SECRET>`.

## Despliegue

- Servidor Node de larga vida (VM, Cloud Run, Railway, Render…): `npm ci && npm run build && npm start` (las migraciones se aplican al iniciar; en producción nunca se cargan datos de ejemplo). SQLite necesita un disco persistente.
- Para escalar a varias instancias: pasar a PostgreSQL (cambiar `provider` en `schema.prisma` y el adaptador en `src/server/db.ts` por `@prisma/adapter-pg`; la migración automática de `src/server/migrate.ts` es sólo para SQLite, con PostgreSQL usar `npm run db:deploy`), y mover el límite de intentos a Redis.

## Pendiente (heredado del brief)

- Foto de perfil, política de privacidad en la app y procesamiento técnico de las solicitudes de eliminación.
- Proveedor SMTP real (`MAIL_TRANSPORT=smtp`); en desarrollo los correos se imprimen en la consola.
- Identidad visual oficial de TTL (paleta e ícono actuales son provisionales).
- Documentación OpenAPI: NestJS la generaba en `/docs`; acá no hay equivalente automático todavía.
- Backups y restauración documentados.
