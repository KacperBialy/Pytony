const FULL_SCALE = 3;
const LIGHT_SCALE = 1;
const RADIUS = 4;
const SPEED = 95;
const TICKS_PER_SECOND = 60;
const MAX_TICK_TURN = .2;
const TURN_RATE = SPEED / 30;
const TRUCK_TURN_FACTOR = .4;
const ARROW_LENGTH = 42;
const CHEER_MS = 2500;
const RING_MS = 3000;
const TEXTURE_SCALE = 10;
const OVERLAP = .4;
const TEAMS = [
  { name: "Czerwoni", shades: ["#ff4d4d", "#ff9d94", "#c92a3a", "#ffc9c2"] },
  { name: "Niebiescy", shades: ["#4d9dff", "#9cccff", "#2f63d6", "#cbe4ff"] },
  { name: "Zieloni", shades: ["#45d864", "#a5efb0", "#1f9a45", "#d2f7d7"] },
  { name: "Żółci", shades: ["#ffd02e", "#ffe993", "#d19a00", "#fff4c9"] },
];

const NO_TEAM = -1;
const NO_TEAM_COLOR = "#adadad";

const stars = Array.from({ length: 12 }, (_, star) => {
  const x = 12 + Math.cos(star * Math.PI / 6) * 9;
  const y = 12 + Math.sin(star * Math.PI / 6) * 9;
  const corners = Array.from({ length: 10 }, (_, corner) => {
    const radius = corner % 2 ? 1.1 : 2.7;
    return `${x + Math.sin(corner * Math.PI / 5) * radius} ${y - Math.cos(corner * Math.PI / 5) * radius}`;
  });
  return `M${corners.join("L")}z`;
}).join("");
// `stronger` says what picking it up again while still active does, for StrongerKinds in Game.cs. The others last longer.
const POWER_UPS = [
  { label: "Kebab", text: "Taranujesz linie i ściany!", stronger: "jeszcze grubszy kebab", fill: "M5.5 4h13l-.8 3.3H6.3zM6.5 8.3h11l-.9 3.3H7.4zM7.6 12.6h8.8l-.9 3.3h-7zM8.7 16.9h6.6l-1 3.1H9.7z", line: "M12 1v22", width: 1.8 },
  { label: "Pendolino", text: "Pędzisz przez wszystkie linie!", stronger: "jeszcze szybciej", fill: "M1 17V7.5h11c5.5 0 9 3.5 11 9.5zM14 9.7v3.6h5.2C17.8 11.2 16 10 14 9.7zM3.3 9.7h3v3.3h-3zM8.3 9.7h3v3.3h-3zM1 19h22v2.4H1z" },
  { label: "L4", text: "Zwolnienie lekarskie, czyli zwalniasz!", stronger: "jeszcze wolniej", glyph: "L4", size: 17 },
  { label: "800+", text: "Trzy nowe power-upy na planszy!", glyph: "800+", size: 11.5 },
  { label: "Pacman", text: "Waka waka! Pacman zjada pas planszy!", fill: "M10 12 18.2 6.3a10 10 0 1 0 0 11.4zM15.8 12a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0zM20.4 12a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0z" },
  { label: "Schengen", text: "Granice otwarte, ściany nie istnieją!", fill: stars },
  { label: "Drzemka", text: "Śpisz i nic Cię nie rusza, nawet 2 sekundy po pobudce!", glyph: "Zzz", size: 13 },
  { label: "Dresik", text: "Szybki jesteś! Pierwszą linię bierzesz z bara!", stronger: "jeszcze szybciej i kolejna linia z bara", fill: "M1.5 20 6.5 4h4L5.5 20zM8 20 13 4h4L12 20zM14.5 20 19.5 4h4L18.5 20z" },
  { label: "Babcia", text: "Z wózkiem, powoli, wszystko na boki!", fill: "M5 6h18l-2.6 9.5H8zM7.5 20.3a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0zM16 20.3a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0zM10 8.3v4.8h1.7V8.3zM13.6 8.3v4.8h1.7V8.3zM17.2 8.3v4.8h1.7V8.3z", line: "M.5 2.5h3.8L7.5 16", width: 2.4 },
  { label: "Piwo", text: "Lekko Cię buja...", stronger: "buja jeszcze mocniej", fill: "M4 8.2h12.5v14.3H4zM6.4 11v8.7h2V11zM11.6 11v8.7h2V11zM17.5 10h2.8a2.7 2.7 0 0 1 2.7 2.7v4.6a2.7 2.7 0 0 1-2.7 2.7h-2.8v-2.6h2.7v-4.8h-2.7zM2.8 5.2a3 3 0 0 1 4-2.8a4 4 0 0 1 6.8 0a3 3 0 0 1 4 2.8a2 2 0 0 1-1.4 1.9H4.2a2 2 0 0 1-1.4-1.9z" },
  { label: "Tir z naczepą", text: "Skręcasz jak na rondzie w Radomiu!", stronger: "skręca jeszcze szerzej", fill: "M.5 5h14v11.5H.5zM15.5 8.3h4.3l3.7 4.4v3.8h-8zM17.2 10v2.9h3.9L18.8 10zM2 19.3a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0zM8 19.3a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0zM17 19.3a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0z" },
  { label: "RODO", text: "Szanujemy Twoją prywatność!", stronger: "kolejne ciasteczka do zaakceptowania", fill: "M12 1.5a10.5 10.5 0 1 0 10.5 10.5a4 4 0 0 1-4.6-3.6A4.5 4.5 0 0 1 12 1.5zM6 9a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0zM7 16a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0zM13.5 15.5a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0z" },
  { label: "Nokia 3310", text: "Skręcasz tylko o 90 stopni!", fill: "M7 1h10a2 2 0 0 1 2 2v18a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2zM7.4 4v7h9.2V4zM7.4 13.3h2.3v2.1H7.4zM10.85 13.3h2.3v2.1h-2.3zM14.3 13.3h2.3v2.1h-2.3zM7.4 17.3h2.3v2.1H7.4zM10.85 17.3h2.3v2.1h-2.3zM14.3 17.3h2.3v2.1h-2.3z" },
  { label: "Blackout", text: "Ciemność! Widzisz tylko okolicę!", stronger: "jeszcze ciemniej", fill: "M8.5 10.5h7v12h-7zM12 1c2.6 3 3.3 4.5 3.3 5.7a3.3 3.3 0 0 1-6.6 0C8.7 5.5 9.4 4 12 1z" },
  { label: "Człowiek widmo", text: "Nie zostawiasz za sobą żadnej linii!", fill: "M3.5 22.5V10.5a8.5 8.5 0 0 1 17 0v12l-2.8-2.7-2.9 2.7-2.8-2.7-2.8 2.7-2.9-2.7zM7 10.5a1.9 2.3 0 1 0 3.8 0a1.9 2.3 0 1 0-3.8 0zM13.2 10.5a1.9 2.3 0 1 0 3.8 0a1.9 2.3 0 1 0-3.8 0z" },
  { label: "Anglik", text: "Ruch jak w Anglii! Lewo to prawo, prawo to lewo!", fill: "M1 8l7-6.5V6h14v4H8v4.5zM23 16l-7 6.5V18H2v-4h14V9.5z" },
  { label: "Wiertarka", text: "Niedziela, 7 rano, a sąsiad wierci!", stronger: "trzęsie jeszcze mocniej", fill: "M1 4h13.5v8.5H11L12 22H5.5L4.5 12.5H1zM15.5 5.7h3v5h-3zM19 7.3h4.5v1.8H19z" },
  { label: "Paśnik", text: "Tuczysz się! Gruba linia, ciasne przejścia!", stronger: "jeszcze grubiej", fill: "M3 13.5a9 9 0 1 0 18 0a9 9 0 1 0-18 0zM3 2 9.3 3.2 3.2 8.6zM21 2 14.7 3.2 20.8 8.6zM7.3 11a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0zM14.3 11a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0zM7.8 16.2a4.2 3 0 1 0 8.4 0a4.2 3 0 1 0-8.4 0zM9.4 16.2a1 1.3 0 1 0 2 0a1 1.3 0 1 0-2 0zM12.6 16.2a1 1.3 0 1 0 2 0a1 1.3 0 1 0-2 0z" },
  { label: "Snap Thanosa", text: "Losowa połowa graczy rozsypuje się w pył!", fill: "M11 3.5V20.5A8.5 8.5 0 0 1 11 3.5zM12 4h3.4v3.4H12zM12 8.6h3.4V12H12zM12 13.2h3.4v3.4H12zM12 17.8h2.6v2.6H12zM16.6 6h2.6v2.6h-2.6zM16.8 11h2.6v2.6h-2.6zM16.4 15.8h2.4v2.4h-2.4zM20.4 3h2v2h-2zM21 8.4h1.8v1.8H21zM20.6 14.2h1.8V16h-1.8z" },
  { label: "Baba z Radomia", text: "Chytra baba wyniosła wszystkie szlaczki drużyny!", fill: "M3 9h18l-1.6 13.5H4.6z", line: "M7.5 10V6.5a4.5 4.5 0 0 1 9 0V10", width: 2.2 },
  { label: "Teleportacja", text: "Za 3 sekundy wszyscy zamieniają się miejscami!", startText: "Przez 2 sekundy nic Cię nie zabije!", fill: "M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0zM6.6 12a5.4 5.4 0 1 0 10.8 0a5.4 5.4 0 1 0-10.8 0zM10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0z", line: "M12 4H18.5M17.7 6.3 22.3 10.9M20 12V18.5M17.7 17.7 13.1 22.3M12 20H5.5M6.3 17.7 1.7 13.1M4 12V5.5M6.3 6.3 10.9 1.7", width: 1.6 },
  { label: "Captcha", text: "Udowodnij, że nie jesteś wężem!", stronger: "kolejna captcha do rozwiązania", line: "M20 12v8.5H3.5V4H15M8 11l4 4.5L22 4", width: 2.8 },
  { label: "Pies ogrodnika", text: "Sam nie zje i Tobie power-upa nie da!", fill: "M5.6 3.5C2 3 .6 6.5.8 11c.1 3.2 1 5.5 2.5 5.5s2-2.5 2-5.5zM18.4 3.5C22 3 23.4 6.5 23.2 11c-.1 3.2-1 5.5-2.5 5.5s-2-2.5-2-5.5zM7.2 3h9.6c.8 3 1.1 6.5 1.1 10 0 5.5-2.2 9.5-5.9 9.5S6.1 18.5 6.1 13c0-3.5.3-7 1.1-10zM8 9.5a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0zM13.2 9.5a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0zM9.4 15.5a2.6 1.8 0 1 0 5.2 0a2.6 1.8 0 1 0-5.2 0z" },
  { label: "Urwany kabel", text: "Urwiesz mi kabel od internetu! Lagi i ping w kosmos!", stronger: "jeszcze większy ping", fill: "M5.5 1h13v9.5h-3v3h-7v-3h-3zM7.6 3v4h1.4V3zM10.1 3v4h1.4V3zM12.6 3v4H14V3zM15.1 3v4h1.4V3z", line: "M12 13v3.6M3 22.8h5c3 0 4-1 4-3.3M6.8 15.2 9 17.4M17.2 15.2 15 17.4", width: 2.2 },
  { label: "Ale urwał!", text: "Ale to było dobre! Przeciwnicy tracą kawałek linii!", fill: "M1 9.5h8l-2 2.5 2.5 2.5H1zM23 9.5h-8L17 12l-2.5 2.5H23z", line: "M12 1.5V7M7 2.5 9 7.5M17 2.5 15 7.5M12 22.5V17M7 21.5 9 16.5M17 21.5 15 16.5", width: 1.8 },
  { label: "Paweł Jumper", text: "Przeskoczysz jedną linię, ale lądowanie boli!", stronger: "przeskoczysz jeszcze jedną linię", fill: "M10.7 3.2a2.7 2.7 0 1 0 5.4 0a2.7 2.7 0 1 0-5.4 0zM1 20h22v2.6H1z", line: "M12.5 6.5 10.5 12.5 15 14.5 13 18.5M10.5 12.5 5 13.5 3 17M12.3 8 6 6.5M12.5 8 18.5 10.5 21 7.5", width: 2.3 },
  { label: "Nie będzie niczego", text: "Znikają wszystkie power-upy z planszy!", line: "M12 2.5a9.5 9.5 0 1 0 .01 0M5.3 5.3 18.7 18.7", width: 3 },
  { label: "Wiedz, że coś się dzieje", text: "Losowy efekt dla wszystkich!", fill: "M12 .5 23.8 22.5H.2zM10.6 8l.5 7.5h1.8l.5-7.5zM10.5 18.5a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0z" },
  { label: "Matka wie?", text: "Matka wie, że ćpiesz? Kolory wariują!", startText: "Kolory Ci wariują!", stronger: "kolory wariują jeszcze szybciej", fill: "M12 4.5C6.5 4.5 2.5 8.5.5 12c2 3.5 6 7.5 11.5 7.5S21.5 15.5 23.5 12C21.5 8.5 17.5 4.5 12 4.5zM6.5 12a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0zM8.5 12a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0zM10.7 12a1.3 1.3 0 1 0 2.6 0a1.3 1.3 0 1 0-2.6 0z" },
  { label: "Uwaga, uciekać!", text: "Wszyscy przyspieszają!", stronger: "wszyscy jeszcze szybciej", fill: "M1.5 4 9.5 12 1.5 20V15L4.5 12 1.5 9zM8.5 4 16.5 12 8.5 20V15L11.5 12 8.5 9zM15.5 4 23.5 12 15.5 20V15L18.5 12 15.5 9z" },
  { label: "Wskrzeszenie", text: "Alleluja! Zmarły ziom wraca do gry!", startText: "Wracasz do gry i przez chwilę nic Cię nie zabije!", fill: "M7.4 10.8a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0-9.2 0zM6.6 12.2C3.5 8.4 1.6 8 .3 8.4c.2 5.6 2.6 9.6 7.9 10.6zM17.4 12.2C20.5 8.4 22.4 8 23.7 8.4c-.2 5.6-2.6 9.6-7.9 10.6zM8.5 16.5h7l1.8 6H6.7z", line: "M7.5 3.2a4.5 1.7 0 1 0 9 0a4.5 1.7 0 1 0-9 0z", width: 1.5 },
  { label: "Solówka", text: "Każdy dostaje przeciwnika! Walka za 3 sekundy!", fill: "M3.7 2.5h1.4a1.7 1.7 0 0 1 1.7 1.7v7H2v-7a1.7 1.7 0 0 1 1.7-1.7zM9.1 1.5h1.4a1.7 1.7 0 0 1 1.7 1.7v8H7.4v-8a1.7 1.7 0 0 1 1.7-1.7zM14.5 1.5h1.4a1.7 1.7 0 0 1 1.7 1.7v8h-4.8v-8a1.7 1.7 0 0 1 1.7-1.7zM19.9 2.5h.6a1.7 1.7 0 0 1 1.7 1.7v7h-4v-7a1.7 1.7 0 0 1 1.7-1.7zM2 12h11.2a2.3 2.3 0 0 1 0 4.6H4.6A2.6 2.6 0 0 1 2 14zM16.3 12h5.9v2.6a5 5 0 0 1-3.2 4.6v3.6H6v-5.4h7.4a3.1 3.1 0 0 0 2.9-5.4z" },
];
const stackText = kind => POWER_UPS[kind].stronger ?? "działa dłużej";
const CHILD_BENEFIT_KIND = 3;
const PIG_KIND = 17;
const SNAP_KIND = 18;
const RADOM_LADY_KIND = 19;
const TELEPORT_KIND = 20;
const DOG_KIND = 22;
const CUT_CABLE_KIND = 23;
const RIP_KIND = 24;
const JUMPER_KIND = 25;
const NOTHING_KIND = 26;
const HAPPENING_KIND = 27;
const TRIP_KIND = 28;
const RUN_AWAY_KIND = 29;
const DUEL_KIND = 31;
// These have no timed effect of their own to announce, so everyone is told when they are picked up.
const ANNOUNCED_KINDS = [SNAP_KIND, RADOM_LADY_KIND, TELEPORT_KIND, RIP_KIND, NOTHING_KIND, HAPPENING_KIND, DUEL_KIND];
const RESURRECTION_KIND = 30;
const PICKUP_SOUNDS = {
  0: "kebab",
  2: "sickLeave",
  [CHILD_BENEFIT_KIND]: "childBenefit",
  4: "janitor",
  6: "nap",
  7: "tracksuit",
  10: "truck",
  11: "cookieBanner",
  13: "blackout",
  14: "ghostMan",
  15: "leftHandTraffic",
  [PIG_KIND]: "pig",
  [SNAP_KIND]: "snap",
  [RADOM_LADY_KIND]: "radomLady",
  21: "captcha",
  [DOG_KIND]: "dogInTheManger",
  [CUT_CABLE_KIND]: "cutCable",
  [RIP_KIND]: "rip",
  [JUMPER_KIND]: "jumper",
  [NOTHING_KIND]: "nothing",
  [HAPPENING_KIND]: "happening",
  [TRIP_KIND]: "trip",
  [RUN_AWAY_KIND]: "runAway",
  [RESURRECTION_KIND]: "resurrection",
};
const GOOD_KINDS = [0, 1, 2, CHILD_BENEFIT_KIND, 4, 5, 6, 7, 8, RADOM_LADY_KIND, JUMPER_KIND, RESURRECTION_KIND];
const NEUTRAL_KINDS = [SNAP_KIND, TELEPORT_KIND, NOTHING_KIND, HAPPENING_KIND, RUN_AWAY_KIND, DUEL_KIND];
const categoryOf = kind => NEUTRAL_KINDS.includes(kind) ? "neutral" : GOOD_KINDS.includes(kind) ? "good" : "bad";
const SHAPES = {
  good: "M-20 0a20 20 0 1 0 40 0a20 20 0 1 0-40 0z",
  bad: "M-8.3-20H8.3L20-8.3V8.3L8.3 20H-8.3L-20 8.3V-8.3z",
  neutral: "M-18-18h36v36h-36z",
};
const SIDE_COLORS = { good: "#1f9a45", bad: "#d3122a", neutral: "#7b52c9" };
const iconPaths = POWER_UPS.map(({ fill, line }) => ({ fill: new Path2D(fill), line: new Path2D(line) }));
const shapePaths = { good: new Path2D(SHAPES.good), bad: new Path2D(SHAPES.bad), neutral: new Path2D(SHAPES.neutral) };
const KEBAB = 1 << 0;
const PENDOLINO = 1 << 1;
const TAIL_LENGTH = 48;
const SCHENGEN = 1 << 5;
const NAP = 1 << 6;
const TRACKSUIT = 1 << 7;
const GRANNY = 1 << 8;
const BEER = 1 << 9;
const TRUCK = 1 << 10;
const COOKIES = 1 << 11;
const NOKIA = 1 << 12;
const BLACKOUT = 1 << 13;
const LEFT_HAND_TRAFFIC = 1 << 15;
const DRILL = 1 << 16;
const CAPTCHA = 1 << 21;
const CUT_CABLE = 1 << CUT_CABLE_KIND;
const FREEZE_MS = [200, 300, 400];
const TRIP = 1 << TRIP_KIND;
const AIRBORNE_SCALE = 1.7;
const TRIP_SECONDS = [3, 2, 1.4];
const RESURRECTION = 1 << RESURRECTION_KIND;
const IGNORES_WALLS = KEBAB | SCHENGEN | NAP | RESURRECTION | 1 << TELEPORT_KIND;
const TELEPORT_DELAY_MS = 3000;
const CAPTCHA_KINDS = [0, 1, 9, 10, 12, 16];
const MOP_HEIGHT = 100;
const MOP_STEP = 8;
const PILE_RADIUS = 3;
const BOX_WALL = 4;
const WIPE_MARGIN = 3;
const DARKNESS_RADIUS = [130, 105, 85];

const $ = id => document.getElementById(id);
const trails = $("trails").getContext("2d");
const heads = $("heads").getContext("2d");
let lightMode = localStorage.light === "1";

function resizeCanvases() {
  const scale = lightMode ? LIGHT_SCALE : FULL_SCALE;
  for (const context of [trails, heads]) {
    const { canvas } = context;
    const copy = new OffscreenCanvas(canvas.width, canvas.height);
    copy.getContext("2d").drawImage(canvas, 0, 0);
    canvas.width = 1200 * scale;
    canvas.height = 800 * scale;
    context.scale(scale, scale);
    context.drawImage(copy, 0, 0, 1200, 800);
    context.lineCap = "round";
    context.lineWidth = RADIUS * 2;
  }
}

let state = null;
let myId = 0;
let countdownEnd = 0;
let lastTickAt = 0;
let powerUps = [];
let mops = [];
let cheerTimer = 0;
let lastCountdown = 0;
let ringUntil = 0;
let teleportMs = 0;
let boxes = [];
let duelMs = 0;
let duelStartsMs = 0;
let frozenUntil = 0;
let nextFreezeAt = 0;
let jumping = [];
let hurt = [];
let lobbyTab = "game";
const positions = new Map();
const dusted = new Set();

const token = sessionStorage.token ??= Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
$("name").value = localStorage.name ?? "";

const connection = new signalR.HubConnectionBuilder()
  .withUrl("/hub", { transport: signalR.HttpTransportType.WebSockets, skipNegotiation: true })
  .withAutomaticReconnect({ nextRetryDelayInMilliseconds: () => 1000 })
  .configureLogging(signalR.LogLevel.Warning)
  .build();

connection.on("state", next => {
  const receivedAt = performance.now();
  playback.addEvent(() => {
    const cheer = pickCheer(state, next, myId);
    const sound = pickSound(state, next);
    state = next;
    if (cheer) showCheer(cheer);
    if (sound) playSound(sound);
    countdownEnd = receivedAt + next.startsInMs;
    render();
  });
});

connection.on("round", ({ start, history }) => {
  playback.reset();
  prediction.stop();
  ringUntil = 0;
  trails.clearRect(0, 0, 1200, 800);
  positions.clear();
  dusted.clear();
  dust.clear();
  rips.clear();
  jumping = hurt = [];
  portals.clear();
  heaven.clear();
  teleportMs = 0;
  boxes = [];
  duelStartsMs = 0;
  mops = [];
  for (const move of start) moveTo(...move);
  for (const tick of history) applyTick(tick);
});

connection.on("powerUps", (next, picked = []) => playback.addEvent(() => {
  for (const kind of picked) {
    if (state?.phase === "Playing") playPickup(kind);
    if (ANNOUNCED_KINDS.includes(kind) && ["Playing", "RoundEnd"].includes(state?.phase)) {
      const { label, text } = POWER_UPS[kind];
      showCheer(`${exclaim(label)} ${text}`);
    }
  }
  powerUps = next;
}));

// Teleportacja beeps through its countdown, and both this and Solówka get their own sound once everyone jumps.
function playPickup(kind) {
  if ([TELEPORT_KIND, DUEL_KIND].includes(kind)) return;
  playSound(PICKUP_SOUNDS[kind] ?? (categoryOf(kind) === "good" ? "goodPowerUp" : "badPowerUp"));
}

connection.on("tick", tick => {
  if (!state) return;
  playback.addTick(performance.now(), shownAt => {
    lastTickAt = shownAt;
    const before = positions.get(myId)?.effects ?? 0;
    const levelsBefore = positions.get(myId)?.levels ?? {};
    const secondsBefore = teleportSeconds();
    const duelSecondsBefore = duelSeconds();
    const wasHurt = hurt.includes(myId);
    applyTick(tick, shownAt);
    for (const [id, sentAt] of tick.steered) if (id === myId) prediction.acknowledge(sentAt, shownAt);
    if (teleportSeconds() && teleportSeconds() !== secondsBefore) playSound("countdown");
    if (duelSeconds() !== duelSecondsBefore) playSound(duelSeconds() ? "countdown" : "start");
    if (tick.portals?.length > 0) {
      playSound("teleport");
      ringUntil = shownAt + RING_MS;
    }
    for (const id of tick.revived ?? []) {
      if (id === myId) ringUntil = shownAt + RING_MS;
      else showCheer(`Alleluja! ${state.players.find(p => p.id === id)?.name} wraca do gry!`);
    }
    announceEffects(before, positions.get(myId)?.effects ?? 0, tick.happened);
    announceStacks(levelsBefore, positions.get(myId)?.levels ?? {});
    if (hurt.includes(myId) && !wasHurt) showCheer("Auć! Lądowanie boli!");
  });
});

const teleportSeconds = () => Math.ceil(teleportMs / 1000);
const duelSeconds = () => Math.ceil(duelStartsMs / 1000);

function applyTick({ moves, holes, piles, mops: mopped, wiped, dusted: victims, teleportMs: msToTeleport = 0, portals: opened = [], ripped = [], jumping: inAir = [], hurt: landed = [], revived = [], cleared, ...tick }, shownAt) {
  ({ boxes, duelMs, duelStartsMs } = tick);
  if (cleared) {
    trails.clearRect(0, 0, 1200, 800);
    for (const { id, alive } of state.players) if (!alive) dusted.add(id);
  }
  jumping = inAir;
  hurt = landed;
  teleportMs = msToTeleport;
  if (shownAt) portals.open(opened.map(place => place.map(tenths => tenths / 10)), shownAt);
  if (victims.length > 0 && shownAt) turnToDust(moves.filter(([id]) => victims.includes(id)), wiped, shownAt);
  for (const id of victims) dusted.add(id);
  for (const spans of ripped) rips.tear(trails, spans, shownAt);
  for (const [x, y, length] of wiped) trails.clearRect(x - WIPE_MARGIN, y - WIPE_MARGIN, length + WIPE_MARGIN * 2, 1 + WIPE_MARGIN * 2);
  for (const [x, y] of mopped) trails.clearRect(x, y - MOP_HEIGHT / 2, MOP_STEP, MOP_HEIGHT);
  mops = mopped;
  for (const [x, y, radius] of holes) eraseDot(x / 10, y / 10, radius);
  for (const [x, y, id, angle] of piles) paintPile(x / 10, y / 10, id, angle / 1000);
  for (const move of moves) moveTo(...move);
  for (const id of revived) {
    dusted.delete(id);
    const { x, y } = positions.get(id);
    if (shownAt) heaven.open(id, x, y, shownAt);
  }
}

function turnToDust(moves, wiped, now) {
  const victims = moves.map(([id, x, y, , angle, radius]) => ({
    x: x / 100,
    y: y / 100,
    radius: (radius + 1) * 1.12,
    draw: (context, atX, atY) => drawHead(context, headColors(id), atX, atY, angle / 1000, radius + 1),
  }));
  dust.scatter(trails.canvas, wiped, victims, now, lightMode);
}

function eraseDot(x, y, radius) {
  trails.globalCompositeOperation = "destination-out";
  trails.beginPath();
  trails.arc(x, y, radius, 0, Math.PI * 2);
  trails.fill();
  trails.globalCompositeOperation = "source-over";
}

connection.onreconnecting(() => { $("message").textContent = "Łączę ponownie…"; });
connection.onreconnected(() => {
  $("message").textContent = "";
  if (sessionStorage.joined) join();
});

const activeKinds = effects => [...POWER_UPS.keys()].filter(kind => kind !== DUEL_KIND && effects & 1 << kind);

function moveTo(id, x, y, drawing, angle, radius = RADIUS, speed = SPEED, effects = 0, ...details) {
  const active = activeKinds(effects);
  const percentsLeft = details.slice(0, active.length);
  const levels = Object.fromEntries(active.map((kind, i) => [1 << kind, details[active.length + i] ?? 1]));
  const next = { x: x / 100, y: y / 100, angle: angle / 1000, turnRate: 0, drawing, radius, speed, effects, percentsLeft, levels, travelled: 0, tail: [] };
  const previous = positions.get(id);
  if (previous) {
    next.travelled = previous.travelled + Math.hypot(next.x - previous.x, next.y - previous.y);
    const turned = next.angle - previous.angle;
    if (Math.abs(turned) < MAX_TICK_TURN) next.turnRate = turned * TICKS_PER_SECOND;
  }
  if (previous && !drawing && effects & KEBAB) eraseTrail(previous, next, radius);
  if (effects & NAP && speed === 0 && !drawing) eraseDot(next.x, next.y, radius);
  if (previous && effects & PENDOLINO) next.tail = [...previous.tail, previous].slice(-TAIL_LENGTH).map(point => ({ ...point, tail: [] }));
  if (previous && drawing) paintTrail(trails, trailTexture(id, effects), previous, next, radius, next.travelled, true);
  positions.set(id, next);
}

function eraseTrail(from, to, radius) {
  if (Math.hypot(to.x - from.x, to.y - from.y) > 50) return;
  trails.globalCompositeOperation = "destination-out";
  trails.lineCap = "butt";
  trails.lineWidth = radius * 2;
  trails.beginPath();
  trails.moveTo(from.x, from.y);
  trails.lineTo(to.x, to.y);
  trails.stroke();
  trails.beginPath();
  trails.arc(to.x, to.y, radius, to.angle - Math.PI / 2, to.angle + Math.PI / 2);
  trails.fill();
  trails.globalCompositeOperation = "source-over";
}

const exclaim = label => /[!?]$/.test(label) ? label : `${label}!`;

function announceEffects(before, after, happened) {
  const started = POWER_UPS.find((_, kind) => after & ~before & 1 << kind);
  if (started) {
    const cause = happened ? "Wiedz, że coś się dzieje… " : "";
    showCheer(`${cause}${exclaim(started.label)} ${started.startText ?? started.text}`);
  }
  if (after & ~before & COOKIES) showCookies();
  if (after & ~before & CAPTCHA) newCaptcha("");
  playEffectSounds(after & ~before);
}

function playEffectSounds(effects) {
  if (effects & SCHENGEN) playSound("schengen");
  if (effects & PENDOLINO) playSound("pendolino");
  if (effects & GRANNY) playSound("granny");
  if (effects & NOKIA) playSound("nokia");
  if (effects & BEER) playSound("beer");
  if (effects & DRILL) playSound("drill");
}

function announceStacks(before, after) {
  const stacked = Object.keys(after).map(Number).filter(effect => after[effect] > before[effect]);
  if (stacked.length === 0) return;
  const kind = [...POWER_UPS.keys()].find(kind => 1 << kind === stacked[0]);
  showCheer(`${POWER_UPS[kind].label} ×${after[stacked[0]]}: ${stackText(kind)}!`);
  playEffectSounds(stacked.reduce((effects, effect) => effects | effect, 0));
}

function pickSound(previous, next) {
  if (!previous || previous.phase === next.phase && previous.round !== next.round) return null;
  if (next.phase === "Lobby") return previous.phase === "RoundEnd" && next.banner ? "gameEnd" : null;

  if (next.phase === "Playing" && previous.phase === "Countdown") return "start";
  if (previous.phase !== "Playing") return null;

  if (next.phase === "RoundEnd") return "roundEnd";

  const crashed = next.players.filter(p => !p.alive && previous.players.find(q => q.id === p.id)?.alive);
  if (crashed.length === 0) return null;
  return crashed.some(p => p.id === myId) ? "myCrash" : "crash";
}

function showCheer(text) {
  clearTimeout(cheerTimer);
  $("cheer").textContent = text;
  cheerTimer = setTimeout(() => { $("cheer").textContent = ""; }, CHEER_MS);
}

function skinOf(id) {
  return SKINS[state.players.find(p => p.id === id)?.skin ?? id - 1];
}

function teamColor(id) {
  const { team = 0 } = state.players.find(p => p.id === id) ?? {};
  return team === NO_TEAM ? NO_TEAM_COLOR : TEAMS[team].shades[0];
}

function textureOf(skin, id) {
  return state.teamMode ? SKINS.withEdges(skin, teamColor(id)) : skin.texture;
}

function headColors(id) {
  const { colors } = skinOf(id);
  return state.teamMode ? [colors[0], teamColor(id)] : colors;
}

function trailTexture(id, effects) {
  if (effects & TRACKSUIT) return SKINS.plain(colorOf(id), true);
  return textureOf(skinOf(id), id);
}

function paintTrail(context, texture, from, to, radius, travelled, capped) {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (length === 0) return;

  context.save();
  context.translate(from.x, from.y);
  context.rotate(Math.atan2(to.y - from.y, to.x - from.x));
  const start = Math.max(0, travelled - length) * TEXTURE_SCALE % TEXTURE_LENGTH;
  for (let done = 0; done < length;) {
    const at = (start + done * TEXTURE_SCALE) % TEXTURE_LENGTH;
    const part = Math.min(length - done, (TEXTURE_LENGTH - at) / TEXTURE_SCALE);
    if (part < .01) break;
    context.drawImage(texture, at, 0, part * TEXTURE_SCALE, TEXTURE_WIDTH, done - OVERLAP, -radius, part + OVERLAP, radius * 2);
    done += part;
  }

  if (capped) {
    context.globalCompositeOperation = "destination-over";
    for (const x of [0, length]) paintDisc(context, texture, x, radius, Math.max(0, travelled - length + x - radius));
  }
  context.restore();
}

function paintDisc(context, texture, x, radius, travelled) {
  const size = radius * 2 * TEXTURE_SCALE;
  const at = Math.min(travelled * TEXTURE_SCALE % TEXTURE_LENGTH, TEXTURE_LENGTH - size);
  context.save();
  context.beginPath();
  context.arc(x, 0, radius, 0, Math.PI * 2);
  context.clip();
  context.drawImage(texture, at, 0, size, TEXTURE_WIDTH, x - radius, -radius, radius * 2, radius * 2);
  context.restore();
}

function paintPile(x, y, id, angle) {
  const along = x * Math.cos(angle) + y * Math.sin(angle);
  trails.save();
  trails.translate(x, y);
  trails.rotate(angle);
  paintDisc(trails, trailTexture(id, 0), 0, PILE_RADIUS, along + TEXTURE_LENGTH);
  trails.restore();
}

const previews = new Map();
function preview(texture, length, vertical) {
  if (!previews.has(texture)) previews.set(texture, {});
  return previews.get(texture)[length] ??= drawPreview(texture, length, vertical);
}

function drawPreview(texture, length, vertical) {
  const canvas = document.createElement("canvas");
  canvas.width = vertical ? TEXTURE_WIDTH : length;
  canvas.height = vertical ? length : TEXTURE_WIDTH;
  const context = canvas.getContext("2d");
  if (vertical) context.transform(0, 1, -1, 0, TEXTURE_WIDTH, 0);
  context.drawImage(texture, 0, 0);
  return `url(${canvas.toDataURL()})`;
}

function colorOf(id) {
  const player = state.players.find(p => p.id === id);
  if (!player || !state.teamMode) return skinOf(id).colors[0];
  if (player.team === NO_TEAM) return NO_TEAM_COLOR;
  const teammates = state.players.filter(p => p.team === player.team);
  const { shades } = TEAMS[player.team];
  return shades[teammates.indexOf(player) % shades.length];
}

async function join() {
  localStorage.name = $("name").value;
  myId = await connection.invoke("Join", token, $("name").value);
  if (myId) sessionStorage.joined = "1";
  sentTurn = 0;
  prediction.clear();
  sendTurn();
  $("join-error").textContent = myId ? "" : "Pokój jest pełny.";
  render();
}

function render() {
  const inLobby = state.phase === "Lobby";
  const isHost = myId !== 0 && state.hostId === myId;
  const me = state.players.find(p => p.id === myId);
  const allHaveTeams = state.players.every(p => p.team !== NO_TEAM);
  const teamsReady = allHaveTeams && new Set(state.players.map(p => p.team)).size > 1;

  $("join").hidden = myId !== 0;
  $("lobby").hidden = myId === 0 || !inLobby;
  renderLobbyTabs(me, teamsReady);
  $("stop").hidden = !isHost || inLobby;
  if ($("stop").hidden) $("stop-dialog").close();
  document.body.classList.toggle("in-game", !inLobby);

  $("lobby-title").textContent = state.banner || "Nowa gra";
  $("mvp").textContent = state.mvp ? `🏆 ${state.mvp}` : "";
  $("mode-solo").classList.toggle("on", !state.teamMode);
  $("mode-teams").classList.toggle("on", state.teamMode);
  $("team-picker-row").hidden = !state.teamMode || state.hostPicksTeams === undefined;
  $("host-picks").classList.toggle("on", !!state.hostPicksTeams);
  $("players-pick").classList.toggle("on", !state.hostPicksTeams);
  $("lineups").hidden = !state.teamMode || !state.hostPicksTeams || !isHost;
  if (!$("lineups").hidden) renderLineup();
  $("team-row").hidden = !state.teamMode || !$("lineups").hidden;
  $("team-count-row").hidden = !state.teamMode || state.teamCount === undefined;
  $("bots-row").hidden = state.bots === undefined;
  $("bot-level-row").hidden = !state.bots;
  $("bots-count").textContent = state.bots;
  $("bots-fewer").disabled = !isHost || state.bots === 0;
  $("bots-more").disabled = !isHost || state.bots >= state.maxBots;
  [...$("bot-level").children].forEach((button, level) => {
    button.classList.toggle("on", level === state.botLevel);
    button.disabled = !isHost;
  });
  $("power-ups-row").hidden = state.powerUps === undefined;
  $("power-ups").checked = !!state.powerUps;
  renderPowerUpChoice(isHost);
  $("legend-side").textContent = state.teamMode && state.teamCount !== undefined ? "Twoja drużyna" : "Ty";
  for (const id of ["mode-solo", "mode-teams", "host-picks", "players-pick", "power-ups", "target", "auto-target"]) $(id).disabled = !isHost;
  $("auto-target").classList.toggle("on", state.autoTarget);
  $("auto-target").setAttribute("aria-pressed", state.autoTarget);
  if (document.activeElement !== $("target")) $("target").value = state.target;
  [...$("teams").children].forEach((button, team) => {
    button.classList.toggle("on", me?.team === team);
    button.disabled = !!state.hostPicksTeams;
    button.hidden = team >= (state.teamCount ?? TEAMS.length);
  });
  for (const button of $("team-count").children) {
    button.classList.toggle("on", Number(button.textContent) === state.teamCount);
    button.disabled = !isHost;
  }
  [...$("skins").children].forEach((button, skin) => {
    const owner = state.players.find(p => p.skin === skin);
    button.classList.toggle("on", !!owner && owner === me);
    button.disabled = !!owner && owner !== me && !owner.isBot;
    if (inLobby && me) button.style.backgroundImage = preview(textureOf(SKINS[skin], myId), 320, false);
    const { name, emoji = "" } = SKINS[skin];
    button.title = owner && owner !== me ? `${name}: ${owner.name}` : name;
    if (owner && owner === me) $("skin-name").textContent = `${emoji} ${name}`;
  });

  $("start").hidden = !isHost;
  $("start").disabled = state.teamMode && !teamsReady;
  $("lobby-hint").textContent = lobbyHint(isHost, me, allHaveTeams, teamsReady);

  $("round").textContent = inLobby ? "Gracze" : `Runda ${state.round}`;
  const goal = inLobby ? state.target : pointsToWin();
  $("goal-points").textContent = goal;
  const rows = scoreRows(goal);
  $("scores").className = `${state.teamMode ? "teams" : ""} ${rows.length > 8 ? "many" : ""}`;
  $("scores").style.setProperty("--rows", Math.max(1, rows.length));
  $("scores").replaceChildren(...rows);
}

function renderLobbyTabs(me, teamsReady) {
  if (lobbyTab === "lineups" && !state.teamMode) lobbyTab = "game";
  for (const button of $("lobby-tabs").children) {
    const { tab } = button.dataset;
    button.setAttribute("aria-current", tab === lobbyTab);
    if (tab === "lineups") {
      button.hidden = !state.teamMode;
      button.classList.toggle("todo", !teamsReady);
    }
    if (tab === "skins") button.hidden = me?.skin === undefined;
  }
  for (const section of document.querySelectorAll("#lobby > section")) section.hidden = section.dataset.tab !== lobbyTab;
}

function lobbyHint(isHost, me, allHaveTeams, teamsReady) {
  if (!isHost) {
    const start = `Grę rozpocznie ${state.players.find(p => p.id === state.hostId)?.name ?? "host"}.`;
    return state.teamMode && me?.team === NO_TEAM ? `Nie masz jeszcze drużyny, przydzieli ją host. ${start}` : start;
  }
  if (!state.teamMode || teamsReady) return "";
  return allHaveTeams ? "Gracze muszą być w co najmniej dwóch drużynach." : "Każdy gracz musi mieć drużynę.";
}

// Rows are rebuilt only when the players change, so that a tap or the keyboard focus isn't lost on every state.
function renderLineup() {
  const list = $("lineup");
  const key = JSON.stringify([state.teamCount, state.players.map(p => [p.id, p.name])]);
  if (list.dataset.key !== key) {
    list.dataset.key = key;
    list.style.setProperty("--teams", state.teamCount);
    list.replaceChildren(...state.players.map(lineupRow));
  }
  state.players.forEach((player, index) => {
    for (const button of list.children[index].querySelectorAll("button")) {
      const isOn = Number(button.dataset.team) === player.team;
      button.classList.toggle("on", isOn);
      button.setAttribute("aria-pressed", isOn);
    }
  });
}

function lineupRow({ id, name }) {
  const row = document.createElement("li");
  const label = document.createElement("span");
  const buttons = document.createElement("div");
  label.textContent = name;
  buttons.className = "team-buttons";
  const none = teamButton("Bez drużyny", NO_TEAM_COLOR, () => connection.send("AssignTeam", id, NO_TEAM));
  none.className = "none";
  none.textContent = "✕";
  none.dataset.team = NO_TEAM;
  buttons.append(...TEAMS.slice(0, state.teamCount).map((team, index) => {
    const button = teamButton(team.name, team.shades[0], () => connection.send("AssignTeam", id, index));
    button.dataset.team = index;
    return button;
  }), none);
  for (const button of buttons.children) button.setAttribute("aria-label", `${name}: ${button.title}`);
  row.append(label, buttons);
  return row;
}

function teamButton(title, color, onClick) {
  const button = document.createElement("button");
  button.title = title;
  button.style.setProperty("--color", color);
  button.onclick = onClick;
  return button;
}

function renderPowerUpChoice(isHost) {
  const allowed = new Set(state.allowedPowerUps ?? POWER_UPS.keys());
  const count = `${allowed.size} z ${POWER_UPS.length}`;
  $("frequency-row").hidden = state.powerUpFrequency === undefined;
  $("frequency-row").classList.toggle("off", !state.powerUps);
  $("picker").hidden = !state.powerUps || state.allowedPowerUps === undefined;
  [...$("frequency").children].forEach((button, frequency) => {
    button.classList.toggle("on", frequency === state.powerUpFrequency);
    button.disabled = !isHost || !state.powerUps;
  });
  $("picker-count").textContent = count;
  $("picker-all").hidden = !isHost;
  $("picker-select").disabled = allowed.size === POWER_UPS.length;
  $("picker-clear").disabled = allowed.size === 0;

  for (const box of document.querySelectorAll("#picker li input")) {
    box.checked = allowed.has(Number(box.value));
    box.disabled = !isHost;
  }
  for (const group of $("picker-groups").children) {
    const boxes = [...group.querySelectorAll("li input")];
    const checked = boxes.filter(box => box.checked).length;
    const all = group.querySelector("h3 input");
    all.checked = checked === boxes.length;
    all.indeterminate = checked > 0 && checked < boxes.length;
    all.disabled = !isHost;
  }

  $("legend").hidden = !state.powerUps || allowed.size === 0;
  for (const row of document.querySelectorAll("#legend li")) row.hidden = !allowed.has(Number(row.dataset.kind));
  for (const section of $("legend").children) section.hidden = !section.querySelector("li:not([hidden])");
}

// The winner needs a lead of 2, so a close game moves the goal past the target.
function pointsToWin() {
  const scores = state.teamMode
    ? state.teamScores.filter((_, team) => state.players.some(p => p.team === team))
    : state.players.map(p => p.score);
  const [, second = 0] = scores.sort((a, b) => b - a);
  return Math.max(state.target, second + 2);
}

function scoreRows(goal) {
  const byScore = (a, b) => b.score - a.score;
  const playerRow = player => {
    const { emoji, colors } = skinOf(player.id);
    const stripe = preview(textureOf(skinOf(player.id), player.id), 280, true);
    const row = scoreRow(emoji ? `${emoji} ${player.name}` : player.name, player, goal, colorOf(player.id), colors[0], stripe);
    const isOut = state.phase !== "Lobby" && !player.alive;
    row.classList.toggle("out", isOut || !player.connected);
    row.classList.toggle("me", player.id === myId);
    if (player.id === state.hostId) row.firstChild.after(hostMark());
    return row;
  };

  if (!state.teamMode) return [...state.players].sort(byScore).map(playerRow);

  const teamRows = TEAMS
    .map((team, index) => ({ ...team, index, members: state.players.filter(p => p.team === index).sort(byScore) }))
    .filter(team => team.members.length > 0)
    .map(team => ({ ...team, score: state.teamScores[team.index], gain: state.teamGains?.[team.index] }))
    .sort(byScore)
    .flatMap(team => {
      const header = scoreRow(team.name, team, goal, team.shades[0]);
      header.className = "team";
      return [header, ...team.members.map(playerRow)];
    });

  const teamless = state.players.filter(p => p.team === NO_TEAM);
  if (teamless.length === 0) return teamRows;
  const header = scoreRow("Bez drużyny", { score: "" }, goal, NO_TEAM_COLOR);
  header.className = "team";
  return [...teamRows, header, ...teamless.map(playerRow)];
}

function scoreRow(name, { score, gain }, goal, color, barColor = color, stripe = color) {
  const row = document.createElement("li");
  row.style.setProperty("--color", color);
  row.style.setProperty("--stripe", stripe);
  row.style.setProperty("--bar", barColor);
  row.style.setProperty("--progress", `${Math.min(100, score / goal * 100)}%`);
  for (const text of [name, score]) {
    const cell = document.createElement("span");
    cell.textContent = text;
    row.append(cell);
  }
  if (state.phase === "RoundEnd" && gain > 0) {
    const added = document.createElement("i");
    added.textContent = `+${gain}`;
    row.lastChild.before(added);
  }
  return row;
}

function hostMark() {
  const mark = document.createElement("b");
  mark.textContent = "👑";
  mark.title = "Host";
  mark.setAttribute("aria-label", "Host");
  mark.setAttribute("role", "img");
  return mark;
}

function drawHeads(now) {
  requestAnimationFrame(drawHeads);
  if (isFrozen(now)) return;
  playback.advance(now);
  updateMyScreen();
  heads.clearRect(0, 0, 1200, 800);
  if (!state || state.phase === "Lobby") {
    if (state && connection.state === "Connected") $("message").textContent = "";
    return;
  }

  const counting = state.phase === "Countdown";
  if (connection.state === "Connected") {
    $("message").textContent = counting
      ? Math.max(1, Math.ceil((countdownEnd - now) / 1000))
      : state.banner;
  }

  const secondsLeft = counting ? Math.max(1, Math.ceil((countdownEnd - now) / 1000)) : 0;
  if (secondsLeft && secondsLeft !== lastCountdown) playSound("countdown");
  lastCountdown = secondsLeft;

  heads.textAlign = "center";
  if (boxes.length > 0) drawBoxes();
  else for (const powerUp of powerUps) drawPowerUp(powerUp);
  if (state.phase === "Playing" && mops.length > 0) drawPacmen(now);

  portals.draw(heads, trails.canvas, now, lightMode);
  heaven.draw(heads, now, lightMode);
  const teleporting = state.phase === "Playing" && teleportMs > 0;

  let myDarkHead = null;
  const secondsAhead = state.phase === "Playing" ? Math.min(now - lastTickAt, 50) / 1000 : 0;
  for (const player of state.players) {
    const position = positions.get(player.id);
    if (!position || !player.inRound || dusted.has(player.id)) continue;

    const { x, y, drawing, radius, speed, effects, percentsLeft, levels } = position;
    const route = routeOf(player, position, secondsAhead, now);
    const { x: headX, y: groundY, angle } = route.at(-1);
    const isAngel = player.alive && !!(effects & RESURRECTION);
    const height = isAngel ? heaven.heightOf(player.id, now) : 0;
    const headY = groundY - height;

    if (effects & PENDOLINO && !lightMode) {
      drawTail(position, trailTexture(player.id, effects));
      heads.globalAlpha = .75;
      drawRoute(position, route, trailTexture(player.id, effects));
      heads.globalAlpha = 1;
    }
    if (drawing) drawRoute(position, route, trailTexture(player.id, effects));
    if (teleporting && player.alive) portals.drawOpening(heads, headX, headY, 1 - teleportMs / TELEPORT_DELAY_MS, now, lightMode);
    const airborne = player.alive && jumping.includes(player.id);
    if (airborne) drawShadow(headX, headY, radius);
    if (isAngel) heaven.drawWings(heads, headX, headY, radius + 1, now);
    drawHead(heads, headColors(player.id), headX, headY, angle, (radius + 1) * (airborne ? AIRBORNE_SCALE : 1));
    if (player.alive && hurt.includes(player.id)) drawStars(headX, headY, radius, now);
    if (isAngel) heaven.drawHalo(heads, headX, headY, radius + 1, now);
    if (player.id === myId && player.alive && (counting || now < ringUntil)) drawMyRing(headX, headY, radius + 7, now);
    heads.strokeStyle = heads.fillStyle = colorOf(player.id);

    if (player.alive && effects && height === 0) {
      const active = activeKinds(effects);
      active.forEach((kind, i) => {
        const iconX = headX + (i - (active.length - 1) / 2) * 30;
        drawIcon(kind, iconX, headY - 28, .65);
        drawTimer(iconX, headY - 28, percentsLeft[i], SIDE_COLORS[categoryOf(kind)]);
        if (levels[1 << kind] > 1) drawLevel(iconX, headY - 45, levels[1 << kind]);
      });
    }

    if (player.alive && effects & NAP && speed === 0 && !lightMode) drawZzz(headX, headY, now);
    if (player.id === myId && player.alive && effects & BLACKOUT) myDarkHead = { x: headX, y: headY, radius: darknessRadius(position) };

    if (player.alive && speed === 0 && (isAngel || duelSeconds() && !(effects & NAP))) drawArrow(headX, headY, angle, radius);

    if (counting) {
      drawArrow(x, y, angle, radius);
      heads.font = `${player.id === myId ? 700 : 400} 16px system-ui`;
      heads.fillText(player.id === myId ? `${player.name} (ty)` : player.name, x, Math.sin(angle) < 0 ? y + 44 : y - 32);
    }
  }

  dust.draw(heads, now);
  rips.draw(heads, now);
  if (myDarkHead) drawDarkness(myDarkHead);
  if (teleporting) drawTeleportCountdown();
}

function drawBoxes() {
  heads.save();
  heads.strokeStyle = heads.fillStyle = "#b18cff";
  heads.lineWidth = BOX_WALL;
  for (const [x, y, size] of boxes) heads.strokeRect(x + BOX_WALL / 2, y + BOX_WALL / 2, size - BOX_WALL, size - BOX_WALL);
  heads.font = "900 34px system-ui";
  heads.fillText(duelSeconds() ? `SOLÓWKA ZA ${duelSeconds()}` : `SOLÓWKA ${Math.ceil(duelMs / 1000)}`, 600, 38);
  heads.restore();
}

function drawTeleportCountdown() {
  const sinceSecond = 1 - (teleportMs / 1000 % 1 || 1);
  heads.save();
  heads.fillStyle = "#ffb347";
  heads.globalAlpha = .55 - sinceSecond * .25;
  heads.font = "800 22px system-ui";
  heads.fillText("TELEPORTACJA ZA", 600, 320);
  heads.font = `900 ${150 - sinceSecond * 30}px system-ui`;
  heads.fillText(teleportSeconds(), 600, 450);
  heads.restore();
}

const darknessRadius = ({ levels }) => DARKNESS_RADIUS[levels[BLACKOUT] - 1];

function drawLevel(x, y, level) {
  heads.save();
  heads.font = "900 13px system-ui";
  heads.lineWidth = 3;
  heads.lineJoin = "round";
  heads.strokeStyle = "#000";
  heads.fillStyle = "#ffd02e";
  heads.strokeText(`×${level}`, x, y);
  heads.fillText(`×${level}`, x, y);
  heads.restore();
}

function drawDarkness({ x, y, radius }) {
  const gradient = heads.createRadialGradient(x, y, radius * .7, x, y, radius);
  gradient.addColorStop(0, "transparent");
  gradient.addColorStop(1, "#000");
  heads.fillStyle = gradient;
  heads.fillRect(0, 0, 1200, 800);
}

function drawHead(context, [color, accent], x, y, angle, radius) {
  const circle = (forward, side, size, fill) => {
    context.fillStyle = fill;
    context.beginPath();
    context.arc(forward * radius, side * radius, size * radius, 0, Math.PI * 2);
    context.fill();
  };

  context.save();
  context.translate(x, y);
  context.rotate(angle);
  circle(0, 0, 1.12, accent);
  circle(0, 0, .9, color);
  for (const side of [-.42, .42]) {
    circle(.32, side, .4, "#1b1b1b");
    circle(.32, side, .34, "#ffffff");
    circle(.45, side, .19, "#111111");
  }
  context.restore();
}

function drawShadow(x, y, radius) {
  heads.fillStyle = "#ffffff38";
  heads.beginPath();
  heads.ellipse(x + 9, y + 15, radius * 1.7, radius * 1.1, 0, 0, Math.PI * 2);
  heads.fill();
}

function drawStars(x, y, radius, now) {
  heads.fillStyle = "#ffd02e";
  heads.font = "900 11px system-ui";
  for (let i = 0; i < 3; i++) {
    const angle = now / 250 + i * Math.PI * 2 / 3;
    heads.fillText("★", x + Math.cos(angle) * (radius + 9), y + 4 + Math.sin(angle) * (radius + 9));
  }
}

function drawMyRing(x, y, radius, now) {
  const age = now / 900 % 1;
  heads.save();
  heads.strokeStyle = "#fff";
  heads.lineWidth = 2.5;
  heads.beginPath();
  heads.arc(x, y, radius, 0, Math.PI * 2);
  heads.stroke();
  heads.globalAlpha = 1 - age;
  heads.lineWidth = 4;
  heads.beginPath();
  heads.arc(x, y, radius + age * 40, 0, Math.PI * 2);
  heads.stroke();
  heads.restore();
}

function routeOf({ id, alive }, position, secondsAhead, now) {
  const { x, y, angle, turnRate, speed, radius, effects, levels } = position;
  if (!alive || state.phase !== "Playing") return [position];

  if (id !== myId || effects & CUT_CABLE) {
    if (id === myId) prediction.stop();
    const lead = secondsAhead * speed;
    const turned = secondsAhead * turnRate;
    return [{ x: x + Math.cos(angle + turned / 2) * lead, y: y + Math.sin(angle + turned / 2) * lead, angle: angle + turned }];
  }

  const side = effects & COOKIES ? 0 : effects & LEFT_HAND_TRAFFIC ? -1 : 1;
  const isNokia = !!(effects & NOKIA);
  const truckFactor = 1 / (1 + (1 / TRUCK_TURN_FACTOR - 1) * (levels[TRUCK] ?? 0));
  const route = prediction.route(position, isNokia ? 0 : side * truckFactor * TURN_RATE, isNokia ? side * Math.PI / 2 : 0, lastTickAt, now);
  const within = (value, size) => effects & IGNORES_WALLS ? (value + size) % size : Math.min(Math.max(value, radius), size - radius);
  return route.map(point => ({ x: within(point.x, 1200), y: within(point.y, 800), angle: point.angle }));
}

function drawRoute(position, route, texture) {
  let from = position;
  let { travelled } = position;
  for (const to of route) {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length < 50) {
      travelled += length;
      paintTrail(heads, texture, from, to, position.radius, travelled);
    }
    from = to;
  }
}

function drawTail(position, texture) {
  const points = [...position.tail, position];
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    if (Math.hypot(to.x - from.x, to.y - from.y) > 50) continue;
    heads.globalAlpha = .75 * i / points.length;
    paintTrail(heads, texture, from, to, to.radius, to.travelled);
  }
  heads.globalAlpha = 1;
}

function drawPacmen(now) {
  const mouth = .08 + Math.abs(Math.sin(now / 110)) * .65;
  heads.fillStyle = "#ffe100";
  for (const [x, y] of mops) {
    const centerX = x + MOP_STEP / 2;
    heads.beginPath();
    heads.moveTo(centerX, y);
    heads.arc(centerX, y, MOP_HEIGHT / 2, mouth, -mouth);
    heads.fill();
  }
}

function drawZzz(x, y, now) {
  heads.fillStyle = "#fff";
  for (let i = 0; i < 3; i++) {
    const age = (now / 1500 + i / 3) % 1;
    heads.globalAlpha = 1 - age;
    heads.font = `900 ${10 + age * 12}px system-ui`;
    heads.fillText("Z", x + 12 + age * 22, y - 6 - age * 36);
  }
  heads.globalAlpha = 1;
}

// Urwany kabel: the picture stops every now and then, and then jumps ahead to catch up.
function isFrozen(now) {
  const isAlive = state?.phase === "Playing" && state.players.find(p => p.id === myId)?.alive;
  const level = isAlive ? myLevel(CUT_CABLE) : 0;
  if (!level) {
    nextFreezeAt = 0;
    return false;
  }
  if (now >= nextFreezeAt) {
    frozenUntil = now + FREEZE_MS[level - 1];
    nextFreezeAt = frozenUntil + 250 + Math.random() * 400;
    $("ping").textContent = `Ping: ${Math.round((.6 + Math.random() * .4) * 999 * level)} ms`;
  }
  return now < frozenUntil;
}

function updateMyScreen() {
  const me = state?.players.find(p => p.id === myId);
  const { effects = 0, levels = {} } = positions.get(myId) ?? {};
  $("cookies").hidden = state?.phase !== "Playing" || !me?.alive || !(effects & COOKIES);
  $("captcha").hidden = state?.phase !== "Playing" || !me?.alive || !(effects & CAPTCHA);
  $("ping").hidden = state?.phase !== "Playing" || !me?.alive || !(effects & CUT_CABLE);
  $("arena").classList.toggle("drill", state?.phase === "Playing" && !!me?.alive && !!(effects & DRILL));
  $("arena").classList.toggle("trip", state?.phase === "Playing" && !!me?.alive && !!(effects & TRIP));
  $("arena").style.setProperty("--trip", `${TRIP_SECONDS[(levels[TRIP] ?? 1) - 1]}s`);
  $("arena").style.setProperty("--shake", .4 + .6 * (levels[DRILL] ?? 1));
}

function drawPowerUp({ kind, x, y }) {
  const side = categoryOf(kind);
  heads.save();
  heads.translate(x, y);
  heads.fillStyle = SIDE_COLORS[side];
  heads.fill(shapePaths[side]);
  heads.restore();
  drawIcon(kind, x, y, 1.15);
}

function drawIcon(kind, x, y, scale) {
  heads.save();
  heads.translate(x, y);
  heads.scale(scale, scale);
  heads.translate(-12, -12);
  heads.fillStyle = heads.strokeStyle = "#fff";
  const { glyph, size, width } = POWER_UPS[kind];
  const { fill, line } = iconPaths[kind];
  heads.fill(fill, "evenodd");
  if (glyph) {
    heads.font = `900 ${size}px system-ui`;
    heads.fillText(glyph, 12, 12 + size * .36);
  }
  if (width) {
    heads.lineCap = "butt";
    heads.lineWidth = width;
    heads.stroke(line);
  }
  heads.restore();
}

function drawTimer(x, y, percentLeft, color) {
  const top = -Math.PI / 2;
  heads.save();
  heads.lineWidth = 2.5;
  heads.strokeStyle = "#ffffff33";
  heads.beginPath();
  heads.arc(x, y, 12.5, 0, Math.PI * 2);
  heads.stroke();
  heads.strokeStyle = color;
  heads.beginPath();
  heads.arc(x, y, 12.5, top, top + Math.PI * 2 * percentLeft / 100);
  heads.stroke();
  heads.restore();
}

function drawArrow(x, y, angle, radius) {
  heads.save();
  heads.translate(x, y);
  heads.rotate(angle);
  heads.lineWidth = 2.5;
  heads.beginPath();
  heads.moveTo(radius + 5, 0);
  heads.lineTo(ARROW_LENGTH, 0);
  heads.stroke();
  heads.beginPath();
  heads.moveTo(ARROW_LENGTH + 8, 0);
  heads.lineTo(ARROW_LENGTH - 3, -6);
  heads.lineTo(ARROW_LENGTH - 3, 6);
  heads.fill();
  heads.restore();
}

const COOKIES_TEXT = "My i nasi 847 partnerów chcemy wiedzieć, dokąd skręcasz.";
$("cookies-accept").onclick = () => {
  connection.send("AcceptCookies");
  if (myLevel(COOKIES) > 1) showCookies();
};
$("cookies-manage").onclick = () => { $("cookies-text").textContent = "Ładowanie partnera 1 z 847…"; };

const myLevel = effect => positions.get(myId)?.levels[effect] ?? 0;

function showCookies() {
  $("cookies-text").textContent = COOKIES_TEXT;
  placeRandomly($("cookies"));
}

function placeRandomly(element) {
  const x = Math.random() * 100;
  const y = Math.random() * 100;
  element.style.left = `${x}%`;
  element.style.top = `${y}%`;
  element.style.transform = `translate(-${x}%, -${y}%)`;
}

let captchaTarget = 0;
const captchaTiles = Array.from({ length: 9 }, () => {
  const button = document.createElement("button");
  button.onclick = () => {
    button.classList.toggle("on");
    button.blur();
  };
  $("captcha-tiles").append(button);
  return button;
});

function newCaptcha(hint) {
  captchaTarget = CAPTCHA_KINDS[Math.floor(Math.random() * CAPTCHA_KINDS.length)];
  const others = CAPTCHA_KINDS.filter(kind => kind !== captchaTarget);
  const matching = 2 + Math.floor(Math.random() * 3);
  const shuffled = captchaTiles.map(tile => ({ tile, order: Math.random() })).sort((a, b) => a.order - b.order);
  shuffled.forEach(({ tile }, i) => {
    const kind = i < matching ? captchaTarget : others[Math.floor(Math.random() * others.length)];
    tile.dataset.kind = kind;
    tile.className = "";
    tile.setAttribute("aria-label", POWER_UPS[kind].label);
    tile.replaceChildren(powerUpIcon(kind, "#1c1c1c"));
  });
  $("captcha-target").textContent = POWER_UPS[captchaTarget].label;
  $("captcha-hint").textContent = hint;
  placeRandomly($("captcha"));
}

$("captcha-verify").onclick = () => {
  $("captcha-verify").blur();
  const solved = captchaTiles.every(tile => tile.classList.contains("on") === (Number(tile.dataset.kind) === captchaTarget));
  if (solved) {
    connection.send("SolveCaptcha");
    if (myLevel(CAPTCHA) > 1) newCaptcha("Jeszcze jedna!");
  } else newCaptcha("Źle! Na pewno nie jesteś wężem?");
};

function applyMute() {
  const muted = localStorage.muted === "1";
  setSoundMuted(muted);
  $("mute").textContent = muted ? "🔇" : "🔊";
  $("mute").title = $("mute").ariaLabel = muted ? "Włącz dźwięk" : "Wycisz";
}
$("mute").onclick = () => {
  localStorage.muted = localStorage.muted === "1" ? "0" : "1";
  applyMute();
  document.activeElement.blur();
};
applyMute();

$("volume").value = localStorage.volume ?? 100;
setSoundVolume($("volume").value / 100);
$("volume").oninput = () => {
  localStorage.volume = $("volume").value;
  localStorage.muted = "0";
  setSoundVolume($("volume").value / 100);
  applyMute();
};
$("volume").onchange = () => playSound("goodPowerUp");
$("volume").onpointerup = () => $("volume").blur();

function applyLightMode() {
  resizeCanvases();
  $("light").classList.toggle("on", lightMode);
  $("light").textContent = lightMode ? "Grafika: lekka" : "Grafika: pełna";
  $("light").setAttribute("aria-pressed", lightMode);
}
$("light").onclick = () => {
  lightMode = !lightMode;
  localStorage.light = lightMode ? "1" : "0";
  applyLightMode();
  document.activeElement.blur();
};
applyLightMode();

function setFullLayout(on) {
  document.body.classList.toggle("full", on);
}
$("full").onclick = async () => {
  document.activeElement.blur();
  setFullLayout(true);
  try {
    await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    await screen.orientation.lock("landscape");
  } catch {
    // iPhones have no fullscreen API and desktops can't lock rotation; the full layout works without both.
  }
};
$("exit-full").onclick = () => {
  document.activeElement.blur();
  setFullLayout(false);
  if (document.fullscreenElement) document.exitFullscreen();
};
addEventListener("fullscreenchange", () => setFullLayout(!!document.fullscreenElement));

const directions = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
const held = new Map();
let sentTurn = 0;

function sendTurn() {
  const turn = [...held.values()].at(-1) ?? 0;
  if (turn === sentTurn || connection.state !== "Connected") return;
  sentTurn = turn;
  const sentAt = Math.round(performance.now());
  prediction.send(turn, sentAt);
  connection.send("Turn", turn, sentAt);
}

function release(key) {
  held.delete(key);
  sendTurn();
}

addEventListener("keydown", event => {
  if (!(event.code in directions) || event.target.tagName === "INPUT") return;
  event.preventDefault();
  if (event.repeat) return;
  held.set(event.code, directions[event.code]);
  sendTurn();
});
addEventListener("keyup", event => release(event.code));
addEventListener("blur", () => {
  held.clear();
  sendTurn();
});
addEventListener("pointerdown", event => {
  if (event.pointerType === "mouse" || event.target.closest("button, input, label, .panel, dialog")) return;
  held.set(event.pointerId, event.clientX < innerWidth / 2 ? -1 : 1);
  sendTurn();
});
addEventListener("pointerup", event => release(event.pointerId));
addEventListener("pointercancel", event => release(event.pointerId));
for (const type of ["pointerdown", "keydown", "click"]) addEventListener(type, () => unlockSound());
addEventListener("contextmenu", event => event.preventDefault());

TEAMS.forEach((team, index) => {
  const button = teamButton(team.name, team.shades[0], () => connection.send("SetTeam", index));
  button.setAttribute("aria-label", `Drużyna: ${team.name}`);
  $("teams").append(button);
});

for (const count of [2, 3, 4]) {
  const button = document.createElement("button");
  button.textContent = count;
  button.onclick = () => connection.send("SetTeamCount", count);
  $("team-count").append(button);
}

["Łatwy", "Normalny", "Trudny"].forEach((name, level) => {
  const button = document.createElement("button");
  button.textContent = name;
  button.onclick = () => connection.send("SetBotLevel", level);
  $("bot-level").append(button);
});

["Rzadko", "Normalnie", "Często", "Szaleństwo"].forEach((name, frequency) => {
  const button = document.createElement("button");
  button.textContent = name;
  button.onclick = () => connection.send("SetPowerUpFrequency", frequency);
  $("frequency").append(button);
});

SKINS.forEach((skin, index) => {
  const button = document.createElement("button");
  button.setAttribute("aria-label", skin.name);
  button.style.backgroundImage = preview(skin.texture, 320, false);
  button.onclick = () => connection.send("SetSkin", index);
  $("skins").append(button);
});

function svg(name, attributes, ...children) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  element.append(...children);
  return element;
}

function powerUpIcon(kind, color, ...background) {
  const { glyph = "", size = 0, fill = "", line = "", width = 0 } = POWER_UPS[kind];
  return svg("svg", { viewBox: "-20 -20 40 40" }, ...background,
    svg("g", { transform: `scale(${background.length > 0 ? 1.15 : 1.6}) translate(-12 -12)` },
      svg("path", { d: fill, fill: color, "fill-rule": "evenodd" }),
      svg("path", { d: line, fill: "none", stroke: color, "stroke-width": width }),
      svg("text", { x: 12, y: 12 + size * .36, "font-size": size, "font-weight": 900, "text-anchor": "middle", fill: color }, glyph)));
}

const pickerLists = Object.fromEntries([["good", "Dobre dla ciebie"], ["bad", "Złe dla przeciwników"], ["neutral", "Wszyscy"]].map(([side, name]) => {
  const group = document.createElement("section");
  const heading = document.createElement("h3");
  const list = document.createElement("ul");
  heading.append(checkbox(name, checked => {
    const kinds = [...POWER_UPS.keys()].filter(kind => categoryOf(kind) === side);
    connection.send("AllowPowerUps", kinds, checked);
  }));
  group.append(heading, list);
  $("picker-groups").append(group);
  return [side, list];
}));

function checkbox(name, onChange, ...icon) {
  const label = document.createElement("label");
  const box = document.createElement("input");
  const text = document.createElement("span");
  box.type = "checkbox";
  box.onchange = () => onChange(box.checked);
  text.textContent = name;
  label.append(box, ...icon, text);
  return label;
}

POWER_UPS.forEach(({ label }, kind) => {
  const side = categoryOf(kind);
  const icon = () => powerUpIcon(kind, "#fff", svg("path", { d: SHAPES[side], fill: SIDE_COLORS[side] }));

  const row = document.createElement("li");
  const text = document.createElement("span");
  text.textContent = label;
  row.append(icon(), text);
  $(`legend-${side}`).append(row);

  const choice = document.createElement("li");
  choice.append(checkbox(label, checked => connection.send("AllowPowerUps", [kind], checked), icon()));
  choice.querySelector("input").value = kind;
  pickerLists[side].append(choice);

  row.dataset.kind = choice.dataset.kind = kind;
});

for (const button of $("lobby-tabs").children) {
  button.onclick = () => {
    lobbyTab = button.dataset.tab;
    render();
  };
}
$("picker-select").onclick = () => connection.send("AllowPowerUps", [...POWER_UPS.keys()], true);
$("picker-clear").onclick = () => connection.send("AllowPowerUps", [...POWER_UPS.keys()], false);

$("join").onsubmit = event => {
  event.preventDefault();
  document.activeElement.blur();
  join();
};
$("mode-solo").onclick = () => connection.send("SetTeamMode", false);
$("mode-teams").onclick = () => connection.send("SetTeamMode", true);
$("host-picks").onclick = () => connection.send("SetHostPicksTeams", true);
$("players-pick").onclick = () => connection.send("SetHostPicksTeams", false);
$("shuffle").onclick = () => connection.send("ShuffleTeams");
$("bots-fewer").onclick = () => connection.send("SetBots", state.bots - 1);
$("bots-more").onclick = () => connection.send("SetBots", state.bots + 1);
$("power-ups").onchange = event => connection.send("SetPowerUps", event.target.checked);
$("target").onchange = event => {
  const target = Math.round(event.target.valueAsNumber);
  if (target) connection.send("SetTarget", target);
  else connection.send("SetAutoTarget");
};
$("auto-target").onclick = () => connection.send("SetAutoTarget");
$("start").onclick = () => {
  document.activeElement.blur();
  connection.send("Start");
};
$("stop").onclick = () => $("stop-dialog").showModal();
$("stop-confirm").onclick = () => connection.send("Stop");

async function connect() {
  try {
    await connection.start();
    if (sessionStorage.joined) await join();
  } catch {
    setTimeout(connect, 1000);
  }
}

let installPrompt = null;
addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  $("install").hidden = false;
});
addEventListener("appinstalled", () => { $("install").hidden = true; });
$("install").onclick = () => {
  installPrompt.prompt();
  $("install").hidden = true;
};

async function showVersion() {
  const response = await fetch("version");
  const builtAt = new Date(await response.json());
  $("version").textContent = `Wersja ${builtAt.toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" })}`;
}

showVersion();
connect();
requestAnimationFrame(drawHeads);
