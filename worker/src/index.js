// Приём фото, видео и аудио с геометкой. Метаданные в D1, файлы в R2.
// Большие видео приходят частями: у Workers лимит 100 МБ на один запрос.
// Пароль лежит в секрете UPLOAD_PASSWORD, в коде его нет.
const PART = 8 * 1024 * 1024
const MAX = { route: 2e6, photo: 40e6, audio: 200e6, video: 600e6 }
const EXT = {
  route: { "application/geo+json": "geojson" },
  photo: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" },
  video: { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm", "video/3gpp": "3gp" },
  audio: { "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/wav": "wav", "audio/x-wav": "wav", "audio/ogg": "ogg", "audio/webm": "weba", "audio/amr": "amr", "audio/3gpp": "3ga", "audio/flac": "flac" },
}
const DISTRICTS = new Set(["gigant", "kompot"])
const BOX = [43.0, 76.6, 43.45, 77.3] // Алматы с запасом

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,HEAD,POST,PUT,OPTIONS",
  "access-control-allow-headers": "content-type,x-password,x-upload,range",
  "access-control-expose-headers": "content-length,content-range,etag",
  "access-control-max-age": "86400",
}
const json = (d, status = 200) => Response.json(d, { status, headers: { ...CORS, "cache-control": "no-store" } })
class Fail extends Error { constructor(status, code) { super(code); this.status = status } }

async function same(a, b) { // сравнение за постоянное время
  const h = s => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))
  return crypto.subtle.timingSafeEqual(await h(a), await h(b))
}
async function auth(req, env) {
  const { success } = await env.LIMIT.limit({ key: req.headers.get("cf-connecting-ip") || "local" })
  if (!success) throw new Fail(429, "too_many")
  let p = ""; try { p = decodeURIComponent(req.headers.get("x-password") || "") } catch {}
  if (!env.UPLOAD_PASSWORD || !await same(p, env.UPLOAD_PASSWORD)) throw new Fail(401, "bad_password")
}
const text = (v, n) => String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, "").trim().slice(0, n)
const view = (r, origin) => ({
  id: r.id, district: r.district, kind: r.kind, mime: r.mime, title: r.title, story: r.story, author: r.author,
  ll: [r.lat, r.lng], takenAt: r.taken_at, createdAt: r.created_at,
  url: `${origin}/media/${r.key}`, thumb: r.thumb ? `${origin}/media/${r.thumb}` : null,
})
// незаконченная загрузка: ключом служит секретный uploadId, пароль второй раз не нужен
async function pending(req, env, id) {
  const r = await env.DB.prepare("SELECT * FROM items WHERE id = ? AND status = 'pending'").bind(id).first()
  if (!r || !r.upload_id || !await same(req.headers.get("x-upload") || "", r.upload_id)) throw new Fail(404, "no_upload")
  return r
}

async function create(req, env) {
  await auth(req, env)
  const b = await req.json().catch(() => { throw new Fail(400, "bad_json") })
  const mime = String(b.mime || "").split(";")[0].toLowerCase(), ext = Object.hasOwn(EXT, b.kind) && EXT[b.kind][mime]
  if (!ext) throw new Fail(415, "bad_type")
  if (!Number.isInteger(b.size) || b.size < 1) throw new Fail(400, "bad_size")
  if (b.size > MAX[b.kind]) throw new Fail(413, "too_big")
  if (!DISTRICTS.has(b.district)) throw new Fail(400, "bad_district")
  const { lat, lng } = b
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < BOX[0] || lat > BOX[2] || lng < BOX[1] || lng > BOX[3]) throw new Fail(400, "bad_place")
  const title = text(b.title, 80); if (!title) throw new Fail(400, "no_title")
  const taken = b.takenAt && !isNaN(Date.parse(b.takenAt)) ? new Date(b.takenAt).toISOString() : null
  const id = crypto.randomUUID(), key = `${b.district}/${id}.${ext}`
  const up = await env.MEDIA.createMultipartUpload(key, { httpMetadata: { contentType: mime } })
  await env.DB.prepare("INSERT INTO items (id,district,kind,mime,key,size,title,story,author,lat,lng,taken_at,created_at,upload_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(id, b.district, b.kind, mime, key, b.size, title, text(b.story, 1000), text(b.author, 60), lat, lng, taken, Date.now(), up.uploadId).run()
  return json({ id, upload: up.uploadId, partSize: PART }, 201)
}

async function part(req, env, id, n) {
  const r = await pending(req, env, id), last = Math.ceil(r.size / PART)
  if (n < 1 || n > last) throw new Fail(400, "bad_part")
  const want = n < last ? PART : r.size - PART * (last - 1)
  if (+req.headers.get("content-length") !== want) throw new Fail(400, "bad_part_size")
  const p = await env.MEDIA.resumeMultipartUpload(r.key, r.upload_id).uploadPart(n, req.body)
  return json({ partNumber: p.partNumber, etag: p.etag })
}

async function thumb(req, env, id) {
  const r = await pending(req, env, id), buf = await req.arrayBuffer(), h = new Uint8Array(buf, 0, Math.min(3, buf.byteLength))
  if (buf.byteLength > 1e6 || h[0] !== 0xff || h[1] !== 0xd8 || h[2] !== 0xff) throw new Fail(400, "bad_thumb")
  const key = `${r.district}/${id}_s.jpg`
  await env.MEDIA.put(key, buf, { httpMetadata: { contentType: "image/jpeg" } })
  await env.DB.prepare("UPDATE items SET thumb = ? WHERE id = ?").bind(key, id).run()
  return json({ ok: true })
}

async function complete(req, env, id, origin) {
  const r = await pending(req, env, id), b = await req.json().catch(() => ({}))
  if (!Array.isArray(b.parts) || b.parts.length !== Math.ceil(r.size / PART)) throw new Fail(400, "bad_parts")
  const parts = b.parts.map(p => ({ partNumber: +p.partNumber, etag: String(p.etag) })).sort((x, y) => x.partNumber - y.partNumber)
  // если ответ потерялся в сети, файл уже собран: повторный вызов не должен падать
  let o = await env.MEDIA.head(r.key)
  if (!o) { try { o = await env.MEDIA.resumeMultipartUpload(r.key, r.upload_id).complete(parts) } catch { throw new Fail(409, "bad_parts") } }
  if (o.size !== r.size) throw new Fail(409, "bad_size")
  await env.DB.prepare("UPDATE items SET status = 'ok', upload_id = NULL WHERE id = ?").bind(id).run()
  return json(view(await env.DB.prepare("SELECT * FROM items WHERE id = ?").bind(id).first(), origin))
}

async function media(req, env, key) {
  const head = req.method === "HEAD", o = head ? await env.MEDIA.head(key) : await env.MEDIA.get(key, { range: req.headers, onlyIf: req.headers })
  if (!o) throw new Fail(404, "not_found")
  const h = new Headers(CORS); o.writeHttpMetadata(h)
  h.set("etag", o.httpEtag); h.set("accept-ranges", "bytes"); h.set("cache-control", "public, max-age=31536000, immutable")
  h.set("x-content-type-options", "nosniff"); h.set("content-security-policy", "default-src 'none'; sandbox")
  if (head) { h.set("content-length", o.size); return new Response(null, { headers: h }) }
  if (!o.body) return new Response(null, { status: req.headers.has("if-none-match") ? 304 : 412, headers: h })
  if (!req.headers.has("range") || !o.range) return new Response(o.body, { headers: h })
  const off = o.range.suffix ? o.size - o.range.suffix : o.range.offset || 0, len = o.range.suffix || o.range.length || o.size - off
  h.set("content-range", `bytes ${off}-${off + len - 1}/${o.size}`); h.set("content-length", len)
  return new Response(o.body, { status: 206, headers: h })
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname, m = req.method
    if (m === "OPTIONS") return new Response(null, { status: 204, headers: CORS })
    try {
      let x
      if (m === "GET" && p === "/api/items") {
        const { results } = await env.DB.prepare("SELECT * FROM items WHERE status = 'ok' ORDER BY created_at DESC LIMIT 2000").all()
        return json(results.map(r => view(r, u.origin)))
      }
      if (m === "POST" && p === "/api/check") { await auth(req, env); return json({ ok: true }) }
      if (m === "POST" && p === "/api/uploads") return await create(req, env)
      if (m === "PUT" && (x = /^\/api\/uploads\/([\w-]{36})\/parts\/(\d{1,4})$/.exec(p))) return await part(req, env, x[1], +x[2])
      if (m === "PUT" && (x = /^\/api\/uploads\/([\w-]{36})\/thumb$/.exec(p))) return await thumb(req, env, x[1])
      if (m === "POST" && (x = /^\/api\/uploads\/([\w-]{36})\/complete$/.exec(p))) return await complete(req, env, x[1], u.origin)
      if ((m === "GET" || m === "HEAD") && (x = /^\/media\/([a-z]+\/[\w-]+\.\w+)$/.exec(p))) return await media(req, env, x[1])
      throw new Fail(404, "not_found")
    } catch (e) {
      if (e instanceof Fail) return json({ error: e.message }, e.status)
      console.error(e); return json({ error: "server" }, 500)
    }
  },
}
