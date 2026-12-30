const pickCheer = (() => {
  const CHEERS = {
    roundStart: [
      "Raz, dwa, trzy, węże to my!",
      "Węże na start, ściany już czekają!",
      "Kto nie skręca, ten na ścianie!",
      "Pytony, pełzniemy po swoje!",
      "Syczeć głośno, skręcać ciasno!",
      "Zostaw po sobie piękną linię!",
      "Zakręć rywali na supeł!",
      "Głowa do przodu, ogon sam dojedzie!",
      "Pamiętaj: własny ogon też boli!",
      "Szukaj dziur, omijaj linie!",
      "Plansza pusta. Zaraz będzie ciasno!",
      "Lewo, prawo, byle nie w ścianę!",
      "Dziś pełzasz, jutro rządzisz planszą!",
      "Zajmij środek, zanim zajmą go inni!",
      "Wężu, nie daj się zamknąć w kącie!",
      "Zygzakiem do zwycięstwa!",
      "Nowa runda, nowa skóra!",
      "Kto ostatni pełznie, ten wygrywa!",
      "Zimna krew i ciepłe zakręty!",
      "Zielone dla siebie, czerwone dla rywali!"
    ],
    matchPoint: [
      "Ostatni zakręt przed metą!",
      "Pachnie zwycięstwem! Węże syczą!",
      "Jeszcze tylko kilka zakrętów do wygranej!",
      "To może być ostatnia runda! Skręcaj z głową!",
      "Lider o krok od wygranej! Zajedźcie mu drogę!",
      "Teraz każda dziura w linii jest na wagę złota!",
      "Jedna ściana dzieli od porażki!",
      "Kto teraz się zaplącze, ten żałuje!",
      "Finał się zbliża, plansza się kurczy!",
      "Pytony, teraz albo nigdy!",
      "Zostało parę punktów! Pełznij po wszystko!",
      "Nerwy na supeł, linia prosto!"
    ],
    myCrash: [
      "Pytonie, nic się nie stało!",
      "Ściana wyszła z linii!",
      "Plan był dobry, tylko ściana twarda!",
      "Plansza była za mała!",
      "Linia piękna, finisz trochę mniej!",
      "To miał być zakręt!",
      "Supeł roku! Brawa dla węża!",
      "Ta dziura wyglądała na większą!",
      "Wąż prosty, droga kręta!",
      "Zrzuć skórę i próbuj dalej!",
      "Głowa boli, ogon cały!",
      "Lewo czy prawo? Jednak ściana!",
      "Teraz sycz na innych z boku!",
      "Ta linia była tu od dawna!",
      "Wąż w kształcie harmonijki!",
      "Zakręt był, refleks na urlopie!"
    ],
    opponentCrash: [
      "{name} sprawdza twardość planszy!",
      "{name} zwija się z planszy!",
      "{name} i supeł nie do rozplątania!",
      "Jeden wąż mniej! Pa, pa, {name}!",
      "{name} odpada! Więcej miejsca dla nas!",
      "{name} kończy pełzanie na dziś!",
      "{name} zostawia po sobie tylko linię!",
      "{name} syczy już tylko z boku!",
      "{name} myli zakręt z końcem trasy!",
      "Kraksa! {name} robi za przeszkodę!",
      "{name}: ogon cały, głowa już nie!",
      "{name} idzie zrzucać skórę!",
      "{name} szuka dziury tam, gdzie jej nie ma!",
      "Uwaga na zakrętach! {name} już wie!"
    ],
    teammateCrash: [
      "{name} odpada! Pełzniemy za dwoje!",
      "{name} poza planszą, gniazdo walczy dalej!",
      "{name}, nic się nie stało! Dokończymy!",
      "{name} zostawia nam linię w spadku!",
      "{name} syczy nam teraz doping!",
      "Kraksa w gnieździe: {name}! Trzymamy się!",
      "{name} pada, drużyna pełznie dalej!",
      "{name} liczy na nas! Skręcamy z głową!",
      "Jeden ogon mniej! {name}, pomścimy!",
      "{name} zwija się, my się rozwijamy!",
      "{name}: piękna linia, krótki finisz!",
      "{name} odpoczywa w terrarium!"
    ],
    roundWin: [
      "Runda nasza! Syczymy z radości!",
      "Ostatni wąż na planszy! Brawo!",
      "Tak się pełza! Jeszcze jedna!",
      "Rywale na supeł, my do przodu!",
      "Plansza jest nasza!",
      "Co za zakręty! Co za wąż!",
      "Pyton syty, runda połknięta!",
      "Zimna krew, gorąca runda!",
      "Wszyscy w ścianie, a my dalej pełzniemy!",
      "Czysta linia, czysta wygrana!",
      "Król zakrętów wciąż na planszy!",
      "Slalom na szóstkę!",
      "Najdłuższy ogon, najtwardsze nerwy!",
      "Ta runda ma naszą skórę!"
    ],
    roundLoss: [
      "Zrzucamy skórę i gramy dalej!",
      "Runda uciekła, ogon został!",
      "Następna nasza! Szykuj zakręty!",
      "Rywale syczą z radości. Jeszcze chwilę!",
      "Mniej ścian, więcej zakrętów!",
      "Jeden supeł wiosny nie czyni!",
      "Wąż się zwija, żeby lepiej skoczyć!",
      "Pełzaliśmy jak nigdy, wyszło jak zawsze!",
      "Rozplątać ogon i do przodu!",
      "Ktoś tu miał ciaśniejsze zakręty!",
      "Plansza była dziś przeciwko nam!",
      "Nowa runda, czysta plansza!"
    ],
    gameWin: [
      "Mamy to! Król węży jest jeden!",
      "Cała plansza nasza!",
      "Najlepszy pyton w terrarium!",
      "Wygrana połknięta w całości!",
      "Koniec pełzania, czas na świętowanie!",
      "Rywale w supełkach, korona na głowie!",
      "Mistrzostwo zakrętu i omijania ścian!",
      "Ta skóra idzie do galerii sław!",
      "Syczcie głośno! Wygrywamy!",
      "Od jajka do mistrza planszy!",
      "Nie ma ściany, która nas zatrzyma!",
      "Złota łuska jest nasza!"
    ],
    gameLoss: [
      "Pytony, nic się nie stało!",
      "Rewanż! Ogony już się rwą!",
      "Korona tylko wypożyczona!",
      "Wracamy do terrarium po nową skórę!",
      "Tym razem to nas połknęli!",
      "Głowa do góry, ogon jeszcze wyżej!",
      "Ściany 1, my 0. Gramy dalej?",
      "Zakręty były ładne, punktów zabrakło!",
      "Jeszcze im zajedziemy drogę!",
      "Wąż przegrany, ale jaki elegancki!",
      "Trening czyni pytona!",
      "Ktoś musiał być zaskrońcem!"
    ]
  };

  const recent = [];

  function pick(event, name) {
    const options = CHEERS[event].filter(cheer => !recent.includes(cheer));
    const cheer = options[Math.floor(Math.random() * options.length)];
    recent.push(cheer);
    if (recent.length > 8) recent.shift();
    return cheer.replace("{name}", () => name);
  }

  const find = (state, id) => state.players.find(p => p.id === id);
  const sideOf = (state, player) => state.teamMode ? player.team : player.id;

  function sideScores(state) {
    return new Map(state.players.map(player =>
      [sideOf(state, player), state.teamMode ? state.teamScores[player.team] : player.score]));
  }

  function gameResult(final, myId) {
    const me = find(final, myId);
    if (!me) return null;
    const scores = sideScores(final);
    return scores.get(sideOf(final, me)) === Math.max(...scores.values()) ? pick("gameWin") : pick("gameLoss");
  }

  function roundStart(state) {
    const scores = sideScores(state);
    const top = Math.max(...scores.values());
    const maxGap = state.teamMode ? scores.size - 1 : 2; // A team gets a point for every team it outlives.
    return pick(top > 0 && state.target - top <= maxGap ? "matchPoint" : "roundStart");
  }

  return (previous, next, myId) => {
    if (!previous) return null;

    const sameRound = previous.round === next.round;

    if (next.phase === "Lobby")
      return previous.phase === "RoundEnd" && sameRound && next.banner ? gameResult(previous, myId) : null;

    if (next.phase === "Playing" && (previous.phase !== "Playing" || !sameRound))
      return roundStart(next);

    const me = find(next, myId);
    if (previous.phase !== "Playing" || !sameRound || !me?.inRound) return null;

    const isMySide = player => sideOf(next, player) === sideOf(next, me);
    const survivor = next.players.find(p => p.alive);
    if (next.phase === "RoundEnd" && survivor) return pick(isMySide(survivor) ? "roundWin" : "roundLoss");

    const crashed = next.players.filter(p => !p.alive && p.connected && find(previous, p.id)?.alive);
    if (crashed.includes(me)) return pick("myCrash");

    const teammate = crashed.find(isMySide);
    if (teammate) return pick("teammateCrash", teammate.name);

    return crashed.length > 0 && me.alive ? pick("opponentCrash", crashed[0].name) : null;
  };
})();
