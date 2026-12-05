# REBIA — Registro de decisiones

Formato: `D-XXX · fecha · estado`. Estados: `aceptada`, `revisar`, `reemplazada`.

---

## D-001 · 2026-11-09 · aceptada

**Monorepo con API y web separadas.**

- Contexto: el equipo ya trabaja con monorepos Express+Sequelize (Market Design, Duo LAS) y quiere reutilizar lógica.
- Decisión: `apps/api` (Express + Sequelize), `apps/web` (Next.js 15), `packages/shared` (Zod/tipos), Docker para entornos.
- Consecuencias: más reutilización y despliegues independientes; requiere manejar dos deploy targets y CORS.

## D-002 · 2026-11-09 · aceptada

**TypeScript en API y web.**

- Contexto: los repos de referencia son JavaScript puro; REBIA necesita más seguridad de tipos en un dominio con dinero.
- Decisión: TypeScript estricto en todo el monorepo. Los módulos portados se tipan al migrarse.
- Consecuencias: más trabajo inicial de tipado; menos errores en órdenes, montos y estados.

## D-003 · 2026-11-09 · aceptada

**Sequelize + Umzug con SQL crudo.**

- Contexto: reutilización directa de modelos, servicios y migraciones de Market Design/Duo LAS.
- Decisión: Sequelize 6 con `underscored: true`, `timestamps: true`; migraciones SQL numeradas con Umzug.
- Consecuencias: se evita reescribir la capa de datos; no se usa Prisma.

## D-004 · 2026-11-09 · aceptada

**Pagos con Talo, solo transferencia bancaria.**

- Contexto: Mercado Pago no ofrece el split/custodia buscados y sus tasas son altas; Talo cobra 0,8%–1%.
- Decisión: Talo como procesador. CVU/alias único por orden, webhook y reembolsos.
- Consecuencias: no hay tarjeta ni cuotas; el checkout es asincrónico y exige buena UX de transferencia.

## D-005 · 2026-11-09 · aceptada

**Custodia en la cuenta de REBIA, no split de Talo.**

- Contexto: Split Payments de Talo es beta cerrada, con una única instrucción de payout y hold de 12 h.
- Decisión: todo el dinero entra a la cuenta de REBIA y se distribuye manualmente en el MVP.
- Consecuencias: control total del escrow; mayor carga operativa y riesgo regulatorio a validar.

## D-006 · 2026-11-09 · aceptada

**Tasa de REBIA: 7% + $500, pagada por el comprador.**

- Contexto: la cobertura de reembolsos y mantenimiento debe cubrir costos operativos; 5% + $500 resultaba bajo.
- Decisión: `tasa = round(precio * 7 / 100) + 500` ARS, configurable. Vendedor 0%.
- Consecuencias: ingreso más sano por venta; tickets bajos pagan proporcionalmente más. Se puede ajustar sin tocar código.

## D-007 · 2026-11-09 · aceptada

**Custodia con ventana de 48 h y liberación automática.**

- Contexto: se busca un plazo corto y simple, alineado con las 48 h de Vinted.
- Decisión: 48 h desde `delivered` para reclamar; sin reclamo, la orden pasa a `completed` y habilita el payout.
- Consecuencias: menos tiempo de protección que Vinted en algunos mercados; simple de operar.

## D-008 · 2026-11-09 · aceptada

**Código de entrega de 6 dígitos.**

- Contexto: no hay logística integrada; se necesita prueba de entrega.
- Decisión: el comprador recibe un código y lo entrega al vendedor al recibir; el vendedor lo ingresa. El comprador también puede confirmar con un botón.
- Consecuencias: prueba simple y sin hardware; depende de que el comprador comparta el código.

## D-009 · 2026-11-09 · aceptada

**Tres modalidades de entrega sin logística integrada.**

- Contexto: el MVP es local en Bahía Blanca.
- Decisión: retiro en domicilio ($0), punto medio céntrico ($2.200 fijos) y envío con Uber/Didi coordinado por chat (REBIA no cobra).
- Consecuencias: cero integración logística; la tarifa de punto medio es del vendedor, no de REBIA.

## D-010 · 2026-11-09 · aceptada

**Ofertas: -30%, 24 h, no vinculantes.**

- Contexto: paridad con Vinted, con un límite algo más conservador.
- Decisión: descuento máximo 30%, oferta válida 24 h, pago en 24 h, sin reserva del artículo.
- Consecuencias: negociación ágil sin bloquear stock; puede haber ofertas que no se concreten.

## D-011 · 2026-11-09 · aceptada

**Un artículo por compra.**

- Contexto: simplificar pagos, entregas y disputas en el MVP.
- Decisión: no hay carrito ni bundles.
- Consecuencias: menos conversión por transacción; operación y conciliación simples.

## D-012 · 2026-11-09 · aceptada

**KYC con Didit (plan gratuito) y RENAPER opcional.**\n\n> El precio de producción cambió: ver D-064.

- Contexto: Truora y Didit son pagos; se necesita validar identidad sin costo inicial y sin exponer Talo.
- Decisión: Didit con 500 verificaciones gratis/mes; RENAPER a US$0,20 como opción. La UI muestra "Verificación de REBIA".
- Consecuencias: costo casi nulo al inicio; límite de 500/mes y dependencia de un tercero.

## D-013 · 2026-11-09 · aceptada

**Secreto de proveedores de pago y KYC.**

- Contexto: el vendedor no debe saber que se usa Talo para retener el dinero.
- Decisión: Talo y Didit son internos. La UI habla de "Pago por transferencia" y "Verificación de REBIA".
- Consecuencias: menor fricción y más control de marca; exige disciplina en textos, logs y errores.

## D-014 · 2026-11-09 · aceptada

**Payout manual dentro de 48–72 h hábiles.**

- Contexto: volumen bajo y custodia manual en el MVP.
- Decisión: finanzas transfiere manualmente, con comprobante y auditoría; costo a cargo de REBIA.
- Consecuencias: no escala a gran volumen; requiere proceso operativo y conciliación.

## D-015 · 2026-11-09 · aceptada

**Reembolso: dinero con Tasa o cupón sin Tasa.**

- Contexto: se quiere ofrecer una alternativa que fomente la recompra.
- Decisión: el comprador elige reembolso total (incluye Tasa) o cupón por el valor del artículo sin Tasa (paga Tasa nueva al usarlo).
- Consecuencias: doble opción de resolución; hay que implementar cupones con vencimiento y uso único.
- Actualizada por D-080: el reembolso en dinero ya no incluye la Tasa de REBIA.

## D-016 · 2026-11-09 · aceptada

**Política de devoluciones estilo Vinted.**

- Contexto: el usuario aportó la política de Vinted y pidió replicarla.
- Decisión: el comprador paga el retorno por defecto; el vendedor puede cubrirlo o dar reembolso parcial; 5 días hábiles para despachar; mismas condiciones, accesorios y embalaje.
- Consecuencias: reglas claras y conocidas; REBIA debe mediar con evidencia.

## D-017 · 2026-11-09 · aceptada

**Reseñas bidireccionales al completar.**

- Contexto: reputación para ambos lados.
- Decisión: 1–5 estrellas + comentario, 30 días desde `completed`, una por orden/autor, públicas.
- Consecuencias: más confianza; requiere moderación de reseñas abusivas.

## D-018 · 2026-11-09 · aceptada

**Funciones sociales: favoritos, seguidos y feed.**

- Contexto: paridad con Vinted y tracción.
- Decisión: favoritos, seguir vendedores y feed de recomendados + seguidos.
- Consecuencias: más superficie de producto; se implementa simple, sin ranking avanzado.

## D-019 · 2026-11-09 · aceptada

**Chat con polling y filtro de contacto.**

- Contexto: se quiere evitar cerrar ventas fuera de REBIA sin bloquear la coordinación.
- Decisión: polling cada 3–5 s; se detectan teléfonos, emails, redes, CVU y alias, se advierte y se marca el mensaje.
- Consecuencias: menor carga que WebSocket; el filtro puede tener falsos positivos.

## D-020 · 2026-11-09 · aceptada

**PWA instalable con Web Push.**

- Contexto: se necesita notificar sin app nativa.
- Decisión: Next.js PWA + service worker + `web-push` + VAPID. En iOS requiere instalar y iOS 16.4+.
- Consecuencias: sin costo de tiendas; limitaciones de push en iOS y necesidad de permiso explícito.

## D-021 · 2026-11-09 · aceptada

**Moderación previa de publicaciones.**

- Contexto: catálogo amplio y riesgo de artículos prohibidos.
- Decisión: toda publicación pasa por aprobación manual antes de publicarse.
- Consecuencias: más confianza y control; cuello de botella operativo que habrá que medir.

## D-022 · 2026-11-09 · aceptada

**Solo particulares C2C y solo Bahía Blanca.**

- Contexto: foco del MVP y operación local.
- Decisión: no hay vendedores profesionales ni multi-ciudad.
- Consecuencias: propuesta clara; el crecimiento requiere abrir ciudad y cuentas pro en fases futuras.

## D-023 · 2026-11-09 · aceptada

**Roles administrativos con RBAC.**

- Contexto: separar moderación, soporte y dinero.
- Decisión: `user`, `moderator`, `support`, `finance`, `admin`.
- Consecuencias: menos riesgo operativo; hay que implementar permisos por endpoint.

## D-024 · 2026-11-09 · aceptada

**Figura fiscal: monotributo + factura C.**

- Contexto: inicio simple en Argentina.
- Decisión: REBIA factura C por la Tasa; validar IVA/percepciones con contador.
- Consecuencias: simple al inicio; revisar al crecer o al facturar a empresas.
- **Superada por D-073 (2026-11-30):** el titular opera como responsable inscripto y la facturación se emite según la condición fiscal del comprador (A/B), a validar con contador.

## D-025 · 2026-11-09 · aceptada

**Reutilización de infraestructura de Market Design y Duo LAS.**

- Contexto: ambos repos ya resuelven auth, errores, push, PWA, deploy y convenciones.
- Decisión: portar patrones y módulos a TypeScript, sin copiar reglas de negocio ajenas.
- Consecuencias: acelera el desarrollo; exige revisar y tipar cada módulo portado.

## D-026 · 2026-11-09 · aceptada

**Inicio de la ventana de 48 h.**

- Contexto: se eligió "desde confirmación del comprador" y también código de entrega.
- Decisión: el código/QR de 6 dígitos validado marca `delivered` y desde ahí corren las 48 h. El comprador puede confirmar antes con el botón "Recibí el artículo".
- Consecuencias: operativamente simple y trazable; el vendedor depende de que el comprador comparta el código.

## D-027 · 2026-11-09 · aceptada

**Render free al inicio.**

- Contexto: el presupuesto inicial es US$0–20/mes y el volumen esperado es bajo.
- Decisión: usar Render free al inicio, aceptando que el servicio duerme por inactividad. Se documenta la limitación de webhooks/cron y se migra a Starter cuando el volumen lo justifique.
- Consecuencias: costo cero al inicio; posibles cold starts y webhooks demorados. Monitorear y migrar antes de campañas grandes.

## D-028 · 2026-11-09 · aceptada

**Persistencia del JWT en cookie httpOnly.**

- Contexto: `localStorage` es vulnerable a XSS; se prioriza seguridad sobre paridad con los repos anteriores.
- Decisión: JWT en cookie `httpOnly` (`revia_at`), `Secure` en producción, `SameSite=None` para cross-site Render/Vercel y `SameSite=Lax` en local. Cookie no sensible `revia_session=1` como hint para el frontend. CORS con `credentials` y verificación de `Origin` para CSRF. Bearer queda soportado solo para tests/herramientas.
- Consecuencias: más seguro frente a XSS; requiere CORS con credenciales, protección CSRF y cuidado con el dominio de la cookie.

## D-029 · 2026-11-09 · aceptada

**Onboarding obligatorio para cuentas creadas con Google.**

- Contexto: Google aporta email y nombre, pero no fecha de nacimiento ni aceptación de términos.
- Decisión: las cuentas nuevas con Google se crean con `onboarding_completed=false`, `birth_date` y `accepted_terms_at` nulos. Tras el callback se redirigen a `/completar-perfil`, donde completan edad y términos. El resto de las acciones de negocio exige `requireOnboardingCompleted`.
- Consecuencias: cumple 18+ sin bloquear el alta con Google; suma un paso de onboarding.

## D-030 · 2026-11-09 · aceptada

**Tokens de desarrollo para probar email sin Resend.**

- Contexto: en local/test no hay proveedor de email configurado.
- Decisión: cuando `NODE_ENV !== production`, `register`, `resend-verification` y `forgot-password` devuelven `devVerificationToken`/`devResetToken`. Si falta `RESEND_API_KEY`, el link se loguea en consola. En producción nunca se exponen tokens en respuestas.
- Consecuencias: permite smoke manual completo; exige no filtrar los tokens en producción.

## D-031 · 2026-11-09 · aceptada

**KYC con Didit + modo mock de desarrollo.**

- Contexto: Didit requiere `workflow_id` y cuenta configurada; el MVP necesita validar identidad y permitir pruebas locales sin credenciales.
- Decisión: `POST /v3/session/` con `vendor_data = user_id`, callback a `/verificacion` y webhook HMAC-SHA256 (`X-Signature-V2`, ventana de 5 minutos). Sin `DIDIT_WORKFLOW_ID` y fuera de producción, el flujo entra en modo mock y se aprueba/rechaza con `/kyc/dev/verify`.
- Consecuencias: integración real lista para producción sin bloquear el desarrollo; el modo mock está prohibido en producción.

## D-032 · 2026-11-09 · aceptada

**Datos de payout cifrados con AES-256-GCM.**

- Contexto: CBU/CVU/alias son datos sensibles y no deben quedar en texto plano.
- Decisión: cifrado a nivel aplicación con `PAYOUT_ENCRYPTION_KEY` de 32 bytes (hex o base64). En desarrollo, si falta la clave, se deriva de `JWT_SECRET`; en producción es obligatoria. La API solo devuelve datos enmascarados.
- Consecuencias: mayor seguridad y cumplimiento; rotar la clave requiere migración de datos cifrados.

## D-033 · 2026-11-09 · aceptada

**Búsqueda con `pg_trgm` y feed simple.**

- Contexto: el MVP necesita búsqueda por texto y un feed sin infraestructura extra.
- Decisión: índices GIN `pg_trgm` sobre título/descripción y `ILIKE`; feed público de activos recientes y feed privado de vendedores seguidos. Sin Elasticsearch ni motor de recomendación.
- Consecuencias: búsqueda suficiente para el catálogo local; se puede migrar a `tsvector` o ranking si el volumen lo exige.

## D-034 · 2026-11-09 · aceptada

**Tests de componentes Next.js con Vitest + Testing Library.**

- Contexto: los tests actuales cubren la API; el frontend no tenía cobertura automatizada.
- Decisión: Vitest con `jsdom`, Testing Library y JSX automático de esbuild. Se testean componentes compartidos y una página real de App Router con `apiFetch` mockeado.
- Consecuencias: se detectan regresiones de UI antes del smoke manual; no se reemplaza la prueba end-to-end del navegador.

## D-035 · 2026-11-10 · aceptada

**Ofertas bidireccionales con contraoferta.**

- Contexto: el vendedor debe poder responder una oferta con otro precio, y el comprador debe poder aceptar esa contraoferta.
- Decisión: cada oferta guarda `direction` (`buyer_to_seller` / `seller_to_buyer`) y `parent_offer_id`. El destinatario puede aceptar, rechazar o contraofertar; el creador puede cancelar. Límite -30%, 24 h, pago 24 h y 25/día.
- Consecuencias: el flujo de negociación queda completo sin crear órdenes; el checkout de la oferta aceptada llega en la Fase 6.

## D-036 · 2026-11-10 · aceptada

**Chat con polling y notificaciones in-app.**

- Contexto: sin logística integrada, el chat es el canal para coordinar la entrega.
- Decisión: polling cada 4 s, conversación por publicación/comprador/vendedor, filtro de contacto que advierte y marca, y notificaciones persistidas en `notifications`. El push queda para la Fase 9.
- Consecuencias: operación simple y compatible con Render free; el polling se puede migrar a SSE/WebSocket si crece.

## D-037 — 2026-11-10 — aceptada

**Talo con URLs fijas y credenciales `client_id`/`client_secret`.**

- Contexto: el panel de Talo no muestra una “API URL”; las credenciales no son una API key.
- Decisión: usar `https://sandbox-api.talo.com.ar` en desarrollo y `https://api.talo.com.ar` en producción. El token se obtiene con `POST /users/{user_id}/tokens` y `client_id`/`client_secret`; el pago se crea con `user_id` en el body.
- Consecuencias: configuración explícita en `apps/api/.env`; `TALO_API_URL` ya no debe apuntar a producción en desarrollo.

## D-038 — 2026-11-10 — aceptada

**Estado `payment_review` para pagos que no coinciden.**

- Contexto: Talo puede devolver `OVERPAID`/`UNDERPAID` o el artículo puede dejar de estar disponible al acreditarse el pago.
- Decisión: agregar `payment_review` a los estados de orden. La orden queda retenida, no se emite código ni se marca la publicación como vendida, y finanzas la resuelve manualmente.
- Consecuencias: evita liberar entregas con montos incorrectos o doble venta; requiere una cola de revisión en Fase 7.

## D-039 — 2026-11-10 — aceptada

**Confirmación del comprador completa la orden.**

- Contexto: el botón “Recibí el artículo” debe liberar el pago sin esperar 48 h.
- Decisión: `POST /me/orders/:id/confirm-receipt` marca `delivered` y `completed` en la misma transacción, setea `completed_at` y habilita el payout pendiente. El código del vendedor sigue marcando `delivered` y deja correr las 48 h.
- Consecuencias: el comprador puede cerrar la compra antes; la ventana de reclamo solo aplica al flujo de código.

## D-040 — 2026-11-10 — aceptada

**Código de entrega cifrado y bloqueo de doble venta.**

- Contexto: el código es un secreto de autorización y dos compradores podrían pagar la misma publicación.
- Decisión: guardar `code_hash` SHA-256 y `code_encrypted` AES-256-GCM; el comprador puede recuperarlo desde la API. Índices únicos parciales impiden más de una orden activa por publicación y más de una compra activa por comprador/publicación.
- Consecuencias: el código no se guarda en texto plano y la carrera de doble pago se resuelve con `payment_review`.

## D-041 — 2026-11-10 — aceptada

**Webhook local manual y webhook público en producción.**

- Contexto: Talo valida que `webhook_url` sea HTTPS público y rechaza `localhost`.
- Decisión: en desarrollo no se envía `webhook_url`; el smoke `npm run smoke:fase5-6` simula la transferencia y llama al webhook local. En producción `API_URL` debe ser HTTPS público y el webhook incluye `?token=TALO_WEBHOOK_SECRET`.
- Consecuencias: el flujo local es reproducible sin túnel; producción requiere dominio y secreto configurados.

## D-042 — 2026-11-10 — aceptada

**Payout creado al completar la orden y orden `completed` hasta el procesamiento.**

- Contexto: el comprador y el vendedor necesitan ver la compra como completada sin esperar a finanzas, y finanzas necesita una cola separada.
- Decisión: al completar la orden se crea un `Payout` en `pending`; la orden sigue `completed`. Al iniciar procesamiento la orden pasa a `payout_pending` y al pagarse a `paid_out`. Un fallo vuelve la orden a `completed` para reintentar.
- Consecuencias: la UI de compras no cambia de significado y la cola de finanzas queda independiente.

## D-043 — 2026-11-10 — aceptada

**Bloqueos explícitos y cuenta de cobro enmascarada.**

- Contexto: un payout no puede ejecutarse con datos inválidos, KYC pendiente, disputa o reembolso abierto.
- Decisión: el payout guarda `block_reason` con códigos (`payout_account_missing`, `holder_mismatch`, `refund_pending`, etc.). La API devuelve solo la cuenta enmascarada; el CBU/CVU/alias completo nunca sale en respuestas.
- Consecuencias: finanzas ve el motivo del bloqueo y el vendedor puede corregir su cuenta; la transferencia manual se ejecuta con el proceso seguro de finanzas.

## D-044 — 2026-11-10 — aceptada

**SLA de payout en días hábiles.**

- Contexto: la promesa es 48-72 horas hábiles desde `completed`.
- Decisión: calcular `sla_due_at` sumando tres días hábiles en zona `America/Argentina/Buenos_Aires`, sin fines de semana. No se descuentan feriados en el MVP.
- Consecuencias: el panel muestra vencimientos realistas; feriados se ajustan manualmente por finanzas.

## D-045 — 2026-11-10 — aceptada

**Conciliación Talo diaria y bajo demanda.**

- Contexto: Talo puede perder o demorar webhooks, y finanzas necesita ver diferencias.
- Decisión: job diario que revisa pagos de los últimos 7 días y endpoint `POST /admin/payouts/reconcile` para ejecutarlo manualmente. Las diferencias se reprocesan con la misma lógica idempotente de pagos.
- Consecuencias: menor riesgo de pagos sin conciliar; el endpoint acota a 50 pagos por corrida para no saturar Talo.

## D-046 — 2026-11-10 — aceptada

**Disputa única por orden y ventana de 48 h.**

- Contexto: el comprador debe reclamar solo después de recibir y dentro del plazo de protección.
- Decisión: una orden admite una sola disputa, abierta únicamente en `delivered` y antes de `claim_window_ends_at`. La orden pasa a `disputed` y el payout se bloquea.
- Consecuencias: evita reclamos tardíos o duplicados; una disputa rechazada completa la orden y habilita el payout.

## D-047 — 2026-11-10 — aceptada

**Reembolsos Talo FULL/PARTIAL con registro local.**

- Contexto: finanzas debe poder devolver dinero sin exponer Talo al usuario y sin duplicar reembolsos.
- Decisión: `refund_money` usa la API de Talo; se registra `refunds` con `provider_refund_id`, estado y monto. Solo se permite un reembolso `PENDING` por pago. La conciliación diaria actualiza el estado.
- Consecuencias: trazabilidad y bloqueo de doble reembolso; si Talo falla, la disputa no se cierra.

## D-048 — 2026-11-10 — aceptada

**Cupón como crédito del artículo y no combinable con ofertas.**

- Contexto: el cupón de reembolso debe servir para una compra futura sin canjearse por dinero.
- Decisión: el cupón cubre el valor del artículo (sin Tasa ni punto medio), vence a los 90 días, se usa una vez y no se combina con ofertas. Se reserva al crear la orden y se libera si la orden se cancela o vence.
- Consecuencias: el comprador paga Tasa y logística; el vendedor cobra igual; REBIA financia el cupón.

## D-049 — 2026-11-10 — aceptada

**Evidencia de disputa por enlace/texto en el MVP.**

- Contexto: subir archivos de evidencia agrega storage y moderación adicionales.
- Decisión: la API acepta `kind` (`image`, `video`, `text`, `link`), `url` y/o `body`. La UI permite pegar enlaces o describir la evidencia. La carga de archivos queda para una fase posterior.
- Consecuencias: flujo completo sin nuevo storage; se puede migrar a uploads con R2 más adelante.

## D-050 — 2026-11-10 — aceptada

**Reseñas bidireccionales con moderación.**

- Contexto: la reputación es parte de la confianza y debe poder moderarse.
- Decisión: comprador y vendedor pueden reseñar una orden completada dentro de 30 días, una vez por autor. Las reseñas son públicas, tienen promedio y pueden ocultarse tras una denuncia.
- Consecuencias: reputación visible y auditable; no hay edición de reseñas, solo ocultamiento por moderación.

## D-051 - 2026-11-12 - aceptada

**Email solo para cuenta y seguridad; operación por push/in-app.**

- Contexto: enviar un email por cada compra, pago, entrega o payout satura el servicio de mails y duplica las notificaciones.
- Decisión: Resend se reserva para verificación de email, recuperación de contraseña y avisos críticos de seguridad. Los eventos de operación se notifican in-app y por Web Push. Los comprobantes PDF se descargan desde la cuenta y no se envían automáticamente.
- Consecuencias: menor volumen de emails, una sola fuente de verdad para eventos operativos y menos riesgo de spam.

## D-052 - 2026-11-12 - aceptada

**Push por dispositivo y VAPID opcional en desarrollo.**

- Contexto: las notificaciones in-app ya existen, pero el MVP necesita avisar sin app nativa y sin depender del email operativo.
- Decisión: cada suscripción Web Push se guarda por dispositivo en `push_subscriptions`. El backend envía push después de persistir la notificación y poda endpoints inválidos 404/410. Sin claves VAPID el sistema sigue funcionando en desarrollo, pero el frontend muestra push como no configurado.
- Consecuencias: producción requiere VAPID; iOS 16.4+ solo recibe push con la PWA instalada en la pantalla de inicio.

## D-053 - 2026-11-13 - aceptada

**Resolución de disputas también por email.**

- Contexto: la resolución de una disputa afecta dinero, plazos y confianza de comprador y vendedor; el push puede perderse o no estar instalado.
- Decisión: al resolver una disputa se envía email a comprador y vendedor con el resultado, el motivo y el enlace al caso, además de la notificación in-app/push existente. Es la única excepción operativa al criterio de D-051.
- Consecuencias: ambas partes tienen constancia del cierre; el email no se usa para el resto de eventos operativos.

## D-054 - 2026-11-13 - aceptada

**Configuración operativa con whitelist y fallback a defaults.**

- Contexto: la Tasa, límites de ofertas, ventanas y SLA deben poder ajustarse sin deploy.
- Decisión: los valores viven en la tabla `config`; `GET /config` y `PUT /config` están limitados a admin y solo aceptan `CONFIG_KEYS`. Si una clave falta, el backend usa `DEFAULT_CONFIG`. Los cambios aplican a operaciones nuevas, no a snapshots existentes.
- Consecuencias: Tasa y reglas críticas dejan de estar hardcodeadas; toda edición queda auditada.

## D-055 - 2026-11-13 - aceptada

**Auditoría administrativa centralizada.**

- Contexto: las acciones de admin y finanzas necesitan trazabilidad más allá de los eventos de dominio.
- Decisión: `audit_logs` registra actor, acción, entidad, resumen, datos, IP y user agent. Se escribe desde servicios/controladores admin y se consulta con `GET /admin/audit-logs` (solo admin). Los logs son inmutables.
- Consecuencias: se pueden reconstruir decisiones operativas sin exponer tokens ni datos sensibles.

## D-056 - 2026-11-14 - aceptada

**Vista operativa única para pagos manuales.**

- Contexto: el operador tenía que revisar Pedidos, Finanzas y Disputas para decidir si pagar, y los estados técnicos no explicaban la acción siguiente.
- Decisión: la operación de dinero se presenta como una vista derivada de "Pagos" por venta, con un estado humano, un semáforo de acción y una única acción principal. Disputas y reembolsos se muestran como bloqueos del mismo caso, no como módulos separados para finanzas. La vista se calcula desde las entidades actuales; no se crea un estado paralelo que pueda divergir.
- Consecuencias: menos saltos entre pantallas, operadores sin conocimiento técnico pueden decidir; el detalle técnico y la auditoría siguen disponibles. El diseño detallado vive en `docs/PAYMENTS-OPS.md`.

## D-057 - 2026-11-14 - aceptada

**Configuración visible pero no editable desde el panel.**

- Contexto: cambiar Tasa, ventanas y SLA desde una sesión admin es demasiado riesgoso para el MVP.
- Decisión: el panel muestra los valores efectivos, pero no permite editarlos. La fuente de verdad pasa a `DEFAULT_CONFIG` en código; modificar un valor requiere cambio y deploy. Se retiran `PUT /config` y el formulario de edición. Reemplaza la parte editable de D-054.
- Consecuencias: menos riesgo operativo y cambios auditables por Git; la tabla `config` deja de ser fuente de verdad y queda solo para lectura/observabilidad temporal.

## D-058 - 2026-11-14 - aceptada

**Detalles de la operación de pagos.**

- Contexto: la vista única necesita reglas claras para no reintroducir ambigüedad.
- Decisión: el pago al vendedor mantiene dos pasos explícitos (iniciar y confirmar transferencia); “Con atención” y “No pagar” son pestañas separadas; soporte ve Pagos en modo lectura; los reembolsos parciales fuera de disputa se permiten en las etapas ya soportadas y requieren tests específicos.
- Consecuencias: el operador distingue espera de conflicto y de pago en curso; no se duplican transferencias; los parciales quedan marcados como área a testear.

## D-059 - 2026-11-15 - aceptada

**Eliminación con motivo y archivo de publicaciones vendidas.**

- Contexto: el vendedor no podía quitar de su panel una publicación vendida sin romper la orden, y las eliminaciones no dejaban rastro para entender demanda no concretada.
- Decisión: las publicaciones no vendidas se eliminan con `reasonCode` y `reasonNote` opcional; se guarda un snapshot en `listing_deletions` para auditoría interna. Las vendidas no se eliminan: se archivan con `seller_archived_at` y desaparecen de `Mis publicaciones`, pero conservan orden, chat, disputa, reseñas y payout. Moderación y admin consultan las eliminadas en `/admin/eliminadas`.
- Consecuencias: no se rompe historial transaccional, el vendedor limpia su panel y REBIA obtiene una señal de lost-sales sin exponer motivos al comprador.

## D-060 - 2026-11-15 - aceptada

**Evidencia fotográfica de disputas por archivo, no por URL.**

- Contexto: pedirle al comprador una URL para adjuntar una foto no es usable y excluye a quien tiene la evidencia en el teléfono. D-049 había dejado la carga de archivos para una fase posterior.
- Decisión: `POST /disputes/:id/evidence/image` recibe `multipart/form-data` con el campo `image`, procesa JPG/PNG/WebP de hasta 5 MB con `sharp`, guarda un WebP de hasta 1600 px y registra `dispute_evidence.kind = 'image'`. La UI muestra un selector de archivo para imágenes; enlaces y texto siguen disponibles para otros tipos de evidencia. Reemplaza la parte de D-049 que pedía una URL para imágenes.
- Consecuencias: el comprador y el vendedor pueden adjuntar evidencia desde el dispositivo; se mantiene el límite de 5 MB y el mismo storage local/R2 previsto para fotos de publicaciones.

## D-061 - 2026-11-15 - aceptada

**Mediación de disputas con chat directo cerrado.**

- Contexto: en el reclamo las partes necesitan verse, responder y aportar pruebas, pero la conversación libre puede escalar y entorpecer la resolución. Vinted y Mercado Libre mantienen el caso visible y derivan a soporte o mediación cuando no hay acuerdo.
- Decisión: la disputa conserva una etapa de reclamo con motivo y evidencia visibles para ambas partes. Si no hay acuerdo o vence el SLA de 72 h, pasa a mediación con `mediation_started_at`: se bloquean los mensajes directos (`409`), pero se mantienen la evidencia y los hilos privados con soporte. Soporte puede iniciar la mediación manualmente o se activa de forma diferida al consultar una disputa vencida.
- Consecuencias: se evita la escalada sin dejar a las partes sin defensa ni acceso a las pruebas; soporte conserva el control del caso y la trazabilidad.

## D-062 - 2026-11-17 - aceptada

**Cloudflare R2 como storage de producción con fallback local.**

- Contexto: el disco de Render es efímero y las fotos de publicaciones, avatares y evidencia de disputas se guardaban localmente. Las credenciales R2 ya estaban reservadas en el entorno pero sin integración.
- Decisión: `config/r2.ts` encapsula `@aws-sdk/client-s3` y expone `isR2Enabled`, `uploadObject` y `buildPublicUrl`. Si las cinco variables `R2_*` están presentes y `NODE_ENV` no es `test`, los tres flujos suben a R2 con claves `listings/…`, `avatars/…` y `disputes/…`; en caso contrario siguen usando `apps/api/uploads/`. `R2_PUBLIC_URL` permite cambiar de `r2.dev` a un dominio propio/CDN sin tocar código. En producción sin R2 se emite un warning al arrancar.
- Consecuencias: los tests no dependen de la red ni de credenciales; el entorno local funciona sin R2; las URLs guardadas en DB conservan el host con el que se subieron, por lo que un cambio de dominio afecta solo a assets nuevos salvo migración explícita.

## D-063 - 2026-11-24 - aceptada

**Rebrand de REVIA a REBIA y contacto compartido con Market Design.**

- Contexto: el dominio de REVIA con V no está disponible; Market Design es la startup paraguas para marketplaces y ya cuenta con dominio y correo propio.
- Decisión: la marca pública pasa a **REBIA**. El correo de soporte y contacto es `soporte@marketdesign.shop`. Se mantienen los identificadores técnicos `@revia/*`, `revia_at`, `revia_*` y las bases `revia`/`revia_test` para no romper el entorno local ni las migraciones existentes.
- Consecuencias: la UI, emails, documentación y metadatos usan REBIA; el remitente real de emails queda sujeto a que `marketdesign.shop` esté verificado en Resend. El dominio web/API de producción se define por separado.

## D-064 - 2026-11-25 - aceptada

**Didit: Sandbox gratis y costo por verificación en producción.**

- Contexto: la documentación asumía 500 verificaciones gratuitas por mes. El panel actual de Didit muestra **USD 0,33 por full ID check** y aclara que el Sandbox es sin costo.
- Decisión: usar Didit Sandbox para desarrollo y asumir el costo de producción por cada verificación de identidad de vendedor. RENAPER sigue siendo opcional y puede agregar costo. El vendedor no paga la verificación; el costo se absorbe en la Tasa de REBIA.
- Consecuencias: el costo es variable y bajo por alta de vendedor, pero requiere presupuesto y control de intentos. Sin presupuesto o ante fallas del proveedor, se usa revisión manual.

## D-065 - 2026-11-25 - aceptada

**KYC temporalmente desactivado en el MVP.**

- Contexto: Didit no tiene verificación de producción gratuita; el Sandbox no valida identidad real y la producción cuesta por verificación.
- Decisión: `KYC_REQUIRED=false` por ahora. Publicar, configurar cobros y recibir payouts requiere email verificado y onboarding completo, pero no KYC. La integración Didit, el workflow, el webhook y la opción de revisión manual quedan implementados detrás del flag.
- Consecuencias: menor fricción y costo cero de identidad al inicio; baja la barrera contra suplantación y fraude. Reactivar `KYC_REQUIRED=true` en API y `NEXT_PUBLIC_KYC_REQUIRED=true` en web cuando haya presupuesto. Los usuarios con KYC ya aprobado conservan su estado.

## D-066 - 2026-11-25 - aceptada

**Electrodomésticos como rubro propio.**

- Contexto: los electrodomésticos grandes estaban dentro de “Electrodomésticos y electrónica”, un nombre que mezclaba categorías y no era claro para el comprador.
- Decisión: “Electrodomésticos” pasa a ser un rubro de primer nivel con las subcategorías Heladeras y freezers, Lavarropas y secarropas, Cocinas, hornos y anafes, Lavavajillas, Climatización y Otros electrodomésticos. El rubro de electrónica queda como “Electrónica” con celulares, computación, audio y video, TV y pequeños electrodomésticos.
- Consecuencias: la taxonomía pasa a 9 rubros. El seed migra publicaciones de la subcategoría anterior `electronica-linea-blanca` a `linea-blanca-otros` y desactiva la categoría vieja; no se eliminan datos. Los slugs `linea-blanca*` se conservan por compatibilidad, pero el nombre visible es “Electrodomésticos”. Los atributos incluyen medidas además de marca, modelo, garantía y accesorios.

## D-067 - 2026-11-26 - aceptada

**Purga de KYC y retiro del panel admin.**

- Contexto: KYC está desactivado por falta de verificación de producción gratuita, pero el panel admin seguía mostrando estados, badges y una cola de revisión manual.
- Decisión: eliminar los registros de `kyc_verifications`, resetear `users.kyc_status` a `not_started` y quitar KYC de la UI administrativa (resumen, usuarios, detalle de usuario, disputas y cola de verificaciones). Las etiquetas de payout pasan a “Titular coincide” sin mencionar KYC.
- Consecuencias: la migración `016_purge_kyc_records` es irreversible; si se reactiva KYC, las cuentas empiezan sin verificación y deben iniciar el flujo de nuevo. `seller_verified_at` no se toca porque es una marca distinta de perfil verificado. El código, los endpoints y el flag `KYC_REQUIRED` permanecen para una futura reactivación.

## D-068 - 2026-11-26 - aceptada

**Reembolsos solo a través de una disputa.**

- Contexto: el panel admin tenía un reembolso manual directo desde pedidos y pagos, con monto y motivo. Eso permitía devolver dinero sin reclamo, sin evidencia y sin el SLA de disputas.
- Decisión: eliminar el reembolso manual de la UI y el endpoint `POST /admin/orders/:id/refund`. Los reembolsos de dinero solo se crean al resolver una disputa con `refund_money`; el reembolso con cupón sigue el mismo flujo de disputa.
- Consecuencias: finanzas ya no puede devolver dinero por fuera de una disputa. Los casos operativos deben abrir o resolver una disputa, o seguir la política de cancelación. Se mantiene el historial de reembolsos existentes y la timeline de pagos.

## D-069 - 2026-11-26 - aceptada

**Claridad operativa del pago al vendedor.**

- Contexto: la bandeja de pagos mezclaba estados operativos, estados de la orden, SLA, bloqueos y acciones. “Pago” se usaba para el pago del comprador, para preparar la transferencia y para confirmarla.
- Decisión: ordenar la información alrededor de una pregunta: “¿Puedo transferirle a este vendedor ahora?”. La bandeja separa **Pagar ahora**, **Por confirmar**, **Esperando**, **Revisar**, **No transferir** y **Transferidos**. Cada caso muestra desde cuándo y hasta cuándo pagar, una explicación breve y una sola acción principal. El detalle usa un paso a paso: venta completada → preparar transferencia → transferir → confirmar. El vendedor ve “¿Cuándo cobro?” y una fecha límite concreta.
- Consecuencias: se distingue “pago del comprador” de “transferencia al vendedor” y “reembolso”. Las acciones pasan a “Preparar transferencia” y “Confirmar transferencia”. No cambian las reglas de negocio ni los plazos; solo se hacen visibles y se elimina la jerga interna de la UI del vendedor.

## D-070 - 2026-11-26 - aceptada

**Sin CAPTCHA en el MVP.**

- Contexto: hCaptcha estaba configurado como opcional en la API, pero no se renderizaba en la web y `HCAPTCHA_ENABLED=false`. Google OAuth ya es la vía principal de registro e ingreso.
- Decisión: retirar hCaptcha del MVP. Se eliminan la verificación en la API, el campo `hcaptchaToken`, las variables de entorno y la documentación asociada. El registro con email queda protegido por rate limit por IP (5 intentos por hora) y verificación de email obligatoria antes de operar.
- Consecuencias: menor fricción y menos configuración. Google OAuth no protege por sí solo el registro con email/contraseña; si aparece abuso automatizado, se reevalúa con Cloudflare Turnstile u otra alternativa invisible.

## D-071 - 2026-11-27 - aceptada

**Chat de entrega por orden y mensaje de sistema de REBIA.**

- Contexto: al confirmarse el pago, comprador y vendedor recibían notificaciones y el código, pero no había un acceso directo al chat de la orden. Coordinar la entrega dependía de encontrar la publicación o abrir el chat manualmente.
- Decisión: agregar `POST /me/orders/:id/chat` para abrir o reutilizar la conversación de la orden. Al confirmarse el pago, el backend crea esa conversación y agrega un mensaje de sistema de REBIA que explica que el chat queda abierto para coordinar la entrega. Los mensajes de sistema usan `is_system=true`, `sender_id=null`, se muestran como “REBIA” y cuentan como no leídos. Las notificaciones de pago enlazan al chat.
- Consecuencias: no se crea un usuario ficticio de REBIA; el modelo de mensajes ahora admite remitente nulo solo para mensajes de sistema. El código de entrega sigue siendo exclusivo del comprador y el vendedor lo valida. La conversación puede existir antes del pago si alguna parte abre el chat; el mensaje de sistema se agrega igual al confirmarse.

## D-072 - 2026-11-27 - aceptada

**Código de entrega privado y plazos explicados solo al vendedor.**

- Contexto: el mensaje de sistema del chat y la vista del comprador explicaban el código de 6 dígitos y la ventana de 48 h con demasiado detalle. Eso expone información sensible en un chat compartido y le permite al comprador administrar el plazo de reclamo a su favor.
- Decisión: el mensaje de sistema al confirmar el pago queda neutral: solo avisa que el chat está abierto para coordinar la entrega. La explicación del código (privado, de un solo uso, se muestra en persona y no por chat ni captura) vive en un modal dentro de la compra. La ventana de 48 h se explica solo al vendedor, en su vista de venta y en sus notificaciones; el comprador ve que puede reclamar, sin el plazo exacto ni la cuenta regresiva.
- Consecuencias: el comprador conserva el derecho y el acceso a la disputa dentro de la ventana, pero no ve el vencimiento. El vendedor entiende cuándo se libera su cobro. Si se necesita comunicar el plazo al comprador por motivos legales, se hace fuera del chat compartido y con aprobación de producto.

## D-073 - 2026-11-30 - aceptada

**Identidad legal, fiscal y páginas públicas completas.**

- Contexto: el MVP tenía páginas legales provisorias y la ficha fiscal decía monotributo. El titular confirmó que opera como responsable inscripto y pidió publicar la información de contacto y responsabilidad.
- Decisión: REBIA queda identificada públicamente como operada por Alan Rojas Polanco, CUIL 20-39149163-2, responsable inscripto, con contacto en soporte@marketdesign.shop. Se publican “Cómo funciona”, preguntas frecuentes, términos y condiciones, política de privacidad, política de cookies, botón de arrepentimiento y “Quiénes somos”. La facturación se emite según la condición fiscal del comprador (A/B), a validar con contador.
- Consecuencias: los textos legales describen la custodia, la Tasa, las disputas, los reembolsos, los cobros y los derechos de datos; no nombran a los proveedores internos de pagos ni de identidad. El canal de arrepentimiento queda disponible aunque el MVP no contemple el arrepentimiento como motivo general de disputa. Antes de producción, un abogado y un contador deben revisar los textos y el encuadre fiscal.

## D-074 - 2026-11-30 - aceptada

**Moderación puede retirar publicaciones activas.**

- Contexto: las publicaciones se aprueban antes de salir, pero no había una acción de moderación para retirar una publicación ya activa con fotos falsas o contenido prohibido. Las denuncias solo se podían resolver o descartar, sin ocultar la publicación.
- Decisión: agregar `POST /admin/listings/:id/remove` para admin y moderador. La publicación pasa a `deleted` (soft delete), se registra el motivo en `listing_deletions`, se resuelven las denuncias abiertas, se notifica al vendedor y se audita la acción. La UI de moderación lista pendientes, activas (con búsqueda) y denuncias, con acción “Eliminar” en las tres.
- Consecuencias: una publicación vendida no se retira desde moderación: primero hay que resolver la orden para no romper pagos, disputas ni historial. Se mantiene la aprobación previa; si el equipo decide publicar automáticamente y moderar después, es un cambio de regla separado.

## D-075 - 2026-11-30 - aceptada

**Revisión el mismo día y push a moderación.**

- Contexto: el flujo ya dejaba las publicaciones en `pending` hasta la aprobación, pero no había un SLA visible ni un aviso para moderación. Al probar, una publicación podía quedar pendiente sin que nadie se enterara, y el vendedor no veía claro que hubiera revisión.
- Decisión: fijar la revisión el mismo día, casi inmediata en horario de atención. Al enviar a revisión, notificar a todos los usuarios `admin` y `moderator` con notificación in-app y Web Push, con enlace a `/admin/publicaciones`. Agregar “Notificaciones push” al panel de admin para que cada moderador active el aviso en su dispositivo. La UI de publicación y “Mis publicaciones” explican la revisión y el plazo.
- Consecuencias: la aprobación sigue siendo manual; el push no aprueba solo. Si no hay nadie suscripto o fuera de horario, la publicación queda pendiente hasta la próxima revisión. Para push en producción se requieren las claves VAPID y HTTPS.

## D-076 - 2026-11-30 - aceptada

**Autos y motos: solo repuestos y accesorios.**

- Contexto: la subcategoría de autos y motos permitía publicar vehículos completos, que por su valor y complejidad no encajan en el modelo de custodia y entrega del MVP. Se busca que el rubro sea solo para repuestos y accesorios, como estéreos, luces o piezas.
- Decisión: mantener el rubro “Repuestos y accesorios para autos y motos” (slug `autos-motos`) y dejar dos subcategorías: “Repuestos y accesorios de auto” (`autos-motos-autos`) y “Repuestos y accesorios de motos” (`autos-motos-motos`). Se desactiva la subcategoría genérica `autos-motos-accesorios` y sus publicaciones se reasignan a auto para no perderlas. Se prohíben vehículos completos en los términos y en la lista de artículos prohibidos.
- Consecuencias: la taxonomía activa pasa a 39 subcategorías. Los slugs existentes de auto y moto se conservan para no romper publicaciones; el seed idempotente actualiza los nombres. Las publicaciones de vehículos completos que ya existan deben revisarse y retirarse desde moderación.

## D-077 - 2026-12-05 - aceptada

**Navegación mobile: rubro → subcategoría → publicaciones.**

- Contexto: en mobile, tocar un rubro abría el listado con el formulario de filtros primero. El usuario tenía que interpretar un formulario de seis campos antes de ver artículos, y no quedaba claro que el rubro se divide en subcategorías.
- Decisión: al tocar un rubro se muestra la lista de subcategorías y, al elegir una, las publicaciones de esa subcategoría. El formulario de filtros queda debajo del listado en mobile y colapsado detrás de un botón "Filtros (n)"; en desktop sigue visible y arriba. El chip del rubro activo se resalta según la URL, también cuando se está dentro de una subcategoría. El selector "Rubro" del formulario agrupa las subcategorías por rubro.
- Consecuencias: el primer contenido que ve el usuario en mobile son artículos o subcategorías, no filtros. No cambia el contrato de la API ni las reglas de búsqueda; el estado sigue viviendo en la URL (`categoryId`, `q`, `condition`, `minPrice`, `maxPrice`, `sort`).

## D-078 - 2026-12-05 - aceptada

**Pantalla de carga animada con GSAP y demo aislada.**

- Contexto: Neon suspende la base en el plan gratuito y la primera petición puede tardar varios segundos. La app no tenía una pantalla de espera con identidad: el usuario veía contenido vacío o errores hasta que la API despertaba. Se pidió una animación donde dos personas caminan, se encuentran, se fusionan y se transforman en un carrito que tiembla, seguida de textos de progreso.
- Decisión: usar **GSAP 3.15** (core + MorphSVG) como motor de animación programática y construir la secuencia en SVG: dos figuras caminan desde los bordes, se inclinan y fusionan en un orbe con degradé teal-mostaza, el orbe muta a canasta de carrito, aparecen manija y ruedas, el carrito oscila y recién entonces entra el título "Estamos personalizando tu experiencia" con estados rotativos (ubicación, calidad, vendedores, recomendaciones) y una barra indeterminada. La demo vive en `/demo/carga`, sin header/footer, no indexada, con botón "Repetir". Respeta `prefers-reduced-motion` mostrando el carrito y los textos sin coreografía.
- Por qué GSAP y no Rive/Lottie: Rive y Lottie son excelentes para animación ilustrada, pero requieren autoría previa de un asset (`.riv` o export de After Effects) y un pipeline de diseño. GSAP permite coreografiar las figuras, el morph y los textos por código, sin assets externos ni otra herramienta, y deja la animación versionada en el repositorio. Si más adelante se produce una pieza ilustrada, se puede migrar a Rive manteniendo la misma pantalla.
- Consecuencias: la demo es solo de evaluación; todavía no está conectada al arranque real. El siguiente paso es montarla como overlay mientras se resuelve el primer request o `/health`, con duración mínima, reintentos y fundido de salida al estar lista la API, y decidir si la ruta `/demo` se elimina o queda oculta en producción.

## D-079 - 2026-12-05 - aceptada

**Intro de arranque: animación siempre, textos solo si la base está dormida.**

- Contexto: la pantalla de carga de D-078 quedó como demo. Se pidió mostrarla al abrir la página por primera vez, pero sin retrasar a quien llega con la base despierta: la animación debe verse igual y, si Neon responde, entrar directo al home; si está dormida, quedarse con los textos de progreso hasta que despierte. Además, debe reaparecer cuando alguien vuelve después de un lapso, por ejemplo al cerrar el navegador y abrirlo 15 minutos después.
- Decisión: al cargar el documento en `/`, el servidor lee la cookie `rebia_intro`; si no existe (o venció), renderiza `StartupIntro` como overlay desde el primer HTML y el cliente la setea con `Max-Age=900` (15 minutos). La animación solo se muestra en una carga completa del documento: un flag en memoria evita repetirla al navegar dentro de la SPA. En paralelo se consulta `GET /health/db` (nuevo, ejecuta `SELECT 1`: 200 despierta, 503 dormida). Si la base responde antes de que termine la coreografía (~4,1 s), al terminar la animación se hace un fundido y se muestra el home sin textos. Si no responde, después de la animación entran el título y los estados rotativos y se reintenta cada 2 s durante hasta 90 s; al responder, fundido al home. El feed del home espera la misma promesa compartida (`startDatabaseWarmup`) para no pedir datos contra una base dormida. Respeta `prefers-reduced-motion`.
- Consecuencias: cada apertura de la página después de 15 minutos vuelve a mostrar la animación; recargar antes de ese plazo no la repite. Es intencional que la carga tarde como mínimo el tiempo de la animación (~4 s) cuando corresponde mostrarla. El overlay se decide en el servidor con una cookie funcional de 15 minutos, así no parpadea el home antes de la animación. `/health/db` corre después del rate limit global y no expone detalles internos. Si el endpoint no existe (deploy desfasado), la web falla abierto y no bloquea. Si a los 90 s la base no responde, se revela el home igual para no dejar al usuario atrapado; el feed muestra sus propios errores y reintentos. La demo `/demo/carga` sigue aislada y no ejecuta esta lógica.

## D-080 - 2026-12-05 - aceptada

**Precio con Tasa visible desde el listado y reembolso solo del artículo.**

- Contexto: las tarjetas y el detalle mostraban solo el precio del producto; el comprador recién veía la Tasa de REBIA al abrir el checkout. Se pidió mostrar los dos precios en cada tarjeta y producto. Además, la Tasa es la contraprestación por el servicio de REBIA y no debe reintegrarse en un reembolso: en una devolución solo se devuelve el precio del artículo.
- Decisión: (1) el frontend consume `GET /config/public` una sola vez con `PublicConfigProvider` y calcula el total con la función compartida `calculateTasaArs`. Las tarjetas muestran el precio del producto y debajo "Con Tasa REBIA" con el total; el detalle muestra el desglose (precio, Tasa, total) y un ícono de información clickeable/hover que explica que la Tasa sostiene la compra protegida. (2) Los reembolsos en dinero se calculan sobre `itemPriceArs - couponAmountArs`, sin Tasa ni punto medio. El backend valida el máximo y envía a Talo un reembolso `PARTIAL` por ese monto; localmente se marca `FULL` cuando cubre todo el precio del artículo. (3) Se actualizan términos, FAQ, Cómo funciona, `SPEC`, `API`, `ARCHITECTURE`, `PAYMENTS-OPS` y `AGENTS`.
- Consecuencias: el comprador ve el precio final desde el listado y entiende el costo del servicio antes de comprar. Un reembolso no reintegra la Tasa ni el punto medio; el cupón no se convierte en dinero. El backend sigue siendo la fuente de verdad del monto y la orden guarda el snapshot de la Tasa. Si `/config/public` falla, las tarjetas muestran solo el precio del producto; el checkout siempre muestra el desglose calculado por la API. Requiere desplegar API y web juntas.

## D-080 - 2026-12-05 - aceptada

**Límite de 5 intentos por negociación con pausa de 72 horas y última oferta fijada.**

- Contexto: el regateo podía extenderse sin límite mientras las ofertas siguieran venciendo y renovándose. Se necesita un tope claro para evitar hostigamiento y obligar a decidir, sin cerrar por completo la posibilidad de compra.
- Decisión: cada par comprador/publicación tiene una sesión de negociación en `offer_negotiations`. Cada oferta o contraoferta incrementa `attempt_count`; al llegar a **5** la sesión pasa a `locked` por **72 horas** y se bloquean nuevas ofertas y contraofertas para ambos. Aceptar, rechazar o cancelar ofertas existentes sigue permitido. Durante la pausa el comprador puede comprar al precio publicado o aceptar la última contraoferta del vendedor si este la fija con `POST /offers/:id/pin`; esa oferta queda `is_final_offer` y su plazo de pago se extiende hasta el fin de la pausa. Al terminar la pausa, la sesión se reinicia con contador en cero y se expiran ofertas pendientes viejas.
- Consecuencias: el tope y la pausa son configurables (`offer_max_attempts_per_session`, `offer_negotiation_cooldown_hours`). El contador vive en una tabla propia para bloquear la creación dentro de una transacción y evitar carreras. La UI de ofertas muestra el intento actual, la pausa y la acción “Fijar como última oferta” para el vendedor. El comprador nunca ve datos internos de la sesión más allá del intento y la fecha de fin de pausa.
