// Добавить материал с телефона: фото, видео или аудио с точкой на карте.
// Точку берём из самого файла, если она там есть; для только что снятого из геопозиции телефона; иначе её ставят на карте.
const MEDIA = {
  // GPS и дата из EXIF в JPEG
  exif(buf) {
    const d = new DataView(buf), out = {}
    try {
      if (d.getUint16(0) !== 0xffd8) return out
      let p = 2
      while (p + 4 < d.byteLength) {
        const m = d.getUint16(p), len = d.getUint16(p + 2)
        if ((m & 0xff00) !== 0xff00 || m === 0xffda) break
        if (m === 0xffe1 && d.getUint32(p + 4) === 0x45786966) {
          const t = p + 10, le = d.getUint16(t) === 0x4949, u16 = o => d.getUint16(t + o, le), u32 = o => d.getUint32(t + o, le)
          const ifd = o => { const r = {}; for (let i = 0, n = u16(o); i < n; i++) { const e = o + 2 + i * 12; r[u16(e)] = { n: u32(e + 4), at: e + 8 } } return r }
          const str = x => { const o = x.n > 4 ? u32(x.at) : x.at; let s = ""; for (let i = 0; i < x.n - 1; i++) s += String.fromCharCode(d.getUint8(t + o + i)); return s }
          const root = ifd(u32(4))
          if (root[0x8769]) { const x = ifd(u32(root[0x8769].at))[0x9003], m = x && /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(str(x)); if (m) out.date = new Date(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) }
          if (root[0x8825]) {
            const g = ifd(u32(root[0x8825].at)), deg = x => { const o = u32(x.at), q = i => u32(o + i * 8) / u32(o + i * 8 + 4); return q(0) + q(1) / 60 + (q(2) || 0) / 3600 }
            if (g[2] && g[4]) { const la = deg(g[2]) * (g[1] && str(g[1])[0] === "S" ? -1 : 1), ln = deg(g[4]) * (g[3] && str(g[3])[0] === "W" ? -1 : 1); if (isFinite(la) && isFinite(ln) && (la || ln)) out.ll = [la, ln] }
          }
          break
        }
        p += 2 + len
      }
    } catch (e) {}
    return out
  },
  // в видео телефона координаты записаны строкой вида +43.2475+076.9655/
  async videoPlace(f) {
    const n = 3e6, bits = f.size > 2 * n ? [f.slice(0, n), f.slice(-n)] : [f]
    for (const b of bits) { const m = /([+-]\d{2}\.\d{3,})([+-]\d{3}\.\d{3,})/.exec(new TextDecoder("latin1").decode(await b.arrayBuffer())); if (m && (+m[1] || +m[2])) return [+m[1], +m[2]] }
    return null
  },
  jpeg(src, w, h, max, q) {
    const k = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k)
    c.getContext("2d").drawImage(src, 0, 0, c.width, c.height)
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("canvas")), "image/jpeg", q))
  },
  async photo(f) {
    const url = URL.createObjectURL(f), im = new Image()
    try { im.src = url; await im.decode(); return { blob: await this.jpeg(im, im.naturalWidth, im.naturalHeight, 2560, .86), thumb: await this.jpeg(im, im.naturalWidth, im.naturalHeight, 480, .78) } }
    finally { URL.revokeObjectURL(url) }
  },
  // кадр для обложки; если браузер не умеет этот формат, обойдёмся без неё
  frame(f) {
    return new Promise(ok => {
      const vd = document.createElement("video"), url = URL.createObjectURL(f)
      const end = b => { clearTimeout(tm); URL.revokeObjectURL(url); vd.removeAttribute("src"); vd.load(); ok(b) }, tm = setTimeout(() => end(null), 7000)
      vd.muted = vd.playsInline = true; vd.preload = "auto"
      vd.onloadeddata = () => { vd.currentTime = Math.min(.5, (vd.duration || 1) / 2) }
      vd.onseeked = () => this.jpeg(vd, vd.videoWidth, vd.videoHeight, 480, .78).then(end, () => end(null))
      vd.onerror = () => end(null); vd.src = url; vd.load()
    })
  },
  mime(f, kind) {
    const t = (f.type || "").split(";")[0].toLowerCase(), x = (f.name || "").split(".").pop().toLowerCase()
    const same = { "video/x-m4v": "video/mp4", "audio/m4a": "audio/mp4", "audio/mp3": "audio/mpeg", "audio/vnd.wave": "audio/wav", "audio/wave": "audio/wav", "audio/x-flac": "audio/flac", "audio/opus": "audio/ogg", "video/3gpp2": "video/3gpp" }
    if (kind === "audio" && t.startsWith("video/")) return { "video/mp4": "audio/mp4", "video/webm": "audio/webm", "video/3gpp": "audio/3gpp" }[t] || t
    return same[t] || t || { mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", webm: kind + "/webm", mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg", opus: "audio/ogg", amr: "audio/amr" }[x] || ""
  },
}

const ADD_ERR = { bad_password: "Пароль не подошёл", too_many: "Слишком много попыток. Подождите минуту", bad_type: "Этот формат мы не принимаем. Подойдут JPEG, MP4, MOV, MP3, M4A", too_big: "Файл слишком большой. Видео до 600 МБ, аудио до 200 МБ", bad_place: "Точка слишком далеко от Алматы. Поставьте её на карте", no_title: "Добавьте название" }
async function addCall(path, o = {}) {
  const r = await fetch(API + path, o), b = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(ADD_ERR[b.error] || "Сервер не принял материал. Попробуйте ещё раз"), { code: b.error, status: r.status })
  return b
}
// часть файла: с прогрессом и повторами, потому что мобильная сеть рвётся
function addPart(path, blob, token, onProg) {
  const once = () => new Promise((ok, no) => {
    const x = new XMLHttpRequest(); x.open("PUT", API + path); x.setRequestHeader("x-upload", token)
    x.upload.onprogress = e => onProg(e.loaded)
    x.onload = () => { if (x.status === 200) return ok(JSON.parse(x.responseText)); no(Object.assign(new Error("Сервер не принял часть файла"), { fatal: x.status < 500 })) }
    x.onerror = () => no(new Error("Связь прервалась")); x.send(blob)
  })
  return (async () => { for (let i = 0; ; i++) try { return await once() } catch (e) { if (e.fatal || i >= 5) throw e; onProg(0); await new Promise(r => setTimeout(r, 1000 * 2 ** i)) } })()
}

PAGES.add = v => {
  const Q = new URLSearchParams(location.hash.split("?")[1] || ""), PW = "ul-pass", WHO = "ul-author"
  const at = (Q.get("at") || "").split(",").map(Number), pl = placeById(Q.get("place"))
  const start = at.length === 2 && at.every(n => isFinite(n) && n) ? at : pl?.ll ? [pl.ll[1], pl.ll[0]] : null
  const st = { kind: "photo", file: null, thumb: null, mime: "", taken: null, ll: start, dist: DIST, busy: false, job: 0, manual: !!start, pts: [], draw: false, min: 0 }
  v.innerHTML = `<form class="add" id="add" novalidate>
    <h1>Добавить материал</h1>
    <div class="akind" role="group" aria-label="Что добавить">${ADD_KINDS.map(([k, t, i]) => `<button type="button" data-k="${k}">${i}<span>${t}</span></button>`).join("")}</div>
    <div class="asrc"><button type="button" class="btn" id="a-new"></button><button type="button" class="btn ghost" id="a-pick"></button></div>
    <p class="small" id="a-hint" hidden></p><input type="file" id="a-cam" hidden><input type="file" id="a-file" hidden>
    <div class="aprev" id="a-prev" hidden></div><p class="err" id="e-file" role="alert"></p>
    <section class="aplace"><div class="aph"><h2 id="a-pt">Место</h2><button type="button" class="btn ghost sm" id="a-geo">${IC.pin}Я здесь</button><button type="button" class="btn ghost sm" id="a-undo" hidden></button></div>
      <p class="awhere" id="a-where" aria-live="polite"></p><div class="amapbox" id="a-map" role="region" aria-label="Карта: нажмите, чтобы поставить точку"></div>
      <div class="seg adist" role="group" aria-label="Район">${Object.entries(DISTRICTS).map(([k, d]) => `<button type="button" data-dist="${k}">${d.name}</button>`).join("")}</div>
      <p class="err" id="e-ll" role="alert"></p></section>
    <label class="fld">Название<input id="a-title" maxlength="80" autocomplete="off" placeholder="Например: яблоня у калитки"><span class="err" id="e-title" role="alert"></span></label>
    <label class="fld">Что здесь происходит<textarea id="a-story" maxlength="1000" rows="3" placeholder="Необязательно"></textarea></label>
    <label class="fld">Ваше имя<input id="a-author" maxlength="60" autocomplete="name" placeholder="Необязательно, увидят все"></label>
    <label class="fld" id="a-pwf">Пароль<input id="a-pw" type="password" autocomplete="off" autocapitalize="none" spellcheck="false"><span class="err" id="e-pw" role="alert"></span></label>
    <p class="anote">Материал и точка сразу появятся на карте, их увидят все.</p>
    <div class="ago"><div class="abarp" id="a-bar" hidden role="progressbar" aria-label="Загрузка" aria-valuemin="0" aria-valuemax="100"><i></i></div><p class="err" id="e-send" role="alert"></p><button class="btn wide" id="a-send">Отправить</button></div>
  </form>`
  const el = id => $("#" + id, v), say = (k, t) => { el("e-" + k).textContent = t || "" }
  el("a-author").value = localStorage.getItem(WHO) || ""; el("a-pw").value = localStorage.getItem(PW) || ""; el("a-pwf").hidden = !!localStorage.getItem(PW)

  // ---------- место ----------
  const near = ll => Object.entries(DISTRICTS).sort(([, a], [, b]) => Math.hypot(a.center[0] - ll[0], (a.center[1] - ll[1]) * .73) - Math.hypot(b.center[0] - ll[0], (b.center[1] - ll[1]) * .73))[0][0]
  const city = [[43, 76.6], [43.45, 77.3]], map = osmMap(el("a-map"), { area: DISTRICTS[DIST].AREA, wheel: true, zoomPos: "bottomright" })
  let mark = null
  if (map) { map.setMaxBounds(city); map.setMinZoom(10); map.on("click", e => { if (st.busy) return; if (st.kind === "route") { if (st.draw) { st.pts.push([e.latlng.lat, e.latlng.lng]); line() } return } st.manual = true; place([e.latlng.lat, e.latlng.lng], "Точка поставлена на карте") }) }
  onLeave(() => map && map.remove())
  const dist = k => { st.dist = k; $$("[data-dist]", v).forEach(b => b.setAttribute("aria-pressed", b.dataset.dist === k)) }
  const where = t => { el("a-where").textContent = t }
  function place(ll, t, fly) {
    if (ll[0] < city[0][0] || ll[0] > city[1][0] || ll[1] < city[0][1] || ll[1] > city[1][1]) { where("Геометка далеко от Алматы. Поставьте точку на карте"); return }
    st.ll = ll; dist(near(ll)); where(t); say("ll")
    if (!map || st.kind === "route") return
    if (!mark) { mark = L.marker(ll, { draggable: true, autoPan: true, icon: L.divIcon({ className: "mg-w", html: `<span class="mg mg-places">${glyph("places")}</span>`, iconSize: [0, 0] }) }).addTo(map); mark.on("dragend", () => { const q = mark.getLatLng(); st.manual = true; place([q.lat, q.lng], "Точка поставлена на карте") }) }
    else mark.setLatLng(ll)
    if (fly) map.setView(ll, Math.max(map.getZoom(), 17), { animate: false })
  }
  let geoN = 0
  function geo(auto) {
    if (!navigator.geolocation) return where("Этот браузер не даёт геопозицию. Поставьте точку на карте")
    const n = ++geoN; where("Определяем, где вы…"); el("a-geo").disabled = true
    navigator.geolocation.getCurrentPosition(p => { if (!v.contains(el("a-geo"))) return; el("a-geo").disabled = false; if (n !== geoN || (auto && st.manual)) return
      place([p.coords.latitude, p.coords.longitude], `Геопозиция телефона, точность ${Math.round(p.coords.accuracy)} м. Точку можно сдвинуть`, true)
    }, e => { const b = el("a-geo"); if (!b) return; b.disabled = false; if (n === geoN && !(auto && st.manual)) where(e.code === 1 ? "Доступ к геопозиции закрыт. Поставьте точку на карте" : "Не получилось определить место. Поставьте точку на карте") }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 15000 })
  }
  el("a-geo").onclick = () => { st.manual = false; geo() }
  $$("[data-dist]", v).forEach(b => b.onclick = () => { dist(b.dataset.dist); if (!st.ll && map) map.fitBounds(DISTRICTS[st.dist].AREA) })
  dist(DIST); if (start) place(start, "Точка взята с карты", true); else where("Нажмите на карту или кнопку «Я здесь»")

  // ---------- файл ----------
  let purl = null, rec = null
  const dropUrl = () => { if (purl) URL.revokeObjectURL(purl); purl = null }
  onLeave(() => { dropUrl(); stopRec(true) })
  function clear() { st.job++; st.file = st.thumb = null; dropUrl(); el("a-prev").hidden = true; el("a-prev").innerHTML = ""; el("a-cam").value = el("a-file").value = "" }
  function kind(k) {
    if (st.watch != null) return toast("Сначала остановите запись маршрута")
    const was = st.kind; stopRec(true); clear(); say("file"); st.kind = k; el("add").classList.toggle("rt", k === "route"); el("a-hint").hidden = k !== "route"; el("a-pt").textContent = k === "route" ? "Маршрут" : "Место"
    if (k === "route") { st.ll = null; if (mark) { mark.remove(); mark = null } routeUI(); line() }
    else if (was === "route") { st.pts = []; st.draw = false; line(); st.ll = null; st.manual = false; where("Нажмите на карту или кнопку «Я здесь»") }
    $$("[data-k]", v).forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k))
    el("a-new").textContent = { photo: "Снять фото", video: "Снять видео", audio: "Записать звук", route: "Начать запись" }[k]
    el("a-pick").textContent = { audio: "Выбрать файл", route: "Нарисовать на карте" }[k] || "Из галереи"
    const acc = { photo: "image/*", video: "video/*", audio: "audio/*,.m4a,.mp3,.wav,.aac,.ogg,.opus,.amr", route: "" }[k]
    el("a-cam").accept = el("a-file").accept = acc; if (k !== "audio") el("a-cam").setAttribute("capture", "environment")
  }
  $$("[data-k]", v).forEach(b => b.onclick = () => { if (!st.busy) kind(b.dataset.k) })
  el("a-pick").onclick = () => { if (st.kind === "route") return drawBtn(); stopRec(true); el("a-file").click() }
  el("a-new").onclick = () => { if (st.kind === "route") return st.watch != null ? stopWalk() : startWalk(); if (st.kind !== "audio") { geo(true); el("a-cam").click() } else rec ? stopRec() : startRec() }
  el("a-cam").onchange = e => e.target.files[0] && take(e.target.files[0], true)
  el("a-file").onchange = e => e.target.files[0] && take(e.target.files[0], false)

  async function take(f, fresh) {
    clear(); say("file"); const job = st.job, k = st.kind, live = () => job === st.job && v.contains(el("a-prev"))
    const box = el("a-prev"); box.hidden = false; box.innerHTML = `<p class="small">Готовим файл…</p>`
    st.taken = f.lastModified ? new Date(f.lastModified) : new Date()
    let ll = null, blob = f, thumb = null, mime = MEDIA.mime(f, k)
    try {
      if (k === "photo") {
        const x = MEDIA.exif(await f.slice(0, 262144).arrayBuffer()); ll = x.ll; if (x.date && !isNaN(x.date)) st.taken = x.date
        const p = await MEDIA.photo(f); blob = p.blob; thumb = p.thumb; mime = "image/jpeg"
      } else if (k === "video") { ll = await MEDIA.videoPlace(f); thumb = await MEDIA.frame(f) }
    } catch (e) { if (live()) { clear(); say("file", k === "photo" ? "Не получилось открыть фото. Сохраните его как JPEG и попробуйте снова" : "Не получилось прочитать файл") } return }
    if (!live()) return
    st.file = blob; st.thumb = thumb; st.mime = mime; purl = URL.createObjectURL(blob)
    const mb = blob.size / 1048576
    box.innerHTML = (k === "photo" ? `<img src="${purl}" alt="Выбранное фото">` : k === "video" ? `<video src="${purl}" controls playsinline preload="metadata"></video>` : `<audio src="${purl}" controls></audio>`) + `<p class="small">${mb < 1 ? Math.max(1, Math.round(mb * 1024)) + " КБ" : mb.toFixed(1).replace(".", ",") + " МБ"}</p>`
    if (ll && !start) { geoN++; el("a-geo").disabled = false; st.manual = false; place(ll, "Место взято из файла. Точку можно сдвинуть", true) }
    else if (!fresh && !st.ll) where("В файле нет геометки. Нажмите «Я здесь» или поставьте точку на карте")
  }

  // ---------- запись звука ----------
  async function startRec() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return say("file", "Этот браузер не умеет записывать. Запишите звук в диктофоне и выберите файл")
    clear(); say("file"); let s
    try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }) } catch (e) { return say("file", "Нет доступа к микрофону. Разрешите его в настройках браузера") }
    if (!v.contains(el("a-prev")) || st.kind !== "audio" || rec) return s.getTracks().forEach(t => t.stop())
    geo(true)
    const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find(t => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(s, type ? { mimeType: type } : {}), bits = [], t0 = Date.now()
    const box = el("a-prev"); box.hidden = false; box.innerHTML = `<p class="arec"><i></i><span>0:00</span></p>`
    const tm = setInterval(() => { const x = $(".arec span", box); if (x) x.textContent = fmt((Date.now() - t0) / 1000) }, 250)
    r.ondataavailable = e => e.data.size && bits.push(e.data)
    r.onstop = () => { clearInterval(tm); s.getTracks().forEach(t => t.stop()); if (!r.drop) take(new File(bits, "record", { type: r.mimeType || type, lastModified: t0 }), true) }
    rec = r; r.start(1000); el("a-new").textContent = "Остановить запись"
  }
  function stopRec(drop) { if (!rec) return; const r = rec; rec = null; r.drop = drop; if (r.state !== "inactive") r.stop(); const b = el("a-new"); if (b) b.textContent = "Записать звук"; if (drop && el("a-prev")) el("a-prev").hidden = true }

  // ---------- маршрут: запись по GPS или рисование на карте ----------
  const DRAFT = "ul-route"
  let track = null, walkWake = null, t0 = 0, spent = 0
  const awake = async () => { if (st.watch != null && !document.hidden) { const w = await navigator.wakeLock?.request("screen").catch(() => null); if (st.watch != null) walkWake = w; else w?.release() } }
  function line() {
    if (track) { track.remove(); track = null }
    if (map && st.pts.length) track = L.layerGroup([L.polyline(st.pts, { color: "#000", weight: 10 }), L.polyline(st.pts, { color: "#FFE800", weight: 6 }), L.circleMarker(st.pts[0], { radius: 7, color: "#000", weight: 3, fillColor: "#fff", fillOpacity: 1 }), L.circleMarker(st.pts.at(-1), { radius: 7, color: "#fff", weight: 3, fillColor: "#000", fillOpacity: 1 })].map(x => (x.options.interactive = false, x))).addTo(map)
    if (st.kind !== "route") return
    if (st.pts.length) place(st.pts[0], "")
    else st.ll = null
    where(st.pts.length > 1 ? `Длина ${UGC.kmText(st.pts)}` : st.watch != null ? "Ждём сигнал GPS и первые шаги…" : st.draw ? "Нажимайте на карту по ходу пути" : "Маршрута пока нет")
    if (st.pts.length > 1) { say("file"); if (st.watch == null) st.file = new Blob([JSON.stringify({ type: "Feature", properties: { minutes: Math.round(spent / 60000) }, geometry: { type: "LineString", coordinates: st.pts.map(p => [+p[1].toFixed(6), +p[0].toFixed(6)]) } })], { type: "application/geo+json" }) }
    else st.file = null
    st.mime = "application/geo+json"; st.taken = new Date(); el("a-undo").hidden = !st.pts.length || st.watch != null; el("a-undo").textContent = st.draw ? "Убрать точку" : "Стереть"
  }
  function routeUI() {
    const on = st.watch != null, b = el("a-new"); b.classList.toggle("rec", on); b.textContent = on ? "Остановить запись" : st.pts.length && !st.draw ? "Продолжить запись" : "Начать запись"
    el("a-pick").disabled = on; el("a-pick").setAttribute("aria-pressed", st.draw); el("a-pick").textContent = st.draw ? "Закончить рисовать" : "Нарисовать на карте"
    el("a-hint").textContent = on ? "Идите. Не блокируйте экран и не закрывайте страницу, иначе телефон остановит GPS." : "Включите запись и идите, линия появится сама. Или нарисуйте путь на карте."
  }
  function drawBtn() { st.draw = !st.draw; if (st.draw && !st.pts.length && map && map.getZoom() < 15.5) map.setZoom(15.5, { animate: false }); routeUI(); line(); if (st.draw) el("a-map").scrollIntoView({ block: "center" }) }
  el("a-undo").onclick = () => { if (st.busy) return; if (st.draw) st.pts.pop(); else { st.pts = []; spent = 0 } localStorage.removeItem(DRAFT); line(); routeUI() }
  function startWalk() {
    if (!navigator.geolocation) return say("file", "Этот браузер не даёт геопозицию. Нарисуйте маршрут на карте")
    if (st.draw) { st.draw = false; st.pts = []; spent = 0 }
    say("file"); st.file = null; t0 = Date.now()
    st.watch = navigator.geolocation.watchPosition(p => {
      if (!v.contains(el("a-map")) || st.watch == null) return
      const c = p.coords, q = [c.latitude, c.longitude], last = st.pts.at(-1)
      if (c.accuracy > 60) { if (!last) where(`Сигнал слабый, точность ${Math.round(c.accuracy)} м. Выйдите на открытое место`); return }
      // стоим на месте: GPS дрожит, такие точки пропускаем
      if (last && L.latLng(last).distanceTo(q) < Math.max(5, Math.min(c.accuracy / 2, 15))) return
      st.pts.push(q); line(); map && map.setView(q, Math.max(map.getZoom(), 17), { animate: false })
      try { localStorage.setItem(DRAFT, JSON.stringify({ pts: st.pts, spent: spent + Date.now() - t0, at: Date.now() })) } catch (e) {}
    }, e => { if (e.code === 1) { stopWalk(); say("file", "Доступ к геопозиции закрыт. Разрешите его в настройках или нарисуйте маршрут на карте") } }, { enableHighAccuracy: true, maximumAge: 0 })
    awake(); routeUI(); line()
  }
  function stopWalk() {
    if (st.watch == null) return
    navigator.geolocation.clearWatch(st.watch); st.watch = null; spent += Date.now() - t0; walkWake?.release().catch(() => {}); walkWake = null
    if (v.contains(el("a-map"))) { routeUI(); line(); if (st.pts.length > 1 && map) map.fitBounds(st.pts, { padding: [30, 30], maxZoom: 18, animate: false }) }
  }
  document.addEventListener("visibilitychange", awake); onLeave(() => { document.removeEventListener("visibilitychange", awake); if (st.watch != null) { navigator.geolocation.clearWatch(st.watch); st.watch = null; walkWake?.release().catch(() => {}) } })

  // ---------- отправка ----------
  const guard = e => { if (st.busy || st.watch != null || rec) e.preventDefault() }
  addEventListener("beforeunload", guard); onLeave(() => removeEventListener("beforeunload", guard))
  el("add").onsubmit = async e => {
    e.preventDefault(); if (st.busy) return
    const title = el("a-title").value.trim(), pw = el("a-pw").value.trim()
    say("send"); say("file", rec || st.watch != null ? "Сначала остановите запись" : st.file ? "" : st.kind === "route" ? "Запишите или нарисуйте маршрут" : "Добавьте фото, видео или аудио"); say("ll", st.ll || st.kind === "route" ? "" : "Поставьте точку на карте"); say("title", title ? "" : "Добавьте название"); say("pw", pw ? "" : "Введите пароль")
    const bad = $$(".err", v).find(x => x.textContent); if (bad) return bad.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" })
    const btn = el("a-send"), bar = el("a-bar"), f = st.file, prog = n => { const p = Math.min(100, Math.round(n / f.size * 100)); bar.firstElementChild.style.width = p + "%"; bar.setAttribute("aria-valuenow", p); btn.textContent = `Отправляем, ${p}%` }
    const lock = on => { st.busy = on; btn.disabled = on; bar.hidden = !on; $$("input,textarea,.akind button,.asrc button", v).forEach(x => x.disabled = on); if (!on) btn.textContent = "Отправить" }
    lock(true); prog(0); const wake = await navigator.wakeLock?.request("screen").catch(() => null)
    try {
      const u = await addCall("/api/uploads", { method: "POST", headers: { "content-type": "application/json", "x-password": encodeURIComponent(pw) }, body: JSON.stringify({ kind: st.kind, mime: st.mime, size: f.size, district: st.dist, title, story: el("a-story").value, author: el("a-author").value, lat: st.ll[0], lng: st.ll[1], takenAt: st.taken?.toISOString() }) })
      localStorage.setItem(PW, pw); localStorage.setItem(WHO, el("a-author").value.trim())
      const parts = []
      for (let i = 0; i * u.partSize < f.size; i++) { const a = i * u.partSize; parts.push(await addPart(`/api/uploads/${u.id}/parts/${i + 1}`, f.slice(a, a + u.partSize), u.upload, n => prog(a + n))) }
      if (st.thumb) await addPart(`/api/uploads/${u.id}/thumb`, st.thumb, u.upload, () => {}).catch(() => {})
      const fin = () => addCall(`/api/uploads/${u.id}/complete`, { method: "POST", headers: { "content-type": "application/json", "x-upload": u.upload }, body: JSON.stringify({ parts }) })
      const it = await fin().catch(err => err.status ? Promise.reject(err) : new Promise(r => setTimeout(r, 2000)).then(fin))
      if (st.kind === "route") { localStorage.removeItem(DRAFT); await UGC.path(it) }
      st.busy = false; UGC.set([it, ...UGC.items]); if (v.contains(btn)) done(it); else toast("Материал добавлен на карту")
    } catch (err) {
      if (!v.contains(btn)) { st.busy = false; return toast("Материал не отправился") }
      lock(false)
      if (err.code === "bad_password") { localStorage.removeItem(PW); el("a-pwf").hidden = false; say("pw", err.message); el("a-pw").focus() }
      else say("send", err instanceof TypeError ? "Нет связи с сервером. Проверьте интернет и отправьте ещё раз" : err.message)
    } finally { wake?.release().catch(() => {}) }
  }
  function done(it) {
    v.querySelector("#add").outerHTML = `<div class="add adone"><h1 tabindex="-1">Готово, материал на карте</h1><p>«${esc(it.title)}», район ${DISTRICTS[it.district].name}.</p>
      <a class="btn wide" href="#/${DISTRICTS[it.district].route}?open=ug:${it.id}">Показать на карте</a><button class="btn ghost wide" id="a-more">Добавить ещё</button></div>`
    scrollTo(0, 0); $(".adone h1", v).focus({ preventScroll: true }); el("a-more").onclick = () => { DIST = it.district; const h = "#/add?k=" + it.kind; location.hash === h ? route() : location.hash = h }
  }
  const k0 = ADD_KINDS.find(([k]) => k === Q.get("k"))?.[0] || "photo"
  // недописанный маршрут не пропадает, если страница перезагрузилась
  if (k0 === "route") try { const d = JSON.parse(localStorage.getItem(DRAFT)); if (d?.pts?.length > 1 && Date.now() - d.at < 864e5) { st.pts = d.pts; spent = d.spent || 0 } } catch (e) {}
  kind(k0); if (st.pts.length > 1 && map) { map.fitBounds(st.pts, { padding: [30, 30], animate: false }); toast("Вернули незаконченный маршрут") }
}
