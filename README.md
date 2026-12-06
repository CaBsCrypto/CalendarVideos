# Calendar Videos 📅🎬

Planner de contenido con IA: calendario editorial, creador de posts para X/Twitter, LinkedIn, YouTube, TikTok y blogs, generación de imágenes, dictado por voz y campañas semanales.

## Stack

| Capa | Tecnología |
|------|-----------|
| Frontend | React 19 + Vite + Tailwind CSS 4 + Motion |
| Backend | Vercel Serverless Functions (función catch-all única en `api/`) |
| Base de datos | Neon Postgres (serverless) |
| Auth | Privy (`@privy-io/react-auth` + `@privy-io/node`) |
| IA texto | OpenRouter (default: `google/gemini-2.5-flash`) |
| IA tendencias | OpenRouter + Perplexity Sonar (búsqueda web nativa) |
| IA imágenes | OpenRouter (default: `google/gemini-2.5-flash-image`) |
| Transcripción | Whisper vía Groq (`whisper-large-v3-turbo`) |

## Estructura

```
api/
  [...slug].ts        → Función serverless catch-all (router principal)
  _cron.ts            → Entrada dedicada para Vercel Cron (/api/cron/publish-due)
  _lib/
    db.ts             → cliente Neon Postgres
    auth.ts           → verificación de tokens Privy
    openrouter.ts     → cliente OpenRouter + Groq Whisper
    fallbacks.ts      → motores locales offline (la app nunca se rompe)
    routes/
      ai.ts           → 14 endpoints de IA y publicación manual
      data.ts         → CRUD de datos (items, versiones, assets, canales, equipo, cuentas, logs)
      cron.ts         → auto-publicación programada de posts vencidos
      schema.ts       → ejecución idempotente del DDL vía /api/run-schema
    social/
      twitter.ts      → publicación en X/Twitter (OAuth 1.0a)
      linkedin.ts     → publicación en LinkedIn
      youtube.ts      → subida de videos en YouTube
      instagram.ts    → publicación en Instagram Graph API
      tiktok.ts       → subida de videos en TikTok
db/
  schema.sql          → DDL de las 7 tablas en Neon Postgres
scripts/
  run-schema.mjs      → aplica db/schema.sql y verifica las 7 tablas
  smoke.mjs           → smoke-test de regresión contra la API desplegada
  setup-env.mjs       → carga variables de entorno en Vercel Production y redeploya
src/
  api-client.ts       → fetch autenticado desde el frontend
  main.tsx            → PrivyProvider + puente de usuario
  App.tsx             → estado global (optimista: local + nube)
  components/         → vistas (Calendario, Kanban, Creador IA, Galería, Conexiones, Logs)
```

## Puesta en marcha

1. **Instalar dependencias**
   ```bash
   npm install
   ```

2. **Configurar variables**: copia `.env.example` → `.env.local` y rellena:
   - `OPENROUTER_API_KEY` → https://openrouter.ai/keys
   - `DATABASE_URL` → Vercel → Storage → Neon → ".env.local"
   - `VITE_PRIVY_APP_ID` / `PRIVY_APP_ID` / `PRIVY_APP_SECRET` → https://dashboard.privy.io
   - `GROQ_API_KEY` → https://console.groq.com/keys
   - `CRON_SECRET` → secreto aleatorio para proteger `/api/cron/publish-due` y `/api/run-schema`

3. **Crear las tablas** (una sola vez):
   ```bash
   npm run db:schema
   ```
   (o pega el contenido de `db/schema.sql` directamente en el SQL Editor de Neon).

4. **Desarrollo local**
   ```bash
   npx vercel link   # primera vez: enlaza con tu proyecto de Vercel
   npm run dev       # = vercel dev (frontend + funciones /api)
   ```

5. **Verificación (lint, build y smoke test)**
   ```bash
   npm run lint      # tsc --noEmit
   npm run build     # vite build
   npm run smoke     # verifica endpoints contra producción (o pasa una BASE_URL)
   ```

## Despliegue y Cron

```bash
npx vercel deploy --prod
```

Configura las mismas variables de entorno en el dashboard de Vercel
(Project → Settings → Environment Variables), o usa `node scripts/setup-env.mjs CLAVE=valor`.

`vercel.json` programa 3 ejecuciones diarias del cron de auto-publicación (`/api/cron/publish-due` a las `08:00`, `14:00` y `20:00` UTC), protegido mediante `Authorization: Bearer <CRON_SECRET>`.

## Notas

- **Sin API keys, la app funciona igual**: todos los endpoints de IA tienen
  motores de fallback locales (contenido, imágenes SVG, tendencias, KPIs).
- **Sin login**, los datos viven en `localStorage`. Al iniciar sesión con Privy,
  se sincronizan automáticamente con Neon (y viceversa).
- Límite de Vercel: peticiones de 4.5 MB → las notas de voz deben ser de
  ~3 minutos máximo (se acepta webm/opus directo del navegador).
