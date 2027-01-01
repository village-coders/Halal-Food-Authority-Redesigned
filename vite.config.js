import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {
  buildClearSessionCookie,
  buildSessionCookie,
  checkLoginRateLimit,
  clearLoginFailures,
  createSessionToken,
  getAuthConfig,
  getClientIp,
  getSessionFromHeaders,
  isRequestSecure,
  isSameOrigin,
  recordLoginFailure,
  verifyCredentials,
} from './server/auth.js'
import {
  getUpstashConfig,
  redisGetHero,
  redisSetHero,
  translateHeroWithGemini,
  validateHeroInput,
} from './server/heroSchema.js'
import {
  buildVisitorSummary,
  checkTrackRateLimit,
  getVisitorIp,
  isBotUserAgent,
  MAX_VISITOR_RECORDS,
  mergeVisitorRecord,
  redisClearVisitors,
  redisGetVisitors,
  redisRecordVisit,
  resolveVisitorLocation,
  validateTrackPayload,
} from './server/visitors.js'

function loadDotEnvIntoProcess() {
  const envPath = path.resolve(process.cwd(), '.env')
  if (!fs.existsSync(envPath)) return
  const content = fs.readFileSync(envPath, 'utf8')
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx === -1) continue
    const key = trimmed.slice(0, eqIdx).trim()
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '')
    if (!(key in process.env)) {
      process.env[key] = val
    }
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 64 * 1024) {
        reject(new Error('PAYLOAD_TOO_LARGE'))
        req.destroy()
      }
    })
    req.on('end', () => {
      if (!raw) return resolve({})
      try {
        resolve(JSON.parse(raw))
      } catch {
        reject(new Error('INVALID_JSON'))
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res, status, data, extraHeaders = {}) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v)
  }
  res.end(JSON.stringify(data))
}

function localAdminApiPlugin() {
  const enLocalePath = path.resolve(process.cwd(), 'src', 'locales', 'en.json')
  const localVisitorsPath = path.resolve(process.cwd(), 'server', '.local-visitors.json')

  function readLocalVisitorsStore() {
    try {
      if (!fs.existsSync(localVisitorsPath)) return { records: {}, totalHits: 0 }
      const parsed = JSON.parse(fs.readFileSync(localVisitorsPath, 'utf8'))
      return {
        records: parsed?.records && typeof parsed.records === 'object' ? parsed.records : {},
        totalHits: Number(parsed?.totalHits || 0) || 0,
      }
    } catch {
      return { records: {}, totalHits: 0 }
    }
  }

  function writeLocalVisitorsStore(store) {
    const entries = Object.entries(store.records)
      .sort((a, b) => (b[1]?.lastSeenMs || 0) - (a[1]?.lastSeenMs || 0))
      .slice(0, MAX_VISITOR_RECORDS)
    const trimmed = Object.fromEntries(entries)
    fs.writeFileSync(
      localVisitorsPath,
      JSON.stringify({ records: trimmed, totalHits: store.totalHits }, null, 2),
      'utf8'
    )
  }

  function readLocalHeroRecord() {
    try {
      const json = JSON.parse(fs.readFileSync(enLocalePath, 'utf8'))
      const hero = json?.home?.hero
      if (!hero) return null
      return {
        content: {
          en: {
            title: hero.title,
            description: hero.description,
            stats: hero.stats,
          },
        },
        applyToAllLanguages: false,
        updatedAt: fs.statSync(enLocalePath).mtime.toISOString(),
        updatedBy: 'local-en.json',
      }
    } catch {
      return null
    }
  }

  function writeLocalHeroToEnJson(heroData) {
    const json = JSON.parse(fs.readFileSync(enLocalePath, 'utf8'))
    if (!json.home || !json.home.hero) {
      throw new Error('home.hero missing in en.json')
    }
    json.home.hero.title = heroData.title
    json.home.hero.description = heroData.description
    json.home.hero.stats = {
      ...json.home.hero.stats,
      clients: { ...json.home.hero.stats?.clients, ...heroData.stats.clients },
      products: { ...json.home.hero.stats?.products, ...heroData.stats.products },
      certificates: { ...json.home.hero.stats?.certificates, ...heroData.stats.certificates },
      recognition: { ...json.home.hero.stats?.recognition, ...heroData.stats.recognition },
    }
    fs.writeFileSync(enLocalePath, JSON.stringify(json, null, 2) + '\n', 'utf8')
  }

  return {
    name: 'hfa-local-admin-api',
    configureServer(server) {
      loadDotEnvIntoProcess()

      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url || '').split('?')[0]
        if (!pathname.startsWith('/api/')) return next()

        // Reload .env dynamically if rotated during dev
        loadDotEnvIntoProcess()

        try {
          // POST /api/auth/login
          if (pathname === '/api/auth/login' && req.method === 'POST') {
            if (!isSameOrigin(req.headers)) {
              return sendJson(res, 403, { error: 'Invalid request origin.' })
            }
            const cfg = getAuthConfig(process.env)
            if (!cfg.configured) {
              console.error('[local-admin-api] ADMIN_* env vars missing. Run: node scripts/generate-admin-hash.js --write-env')
              return sendJson(res, 503, {
                error: 'Sign-in is temporarily unavailable. Please try again later.',
              })
            }
            const ip = getClientIp(req.headers)
            const rate = checkLoginRateLimit(ip)
            if (!rate.allowed) {
              return sendJson(
                res,
                429,
                { error: `Too many failed attempts. Try again in ${rate.retryAfterSec}s.` },
                { 'Retry-After': String(rate.retryAfterSec) }
              )
            }
            let body
            try {
              body = await readJsonBody(req)
            } catch {
              return sendJson(res, 400, { error: 'Invalid JSON body.' })
            }
            const result = verifyCredentials(body?.username, body?.password, process.env)
            if (!result.ok) {
              recordLoginFailure(ip)
              return sendJson(res, 401, { error: 'Invalid username or password.' })
            }
            clearLoginFailures(ip)
            const { token, expiresAt } = createSessionToken(result.username, cfg.sessionSecret)
            const secure = isRequestSecure(req.headers, req.socket?.encrypted ? 'https:' : 'http:')
            return sendJson(
              res,
              200,
              { authenticated: true, username: result.username, expiresAt },
              { 'Set-Cookie': buildSessionCookie(token, secure) }
            )
          }

          // POST /api/auth/logout
          if (pathname === '/api/auth/logout' && req.method === 'POST') {
            if (!isSameOrigin(req.headers)) {
              return sendJson(res, 403, { error: 'Invalid request origin.' })
            }
            const secure = isRequestSecure(req.headers, req.socket?.encrypted ? 'https:' : 'http:')
            return sendJson(
              res,
              200,
              { authenticated: false },
              { 'Set-Cookie': buildClearSessionCookie(secure) }
            )
          }

          // GET /api/auth/me
          if (pathname === '/api/auth/me' && req.method === 'GET') {
            const redisCfg = getUpstashConfig(process.env)
            const session = getSessionFromHeaders(req.headers, process.env)
            if (!session) {
              return sendJson(res, 200, { authenticated: false })
            }
            return sendJson(res, 200, {
              authenticated: true,
              username: session.username,
              expiresAt: session.expiresAt,
              storageMode: redisCfg.configured ? 'redis' : 'local-file',
            })
          }

          // GET /api/content/hero
          if (pathname === '/api/content/hero' && req.method === 'GET') {
            const redisCfg = getUpstashConfig(process.env)
            if (redisCfg.configured) {
              const record = await redisGetHero(process.env)
              return sendJson(res, 200, { data: record, storageMode: 'redis' })
            }
            return sendJson(res, 200, { data: readLocalHeroRecord(), storageMode: 'local-file' })
          }

          // PUT /api/content/hero
          if (pathname === '/api/content/hero' && req.method === 'PUT') {
            if (!isSameOrigin(req.headers)) {
              return sendJson(res, 403, { error: 'Invalid request origin.' })
            }
            const session = getSessionFromHeaders(req.headers, process.env)
            if (!session) {
              return sendJson(res, 401, { error: 'Authentication required.' })
            }
            let body
            try {
              body = await readJsonBody(req)
            } catch {
              return sendJson(res, 400, { error: 'Invalid JSON body.' })
            }
            const validated = validateHeroInput(body)
            if (validated.error) {
              return sendJson(res, 400, { error: validated.error })
            }

            const redisCfg = getUpstashConfig(process.env)
            if (redisCfg.configured) {
              const translatedContent = await translateHeroWithGemini(validated.data, process.env)
              const record = {
                content: translatedContent,
                applyToAllLanguages: validated.applyToAllLanguages,
                updatedAt: new Date().toISOString(),
                updatedBy: session.username,
              }
              await redisSetHero(record, process.env)
              return sendJson(res, 200, {
                ok: true,
                data: record,
                storageMode: 'redis',
                translatedLanguages: Object.keys(translatedContent),
              })
            }

            // Local dev mode: save straight into src/locales/en.json (triggers auto-translate watcher!)
            writeLocalHeroToEnJson(validated.data)
            const record = {
              content: { en: validated.data },
              applyToAllLanguages: validated.applyToAllLanguages,
              updatedAt: new Date().toISOString(),
              updatedBy: session.username,
            }
            return sendJson(res, 200, {
              ok: true,
              data: record,
              storageMode: 'local-file',
              translatedLanguages: ['en'],
              autoTranslateTriggered: true,
            })
          }

          // POST /api/analytics/track
          if (pathname === '/api/analytics/track' && req.method === 'POST') {
            if (!isSameOrigin(req.headers)) {
              return sendJson(res, 403, { error: 'Invalid origin.' })
            }
            const userAgent = req.headers['user-agent'] || ''
            if (isBotUserAgent(userAgent)) {
              return sendJson(res, 200, { ok: true })
            }
            const ip = getVisitorIp(req.headers, req.socket?.remoteAddress || '')
            if (!checkTrackRateLimit(ip)) {
              return sendJson(res, 429, { ok: false })
            }
            let body
            try {
              body = await readJsonBody(req)
            } catch {
              return sendJson(res, 400, { error: 'Invalid JSON.' })
            }
            const validated = validateTrackPayload(body)
            if (validated.skip) return sendJson(res, 200, { ok: true })
            if (validated.error) return sendJson(res, 400, { error: validated.error })

            const location = await resolveVisitorLocation(req.headers, ip)
            const redisCfg = getUpstashConfig(process.env)
            if (redisCfg.configured) {
              await redisRecordVisit(validated.data, ip, location, userAgent, process.env)
              return sendJson(res, 200, { ok: true })
            }

            const store = readLocalVisitorsStore()
            const existing = store.records[validated.data.visitorId] || null
            const updated = mergeVisitorRecord(existing, validated.data, ip, location, userAgent)
            if (updated) {
              store.records[validated.data.visitorId] = updated
              if (validated.data.eventType === 'pageview' || !existing) {
                store.totalHits += 1
              }
              writeLocalVisitorsStore(store)
            }
            return sendJson(res, 200, { ok: true })
          }

          // GET /api/analytics/visitors (Admin only)
          if (pathname === '/api/analytics/visitors' && req.method === 'GET') {
            const session = getSessionFromHeaders(req.headers, process.env)
            if (!session) {
              return sendJson(res, 401, { error: 'Authentication required.' })
            }
            const redisCfg = getUpstashConfig(process.env)
            if (redisCfg.configured) {
              const payload = await redisGetVisitors(process.env)
              return sendJson(res, 200, { ...payload, storageMode: 'redis' })
            }
            const store = readLocalVisitorsStore()
            const payload = buildVisitorSummary(Object.values(store.records), store.totalHits)
            return sendJson(res, 200, { ...payload, storageMode: 'local-file' })
          }

          // DELETE /api/analytics/visitors (Admin only)
          if (pathname === '/api/analytics/visitors' && req.method === 'DELETE') {
            if (!isSameOrigin(req.headers)) {
              return sendJson(res, 403, { error: 'Invalid request origin.' })
            }
            const session = getSessionFromHeaders(req.headers, process.env)
            if (!session) {
              return sendJson(res, 401, { error: 'Authentication required.' })
            }
            const redisCfg = getUpstashConfig(process.env)
            if (redisCfg.configured) {
              await redisClearVisitors(process.env)
              return sendJson(res, 200, { ok: true, storageMode: 'redis' })
            }
            writeLocalVisitorsStore({ records: {}, totalHits: 0 })
            return sendJson(res, 200, { ok: true, storageMode: 'local-file' })
          }

          return sendJson(res, 404, { error: 'API route not found.' })
        } catch (err) {
          console.error('[local-admin-api] Error:', err)
          return sendJson(res, 500, { error: 'Internal server error.' })
        }
      })
    },
  }
}

function autoTranslatePlugin() {
  const enLocalePath = path.resolve(process.cwd(), 'src', 'locales', 'en.json')
  const scriptPath = path.resolve(process.cwd(), 'scripts', 'translate-locales.js')

  let debounceTimer = null
  let isRunning = false
  let pendingRerun = false

  function runTranslate() {
    if (isRunning) {
      pendingRerun = true
      return
    }
    isRunning = true
    console.log('\n[auto-translate] en.json changed → syncing fr, de, es, it...')

    const child = spawn(process.execPath, [scriptPath, '--optional'], {
      stdio: 'inherit',
      cwd: process.cwd(),
    })

    child.on('close', (code) => {
      isRunning = false
      if (code === 0) {
        console.log('[auto-translate] ✓ Locales synced.\n')
      } else {
        console.warn(`[auto-translate] Exited with code ${code}.\n`)
      }
      if (pendingRerun) {
        pendingRerun = false
        runTranslate()
      }
    })
  }

  return {
    name: 'hfa-auto-translate',
    configureServer(server) {
      server.watcher.on('change', (file) => {
        if (path.resolve(file) !== enLocalePath) return
        clearTimeout(debounceTimer)
        debounceTimer = setTimeout(runTranslate, 600)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localAdminApiPlugin(), autoTranslatePlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom', 'react-helmet-async'],
          'i18n-vendor': ['i18next', 'react-i18next', 'i18next-browser-languagedetector'],
          'motion-vendor': ['framer-motion'],
          'swiper-vendor': ['swiper'],
          'icons-vendor': ['lucide-react', 'react-icons'],
        },
      },
    },
  },
})
