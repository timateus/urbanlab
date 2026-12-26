// Карта района с настоящими материалами: места, голоса и интервью жителей, звуки, поверхности, вкусы, фото,
// ориентиры групп и их маршруты. Данные: data.js (выезды и архив) и kmldata.js (карты групп из Google My Maps).
// Чтобы вернуть прежний сайт, уберите этот файл, js/kmldata.js и css/mock.css из index.html.

// у каждого слоя свой знак на карте: места булавкой, голоса облачком реплики, звуки скрипичным ключом и т. д.
const MOCK_LAYERS = [
  { k: "ugc", t: "С телефона", one: "С телефона", c: "#FFE800" },
  { k: "places", t: "Места", one: "Место", c: "#000000" },
  { k: "lynch", t: "Ориентиры", one: "Ориентир", c: "#000000" },
  { k: "voices", t: "Голоса", one: "Голос", c: "#FF48B0" },
  { k: "interviews", t: "Интервью", one: "Интервью", c: "#FFB511" },
  { k: "sounds", t: "Звуки", one: "Звук", c: "#0078BF" },
  { k: "surfaces", t: "Поверхности", one: "Поверхность", c: "#765BA7" },
  { k: "tastes", t: "Вкусы", one: "Вкус", c: "#00A95C" },
  { k: "photos", t: "Фото", one: "Фото", c: "#FFFFFF" },
  { k: "borders", t: "Границы района", one: "Граница", c: "#000000" },
  { k: "routes", t: "Маршруты", one: "Маршрут", c: "#FF6C2F" },
]
const MOCK_LY = Object.fromEntries([...MOCK_LAYERS, { k: "streets", t: "Фруктовые улицы", one: "Улица", c: "#00A95C" }].map(l => [l.k, l]))
const MOCK_GROUPS = [[1, "#FF6C2F", null], [2, "#00838A", "10 7"], [3, "#E4202C", "1 8"], [4, "#925F52", "14 5 2 5"]]
KML_POINTS.forEach(q => { if (/Описание:/.test(q.text || "")) q.text = q.text.replace(/^[\s\S]*Описание:\s*/, "") })
// видео частями: Safari умеет HLS сам, остальным браузерам подгружаем hls.js
function playHls(root) {
  $$("video[data-hls]", root).forEach(vd => {
    const src = vd.dataset.hls; vd.removeAttribute("data-hls")
    if (vd.canPlayType("application/vnd.apple.mpegurl")) { vd.src = src; return }
    const go = () => { const h = new Hls({ capLevelToPlayerSize: true }); h.loadSource(src); h.attachMedia(vd); onLeave(() => h.destroy()) }
    if (window.Hls) return go()
    const sc = document.createElement("script"); sc.src = "js/vendor/hls.min.js"; sc.onload = go; document.head.appendChild(sc)
  })
}
const groupName = g => KML_THEME[g] || `Группа ${g}`

// границы района по периодам. Сейчас: контур микрорайона из OpenStreetMap (© участники OSM, ODbL). Раньше: примерно, по рассказам и книге о районе, уточним по архивным картам
const MOCK_BORDERS = [
  { t: "Земли колхоза «Горный Гигант»", ll: [[43.23,76.933],[43.2312,76.96],[43.225,76.976],[43.208,76.983],[43.193,76.978],[43.189,76.96],[43.192,76.942],[43.202,76.933],[43.216,76.93]] },
  { t: "Земли колхоза", ll: [[43.23,76.933],[43.2312,76.96],[43.225,76.976],[43.208,76.983],[43.193,76.978],[43.189,76.96],[43.192,76.942],[43.202,76.933],[43.216,76.93]] },
  { t: "Земли колхоза-миллионера", ll: [[43.23,76.9315],[43.2318,76.9615],[43.2255,76.979],[43.2075,76.9865],[43.1915,76.981],[43.187,76.96],[43.1905,76.9405],[43.2015,76.931],[43.216,76.9285]] },
  { t: "Посёлок в черте города, 1981", ll: [[43.2215,76.93762],[43.2215,76.95303],[43.22139,76.95307],[43.22133,76.9528],[43.21796,76.95469],[43.21679,76.95533],[43.21475,76.95816],[43.21452,76.95918],[43.21463,76.96117],[43.21481,76.96202],[43.21231,76.96305],[43.21235,76.96401],[43.21159,76.9641],[43.2109,76.96304],[43.21027,76.9641],[43.21048,76.96499],[43.2093,76.96535],[43.20782,76.96421],[43.20779,76.96492],[43.20723,76.96574],[43.2069,76.96632],[43.20662,76.96649],[43.20543,76.96758],[43.20409,76.96876],[43.20366,76.96896],[43.20291,76.9679],[43.20418,76.96602],[43.20499,76.9633],[43.20595,76.96366],[43.20634,76.96302],[43.208,76.95411],[43.20871,76.95438],[43.20909,76.95086],[43.20983,76.95096],[43.2103,76.9487],[43.21032,76.94807],[43.21152,76.94391],[43.21329,76.94488],[43.21391,76.94409],[43.21407,76.9441],[43.21657,76.94091],[43.21764,76.93943],[43.21866,76.93947],[43.21889,76.94067],[43.21946,76.93997],[43.21925,76.93959],[43.22099,76.93708]] },
  { t: "Новые границы Алматы, 1998", ll: [[43.1905,76.9615],[43.1925,76.9445],[43.22099,76.93708],[43.22321,76.93943],[43.22487,76.9422],[43.22661,76.94511],[43.22244,76.9527],[43.21481,76.96202],[43.21235,76.96401],[43.196,76.9735]] },
  { t: "Микрорайон Горный Гигант", ll: [[43.22321,76.93943],[43.22487,76.9422],[43.22661,76.94511],[43.22234,76.95012],[43.22247,76.9504],[43.22197,76.9508],[43.22244,76.9527],[43.22139,76.95307],[43.22133,76.9528],[43.21796,76.95469],[43.21679,76.95533],[43.21475,76.95816],[43.21452,76.95918],[43.21463,76.96117],[43.21481,76.96202],[43.21231,76.96305],[43.21235,76.96401],[43.21159,76.9641],[43.2109,76.96304],[43.21027,76.9641],[43.21048,76.96499],[43.2093,76.96535],[43.20782,76.96421],[43.20779,76.96492],[43.20723,76.96574],[43.2069,76.96632],[43.20662,76.96649],[43.20543,76.96758],[43.20409,76.96876],[43.20366,76.96896],[43.20291,76.9679],[43.20418,76.96602],[43.20499,76.9633],[43.20595,76.96366],[43.20634,76.96302],[43.208,76.95411],[43.20871,76.95438],[43.20909,76.95086],[43.20983,76.95096],[43.2103,76.9487],[43.21032,76.94807],[43.21152,76.94391],[43.21329,76.94488],[43.21391,76.94409],[43.21407,76.9441],[43.21657,76.94091],[43.21764,76.93943],[43.21866,76.93947],[43.21889,76.94067],[43.21946,76.93997],[43.21925,76.93959],[43.22099,76.93708],[43.22321,76.93943]] },
]

const halo = (d, w = 6) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
const WAVE = "M4.5 13.5v5M9.5 9v14M14.5 4.5v23M19.5 10v12M24.5 7v18M29 13.5v5"
const CLEF = "M14.6 30.6c-2.1.5-3.5-.5-3.3-1.9.2-1.3 1.9-1.8 2.8-.8M14.2 29.6 16.9 4.9c.3-2.7 3.4-2.6 3.1.3-.4 3.6-8.4 6.5-8.4 12.5 0 3.7 3.1 5.9 6.1 5.3 3.2-.6 3.8-5.6.3-6.1-2.8-.4-4.3 2.7-2.1 4"
const BUBBLE = "M4 5.5h24v15.5H14.5L8 27v-6H4Z"
const PIN = "M16 2.5c-6 0-10 4.3-10 9.8C6 19.5 16 29.5 16 29.5s10-10 10-17.2c0-5.5-4-9.8-10-9.8Z"
const BOWL = "M4 15h24c0 6.6-5.4 11.5-12 11.5S4 21.6 4 15Z"
function glyph(k, c) {
  c = c || MOCK_LY[k]?.c
  const s = inner => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`
  if (k === "ugc") return s(`<rect x="7" y="2" width="18" height="28" rx="4" fill="#fff" stroke="#fff" stroke-width="5"/><rect x="7" y="2" width="18" height="28" rx="4" fill="${c}" stroke="#000" stroke-width="2.2"/><path d="M16 9.5v11M10.5 15h11" stroke="#000" stroke-width="2.8" stroke-linecap="round"/><path d="M14 26h4" stroke="#000" stroke-width="2" stroke-linecap="round"/>`)
  if (k === "streets") return s(`<path d="M4 25C12 25 11 8 28 8" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M4 25C12 25 11 8 28 8" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`)
  if (k === "places") return s(`${halo(PIN)}<path d="${PIN}" fill="#000"/><circle cx="16" cy="12.3" r="3.8" fill="#fff"/>`)
  if (k === "interviews") return s(`<circle cx="16" cy="16" r="14.5" fill="#fff"/><circle cx="16" cy="16" r="12.5" fill="${c}" stroke="#000" stroke-width="2"/><rect x="13" y="7.5" width="6" height="10.5" rx="3" fill="#000"/><path d="M10.5 14.5a5.5 5.5 0 0 0 11 0M16 20v3.5M12.5 23.5h7" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round"/>`)
  if (k === "voices") return s(`${halo(BUBBLE)}<path d="${BUBBLE}" fill="${c}" stroke="#000" stroke-width="2" stroke-linejoin="round"/><path d="M10 11h12M10 15.5h8" stroke="#000" stroke-width="2"/>`)
  if (k === "sounds") return s(`${halo(WAVE, 8)}<path d="${WAVE}" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`)
  if (k === "surfaces") return s(`<rect x="4" y="4" width="24" height="24" fill="#fff" stroke="#fff" stroke-width="5"/><rect x="5" y="5" width="22" height="22" fill="#fff"/><path d="M5 12 12 5M5 19 19 5M5 26 26 5M12 27 27 12M19 27 27 19" stroke="${c}" stroke-width="2.6"/><rect x="5" y="5" width="22" height="22" fill="none" stroke="#000" stroke-width="2"/>`)
  if (k === "tastes") return s(`${halo(BOWL)}${halo("M12.5 4c-2 2.2 2 4.3 0 7.2M19.5 4c-2 2.2 2 4.3 0 7.2")}<path d="${BOWL}" fill="${c}" stroke="#000" stroke-width="2" stroke-linejoin="round"/><path d="M12.5 4c-2 2.2 2 4.3 0 7.2M19.5 4c-2 2.2 2 4.3 0 7.2" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round"/>`)
  if (k === "photos") return s(`<g transform="rotate(-8 16 16)"><rect x="5" y="3.5" width="22" height="25" fill="#fff" stroke="#fff" stroke-width="5"/><rect x="5" y="3.5" width="22" height="25" fill="#fff" stroke="#000" stroke-width="2"/><rect x="8.5" y="7" width="15" height="13" fill="#000"/></g>`)
  if (k === "borders") return s(`<path d="M5 9 14 4 27 8 26 24 13 28 4 21Z" fill="#fff" stroke="#000" stroke-width="2.6" stroke-dasharray="4 3" stroke-linejoin="round"/>`)
  if (k === "lynch") return s(`<path d="M16 3 29 16 16 29 3 16Z" fill="#000" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><path d="M16 10.5 21.5 16 16 21.5 10.5 16Z" fill="#fff"/>`)
  if (k === "node") return s(`<circle cx="16" cy="16" r="10.5" fill="#fff" stroke="#fff" stroke-width="7"/><circle cx="16" cy="16" r="10.5" fill="#fff" stroke="#000" stroke-width="4"/><circle cx="16" cy="16" r="3.2" fill="#000"/>`)
  if (k === "routes") return s(MOCK_GROUPS.map(([n, gc], i) => `<path d="M4 ${7 + i * 6}H28" stroke="${gc}" stroke-width="3.4"/>`).join(""))
  return ""
}

// материал архива в одном виде для карточки и кругового меню
const asItem = a => ({ type: a.type, title: a.title, text: a.text, date: a.date, source: a.source, thumb: a.thumb, full: a.full, media: a.media })
addEventListener("error", e => {
  const im = e.target
  if (im.tagName !== "IMG") return
  if (/[^s]\.webp$/.test(im.src) && !im.dataset.tried && !/_s\.webp$/.test(im.src)) { im.dataset.tried = 1; im.src = im.src.replace(/\.webp$/, "_s.webp"); return }
  const box = im.closest("figure, .mthumbs button, .wk-th button, .mrad, .mitem, .mgrid-s li, .wk-fig")
  if (box?.classList.contains("mitem")) { im.remove(); return }
  ;(box || im).remove()
}, true)
const ytItem = x => ({ type: "video", title: x.t || x.name, yt: x.yt, thumb: `https://i.ytimg.com/vi/${x.yt}/hqdefault.jpg`, full: `https://i.ytimg.com/vi/${x.yt}/hqdefault.jpg` })
const ytFrame = id => `<div class="myt"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="Видео" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`
const MOCK_HUBS = (() => {
  const school = /Альбом музея школы|Витрина музея|Школа № 77, снято/, clipped = it => /#t=/.test(it.media || "")
  const IV = DRIVE_LONG.find(x => x.id === "ivanovs"), SCH = DRIVE_LONG.find(x => x.id === "school")
  const H = [
    { id: "hub:school", k: "photos", t: "Музей школы № 77", ll: [43.2181, 76.9492], aq: "школы № 77",
      items: [...(SCH ? [{ type: "audio", title: SCH.t, media: SCH.f }] : []), ...ARCH.filter(a => school.test(a.source || "") && a.thumb).map(asItem),
        ...DRIVE_ARCHIVE.map(a => ({ type: "photo", title: a.t, thumb: M(a.img + "_s.webp"), full: M(a.img + ".webp") }))] },
    // одно интервью целиком, рядом подсъёмка и снимки дома
    { id: "hub:iv", k: "interviews", t: "Ивановы", ll: [43.221, 76.951], aq: "Ивановы",
      // одна ячейка под интервью: пока отрывок, когда появится ролик на ютубе, здесь будет полное видео
      items: [IV.yt ? ytItem(IV) : { ...asItem(ARCH.find(a => a.key === "ivfull1")), title: IV.t },
        ...ARCH.filter(a => /Подсъёмка/.test(a.source || "")).map(asItem),
        ...ARCH.filter(a => a.about[0] === "ivanovs" && a.type === "photo" && !school.test(a.source || "")).map(asItem)] },
    { id: "hub:surf", k: "surfaces", t: "Тротуар под старыми деревьями", ll: [43.21985, 76.94916], aq: "поверхност",
      items: MATERIALS.map(m => ({ type: "photo", title: m[1], text: m[4], thumb: M(m[3] + "_s.webp"), full: M(m[3] + ".webp") })) },
    ...Object.entries(DRIVE_SOUND_HUBS).map(([g, x]) => {
      const pts = KML_POINTS.filter(q => q.g === +g && q.k === "sounds"), c = pts.reduce((a, q) => [a[0] + q.ll[1] / pts.length, a[1] + q.ll[0] / pts.length], [0, 0])
      return { id: "hub:snd" + g, k: "sounds", t: `Звуки: ${groupName(g)}`, ll: c, aq: "Звуки маршрута, " + groupName(g), items: x.items.map(a => ({ type: "audio", title: a.t, media: a.f })) }
    }),
  ]
  return H.map(h => { const items = h.items.filter(it => !clipped(it)); return { ...h, hub: true, items, show: items.slice(0, 7), n: items.length } })
})()

// все точки карты: настоящие материалы из выездов, архива и карт групп
const MOCK_POINTS = (() => {
  const P = [], LA = ll => [ll[1], ll[0]], hubbed = new Set()
  MOCK_HUBS.forEach(h => { P.push(h); h.items.forEach(i => hubbed.add(i.title)) })
  // места района, у каждого свои названия в разные годы
  PLACES.filter(p => p.id !== "all").forEach(p => P.push({ id: "pl:" + p.id, k: "places", place: p, ll: LA(p.ll) }))
  // ориентиры, звуки, фото и поверхности с карт групп
  KML_POINTS.filter(q => q.k !== "interviews").forEach(q => P.push({ ...q, kml: 1, ll: LA(q.ll) }))
  // интервью: человек целиком. Ивановы в своём собрании, Нона там, где группа 1 брала интервью
  const nonaAt = KML_POINTS.find(q => q.k === "interviews")
  PEOPLE.filter(x => x.id !== "iv").forEach(x => P.push({ id: "in:" + x.id, k: "interviews", who: x, ll: x.id === "nona" && nonaAt ? LA(nonaAt.ll) : LA(placeById(x.parts.find(q => q[3] && q[3] !== "all")?.[3] || "school").ll) }))
  // голоса: фрагменты интервью о конкретном месте
  PEOPLE.forEach(x => { const by = {}
    x.parts.forEach((q, j) => { if (q[3] && q[3] !== "all" && q[3] !== "ivanovs") (by[q[3]] ||= []).push(j) })
    Object.entries(by).forEach(([pid, js]) => P.push({ id: `vo:${x.id}:${pid}`, k: "voices", who: x, parts: js, place: placeById(pid), ll: LA(placeById(pid).ll) })) })
  // звуки аудиокарты с записями
  SOUNDS.forEach(s => { const ll = s.arch ? archByKey(s.arch)?.shot : along(ROUTE1, s.f); ll && P.push({ id: "so:" + s.id, k: "sounds", snd: s, ll: LA(ll) }) })
  // вкусы
  DISHES.filter(d => d.ll).forEach(d => P.push({ id: "ta:" + d.id, k: "tastes", dish: d, ll: LA(d.ll) }))
  // фото и видео выездов, которых нет в собраниях
  ARCH.filter(a => (a.type === "photo" || a.type === "video") && a.thumb && a.shot && !hubbed.has(a.title) && !/Альбом|Витрина|Книг|Буклет/.test(a.source || "")).forEach(a => P.push({ id: "ar:" + a.id, k: "photos", arch: a, ll: LA(a.shot) }))
  return P
})()
// маршруты групп: линии с карт групп
// маршруты только первого дня: второй день уже разложен по звукам, поверхностям и интервью
const day1 = l => !/второй день|трип 2/i.test(l.t + " " + (l.text || ""))
const MOCK_ROUTES = KML_LINES.filter(l => l.type === "route" && day1(l)).map((l, i) => ({ ...l, id: "rt:" + i, ll: l.ll.map(p => [p[1], p[0]]) }))
const MOCK_AREAS = KML_LINES.filter(l => l.type !== "route").map((l, i) => ({ ...l, id: "ar:" + i, ll: l.ll.map(p => [p[1], p[0]]) }))

PAGES[""] = v => {
  // данные выбранного района: дальше в функции эти имена относятся к нему
  const D = DISTRICTS[DIST], { ERAS, AREA, MOCK_LAYERS, MOCK_POINTS, MOCK_BORDERS, MOCK_ROUTES, MOCK_AREAS, PLACE_TEXT, PLACE_HIST } = D, gigant = DIST === "gigant"
  const N = ERAS.length - 1, wide = () => matchMedia("(min-width:1024px)").matches
  const st = { on: new Set(D.on), gr: new Set([1, 2, 3, 4]), era: N, cur: null }
  // два складных меню: «Слои» и справа от него «Временной промежуток». Открываются независимо. На телефоне они внизу, открыто одно
  const saved = k => localStorage.getItem("gg-mock-" + k)
  const op = { layers: wide() && saved("layers") !== "0", years: wide() && saved("years") === "1" }
  const card = (k, title, icon, val, body) => `<section class="mcard" data-c="${k}" aria-labelledby="mct-${k}">
      <h2 class="mch"><button class="mct" id="mct-${k}" aria-expanded="false" aria-controls="mcb-${k}"><span class="mct-i">${icon}</span><span class="mct-t">${title}</span>${val}<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></h2>
      <div class="mcb" id="mcb-${k}">${body}</div></section>`
  const line = (c, d) => `<svg class="mline-s" viewBox="0 0 28 8" aria-hidden="true"><path d="M1 4H27" stroke="#fff" stroke-width="8"/><path d="M1 4H27" stroke="${c}" stroke-width="4" ${d === "1 8" ? `stroke-linecap="round"` : ""} ${d ? `stroke-dasharray="${d.split(" ").map(x => x / 2).join(" ")}"` : ""}/></svg>`
  v.innerHTML = `<h1 class="sr">${D.name}: карта района</h1>
  <div class="mm">
    <div class="lmap" id="lmap" role="region" aria-label="Карта района"></div>
    <div class="mrail" id="mrail">
    ${card("layers", "Слои", IC.layers, `<span class="mval" id="mcnt"></span>`, `<ul class="mlist">${MOCK_LAYERS.map(l => `<li><button class="mrow" role="switch" aria-checked="false" data-k="${l.k}"><span class="mgl">${glyph(l.k)}</span><span>${l.t}</span><span class="mtg" aria-hidden="true"></span></button>
        ${l.k === "routes" ? `<ul class="mkids" data-for="routes" aria-label="Маршруты групп">${MOCK_GROUPS.map(([n, c, d]) => `<li><button class="mkid" role="checkbox" aria-checked="true" data-g="${n}">${line(c)}<span>${KML_THEME[n] || "Группа " + n}</span><span class="mck" aria-hidden="true">${IC.check}</span></button></li>`).join("")}</ul>` : ""}</li>`).join("")}</ul>
      ${gigant ? `<div class="mwalk-w"><button class="mwalk" id="mwalk">${IC.walk}<span>Прогулка по маршрутам</span></button></div>` : ""}`)}
    ${card("years", `<span class="tl">Временной промежуток</span><span class="ts">Время</span>`, '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3.5 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>', `<span class="mval" id="meraval"></span>`, `<ol class="myr" id="myr">${ERAS.map((e, i) => i).reverse().map(i => `<li><button data-era="${i}" aria-pressed="false"><i aria-hidden="true"></i><span>${i === N ? "Сейчас" : ERAS[i].y}</span></button></li>`).join("")}</ol>
      <p class="mhint" id="mhint" hidden>Включите слой «Места», чтобы увидеть названия на карте</p>`)}
    </div>
    <p class="mbord" id="mbord" aria-live="polite"></p>
    <aside class="mdet" id="mdet" aria-labelledby="mdet-h" hidden></aside>
  </div>`

  // колонка «звук + время»: плашка звука над блоком времени, той же ширины
  { const yc = $('.mcard[data-c=years]', v), col = document.createElement("div"), slot = document.createElement("div")
    col.className = "mcol"; slot.className = "msnd-slot"; yc.before(col); col.append(slot, yc)
    if (gigant) { SFX.map(true)
    const dock = () => SFX.dock(wide() ? slot : null); dock()
    const mq = matchMedia("(min-width:1024px)"); mq.addEventListener("change", dock)
    onLeave(() => { mq.removeEventListener("change", dock); SFX.dock(null); SFX.map(false) }) } }
  const map = osmMap($("#lmap", v), { pad: 40, wheel: true, zoomPos: "bottomright", area: gigant ? null : AREA })
  onLeave(() => map && map.remove())
  // границы прошлых лет шире нынешнего района, поэтому карту можно сдвинуть дальше
  map && map.setMaxBounds(L.latLngBounds(AREA).pad(2))
  // карта открывается там, где собраны материалы групп
  map && map.fitBounds(D.fit, { animate: false, paddingTopLeft: [wide() ? 340 : 30, 40], paddingBottomRight: [wide() ? 70 : 30, wide() ? 40 : 90] })
  const brd = map ? L.layerGroup().addTo(map) : null
  const lay = map ? L.layerGroup().addTo(map) : null, mk = new Map()
  let brdEra = -1
  function drawBorder(fit) {
    if (!map) return
    const off = !st.on.has("borders"); $("#mbord", v).hidden = off
    if (off) { if (brdEra !== -2) { brd.clearLayers(); brdEra = -2 } return }
    if (brdEra === st.era) return
    if (brdEra === -2) fit = false
    brdEra = st.era; brd.clearLayers()
    const B = MOCK_BORDERS[st.era], now = st.era === N
    L.polygon([[[-89, -179], [89, -179], [89, 179], [-89, 179]], B.ll], { stroke: false, fillColor: "#fff", fillOpacity: .5, interactive: false }).addTo(brd)
    L.polygon(B.ll, { fill: false, color: "#fff", weight: 8, interactive: false }).addTo(brd)
    L.polygon(B.ll, { fill: false, color: "#000", weight: 3, dashArray: now ? null : "9 7", interactive: false }).addTo(brd)
    $("#mbord", v).innerHTML = `<svg viewBox="0 0 28 8" aria-hidden="true"><path d="M1 4H27" stroke="#000" stroke-width="3" ${now ? "" : `stroke-dasharray="6 4"`}/></svg><span>${B.t}</span><em>${now ? "сейчас" : ERAS[st.era].y}</em>`
    if (fit) map.flyToBounds(B.ll, { paddingTopLeft: [wide() ? $("#mrail", v).getBoundingClientRect().right - $(".mm", v).getBoundingClientRect().left + 30 : 30, 70], paddingBottomRight: [wide() ? 70 : 30, wide() ? 40 : 90], duration: .6 })
  }
  map && map.on("zoomend", () => draw())
  const srcOf = p => p.kml ? DRIVE_AU[p.id]?.[0]?.f : p.snd ? M(p.snd.file) : p.hub ? p.items.find(i => i.media)?.media : null
  if (map && matchMedia("(hover: hover)").matches) {
    map.on("mousemove", e => {
      let best = null, bd = 1e9
      MOCK_POINTS.forEach(p => { if (p.k !== "sounds" || !visible(p)) return; const s = srcOf(p); if (!s) return
        const d = map.latLngToContainerPoint(p.ll).distanceTo(e.containerPoint); if (d < bd) { bd = d; best = s } })
      SFX.near(best, best ? SFX.level(bd) : 0)
    })
    map.on("mouseout", () => SFX.near(null, 0))
    onLeave(() => SFX.near(null, 0))
  }
  const det = $("#mdet", v)
  const placeName = p => nameAt(p.place, st.era)
  // всё, кроме мест и границы района, собрано осенью 2026 года: в прошлых эпохах этого нет
  const visible = p => st.on.has(p.k) && (p.k !== "places" ? st.era === N : !!nameAt(p.place, st.era))
  let clip = null; onLeave(() => clip?.pause())

  function draw() {
    if (!map) return
    lay.clearLayers(); mk.clear()
    // подпись места показываем, только если она не закрывает другие знаки и подписи
    // близкие знаки одного слоя собираем в стопку с числом: при приближении она распадается на отдельные знаки
    const all = MOCK_POINTS.filter(visible), vis = []
    all.forEach(p => {
      const q = map.latLngToContainerPoint(p.ll)
      if (p.hub || p.k === "places") { vis.push({ ...p, q }); return }
      const c = vis.find(o => o.stack && o.k === p.k && Math.hypot(o.q.x - q.x, o.q.y - q.y) < 40)
      if (c) { c.stack.push(p); const n = c.stack.length; c.q = L.point((c.q.x * (n - 1) + q.x) / n, (c.q.y * (n - 1) + q.y) / n) }
      else vis.push({ id: "st:" + p.id, k: p.k, sub: p.sub, stack: [p], q })
    })
    vis.forEach((o, i) => { if (o.stack && o.stack.length === 1) vis[i] = { ...o.stack[0], q: o.q } })
    const xy = new Map(vis.map(p => [p.id, p.q])), home = new Map(vis.map(p => [p.id, p.q]))
    // близкие знаки чуть раздвигаем, чтобы они не налезали друг на друга на любом масштабе
    const cy = p => p.k === "places" ? xy.get(p.id).y - 15 : xy.get(p.id).y
    for (let it = 0; it < 30; it++) {
      let moved = false
      for (let a = 0; a < vis.length; a++) for (let b = a + 1; b < vis.length; b++) {
        const A = xy.get(vis[a].id), B = xy.get(vis[b].id), dx = B.x - A.x, dy = cy(vis[b]) - cy(vis[a]), d = Math.hypot(dx, dy) || .01
        const min = vis[a].hub || vis[b].hub ? 96 : 44
        if (d >= min) continue
        const k = (min - d) / 2 / d; moved = true
        xy.set(vis[a].id, L.point(A.x - dx * k, A.y - dy * k)); xy.set(vis[b].id, L.point(B.x + dx * k, B.y + dy * k))
      }
      if (!moved) break
    }
    // знак не уходит от своего места дальше чем на 28 px
    vis.forEach(p => { const o = home.get(p.id), q = xy.get(p.id), d = Math.hypot(q.x - o.x, q.y - o.y), lim = p.hub ? 40 : 28
      if (d > lim) xy.set(p.id, L.point(o.x + (q.x - o.x) * lim / d, o.y + (q.y - o.y) * lim / d)) })
    const pos = new Map(vis.map(p => [p.id, map.containerPointToLatLng(xy.get(p.id))]))
    const boxes = vis.map(p => { const q = xy.get(p.id); return p.k === "places" ? [q.x - 17, q.y - 32, q.x + 17, q.y + 2] : [q.x - 18, q.y - 18, q.x + 18, q.y + 18] })
    const hit = (A, B) => A[0] < B[2] && B[0] < A[2] && A[1] < B[3] && B[1] < A[3], labs = [], showLab = new Set()
    vis.filter(p => p.k === "places").forEach(p => { const q = xy.get(p.id), w = placeName(p).length * 7.4 + 10, r = [q.x - w / 2, q.y + 4, q.x + w / 2, q.y + 22]
      if (!boxes.some(b => hit(b, r)) && !labs.some(b => hit(b, r))) { labs.push(r); showLab.add(p.id) } })
    if (st.on.has("lynch") && st.era === N) MOCK_AREAS.forEach(z => {
      const o = z.type === "district" ? { color: "#000", weight: 1.5, dashArray: "3 5", fillColor: "#000", fillOpacity: .04 } : z.type === "path" ? { color: "#555", weight: 2.5, dashArray: "6 4" } : { color: "#000", weight: 3.5, dashArray: "1 7", lineCap: "round" }
      const shape = (z.type === "district" ? L.polygon : L.polyline)(z.ll, o).addTo(lay)
      shape.bindTooltip(z.t, { sticky: true, className: "mtip-z" }); shape.on("click", e => { L.DomEvent.stop(e); show({ id: z.id, zone: z, k: "lynch", ll: e.latlng }) })
    })
    if (st.on.has("streets")) D.STREETS_NAMED.forEach(s => { L.polyline(s.ll, { color: "#fff", weight: 10, interactive: false }).addTo(lay)
      L.polyline(s.ll, { color: s.c, weight: 5.5, lineCap: "round" }).addTo(lay).bindTooltip(s.t, { sticky: true, className: "mtip-z" }) })
    if (st.on.has("ugc") && st.era === N) MOCK_POINTS.forEach(p => { if (!p.ugc?.path) return
      L.polyline(p.ugc.path, { color: "#000", weight: 9, interactive: false, noClip: true }).addTo(lay)
      L.polyline(p.ugc.path, { color: "#FFE800", weight: 5, noClip: true }).addTo(lay).on("click", e => { L.DomEvent.stop(e); show(p) }) })
    if (st.on.has("routes") && st.era === N) MOCK_ROUTES.filter(r => st.gr.has(r.g)).forEach(r => {
      const [, c, d] = MOCK_GROUPS[r.g - 1], go = e => { e && L.DomEvent.stop(e); show({ id: r.id, k: "routes", route: r, ll: r.ll[0] }) }
      L.polyline(r.ll, { color: "#fff", weight: 9, opacity: 1, interactive: false, noClip: true }).addTo(lay)
      L.polyline(r.ll, { color: c, weight: 4.5, opacity: 1, noClip: true, lineCap: "round", lineJoin: "round" }).addTo(lay).on("click", go).bindTooltip(r.t, { sticky: true, className: "mtip-z" })
      const m = L.marker(r.ll[0], { icon: L.divIcon({ className: "mg-w", html: `<span class="mg mg-stop${st.cur === r.id ? " on" : ""}" style="--c:${c}">${r.g}</span>`, iconSize: [0, 0] }), title: `${groupName(r.g)}: ${r.t}`, keyboard: true }).addTo(lay)
      m.on("click", go); m.on("keypress", e => e.originalEvent.key === "Enter" && go())
    })
    vis.forEach(p => {
      const l = MOCK_LY[p.k]
      const html = p.hub ? `<span class="mg mg-hub${radial?.id === p.id ? " open" : ""}"><i>${glyph(p.k)}</i><em>${p.n}</em><b>${p.t}</b></span>`
        : p.stack ? `<span class="mg mg-${p.k} mg-n">${glyph(p.stack.every(x => x.sub === "node") ? "node" : p.k)}<em class="mcount">${p.stack.length}</em></span>`
        : `<span class="mg mg-${p.k}${p.kml && p.k === "sounds" && !DRIVE_AU[p.id] ? " mute" : ""}">${glyph(p.sub === "node" ? "node" : p.k)}${p.k === "places" && showLab.has(p.id) ? `<span class="mlab${st.era === N ? "" : " old"}">${placeName(p)}</span>` : ""}</span>`
      const title = p.stack ? `${l.t}: ${p.stack.length} рядом, приблизить` : p.hub ? `${p.t}: ${p.n} материалов` : p.k === "places" ? placeName(p) : `${l.one}: ${p.t || (p.k === "voices" ? p.who.name + ", " + p.place.name : p.who?.name || p.snd?.title || p.dish?.name || p.arch?.title)}`
      const m = L.marker(pos.get(p.id), { icon: L.divIcon({ className: "mg-w", html, iconSize: [0, 0] }), title, keyboard: true, riseOnHover: true }).addTo(lay)
      const go = () => p.stack ? openStack(p) : p.hub ? toggleRadial(p) : show(p); m.on("click", go); m.on("keypress", e => e.originalEvent.key === "Enter" && go())
      m._stack = p.stack; mk.set(p.id, m)
    })
    hubAt = id => pos.get(id)
    mark(); drawRadial()
  }
  // стопка: приближаем карту, пока знаки не разойдутся; если они в одной точке, открываем первый
  function openStack(p) {
    const lls = p.stack.map(x => x.ll), b = L.latLngBounds(lls)
    if (map.getZoom() >= 18.5 || b.getNorthEast().distanceTo(b.getSouthWest()) < 8) { show(p); return }
    map.flyToBounds(b, { padding: [90, 90], maxZoom: 19, duration: .5 })
  }
  // круговое меню собрания: материалы встают кольцом вокруг точки, к ним тянутся пунктирные линии
  let radial = null, hubAt = () => null
  const rad = map ? L.layerGroup().addTo(map) : null
  function toggleRadial(h) {
    radial = radial?.id === h.id ? null : h; if (!det.hidden) close(); draw()
    // круг должен целиком помещаться на свободной части карты
    if (radial && map) { const c = map.latLngToContainerPoint(hubAt(h.id) || h.ll), sz = map.getSize(), m = wide() ? 280 : 186
      const left = wide() ? Math.max(m, $("#mrail", v).getBoundingClientRect().right - $(".mm", v).getBoundingClientRect().left + m - 60) : m
      const bottom = wide() ? sz.y - m : sz.y - 70 - m
      const dx = c.x < left ? c.x - left : c.x > sz.x - m ? c.x - (sz.x - m) : 0, dy = c.y < m ? c.y - m : c.y > bottom ? c.y - bottom : 0
      if (dx || dy) map.panBy([dx, dy]) }
  }
  function drawRadial() {
    if (!map) return
    rad.clearLayers()
    if (radial && !visible(radial)) radial = null
    $(".mm", v).classList.toggle("radial", !!radial)
    if (!radial) return
    const h = radial, c = map.latLngToContainerPoint(hubAt(h.id) || h.ll), sm = !wide()
    // в круге часть материалов, последняя плитка ведёт в архив
    const shown = h.show.length, more = h.n > shown, cnt = shown + (more ? 1 : 0)
    const r1 = sm ? 92 : 135, r2 = sm ? 156 : 232, k1 = Math.min(cnt, 6)
    for (let j = 0; j < cnt; j++) {
      const ring = j < k1 ? 0 : 1, rc = ring ? cnt - k1 : k1, idx = ring ? j - k1 : j
      // сверху оставляем место для названия собрания
      const a = -Math.PI / 2 + idx / rc * Math.PI * 2 + (ring ? 0 : Math.PI / rc), r = ring ? r2 : r1
      const at = map.containerPointToLatLng(L.point(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r))
      L.polyline([map.containerPointToLatLng(c), at], { color: "#555", weight: 1.5, dashArray: "2 6", interactive: false }).addTo(rad)
      let html
      if (more && j === shown) html = `<button class="mrad mrad-more" style="--d:${j * 22}ms" aria-label="${esc(h.t)}: все ${h.n} материалов в архиве">Все ${h.n}</button>`
      else {
        const it = h.show[j]
        const wave = `<svg viewBox="0 0 60 30" aria-hidden="true">${Array.from({ length: 17 }, (_, q) => { const hh = 4 + Math.round(Math.abs(Math.sin(q * .9 + j)) * 11 * (1 - Math.abs(q - 8) / 10)); return `<rect x="${4 + q * 3.1}" y="${15 - hh}" width="1.6" height="${hh * 2}" fill="#000"/>` }).join("")}</svg>`
        const inner = it.type === "audio" && !it.thumb ? wave : it.thumb ? `<img src="${it.thumb}" alt="" loading="lazy">${it.type === "video" ? `<i>${IC.play}</i>` : ""}` : `<span class="mrad-t">${esc(it.title)}</span>`
        html = `<button class="mrad ${it.type === "audio" && !it.thumb ? "mrad-audio" : "mrad-photo"}" style="--d:${j * 22}ms" aria-label="${esc(h.t)}: ${esc(it.title)}">${inner}</button>`
      }
      const m = L.marker(at, { icon: L.divIcon({ className: "mrad-w", html, iconSize: [0, 0] }), keyboard: false, zIndexOffset: 1000 }).addTo(rad)
      m.on("click", () => more && j === shown ? toArchive(h) : show({ ...h, item: j }))
    }
  }
  map && map.on("click", () => { if (radial) { radial = null; draw() } })
  const toArchive = h => { location.hash = "#/archive?q=" + encodeURIComponent(h.aq || h.t) }
  const mark = () => ($(".mm", v).classList.toggle("sel", !!st.cur), mk).forEach((m, id) => m.getElement()?.querySelector(".mg")?.classList.toggle("on", id === st.cur || (id.startsWith("st:") && m._stack?.some(x => x.id === st.cur))))

  // карточка материала справа (на телефоне снизу)
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
  const para = t => String(t || "").split(/\n+/).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("")
  const fig = (src, alt) => src ? `<figure class="mfig"><img src="${src}" alt="${esc(alt)}" loading="lazy"></figure>` : ""
  const gallery = (imgs, alt) => !imgs?.length ? "" : fig(M(imgs[0] + ".webp"), alt) + (imgs.length > 1 ? `<div class="mthumbs">${imgs.map((x, i) => `<button data-img="${M(x + ".webp")}" aria-label="Фото ${i + 1}" ${i ? "" : 'aria-pressed="true"'}><img src="${M(x + "_s.webp")}" alt=""></button>`).join("")}</div>` : "")
  const tags = (...a) => `<p class="mtags">${a.filter(Boolean).map(t => `<span>${esc(t)}</span>`).join("")}</p>`
  const media = it => it.yt ? ytFrame(it.yt) : it.hls ? `<video class="mvid" controls preload="none" playsinline ${it.full ? `poster="${it.full}"` : ""} data-hls="${it.hls}"></video>` : !it.media ? "" : it.type === "video" ? `<video class="mvid" controls preload="none" ${it.thumb ? `poster="${it.full || it.thumb}"` : ""} src="${it.media}"></video>` : `<audio class="mau" controls preload="none" src="${it.media}"></audio>`
  const itemBody = it => (it.type === "video" ? media(it) : fig(it.full || it.thumb, it.title) + media(it)) + para(it.text) + (it.type === "doc" && it.source ? `<p class="msrc">${esc(it.source)}</p>` : "")
  const clipLen = (x, j) => { const m = /#t=([\d.]+),([\d.]+)/.exec(clipOf(x, j) || ""); if (!m) return "Слушать"; const d = Math.round(m[2] - m[1]); return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, "0")}` }
  const frag = (x, js) => `<ul class="mfr">${js.map(j => { const q = x.parts[j], src = clipOf(x, j); return `<li><span class="mono">${String(Math.floor(q[0] / 60)).padStart(2, "0")}:${String(q[0] % 60).padStart(2, "0")}</span><span><b>${esc(q[1])}</b><span class="msmall">${esc(q[2])}</span></span>${src ? `<button class="mclip" data-clip="${src}" aria-label="Слушать: ${esc(q[1])}">${IC.play}<span>${clipLen(x, j)}</span></button>` : ""}</li>` }).join("")}</ul>`
  function show(p) {
    const l = MOCK_LY[p.k]; clip?.pause(); st.cur = p.id; mark()
    let tag = l.one, h = "", body = "", icon = glyph(p.k)
    if (p.item != null) {
      const it = p.show[p.item]; tag = p.t; h = it.title
      body = itemBody(it) + `<div class="mnav"><span class="msmall">${p.item + 1} из ${p.show.length}</span><button class="btn ghost sm" data-hi="${p.item - 1}" ${p.item ? "" : "disabled"}>Назад</button><button class="btn ghost sm" data-hi="${p.item + 1}" ${p.item < p.show.length - 1 ? "" : "disabled"}>Дальше</button></div>`
    }
    else if (p.stack) { h = `${p.stack.length} ${plural(p.stack.length, "материал", "материала", "материалов")} в одном месте`; body = `<ul class="mgrid-s">${p.stack.map((x, j) => `<li><button data-st="${j}">${x.ugc?.thumb ? `<img src="${x.ugc.thumb}" alt="" loading="lazy">` : `<span class="mdoc">${glyph(x.k)}</span>`}<span>${esc(x.t || x.snd?.title || x.arch?.title || x.dish?.name || x.who?.name || l.one)}</span></button></li>`).join("")}</ul>` }
    else if (p.ugc) { const u = p.ugc; h = u.title; tag = { photo: "Фото", video: "Видео", audio: "Аудио", route: "Маршрут" }[u.kind]
      body = (u.kind === "route" ? "" : u.kind === "photo" ? fig(u.url, u.title) : u.kind === "video" ? `<video class="mvid" controls playsinline preload="${u.thumb ? "none" : "metadata"}" ${u.thumb ? `poster="${u.thumb}"` : ""} src="${u.url}"></video>` : `<audio class="mau" controls preload="metadata" src="${u.url}"></audio>`) + tags(u.path && UGC.kmText(u.path), u.min && u.min + " мин", UGC.date(u), u.author) + para(u.story) }
    else if (p.hub) { tag = MOCK_LY[p.k].one; h = p.t; body = `<ul class="mgrid-s">${p.show.map((it, j) => `<li><button data-hi="${j}">${it.thumb ? `<img src="${it.thumb}" alt="" loading="lazy">` : `<span class="mdoc">${glyph(it.type === "audio" ? "sounds" : "photos")}</span>`}<span>${esc(it.title)}</span></button></li>`).join("")}</ul>` }
    else if (p.k === "places") {
      const pl = p.place, nm = nameAt(pl, st.era)
      h = nm; const pic = placePic(pl), cnt = ARCH.filter(a => a.about.includes(pl.id)).length
      body = fig(pic && pic.replace("_s.webp", ".webp"), nm) + tags(pl.kind, st.era === N ? "Сейчас" : ERAS[st.era].y) + para(PLACE_TEXT[pl.id]) +
        // по годам: новое имя места или то, что о нём известно из источников
        (() => { const H = PLACE_HIST[pl.id] || {}, used = new Set()
          const rows = ERAS.map((e, i) => [i, nameAt(pl, i), H[i]]).filter(([i, n, x], j, a) => x || (n && (!j || a[j - 1][1] !== n)))
          return `<ol class="mnames">${rows.map(([i, n, x]) => { const xs = !x ? [] : Array.isArray(x[0]) ? x : [x]; xs.forEach(f => used.add(f[1])); return `<li class="${i === st.era ? "on" : ""}${x ? " mh" : ""}"><span class="mono">${i === N ? "сейчас" : ERAS[i].y}</span><span>${n && n !== nameAt(pl, i - 1) ? `<b>${esc(n)}</b>` : ""}${xs.map(f => `<span class="mhx">${esc(f[0])}</span>`).join("")}</span></li>` }).join("")}</ol>` +
            "" })() +
        (pl.src ? `<p class="msrc">Источники: ${pl.src.map(k => `<a href="${K_SRC[k][1]}" target="_blank" rel="noopener">${K_SRC[k][0]}</a>`).join(", ")}</p>` : "") +
        `<a class="btn sm" href="#/add?at=${p.ll.join(",")}">${IC.plus}Добавить сюда</a>` +
        (cnt ? `<a class="btn ghost sm" href="#/archive?place=${pl.id}">В архиве: ${cnt} ${plural(cnt, "материал", "материала", "материалов")}</a>` : "")
    }
    else if (p.kml) {
      h = p.t; tag = p.k === "lynch" ? (p.sub === "node" ? "Узел" : "Ориентир") : l.one
      body = gallery(p.img, p.t) + tags(groupName(p.g)) + para(p.text) +
        (DRIVE_AU[p.id] ? DRIVE_AU[p.id].map(a => `<div class="mau-w">${DRIVE_AU[p.id].length > 1 ? `<span class="msmall">${esc(a.t)}, ${a.len} с</span>` : ""}<audio class="mau" controls preload="none" src="${a.f}"></audio></div>`).join("") : p.k === "sounds" ? `<p class="mnorec">Записи нет, только описание</p>` : "")
    }
    else if (p.k === "interviews") {
      const x = p.who; h = x.name
      body = `<div class="mwho"><span class="mava">${x.face ? `<img src="${x.face}" alt="">` : glyph("interviews")}</span><span><b>${esc(x.name)}</b><span class="msmall">${esc(x.about)}</span></span></div>` +
        (x.yt ? ytFrame(x.yt) : x.src ? `<audio class="mau" controls preload="none" src="${x.src.split("#")[0]}"></audio>` : x.link ? `<a class="btn ghost sm" href="${x.link}" target="_blank" rel="noopener">Смотреть видео</a>` : "")
    }
    else if (p.k === "voices") { const x = p.who; h = `${x.name} о месте «${p.place.name}»`; body = frag(x, p.parts) }
    else if (p.k === "sounds") { const s = p.snd; h = s.title; body = `<audio class="mau" controls preload="none" src="${M(s.file)}"></audio>` + tags(CATS[s.cat]?.t) + para(s.note) }
    else if (p.k === "tastes") {
      const d = p.dish; h = d.name
      body = fig(d.kind && d.kind.startsWith("media/") ? d.kind.replace("_s.webp", ".webp") : null, d.name) + tags(d.where, d.who) + d.uses.map(u => TASTES.find(t => t.id === u)).filter(Boolean).map(t => `<p><b>${esc(t.name)}.</b> ${esc(t.story)}</p>`).join("")
    }
    else if (p.k === "photos") { const a = p.arch; h = a.title; body = itemBody(asItem(a)) }
    else if (p.k === "routes") {
      const r = p.route; h = r.t; tag = groupName(r.g); icon = `<span class="mg-stop sm" style="--c:${MOCK_GROUPS[r.g - 1][1]}">${r.g}</span>`
      const km = r.ll.reduce((s, q, i) => i ? s + map.distance(r.ll[i - 1], q) : 0, 0) / 1000
      body = tags(`${km.toFixed(1).replace(".", ",")} км`, `${KML_POINTS.filter(q => q.g === r.g).length} точек на карте группы`) + para(r.text) + `<button class="btn sm" data-walk="${r.g}">${IC.walk}Прогулка по маршруту</button>`
    }
    else if (p.zone) { const z = p.zone; h = z.t; tag = z.type === "district" ? "Район глазами группы" : z.type === "path" ? "Путь" : "Граница"; body = tags(groupName(z.g)) + para(z.text || "Группа отметила это на своей карте без подписи.") }
    if (p.hub && p.item == null && p.n > p.show.length) body += `<button class="btn ghost sm" data-arch>Все ${p.n} в архиве</button>`
    det.innerHTML = `<button class="mgrab" type="button" aria-label="Развернуть карточку" aria-expanded="false"></button><div class="mdet-hd"><span class="mgl">${icon}</span><span class="mtag">${esc(tag)}</span><button class="ib sm" id="mx" aria-label="Закрыть">${IC.x}</button></div>
      <div class="mdet-b"><h2 id="mdet-h" tabindex="-1">${esc(h)}</h2>${body}</div>`
    det.hidden = false; $(".mm", v).classList.add("do")
    if (!wide()) { op.layers = op.years = false; sync() }
    $("#mx", det).onclick = close
    // на телефоне карточка выезжает снизу: ручка разворачивает её на весь экран, свайп вниз по шапке закрывает
    det.classList.remove("full")
    const grab = $(".mgrab", det), full = f => { det.classList.toggle("full", f); grab.setAttribute("aria-expanded", f); grab.setAttribute("aria-label", f ? "Свернуть карточку" : "Развернуть карточку") }
    grab.onclick = () => full(!det.classList.contains("full"))
    let y0 = null
    const hd = [grab, $(".mdet-hd", det)]
    hd.forEach(e => { e.addEventListener("touchstart", t => { y0 = t.touches[0].clientY }, { passive: true })
      e.addEventListener("touchend", t => { if (y0 == null) return; const dy = t.changedTouches[0].clientY - y0; y0 = null
        if (dy > 70) det.classList.contains("full") ? full(false) : close(); else if (dy < -50) full(true) }, { passive: true }) })
    $$("[data-hi]", det).forEach(b => b.onclick = () => show({ ...(p.hub ? p : MOCK_HUBS.find(x => x.id === p.id)), item: +b.dataset.hi }))
    $$("[data-st]", det).forEach(b => b.onclick = () => show(p.stack[+b.dataset.st]))
    $$("[data-img]", det).forEach(b => b.onclick = () => { $(".mfig img", det).src = b.dataset.img; $$("[data-img]", det).forEach(x => x.setAttribute("aria-pressed", x === b)) })
    $$("[data-clip]", det).forEach(b => b.onclick = () => { clip?.pause(); if (b.getAttribute("aria-pressed") === "true") { b.setAttribute("aria-pressed", "false"); return }
      $$("[data-clip]", det).forEach(x => x.setAttribute("aria-pressed", "false")); clip = new Audio(b.dataset.clip); SFX.track(clip); clip.play(); b.setAttribute("aria-pressed", "true"); clip.onpause = () => b.setAttribute("aria-pressed", "false") })
    $$("[data-arch]", det).forEach(b => b.onclick = () => toArchive(p))
    playHls(det)
    if (p.k === "sounds" && !p.hub && SFX.on) $("audio.mau", det)?.play().catch(() => {})
    $$("[data-walk]", det).forEach(b => b.onclick = () => walkStub(+b.dataset.walk))
    $("#mdet-h", det).focus({ preventScroll: true })
    // точка не должна прятаться под карточкой
    if (map && p.ll && p.item == null && !p.hub) { const pt = map.latLngToContainerPoint(p.ll), sz = map.getSize()
      if (wide()) { const vis = sz.x - det.offsetWidth; if (pt.x > vis - 60) map.panBy([pt.x - vis / 2, 0]) }
      else { const vis = sz.y - det.offsetHeight; if (pt.y > vis - 50 || pt.y < 40) map.panBy([0, pt.y - vis / 2]) } }
  }
  function close() { clip?.pause(); det.hidden = true; det.classList.remove("full"); st.cur = null; mark(); $(".mm", v).classList.remove("do") }

  function sync() {
    $$(".mrow", v).forEach(b => b.setAttribute("aria-checked", st.on.has(b.dataset.k)))
    $$(".mkids", v).forEach(g => g.hidden = !st.on.has(g.dataset.for))
    $$("[data-g]", v).forEach(b => b.setAttribute("aria-checked", st.gr.has(+b.dataset.g)))
    $$("[data-era]", v).forEach(b => { b.setAttribute("aria-pressed", +b.dataset.era === st.era); b.tabIndex = +b.dataset.era === st.era ? 0 : -1 })
    $(".mm", v).classList.toggle("past", st.era !== N)
    $("#meraval", v).textContent = st.era === N ? "Сейчас" : ERAS[st.era].y
    $("#mhint", v).hidden = st.on.has("places")
    drawBorder(brdEra !== -1)
    $("#mcnt", v).innerHTML = `<span class="vl">Включено </span>${st.on.size} из ${MOCK_LAYERS.length}`
    $$(".mcard", v).forEach(c => { const o = op[c.dataset.c]; c.classList.toggle("open", o); $(".mct", c).setAttribute("aria-expanded", o); $(".mcb", c).hidden = !o })
    $("#mrail", v).classList.toggle("has-open", op.layers || op.years)
    const cp = MOCK_POINTS.find(p => p.id === st.cur); if (cp && !visible(cp)) close()
    draw()
  }
  // меню сворачиваются и разворачиваются по заголовку; на телефоне открытое меню закрывает карточку материала
  $$(".mct", v).forEach(b => b.onclick = () => {
    const k = b.closest(".mcard").dataset.c, o = !op[k]
    if (!wide()) { op.layers = op.years = false; if (o) close() }
    op[k] = o; if (wide()) localStorage.setItem("gg-mock-" + k, o ? "1" : "0"); sync()
  })
  $$(".mrow", v).forEach(b => b.onclick = () => { const k = b.dataset.k; st.on.has(k) ? st.on.delete(k) : st.on.add(k); sync() })
  $$("[data-g]", v).forEach(b => b.onclick = () => { const g = +b.dataset.g; st.gr.has(g) ? st.gr.delete(g) : st.gr.add(g); sync() })
  // прогулка по маршрутам: выбираем группу, дальше отдельный режим walk.js
  const walkPick = () => openSheet(`<span class="label">Прогулка по маршрутам</span><h2 id="sheet-t">Выберите маршрут</h2>
      <div class="mwpick">${MOCK_GROUPS.map(([n, c, d]) => `<button class="mwg" data-w="${n}">${line(c)}<span>${KML_THEME[n] || "Группа " + n}</span><span class="msmall">${WALK[n] ? WALK[n].stops.length + " " + plural(WALK[n].stops.length, "материал", "материала", "материалов") : ""}</span></button>`).join("")}</div>`,
    b => $$("[data-w]", b).forEach(x => x.onclick = () => walkStub(+x.dataset.w)))
  const walkStub = g => { sheet.close(); location.hash = "#/walk?g=" + g }
  if (gigant) $("#mwalk", v).onclick = walkPick
  // годы: сверху сейчас, вниз в прошлое. Стрелки вверх и вниз тоже листают
  const setEra = i => { st.era = Math.max(0, Math.min(N, i)); sync(); const p = MOCK_POINTS.find(x => x.id === st.cur); if (p?.k === "places") show(p) }
  $$("[data-era]", v).forEach(b => b.onclick = () => setEra(+b.dataset.era))
  $("#myr", v).onkeydown = e => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); setEra(st.era + d); $(`[data-era="${st.era}"]`, v).focus() }
  const key = e => { if (e.key !== "Escape") return; if ($("#sheet")?.open) return; if (!det.hidden) close(); else if (radial) { radial = null; draw() } else if (!wide() && (op.layers || op.years)) { op.layers = op.years = false; sync() } }
  addEventListener("keydown", key); onLeave(() => removeEventListener("keydown", key))
  sync()
  // материалы с телефонов приходят с сервера чуть позже карты; ссылка ?open=ug:… открывает нужный
  let want = new URLSearchParams(location.hash.split("?")[1] || "").get("open")
  const openWant = () => { const p = want && MOCK_POINTS.find(x => x.id === want); if (!p) return; want = null; map && map.setView(p.ll, 17.5, { animate: false }); show(p)
    if (map && p.ugc?.path) map.fitBounds(p.ugc.path, { animate: false, maxZoom: 17.5, paddingTopLeft: [40, 60], paddingBottomRight: wide() ? [det.offsetWidth + 40, 40] : [40, det.offsetHeight + 40] }) }
  const fresh = () => { draw(); openWant() }
  addEventListener("ugc", fresh); onLeave(() => removeEventListener("ugc", fresh)); openWant()
}

// дерево: три уровня и шкала лет, на линиях стоят заглушки событий
PAGES.tree = v => {
  const lv = [["me", "Личное", "крона"], ["here", "Район и город", "ствол"], ["world", "Страна и мир", "корни"]]
  const Y0 = 1930, Y1 = 2026, years = [1930, 1950, 1970, 1990, 2010, 2026]
  const ev = { me: [1958, 1976, 1994, 2008, 2021], here: [1936, 1962, 1981, 1998, 2015], world: [1941, 1957, 1991, 2005, 2020] }
  const x = y => ((y - Y0) / (Y1 - Y0) * 100).toFixed(2)
  v.innerHTML = `<div class="wrap mpage">
    <header class="mhead"><h1>Дерево событий</h1><a class="btn" href="#/add">${IC.plus}Добавить событие</a></header>
    <div class="mtree">
      ${lv.map(([k, t, s]) => `<div class="mlv"><span class="mlvt"><i style="--c:${LEVELS[k].c}"></i><span>${t}<em>${s}</em></span></span>
        <span class="mline">${ev[k].map(y => `<span class="mev" style="left:${x(y)}%;--c:${LEVELS[k].c}" title="Событие, ${y}"><b>${y}</b></span>`).join("")}</span></div>`).join("")}
      <div class="myears">${years.map(y => `<span>${y}</span>`).join("")}</div>
    </div>
    <p class="mempty">Пока на дереве заглушки, события появятся позже</p>
  </div>`
}

// архив: плитки-заглушки по типам, фильтр по типу работает
const ORIG_ARCHIVE = PAGES.archive
PAGES.archive = v => {
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
  const T = { photo: "Фото", video: "Видео", audio: "Звук", doc: "Документ", text: "Событие", ...(UGC.items.some(u => u.kind === "route") ? { route: "Маршрут" } : {}) }
  const TG = { route: "routes", photo: "photos", video: "photos", audio: "sounds", doc: "surfaces", text: "voices" }
  const archLy = a => a.group === "Поверхности" ? "surfaces" : a.group === "Звуки" ? "sounds"
    : a.source === A_IV || /Подсъёмка|Ивановы|интервью/i.test((a.source || "") + " " + a.title) || a.type === "audio" ? "interviews"
    : a.type === "text" ? "places" : "photos"
  const kmlT = { photos: "photo", surfaces: "photo", lynch: "photo", sounds: "audio" }
  // все материалы сайта в одном списке: выезды и архив, карты групп, общая папка на Диске
  const items = [
    ...UGC.items.map(u => ({ ly: "ugc", type: u.kind, title: u.title, text: u.story, date: UGC.date(u), source: [DISTRICTS[u.district].name, u.author].filter(Boolean).join(", "), thumb: u.thumb, ug: u, full: u.kind === "audio" || u.kind === "route" ? null : u.kind === "video" ? u.thumb : u.url, media: u.kind === "photo" || u.kind === "route" ? null : u.url })),
    ...DRIVE_LONG.filter(x => x.yt || x.f).map(x => ({ ...(x.yt ? ytItem(x) : { type: "audio", title: x.t, media: x.f, source: x.id === "school" ? "Музей школы № 77" : "" }), ly: "interviews" })),
    ...ARCH.map(a => ({ type: a.type === "fact" ? "text" : a.type, title: a.title, text: a.text, date: a.date, source: a.source, thumb: a.thumb, full: a.full, media: a.media, about: a.about, ly: archLy(a) })),
    ...DRIVE_ARCHIVE.map(a => ({ ly: "photos", type: "photo", title: a.t, source: "Музей школы № 77", thumb: M(a.img + "_s.webp"), full: M(a.img + ".webp") })),
    ...KML_POINTS.filter(q => q.k !== "interviews" && (q.img?.length || DRIVE_AU[q.id])).map(q => ({
      type: DRIVE_AU[q.id] ? "audio" : kmlT[q.k] || "photo", title: q.t, text: q.text, source: groupName(q.g),
      thumb: q.img?.length ? M(q.img[0] + "_s.webp") : null, full: q.img?.length ? M(q.img[0] + ".webp") : null, imgs: q.img, au: DRIVE_AU[q.id], ly: q.k })),
    ...Object.entries(DRIVE_SOUND_HUBS).flatMap(([g, x]) => x.items.map(a => ({ ly: "sounds", type: "audio", title: a.t, source: "Звуки маршрута, " + groupName(g), media: a.f }))),
    ...DISHES.filter(d => d.big).map(d => ({ ly: "tastes", type: "photo", title: d.name, text: `${d.where}. ${d.who}.`, thumb: d.kind, full: d.big })),
  ]
  const on = new Set(), lys = new Set(), PAGE = 36; let shown = PAGE
  const LYS = MOCK_LAYERS.filter(l => items.some(i => i.ly === l.k))
  v.innerHTML = `<div class="wrap mpage">
    <header class="mhead"><h1>Архив</h1><button class="btn" id="madd">${IC.plus}Прислать материал</button></header>
    <div class="mbar"><label class="sr" for="mq">Поиск по архиву</label><input id="mq" type="search" placeholder="Поиск: школа, сады, Ивановы">
      <button class="mfbtn" id="mfbtn" aria-expanded="false" aria-controls="mfly">Слои<span class="mfn" id="mfn"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="mchips" role="group" aria-label="Тип материала">${Object.entries(T).map(([k, t]) => `<button class="mchip" data-t="${k}" aria-pressed="false">${t} <span class="mn">${items.filter(i => i.type === k).length}</span></button>`).join("")}</div></div>
    <div class="mfly" id="mfly" role="group" aria-label="Слои карты" hidden>${LYS.map(l => `<button class="mly" data-ly="${l.k}" aria-pressed="false"><span class="mgl">${glyph(l.k)}</span>${l.t}<span class="mn">${items.filter(i => i.ly === l.k).length}</span></button>`).join("")}</div>
    <p class="mfound" id="mfound" aria-live="polite"></p>
    <ul class="mgrid" id="mgrid"></ul>
    <div class="mmore-w"><button class="btn ghost" id="mmore" hidden>Показать ещё</button></div>
  </div>`
  const prm = new URLSearchParams(location.hash.split("?")[1] || ""), q0 = prm.get("q"); if (q0) $("#mq", v).value = q0
  let place = PLACES.find(x => x.id === prm.get("place")) || null
  const list = () => { const q = $("#mq", v).value.trim().toLowerCase()
    return items.filter(it => (!lys.size || lys.has(it.ly)) && (!place || it.about?.includes(place.id)) && (!on.size || on.has(it.type)) && (!q || [it.title, it.text, it.source, it.date].join(" ").toLowerCase().includes(q))) }
  const draw = () => {
    const L = list()
    $("#mfound", v).innerHTML = `${L.length} ${plural(L.length, "материал", "материала", "материалов")}` + (place ? ` <button class="mplace" aria-label="Показать весь архив">${esc(place.name)} ${IC.x}</button>` : "")
    const pb = $(".mplace", v); if (pb) pb.onclick = () => { place = null; history.replaceState(null, "", "#/archive"); draw() }
    $("#mgrid", v).innerHTML = L.slice(0, shown).map(it => `<li><button class="mitem" data-i="${items.indexOf(it)}">${it.thumb ? `<img src="${it.thumb}" alt="" loading="lazy">` : `<span class="mph">${glyph(TG[it.type])}</span>`}${it.type === "video" ? `<i class="mplay-i">${IC.play}</i>` : ""}
      <span class="mcap"><span class="msmall">${T[it.type]}${when(it.date) ? " · " + esc(when(it.date)) : ""}</span>${esc(it.title)}</span></button></li>`).join("") || `<li class="mnone">Ничего не нашлось</li>`
    $("#mmore", v).hidden = L.length <= shown
    $$(".mitem", v).forEach(b => b.onclick = () => open(items[+b.dataset.i]))
  }
  const when = d => d && !/^\d{2}\.\d{2}\.\d{4}$|Выезд|^\d+ с$|снято|Школьные годы/.test(d) ? d : ""
  const ts = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`
  function open(it) {
    const player = it.yt ? ytFrame(it.yt) : it.hls ? `<video class="mvid" controls preload="none" playsinline poster="${it.full}" data-hls="${it.hls}"></video>` : it.type === "video" ? `<video class="mvid" controls preload="metadata" ${it.full ? `poster="${it.full}"` : ""} src="${it.media}"></video>`
      : it.media ? `<audio class="mau" controls preload="metadata" src="${it.media}"></audio>` : ""
    const pics = it.type !== "video" && it.full ? `<figure class="mfig"><img src="${it.full}" alt="${esc(it.title)}"></figure>` : ""
    const aus = (it.au || []).map(a => `<div class="mau-w">${it.au.length > 1 ? `<span class="msmall">${esc(a.t)}, ${a.len} с</span>` : ""}<audio class="mau" controls preload="none" src="${a.f}"></audio></div>`).join("")
    const ch = it.chapters?.length ? `<h3 class="mh3">Темы записи</h3><ol class="mch">${it.chapters.map(c => `<li><button data-at="${c[0]}"><span class="mono">${ts(c[0])}</span><span><b>${esc(c[1])}</b>${c[2] ? `<span class="msmall">${esc(c[2])}</span>` : ""}</span></button></li>`).join("")}</ol>` : ""
    openSheet(`<div class="msheet"><p class="mtag">${T[it.type]}</p><h2>${esc(it.title)}</h2>${pics}${player}${aus}
      ${when(it.date) ? `<p class="mtags"><span>${esc(when(it.date))}</span></p>` : ""}${String(it.text || "").split(/\n+/).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("")}
      ${it.type === "doc" && it.source ? `<p class="msrc">${esc(it.source)}</p>` : ""}${it.ug ? `<a class="btn ghost sm" href="#/${DISTRICTS[it.ug.district].route}?open=ug:${it.ug.id}">Показать на карте</a>` : ""}</div>`, b => {
      playHls(b)
    })
  }
  $$(".mchip", v).forEach(b => b.onclick = () => { const t = b.dataset.t; on.has(t) ? on.delete(t) : on.add(t); b.setAttribute("aria-pressed", on.has(t)); shown = PAGE; draw() })
  $("#mq", v).oninput = () => { shown = PAGE; draw() }
  $("#mfbtn", v).onclick = () => { const b = $("#mfbtn", v), o = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", o); $("#mfly", v).hidden = !o }
  $$(".mly", v).forEach(b => b.onclick = () => { const k = b.dataset.ly; lys.has(k) ? lys.delete(k) : lys.add(k); b.setAttribute("aria-pressed", lys.has(k)); $("#mfn", v).textContent = lys.size || ""; shown = PAGE; draw() })
  $("#mmore", v).onclick = () => { shown += PAGE; draw() }
  draw()
  $("#madd", v).onclick = () => { location.hash = "#/add" }
  const fresh = () => { if (!$("#mq", v).value && !$("#sheet").open) route() }
  addEventListener("ugc", fresh); onLeave(() => removeEventListener("ugc", fresh))
}
