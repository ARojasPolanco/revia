# REBIA — API v1

## 1. Convenciones

- Base URL local: `http://localhost:4000/api/v1`.
- Producción: `https://api.marketdesign.shop/api/v1` (a confirmar dominio).
- Formato: JSON UTF-8.
- Autenticación: cookie `httpOnly` `revia_at` (en producción cross-site: `SameSite=None; Secure`). Bearer opcional solo para tests/herramientas.
- CORS con credenciales y verificación de `Origin` en mutaciones.
- IDs: UUID v4.
- Fechas: ISO 8601 UTC.
- Dinero: enteros en ARS (`*_ars`), sin decimales.
- Paginación: `?page=1&limit=20` (máximo 50).
- Éxito: `{ "status": "success", ... }`.
- Error: `{ "status": "fail" | "error", "message": "..." }`.
- Códigos: 200/201, 400, 401, 403, 404, 409, 422, 429, 500.
- Idempotencia: `Idempotency-Key` en `POST /orders` y `POST /orders/:id/payment` (opcional en MVP, recomendado).

Roles: `user`, `moderator`, `support`, `finance`, `admin`. Se indica el mínimo requerido.

## 1.1 Salud

| Método | Ruta         | Auth    | Descripción                                                                    |
| ------ | ------------ | ------- | ------------------------------------------------------------------------------ |
| GET    | `/health`    | público | Estado del proceso. Responde 200 con versión de API y uptime.                  |
| GET    | `/health/db` | público | Ejecuta `SELECT 1` contra la base. Responde 200 si está despierta y 503 si no. |

Estas rutas viven en la raíz de la API, no bajo `/api/v1`. La web las usa para la pantalla de carga inicial y para esperar que Neon despierte antes de pedir datos.

## 2. Autenticación

| Método | Ruta                        | Auth    | Descripción                                                              |
| ------ | --------------------------- | ------- | ------------------------------------------------------------------------ |
| POST   | `/auth/register`            | público | Email, password, nombre, fecha de nacimiento, aceptación 18+ y términos. |
| POST   | `/auth/login`               | público | Email + password. Setea cookie `httpOnly` y devuelve usuario.            |
| GET    | `/auth/google`              | público | Inicia OAuth 2.0 con Google.                                             |
| GET    | `/auth/google/callback`     | público | Callback de Google; crea/vincula cuenta y redirige a la web.             |
| POST   | `/auth/verify-email`        | público | Token de verificación (24 h, un uso).                                    |
| POST   | `/auth/resend-verification` | usuario | Reenvía email de verificación.                                           |
| POST   | `/auth/forgot-password`     | público | Respuesta genérica; token de 1 h.                                        |
| POST   | `/auth/reset-password`      | público | Token + nueva password.                                                  |
| POST   | `/auth/complete-onboarding` | usuario | Fecha de nacimiento + términos para cuentas creadas con Google.          |
| GET    | `/auth/me`                  | usuario | Usuario autenticado con rol, KYC y estado de onboarding.                 |
| PATCH  | `/auth/me`                  | usuario | Nombre, bio, ubicación, foto de perfil.                                  |
| POST   | `/auth/logout`              | público | Limpia las cookies de sesión.                                            |

Reglas:

- Password 10–128 caracteres.
- Email verificado obligatorio para comprar, vender, ofertar y chatear.
- 18+ obligatorio.
- Rate limit estricto en register/login/forgot.
- Las cuentas nuevas con Google quedan con `onboardingCompleted=false` hasta completar fecha de nacimiento y términos.
- El usuario de `/auth/me` incluye `avatarUrl` y `sellerVerified` (check de perfil verificado tras la primera venta).
- En desarrollo/test, `register`, `resend-verification` y `forgot-password` devuelven `devVerificationToken`/`devResetToken` y los links se loguean si no hay `RESEND_API_KEY`.

## 3. Usuarios y social

| Método | Ruta                      | Auth    | Descripción                                                        |
| ------ | ------------------------- | ------- | ------------------------------------------------------------------ |
| GET    | `/users/:id`              | público | Perfil público con `stats` (seguidores, siguiendo, publicaciones). |
| GET    | `/users/:id/listings`     | público | Publicaciones activas del vendedor.                                |
| GET    | `/users/:id/reviews`      | público | Reseñas recibidas + promedio.                                      |
| GET    | `/users/:id/relationship` | usuario | Devuelve `{ isFollowing }` para el usuario autenticado.            |
| POST   | `/me/avatar`              | usuario | Multipart `avatar` (JPG/PNG/WebP ≤5 MB); recorte 512x512 y WebP.   |
| POST   | `/users/:id/follow`       | usuario | Seguir. Idempotente.                                               |
| DELETE | `/users/:id/follow`       | usuario | Dejar de seguir.                                                   |
| GET    | `/me/following`           | usuario | A quién sigo.                                                      |
| GET    | `/me/followers`           | usuario | Quiénes me siguen.                                                 |
| POST   | `/users/:id/block`        | usuario | Bloquear usuario; impide mensajes entre ambos.                     |
| DELETE | `/users/:id/block`        | usuario | Desbloquear.                                                       |
| POST   | `/users/:id/report`       | usuario | Denunciar usuario (`reason` 5–500).                                |

## 4. KYC

| Método | Ruta              | Auth               | Descripción                                                                                   |
| ------ | ----------------- | ------------------ | --------------------------------------------------------------------------------------------- |
| POST   | `/kyc/session`    | usuario verificado | Crea sesión. Devuelve `mode: redirect` + URL, o `mode: mock` en desarrollo sin proveedor.     |
| GET    | `/kyc/status`     | usuario            | Estado propio: `not_started`, `pending`, `approved`, `rejected`, `manual_review`, `expired`.  |
| POST   | `/kyc/dev/verify` | usuario (solo dev) | Simula `approved`, `rejected` o `manual_review` para pruebas manuales.                        |
| POST   | `/webhooks/didit` | público firmado    | Webhook con HMAC-SHA256 (`X-Signature-V2`, ventana de 5 minutos, idempotente por `event_id`). |

Reglas:

- KYC es obligatorio para publicar y cobrar.
- La respuesta pública nunca menciona al proveedor; la UI dice "Verificación de REBIA".
- Sin `DIDIT_WORKFLOW_ID` en desarrollo, `POST /kyc/session` entra en modo mock y se puede aprobar con `/kyc/dev/verify`.
- Los estados del proveedor se mapean a `approved`, `rejected`, `manual_review`, `pending` o `expired`.

## 5. Categorías y configuración

| Método | Ruta             | Auth    | Descripción                                                 |
| ------ | ---------------- | ------- | ----------------------------------------------------------- |
| GET    | `/categories`    | público | Árbol de rubros/subcategorías con atributos.                |
| GET    | `/config/public` | público | Tasa, tarifa punto medio, límites de oferta, fotos y cupón. |
| GET    | `/config`        | admin   | Valores efectivos y metadatos por clave. Solo lectura.      |

`GET /config` devuelve `readOnly: true`, `values` y `rows`. Los valores se definen en `DEFAULT_CONFIG` en código y requieren deploy para cambiar. No existe endpoint de escritura desde el panel.

## 6. Publicaciones

| Método | Ruta                            | Auth         | Descripción                                                                                                      |
| ------ | ------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------- |
| GET    | `/listings`                     | público      | Catálogo activo con `q`, `categoryId`, `condition`, `minPrice`, `maxPrice`, `delivery`, `sort`, `page`, `limit`. |
| GET    | `/listings/:id`                 | público      | Detalle activo/vendido; incluye vendedor, categoría y fotos.                                                     |
| GET    | `/me/listings`                  | usuario      | Mis publicaciones no archivadas, con estado y motivo de rechazo.                                                 |
| GET    | `/me/listings/:id`              | usuario      | Detalle de una publicación propia en cualquier estado.                                                           |
| POST   | `/listings`                     | vendedor KYC | Crea la publicación en `draft`.                                                                                  |
| PATCH  | `/listings/:id`                 | dueño        | Edita en `draft`, `rejected` o `paused`.                                                                         |
| POST   | `/listings/:id/photos`          | dueño        | Multipart `photos` (1–10 por request; máximo 10 en total; JPG/PNG/WebP ≤8 MB).                                   |
| DELETE | `/listings/:id/photos/:photoId` | dueño        | Elimina una foto (soft delete).                                                                                  |
| POST   | `/listings/:id/submit`          | dueño        | Valida atributos y mínimo 3 fotos; pasa a `pending`.                                                             |
| POST   | `/listings/:id/pause`           | dueño        | Pausa una publicación activa.                                                                                    |
| POST   | `/listings/:id/resume`          | dueño        | Reanuda una publicación pausada.                                                                                 |
| DELETE | `/listings/:id`                 | dueño        | Soft delete con `reasonCode` y `reasonNote` opcional; no aplica a vendidas.                                      |
| POST   | `/listings/:id/archive`         | dueño        | Archiva una publicación vendida sin borrar la orden ni su historial.                                             |
| POST   | `/listings/:id/report`          | usuario      | Denuncia publicación (`reason` 5–500).                                                                           |
| GET    | `/listings/:id/favorite`        | usuario      | Devuelve `{ favorite }` para el usuario autenticado.                                                             |
| POST   | `/listings/:id/favorite`        | usuario      | Agrega a favoritos. Idempotente.                                                                                 |
| DELETE | `/listings/:id/favorite`        | usuario      | Quita de favoritos.                                                                                              |
| GET    | `/me/favorites`                 | usuario      | Mis publicaciones favoritas activas/vendidas.                                                                    |
| GET    | `/feed`                         | público      | Recomendados (activos recientes).                                                                                |
| GET    | `/me/feed`                      | usuario      | Novedades de vendedores seguidos.                                                                                |

Estados: `draft`, `pending`, `active`, `rejected`, `paused`, `sold`, `deleted`.

Motivos de eliminación: `sold_elsewhere`, `no_longer_selling`, `no_interest`, `wrong_price`, `mistaken_listing` y `other`. `other` requiere `reasonNote`.

Flujo: `POST /listings` crea el borrador → `POST /listings/:id/photos` agrega imágenes → `POST /listings/:id/submit` envía a moderación → aprobación/rechazo desde admin. Al enviar a revisión se notifica a admin y moderadores por in-app y Web Push, con enlace a `/admin/publicaciones`; la revisión es el mismo día. Las fotos se procesan con `sharp` (1600 px + thumbnail 400 px) y en desarrollo se sirven desde `/uploads`; producción usará R2/Cloudinary.

## 7. Ofertas

| Método | Ruta                   | Auth         | Descripción                                     |
| ------ | ---------------------- | ------------ | ----------------------------------------------- |
| POST   | `/listings/:id/offers` | usuario      | Crea oferta; valida -30%.                       |
| GET    | `/me/offers`           | usuario      | Ofertas enviadas y recibidas.                   |
| POST   | `/offers/:id/accept`   | destinatario | Acepta; habilita pago por 24 h.                 |
| POST   | `/offers/:id/reject`   | destinatario | Rechaza.                                        |
| POST   | `/offers/:id/counter`  | destinatario | Contraoferta (crea una nueva oferta pendiente). |
| POST   | `/offers/:id/pin`      | vendedor     | Fija su última contraoferta durante la pausa.   |
| DELETE | `/offers/:id`          | creador      | Cancela su oferta pendiente.                    |

Estados: `pending`, `accepted`, `rejected`, `countered`, `expired`, `cancelled`.

Reglas:

- Descuento máximo 30% sobre `price_ars`; mínimo 70% del precio publicado.
- Vigencia 24 h; pago 24 h tras aceptación (`paymentExpiresAt`).
- No reserva el artículo.
- Límite 25/día por comprador.
- Cada oferta o contraoferta consume uno de los **5 intentos** de la negociación por comprador/publicación.
- Al agotar los 5 intentos sin acuerdo ni pago, la negociación queda en pausa 72 h para comprador y vendedor. No se crean ofertas ni contraofertas durante la pausa.
- Durante la pausa el comprador puede comprar al precio publicado o aceptar la última contraoferta del vendedor si este la fija con `POST /offers/:id/pin`. La aceptación de esa oferta fijada vence al terminar la pausa.
- `accept`, `reject` y `cancel` siguen disponibles para las ofertas ya existentes; solo se bloquean las nuevas ofertas y contraofertas.
- No aplica a Tasa ni tarifa logística.
- Cada oferta/contraoferta notifica al destinatario en el centro in-app.
- La oferta aceptada queda lista para el checkout de la Fase 6.

## 8. Órdenes y pagos

| Método | Ruta                               | Auth                     | Descripción                                     |
| ------ | ---------------------------------- | ------------------------ | ----------------------------------------------- |
| POST   | `/orders/quote`                    | usuario verificado       | Cotiza totales sin crear la orden.              |
| POST   | `/orders`                          | usuario verificado       | Crea orden desde publicación u oferta aceptada. |
| GET    | `/me/purchases`                    | comprador                | Historial de compras.                           |
| GET    | `/me/sales`                        | vendedor                 | Historial de ventas.                            |
| GET    | `/me/orders/:id`                   | comprador/vendedor       | Detalle con desglose, pago, código y timeline.  |
| POST   | `/me/orders/:id/chat`              | comprador/vendedor       | Abre o reutiliza el chat de la orden.           |
| POST   | `/me/orders/:id/payment`           | comprador                | Crea/reutiliza el pago por transferencia.       |
| POST   | `/me/orders/:id/validate-delivery` | vendedor                 | Valida código de 6 dígitos y marca `delivered`. |
| POST   | `/me/orders/:id/confirm-receipt`   | comprador                | Confirma recepción y completa la orden.         |
| POST   | `/me/orders/:id/handover`          | comprador/vendedor       | Marca la entrega como coordinada.               |
| DELETE | `/me/orders/:id`                   | comprador/vendedor       | Cancela una orden `pending_payment`.            |
| POST   | `/me/orders/:id/simulate-payment`  | comprador (solo sandbox) | Simula una transferencia Talo en desarrollo.    |
| POST   | `/webhooks/talo?token=`            | Talo                     | Webhook idempotente de actualización de pago.   |

Body de creación:

```json
{
  "listingId": "uuid",
  "offerId": "uuid | null",
  "deliveryMode": "pickup_home | midpoint | home_delivery",
  "couponId": "uuid | null"
}
```

`couponId` todavía no está disponible. Si se envía, la API responde `422`.

Respuesta con desglose:

```json
{
  "status": "success",
  "order": {
    "id": "uuid",
    "status": "pending_payment",
    "deliveryMode": "pickup_home",
    "itemPriceArs": 20000,
    "midpointFeeArs": 0,
    "tasaPercent": 7,
    "tasaFixedArs": 500,
    "tasaAmountArs": 1900,
    "totalAmountArs": 21900,
    "sellerPayoutArs": 20000,
    "payment": {
      "status": "PENDING",
      "cvu": "0000000000000000000000",
      "alias": "revia.demo.talo"
    },
    "deliveryCode": null,
    "events": []
  },
  "paymentError": null
}
```

Reglas:

- Si Talo falla al crear el pago, `POST /orders` devuelve `201` con `paymentError`; la orden queda `pending_payment` y el comprador puede reintentar con `POST /me/orders/:id/payment`.
- `GET /me/orders/:id` devuelve el código de 6 dígitos solo al comprador y solo mientras no fue usado.
- El vendedor valida el código con `POST /me/orders/:id/validate-delivery`.
- El comprador puede confirmar la recepción antes de las 48 h con `POST /me/orders/:id/confirm-receipt`; la orden pasa directo a `completed`.
- El webhook de Talo responde `200` rápido, consulta el pago canónico por API y procesa de forma idempotente con `payment_events.event_key`.
- `SUCCESS` deja la orden `paid`, marca la publicación `sold`, emite el código y crea/reutiliza el chat de la orden con un mensaje de sistema de REBIA para coordinar la entrega. El mensaje no menciona el código ni los plazos: esa información se muestra solo en la vista de cada parte.
- `OVERPAID`/`UNDERPAID` dejan la orden `payment_review` para revisión manual.
- `EXPIRED` deja la orden `expired` y libera la publicación.

Estados: `pending_payment`, `payment_review`, `paid`, `handover_pending`, `delivered`, `completed`, `payout_pending`, `paid_out`, `disputed`, `refunded`, `cancelled`, `expired`.

## 9. Payouts y finanzas

### Vendedor

| Método | Ruta                      | Auth         | Descripción                                               |
| ------ | ------------------------- | ------------ | --------------------------------------------------------- |
| GET    | `/me/payout-account`      | usuario      | Datos enmascarados (últimos 4 o alias parcial).           |
| PUT    | `/me/payout-account`      | vendedor KYC | CBU/CVU (22 dígitos) o alias + titular; se cifra en DB.   |
| GET    | `/me/payouts`             | vendedor     | Historial de payouts con orden, estado y bloqueo.         |
| GET    | `/me/payouts/summary`     | vendedor     | Pendiente, en proceso, pagado y fecha límite más próxima. |
| GET    | `/me/payouts/:id/receipt` | vendedor     | Comprobante descargable si el payout está pagado.         |

### Finanzas

| Método | Ruta                             | Rol           | Descripción                                      |
| ------ | -------------------------------- | ------------- | ------------------------------------------------ |
| GET    | `/admin/payouts?status=`         | finance/admin | Cola de payouts.                                 |
| GET    | `/admin/payouts/summary`         | finance/admin | Totales, bloqueados y fuera de SLA.              |
| GET    | `/admin/payouts/earnings`        | finance/admin | Tasas de REBIA reconocidas y últimas comisiones. |
| POST   | `/admin/payouts/:id/processing`  | finance/admin | Pasa a `processing` si no está bloqueado.        |
| POST   | `/admin/payouts/:id/mark-paid`   | finance/admin | Marca `paid` + `operationId` y comprobante.      |
| POST   | `/admin/payouts/:id/mark-failed` | finance/admin | Marca `failed` + motivo.                         |
| POST   | `/admin/payouts/reconcile`       | finance/admin | Ejecuta conciliación Talo vs pagos locales.      |

`mark-paid` body:

```json
{
  "operationId": "OP-123",
  "receiptUrl": "https://...",
  "note": "Transferencia manual"
}
```

`mark-failed` body:

```json
{
  "reason": "Datos bancarios rechazados"
}
```

Estados: `pending`, `processing`, `paid`, `failed`.

Bloqueos: `seller_missing`, `seller_unavailable`, `kyc_not_approved`, `dispute_open`, `refund_pending`, `payout_account_missing`, `payout_account_pending_review`, `holder_mismatch`.

Reglas:

- El payout se crea automáticamente al completar la orden.
- La orden queda `completed` hasta que finanzas inicia el procesamiento; ahí pasa a `payout_pending` y al pagar a `paid_out`.
- Un payout bloqueado no se puede procesar ni pagar.
- La cuenta de cobro se devuelve enmascarada; nunca se expone el CBU/CVU/alias completo.
- Cada acción de finanzas deja un `payout_event` con actor y datos.
- El comprobante se genera como archivo de texto cuando el payout está pagado.
- Plazo máximo de transferencia: 72 horas hábiles desde `completed` (configurable).

## 10. Disputas, reembolsos y cupones

### Disputas

| Método | Ruta                                   | Auth           | Descripción                                                       |
| ------ | -------------------------------------- | -------------- | ----------------------------------------------------------------- |
| POST   | `/orders/:id/dispute`                  | comprador      | Abre disputa dentro de 48 h desde `delivered`.                    |
| GET    | `/disputes`                            | partes         | Disputas del comprador o vendedor.                                |
| GET    | `/disputes/:id`                        | partes/support | Detalle, evidencia, mensajes y timeline.                          |
| POST   | `/disputes/:id/messages`               | partes         | Mensaje directo solo durante el reclamo; se bloquea en mediación. |
| POST   | `/disputes/:id/evidence`               | partes         | Evidencia por enlace o texto (`kind`, `url` o `body`).            |
| POST   | `/disputes/:id/evidence/image`         | partes         | Evidencia fotográfica multipart `image` (JPG/PNG/WebP, 5 MB).     |
| POST   | `/disputes/:id/offer`                  | vendedor       | Reembolso parcial o cubrir envío de devolución.                   |
| GET    | `/disputes/:id/private-messages`       | partes         | Hilo privado entre la parte y soporte.                            |
| POST   | `/disputes/:id/private-messages`       | partes         | Responde a soporte por el hilo privado.                           |
| GET    | `/admin/disputes?status=`              | support/admin  | Cola de disputas.                                                 |
| GET    | `/admin/disputes/:id`                  | support/admin  | Detalle con perfiles, evidencia y dos hilos.                      |
| POST   | `/admin/disputes/:id/private-messages` | support/admin  | `party: buyer o seller`, `body`.                                  |
| POST   | `/admin/disputes/:id/mediate`          | support/admin  | Pasa la disputa a mediación y cierra el chat directo.             |
| POST   | `/admin/disputes/:id/resolve`          | support/admin  | `refund_money`, `refund_coupon` o `reject`.                       |

La evidencia y los mensajes compartidos son del comprador y vendedor; soporte/admin pueden verlos para contexto, pero no cargar evidencia ni usar el mensaje general. Para comunicarse, usan un hilo privado por parte: comprador y vendedor no pueden leer el hilo del otro. Las fotos de evidencia se suben como archivo desde la app; no se pide una URL.

La disputa pasa a mediación de forma manual (`/admin/disputes/:id/mediate`) o automática al vencer el SLA. Desde ese momento `POST /disputes/:id/messages` responde `409`, pero la evidencia y los hilos privados con soporte siguen disponibles. La vista expone `mediationStartedAt`, `inMediation` y `canExchangeMessages`.

Body de apertura:

```json
{
  "reason": "not_received | not_as_described",
  "description": "texto de 20 a 2000 caracteres"
}
```

Body de resolución:

```json
{
  "resolution": "refund_money | refund_coupon | reject",
  "notes": "opcional",
  "amountArs": 10000
}
```

`amountArs` solo aplica a `refund_money` y permite reembolso parcial. Si se omite, es total.

Estados: `open`, `under_review`, `resolved_refund`, `resolved_coupon`, `resolved_rejected`, `cancelled`.

Reglas:

- Solo dentro de 48 h desde `delivered`.
- La orden pasa a `disputed` y el payout queda bloqueado.
- SLA de resolución: 72 h.
- Reembolso de dinero: precio del artículo menos cupón aplicado; no incluye la Tasa ni el punto medio.
- El reembolso en Talo se envía como `PARTIAL` por el monto del artículo; es idempotente y no se crea otro si hay uno `PENDING`.
- La orden reembolsada pasa a `refunded` y el payout se anula.

### Cupones

| Método | Ruta                 | Auth    | Descripción                    |
| ------ | -------------------- | ------- | ------------------------------ |
| GET    | `/me/coupons`        | usuario | Historial de cupones.          |
| GET    | `/me/coupons/active` | usuario | Cupones disponibles para usar. |

Reglas:

- Se emiten al resolver una disputa con `refund_coupon`.
- Los reembolsos de dinero solo se crean al resolver una disputa (`refund_money`); no existe un endpoint de reembolso directo fuera de disputa.
- Cubren el valor del artículo, sin Tasa ni punto medio.
- Vencen a los 90 días, un solo uso.
- No se combinan con ofertas.
- Se reservan al crear la orden y se liberan si la orden se cancela o vence.

## 11. Reseñas

| Método | Ruta                                 | Auth          | Descripción                                     |
| ------ | ------------------------------------ | ------------- | ----------------------------------------------- |
| POST   | `/orders/:id/reviews`                | partes        | Reseña 1-5 + comentario, dentro de 30 días.     |
| GET    | `/orders/:id/reviews`                | partes        | Reseñas de la orden, `canReview` y vencimiento. |
| GET    | `/users/:id/reviews`                 | público       | Reseñas visibles y promedio.                    |
| POST   | `/reviews/:id/report`                | usuario       | Denuncia una reseña.                            |
| GET    | `/admin/reviews/reports?status=`     | support/admin | Denuncias de reseñas.                           |
| POST   | `/admin/reviews/reports/:id/resolve` | support/admin | `resolved` o `dismissed`.                       |
| POST   | `/admin/reviews/:id/hide`            | support/admin | Oculta una reseña.                              |
| POST   | `/admin/reviews/:id/show`            | support/admin | Vuelve a mostrar una reseña.                    |

Reglas:

- Solo se reseña una orden `completed` (o `payout_pending`/`paid_out`).
- Bidireccional: comprador y vendedor.
- Una reseña por orden y autor.
- Ventana de 30 días desde `completed`.
- Las reseñas ocultas no aparecen en el perfil público.

## 12. Conversaciones y mensajes

| Método | Ruta                                 | Auth         | Descripción                                  |
| ------ | ------------------------------------ | ------------ | -------------------------------------------- |
| GET    | `/conversations`                     | usuario      | Bandeja con último mensaje y no leídos.      |
| POST   | `/conversations`                     | usuario      | Crea/reutiliza conversación por publicación. |
| GET    | `/conversations/:id`                 | participante | Detalle de la conversación.                  |
| GET    | `/conversations/:id/messages?after=` | participante | Polling de mensajes (cada 3–5 s).            |
| POST   | `/conversations/:id/messages`        | participante | Enviar mensaje; filtro de contacto.          |
| POST   | `/conversations/:id/read`            | participante | Marca leído.                                 |

Mensaje:

```json
{
  "body": "texto"
}
```

La respuesta incluye `message.flaggedContact`, `message.flaggedReasons` y `warning` cuando se detectan teléfonos, emails, redes o datos de pago. **No se bloquea el envío**: se advierte y se marca para revisión.

Los mensajes de sistema (`isSystem: true`, `senderId: null`) los envía REBIA. Al confirmarse el pago de una orden se crea o reutiliza su conversación y se agrega un mensaje neutral para coordinar la entrega, sin mencionar el código ni los plazos de reclamo. Ese mensaje cuenta como no leído hasta que cada parte abre el chat. La explicación del código (privado, de un solo uso, se muestra en persona) queda en la vista del comprador y la ventana de 48 h se explica solo al vendedor.

## 13. Notificaciones y push

| Método | Ruta                      | Auth    | Descripción                              |
| ------ | ------------------------- | ------- | ---------------------------------------- |
| GET    | `/notifications`          | usuario | Listado paginado + `unreadCount`.        |
| POST   | `/notifications/:id/read` | usuario | Marca una.                               |
| POST   | `/notifications/read-all` | usuario | Marca todas.                             |
| GET    | `/push/public-key`        | usuario | Clave VAPID pública y disponibilidad.    |
| POST   | `/push/subscribe`         | usuario | Guarda o actualiza suscripción Web Push. |
| DELETE | `/push/subscribe`         | usuario | Elimina suscripción del dispositivo.     |
| POST   | `/push/test`              | usuario | Envía un push de prueba al dispositivo.  |

## 14. Admin

| Método | Ruta                                     | Rol                     | Descripción                                                                                               |
| ------ | ---------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------- |
| GET    | `/admin/metrics`                         | admin                   | KPIs y serie de 14 días.                                                                                  |
| GET    | `/admin/users`                           | admin                   | Búsqueda por `q`, `role`, `status`, `kycStatus`.                                                          |
| GET    | `/admin/users/:id`                       | admin                   | Detalle, KYC y actividad.                                                                                 |
| PATCH  | `/admin/users/:id`                       | admin                   | `isSuspended`, `role`, `reason`. No permite auto-cambio.                                                  |
| GET    | `/admin/kyc?status=manual_review`        | admin, support          | Cola de verificaciones.                                                                                   |
| POST   | `/admin/kyc/:userId/review`              | admin, support          | `approved` o `rejected` con motivo.                                                                       |
| GET    | `/admin/payments?tab=ready`              | admin, support, finance | Bandeja operativa: `ready`, `processing`, `waiting`, `attention`, `no_pay`, `paid` o `all`.               |
| GET    | `/admin/payments/:orderId`               | admin, support, finance | Detalle único con timeline, disputa, reembolsos y permisos.                                               |
| POST   | `/admin/payments/:orderId/start`         | admin, finance          | Inicia el pago (pasa a “Pago en proceso”).                                                                |
| POST   | `/admin/payments/:orderId/confirm`       | admin, finance          | Confirma transferencia con `operationId`.                                                                 |
| POST   | `/admin/payments/:orderId/retry`         | admin, finance          | Reintenta un pago fallido con `reason`.                                                                   |
| POST   | `/admin/payments/:orderId/notify-seller` | admin, finance          | Avisa al vendedor qué dato falta para cobrar.                                                             |
| GET    | `/admin/orders`                          | admin, support, finance | Órdenes con `q`, `status`, paginación.                                                                    |
| GET    | `/admin/orders/:id`                      | admin, support, finance | Detalle, pago, payout, reembolsos e historial.                                                            |
| GET    | `/admin/listings?status=pending`         | admin, moderator        | Cola de moderación.                                                                                       |
| GET    | `/admin/listings/deleted`                | admin, moderator        | Auditoría paginada de eliminadas, motivos y valor perdido.                                                |
| POST   | `/admin/listings/:id/approve`            | admin, moderator        | Aprueba (`pending` → `active`).                                                                           |
| POST   | `/admin/listings/:id/reject`             | admin, moderator        | Rechaza con motivo (`reason` 5-500).                                                                      |
| POST   | `/admin/listings/:id/remove`             | admin, moderator        | Retira una publicación activa o pendiente con motivo, notifica al vendedor y resuelve denuncias abiertas. |
| GET    | `/admin/reports?status=open`             | admin, moderator        | Denuncias de publicaciones.                                                                               |
| POST   | `/admin/reports/:id/resolve`             | admin, moderator        | `resolved` o `dismissed`.                                                                                 |
| GET    | `/admin/payouts`                         | admin, finance          | Cola.                                                                                                     |
| POST   | `/admin/payouts/:id/mark-paid`           | admin, finance          | Transferencia realizada.                                                                                  |
| GET    | `/admin/disputes`                        | admin, support          | Bandeja.                                                                                                  |
| GET    | `/admin/disputes/:id`                    | admin, support          | Perfiles, evidencia y dos hilos privados.                                                                 |
| POST   | `/admin/disputes/:id/private-messages`   | admin, support          | Mensaje privado al comprador o vendedor.                                                                  |
| POST   | `/admin/disputes/:id/resolve`            | admin, support          | Resolución.                                                                                               |
| GET    | `/admin/reviews/reports`                 | admin, support          | Denuncias de reseñas.                                                                                     |
| POST   | `/admin/reviews/reports/:id/resolve`     | admin, support          | Resolución.                                                                                               |
| POST   | `/admin/notifications/broadcast`         | admin                   | Aviso masivo (`all`, `buyers`, `sellers`, `role`).                                                        |
| GET    | `/admin/audit-logs`                      | admin                   | Auditoría con `q`, `action`, `entityType`, `actorId`.                                                     |

Cada acción administrativa relevante registra un evento en `audit_logs` con actor, entidad, resumen, datos, IP y user agent. El aviso masivo persiste `notifications` y luego envía push a las suscripciones de cada destinatario.

`/admin/payments` no reemplaza las entidades: deriva un estado operativo por venta. Las pestañas son `ready`, `processing`, `attention`, `no_pay`, `paid` y `all`. Los estados posibles incluyen `listo_para_pagar`, `pago_en_proceso`, `requiere_accion`, `pago_fallido`, `no_pagar`, `pagado`, `reembolsado` y `cerrado`. El detalle devuelve `permissions` para que la UI no infiera acciones.

## 15. Webhooks

### 15.1 Talo

`POST /webhooks/talo`

- Público, protegido por token secreto en URL o header.
- Payload mínimo: `{ paymentId, externalId }`.
- Responder `200` rápido y luego consultar `GET /payments/{paymentId}`.
- Idempotente por `paymentId`/`externalId`; se registra en `payment_events`.
- Estados: `PENDING`, `SUCCESS`, `OVERPAID`, `UNDERPAID`, `EXPIRED`.

### 15.2 Didit

`POST /webhooks/didit`

- Verifica firma/secret configurado.
- Actualiza `kyc_verifications` y notifica al usuario.
- Idempotente por `provider_session_id`.

### 15.3 Google OAuth

`GET /auth/google/callback`

- Intercambia código por perfil, vincula o crea usuario.
- No expone tokens en logs.

## 16. Reglas de negocio en respuestas

- La Tasa se calcula siempre en el backend; el frontend solo la muestra.
- El snapshot de Tasa y precios se guarda en la orden.
- `total_amount_ars = item_price_ars + midpoint_fee_ars + tasa_amount_ars`.
- `seller_payout_ars = item_price_ars + midpoint_fee_ars`.
- Nunca se exponen `talo_payment_id` internos al comprador más allá de lo necesario para pagar.
- Nunca se menciona Talo ni Didit en mensajes de error visibles.

## 17. Errores de dominio frecuentes

| Código | Caso                                                             |
| ------ | ---------------------------------------------------------------- |
| 403    | Vender sin KYC aprobado o email sin verificar.                   |
| 409    | Oferta ya resuelta, orden ya pagada, código ya usado.            |
| 422    | Oferta con descuento mayor a 30%, faltan fotos, datos inválidos. |
| 429    | Exceso de ofertas diarias o rate limit.                          |
| 409    | Reembolso mientras hay otro `PENDING`.                           |
| 409    | Payout bloqueado por disputa abierta.                            |
| 413    | El cuerpo de la solicitud supera el límite.                      |
| 503    | Base de datos o servicio externo temporalmente no disponible.    |

Los mensajes de validación se devuelven en español con el campo afectado (por ejemplo, `El campo contraseña debe tener al menos 10 caracteres`). Los mensajes al usuario no incluyen términos técnicos (JSON, rutas, tablas, stack) ni detalles de PostgreSQL, Talo o Didit.
