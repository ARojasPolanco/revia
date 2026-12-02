# PRODUCTION.md — despliegue de REBIA

Runbook para publicar la API en Render, la web en Vercel y PostgreSQL en Neon, con DNS en Hostinger.

> Reemplazá los valores entre `<...>`. No commitear claves reales.

## 1. Arquitectura del deploy

| Componente | Plataforma | URL de ejemplo          |
| ---------- | ---------- | ----------------------- |
| Web        | Vercel     | `https://<dominio>`     |
| API        | Render     | `https://api.<dominio>` |
| PostgreSQL | Neon       | host interno de Neon    |
| Fotos      | R2         | `https://cdn.<dominio>` |
| Emails     | Resend     | dominio verificado      |
| Webhooks   | Render     | `/api/v1/webhooks/*`    |

Recomendación: usar subdominios del mismo dominio (`<dominio>` y `api.<dominio>`) en lugar de quedarse en `*.vercel.app` + `*.onrender.com`. Así las cookies de sesión son same-site y Safari no las bloquea.

Elegí la región de Render y la de Neon en la misma zona (por ejemplo, US East) para reducir latencia.

## 2. Orden recomendado

1. Crear el proyecto y la base en Neon.
2. Aplicar migraciones, categorías y admin desde local contra Neon.
3. Desplegar la API en Render y probar `/health`.
4. Desplegar la web en Vercel.
5. Configurar dominios y DNS en Hostinger.
6. Actualizar Google OAuth, Resend y R2 con los dominios finales.
7. Smoke test completo.

## 3. Neon

1. Crear proyecto en Neon (PostgreSQL 16) y una base `revia`.
2. Copiar dos connection strings:
   - **Pooled** (runtime de la API): host con `-pooler`.
   - **Direct** (migraciones y seeds): host sin `-pooler`.
3. Agregar `?sslmode=require` si no viene incluido. Si la contraseña tiene caracteres especiales, URL-encodeala.

Variables locales para migrar sin tocar Docker:

```powershell
$env:DB_URI="postgresql://<user>:<password>@<host-directo>/revia?sslmode=require"
$env:ADMIN_EMAIL="admin@<dominio>"
$env:ADMIN_PASSWORD="<password-de-10-a-128-caracteres>"

npm run migrate
npm run seed:categories
npm run seed:admin
```

- `seed:categories` es obligatorio: carga los 9 rubros, 39 subcategorías y atributos.
- `seed:admin` crea o promueve el admin y actualiza su contraseña. No lo ejecutes en cada deploy.
- **No** ejecutes `npm run seed` ni `seed:dev` en producción: crean usuarios y publicaciones demo con contraseña conocida.
- La configuración de negocio (Tasa, plazos, punto medio) usa los valores por defecto de `@revia/shared` hasta que la edites desde `/admin/configuracion`. No hace falta seed.

Después del seed, quitá `ADMIN_EMAIL` y `ADMIN_PASSWORD` de Render si los cargaste ahí.

## 4. Render — API

Crear un **Web Service** conectado al repo, rama `dev` (o `main` cuando se promueva el release).

| Campo              | Valor                                                                    |
| ------------------ | ------------------------------------------------------------------------ |
| Runtime            | Node                                                                     |
| Root Directory     | raíz del repo                                                            |
| Build Command      | `npm ci --include=dev && npm run build:api`                              |
| Start Command      | `npm run start -w @revia/api`                                            |
| Health Check Path  | `/health`                                                                |
| Pre-Deploy Command | `npm run migrate -w @revia/api && npm run seed:categories -w @revia/api` |
| Auto-Deploy        | sí, desde la rama elegida                                                |

`--include=dev` es necesario porque el pre-deploy usa `tsx` y porque `NODE_ENV=production` hace que npm omita devDependencies.

Si el plan no permite Pre-Deploy Command, corré `npm run migrate` y `npm run seed:categories` desde local con la URL directa de Neon antes de cada deploy que traiga migraciones.

### Variables de entorno (Render)

```env
NODE_ENV=production
NODE_VERSION=22

APP_URL=https://<dominio>
API_URL=https://api.<dominio>
CORS_ORIGINS=https://<dominio>,https://www.<dominio>

DB_URI=postgresql://<user>:<password>@<host-pooled>/revia?sslmode=require

JWT_SECRET=<64-hex>
JWT_EXPIRES_IN=1d
COOKIE_SECURE=true

GOOGLE_CLIENT_ID=<google-client-id>
GOOGLE_CLIENT_SECRET=<google-client-secret>
GOOGLE_CALLBACK_URL=https://api.<dominio>/api/v1/auth/google/callback

RESEND_API_KEY=re_<...>
EMAIL_FROM=REBIA <no-reply@<dominio>>

R2_ACCOUNT_ID=<...>
R2_ACCESS_KEY_ID=<...>
R2_SECRET_ACCESS_KEY=<...>
R2_BUCKET=<bucket>
R2_PUBLIC_URL=https://cdn.<dominio>

TALO_USER_ID=<...>
TALO_CLIENT_ID=<...>
TALO_CLIENT_SECRET=<...>
TALO_API_URL=https://sandbox-api.talo.com.ar
TALO_WEBHOOK_SECRET=<random>

KYC_REQUIRED=false

VAPID_PUBLIC_KEY=<...>
VAPID_PRIVATE_KEY=<...>
VAPID_SUBJECT=mailto:soporte@<dominio>

PAYOUT_ENCRYPTION_KEY=<64-hex>
```

Notas:

- **No definas `PORT`**: Render lo inyecta y la API ya lo lee de `process.env.PORT`.
- **`COOKIE_DOMAIN`**: dejar vacío cuando web y API están en dominios distintos. La cookie `revia_at` se emite en `api.<dominio>` y el navegador la envía a ese host; no hace falta compartirla con la web.
- **`PAYOUT_ENCRYPTION_KEY`** es obligatoria en producción. Debe tener 32 bytes en hex (64 caracteres) o base64. Si la rotás, los datos de cobro ya cifrados dejan de poder descifrarse: guardala en un gestor de secretos.
- **`JWT_SECRET`**: rotarlo invalida todas las sesiones.
- **`CORS_ORIGINS`**: valores exactos, separados por coma. Los previews de Vercel con URL aleatoria no funcionan con credenciales salvo que agregues esa URL exacta.
- **`API_URL`**: se usa para construir el webhook de Talo. Debe ser HTTPS y no terminar en `/`.
- **`R2_*`**: sin estas variables la API guarda imágenes en disco efímero y las pierde en cada deploy.
- Webhooks resultantes:
  - Talo: `https://api.<dominio>/api/v1/webhooks/talo?token=<TALO_WEBHOOK_SECRET>` (se registra automáticamente al crear el pago).
  - Didit: `https://api.<dominio>/api/v1/webhooks/didit` (se configura en Didit cuando se active KYC).

### Generar secretos

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npx web-push generate-vapid-keys
```

## 5. Vercel — Web

Proyecto nuevo, importando el mismo repo.

| Campo            | Valor                              |
| ---------------- | ---------------------------------- |
| Framework Preset | Next.js                            |
| Root Directory   | `apps/web`                         |
| Install Command  | `cd ../.. && npm ci --include=dev` |
| Build Command    | `cd ../.. && npm run build:web`    |
| Output Directory | dejar vacío (`.next`)              |
| Node.js Version  | 22.x                               |

Si Vercel muestra la opción “Include files outside of the Root Directory”, dejarla activada: el build necesita `packages/shared` y el `package-lock.json` de la raíz.

### Variables de entorno (Vercel)

```env
NEXT_PUBLIC_API_URL=https://api.<dominio>/api/v1
NEXT_PUBLIC_KYC_REQUIRED=false
```

- Son públicas y se **hornean en el build**: después de cambiarlas hay que redeployar.
- Cargalas en Production, Preview y Development (o al menos en Production).
- Si todavía no hay dominio propio, usá `https://<servicio>.onrender.com/api/v1` y `https://<proyecto>.vercel.app` en `APP_URL`, `CORS_ORIGINS` y `GOOGLE_CALLBACK_URL`. Después de mover al dominio final hay que actualizar esas variables y redeployar.

## 6. DNS en Hostinger

Si vas a mover los nameservers al registrar, primero completá el cambio y esperá la propagación. Después, en hPanel → Dominios → DNS / DNS Zone, agregá:

| Tipo  | Nombre              | Valor                               | Para          |
| ----- | ------------------- | ----------------------------------- | ------------- |
| A     | `@`                 | `76.76.21.21`                       | Vercel (apex) |
| CNAME | `www`               | `cname.vercel-dns.com`              | Vercel (www)  |
| CNAME | `api`               | `<servicio>.onrender.com`           | API en Render |
| CNAME | `cdn`               | `<host-público-de-R2>`              | R2 (opcional) |
| MX    | `send`              | el que indique Resend               | Resend        |
| TXT   | `send`              | `v=spf1 include:amazonses.com ~all` | Resend SPF    |
| TXT   | `resend._domainkey` | `p=<clave DKIM>`                    | Resend DKIM   |

Usá siempre los valores exactos que muestran Vercel, Render y Resend; pueden cambiar. El apex y `www` deben quedar agregados como dominios en Vercel, y `api.<dominio>` como custom domain en Render (Render emite el certificado solo cuando el CNAME resuelve).

## 7. Google Cloud

En Google Cloud Console → APIs & Services → OAuth consent screen / Google Auth Platform:

1. Tipo **External**, nombre REBIA, email de soporte y contacto del desarrollador.
2. Scopes: `openid`, `email`, `profile`.
3. Si la app queda en **Testing**, agregá los emails de prueba; para uso real, publicarla.

En Credentials → Create credentials → OAuth client ID → **Web application**:

- Authorized JavaScript origins:
  - `https://<dominio>`
  - `https://www.<dominio>`
  - `http://localhost:3000` (desarrollo)
- Authorized redirect URIs:
  - `https://api.<dominio>/api/v1/auth/google/callback`
  - `http://localhost:4000/api/v1/auth/google/callback` (desarrollo)

El redirect debe coincidir **exactamente** con `GOOGLE_CALLBACK_URL`.

## 8. Resend

1. Agregar y verificar el dominio en Resend con los registros DNS de la tabla anterior.
2. Crear una API key y cargarla en `RESEND_API_KEY`.
3. `EMAIL_FROM` debe usar un remitente del dominio verificado, por ejemplo `REBIA <no-reply@<dominio>>`.
4. Mientras el dominio no esté verificado, Resend solo permite enviar a tu propio email; para probar podés usar `onboarding@resend.dev` como remitente.

Pendiente de código: `apps/api/src/modules/notifications/email.service.ts` usa `soporte@marketdesign.shop` fijo como `replyTo`, y el footer del sitio muestra ese mismo email. Si el dominio final es otro, hay que actualizarlos.

## 9. Cloudflare R2

1. Crear bucket (por ejemplo `revia-prod`).
2. Crear un API token con permiso de escritura/lectura sobre ese bucket.
3. Habilitar acceso público por `r2.dev` (solo pruebas) o conectar un dominio propio (`cdn.<dominio>`).
4. Cargar `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` y `R2_PUBLIC_URL`.

No hace falta CORS: las imágenes se muestran con `<img>` y las subidas pasan por la API.

## 10. Talo y Didit

- **Talo**: mantener `TALO_API_URL=https://sandbox-api.talo.com.ar` hasta tener credenciales de producción. El webhook se registra por pago con `API_URL` + `TALO_WEBHOOK_SECRET`.
- **Didit**: con `KYC_REQUIRED=false` no se usa. Al activarlo, cargar `DIDIT_API_KEY`, `DIDIT_WEBHOOK_SECRET`, `DIDIT_WORKFLOW_ID`, `DIDIT_API_URL` y `DIDIT_CALLBACK_URL=https://<dominio>/verificacion`, y registrar el webhook en el panel de Didit.

## 11. Smoke test post-deploy

1. `https://api.<dominio>/health` responde `200`.
2. La home de la web carga rubros y publicaciones.
3. Registro con email: llega el correo de Resend y el link apunta a `https://<dominio>`.
4. Verificación de email, login y logout.
5. “Continuar con Google” vuelve al destino original.
6. Publicar un artículo con 3 fotos: las URLs finales son de `R2_PUBLIC_URL`.
7. Favoritos, follow y oferta.
8. Permiso de push y suscripción (requiere HTTPS).
9. Compra con pago sandbox de Talo: se confirma y aparece el chat de entrega.
10. Login de admin: redirige a `/admin`; revisar `/admin/configuracion`.
11. Chat y campana de notificaciones sin errores de CORS en consola.
12. Revisar logs de Render sin errores de conexión a Neon ni de variables faltantes.

## 12. Limitaciones del plan free

- **Render free** duerme tras ~15 minutos de inactividad. El primer request tarda ~50 s y los webhooks/cron pueden demorar o perderse. La reconciliación diaria de Talo y el job de órdenes recuperan parte del atraso. Para producción real: Render Starter o un keep-alive.
- **Neon free** suspende el compute por inactividad: la primera conexión puede tardar. El pool de Sequelize es de 10 conexiones.
- **Vercel Hobby** es para uso no comercial. Un marketplace es comercial: cuando se abra al público corresponde Vercel Pro.
- Las cookies cruzadas entre `*.vercel.app` y `*.onrender.com` pueden fallar en Safari; usar subdominios del mismo dominio evita el problema.
- El disco de Render es efímero: sin R2 se pierden fotos y avatares en cada deploy.

## 13. Operación

- Migraciones: siempre hacia adelante en producción. No editar migraciones ya aplicadas.
- `npm run migrate:down` baja **una** migración; usar solo en incidentes controlados.
- Backups: verificar el restore window de Neon antes del lanzamiento.
- Logs: Render → Logs. Los errores 5xx quedan además en la tabla `errors`.
- Secretos: guardar `JWT_SECRET`, `PAYOUT_ENCRYPTION_KEY` y `TALO_WEBHOOK_SECRET` en un gestor; no rotarlos sin plan.
