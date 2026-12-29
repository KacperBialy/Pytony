# Curves

A multiplayer snake-style browser game with very Polish power-ups. Steer your line, don't hit anything, outlive everyone else.

> This is a just-for-fun project, made to play with friends. Don't expect anything serious here.

![Gameplay with six players](docs/gameplay.png)

## How to play

- Steer with `←` `→` or `A` `D`. On a phone, hold the left or right side of the screen.
- Everyone leaves a line behind. Hit a line or a wall and you are out for the round.
- Lines have small gaps you can slip through.
- You score a point for every opponent who crashes while you are still alive.
- In teams, the team scores one point for every opponent who crashes while at least one of its players is still alive.
- The first player or team to reach the target score with a lead of at least 2 points wins. Without that lead, the game goes on.

Up to 16 players, solo or in 2–4 teams, with 22 skins to choose from.

Short on players? The host can add bots in the lobby and set their level: easy, normal or hard. They go after power-ups, cut opponents off and work together in teams. A round ends as soon as only bots are left in it.

![Lobby](docs/lobby.png)

## Power-ups

The in-game names are in Polish, because that is half the fun.

**Green: good for you and your team**

| Power-up | What it does |
|---|---|
| Kebab | You get fat and ram through lines and walls |
| Pendolino | You speed through every line |
| L4 (sick leave) | You slow down |
| 800+ (child benefit) | Three more power-ups appear |
| Pacman | He eats a strip of the board |
| Schengen | Walls stop existing, you come out on the other side |
| Drzemka (nap) | You stop for a moment and nothing can hurt you |
| Dresik (tracksuit) | You go faster and shoulder through the first line |
| Babcia (granny) | You go slowly and push lines aside with your trolley |
| Dziura w drodze (pothole) | You fall in here and come out there |
| Baba z Radomia (lady from Radom) | All your team's lines disappear |

**Red: bad for your opponents**

| Power-up | What it does |
|---|---|
| Piwo (beer) | They sway |
| Tir z naczepą (truck) | They turn like a truck |
| RODO (GDPR) | They can't steer until they accept the cookies |
| Nokia 3310 | They can only turn by 90 degrees |
| Blackout | They only see what is right around them |
| Polskie drogi (Polish roads) | Their lines are full of holes |
| Anglik (Englishman) | Left is right and right is left |
| Wiertarka (drill) | Their screen shakes |
| Paśnik (feeder) | They get fat |
| Captcha | A captcha covers part of their board until they solve it |
| Pies ogrodnika (dog in the manger) | They can't pick up power-ups |

**Purple: affects everyone**

| Power-up | What it does |
|---|---|
| Snap Thanosa (Thanos snap) | A random half of the living players turns to dust, lines included. Whoever picks it up can be hit too |
| Przeprowadzka (moving house) | Everyone swaps places and can't crash for 2 seconds |

**Stacking**

Pick up the same power-up again while it still works and it stacks, up to three times. A `×2` or `×3` appears over the head.

- **Gets stronger, and the timer starts over:** Kebab, Pendolino, L4, Dresik, Piwo, Tir z naczepą, Blackout, Wiertarka, Paśnik. RODO and Captcha add another window to get through.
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

## Good to know

- **Slow computer?** Turn on `Lite` for a lower resolution and fewer effects.
- **Want a bigger board?** The full screen button hides everything except the board.
- **Install it as an app** with the `Install app` button in Chrome or Edge. This needs HTTPS or localhost.
- There is one shared room per server, and scores live in memory, so a restart resets the game.

## Tech

ASP.NET Core and SignalR on the server, plain JavaScript and canvas in the browser. The server runs the whole simulation at 60 ticks per second and broadcasts it 30 times per second. No database, no frontend build step.
