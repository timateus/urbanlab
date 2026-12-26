// Районы на карте. Страница карты одна (js/pages/mock.js), данные берёт отсюда по имени района.
// Чтобы добавить ещё район: допишите запись в DISTRICTS, страницу в PAGES и имя в worker/src/index.js.
let DIST = "gigant"

// ---------- Компот ----------
// Официально такого района нет, границы у источников расходятся. Факты пересказаны, у каждого места есть ссылки.
// Координаты и старые имена улиц: © участники OpenStreetMap (ODbL).
const K_SRC = {
  tengri: ["Tengri Guide, 2023", "https://tengrinews.kz/guideviews/kompot-vospominaniya-ob-odnoetajnom-almatyi-513985/"],
  we: ["WEproject, 2020", "https://www.weproject.media/articles/detail/kompot-unikalnyy-rayon-almaty-s-kotorogo-nachinalsya-gorod/"],
  bes: ["BES.media, июнь 2026", "https://bes.media/news/kompot-pod-snos-almatintsi-nadeyutsya-otstoyat-svoi-uchastki/"],
  home: ["Tengri Home, июнь 2026", "https://tengrinews.kz/home-news/snos-legendarnogo-kompota-almatyi-jiteli-protiv-chto-novom-601705/"],
  osm: ["OpenStreetMap", "https://www.openstreetmap.org/#map=16/43.2475/76.9655"],
}
const K_ERAS = [{ y: "XIX век" }, { y: "1940-50-е" }, { y: "2000-е" }, { y: "2026" }]
const K_PLACES = [
  { id: "k-kompot", ll: [76.9662, 43.2462], kind: "Район", names: { 1: "Компот" }, src: ["tengri", "bes", "home"],
    text: "Неофициальное имя кварталов между двумя реками. Оно сложилось из фруктовых улиц бывшего дачного массива: Яблочной, Вишнёвой и Грушевой.",
    hist: { 1: "Дачную землю застраивают частными домами.", 3: "Идёт спор о новом генплане: жители боятся сноса частных домов. Акимат отвечает, что изымать участки не планирует, а обновление возможно по договору с владельцами. Данные на июнь 2026 года." } },
  { id: "k-kasteev", ll: [76.96053, 43.24728], kind: "Музей", names: { 1: "Дом Абылхана Кастеева", 2: "Дом-музей Кастеева" }, src: ["tengri", "we"],
    text: "Дом художника Абылхана Кастеева на улице Бекхожина, 6а. Внутри сохранили обстановку: гостиную, спальни и мастерскую.",
    hist: { 1: "Семья художника живёт здесь с 1958 года.", 2: "С 2004 года в доме музей." } },
  { id: "k-pugasov", ll: [76.96295, 43.25419], kind: "Дом", names: { 0: "Дом купца Пугасова" }, src: ["tengri"],
    text: "Дом купца Никиты Пугасова на Богенбай батыра, 70.",
    hist: { 0: "Дом принадлежит купцу. После революции его отберут, в нём будут разные учреждения, в том числе школа.", 3: "Дом поделён на три квартиры." } },
  { id: "k-most", ll: [76.96138, 43.25316], kind: "Мост", names: { 3: "Пугасов мост" }, src: ["tengri", "osm"],
    text: "Пешеходный мост через Малую Алматинку. Народное имя досталось ему от купца, чей дом стоит рядом. Точка примерная: отмечен ближайший к дому мост." },
  { id: "k-dub", ll: [76.96307, 43.25275], kind: "Дерево", names: { 0: "Старый дуб" }, src: ["tengri", "we", "osm"],
    text: "Дуб у перекрёстка Зверева и Шевцовой, на территории детского сада. Его называют самым большим и самым старым в городе. Ствол около трёх метров в диаметре. О возрасте источники спорят: от 180 до 300 лет." },
  { id: "k-grush", ll: [76.96285, 43.25], kind: "Улица", names: { 1: "Улица Грушевая", 3: "Улица Максима Зверева" }, src: ["tengri", "osm"],
    text: "Одна из трёх улиц, давших имя району. Теперь она названа в честь Максима Зверева, натуралиста и писателя.",
    hist: { 1: "Зверев живёт здесь с 1944 года." } },
  { id: "k-vish", ll: [76.96475, 43.2496], kind: "Улица", names: { 1: "Улица Вишнёвая", 3: "Улица Сарсена Аманжолова" }, src: ["tengri", "we", "osm"],
    text: "Вторая фруктовая улица. Носит имя лингвиста Сарсена Аманжолова, который на ней жил. В OpenStreetMap у части улицы другое старое имя, Школьная: это стоит уточнить у жителей." },
  { id: "k-yab", ll: [76.97135, 43.2492], kind: "Улица", names: { 1: "Улица Яблочная", 3: "Улица Алма" }, src: ["osm"],
    text: "Третья фруктовая улица. По данным OpenStreetMap, Яблочная теперь разделена на улицы Алма и Диваева. «Алма» по-казахски и значит «яблоко»." },
  { id: "k-zhar", ll: [76.96875, 43.2455], kind: "Река", names: { 1: "Речка Казачка", 3: "Река Жарбулак" }, src: ["we", "osm"],
    text: "Восточный край района. В OpenStreetMap прежнее имя Жарбулака записано как Казачка." },
  { id: "k-shashlyk", ll: [76.96265, 43.25395], kind: "Кафе", names: { 3: "Шашлычная на Кирова" }, src: ["tengri", "osm"],
    text: "Улица давно носит имя Богенбай батыра, а шашлычная помнит прежнее: Кирова." },
  { id: "k-china", ll: [76.96254, 43.24263], kind: "Консульство", names: { 3: "Генконсульство КНР" }, src: ["we", "osm"],
    text: "Генеральное консульство Китая у Снайперского переулка, на улице Байтасова." },
  { id: "k-school", ll: [76.96707, 43.2541], kind: "Школа", names: { 3: "Школа № 29" }, src: ["osm"],
    text: "Школа на Богенбай батыра, 42. Историй о ней у нас пока нет. Если вы здесь учились, пришлите фото или запись." },
]
const K_STREETS = [["grush", "Грушевая, сейчас Зверева", "#00A95C"], ["vish", "Вишнёвая, сейчас Аманжолова", "#E4202C"], ["yab1", "Яблочная, сейчас Алма", "#FF6C2F"], ["yab2", "Яблочная, сейчас Диваева", "#FF6C2F"]]

const DISTRICTS = {
  gigant: { name: "Горный Гигант", route: "", center: [43.216, 76.952], on: ["ugc", "places", "interviews", "voices", "sounds"],
    ERAS, AREA, MOCK_LAYERS, MOCK_POINTS, MOCK_BORDERS, MOCK_ROUTES, MOCK_AREAS, PLACE_TEXT, PLACE_HIST, STREETS_NAMED: [],
    fit: KML_POINTS.filter(q => q.k !== "lynch").map(q => [q.ll[1], q.ll[0]]) },
  kompot: { name: "Компот", route: "kompot", center: [43.247, 76.965], on: ["ugc", "places", "streets", "borders"],
    ERAS: K_ERAS, AREA: [[43.236, 76.953], [43.258, 76.98]],
    MOCK_LAYERS: ["ugc", "places", "streets", "borders"].map(k => MOCK_LY[k]),
    MOCK_POINTS: K_PLACES.map(p => ({ id: "pl:" + p.id, k: "places", place: p, ll: [p.ll[1], p.ll[0]] })),
    MOCK_BORDERS: K_ERAS.map(() => ({ t: "Компот, условная граница", ll: KOMPOT_GEO.border })), MOCK_ROUTES: [], MOCK_AREAS: [],
    PLACE_TEXT: Object.fromEntries(K_PLACES.map(p => [p.id, p.text])),
    PLACE_HIST: Object.fromEntries(K_PLACES.map(p => [p.id, Object.fromEntries(Object.entries(p.hist || {}).map(([i, t]) => [i, [t, ""]]))])),
    STREETS_NAMED: K_STREETS.map(([k, t, c]) => ({ t, c, ll: KOMPOT_GEO.streets[k] })),
    fit: KOMPOT_GEO.border },
}
PAGES.kompot = v => PAGES[""](v)

// ---------- материалы с телефонов ----------
const API = "https://urbanlab-api.timateus.workers.dev"
const UGC = {
  items: [],
  set(list) {
    this.items = list
    for (const [k, d] of Object.entries(DISTRICTS)) {
      for (let i = d.MOCK_POINTS.length; i--;) if (d.MOCK_POINTS[i].k === "ugc") d.MOCK_POINTS.splice(i, 1)
      list.filter(x => x.district === k).forEach(x => d.MOCK_POINTS.push({ id: "ug:" + x.id, k: "ugc", t: x.title, ugc: x, ll: x.ll }))
    }
    dispatchEvent(new Event("ugc"))
  },
  async load() { try { const r = await fetch(API + "/api/items"); if (!r.ok) return; const list = await r.json(); this.set(list)
      // линии маршрутов лежат отдельными файлами
      const rt = list.filter(x => x.kind === "route"); if (rt.length) { await Promise.all(rt.map(x => this.path(x))); this.set(this.items) } } catch (e) { console.warn("Материалы с телефонов не загрузились", e) } },
  async path(x) { try { const g = await (await fetch(x.url)).json(), c = g.geometry.coordinates.filter(p => isFinite(p[0]) && isFinite(p[1])).map(p => [+p[1], +p[0]]); if (c.length > 1) { x.path = c; x.min = +g.properties?.minutes || 0 } } catch (e) {} },
  km: p => (p.reduce((s, q, i) => i ? s + L.latLng(p[i - 1]).distanceTo(q) : 0, 0) / 1000),
  kmText(p) { const k = this.km(p); return k < 1 ? Math.round(k * 1000) + " м" : k.toFixed(1).replace(".", ",") + " км" },
  date: x => new Date(x.takenAt || x.createdAt).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }),
}
