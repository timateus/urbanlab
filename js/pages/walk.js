// Прогулка по маршруту группы: карта на весь экран, остановки листаются вниз и вверх,
// карта перелетает к каждой. Как в историях mapbox/storytelling, только на Leaflet.
// Остановки: точки группы с фото, звуком или подписью, по порядку вдоль маршрута.

const WALK = (() => {
  const m = (a, b) => Math.hypot((a[0] - b[0]) * 81000, (a[1] - b[1]) * 111000) // [lon, lat] в метры
  // проекция точки на ломаную: сколько метров от начала и как далеко от линии
  const along = (path, q) => {
    let best = { d: 1e9, at: 0, ll: path[0] }, acc = 0
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1], L = m(a, b) || 1e-6
      const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * (b[0] - a[0]) * 81000 ** 2 + (q[1] - a[1]) * (b[1] - a[1]) * 111000 ** 2) / L ** 2))
      const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = m(p, q)
      if (d < best.d) best = { d, at: acc + L * t, ll: p, i, t }
      acc += L
    }
    return best
  }
  const len = path => path.slice(1).reduce((s, p, i) => s + m(path[i], p), 0)
  const out = {}
  for (const [g] of MOCK_GROUPS) {
    const rts = KML_LINES.filter(l => l.type === "route" && l.g === g && day1(l))
    if (!rts.length) continue
    const main = rts.reduce((a, b) => b.ll.length > a.ll.length ? b : a)
    const has = q => q.img?.length || DRIVE_AU[q.id] || (q.text || "").trim().length > 2
    // гуляем не по линии маршрута, а по материалам группы: от начала маршрута к ближайшей записи, от неё к следующей ближайшей
    const left = KML_POINTS.filter(q => q.g === g && has(q)), pts = []
    let at = main.ll[0]
    while (left.length) {
      let k = 0; left.forEach((q, j) => { if (m(q.ll, at) < m(left[k].ll, at)) k = j })
      const q = left.splice(k, 1)[0]; pts.push(q); at = q.ll
    }
    out[g] = { g, route: main, stops: pts, extra: [], km: len(main.ll) / 1000 }
  }
  return out
})()

PAGES.walk = v => {
  const g = +(new URLSearchParams(location.hash.split("?")[1] || "").get("g")) || 1
  const W = WALK[g] || WALK[1], [, col] = MOCK_GROUPS.find(x => x[0] === W.g)
  const n = W.stops.length, wide = () => matchMedia("(min-width:1024px)").matches
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches
  const kind = q => q.k === "lynch" ? (q.sub === "node" ? "Узел" : "Ориентир") : MOCK_LY[q.k]?.one || ""
  setTimeout(() => document.title = `Прогулка «${groupName(W.g)}» · Горный Гигант`)

  const pics = q => !q.img?.length ? "" : `<figure class="wk-fig"><img src="${M(q.img[0] + ".webp")}" alt="${esc(q.t)}" loading="lazy"></figure>` +
    (q.img.length > 1 ? `<div class="wk-th">${q.img.map((x, i) => `<button data-img="${M(x + ".webp")}" aria-label="Фото ${i + 1}" ${i ? "" : 'aria-pressed="true"'}><img src="${M(x + "_s.webp")}" alt="" loading="lazy"></button>`).join("")}</div>` : "")
  const sounds = q => (DRIVE_AU[q.id] || []).map(a => `<audio class="mau" controls preload="none" src="${a.f}"></audio>`).join("")
  // стрелки под карточкой: куда идём дальше
  const nav = i => `<nav class="wk-go" aria-label="Переход между остановками">
      <button data-go="${i - 1}" aria-label="Предыдущая остановка" ${i > 0 ? "" : "disabled"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
      <button data-go="${i + 1}" aria-label="Следующая остановка" ${i <= n ? "" : "disabled"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
      <a class="wk-x" href="#/" aria-label="Выйти из прогулки"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></a>
    </nav>`
  const step = (q, i) => `<section class="wk-step" data-i="${i + 1}"><article class="wk-card">
      <p class="wk-k"><span class="wk-n">${i + 1}</span>${esc(kind(q))}</p>
      <h2>${esc(q.t)}</h2>${pics(q)}${sounds(q)}${(q.text || "").trim() && q.text.trim() !== q.t ? `<p>${esc(q.text.trim())}</p>` : ""}
    </article>${nav(i + 1)}</section>`
  const others = MOCK_GROUPS.filter(([x]) => x !== W.g && WALK[x]).map(([x]) => `<a class="btn ghost sm" href="#/walk?g=${x}">${KML_THEME[x] || "Группа " + x}</a>`).join("")

  v.innerHTML = `<h1 class="sr">Прогулка «${groupName(W.g)}»</h1>
  <div class="wk" style="--c:${col}">
    <div class="wk-map" id="wkmap"></div>
    <div class="wk-story">
      <section class="wk-step wk-intro" data-i="0"><article class="wk-card">
        <p class="wk-k">Прогулка</p>
        <h2 class="wk-h">${esc(groupName(W.g).replace(/^Группа \d+, /, "").replace(/[«»]/g, "")) || "Группа " + W.g}</h2>
        <p class="wk-meta"><span>${n} ${plural(n, "материал", "материала", "материалов")}</span></p>
        <button class="btn" id="wkgo">Начать<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
      </article>${nav(0)}</section>
      ${W.stops.map(step).join("")}
      <section class="wk-step wk-end" data-i="${n + 1}"><article class="wk-card">
        <p class="wk-k">Конец прогулки</p><h2>Вы посмотрели ${n} ${plural(n, "материал", "материала", "материалов")}</h2>
        <div class="wk-btns"><a class="btn" href="#/">Вернуться на карту</a></div>
        ${others ? `<p class="wk-k">Другие прогулки</p><div class="wk-btns">${others}</div>` : ""}
      </article>${nav(n + 1)}</section>
    </div>
  </div>`

  const map = osmMap($("#wkmap", v), { pad: 40, zoomPos: "bottomright" })
  const steps = $$(".wk-step", v), cur = { i: -1 }
  const LLs = p => p.map(x => [x[1], x[0]])
  let mk = []
  if (map) {
    map.scrollWheelZoom.disable()
    L.polyline(LLs(W.route.ll), { color: "#fff", weight: 10, lineCap: "round", lineJoin: "round", interactive: false, noClip: true }).addTo(map)
    L.polyline(LLs(W.route.ll), { color: col, weight: 5, lineCap: "round", lineJoin: "round", interactive: false, noClip: true }).addTo(map)
    W.extra.forEach(q => L.marker([q.ll[1], q.ll[0]], { icon: L.divIcon({ className: "wk-mat", html: glyph(q.sub === "node" ? "node" : q.k), iconSize: [24, 24] }), title: q.t, keyboard: false })
      .bindPopup(`<b>${esc(q.t)}</b>${q.img?.length ? `<img src="${M(q.img[0] + "_s.webp")}" alt="">` : ""}${(DRIVE_AU[q.id] || []).map(a => `<audio controls preload="none" src="${a.f}"></audio>`).join("")}${(q.text || "").trim() && q.text.trim() !== q.t ? `<p>${esc(q.text.trim())}</p>` : ""}`, { className: "wk-pop", maxWidth: 260 }).addTo(map))
    const a = W.route.ll[0], b = W.route.ll.at(-1)
    L.marker([a[1], a[0]], { icon: L.divIcon({ className: "wk-se", html: "<span>Старт</span>", iconSize: [0, 0] }), interactive: false, noClip: true }).addTo(map)
    L.marker([b[1], b[0]], { icon: L.divIcon({ className: "wk-se", html: "<span>Финиш</span>", iconSize: [0, 0] }), interactive: false, noClip: true }).addTo(map)
    mk = W.stops.map((q, i) => L.marker([q.ll[1], q.ll[0]], { icon: L.divIcon({ className: "wk-pt", html: `<span>${i + 1}</span>`, iconSize: [26, 26] }), title: q.t, keyboard: false })
      .on("click", () => goto(i + 1)).addTo(map))
  }
  // точку ставим в середину свободной части экрана: справа от карточки на компьютере, над карточкой на телефоне
  const fly = (ll, z) => {
    const card = $(".wk-step.on .wk-card", v), box = $("#wkmap", v).getBoundingClientRect(), r = card?.getBoundingClientRect()
    const dx = wide() && r ? -(r.right - box.left) / 2 : 0, dy = !wide() && r ? Math.min(r.height, box.height * .62) / 2 : 0
    const c = map.unproject(map.project(ll, z).add([-dx, dy]), z)
    still ? map.setView(c, z, { animate: false }) : map.flyTo(c, z, { duration: 1.1 })
  }
  const whole = () => {
    const pad = wide() ? [[($(".wk-intro .wk-card", v)?.getBoundingClientRect().right || 480) + 40, 90], [60, 60]] : [[30, 80], [30, Math.round(innerHeight * .45)]]
    map.flyToBounds(LLs(W.route.ll), { paddingTopLeft: pad[0], paddingBottomRight: pad[1], duration: still ? 0 : 1.1, animate: !still })
  }
  function activate(i) {
    if (i === cur.i) return
    cur.i = i
    steps.forEach(s => s.classList.toggle("on", +s.dataset.i === i))
    $$(".wk-step:not(.on) audio", v).forEach(a => a.pause())
    if (!map) return
    mk.forEach((x, j) => { const e = x.getElement(); e?.classList.toggle("on", j === i - 1); e?.classList.toggle("done", j < i - 1) })
    const q = W.stops[i - 1]
    if (i === 0 || i > n) whole()
    else fly([q.ll[1], q.ll[0]], 17.5)
  }
  const goto = i => steps[Math.max(0, Math.min(n + 1, i))]?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" })
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && activate(+e.target.dataset.i)), { rootMargin: "-50% 0px -50% 0px" })
  steps.forEach(s => io.observe(s)); onLeave(() => io.disconnect())
  $("#wkgo", v).onclick = () => goto(1)
  $$("[data-go]", v).forEach(b => b.onclick = () => goto(+b.dataset.go))
  const key = e => {
    if (e.target.closest("input,textarea,audio,video") || e.altKey || e.ctrlKey || e.metaKey) return
    const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, " ": e.shiftKey ? -1 : 1 }[e.key]
    if (d) { e.preventDefault(); goto(cur.i + d) }
  }
  addEventListener("keydown", key); onLeave(() => removeEventListener("keydown", key))
  $$(".wk-th", v).forEach(t => $$("button", t).forEach(b => b.onclick = () => {
    $("img", t.previousElementSibling).src = b.dataset.img; $$("button", t).forEach(x => x.setAttribute("aria-pressed", x === b))
  }))
  setTimeout(() => { map?.invalidateSize(); activate(0) }, 60)
}
