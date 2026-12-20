// Главная: большая карта района. Всё собранное разложено по слоям, слои включаются по одному или вместе.
// цвета слоёв: краски ризографа, как в нашем зине. Интерфейс чёрный, выбранное отмечается жёлтым маркером
const LAYERS = [
  { k: "places", t: "Места", c: "#000000", fg: "#FFFFFF", ic: "pin", sq: 1 },
  { k: "voices", t: "Голоса жителей", c: "#FF48B0", fg: "#000000", ic: "quote" },
  { k: "sounds", t: "Звуки улиц", c: "#0078BF", fg: "#FFFFFF", ic: "vol" },
  { k: "routes", t: "Маршруты", c: "#FF6C2F", fg: "#000000", ic: "walk", sq: 1 },
  { k: "surfaces", t: "Поверхности", c: "#765BA7", fg: "#FFFFFF", ic: "grid" },
  { k: "tastes", t: "Вкусы", c: "#00A95C", fg: "#000000", ic: "leaf" },
  { k: "photos", t: "Фото из архива", c: "#FFFFFF", fg: "#000000", ic: "cam" },
]
// у каждой группы свой цвет линии и свой рисунок, номер стоит на каждой остановке
const GC = { 1: ["#FF6C2F", "#000000"], 2: ["#00838A", "#FFFFFF"], 3: ["#E4202C", "#FFFFFF"], 4: ["#925F52", "#FFFFFF"] }
const gname = g => "Группа " + g.id
const LY = Object.fromEntries(LAYERS.map(l => [l.k, l]))
const DASH = { 1: null, 2: "14 8", 3: "2 9", 4: "18 6 3 6" }
const ROUTE_ALIAS = { audio: "sounds", walks: "routes", talks: "voices", tastes: "tastes", surfaces: "surfaces", geo: "places" }
const ll2 = a => [a[1], a[0]] // [долгота, широта] -> [широта, долгота]

// все точки всех слоёв
const MAP_POINTS = (() => {
  const P = []
  PLACES.forEach(p => P.push({ id: "places:" + p.id, L: "places", ll: ll2(p.ll), title: p.name, p }))
  const by = new Map()
  PEOPLE.forEach(x => x.parts.forEach((q, k) => { if (!q[3]) return; (by.get(q[3]) || by.set(q[3], []).get(q[3])).push({ x, q, k }) }))
  by.forEach((list, pid) => { const p = placeById(pid); P.push({ id: "voices:" + pid, L: "voices", ll: ll2(p.ll), title: "Голоса: " + p.name, list, p }) })
  SOUNDS.forEach(s => P.push({ id: "sounds:" + s.id, L: "sounds", ll: ll2(s.ll || UNPJ(s.at)), title: s.title, s }))
  GROUPS.forEach(g => g.stops.forEach((s, i) => P.push({ id: `routes:${g.id}-${i}`, L: "routes", ll: ll2(s.ll || UNPJ(s.at)), title: s.title, g, s, i })))
  MATERIALS.forEach(m => P.push({ id: "surfaces:" + m[0], L: "surfaces", ll: ll2(m[5]), title: m[1], m }))
  DISHES.filter(d => d.ll).forEach(d => P.push({ id: "tastes:" + d.id, L: "tastes", ll: ll2(d.ll), title: d.name, d }))
  ARCH.filter(it => it.shot && !it.group && it.status === "ok" && (it.thumb || it.media)).forEach(it => P.push({ id: "photos:" + it.id, L: "photos", ll: ll2(it.shot), title: it.title, it }))
  return P
})()

PAGES[""] = v => {
  const Q = new URLSearchParams(location.hash.split("?")[1] || "")
  const N = ERAS.length - 1
  const st = {
    on: new Set((Q.get("layers") || "places,voices,sounds,routes").split(",").filter(k => LY[k])),
    groups: new Set(GROUPS.map(g => g.id)), era: N, cur: null,
  }
  const count = k => MAP_POINTS.filter(p => p.L === k).length
  const swatch = (l, inner) => `<span class="sw${l.sq ? " sq" : ""}" style="--c:${l.c};--fg:${l.fg}" aria-hidden="true">${inner || IC[l.ic]}</span>`
  const sub = k => k === "places" ? `<div class="sub" data-for="places" role="group" aria-label="Названия мест по годам"><span class="small">Названия мест в годы</span><div class="eragrid">${ERAS.map((e, i) => `<button data-era="${i}" aria-pressed="${i === N}">${i === N ? "Сейчас" : e.y}</button>`).join("")}</div></div>`
    : k === "routes" ? `<div class="sub" data-for="routes" role="group" aria-label="Маршруты каких групп показать"><span class="small">Маршруты каких групп показать</span><div class="grgrid">${GROUPS.map(g => `<button data-g="${g.id}" aria-pressed="true"><svg viewBox="0 0 44 10" aria-hidden="true"><path d="M2 5H42" stroke="#000" stroke-width="8"/><path d="M2 5H42" stroke="${GC[g.id][0]}" stroke-width="4" ${DASH[g.id] ? `stroke-dasharray="${DASH[g.id].split(" ").map(n => n / 2).join(" ")}"` : ""}/></svg>${gname(g)}</button>`).join("")}</div></div>` : ""
  const rsw = `<span class="sw sq rsw" aria-hidden="true">${GROUPS.map(g => `<i style="background:${GC[g.id][0]}"></i>`).join("")}</span>`
  v.innerHTML = `<h1 class="sr">Горный Гигант: карта района</h1><div class="home">
    <div class="mapw" id="mapw">
      <div class="lmap" id="lmap" role="region" aria-label="Карта района"></div>
      <section class="legend" id="legend" aria-labelledby="layers-h">
        <div class="lhd"><h2 id="layers-h">Слои карты${help("Архив района Горный Гигант в Алматы. Переключатель справа от слоя показывает или скрывает его. Включайте один слой или сразу несколько. Нажмите на значок на карте, и рядом откроется материал: фото, запись или рассказ. Если значков рядом много, они собираются в чёрный круг с числом, по нажатию откроется список.")}</h2>
          <button class="ib sm" id="lclose" aria-label="Свернуть слои">${IC.x}</button></div>
        <div class="lbody">
          <div class="lall"><button class="link sm" id="lall">Показать все</button><button class="link sm" id="lnone">Скрыть все</button></div>
          <ul class="layers">${LAYERS.map(l => `<li><button class="lyr" data-k="${l.k}" role="switch" aria-checked="false">${l.k === "routes" ? rsw : swatch(l)}<span class="lt"><b>${l.t}</b><span>${count(l.k)} ${plural(count(l.k), "точка", "точки", "точек")}</span></span><span class="tg" aria-hidden="true"><i></i></span></button>${sub(l.k)}</li>`).join("")}</ul>
          <button class="btn wide" id="ldone">Готово</button>
        </div>
      </section>
      <button class="lopen" id="lopen" aria-controls="legend" aria-expanded="false">${IC.layers}<span id="tlc"></span></button>
      <aside class="det" id="det" aria-labelledby="det-h" hidden><div class="dethd"><span class="dtag" id="dtag"></span><button class="ib" id="detx" aria-label="Закрыть">${IC.x}</button></div><div class="detb" id="detb"></div></aside>
    </div></div>`

  // ---------- карта ----------
  const map = osmMap($("#lmap", v), { pad: 40, wheel: true, zoomPos: matchMedia("(min-width:1024px)").matches ? "bottomleft" : "topright" })
  // старт: жилая часть района крупно, сад у гор остаётся чуть ниже
  map && map.fitBounds(PLACES.filter(p => p.id !== "orchard").map(LL), { padding: [30, 30] })
  const mg = map ? L.layerGroup().addTo(map) : null, rg = map ? L.layerGroup().addTo(map) : null, mk = new Map()
  const wide = () => matchMedia("(min-width:1024px)").matches
  const visible = p => st.on.has(p.L) && (p.L !== "routes" || st.groups.has(p.g.id)) && (p.L !== "places" || st.era === N || nameAt(p.p, st.era))
  const labelOf = p => st.era === N ? p.p.name : nameAt(p.p, st.era)

  function routes() {
    if (!rg) return; rg.clearLayers()
    if (!st.on.has("routes")) return
    GROUPS.filter(g => st.groups.has(g.id)).forEach(g => {
      const w = g.way.map(ll2)
      L.polyline(w, { color: "#000", weight: 9, opacity: 1, interactive: false }).addTo(rg)
      L.polyline(w, { color: GC[g.id][0], weight: 5, opacity: 1, dashArray: DASH[g.id], lineCap: g.id === 3 ? "round" : "butt" }).on("click", () => openGroup(g)).addTo(rg)
    })
  }

  // значки: близкие точки встают в ряд, если их больше трёх, собираются в круг с числом
  function render() {
    if (!map) return
    mg.clearLayers(); mk.clear()
    const vis = MAP_POINTS.filter(visible), xy = vis.map(p => map.latLngToLayerPoint(p.ll))
    const used = [], groups = []
    vis.forEach((p, i) => { if (used[i]) return; const g = [i]; used[i] = 1; vis.forEach((q, j) => { if (!used[j] && xy[i].distanceTo(xy[j]) < 40) { used[j] = 1; g.push(j) } }); groups.push(g) })
    const cen = g => g.reduce((s, i) => s.add(xy[i]), L.point(0, 0)).divideBy(g.length)
    const box = g => { const c = cen(g), w = g.length <= 3 ? g.length * 52 : 60; return [c.x - w / 2, c.y - 30, c.x + w / 2, c.y + 30] }
    const hit = (A, B, m = 4) => A[0] < B[2] + m && B[0] < A[2] + m && A[1] < B[3] + m && B[1] < A[3] + m
    for (let guard = 0, merged = true; merged && guard < 400; guard++) {
      merged = false
      for (let a = 0; a < groups.length && !merged; a++) for (let b = a + 1; b < groups.length; b++) if (hit(box(groups[a]), box(groups[b]))) { groups[a] = groups[a].concat(groups[b]); groups.splice(b, 1); merged = true; break }
    }
    const boxes = groups.map(box), labels = [], showLab = map.getZoom() >= 15.5
    groups.forEach(g => {
      const c = cen(g), at = map.layerPointToLatLng(c)
      if (g.length > 3) {
        const pts = g.map(i => vis[i]), ls = [...new Set(pts.map(p => p.L))]
        const m = L.marker(at, { icon: L.divIcon({ className: "mk-w", html: `<span class="mk cl"><b>${pts.length}</b><i>${ls.map(k => `<em style="--c:${k === "routes" ? "#FF6C2F" : LY[k].c}"></em>`).join("")}</i></span>`, iconSize: [0, 0] }), title: pts.length + " материалов рядом", keyboard: true, riseOnHover: true }).addTo(mg)
        const go = () => openList(pts); m.on("click", go); m.on("keypress", e => e.originalEvent.key === "Enter" && go())
        return
      }
      g.forEach((i, k) => {
        const p = vis[i], l = LY[p.L], dx = (k - (g.length - 1) / 2) * 52
        let lab = ""
        if (p.L === "places" && showLab) {
          const t = labelOf(p), w = t.length * 8.4 + 14, x = c.x + dx, r = [x - w / 2, c.y + 32, x + w / 2, c.y + 58]
          if (!boxes.some(b => hit(b, r, 0)) && !labels.some(b => hit(b, r, 2))) { labels.push(r); lab = `<span class="mkl${st.era === N ? "" : " old"}" style="--dx:${dx}px">${esc(t)}</span>` }
        }
        const inner = p.L === "routes" ? `<b>${p.g.id}</b>` : IC[l.ic], c2 = p.L === "routes" ? GC[p.g.id] : [l.c, l.fg]
        const m = L.marker(at, { icon: L.divIcon({ className: "mk-w", html: `<span class="mk${l.sq ? " sq" : ""}" style="--c:${c2[0]};--fg:${c2[1]};--dx:${dx}px">${inner}</span>${lab}`, iconSize: [0, 0] }), title: (p.L === "places" ? labelOf(p) : p.title) + ", " + l.t.toLowerCase(), keyboard: true, riseOnHover: true }).addTo(mg)
        const go = () => openPoint(p); m.on("click", go); m.on("keypress", e => e.originalEvent.key === "Enter" && go())
        mk.set(p.id, m)
      })
    })
    mark()
  }
  // красное кольцо в точном месте открытого материала, даже если значок сейчас в общем круге
  let hl = null
  const mark = () => {
    mk.forEach((m, id) => m.getElement()?.classList.toggle("on", id === st.cur))
    if (!map) return; if (hl) { hl.remove(); hl = null }
    const p = st.cur && MAP_POINTS.find(x => x.id === st.cur)
    if (p) hl = L.marker(p.ll, { icon: L.divIcon({ className: "hl-w", html: '<span class="hl"></span>', iconSize: [0, 0] }), interactive: false, keyboard: false, zIndexOffset: -1000 }).addTo(map)
  }

  // ---------- слои ----------
  function sync() {
    $$(".lyr", v).forEach(b => b.setAttribute("aria-checked", st.on.has(b.dataset.k)))
    $$(".sub", v).forEach(s => s.hidden = !st.on.has(s.dataset.for))
    $$("[data-era]", v).forEach(b => b.setAttribute("aria-pressed", +b.dataset.era === st.era))
    $$("[data-g]", v).forEach(b => b.setAttribute("aria-pressed", st.groups.has(+b.dataset.g)))
    $("#tlc", v).textContent = `Слои · ${st.on.size} из ${LAYERS.length}`
    routes(); render(); url()
  }
  function url() { const q = new URLSearchParams(); q.set("layers", [...st.on].join(",")); if (st.cur) q.set("open", st.cur); history.replaceState(null, "", "#/?" + q.toString().replace(/%2C/g, ",").replace(/%3A/g, ":")) }
  $$(".lyr", v).forEach(b => b.onclick = () => { const k = b.dataset.k; st.on.has(k) ? st.on.delete(k) : st.on.add(k); sync() })
  $$("[data-era]", v).forEach(b => b.onclick = () => { st.era = +b.dataset.era; sync(); if (st.cur?.startsWith("places:")) openPoint(MAP_POINTS.find(p => p.id === st.cur), true) })
  $$("[data-g]", v).forEach(b => b.onclick = () => { const g = +b.dataset.g; st.groups.has(g) ? st.groups.delete(g) : st.groups.add(g); sync() })
  $("#lall", v).onclick = () => { LAYERS.forEach(l => st.on.add(l.k)); sync() }
  $("#lnone", v).onclick = () => { st.on.clear(); sync() }
  if (map) map.on("zoomend", render)

  // ---------- карточка у карты ----------
  const det = $("#det", v), detb = $("#detb", v)
  let playing = null
  function stopSnd() { if (!playing) return; SND.stop("map"); const b = playing; playing = null; b.classList.remove("on"); b.querySelector(".pi").innerHTML = IC.play; b.querySelector(".pt").textContent = b.dataset.l }
  const player = (src, label, len) => src ? `<button class="pbtn" data-src="${esc(src)}" data-l="${esc(label)}"><span class="pi">${IC.play}</span><span class="pt">${esc(label)}</span>${len ? `<span class="mono small">${fmt(len)}</span>` : ""}</button>` : ""
  const pic = (src, alt) => src && isFile(src) ? `<figure class="dph">${art(src, 1, alt)}</figure>` : ""
  const goPt = (id, t, sub, L) => `<button class="lrow" data-open="${id}">${L ? swatch(LY[L]) : ""}<span><b>${esc(t)}</b>${sub ? `<span class="small">${esc(sub)}</span>` : ""}</span>${IC.next}</button>`
  function show(tag, html, l) {
    stopSnd()
    $("#dtag", v).innerHTML = l ? `${swatch(l)}${tag}` : tag
    detb.innerHTML = html; det.hidden = false; detb.scrollTop = 0; det.scrollTop = 0
    if (!wide()) setLeg(false)
    $$(".pbtn", detb).forEach(b => b.onclick = () => { const was = playing === b; stopSnd(); if (was) return; SND.play("map", b.dataset.src, 1); const a = SND.audio("map"); a && (a.onpause = () => playing === b && stopSnd()); playing = b; b.classList.add("on"); b.querySelector(".pi").innerHTML = IC.pause; b.querySelector(".pt").textContent = "Пауза" })
    $$("[data-open]", detb).forEach(b => b.onclick = () => { const p = MAP_POINTS.find(x => x.id === b.dataset.open); if (!p) return; if (!st.on.has(p.L)) { st.on.add(p.L); if (p.L === "routes") st.groups.add(p.g.id); sync() } openPoint(p) })
    $$("[data-grp]", detb).forEach(b => b.onclick = () => openGroup(GROUPS.find(g => g.id === +b.dataset.grp)))
    $("#det-h", v)?.focus({ preventScroll: true })
  }
  function close() { stopSnd(); det.hidden = true; st.cur = null; mark(); url() }
  $("#detx", v).onclick = close
  const esck = e => { if (e.key === "Escape" && !det.hidden && !$("#sheet").open) close() }
  addEventListener("keydown", esck); onLeave(() => { removeEventListener("keydown", esck); stopSnd() })

  // подвинуть карту, чтобы точку не закрывала карточка
  function reveal(ll) {
    if (!map) return
    const sz = map.getSize(), r = det.getBoundingClientRect(), mr = $("#lmap", v).getBoundingClientRect()
    const free = wide() ? [0, 0, r.left - mr.left, sz.y] : [0, 0, sz.x, Math.min(sz.y, r.top - mr.top)]
    const z = Math.max(map.getZoom(), 16), cp = map.latLngToContainerPoint(ll)
    if (map.getZoom() >= 16 && cp.x > free[0] + 50 && cp.x < free[2] - 50 && cp.y > free[1] + 50 && cp.y < free[3] - 50) return
    const off = L.point(sz.x / 2 - (free[0] + free[2]) / 2, sz.y / 2 - (free[1] + free[3]) / 2)
    map.flyTo(map.unproject(map.project(ll, z).add(off), z), z, { duration: calm() ? 0 : .6 })
  }

  function openPoint(p, quiet) {
    if (!p) return
    st.cur = p.id; mark(); url()
    const l = LY[p.L]
    if (p.L === "places") {
      const P = p.p, d = placeData(P), hist = Object.entries(P.names).filter(([, n], k, a) => !k || a[k - 1][1] !== n)
      const cur = st.era === N ? P.name : nameAt(P, st.era) || P.name, gone = st.era !== N && !nameAt(P, st.era), pit = ARCH.find(x => x.about[0] === P.id && x.thumb && x.type === "photo") || ARCH.find(x => x.about.includes(P.id) && x.thumb && x.type === "photo"), photo = pit && (pit.full || pit.thumb)
      const vpt = MAP_POINTS.find(x => x.id === "voices:" + P.id)
      show(l.t + " · " + P.kind, `<h2 id="det-h" tabindex="-1">${esc(cur)}</h2>${gone ? `<p class="small"><b>В ${ERAS[st.era].y} этого места ещё не было.</b></p>` : ""}
        <ol class="pnames" aria-label="Как называлось">${hist.map(([i, n], k) => { const nx = hist[k + 1] ? +hist[k + 1][0] : 99; return `<li class="${+i <= st.era && st.era < nx ? "cur" : ""}"><span class="mono">${ERAS[i].y}</span><b>${esc(n)}</b></li>` }).join("")}</ol>
        ${pic(photo, P.name)}
        <p>${esc(P.text)}</p>
        ${vpt || d.sounds.length || d.dishes.length ? `<h3>Здесь на карте</h3><div class="lrows">${vpt ? goPt(vpt.id, "Голоса жителей", vpt.list.length + " " + plural(vpt.list.length, "фрагмент", "фрагмента", "фрагментов"), "voices") : ""}${d.sounds.map(s => goPt("sounds:" + s.id, s.title, CATS[s.cat].t, "sounds")).join("")}${d.dishes.map(x => goPt("tastes:" + x.id, x.name, x.where, "tastes")).join("")}</div>` : ""}
        ${d.items.length ? `<h3>Из архива <span class="mono small">${d.items.length}</span></h3><div class="pgrid">${d.items.slice(0, 6).map(it => `<a href="#/archive?item=${it.id}"><span class="ph">${art(thumbOf(it), it.seed, it.title)}</span><span class="small">${esc(it.title)}</span></a>`).join("")}</div>${d.items.length > 6 ? `<a class="link sm" href="#/archive?place=${P.id}">Все ${d.items.length} в архиве</a>` : ""}` : ""}
        <a class="btn ghost" href="#/archive?add=1&place=${P.id}">${IC.plus}Добавить об этом месте</a>`, l)
    } else if (p.L === "voices") {
      show(l.t, `<h2 id="det-h" tabindex="-1">${esc(p.p.name)}</h2><p class="small">О чём рассказывают жители, когда вспоминают это место.</p>
        <div class="vlist">${p.list.map(({ x, q, k }) => `<div class="vcard"><span class="small">${esc(x.name)} · ${esc(q[1])}</span><p>${esc(q[2])}</p>${x.src ? player(clipOf(x, k), "Слушать") : x.link ? `<a class="link sm" href="${x.link}" target="_blank" rel="noopener">Видео на Диске команды</a>` : ""}</div>`).join("")}</div>
        ${p.p.id !== "all" ? goPt("places:" + p.p.id, "Всё о месте", p.p.name, "places") : ""}`, l)
    } else if (p.L === "sounds") {
      const s = p.s, it = s.archId != null ? ARCH[s.archId] : null
      show(l.t + " · " + CATS[s.cat].t, `<h2 id="det-h" tabindex="-1">${esc(s.title)}</h2>${player(s.src, "Слушать", s.len)}
        <p>${esc(s.note)}</p><p class="small">${esc(s.who)}.${s.rough ? " Записано на ходу, точка на карте примерная." : ""}</p>
        ${it ? `<a class="link sm" href="#/archive?item=${it.id}">Открыть в архиве</a>` : ""}`, l)
    } else if (p.L === "routes") {
      const g = p.g, s = p.s, n = g.stops.length
      show(`${l.t} · ${gname(g)}`, `<h2 id="det-h" tabindex="-1">${esc(s.title)}</h2>
        ${pic(s.big || s.kind, s.title)}<p>${esc(s.note)}</p>${player(s.sound, s.sname ? "Слушать: " + s.sname.toLowerCase() : "Слушать")}
        <div class="snav"><button class="btn ghost sm" data-open="routes:${g.id}-${p.i - 1}" ${p.i ? "" : "disabled"}>${IC.prev}Назад</button><span class="small">Остановка ${p.i + 1} из ${n}</span><button class="btn ghost sm" data-open="routes:${g.id}-${p.i + 1}" ${p.i < n - 1 ? "" : "disabled"}>Дальше${IC.next}</button></div>
        <button class="link sm" data-grp="${g.id}">Весь маршрут группы ${g.id}</button>`, l)
    } else if (p.L === "surfaces") {
      const m = p.m, near = nearPlaceLL(m[5])
      show(l.t + " · " + m[2], `<h2 id="det-h" tabindex="-1">${esc(m[1])}</h2>${pic(M(m[3] + ".webp"), m[1])}<p>${esc(m[4])}</p>${goPt("places:" + near.id, "Рядом", near.name, "places")}`, l)
    } else if (p.L === "tastes") {
      const d = p.d
      show(l.t, `<h2 id="det-h" tabindex="-1">${esc(d.name)}</h2>${pic(d.big || d.kind, d.name)}<p class="small">${esc(d.where)} · ${esc(d.who)}</p>
        ${d.uses.map(u => TASTES.find(t => t.id === u)).filter(Boolean).map(t => `<div class="vcard"><b>${esc(t.name)}</b><p>${esc(t.story)}</p></div>`).join("")}`, l)
    } else if (p.L === "photos") {
      const it = p.it, vid = it.media && it.type === "video"
      show(l.t + " · " + TYPES[it.type], `<h2 id="det-h" tabindex="-1">${esc(it.title)}</h2>
        ${vid ? `<figure class="dph"><video controls playsinline preload="metadata" poster="${it.thumb || ""}" src="${it.media}"></video></figure>` : pic(it.full || it.thumb, it.title)}
        ${it.media && it.type === "audio" ? player(it.media, "Слушать") : ""}
        <p class="small">${esc(it.date || it.era)} · ${esc(it.place)}</p><p>${esc(it.text || "")}</p>
        <a class="btn ghost sm" href="#/archive?item=${it.id}">Открыть в архиве</a>`, l)
    }
    if (!quiet) reveal(p.ll)
  }
  function openGroup(g) {
    st.cur = null; mark()
    show(LY.routes.t, `<h2 id="det-h" tabindex="-1">${gname(g)}</h2><p class="small">${esc(g.theme)}, ${esc(g.date)}</p><p>${esc(g.intro)}</p>
      <h3>Остановки</h3><div class="lrows">${g.stops.map((s, i) => goPt(`routes:${g.id}-${i}`, (i + 1) + ". " + s.title, "", "")).join("")}</div>`, LY.routes)
    map && map.flyToBounds(g.way.map(ll2), { paddingTopLeft: [40, 40], paddingBottomRight: wide() ? [460, 40] : [40, 40], duration: calm() ? 0 : .6 })
  }
  function openList(pts) {
    st.cur = null; mark()
    show("Рядом", `<h2 id="det-h" tabindex="-1">${pts.length} ${plural(pts.length, "материал", "материала", "материалов")} в одном месте</h2>
      <div class="lrows">${pts.map(p => goPt(p.id, p.L === "places" ? labelOf(p) : p.title, LY[p.L].t, p.L)).join("")}</div>`)
    if (map) { const b = L.latLngBounds(pts.map(p => p.ll)); if (map.getZoom() < 18 && b.isValid()) map.flyToBounds(b, { paddingTopLeft: [60, 60], paddingBottomRight: wide() ? [480, 60] : [60, 60], maxZoom: 19, duration: calm() ? 0 : .6 }) }
  }

  // слои: на компьютере карточка на карте, её можно свернуть; на телефоне выезжает снизу
  const lg = $("#legend", v), lo = $("#lopen", v)
  const setLeg = open => { lg.classList.toggle("open", open); lo.setAttribute("aria-expanded", open); if (open && !wide() && !det.hidden) close() }
  setLeg(wide())
  lo.onclick = () => { setLeg(true); $(".lyr", lg).focus() }
  $("#lclose", v).onclick = () => { setLeg(false); lo.focus() }
  $("#ldone", v).onclick = () => { setLeg(false); lo.focus() }

  // ---------- старт ----------
  sync()
  const start = Q.get("open") || (Q.get("place") && "places:" + Q.get("place"))
  const sp = start && MAP_POINTS.find(p => p.id === start)
  if (sp) { st.on.add(sp.L); sync(); setTimeout(() => openPoint(sp), 50) }
}
