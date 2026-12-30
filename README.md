# Curves

A multiplayer snake-style browser game with very Polish power-ups. Steer your line, don't hit anything, outlive everyone else.

> This is a just-for-fun project, made to play with friends. Don't expect anything serious here.

![Gameplay with six players](docs/gameplay.png)

## How to play

- Steer with `←` `→` or `A` `D`. On a phone, hold the left or right side of the screen.
- Everyone leaves a line behind. Hit a line or a wall and you are out for the round.
- Lines have small gaps you can slip through.
- You score a point for every opponent who crashes while you are still alive.
- In teams, a team scores one point for every team that is out before it. With four teams, the winner of the round gets 3 points, the second team 2, the third 1 and the last 0. Teams that go out at the same moment get the same.
- A player brought back by Wskrzeszenie doesn't give other players points for crashing again in the same round.
- The first player or team to reach the target score with a lead of at least 2 points wins. Without that lead, the game goes on.
- The target score adjusts itself in the lobby: 10 points for every opponent, or for every opposing team. The host can type in a different number, and "Auto" brings the automatic one back.
- After the game, the lobby shows the MVP: the player whose line took out the most opponents. A tie goes to the higher score.

Up to 16 players, solo or in 2–4 teams, with 22 skins to choose from. In teams, each skin gets an edge in the team colour. A ring marks your own snake at the start of a round and after everyone swaps places.

The first player in the lobby is the host, marked with a 👑 on the player list. The host picks the mode, the target score and the power-ups, and starts the game.

The lobby has a tab for each group of settings: the game and bots, the lineups (in teams only), the power-ups and your skin. An orange dot on the lineups tab means the teams aren't ready yet.

In teams, the host also puts players and bots into teams: by hand, or at random with the "Losuj" button. The game can start once everyone has a team. The host can also let the players choose their own teams, and then the bots even them out.

Short on players? The host can add bots in the lobby and set their level: easy, normal or hard. They go after power-ups, cut opponents off and work together in teams. A round ends as soon as only bots are left in it.

![Lobby](docs/lobby.png)

## Power-ups

The whole game is in Polish, because that is half the fun.

The icons, exact times and the power-ups that are gone are in the [power-up history](docs/power-ups.md) (in Polish).

**Green: good for you and your team**

| Power-up | What it does |
|---|---|
| Kebab | You get fat and ram through lines and walls |
| Pendolino | You speed through every line |
| L4 (sick leave) | You slow down |
| 800+ (child benefit) | Three more power-ups appear |
| Pacman | He eats a strip of the board |
| Schengen | Walls stop existing, you come out on the other side |
| Drzemka (nap) | You stop for 3 seconds and can't crash until 2 seconds after you wake up |
| Dresik (tracksuit) | You go faster and shoulder through the first line |
| Babcia (granny) | You go slowly and push lines aside with your trolley |
| Baba z Radomia (lady from Radom) | She packs her bags, and about 1.5 seconds later all your team's lines disappear |
| Paweł Jumper | You jump over the next line you hit, but the landing hurts: you sway for 2 seconds |
| Wskrzeszenie (resurrection) | One dead teammate comes down from heaven and plays on. Can't crash until 2 seconds after landing |

**Red: bad for your opponents**

| Power-up | What it does |
|---|---|
| Piwo (beer) | They sway |
| Tir z naczepą (truck) | They turn like a truck |
| RODO (GDPR) | They can't steer until they accept the cookies |
| Nokia 3310 | They can only turn by 90 degrees |
| Blackout | They only see what is right around them |
| Człowiek widmo (ghost man) | They leave no line behind them |
| Anglik (Englishman) | Left is right and right is left |
| Wiertarka (drill) | Their screen shakes |
| Paśnik (feeder) | They get fat |
| Captcha | A captcha covers part of their board until they solve it |
| Pies ogrodnika (dog in the manger) | They can't pick up power-ups |
| Urwany kabel (cut cable) | They lag: the picture stutters and their steering comes late |
| Ale urwał! (what a rip!) | The newest piece of each opponent's line is torn off |
| Matka wie? (does your mum know?) | The colours on their screen go wild and the background flashes |

**Purple: affects everyone**

| Power-up | What it does |
|---|---|
| Snap Thanosa (Thanos snap) | When Thanos snaps, about 3 seconds after the pickup, a random half of the living players turns to dust, lines included. Whoever picks it up can be hit too |
| Teleportacja (teleportation) | After a 3 second countdown, everyone swaps places through portals and can't crash for 2 seconds |
| Nie będzie niczego (there will be nothing) | Every power-up on the board disappears |
| Wiedz, że coś się dzieje (something is going on) | Everyone gets the same random effect |
| Uwaga, uciekać! (run!) | Everyone goes faster |
| Solówka (one-on-one) | All lines and effects disappear and everyone lands in a closed box with a random opponent. Nobody moves for 3 seconds, then they fight for up to 8. An odd player makes one fight a threesome, and in teams anyone without an opponent sleeps through it |

Wskrzeszenie only shows up in team games while someone has a dead teammate, and only a player with a dead teammate can pick it up. Solówka shows up half as often as the others, and only while at least three players are alive.

**Choosing power-ups**

In the lobby, the host can turn power-ups off, set how often they appear and tick which ones can appear. Everyone in the lobby can see the choice. Out of the box all of them are on.

- **Jak często (how often):** a new one every 4–10 seconds (Rzadko), 2–5 (Normalnie), 1–2.5 (Często) or about one per second (Szaleństwo). Często and Szaleństwo also fit more of them on the board.
- 800+ only adds power-ups that are ticked, and "Wiedz, że coś się dzieje" only picks effects that are ticked. If none of the ticked ones has a timed effect, it picks from all of them.

**Stacking**

Pick up the same power-up again while it still works and it stacks, up to three times. A `×2` or `×3` appears over the head.

- **Gets stronger, and the timer starts over:** Kebab, Pendolino, L4, Dresik, Piwo, Tir z naczepą, Blackout, Wiertarka, Paśnik, Urwany kabel, Matka wie?, "Uwaga, uciekać!". Paweł Jumper jumps one more line. RODO and Captcha add another window to get through.
- **Lasts longer:** all other timed effects, such as Schengen, Drzemka, Babcia, Nokia 3310 or Anglik.

## Run it

With the [.NET 10 SDK](https://dotnet.microsoft.com/download):

```bash
dotnet run -c Release
```

Then open http://localhost:5080.

With Docker:

```bash
PORT=8080 docker compose up -d --build
```

Then open http://localhost:8080.

Every push to `main` that changes the game also publishes an image for amd64 and arm64 to Docker Hub:

```bash
docker run -d -p 8080:5080 kacperbialy/pytony:latest
```

To play with friends over the internet without a server, use `play.sh`. It starts the game and opens a public [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) to it (needs `cloudflared`):

```bash
bash play.sh
```

To put it on your own server over SSH (needs `rsync` here and Docker there, the port defaults to 80):

```bash
bash deploy.sh user@server 8080
```

## Good to know

- **Slow computer?** Switch `Grafika` to `lekka` for a lower resolution and fewer effects.
- **Want a bigger board?** The full screen button hides everything except the board.
- **Too loud?** There is a volume slider and a mute button next to it. The browser remembers the volume.
- **Install it as an app** with the `Zainstaluj` button in Chrome or Edge. This needs HTTPS or localhost.
- There is one shared room per server, and scores live in memory, so a restart resets the game.

## Tech

ASP.NET Core and SignalR on the server, plain JavaScript and canvas in the browser. The server runs the whole simulation at 60 ticks per second and broadcasts it 30 times per second. No database, no frontend build step.

Sources of the recorded pickup sounds are listed in [docs/sounds.md](docs/sounds.md).
