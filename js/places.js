// Карта мест на подложке OpenStreetMap (Leaflet). Материалы привязаны к месту, о котором они рассказывают.
const OSM_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
const LL = p => [p.ll[1], p.ll[0]] // Leaflet ждёт [широта, долгота]
const AREA = [[43.199, 76.928], [43.233, 76.976]]
// Leaflet 1.9 иногда завершает анимацию зума уже после удаления карты; пропускаем такой вызов
if (window.L) { const z = L.Map.prototype._onZoomTransitionEnd; L.Map.prototype._onZoomTransitionEnd = function () { if (this._mapPane) z.call(this) } }

function osmMap(box, o = {}) {
  if (!window.L) { box.innerHTML = `<div class="nomap"><p>Карта не загрузилась. Проверьте интернет и обновите страницу.</p></div>`; return null }
  const m = L.map(box, { renderer: L.svg({ padding: 1.5 }), zoomControl: false, scrollWheelZoom: false, minZoom: 13, maxZoom: 19, maxBounds: L.latLngBounds(AREA).pad(.6), zoomSnap: .5 })
  if (o.tiles) L.tileLayer(o.tiles, { maxZoom: 19, subdomains: "abcd", attribution: o.attr }).addTo(m)
  else L.tileLayer(OSM_TILES, { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(m)
  m.attributionControl.setPrefix(false)
  L.control.zoom({ position: o.zoomPos || "topright", zoomInTitle: "Приблизить", zoomOutTitle: "Отдалить" }).addTo(m)
  // колесо мыши включается только после клика по карте, чтобы не мешать листать страницу
  if (o.wheel) m.scrollWheelZoom.enable()
  else { m.on("click focus", () => m.scrollWheelZoom.enable()); m.on("mouseout blur", () => m.scrollWheelZoom.disable()) }
  m.fitBounds(PLACES.map(LL), { padding: [o.pad ?? 60, o.pad ?? 60] })
  m.safeSize = () => { try { if (box.isConnected && m._mapPane) m.invalidateSize() } catch (e) {} }
  const ro = new ResizeObserver(() => m.safeSize()); ro.observe(box); m.on("unload", () => ro.disconnect())
  // мелкие подписи прячутся на дальнем масштабе, чтобы не налезали друг на друга
  const lz = () => box.classList.toggle("lowz", m.getZoom() < 16); m.on("zoomend", lz); lz()
  return m
}

const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c

// фото места: первый снимок из архива про это место
function placePic(p) { const it = ARCH.find(x => x.about.includes(p.id) && x.thumb && x.about[0] === p.id) || ARCH.find(x => x.about.includes(p.id) && x.thumb); return it ? it.thumb : null }

// ---------- выбор места в форме ----------
function placePicker(box, chipsBox, state, onChange) {
  const map = osmMap(box, { pad: 30 }), mk = new Map()
  let fresh = null
  function draw() {
    chipsBox.innerHTML = PLACES.map(p => `<button type="button" class="chip" data-id="${p.id}" aria-pressed="${state.about.includes(p.id)}">${p.name}</button>`).join("")
      + (state.newll ? `<span class="chip" aria-pressed="true" style="background:#000;border-color:#000;color:#fff">Новое место</span>` : "")
    $$(".chip[data-id]", chipsBox).forEach(c => c.onclick = () => toggle(c.dataset.id))
    mk.forEach((m, id) => m.getElement()?.classList.toggle("on", state.about.includes(id)))
  }
  function toggle(id) { state.about = state.about.includes(id) ? state.about.filter(x => x !== id) : state.about.concat(id); draw(); onChange() }
  function setFresh(ll) {
    state.newll = ll
    if (!map) return
    if (!fresh) { fresh = L.marker(ll, { draggable: true, icon: L.divIcon({ className: "pmk-w", html: `<span class="pmk new" style="--s:22px"><b>+</b></span><span class="pml">Новое место</span>`, iconSize: [0, 0] }), title: "Новое место" }).addTo(map); fresh.on("dragend", () => { const g = fresh.getLatLng(); state.newll = [+g.lat.toFixed(5), +g.lng.toFixed(5)]; onChange() }); fresh.on("click", () => { map.removeLayer(fresh); fresh = null; state.newll = null; draw(); onChange() }) }
    else fresh.setLatLng(ll)
  }
  if (map) {
    PLACES.forEach(p => { const m = L.marker(LL(p), { icon: L.divIcon({ className: "pmk-w", html: `<span class="pmk" style="--s:18px"><b></b></span><span class="pml">${esc(p.name)}</span>`, iconSize: [0, 0] }), title: p.name, keyboard: true }).addTo(map); m.on("click", () => toggle(p.id)); mk.set(p.id, m) })
    map.on("click", e => { setFresh([+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)]); draw(); onChange() })
    if (state.newll) setFresh(state.newll)
    setTimeout(() => map.safeSize(), 350)
  }
  draw()
}

// ---------- «где снято»: маленькие карты на страницах без своей карты ----------
const CAM = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13.2" r="3.3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`
const camIcon = (c = "#000", big) => L.divIcon({ className: "cam-w", html: `<span class="cam${big ? " big" : ""}" style="--c:${c}">${CAM}</span>`, iconSize: [0, 0] })
const LLs = ll => [ll[1], ll[0]]
// одна точка съёмки
function shotMap(box, ll, label) {
  const m = osmMap(box, { pad: 20 }); if (!m) return null
  m.setView(LLs(ll), 17); m.setMinZoom(13)
  L.marker(LLs(ll), { icon: camIcon("#000", true), title: label || "Где снято", keyboard: false }).addTo(m)
  setTimeout(() => m.safeSize(), 350)
  return m
}
// несколько точек: [{ id, ll, label, c }]; onPick(id) по клику
function shotsMap(box, onPick) {
  const m = osmMap(box, { pad: 30 }); if (!m) return null
  const g = L.layerGroup().addTo(m), mk = new Map()
  return {
    map: m,
    set(pts, fit = true) {
      g.clearLayers(); mk.clear()
      pts = pts.filter(p => p.ll)
      pts.forEach(p => { const x = L.marker(LLs(p.ll), { icon: camIcon(p.c), title: p.label, keyboard: true, riseOnHover: true }).addTo(g); x.bindTooltip(esc(p.label), { direction: "top", offset: [0, -14], className: "camtip" }); x.on("click", () => onPick && onPick(p.id)); x.on("keypress", e => { if (e.originalEvent.key === "Enter") onPick && onPick(p.id) }); mk.set(p.id, x) })
      if (fit && pts.length) m.fitBounds(pts.map(p => LLs(p.ll)), { padding: [40, 40], maxZoom: 17 })
    },
    hl(id, on) { const x = mk.get(id); if (!x) return; x.getElement()?.classList.toggle("hov", on); on ? x.openTooltip() : x.closeTooltip() },
    dim(ids) { mk.forEach((x, id) => x.getElement()?.classList.toggle("off", !ids.has(id))) },
  }
}
const shotBlock = (id, ll) => `<h3 class="sh">Где снято</h3><div class="shotw"><div class="shotmap" id="${id}"></div><p class="small muted">${IC.pin.replace('class="icon"', 'class="icon" style="width:15px;height:15px;vertical-align:-3px"')} Рядом с местом «${nearPlace(ll).name}»</p></div>`
