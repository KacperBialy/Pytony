// `seconds` also marks the effects that stack; what stacking does is in POWER_UPS.
// What each power-up does and for how long, in the order of POWER_UPS. Seconds match EffectSeconds in Game.cs.
const EFFECTS = [
  { effect: "Robisz się gruby i przebijasz się przez linie i ściany.", seconds: 5 },
  { effect: "Jedziesz dużo szybciej, przenikasz przez linie i nie zostawiasz własnej.", seconds: 3 },
  { effect: "Jedziesz wolniej, więc łatwiej manewrować.", seconds: 5 },
  { effect: "Na planszy pojawiają się trzy nowe power-upy." },
  { effect: "Pacman przejeżdża przez całą szerokość planszy i zjada linie na tej wysokości." },
  { effect: "Ściany nie zabijają: wyjeżdżasz po drugiej stronie planszy.", seconds: 8 },
  { effect: "Stoisz w miejscu przez 3 s, potem jedziesz dalej. Przez cały czas jesteś nieśmiertelny.", seconds: 5 },
  { effect: "Jedziesz szybciej i przebijasz pierwszą linię, w którą wjedziesz.", seconds: 5 },
  { effect: "Jedziesz o połowę wolniej i rozpychasz linie na boki.", seconds: 6 },
  { effect: "Buja nimi na boki, trudno jechać prosto.", seconds: 6 },
  { effect: "Skręcają bardzo szeroko, jak ciężarówka.", seconds: 5 },
  { effect: "Nie mogą skręcać, dopóki nie zaakceptują ciasteczek.", seconds: 6, atMost: true },
  { effect: "Skręcają tylko pod kątem 90 stopni.", seconds: 5 },
  { effect: "Widzą tylko to, co jest tuż obok nich.", seconds: 5 },
  { effect: "Nie zostawiają za sobą żadnej linii.", seconds: 6 },
  { effect: "Lewo i prawo zamieniają się miejscami.", seconds: 4 },
  { effect: "Trzęsie im się cały ekran.", seconds: 5 },
  { effect: "Robią się grubi i trudniej im się przecisnąć.", seconds: 6 },
  { effect: "Gdy Thanos pstryknie, po ok. 3 s, losowa połowa żywych graczy ginie razem ze swoimi liniami. Ty też możesz." },
  { effect: "Baba pakuje siatki i po ok. 1,5 s znikają wszystkie Twoje linie, a w drużynach także linie drużyny." },
  { effect: "Po 3 s odliczania wszyscy żywi gracze losowo zamieniają się miejscami i przez 2 s są nieśmiertelni." },
  { effect: "Captcha zasłania im część planszy, dopóki jej nie rozwiążą.", seconds: 10, atMost: true },
  { effect: "Nie mogą zbierać power-upów.", seconds: 5 },
  { effect: "Mają lagi: obraz się zacina, a wąż skręca z opóźnieniem.", seconds: 5 },
  { effect: "Każdemu przeciwnikowi odpada najnowszy kawałek linii i robi się przejście." },
  { effect: "Przeskakujesz następną linię, w którą wjedziesz. Po lądowaniu przez 2 s Tobą buja.", seconds: 10, atMost: true },
  { effect: "Lecisz szybciej nad wszystkimi liniami i nie zostawiasz własnej. Ściany nadal zabijają.", seconds: 2 },
  { effect: "Znikają wszystkie power-upy, które leżą na planszy." },
  { effect: "Wszyscy, Ty też, dostają ten sam losowy efekt: dobry albo zły." },
  { effect: "Kolory na ich ekranie ciągle się zmieniają.", seconds: 6 },
  { effect: "Wszyscy, Ty też, jadą dużo szybciej.", seconds: 4 },
  { effect: "Jeden zmarły ziom z Twojej drużyny schodzi z nieba i gra dalej. Po lądowaniu przez 2 s jest nieśmiertelny. Bez zmarłego w drużynie tego nie zbierzesz." },
  { effect: "Linie i efekty znikają, a gracze trafiają parami do zamkniętych boksów. Stoją tam 3 s, a potem walczą przez najwyżej 8 s. Kto w drużynach nie ma pary, przesypia walkę." },
];
const TARGETS = { good: "Dla Ciebie", bad: "Na przeciwników", neutral: "Dla wszystkich" };
const HOVER_RADIUS = 24;
const IDLE_MOUSE_MS = 4000;
const TOOLTIP_GAP = 8;

const tooltip = document.createElement("div");
tooltip.id = "tooltip";
tooltip.setAttribute("role", "tooltip");
tooltip.hidden = true;
const tooltipParts = Object.fromEntries(["b", "small", "p"].map(tag => [tag, document.createElement(tag)]));
tooltip.append(...Object.values(tooltipParts));
document.body.append(tooltip);

let mouse = null;
let tooltipKind = null;

function describe(kind) {
  const { effect, seconds, atMost } = EFFECTS[kind];
  return seconds ? `${effect} Trwa ${atMost ? "najwyżej " : ""}${seconds} s. Zebrane ponownie: ${stackText(kind)}.` : effect;
}

// Only timed effects are shared with the team, the instant ones happen once.
function targetOf(kind) {
  const side = categoryOf(kind);
  return side === "good" && state?.teamMode && EFFECTS[kind].seconds ? "Dla Twojej drużyny" : TARGETS[side];
}

for (const row of document.querySelectorAll("#legend li")) {
  row.setAttribute("aria-label", `${POWER_UPS[row.dataset.kind].label}: ${describe(row.dataset.kind)}`);
}

for (const row of document.querySelectorAll("#picker li")) {
  const button = document.createElement("button");
  button.className = "info";
  button.textContent = "?";
  button.setAttribute("aria-label", `${POWER_UPS[row.dataset.kind].label}: ${describe(row.dataset.kind)}`);
  row.append(button);
}

function hoveredPowerUp(now) {
  // Forget the tap for good, or its tooltip would pop up when the player dies.
  if (mouse?.isTap && isSteering()) mouse = null;
  if (!mouse) return null;

  // On the picker a tap already switches the power-up on or off, so touch has its own button there.
  const row = mouse.target.closest?.(mouse.isTap ? "#legend li, #picker .info" : "#legend li, #picker li")?.closest("li");
  if (row) return row.checkVisibility() ? { kind: Number(row.dataset.kind), box: row.getBoundingClientRect() } : null;

  // A mouse left lying on the board must not cover it when a power-up appears under it.
  if (mouse.target !== heads.canvas || boxes.length > 0 || !state || state.phase === "Lobby" || now - mouse.movedAt > IDLE_MOUSE_MS) return null;

  const board = heads.canvas.getBoundingClientRect();
  const scale = board.width / 1200;
  const x = (mouse.x - board.left) / scale;
  const y = (mouse.y - board.top) / scale;
  const powerUp = powerUps.findLast(p => Math.hypot(p.x - x, p.y - y) <= HOVER_RADIUS);
  if (!powerUp || isInDarkness(powerUp)) return null;

  const radius = HOVER_RADIUS * scale;
  return { kind: powerUp.kind, box: new DOMRect(board.left + powerUp.x * scale - radius, board.top + powerUp.y * scale - radius, radius * 2, radius * 2) };
}

// Every touch turns the snake while its player is alive, so a tap must not open anything then.
function isSteering() {
  return !!state && state.phase !== "Lobby" && !!state.players.find(p => p.id === myId)?.alive;
}

function isInDarkness({ x, y }) {
  const me = positions.get(myId);
  const isAlive = state.players.find(p => p.id === myId)?.alive;
  return !!isAlive && !!me && !!(me.effects & BLACKOUT) && Math.hypot(me.x - x, me.y - y) > darknessRadius(me);
}

function updateTooltip(now) {
  requestAnimationFrame(updateTooltip);
  const hovered = hoveredPowerUp(now);
  tooltip.hidden = !hovered;
  if (!hovered) return;

  const { kind, box } = hovered;
  if (kind !== tooltipKind) {
    tooltipKind = kind;
    const side = categoryOf(kind);
    tooltip.style.setProperty("--side-color", SIDE_COLORS[side]);
    tooltipParts.b.textContent = POWER_UPS[kind].label;
    tooltipParts.p.textContent = describe(kind);
  }
  tooltipParts.small.textContent = targetOf(kind);

  const { offsetWidth: width, offsetHeight: height } = tooltip;
  const left = Math.min(Math.max(TOOLTIP_GAP, box.left + (box.width - width) / 2), innerWidth - width - TOOLTIP_GAP);
  const above = box.top - height - TOOLTIP_GAP;
  tooltip.style.left = `${left}px`;
  const below = Math.max(TOOLTIP_GAP, Math.min(box.bottom + TOOLTIP_GAP, innerHeight - height - TOOLTIP_GAP));
  tooltip.style.top = `${above >= TOOLTIP_GAP ? above : below}px`;
}

addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse") return;
  mouse = { x: event.clientX, y: event.clientY, target: event.target, movedAt: performance.now() };
});
// A click comes only from a tap, not from scrolling. A second tap on the same power-up closes the tooltip.
addEventListener("click", event => {
  if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
  const wasOpen = !tooltip.hidden && tooltipKind;
  mouse = { x: event.clientX, y: event.clientY, target: event.target, movedAt: performance.now(), isTap: true };
  if (hoveredPowerUp(performance.now())?.kind === wasOpen) mouse = null;
});
addEventListener("pointercancel", () => { mouse = null; });
document.documentElement.addEventListener("pointerleave", event => {
  if (event.pointerType === "mouse") mouse = null;
});
requestAnimationFrame(updateTooltip);
