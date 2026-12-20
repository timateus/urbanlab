// Звук сайта: фоновая дорожка (птицы, листья, метла, дорога) играет по кругу.
// Курсор у звука на карте делает звук места громче, а фон тише. Нажатый звук глушит всё остальное.
// Кнопка в шапке выключает всё сразу. Когда вкладка скрыта, всё молчит.
const SFX = (() => {
  const BASE = .4, R = 150, R0 = 16
  const amb = new Audio(); amb.loop = true; amb.preload = "none"; amb.volume = 0
  const near = new Audio(); near.loop = true; near.preload = "none"; near.volume = 0
  let on = localStorage.getItem("gg-snd") !== "0", armed = false, hidden = document.hidden, lvl = 0, src = ""
  const own = new Set([amb, near]), tracked = new Set(), solo = new Set()
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches

  // плавно подводим громкость к цели
  const go = (a, t) => {
    const v = a.volume + (t - a.volume) * (still ? 1 : .12)
    a.volume = Math.max(0, Math.min(1, Math.abs(v - t) < .004 ? t : v))
    if (t > 0 && a.paused && a.src) a.play().catch(() => {})
    if (t === 0 && a.volume === 0 && !a.paused) a.pause()
  }
  // звук живёт только на карте
  let onMap = false
  const live = () => on && armed && onMap && !hidden && !solo.size
  const tick = () => {
    if (live() && !amb.src) amb.src = "media/ambient.m4a"
    go(amb, live() ? BASE * (1 - lvl) : 0)
    go(near, live() && src ? lvl : 0)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)

  // браузер разрешает звук только после первого действия человека
  const arm = () => { if (armed) return; armed = true; paint() }
  ;["pointerdown", "keydown", "touchstart"].forEach(e => addEventListener(e, arm, { once: true, capture: true }))

  // любой другой звук или видео на странице глушит фон и звук под курсором
  const watch = a => {
    if (own.has(a) || tracked.has(a)) return; tracked.add(a)
    a.addEventListener("play", () => { solo.add(a); paint() })
    ;["pause", "ended", "emptied"].forEach(e => a.addEventListener(e, () => { solo.delete(a); paint() }))
  }
  document.addEventListener("play", e => { if (e.target instanceof HTMLMediaElement) { watch(e.target); solo.add(e.target); paint() } }, true)
  document.addEventListener("pause", e => { solo.delete(e.target); paint() }, true)
  document.addEventListener("ended", e => { solo.delete(e.target); paint() }, true)

  const stopAll = () => {
    document.querySelectorAll("audio,video").forEach(a => own.has(a) || a.pause())
    tracked.forEach(a => a.pause()); solo.clear()
  }
  document.addEventListener("visibilitychange", () => { hidden = document.hidden; if (hidden) stopAll(); paint() })

  // кнопка в шапке
  const btn = document.createElement("button")
  btn.className = "snd"; btn.type = "button"
  btn.innerHTML = `<svg class="snd-i" viewBox="0 0 24 24" aria-hidden="true"><path class="snd-play" d="M8 5.5v13l10.5-6.5z"/><path class="snd-pause" d="M8 5v14M16 5v14"/></svg><span class="snd-w" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>`
  const paint = () => {
    const playing = live()
    btn.setAttribute("aria-pressed", on)
    btn.setAttribute("aria-label", on ? "Выключить звук" : "Включить звук")
    btn.classList.toggle("is-on", playing); box.classList.toggle("is-on", playing)
  }
  btn.onclick = () => {
    armed = true; on = !on; localStorage.setItem("gg-snd", on ? "1" : "0")
    if (!on) stopAll()
    paint()
  }
  // плеер как голосовое сообщение: кнопка и волна дорожки, волна дышит, пока играет
  const PEAKS = [0.24,0.24,0.29,0.4,0.4,0.42,0.49,0.37,0.37,0.28,0.5,0.35,0.39,0.55,0.53,0.48,0.52,0.45,0.32,0.38,0.49,0.3,0.45,0.53,0.65,0.63,0.55,0.63,0.59,0.67,0.66,0.71,0.89,0.73,0.39,0.34,0.3,0.27,0.27,0.59,0.5,0.7,0.78,1]
  const box = document.createElement("div"); box.className = "snd-box"
  box.innerHTML = `<div class="vm-w" aria-hidden="true">${PEAKS.map((h, i) => `<i style="--h:${h};--d:${(i * .137 % 1).toFixed(2)}s"></i>`).join("")}</div>`
  box.prepend(btn)
  const send = document.querySelector(".nav .send") || document.querySelector(".nav .burger")
  send.parentNode.insertBefore(box, send)
  box.hidden = true
  // на карте плеер переезжает в левую колонку, над блоком времени; на других страницах в шапке только кнопка
  const home = () => { box.classList.remove("full"); if (box.parentNode !== send.parentNode) send.parentNode.insertBefore(box, send) }
  paint()

  return {
    get on() { return on && !hidden },
    get vol() { return [+amb.volume.toFixed(2), +near.volume.toFixed(2)] },
    track: watch,
    el: btn,
    // карта открылась или закрылась: вне карты плеера нет и всё молчит
    map(v) { onMap = !!v; box.hidden = !onMap; if (!onMap) { stopAll(); src = null; lvl = 0 } paint() },
    dock(slot) { if (slot) { slot.append(box); box.classList.add("full") } else home() },
    // звук места под курсором: level от 0 (далеко) до 1 (прямо на точке)
    near(s, level) {
      if (s && s !== src) { src = s; near.src = s }
      if (!s) level = 0
      lvl = Math.max(0, Math.min(1, level))
    },
    // расстояние в пикселях → громкость
    level: d => d <= R0 ? 1 : d >= R ? 0 : Math.pow((R - d) / (R - R0), 1.6),
    R,
  }
})()
