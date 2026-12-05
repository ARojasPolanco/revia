# TASK.md — REBIA

Tablero vivo del proyecto. Se actualiza al empezar y al terminar cada tarea. Si algo no está acá, no está planificado.

## Estado actual

- **Fase:** Fase 10 y Fase 10.5 implementadas en local (admin, métricas, pagos unificados, configuración solo lectura y auditoría). Pendiente smoke push de Fase 9 en Android/desktop/iOS. La siguiente es la Fase 11.
- **Repo:** `REVIA-fullstack`, rama `dev`, con Fase 0 en `main` y Fases 1-10 + 10.5 en `dev`.
- **Alcance:** MVP C2C local en Bahía Blanca, ARS, Tasa de REBIA 7% + $500, custodia y payouts manuales.
- **Documentos creados:** `AGENTS.md`, `TASK.md`, `docs/SPEC.md`, `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/DECISIONS.md`, `docs/PAYMENTS-OPS.md`, `README.md`.
- **Decisiones abiertas:** ninguna sobre Pagos; D-056 a D-058 implementadas y configuración en solo lectura.
- **Riesgo principal:** operación manual de payouts y dependencia de Talo (solo transferencia).
- **Última actualización:** 2026-12-05.

## Ajustes visuales en curso (2026-11-10)

- Header global con navegación desktop y menú lateral mobile abierto desde la derecha, con controles de 44 px.
- Home diferenciado: visitante, comprador, vendedor verificado y equipo REBIA; `Ingresar` se oculta al detectar sesión.
- Header simplificado: logo, buscador, ingreso/cuenta, Vender ahora y ayuda; la navegación secundaria vive en el menú de cuenta.
- Con sesión iniciada se priorizan chat y notificaciones con íconos; el acceso a cuenta usa engranaje de ajustes y no muestra el email.
- Header por rol: vendedor con `Publicar` y `Mis publicaciones` visibles; comprador con chat, notificaciones y menú de compras.
- Para vendedores, la barra de categorías solo se muestra en el home y desaparece al entrar a sus secciones.
- Comprador: "Mis compras" es la acción principal del header; en Mi cuenta no ve categorías ni el formulario de cobros, sino el acceso a verificación para vender.
- Admin/staff: home sin feed de productos ni categorías; muestra accesos a las áreas de trabajo según su rol.
- Menú de cuenta admin solo con áreas internas; se agregó `/admin/ganancias` con tasas históricas, del mes y últimas comisiones.
- Cobros del vendedor aceptan **alias** o CBU/CVU; finanzas ve el dato completo (con copiar) en la cola de payouts, mientras el vendedor sigue viendo la versión enmascarada.
- Con `KYC_REQUIRED=false`, publicar y cobrar no exigen verificación de identidad; Didit queda integrado y listo para reactivarse.
- Home con scroll infinito sobre `/listings` paginado, deduplicación, spinner de carga inicial y de siguientes páginas, y reintento ante error.
- Identidad visual aplicada: isotipo de cintas planas en header/footer, favicon/PWA y metadatos con teal, menta y tinta.
- Categorías globales bajo el header: mega-menú al hover en desktop (íconos + subcategorías) y pills directas en mobile.
- Home limpio: sin CTAs duplicados ni grilla de categorías en el cuerpo; foco en feed de publicaciones.
- El catálogo lee `q`, `categoryId`, `condition`, precios y orden desde la URL para que buscador y categorías lleguen filtrados.
- Botoneras estandarizadas con `PageHeader`, `ActionLink`, `ActionButton` y `AdminTabs`; se quitaron accesos duplicados en páginas internas.
- Modales propios sobre Radix UI Dialog (foco atrapado/restaurado, Escape, ARIA y scroll lock); se eliminaron `alert`, `confirm` y `prompt` nativos.
- Confirmaciones rediseñadas con ícono contextual, footer responsive y acciones primaria/secundaria más claras.
- Confirmaciones explícitas en eliminar, bloquear, reportar, cancelar, pagar, resolver y cerrar sesión.
- Logout disponible en mobile y desktop (menú de cuenta), con confirmación; cookie borrada y `/auth/me` devuelve 401.
- Login (contraseña y Google) vuelve a la ruta protegida original mediante `next`; sesión vencida redirige una sola vez a `/ingresar?expired=1`.
- Onboarding incompleto redirige a `/completar-perfil` conservando el destino; home muestra avisos de email, identidad y perfil pendientes.
- Flujo de compra: login vuelve a la publicación, compra bloqueada con guía si falta email/perfil, confirmación previa y próximo paso visible en compras/ventas.
- Placeholders de `Quiénes somos`, `FAQ`, `Términos`, `Privacidad` y `Cookies`.
- Controles de overflow horizontal y estilos base para botones oscuros.
- Movimiento sutil con `motion`: entradas y listas escalonadas, menús y paneles desplegables, y microinteracciones en tarjetas, respetando `prefers-reduced-motion`.
- Taxonomía: “Electrodomésticos” pasó a rubro propio (heladeras, lavado, cocinas, lavavajillas, climatización y otros) y “Electrónica” quedó separada.
- Login, registro y recuperación de contraseña incluyen un botón de ojo para mostrar u ocultar la contraseña.
- `seed:admin` crea o promueve el admin definido por `ADMIN_EMAIL` y `ADMIN_PASSWORD`; antes era un stub sin implementación.
- KYC retirado del panel admin: sin badges, filtros ni cola manual. Los registros se purgaron con la migración `016_purge_kyc_records` y `users.kyc_status` quedó en `not_started`.
- Admin y staff van directo a `/admin` al iniciar sesión; el home dejó de mostrar el panel informativo de áreas de trabajo.
- Se eliminó el “Reembolso manual” de pedidos y pagos, junto con su endpoint. Los reembolsos de dinero solo se crean al resolver una disputa.
- Pagos al vendedor reorganizados: bandeja con Pagar ahora / Por confirmar / Esperando / Revisar, fechas “desde” y “pagar antes del”, acciones “Preparar/Confirmar transferencia” y detalle con paso a paso y datos para copiar.
- El vendedor ve “¿Cuándo cobro?”, fecha límite concreta y estados en lenguaje simple; se quitó “payout” y “SLA” de su vista.
- La cobertura de la compra se explica en un solo lugar: la caja “Compra protegida” de la publicación y la tarjeta “¿Necesitás ayuda con esta compra?” en la compra entregada. Se quitaron las menciones a inconvenientes del home, listados, notificaciones y flujo de cobro del vendedor. “Disputa” se mantiene como nombre formal del canal de soporte.
- hCaptcha retirado del MVP: sin widget, sin campo `hcaptchaToken`, sin variables `HCAPTCHA_*`. El registro queda protegido por rate limit y verificación de email.
- Chat de entrega por orden: botón “Contactar vendedor/comprador” en compras y ventas, `POST /me/orders/:id/chat`, y mensaje de sistema de REBIA al confirmar el pago para coordinar la entrega. El mensaje es neutral (sin código ni plazos); el comprador ve la explicación del código privado en un modal y el vendedor ve la ventana de 48 h solo en su vista y sus notificaciones.
- Preparación de deploy documentada en `docs/PRODUCTION.md`: Neon, Render, Vercel, DNS en Hostinger, Google OAuth, Resend, R2, VAPID y checklist de smoke test. Pendiente ejecutar el despliegue y cargar las variables reales.
- Páginas públicas completas: Cómo funciona, Preguntas frecuentes, Términos y condiciones, Política de privacidad, Política de cookies, Botón de arrepentimiento y Quiénes somos. Identidad legal/fiscal: Alan Rojas Polanco, CUIL 20-39149163-2, responsable inscripto; contacto soporte@marketdesign.shop.
- Moderación: retiro de publicaciones activas o pendientes con motivo (`POST /admin/listings/:id/remove`), notificación al vendedor, resolución de denuncias abiertas y auditoría. La UI de moderación lista pendientes, activas con búsqueda y denuncias.
- Revisión el mismo día (casi inmediata en horario de atención). Al enviar una publicación a revisión se notifica a admin/moderadores por in-app y Web Push; el panel admin tiene “Notificaciones push” para activarlas por dispositivo.
- “Autos y motos” pasa a ser solo repuestos y accesorios: se retiran las subcategorías de vehículos completos y quedan “Repuestos y accesorios de auto” y “Repuestos y accesorios de motos”.
- Catálogo mobile: tocar un rubro muestra primero sus subcategorías y, al elegir una, las publicaciones. El formulario de filtros queda debajo del listado y colapsado tras “Filtros (n)” en mobile; en desktop sigue arriba. El chip del rubro activo se resalta según la URL.
- Pantalla de carga (demo en `/demo/carga`): animación GSAP + SVG donde dos personas caminan, se fusionan y se transforman en un carrito que tiembla; después entran “Estamos personalizando tu experiencia” y estados rotativos. Responsive, con botón Repetir y respeto por `prefers-reduced-motion`. Pendiente conectarla al arranque real mientras despierta la API.
- Intro de arranque en `/`: se muestra en cada carga completa del documento si pasaron 15 minutos desde la última (cookie `rebia_intro` con `Max-Age=900`), y no se repite al navegar dentro de la SPA. La decisión se toma en el servidor, así el overlay ya viene en el primer HTML y el home no parpadea. Consulta `GET /health/db` en paralelo: si la base está despierta, al terminar la animación entra el home sin textos; si está dormida, se muestran los textos y se reintenta hasta 90 s. El feed espera la misma señal para no pedir datos contra Neon dormida.
- Precio con Tasa visible: tarjetas y detalle muestran el precio del producto y el total con Tasa REBIA, calculado con `/config/public` y `calculateTasaArs`. El detalle incluye un ícono de información (click/hover) que explica que la Tasa sostiene la compra protegida. El checkout mantiene el desglose completo. Los reembolsos en dinero devuelven solo el precio del artículo menos cupón, sin Tasa ni punto medio; Talo recibe un `PARTIAL` por ese monto.
- Campana del header con popover de notificaciones: últimas 6, contador de no leídas y “Ver todas”. Al abrir el panel se marcan como leídas al estilo Facebook (actualización optimista y persistencia).
- Pendiente: revisión visual manual en mobile/desktop y definición de la paleta final.

## Leyenda

- `[ ]` pendiente
- `[x]` terminado
- `[~]` en curso
- `[!]` bloqueado

## Documentación inicial

- [x] Relevar modelo de negocio estilo Vinted.
- [x] Cerrar alcance del MVP C2C local.
- [x] Cerrar estructura de la Tasa de REBIA (7% + $500).
- [x] Cerrar modalidades de entrega sin logística integrada.
- [x] Investigar Talo (transferencia, CVU/alias, webhooks, reembolsos).
- [x] Decidir custodia en cuenta de REBIA y payouts manuales.
- [x] Decidir KYC con Didit (plan gratuito).
- [x] Cerrar regateo (-30%, 24 h, no vinculante).
- [x] Cerrar política de devoluciones y reembolsos.
- [x] Cerrar reseñas, follows, feed y chat.
- [x] Definir taxonomía de 9 rubros.
- [x] Crear `AGENTS.md`.
- [x] Crear `TASK.md`.
- [x] Crear `docs/SPEC.md`.
- [x] Crear `docs/ARCHITECTURE.md`.
- [x] Crear `docs/API.md`.
- [x] Crear `docs/DECISIONS.md`.
- [x] Crear `README.md`.

## Avance Fase 0 (2026-11-09)

- Monorepo `revia` con workspaces `@revia/api`, `@revia/web` y `@revia/shared`.
- TypeScript estricto, ESM, ESLint flat, Prettier, commitlint y Husky.
- API Express 4: `envs` con Zod, logger, database, migrator, manejo de errores y `/health`.
- Migración `001_initial` con `users` y `errors`; ciclo down/up verificado en `revia` y `revia_test`.
- Web Next.js 15 + Tailwind 4 + PWA base (layout, home, service worker, manifest, AuthProvider, ErrorBoundary, ProtectedRoute).
- PostgreSQL 16 en Docker (`localhost:5433`) con base `revia` y `revia_test`.
- Verificación: `npm run build`, `npm run build:web`, `npm run lint`, `npm run test` (6 tests) y `/health` 200.
- Imágenes `Dockerfile.api` y `Dockerfile.web` construidas correctamente.
- `docker compose --profile app` levantó API y web: `/health` 200 y web 200 con REBIA.
- Contenedores de app detenidos al cierre; `revia-postgres` queda healthy en `localhost:5433`.
- Git inicializado en rama `dev`; sin commits (pendiente de pedido explícito).
- Auditoría `npm audit --omit=dev`: 5 vulnerabilidades de producción (2 high) en `postcss` vía Next, `zod` y `uuid` vía Sequelize. Revisar upgrades en la fase de hardening.

## Fase 0 — Scaffold, Docker y base técnica

**Objetivo:** monorepo que levanta API, web y PostgreSQL en Docker, con lint, tests base y documentación operativa.

- [x] Crear `package.json` raíz con npm workspaces y scripts.
- [x] Crear `.nvmrc` (Node 22), `.prettierrc.json`, `eslint.config.js`, `commitlint.config.js`.
- [x] Configurar Husky + lint-staged.
- [x] Crear `.gitignore` y `.dockerignore`.
- [x] Crear `docker-compose.yml` con PostgreSQL 16 en `localhost:5433`.
- [x] Crear `docker/initdb/01-create-test-db.sql` con `revia_test`.
- [x] Crear `Dockerfile.api` y `Dockerfile.web`.
- [x] Crear `apps/api`: Express 4 + TypeScript, `envs` con Zod, logger, database, migrator.
- [x] Crear `apps/api/src/errors/*` (AppError, catchAsync, matchers, handler).
- [x] Crear `apps/api/src/modules/logs/*` y tabla `errors`.
- [x] Crear `app.ts`, `index.ts`, `/health`, `/api/v1` con respuesta `REBIA API v1`.
- [x] Crear migración `001_initial` (users + errors).
- [x] Crear `vitest.config.ts` y test base de health.
- [x] Crear `packages/shared` con package.json, constantes y schemas base.
- [x] Crear `apps/web`: Next.js 15 + TypeScript + Tailwind, layout, PWA base.
- [x] Crear cliente API, `AuthProvider`, `ErrorBoundary` y `ProtectedRoute`.
- [x] Crear `.env.example` de API y web.
- [x] Verificar migración down/up en `revia` y `revia_test`.

**DoD:** `npm run docker:up`, `/health`, build de web, `npm run lint` y `npm run test` en verde, migración down/up verificada.

## Fase 1 — Auth, cuenta y 18+

**Objetivo:** registro, verificación de email, login, Google, recuperación y cuenta base.

- [x] Modelos `User`, `AuthIdentity`, `EmailVerificationToken`, `PasswordResetToken`.
- [x] Migración de auth (`002_auth`).
- [x] Registro con fecha de nacimiento, 18+, términos y rate limit por IP.
- [x] Login email + password con bcrypt 12 y JWT 1 día en cookie `httpOnly`.
- [x] Google OAuth 2.0 server-side y vinculación de cuentas.
- [x] Verificación de email (24 h, SHA-256, un uso) y reenvío.
- [x] Forgot/reset (1 h, un solo uso, respuesta genérica).
- [x] `protect`, `restrictTo`, `requireVerifiedEmail`, `requireKycApproved`, `requireOnboardingCompleted`.
- [x] Rate limits de registro/login/forgot.
- [x] Perfil propio editable y perfil público.
- [x] Suspensión de cuentas (bloqueo en login y `protect`; gestión desde admin en Fase 10).
- [x] Páginas `/ingresar`, `/registro`, `/verificar-email`, `/recuperar`, `/configuracion`, `/completar-perfil`.
- [x] Tests de auth, tokens, roles y 18+.

**DoD:** flujo completo registro → verificación → login → recuperación; tests, lint y smoke manual.

## Avance Fase 1 (2026-11-09)

- Migración `002_auth`: `auth_identities`, `email_verification_tokens`, `password_reset_tokens` y columnas de perfil/KYC/onboarding.
- Registro con 18+, términos, bcrypt 12, rate limit y token de verificación SHA-256 de 24 h.
- Login con JWT de 1 día en cookie `httpOnly` (`revia_at`) + hint `revia_session=1`; logout limpia cookies.
- Verificación de email, reenvío y recuperación de contraseña con tokens de un solo uso (1 h).
- Google OAuth server-side con vinculación por email y onboarding pendiente para cuentas nuevas.
- Middlewares `protect`, `restrictTo`, `requireVerifiedEmail`, `requireKycApproved` y `requireOnboardingCompleted`.
- Perfil propio editable (`PATCH /auth/me`) y perfil público (`GET /users/:id`).
- Web: `/registro`, `/ingresar`, `/verificar-email`, `/recuperar`, `/completar-perfil`, `/configuracion`.
- Respecto a colores: se usó una paleta clara y sobria (blanco/neutral/teal), pendiente de rediseño antes de producción.
- Tests: 18 en total (8 auth, 4 money, 4 middlewares, 2 health); `lint`, `build` y migración `002` down/up en `revia` y `revia_test` verdes.
- Smoke real: registro → verificación → login con cookie → `/auth/me` → logout → `401`; Google sin configurar redirige a `google_no_config`.
- Email: con `RESEND_API_KEY` se envía; sin ella, en desarrollo se loguea el link y se devuelve `devVerificationToken`/`devResetToken`.

## Fase 2 — KYC, perfil y cuenta de payout

**Objetivo:** verificar identidad del vendedor y capturar datos de cobro.

- [x] Modelo `KycVerification` y migración (`003_kyc_payout`).
- [x] Integración con Didit: crear sesión, webhook HMAC-SHA256, estados y reintento.
- [x] Fallback de revisión manual (estado `manual_review`; resolución admin en Fase 10).
- [x] Modelo `PayoutAccount` con CBU/CVU/alias y titular.
- [x] Cifrado AES-256-GCM de datos de payout.
- [x] Validación de formato y coincidencia de titular con KYC.
- [x] Endpoints `/kyc/*` y `/me/payout-account`.
- [x] UI de verificación ("Verificación de REBIA") y estado.
- [x] UI de datos de cobro enmascarados.
- [x] Tests de KYC (mock Didit), validación y cifrado.

**DoD:** vendedor verificado puede publicar; payout account válida; Talo/Didit invisibles.

## Avance Fase 2 (2026-11-09)

- Migración `003_kyc_payout`: `kyc_verifications` y `payout_accounts`.
- Didit: `POST /v3/session/` con `vendor_data = user_id`, callback a `/verificacion`, idioma `es` y webhook HMAC-SHA256 (`X-Signature-V2`, ventana de 5 minutos, idempotencia por `event_id`).
- Mapeo de estados de Didit a `pending`, `approved`, `rejected`, `manual_review` y `expired`.
- Modo mock en desarrollo cuando falta `DIDIT_WORKFLOW_ID`: `POST /kyc/session` + `POST /kyc/dev/verify`.
- Payout account con CBU/CVU (22 dígitos) o alias, titular, cifrado AES-256-GCM y enmascarado en respuestas.
- Coincidencia de titular contra el nombre verificado; si no coincide, `pending_review`.
- Web: `/verificacion` (iniciar, estado y simulación dev) y sección de cobros en `/configuracion`.
- Mail service porteado desde Duo LAS y adaptado a REBIA (light/sobrio): verificación, reset, suspensión y KYC aprobado/rechazado/en revisión.
- Tests: 33 en total; `lint`, `build` y migración `003` down/up en `revia` y `revia_test` verdes.
- Smoke real: payout bloqueado sin KYC (403) → sesión mock → aprobación → payout `active` con cuenta enmascarada; `/auth/me` refleja `kycStatus=approved`.
- Nota: la integración real de Didit requiere `DIDIT_API_KEY` y `DIDIT_WORKFLOW_ID`; sin ellos, solo mock local.
- Seed `npm run seed:dev`: usuarios `demo@revia.test`, `pendiente@revia.test`, `vendedor@revia.test` y `admin@revia.test` (contraseña `revia12345`) para probar `/configuracion`, `/verificacion` y `/completar-perfil` sin depender de Google.

## Ajustes post-Fase 2 (2026-11-09)

- [x] Ocultar el rol en `/configuracion` (sigue en la API para permisos y admin).
- [x] Payout: la UI pide **CBU o CVU** (22 dígitos) con tooltip; se quitó el selector de método y el alias visible.
- [x] Foto de perfil desde el dispositivo (`input[type=file]` + `capture="user"`), preview circular y recorte 512×512 WebP.
- [x] Almacenamiento local de avatares en desarrollo (`apps/api/uploads/avatars`) servido desde `/uploads`.
- [x] Campo `seller_verified_at` y badge "Perfil verificado"; el seed `vendedor@revia.test` lo muestra para pruebas.
- [x] Disparar `seller_verified_at` en la primera orden `completed` (Fase 6).
- [x] Avatares migrados a R2 con fallback local en dev/test (`config/r2.ts`); falta solo el dominio propio para producción.
- [x] Historial de compras/ventas y auditoría de la orden (Fase 6).
- [x] Comprobante de payout descargable (Fase 7).
- [x] Errores: body-parser, CORS, Multer, Sequelize y PostgreSQL normalizados; mensajes Zod en español; rate limit global en español.
- [x] Tests de errores: 404, JSON inválido, 422 con campos obligatorios/email/longitud y 401.

## Fase 3 — Categorías, publicaciones, fotos y moderación

**Objetivo:** publicar artículos con fotos y aprobación previa.

- [x] Modelos `Category`, `CategoryAttribute`, `Listing`, `ListingPhoto`, `ListingReport`.
- [x] Migración `005_listings` y seed idempotente de taxonomía (9 rubros, 39 subcategorías, 152 atributos).
- [x] CRUD de publicaciones con estados (`draft`, `pending`, `active`, `rejected`, `paused`, `sold`, `deleted`).
- [x] Upload de fotos (Multer + sharp, mínimo 3, máximo 10, WebP + thumbnail); R2 con fallback local en dev/test.
- [x] Validación de campos y atributos obligatorios por subcategoría.
- [x] Moderación: cola, aprobar, rechazar con motivo y reenviar.
- [x] Pausar, reanudar y eliminar (soft delete).
- [x] Denuncias de publicaciones y resolución por moderación.
- [x] Páginas `/publicar`, `/mis-publicaciones`, `/mis-publicaciones/[id]`, `/publicaciones`, `/publicaciones/[id]` y `/admin/publicaciones`.
- [x] Tests de categorías, publicación, fotos, estados, moderación y permisos.

**DoD:** publicación completa con 3 fotos, aprobación, pausa y rechazo con motivo.

## Avance Fase 3 (2026-11-09)

- Taxonomía idempotente de 9 rubros / 39 subcategorías / 152 atributos (`npm run seed:categories`).
- Modelos y asociaciones de categorías, publicaciones, fotos y denuncias.
- Flujo completo: `draft` → 3+ fotos → `pending` → `active`, con rechazo y reenvío.
- Fotos procesadas con `sharp` (1600 px + thumbnail 400 px, WebP); en dev/test se guardan localmente y con R2 configurado se suben al bucket.
- Moderación mínima en `/admin/publicaciones` con aprobar/rechazar y denuncias; el panel admin completo queda para Fase 10.
- Catálogo público básico y detalle con fotos, atributos, entrega, vendedor y badge verificado.
- Tests: **47/47**; build, lint y migración `005` down/up en `revia` y `revia_test` verdes.
- Smoke real: borrador → 3 fotos → `pending` → aprobación → visible en `GET /listings` con 3 fotos.
- R2 queda listo para producción: solo resta cambiar `R2_PUBLIC_URL` al dominio propio cuando esté disponible; pendiente ampliar filtros de catálogo en Fase 4.

## Fase 4 — Descubrimiento: búsqueda, feed, follows y favoritos

**Objetivo:** encontrar artículos y guardar vendedores.

- [x] Búsqueda con `pg_trgm` sobre título y descripción + filtros por rubro, estado, precio y orden.
- [x] Feed: recomendados público + novedades de vendedores seguidos.
- [x] Modelos `Follow`, `Favorite` y migración `006_social`.
- [x] Endpoints de follows, relación, favoritos y feed.
- [x] Perfil público de vendedor con estadísticas y publicaciones activas.
- [x] UI de catálogo con filtros, detalle, favoritos y perfil de vendedor.
- [x] Optimistic UI en favoritos y seguimiento, con rollback.
- [x] Tests de búsqueda, filtros, follows y favoritos.
- [x] Tests de componentes Next.js con Vitest + Testing Library.

**DoD:** catálogo navegable, búsqueda con filtros, feed y favoritos funcionando.

## Avance Fase 4 (2026-11-09)

- Migración `006_social`: `follows`, `favorites` e índices `pg_trgm` para búsqueda.
- Búsqueda por título/descripción con filtros de rubro, estado, precio, modalidad y orden.
- Feed público de recomendados y feed privado de vendedores seguidos.
- Seguir/dejar de seguir con contador de seguidores y perfil público `/vendedores/[id]`.
- Favoritos con alta/baja idempotente, estado por publicación y página `/favoritos`.
- UI: catálogo con filtros, tarjetas reutilizables, detalle con favorito, feed en inicio y perfil de vendedor.
- Optimistic UI en favoritos y follow, con rollback ante error.
- Tests de componentes Next.js: `VerifiedBadge`, `InfoTooltip`, `ListingFields` y `ListingsPage` (5 tests).
- Tests totales: **50 API + 5 web**; build y lint verdes.
- Migración `006` down/up verificada en `revia` y `revia_test`.
- Smoke real: follow + favorito + feed + búsqueda + perfil de vendedor respondiendo correctamente.

## Fase 5 — Ofertas, chat y notificaciones in-app

**Objetivo:** negociar y coordinar dentro de la plataforma.

- [x] Modelo `Offer` y migración `007` con índice de oferta pendiente única.
- [x] Ofertas: crear, aceptar, rechazar, contraofertar, cancelar y expirar.
- [x] Límite de -30%, 24 h, pago 24 h y 25/día.
- [x] Modelos `Conversation`, `Message` y flags de contacto.
- [x] Chat con polling 3–5 s, paginación por `after` y contador de no leídos.
- [x] Filtro de contacto (advierte y marca, no bloquea).
- [x] Bloquear y denunciar usuarios.
- [x] Modelo `Notification`, centro in-app y marcado de leídas.
- [x] UI de ofertas, chat, notificaciones y acciones en el detalle.
- [x] Tests de ofertas, expiración, chat, filtro y notificaciones.

**DoD:** oferta completa, chat operativo y notificaciones in-app.

## Avance Fase 5 (2026-11-10)

- Migración `007_offers_chat_notifications`: ofertas, conversaciones, mensajes, notificaciones, bloqueos y denuncias de usuarios.
- Ofertas: hasta -30%, 24 h de vigencia, 24 h de pago, 25/día, contraofertas y cancelación.
- Chat por publicación con polling de 4 s, paginación por `after`, no leídos y filtro de contacto.
- Bloqueo y denuncia de usuarios; el bloqueo impide enviar mensajes.
- Notificaciones in-app para ofertas, mensajes, publicaciones y KYC.
- UI: `/ofertas`, `/chat`, `/chat/[id]`, `/notificaciones`, y acciones de oferta/contacto en el detalle.
- Tests: **56 API + 7 componentes web**; build/lint verdes; migración `007` aplicada en `revia` y `revia_test`.
- Smoke real: oferta → aceptada → notificación → chat con filtro → bloqueo → notificaciones leídas.

## Fase 6 — Órdenes, Talo, pago y entrega (48 h)

**Objetivo:** cobrar por transferencia, custodiar y completar la entrega.

- [x] Modelos `Order`, `OrderEvent`, `DeliveryCode`, `Payment`, `PaymentEvent`, `Refund`.
- [x] Migraciones y snapshot de precios/Tasa.
- [x] Crear orden desde publicación u oferta.
- [x] Integración Talo: crear pago, CVU/alias/QR, consultar estado.
- [x] Webhook Talo idempotente y conciliación.
- [x] Estados `pending_payment`, `paid`, `delivered`, `completed`.
- [x] Código de 6 dígitos y validación.
- [x] Ventana de 48 h y job de auto-completado.
- [x] Jobs de expiración de ofertas y pagos.
- [x] UI de checkout, pago, orden y entrega.
- [x] Historial de compras del comprador (`/compras`) con estado y acciones.
- [x] Historial de ventas del vendedor (`/ventas`) con estado, comprador, monto y payout.
- [x] Timeline de la orden visible para comprador y vendedor (auditoría de la operación).
- [x] Setear `seller_verified_at` al completar la primera venta y mostrar el check de perfil verificado.
- [x] Tests de Talo mock, webhook, montos, estados e historiales.

**DoD:** compra pagada por transferencia, entrega validada, orden completada a las 48 h y paneles de compras/ventas con auditoría.

## Avance Fase 6 (2026-11-10)

- Migración `008_orders_payments`: `orders`, `order_events`, `delivery_codes`, `payments`, `payment_events` y `refunds`.
- Snapshot de precios, Tasa y payout; índices parciales contra doble venta y compras activas duplicadas.
- Talo Sandbox integrado: token, creación de pago, CVU/alias, consulta de estado, simulación de transferencia y webhook idempotente.
- Órdenes desde publicación u oferta aceptada; checkout con cotización backend y reintento de pago.
- Estados `pending_payment`, `payment_review`, `paid`, `handover_pending`, `delivered`, `completed`, `cancelled` y `expired`.
- Código de entrega de 6 dígitos cifrado; validación por el vendedor y confirmación del comprador.
- Jobs cada 60 s: expiración de ofertas, reconciliación de pagos vencidos y auto-completado a las 48 h.
- `seller_verified_at` en la primera venta completada.
- UI: checkout, `/compras`, `/compras/[id]`, `/ventas`, `/ventas/[id]`, instrucciones de pago con CVU/alias/QR, código y timeline.
- Tests: **63 API + 11 web**; build/lint verdes; migración `008` down/up verificada.
- Smoke real con Talo Sandbox: oferta aceptada → pago → webhook → código → entrega → orden completada (`npm run smoke:fase5-6`).

## Fase 7 — Payouts manuales, finanzas y conciliación

**Objetivo:** pagar al vendedor con control y auditoría.

- [x] Modelo `Payout` y migración.
- [x] Cola de payouts para `finance`.
- [x] Bloqueo por disputa, reembolso pendiente o datos inválidos.
- [x] Marcar `processing`, `paid` y `failed` con comprobante.
- [x] Auditoría de acciones de finanzas.
- [x] Panel de payout del vendedor con comprobante descargable.
- [x] Resumen de ingresos y auditoría de ventas/payouts para el vendedor y para finanzas.
- [x] Conteo de SLA 48–72 h hábiles.
- [x] Conciliación diaria Talo vs órdenes.
- [x] Tests de payout, bloqueos y auditoría.

**DoD:** payout completo con comprobante, bloqueos y trazabilidad.

## Avance Fase 7 (2026-11-10)

- Migración `009_payouts`: `payouts` y `payout_events` con estados, SLA, operación y auditoría.
- Payout automático al completar la orden; orden `completed` → `payout_pending` al procesar → `paid_out` al pagar.
- Bloqueos por KYC, cuenta faltante/en revisión, titular distinto, disputa o reembolso pendiente.
- Cola de finanzas con filtros, procesamiento, pago con `operationId`, fallo con motivo y reintento.
- Panel del vendedor `/cobros` con resumen, estados, SLA y comprobante descargable.
- Resumen y auditoría de payouts para vendedor y finanzas; cuenta de cobro siempre enmascarada.
- Conciliación Talo diaria + ejecución manual desde finanzas.
- Tests: **71 API + 13 web**; build/lint verdes; migración `009` down/up verificada.
- Smoke real: `npm run smoke:fase7` procesa, paga y descarga el comprobante.

## Fase 8 — Disputas, reembolsos, cupones y reseñas

**Objetivo:** resolver problemas y construir reputación.

- [x] Modelos `Dispute`, `DisputeEvent`, `DisputeEvidence`, `Review`, `Coupon`, `CouponRedemption`.
- [x] Apertura de disputa dentro de 48 h.
- [x] Congelamiento de payout y SLA 72 h.
- [x] Evidencia, mensajes y resolución (`refund_money`, `refund_coupon`, `reject`).
- [x] Reembolso Talo `FULL`/`PARTIAL` e idempotencia.
- [x] Cupón por valor del artículo, 90 días, un uso, sin combinar con ofertas.
- [x] Reseñas bidireccionales con ventana de 30 días.
- [x] UI de disputas, reembolsos y reseñas.
- [x] Tests de disputas, cupones, reembolsos y reseñas.

**DoD:** disputa resuelta con reembolso o cupón; reseñas visibles y moderables.

## Avance Fase 8 (2026-11-10)

- Migración `010_disputes_coupons_reviews`: disputas, eventos, evidencia, cupones, redenciones y reseñas.
- Disputa desde `delivered` dentro de 48 h, con bloqueo de payout y SLA de 72 h.
- Mensajes, evidencia por enlace/texto, oferta del vendedor y resolución por soporte/admin.
- Reembolsos Talo `FULL`/`PARTIAL` idempotentes; orden `refunded` y payout anulado.
- Cupones por valor del artículo, 90 días, un uso, sin ofertas y liberación al cancelar/expirar la orden.
- Reseñas bidireccionales 1-5, ventana de 30 días, promedio público y moderación por denuncia.
- UI: `/disputas`, `/disputas/[id]`, `/admin/disputas`, `/cupones`, `/admin/resenas` y reseñas en compras/ventas/perfil.
- Tests: **82 API + 18 web**; build/lint verdes; migración `010` down/up verificada.

## Fase 9 — PWA, Web Push y emails transaccionales

**Objetivo:** notificar sin app nativa.

- [x] `manifest.webmanifest`, iconos y `sw.js`.
- [x] Suscripción Web Push con VAPID y permiso explícito.
- [x] Envío de push para eventos críticos.
- [x] Poda de suscripciones 404/410.
- [x] Emails Resend: verificación, reset, seguridad de cuenta y resolución de disputas. Resto de operación, pagos, entregas y payouts por in-app + push.
- [x] Página `/notificaciones` y preferencias.
- [x] Tests de push (mock) y emails.
- [ ] Smoke en Android/desktop; documentar límites de iOS.

**DoD:** push y emails funcionando en producción; PWA instalable.

## Avance Fase 9 (2026-11-12)

- Migración `011_push_subscriptions` y modelo `PushSubscription`.
- Endpoints `/push/public-key`, `POST /push/subscribe`, `DELETE /push/subscribe` y `POST /push/test`.
- Envío automático de push al persistir `notifications`; poda de suscripciones inválidas 404/410.
- Registro global de `sw.js`, toggle de permisos y botón de prueba en `/notificaciones`; aviso si VAPID no está configurado.
- Emails de cuenta y resolución de disputas actualizados a la identidad visual; sin emails automáticos del resto de operación.
- `npm run email:test -- --to=...` envía verificación y reset de prueba por Resend.
- Tests: **3 push API + 3 emails API + 18 web**; total **88 API + 18 web**.
- Límite iOS: Web Push requiere iOS 16.4+ y REBIA instalada en la pantalla de inicio.

## Fase 10 — Admin completo y métricas

**Objetivo:** operar REBIA desde un panel.

- [x] Shell admin con RBAC (`moderator`, `support`, `finance`, `admin`).
- [x] Dashboard de métricas.
- [x] Moderación de publicaciones y denuncias.
- [x] Usuarios y KYC.
- [x] Órdenes y reembolsos.
- [x] Payouts.
- [x] Disputas.
- [x] Configuración con whitelist.
- [x] Notificaciones masivas.
- [x] Auditoría.
- [x] Tests de permisos y endpoints admin.

**DoD:** cada rol opera su área sin acceso cruzado indebido.

## Avance Fase 10 (2026-11-13)

- Shell `/admin` propio con navegación filtrada por rol; el header/footer público no se monta en `/admin`.
- Dashboard con usuarios, publicaciones, órdenes, GMV, Tasa, payouts y disputas; serie diaria de 14 días.
- Usuarios: búsqueda, filtros, detalle, cambio de rol, suspensión/reactivación con email y notificación.
- KYC: la cola de revisión manual se retiró del panel mientras KYC está desactivado; el backend queda detrás de `KYC_REQUIRED`.
- Pedidos: listado, detalle, pago, payout, reembolsos e historial; reembolso total/parcial por admin o finanzas.
- Configuración: endpoint público y panel de solo lectura; valores en `DEFAULT_CONFIG`. La tabla `config` no es fuente de verdad.
- Notificaciones masivas por segmento (`all`, `buyers`, `sellers`, `role`) con persistencia y push.
- Auditoría: tabla `audit_logs`, registro de acciones admin/finanzas y consulta paginada.
- Migración `012_config_audit`.
- Tests: **94 API + 18 web**; total **112**.

## Fase 10.5 — Operación manual de pagos

- [x] Documento de diseño `docs/PAYMENTS-OPS.md`.
- [x] Estados operativos, semáforo, pestañas y permisos.
- [x] Decisiones D-056, D-057 y D-058.
- [x] Implementar vista derivada `/admin/pagos` y detalle único.
- [x] Implementar acciones de dos pasos, reembolsos y casos.
- [x] Dejar configuración en solo lectura.
- [x] Tests de estados, colores, permisos, payouts y reembolsos parciales.
- [x] Tests: **100 API + 18 web**; total **118**.
- [x] Seed demo `npm run seed:payments` con casos listo, atención, proceso, disputa, reembolso y pagado.
- [x] Evidencia de disputa limitada a comprador/vendedor; admin ve perfiles completos y tiene un hilo privado separado con cada parte.

## Avance Fase 10.6 (2026-11-15)

- Eliminación de publicaciones con motivo obligatorio y nota para `other`; snapshot en `listing_deletions`.
- Publicaciones vendidas no se eliminan: se archivan con `seller_archived_at` y se ocultan de `Mis publicaciones`.
- Auditoría `/admin/eliminadas` con motivos, vendedor, categoría, valor publicado y valor perdido.
- Migración `014_listing_deletions`; acciones `listing.deleted` y `listing.archived` en auditoría.
- Tests de motivos, snapshot, archivo de vendidas y endpoint admin.
- Evidencia fotográfica de disputas por archivo (JPG/PNG/WebP hasta 5 MB), sin pedir URL.
- Mediación de disputas: inicio manual por soporte o automático al vencer el SLA; cierre del chat directo y continuidad de evidencia e hilos privados.
- Tests: **105 API + 18 web**; total **123**.

## Hardening pre-deploy (2026-11-17)

- Rate limit global de API elevado a 2000/15 min por IP; `/health` y `/uploads` quedan fuera del límite.
- Límites separados: chat 900/15 min por usuario, uploads 60/15 min por usuario y código de entrega 10/15 min por usuario/orden.
- El chat solo marca leído cuando cambia el último mensaje, para reducir polling innecesario.

## Fase 11 — Legales, hardening y deploy

**Objetivo:** salir a producción en Bahía Blanca.

- [x] Términos, privacidad, cookies, “Cómo funciona”, FAQ, arrepentimiento y “Quiénes somos”.
- [ ] Validar figura fiscal (responsable inscripto, factura A/B) con contador.
- [x] Identidad legal/fiscal pública: Alan Rojas Polanco, CUIL 20-39149163-2, responsable inscripto; contacto soporte@marketdesign.shop.
- [ ] CORS, CSP, Helmet y rate limits definitivos.
- [ ] Revisión de secretos y rotación.
- [ ] Migraciones en Neon; backups.
- [ ] Deploy API en Render y web en Vercel.
- [ ] Dominio, DNS, SSL y correo.
- [ ] Configurar webhooks de Talo y Didit con URLs productivas.
- [ ] Render Starter o keep-alive para webhooks/cron.
- [ ] Smoke manual completo (registro, publicación, compra, entrega, payout, disputa).
- [ ] Métricas y alertas mínimas.
- [ ] Publicar `docs/PRODUCTION.md` y `docs/TESTING.md`.

**DoD:** MVP desplegado, smoke completo, sin secretos expuestos y métricas visibles.

## Fixes de producto (2026-12-05)

- Ofertas y contraofertas limitadas a **5 intentos** por comprador/publicación.
- Al agotar los intentos sin acuerdo ni pago, la negociación se **pausa 72 h** para ambos usuarios.
- Durante la pausa el comprador puede comprar al precio publicado o aceptar la **última contraoferta fijada por el vendedor**.
- Migración `018_offer_negotiation_limits`, modelo `OfferNegotiation`, endpoint `POST /offers/:id/pin`, contador e indicador de pausa en `/ofertas`.
- Tests API de límite, reinicio de sesión y fijación de última oferta.
- Ventas: sección "Registrar entrega" con validación inline del código de 6 dígitos, filtro "Entregas pendientes" y acceso directo desde la notificación "Venta pagada" a `/ventas/:id`.

## Backlog posterior (fuera del MVP)

- [ ] Envío integrado con courier.
- [ ] Pago con tarjeta/cuotas.
- [ ] App nativa.
- [ ] Combos/bundles.
- [ ] Vendedores profesionales.
- [ ] Autenticación de artículos de lujo.
- [ ] Suscripciones/destacados pagos.
- [ ] Multi-ciudad.
- [ ] Automatización de payouts.
- [ ] SSE/WebSocket para chat.
