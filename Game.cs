using System.Diagnostics;
using Microsoft.AspNetCore.SignalR;

namespace Curves;

public enum Phase { Lobby, Countdown, Playing, RoundEnd }

public partial class Game(IHubContext<GameHub> hub, IWebHostEnvironment environment) : BackgroundService
{
    private const int Width = 1200;
    private const int Height = 800;
    private const int TicksPerSecond = 60;
    private const double Radius = 4;
    private const double ThickRadius = 8;
    private const double ThickRadiusPerLevel = 2;
    private const int MaxLevel = 3;
    private const int GrannyPushRadius = 12;
    private const int GrannyPileDistance = 16;
    private const double PileRadius = 3;
    private const int ShoulderReach = 10;
    private const int ShoulderHoleRadius = 14;
    private const int ShoulderHoleMargin = 6;
    private const int LandingHoleRadius = 20;
    private const int LandingSpotsTried = 60;
    private const double LandingDistance = 200;
    private const int ResurrectionChances = 3;
    private const int MopHalfHeight = 50;
    private const int MopStep = 8;
    private const double HitTolerance = 1;
    private const double HeadOnTolerance = 0.05;
    private const int DeadHeadGraceTicks = TicksPerSecond / 6;
    private const double Speed = 95;
    private const double SickLeaveSpeedFactor = 0.6;
    private const double GrannySpeedFactor = 0.5;
    private const int WakeUpProtectionTicks = 2 * TicksPerSecond;
    private const double PendolinoSpeedFactor = 1.6;
    private const double TracksuitSpeedFactor = 1.4;
    private const double RunAwaySpeedFactor = 1.5;
    private const int JumpTicks = 7 * TicksPerSecond / 10;
    private const int HurtTicks = 2 * TicksPerSecond;
    private const int RipLength = 300;
    private const double TurnStep = Speed / 30 / TicksPerSecond;
    private const double TruckTurnFactor = 0.4;
    private const double BeerSwayFactor = 0.8;
    private const double BeerSwayFrequency = 0.12;
    private const int LagTicksPerLevel = TicksPerSecond / 5;
    private const double GapClearance = 16;
    private const int MinLineLength = 140;
    private const int MaxLineLength = 330;
    private const int BonusPowerUps = 3;
    private const int OwnTrailGrace = 32;
    private const int PowerUpRadius = 20;
    private const int MaxPowerUpsWithBonus = 24;
    private const int MinPowerUpDelayTicks = 2 * TicksPerSecond;
    private const int MaxPowerUpDelayTicks = 5 * TicksPerSecond;
    private const int CountdownTicks = 3 * TicksPerSecond;
    private const int TeleportDelayTicks = 3 * TicksPerSecond;
    private const int RoundEndTicks = 5 * TicksPerSecond / 2;
    private const int SpawnMargin = 120;
    private const int MaxPlayers = 16;
    private const int SkinCount = 22;
    private const int WinningLead = 2;
    private const int PointsPerOpposingSide = 10;
    private const int NoTeam = -1;
    private static readonly string[] TeamNames = ["Czerwoni", "Niebiescy", "Zieloni", "Żółci"];
    private static readonly PowerUpKind[] PowerUpKinds = Enum.GetValues<PowerUpKind>();
    private static readonly Dictionary<PowerUpFrequency, (double DelayFactor, int MaxPowerUps)> Frequencies = new()
    {
        [PowerUpFrequency.Rare] = (2, 6),
        [PowerUpFrequency.Normal] = (1, 6),
        [PowerUpFrequency.Often] = (0.5, 10),
        [PowerUpFrequency.Crazy] = (0.25, 16)
    };
    private static readonly Dictionary<PowerUpKind, int> EffectSeconds = new()
    {
        [PowerUpKind.Kebab] = 5,
        [PowerUpKind.Pendolino] = 3,
        [PowerUpKind.SickLeave] = 5,
        [PowerUpKind.Schengen] = 8,
        [PowerUpKind.Nap] = 5,
        [PowerUpKind.Tracksuit] = 5,
        [PowerUpKind.Granny] = 6,
        [PowerUpKind.Beer] = 6,
        [PowerUpKind.Truck] = 5,
        [PowerUpKind.CookieBanner] = 6,
        [PowerUpKind.Nokia] = 5,
        [PowerUpKind.Blackout] = 5,
        [PowerUpKind.GhostMan] = 6,
        [PowerUpKind.LeftHandTraffic] = 4,
        [PowerUpKind.Drill] = 5,
        [PowerUpKind.Pig] = 6,
        [PowerUpKind.Teleport] = 2,
        [PowerUpKind.Captcha] = 10,
        [PowerUpKind.DogInTheManger] = 5,
        [PowerUpKind.CutCable] = 5,
        [PowerUpKind.Jumper] = 10,
        [PowerUpKind.Trip] = 6,
        [PowerUpKind.RunAway] = 4,
        [PowerUpKind.Resurrection] = 4
    };

    // What "Wiedz, że coś się dzieje" picks from, as long as the host allows it. Teleport and Resurrection only protect those who have just landed somewhere.
    private static readonly PowerUpKind[] RandomEffects =
        [.. EffectSeconds.Keys.Where(kind => kind is not (PowerUpKind.Teleport or PowerUpKind.Resurrection))];

    // Picked up again while still active, these get stronger. All other effects last longer instead.
    private static readonly HashSet<PowerUpKind> StrongerKinds =
    [
        PowerUpKind.Kebab, PowerUpKind.Pendolino, PowerUpKind.SickLeave, PowerUpKind.Tracksuit,
        PowerUpKind.Beer, PowerUpKind.Truck, PowerUpKind.CookieBanner, PowerUpKind.Blackout,
        PowerUpKind.Drill, PowerUpKind.Pig, PowerUpKind.Captcha,
        PowerUpKind.CutCable, PowerUpKind.Jumper, PowerUpKind.Trip, PowerUpKind.RunAway
    ];

    // Seconds into the pickup sound at which the power-up takes effect. All others work at once, and so do these while their file is missing.
    private static readonly Dictionary<PowerUpKind, (string Clip, double Seconds)> SoundCues = new()
    {
        [PowerUpKind.Snap] = ("snap.m4a", 2.88),
        [PowerUpKind.RadomLady] = ("radomLady.m4a", 1.4),
        [PowerUpKind.RunAway] = ("runAway.m4a", 0.9),
        [PowerUpKind.Nothing] = ("nothing.m4a", 2.37),
        [PowerUpKind.Happening] = ("happening.m4a", 1.26)
    };

    private readonly Lock _lock = new();
    private readonly List<Player> _players = [];
    private readonly int[] _owner = new int[Width * Height];
    private readonly double[] _stampedAt = new double[Width * Height];
    private readonly double[] _travelled = new double[MaxPlayers + 1];

    private Phase _phase = Phase.Lobby;
    private bool _teamMode;
    private int _teamCount = 2;
    private bool _hostPicksTeams = true;
    private readonly int[] _teamScores = new int[TeamNames.Length];
    private readonly int[] _teamScoresAtRoundStart = new int[TeamNames.Length];
    private bool _powerUpsEnabled = true;
    private PowerUpFrequency _powerUpFrequency = PowerUpFrequency.Normal;
    private readonly HashSet<PowerUpKind> _allowedPowerUps = [.. PowerUpKinds];
    private readonly List<PowerUp> _powerUps = [];
    private readonly List<Mop> _mops = [];
    private readonly List<int[]> _holes = [];
    private readonly List<int[]> _piles = [];
    private readonly List<int[]> _steered = [];
    private readonly List<int[]> _mopped = [];
    private readonly List<int[]> _wiped = [];
    private readonly List<int[]> _ripped = [];
    private readonly List<int> _dusted = [];
    private readonly List<int> _revived = [];
    private readonly Queue<int> _teleportsAt = [];
    private readonly List<(int At, PowerUp PowerUp, Player Collector)> _waitingForSound = [];
    private readonly List<PowerUpKind> _picked = [];
    private bool _happened;
    private readonly List<int[]> _portals = [];
    private readonly List<object> _history = [];
    private int[][] _startPositions = [];
    private int _nextPowerUpId;
    private int _ticksToPowerUp;
    private int? _hostTarget;
    private int _targetAtStart;
    private string _banner = "";
    private string _mvp = "";
    private int _round;
    private int _tick;
    private int _phaseTicksLeft;
    private int _sidesAtStart;

    private Player? Host => _players.FirstOrDefault(p => p.ConnectionId != null);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(5));
        var clock = Stopwatch.StartNew();
        var tickLength = TimeSpan.FromSeconds(1.0 / TicksPerSecond);
        var nextTick = TimeSpan.Zero;

        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            if (clock.Elapsed - nextTick > TimeSpan.FromMilliseconds(250))
                nextTick = clock.Elapsed;

            while (nextTick <= clock.Elapsed)
            {
                nextTick += tickLength;
                lock (_lock)
                    Tick();
            }
        }
    }

    public void Watch(string connectionId)
    {
        lock (_lock)
        {
            _ = hub.Clients.Client(connectionId).SendAsync("state", StateMessage());
            _ = hub.Clients.Client(connectionId).SendAsync("round", RoundMessage());
            _ = hub.Clients.Client(connectionId).SendAsync("powerUps", _powerUps.ToArray());
        }
    }

    public int Join(string connectionId, string token, string name)
    {
        lock (_lock)
        {
            var player = _players.FirstOrDefault(p => p.Token == token || p.ConnectionId == connectionId);
            if (player == null)
            {
                if (_players.Count == MaxPlayers && _players.FindLast(p => p.IsBot && (!p.Alive || _phase == Phase.RoundEnd)) is { } bot)
                    _players.Remove(bot);
                if (_players.Count == MaxPlayers)
                    return 0;

                player = new Player { Id = FreeId(), Token = token, Team = SmallestTeam(), Skin = FirstFreeSkin() };
                _players.Add(player);
            }

            name = name.Trim();
            player.Name = name.Length == 0 ? $"Gracz {player.Id}" : name[..Math.Min(name.Length, 16)];
            player.ConnectionId = connectionId;
            if (_phase == Phase.Lobby)
                SyncBots();
            SendState();
            return player.Id;
        }
    }

    public void Leave(string connectionId)
    {
        lock (_lock)
        {
            var player = Find(connectionId);
            if (player == null)
                return;

            player.ConnectionId = null;
            player.LaggingTurns.Clear();
            player.Turn = 0;

            if (Host == null)
                AbandonGame();
            else if (_phase == Phase.Lobby)
            {
                _players.Remove(player);
                SyncBots();
            }
            else if (_phase == Phase.Playing && player.Alive)
                Kill([player]);

            SendState();
        }
    }

    public void Turn(string connectionId, int direction, int sentAt)
    {
        lock (_lock)
        {
            if (Find(connectionId) is not { } player)
                return;

            Steer(player, Math.Sign(direction));
            if (_phase == Phase.Playing)
                _steered.Add([player.Id, sentAt]);
        }
    }

    private void Steer(Player player, int turn)
    {
        if (Has(player, PowerUpKind.CutCable))
            player.LaggingTurns.Enqueue((_tick + LagTicksPerLevel * LevelOf(player, PowerUpKind.CutCable), turn));
        else
            ApplyTurn(player, turn);
    }

    // Once the lag is over, everything still on its way arrives at once, so that no key release gets lost.
    private void ApplyLaggingTurns(Player player)
    {
        while (player.LaggingTurns.TryPeek(out var next) && (_tick >= next.At || !Has(player, PowerUpKind.CutCable)))
            ApplyTurn(player, player.LaggingTurns.Dequeue().Turn);
    }

    private static void ApplyTurn(Player player, int turn)
    {
        if (player.IsBot || (turn != 0 && turn != player.Turn))
            player.PressedTurn = turn;

        player.Turn = turn;
    }

    public void AcceptCookies(string connectionId)
    {
        lock (_lock)
        {
            if (Find(connectionId) is { } player)
                Dismiss(player, PowerUpKind.CookieBanner);
        }
    }

    public void SolveCaptcha(string connectionId)
    {
        lock (_lock)
        {
            if (Find(connectionId) is { } player)
                Dismiss(player, PowerUpKind.Captcha);
        }
    }

    private void Dismiss(Player player, PowerUpKind kind)
    {
        if (LevelOf(player, kind) > 1)
            player.Effects[kind] = player.Effects[kind] with { Since = _tick, Level = LevelOf(player, kind) - 1 };
        else
            player.Effects.Remove(kind);
    }

    public void SetTeam(string connectionId, int team)
    {
        lock (_lock)
        {
            if (_phase != Phase.Lobby || _hostPicksTeams || team < 0 || team >= _teamCount || Find(connectionId) is not { } player)
                return;

            player.Team = team;
            BalanceBots();
            SendState();
        }
    }

    public void AssignTeam(string connectionId, int playerId, int team)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId) || !_hostPicksTeams || team < NoTeam || team >= _teamCount
                || _players.FirstOrDefault(p => p.Id == playerId) is not { } player)
                return;

            player.Team = team;
            SendState();
        }
    }

    public void ShuffleTeams(string connectionId)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId) || !_hostPicksTeams)
                return;

            var players = _players.ToArray();
            var teams = Enumerable.Range(0, _teamCount).ToArray();
            Random.Shared.Shuffle(players);
            Random.Shared.Shuffle(teams);
            for (var i = 0; i < players.Length; i++)
                players[i].Team = teams[i % teams.Length];

            SendState();
        }
    }

    public void SetHostPicksTeams(string connectionId, bool enabled)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId) || enabled == _hostPicksTeams)
                return;

            _hostPicksTeams = enabled;
            if (!enabled)
            {
                foreach (var player in _players.Where(p => !p.IsBot && p.Team == NoTeam))
                    player.Team = SmallestTeam();
                BalanceBots();
            }

            SendState();
        }
    }

    public void SetSkin(string connectionId, int skin)
    {
        lock (_lock)
        {
            var owner = _players.FirstOrDefault(p => p.Skin == skin);
            if (_phase != Phase.Lobby || skin is < 0 or >= SkinCount || owner is { IsBot: false }
                || Find(connectionId) is not { } player)
                return;

            if (owner != null)
                owner.Skin = player.Skin;
            player.Skin = skin;
            SendState();
        }
    }

    public void SetTeamMode(string connectionId, bool enabled)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId))
                return;

            _teamMode = enabled;
            SendState();
        }
    }

    public void SetTeamCount(string connectionId, int count)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId) || count == _teamCount || count < 2 || count > TeamNames.Length)
                return;

            _teamCount = count;
            var humans = _players.Where(p => !p.IsBot).ToList();
            for (var i = 0; i < humans.Count; i++)
                humans[i].Team = i % count;

            BalanceBots();
            SendState();
        }
    }

    public void SetPowerUps(string connectionId, bool enabled)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId))
                return;

            _powerUpsEnabled = enabled;
            SendState();
        }
    }

    public void SetPowerUpFrequency(string connectionId, PowerUpFrequency frequency)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId) || !Enum.IsDefined(frequency))
                return;

            _powerUpFrequency = frequency;
            SendState();
        }
    }

    public void AllowPowerUps(string connectionId, PowerUpKind[] kinds, bool allowed)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId))
                return;

            if (allowed)
                _allowedPowerUps.UnionWith(kinds.Where(Enum.IsDefined));
            else
                _allowedPowerUps.ExceptWith(kinds);
            SendState();
        }
    }

    public void SetTarget(string connectionId, int target)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId))
                return;

            _hostTarget = Math.Clamp(target, 1, 500);
            SendState();
        }
    }

    public void SetAutoTarget(string connectionId)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId))
                return;

            _hostTarget = null;
            SendState();
        }
    }

    public void Start(string connectionId)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId) || (_teamMode && !TeamsReady))
                return;

            ResetScores();
            _targetAtStart = Target;
            _round = 0;
            StartRound();
        }
    }

    public void Stop(string connectionId)
    {
        lock (_lock)
        {
            if (_phase == Phase.Lobby || Host?.ConnectionId != connectionId)
                return;

            AbandonGame();
            SendState();
        }
    }

    private Player? Find(string connectionId) => _players.FirstOrDefault(p => p.ConnectionId == connectionId);

    private bool IsHostInLobby(string connectionId) =>
        _phase == Phase.Lobby && Host?.ConnectionId == connectionId;

    private int Target => _phase == Phase.Lobby ? _hostTarget ?? AutoTarget : _targetAtStart;

    // The winner of a round gets a point per opposing side, so this keeps games similarly long for any number of sides.
    private int AutoTarget => PointsPerOpposingSide * Math.Max(1, SidesInLobby - 1);

    private int SidesInLobby => _players.Where(p => !_teamMode || p.Team != NoTeam).Select(Side).Distinct().Count();

    private bool TeamsReady =>
        _players.All(p => p.Team != NoTeam) && _players.Select(p => p.Team).Distinct().Count() > 1;

    private int Side(Player player) => _teamMode ? player.Team : player.Id;

    private string SideName(Player player) => _teamMode ? TeamNames[player.Team] : player.Name;

    private string Wins => _teamMode ? "wygrywają" : "wygrywa";

    private int FreeId() => Enumerable.Range(1, MaxPlayers).First(id => _players.All(p => p.Id != id));

    private int FirstFreeSkin() =>
        Enumerable.Range(0, SkinCount).First(skin => _players.All(p => p.Skin != skin));

    private int SmallestTeam() =>
        Enumerable.Range(0, _teamCount)
            .MinBy(team => _players.Count(p => p.Team == team));

    private void Tick()
    {
        switch (_phase)
        {
            case Phase.Countdown when --_phaseTicksLeft <= 0:
                _phase = Phase.Playing;
                SendState();
                break;
            case Phase.Playing:
                Advance();
                break;
            case Phase.RoundEnd when --_phaseTicksLeft <= 0:
                FinishRound();
                break;
        }
    }

    private void StartRound()
    {
        _round++;
        _tick = 0;
        _banner = "";
        Array.Clear(_owner);
        Array.Clear(_travelled);
        _powerUps.Clear();
        _mops.Clear();
        _holes.Clear();
        _piles.Clear();
        _steered.Clear();
        _mopped.Clear();
        _wiped.Clear();
        _ripped.Clear();
        _dusted.Clear();
        _revived.Clear();
        _teleportsAt.Clear();
        _waitingForSound.Clear();
        _happened = false;
        _portals.Clear();
        ClearBoxes();
        _cleared = false;
        _history.Clear();
        _teamScores.CopyTo(_teamScoresAtRoundStart, 0);
        _ticksToPowerUp = PowerUpDelay(MinPowerUpDelayTicks);

        foreach (var player in _players)
        {
            player.InRound = player.Alive = player.IsPresent;
            player.WasRevived = false;
            player.ScoreAtRoundStart = player.Score;
        }

        var spawned = new List<Player>();
        foreach (var player in _players.Where(p => p.InRound))
        {
            Spawn(player, spawned);
            spawned.Add(player);
        }

        _startPositions = spawned.Select(PositionMessage).ToArray();

        _sidesAtStart = _players.Where(p => p.InRound).Select(Side).Distinct().Count();
        _phase = Phase.Countdown;
        _phaseTicksLeft = CountdownTicks;
        SendState();
        _ = hub.Clients.All.SendAsync("round", RoundMessage());
        SendPowerUps();
    }

    private void Spawn(Player player, List<Player> others)
    {
        var (x, y) = Enumerable.Range(0, 30)
            .Select(_ => (
                X: (double)Random.Shared.Next(SpawnMargin, Width - SpawnMargin),
                Y: (double)Random.Shared.Next(SpawnMargin, Height - SpawnMargin)))
            .MaxBy(spot => others.Count == 0 ? 0 : others.Min(o => Math.Min(200, Distance(spot, (o.X, o.Y)))));

        player.X = x;
        player.Y = y;
        player.Angle = Math.Atan2(Height / 2.0 - y, Width / 2.0 - x) + (Random.Shared.NextDouble() - 0.5) * Math.PI;
        player.Drawing = true;
        player.DistanceToGapChange = Random.Shared.Next(MinLineLength, MaxLineLength);
        player.Effects.Clear();
        ApplyLaggingTurns(player);
        player.ShouldersReady = 0;
        player.JumpEndsAt = player.HurtsUntil = 0;
        player.Moved = false;
        player.Wrapped = player.Stamped = false;
    }

    private static double Distance((double X, double Y) a, (double X, double Y) b) =>
        Math.Sqrt((a.X - b.X) * (a.X - b.X) + (a.Y - b.Y) * (a.Y - b.Y));

    private void Advance()
    {
        _tick++;
        var alive = _players.Where(p => p.Alive).ToList();
        SteerBots(alive);

        foreach (var player in alive)
        {
            ExpireEffects(player);
            ApplyLaggingTurns(player);
            var step = SpeedOf(player) / TicksPerSecond;
            player.Angle += AngleChange(player);
            player.X += Math.Cos(player.Angle) * step;
            player.Y += Math.Sin(player.Angle) * step;
            if (IgnoresWalls(player))
                WrapAround(player);

            player.Moved = true;
            _travelled[player.Id] += step;

            player.DistanceToGapChange -= step;
            if (player.DistanceToGapChange <= 0)
            {
                player.Drawing = !player.Drawing;
                player.DistanceToGapChange = player.Drawing
                    ? Random.Shared.Next(MinLineLength, MaxLineLength)
                    : GapClearance + (Has(player, PowerUpKind.Kebab) ? 1 : 2) * RadiusOf(player);
            }
        }

        foreach (var player in alive.Where(p => p.ShouldersReady > 0 && Has(p, PowerUpKind.Tracksuit) && HitsTrail(p)))
        {
            player.ShouldersReady--;
            MakeHole(Ahead(player, ShoulderReach), Math.Max(ShoulderHoleRadius, (int)RadiusOf(player) + ShoulderHoleMargin));
        }

        foreach (var player in alive)
            Jump(player);

        var crashed = alive.Where(HasCrashed).ToList();
        CreditTakedowns(crashed);

        foreach (var player in alive.Where(p =>
            Has(p, PowerUpKind.Kebab) || (StandsStill(p) && !LeavesTrail(p))))
            Ram(player);

        foreach (var player in alive.Where(p => Has(p, PowerUpKind.Granny) && !StandsStill(p)))
            PushTrailsAside(player);

        MoveMops();

        foreach (var player in alive.Where(p => LeavesTrail(p) && !p.Wrapped))
            Stamp(player);

        if (crashed.Count > 0)
            Kill(crashed);

        if (_phase == Phase.Playing && _powerUpsEnabled)
            UpdatePowerUps();

        BroadcastPositions();

        if (crashed.Count > 0)
            SendState();
    }

    private double AngleChange(Player player)
    {
        if (StandsStill(player) || Has(player, PowerUpKind.CookieBanner))
        {
            player.PressedTurn = 0;
            return 0;
        }

        var direction = Has(player, PowerUpKind.LeftHandTraffic) ? -1 : 1;
        if (!Has(player, PowerUpKind.Nokia))
        {
            var sway = Math.Sin(_tick * BeerSwayFrequency) * SwayOf(player);
            var turn = player.Turn * direction * TurnFactorOf(player);
            return (turn + sway) * TurnStep;
        }

        var pressed = player.PressedTurn;
        player.PressedTurn = 0;
        return pressed * Math.PI / 2 * direction;
    }

    private void Jump(Player player)
    {
        if (player.IsJumping)
        {
            if (_tick < player.JumpEndsAt || HitsTrail(player))
                return;

            player.JumpEndsAt = 0;
            player.HurtsUntil = _tick + HurtTicks;
            Dismiss(player, PowerUpKind.Jumper);
        }
        else if (Has(player, PowerUpKind.Jumper) && !IgnoresTrails(player) && HitsTrail(player))
            player.JumpEndsAt = _tick + JumpTicks;
    }

    private static void WrapAround(Player player)
    {
        if (player.X is >= 0 and < Width && player.Y is >= 0 and < Height)
            return;

        player.X = (player.X + Width) % Width;
        player.Y = (player.Y + Height) % Height;
        player.Wrapped = true;
    }

    private bool HasCrashed(Player player) =>
        (!IgnoresWalls(player) && HitsWall(player)) || (!IgnoresTrails(player) && HitsTrail(player));

    private void CreditTakedowns(List<Player> crashed)
    {
        foreach (var victim in crashed.Where(p => !p.WasRevived && (IgnoresWalls(p) || !HitsWall(p))))
        {
            var hit = TrailsHitBy(victim).First();
            if (_players.Find(p => p.Id == _owner[hit]) is { } owner && Side(owner) != Side(victim))
                owner.Takedowns++;
        }
    }

    private static bool HitsWall(Player player)
    {
        var radius = RadiusOf(player);
        return player.X < radius || player.Y < radius || player.X > Width - radius || player.Y > Height - radius;
    }

    private bool HitsTrail(Player player) => TrailsHitBy(player).Any();

    private IEnumerable<int> TrailsHitBy(Player player)
    {
        var rammedBy = _players.Where(other => IsRammedBy(player, other)).ToList();
        return CellsAround(player.X, player.Y, RadiusOf(player) - HitTolerance)
            .Where(cell => IsObstacle(cell, player) && !rammedBy.Any(other => IsHeadOf(other, cell)));
    }

    private bool IsHeadOf(Player player, int cell) =>
        _owner[cell] == player.Id && _travelled[player.Id] - _stampedAt[cell] <= 2 * RadiusOf(player);

    private bool IsRammedBy(Player player, Player other) =>
        other != player
        && (other.Alive ? LeavesTrail(player) && !IgnoresTrails(other) : _tick - other.DiedAt <= DeadHeadGraceTicks)
        && Aim(other, player) - Aim(player, other) > HeadOnTolerance;

    private static double Aim(Player player, Player other) =>
        Math.Cos(Math.Atan2(other.Y - player.Y, other.X - player.X) - player.Angle);

    private bool IsObstacle(int cell, Player player) =>
        _owner[cell] != 0 && (_owner[cell] != player.Id || _travelled[player.Id] - _stampedAt[cell] > OwnTrailGrace);

    private static bool IgnoresWalls(Player player) =>
        Has(player, PowerUpKind.Schengen) || Has(player, PowerUpKind.Kebab) || Has(player, PowerUpKind.Teleport)
        || Has(player, PowerUpKind.Nap) || Has(player, PowerUpKind.Resurrection);

    private static bool IgnoresTrails(Player player) =>
        Has(player, PowerUpKind.Pendolino) || Has(player, PowerUpKind.Kebab) || Has(player, PowerUpKind.Granny)
        || Has(player, PowerUpKind.Teleport) || Has(player, PowerUpKind.Nap) || Has(player, PowerUpKind.Resurrection)
        || player.IsJumping;

    private static bool Has(Player player, PowerUpKind kind) => player.Effects.ContainsKey(kind);

    private static int LevelOf(Player player, PowerUpKind kind) => player.Effects.GetValueOrDefault(kind).Level;

    // Nappers and players coming down from heaven don't move, and stay protected for a while once they do.
    private bool StandsStill(Player player) =>
        _tick < _duelStartsAt || StandsStill(player, PowerUpKind.Nap) || StandsStill(player, PowerUpKind.Resurrection);

    private bool StandsStill(Player player, PowerUpKind kind) =>
        player.Effects.TryGetValue(kind, out var effect) && effect.ExpiresAt - _tick > WakeUpProtectionTicks;

    private static bool LeavesTrail(Player player) =>
        player.Drawing && !Has(player, PowerUpKind.Pendolino) && !Has(player, PowerUpKind.GhostMan)
        && !player.IsJumping;

    private static double RadiusOf(Player player) =>
        Math.Max(LevelOf(player, PowerUpKind.Kebab), LevelOf(player, PowerUpKind.Pig)) is > 0 and var level
            ? ThickRadius + (level - 1) * ThickRadiusPerLevel
            : Radius;

    private double SwayOf(Player player) =>
        BeerSwayFactor * Math.Max(LevelOf(player, PowerUpKind.Beer), IsHurt(player) ? 1 : 0);

    private bool IsHurt(Player player) => player.HurtsUntil > _tick;

    private static double TurnFactorOf(Player player) => Slowed(TruckTurnFactor, LevelOf(player, PowerUpKind.Truck));

    // Each level slows down less than the one before, so that nobody ever comes to a halt.
    private static double Slowed(double factor, int level) => 1 / (1 + (1 / factor - 1) * level);

    // Every level after the first adds half as much speed, so that a stack can still be steered.
    private static double SpedUp(double factor, int level) => level == 0 ? 1 : 1 + (factor - 1) * (level + 1) / 2;

    private double SpeedOf(Player player) =>
        Speed
        * (StandsStill(player) ? 0 : 1)
        * Slowed(SickLeaveSpeedFactor, LevelOf(player, PowerUpKind.SickLeave))
        * (Has(player, PowerUpKind.Granny) ? GrannySpeedFactor : 1)
        * SpedUp(PendolinoSpeedFactor, LevelOf(player, PowerUpKind.Pendolino))
        * SpedUp(TracksuitSpeedFactor, LevelOf(player, PowerUpKind.Tracksuit))
        * SpedUp(RunAwaySpeedFactor, LevelOf(player, PowerUpKind.RunAway));

    private void ExpireEffects(Player player)
    {
        foreach (var (kind, effect) in player.Effects)
        {
            var wouldCrash = kind switch
            {
                PowerUpKind.Pendolino or PowerUpKind.Granny => HitsTrail(player),
                PowerUpKind.Jumper => player.IsJumping,
                PowerUpKind.Schengen => HitsWall(player),
                PowerUpKind.Kebab or PowerUpKind.Teleport or PowerUpKind.Nap or PowerUpKind.Resurrection =>
                    HitsTrail(player) || HitsWall(player),
                _ => false
            };

            if (_tick >= effect.ExpiresAt && !wouldCrash)
                player.Effects.Remove(kind);
        }
    }

    private void UpdatePowerUps()
    {
        var changed = false;

        if (InDuel && IsDuelOver())
            EndDuel();

        if (_duelPending)
            StartDuel();

        if (_teleportsAt.TryPeek(out var teleportAt) && _tick >= teleportAt)
        {
            _teleportsAt.Dequeue();
            SwapPlaces();
        }

        foreach (var waiting in _waitingForSound.Where(w => _tick >= w.At).ToList())
        {
            _waitingForSound.Remove(waiting);
            Apply(waiting.PowerUp, waiting.Collector);
            changed = true;
            if (_phase != Phase.Playing)
                return;
        }

        if (InDuel)
            return;

        foreach (var player in _players.Where(p => p.Alive && !Has(p, PowerUpKind.DogInTheManger)))
        foreach (var powerUp in _powerUps.Where(u => IsTouching(player, u) && CanTake(player, u.Kind)).ToList())
        {
            if (!_powerUps.Remove(powerUp))
                continue;

            Take(powerUp, player);
            changed = true;
        }

        if (--_ticksToPowerUp <= 0)
        {
            _ticksToPowerUp = PowerUpDelay(Random.Shared.Next(MinPowerUpDelayTicks, MaxPowerUpDelayTicks));
            if (_powerUps.Count < Frequencies[_powerUpFrequency].MaxPowerUps)
                changed |= AddPowerUp();
        }

        if (changed)
            SendPowerUps();
    }

    private int PowerUpDelay(int ticks) => (int)(ticks * Frequencies[_powerUpFrequency].DelayFactor);

    private static bool IsTouching(Player player, PowerUp powerUp) =>
        Distance((player.X, player.Y), (powerUp.X, powerUp.Y)) < PowerUpRadius + RadiusOf(player);

    private bool CanTake(Player player, PowerUpKind kind) =>
        kind != PowerUpKind.Resurrection || DeadTeammates(player).Any();

    private IEnumerable<Player> DeadTeammates(Player player) =>
        _players.Where(p => p.InRound && !p.Alive && p.IsPresent && Side(p) == Side(player));

    private void Take(PowerUp powerUp, Player collector)
    {
        _picked.Add(powerUp.Kind);
        if (!SoundCues.TryGetValue(powerUp.Kind, out var cue) || !environment.WebRootFileProvider.GetFileInfo(cue.Clip).Exists)
        {
            Apply(powerUp, collector);
            return;
        }

        // The same sound starts over when it is picked up again, so the ones still waiting for it do too.
        var at = _tick + (int)(cue.Seconds * TicksPerSecond);
        for (var i = 0; i < _waitingForSound.Count; i++)
        {
            if (_waitingForSound[i].PowerUp.Kind == powerUp.Kind)
                _waitingForSound[i] = _waitingForSound[i] with { At = at };
        }

        _waitingForSound.Add((at, powerUp, collector));
    }

    private void Apply(PowerUp powerUp, Player collector)
    {
        if (powerUp.Kind == PowerUpKind.Resurrection)
        {
            Revive(collector);
            return;
        }

        if (powerUp.Kind == PowerUpKind.Janitor)
        {
            _mops.Add(new Mop(Math.Clamp(powerUp.Y, MopHalfHeight, Height - MopHalfHeight)));
            return;
        }

        if (powerUp.Kind == PowerUpKind.Snap)
        {
            TurnToDust(KillRandomHalf());
            return;
        }

        if (powerUp.Kind == PowerUpKind.Duel)
        {
            _duelPending = true;
            return;
        }

        if (powerUp.Kind == PowerUpKind.Teleport)
        {
            if (_players.Count(p => p.Alive) > 1)
                _teleportsAt.Enqueue(_tick + TeleportDelayTicks);
            return;
        }

        if (powerUp.Kind == PowerUpKind.RadomLady)
        {
            WipeTrails(_players.Where(p => Side(p) == Side(collector)).Select(p => p.Id).ToHashSet());
            return;
        }

        if (powerUp.Kind == PowerUpKind.Rip)
        {
            RipTrails(_players.Where(p => p.Alive && Side(p) != Side(collector)).ToList());
            return;
        }

        if (powerUp.Kind == PowerUpKind.Nothing)
        {
            _powerUps.Clear();
            return;
        }

        if (powerUp.Kind is PowerUpKind.Happening or PowerUpKind.RunAway)
        {
            _happened |= powerUp.Kind == PowerUpKind.Happening;
            var kind = powerUp.Kind == PowerUpKind.RunAway ? powerUp.Kind : RandomEffect();
            foreach (var player in _players.Where(p => p.Alive))
                Affect(player, kind);
            return;
        }

        if (powerUp.Kind == PowerUpKind.ChildBenefit)
        {
            for (var i = 0; i < BonusPowerUps && _powerUps.Count < MaxPowerUpsWithBonus; i++)
                AddPowerUp();
            return;
        }

        foreach (var player in _players.Where(p => p.Alive && Side(p) == Side(collector) == PowerUp.IsGood(powerUp.Kind)))
            Affect(player, powerUp.Kind);
    }

    private void Affect(Player player, PowerUpKind kind)
    {
        AddEffect(player, kind);
        player.PressedTurn = 0;
        if (kind == PowerUpKind.Tracksuit)
            player.ShouldersReady = LevelOf(player, kind) == 1 ? 1 : Math.Min(player.ShouldersReady + 1, MaxLevel);
    }

    private void AddEffect(Player player, PowerUpKind kind)
    {
        var ticks = EffectSeconds[kind] * TicksPerSecond;
        if (!player.Effects.TryGetValue(kind, out var current))
        {
            player.Effects[kind] = new Effect(_tick, _tick + ticks, ticks, 1);
            return;
        }

        if (!StrongerKinds.Contains(kind))
            ticks = Math.Min(Math.Max(0, current.ExpiresAt - _tick) + ticks, MaxLevel * ticks);

        player.Effects[kind] = new Effect(current.Since, _tick + ticks, ticks, Math.Min(current.Level + 1, MaxLevel));
    }

    private List<Player> KillRandomHalf()
    {
        var alive = _players.Where(p => p.Alive).ToArray();
        Random.Shared.Shuffle(alive);
        var victims = alive.Take(alive.Length / 2).ToList();
        Kill(victims);
        SendState();
        return victims;
    }

    private void Revive(Player collector)
    {
        var dead = DeadTeammates(collector).ToArray();
        if (dead.Length == 0)
            return;

        Random.Shared.Shuffle(dead);
        var player = dead.MinBy(p => p.IsBot)!;
        Spawn(player, []);
        (player.X, player.Y, player.Angle) = LandingPlace();
        player.Alive = player.WasRevived = true;
        player.Moved = player.Wrapped = true;
        player.PressedTurn = 0;
        AddEffect(player, PowerUpKind.Resurrection);
        MakeHole((player.X, player.Y), LandingHoleRadius);
        _dusted.Remove(player.Id);
        _revived.Add(player.Id);
        SendState();
    }

    // Away from everyone alive and with as much free space ahead as possible.
    private (double X, double Y, double Angle) LandingPlace()
    {
        var alive = _players.Where(p => p.Alive).ToList();
        return Enumerable.Range(0, LandingSpotsTried)
            .Select(_ => (
                X: (double)Random.Shared.Next(SpawnMargin, Width - SpawnMargin),
                Y: (double)Random.Shared.Next(SpawnMargin, Height - SpawnMargin),
                Angle: Random.Shared.NextDouble() * 2 * Math.PI))
            .MaxBy(place => Openness(place.X, place.Y, place.Angle)
                + alive.Min(p => Math.Min(LandingDistance, Distance((place.X, place.Y), (p.X, p.Y)))) / LandingDistance);
    }

    private void TurnToDust(List<Player> victims)
    {
        _revived.RemoveAll(id => victims.Any(p => p.Id == id));
        WipeTrails(victims.Select(p => p.Id).ToHashSet());
        _dusted.AddRange(victims.Select(p => p.Id));
        foreach (var victim in victims)
            victim.Stamped = false;
    }

    private bool AddPowerUp()
    {
        if (RandomKind() is not { } kind)
            return false;

        _powerUps.Add(new PowerUp(
            ++_nextPowerUpId,
            kind,
            Random.Shared.Next(40, Width - 40),
            Random.Shared.Next(40, Height - 40)));
        return true;
    }

    // With no timed effect allowed, all of them are, so that "Wiedz, że coś się dzieje" can also be played on its own.
    private PowerUpKind RandomEffect()
    {
        var allowed = RandomEffects.Where(_allowedPowerUps.Contains).ToArray();
        return Random.Shared.GetItems(allowed.Length > 0 ? allowed : RandomEffects, 1)[0];
    }

    // Resurrection only shows up while somebody can use it, and more often than the others, because that rarely lasts long.
    private PowerUpKind? RandomKind()
    {
        var chances = _players.Any(p => p.Alive && DeadTeammates(p).Any()) ? ResurrectionChances : 0;
        var isDuelAllowed = _players.Count(p => p.Alive) > 2 && Random.Shared.Next(2) == 0;
        var kinds = PowerUpKinds
            .Where(kind => kind != PowerUpKind.Resurrection && (kind != PowerUpKind.Duel || isDuelAllowed))
            .Concat(Enumerable.Repeat(PowerUpKind.Resurrection, chances))
            .Where(_allowedPowerUps.Contains)
            .ToArray();
        return kinds.Length > 0 ? Random.Shared.GetItems(kinds, 1)[0] : null;
    }

    private static (double X, double Y) Ahead(Player player, double distance) =>
        (player.X + Math.Cos(player.Angle) * distance, player.Y + Math.Sin(player.Angle) * distance);

    private void MakeHole((double X, double Y) center, int radius)
    {
        foreach (var cell in CellsAround(center.X, center.Y, radius))
            _owner[cell] = 0;

        _holes.Add([Tenths(center.X), Tenths(center.Y), radius]);
    }

    private void PushTrailsAside(Player player)
    {
        var center = Ahead(player, GrannyPushRadius);
        var (sin, cos) = Math.SinCos(player.Angle);
        var pushed = CellsAround(center.X, center.Y, GrannyPushRadius)
            .Where(cell => IsObstacle(cell, player))
            .Select(cell => (
                Owner: _owner[cell],
                Side: Math.Sign((cell / Width - player.Y) * cos - (cell % Width - player.X) * sin)))
            .Where(p => p.Side != 0)
            .GroupBy(p => p.Side)
            .Select(side => (Side: side.Key, side.First().Owner))
            .ToList();
        if (pushed.Count == 0)
            return;

        MakeHole(center, GrannyPushRadius);
        foreach (var (side, owner) in pushed)
        {
            var x = center.X - sin * side * GrannyPileDistance;
            var y = center.Y + cos * side * GrannyPileDistance;
            foreach (var cell in CellsAround(x, y, PileRadius))
            {
                _owner[cell] = owner;
                _stampedAt[cell] = _travelled[owner];
            }

            _piles.Add([Tenths(x), Tenths(y), owner, AngleOf(player)]);
        }
    }

    private void SwapPlaces()
    {
        var alive = _players.Where(p => p.Alive).ToArray();
        if (alive.Length < 2)
            return;

        Random.Shared.Shuffle(alive);
        var places = alive.Select(p => (p.X, p.Y, p.Angle)).ToArray();
        for (var i = 0; i < alive.Length; i++)
        {
            var player = alive[i];
            var (fromX, fromY, _) = places[i];
            (player.X, player.Y, player.Angle) = places[(i + 1) % places.Length];
            player.Wrapped = true;
            AddEffect(player, PowerUpKind.Teleport);
            MakeHole((player.X, player.Y), LandingHoleRadius);
            _portals.Add([Tenths(player.X), Tenths(player.Y), Tenths(fromX), Tenths(fromY)]);
        }
    }

    private void WipeTrails(HashSet<int> owners)
    {
        for (var y = 0; y < Height; y++)
        for (var x = 0; x < Width; x++)
        {
            var start = x;
            while (x < Width && owners.Contains(_owner[y * Width + x]))
                _owner[y * Width + x++] = 0;

            if (x > start)
                _wiped.Add([start, y, x - start]);
        }
    }

    // Tears off the newest part of each victim's line.
    private void RipTrails(List<Player> victims)
    {
        var spans = victims.ToDictionary(p => p.Id, _ => new List<int>());
        for (var y = 0; y < Height; y++)
        for (var x = 0; x < Width;)
        {
            var start = x;
            var owner = _owner[y * Width + x];
            if (!spans.TryGetValue(owner, out var ripped))
            {
                x++;
                continue;
            }

            while (x < Width && _owner[y * Width + x] == owner && _travelled[owner] - _stampedAt[y * Width + x] < RipLength)
                _owner[y * Width + x++] = 0;

            if (x > start)
                ripped.AddRange([start, y, x - start]);
            else
                x++;
        }

        _ripped.AddRange(spans.Values.Where(ripped => ripped.Count > 0).Select(ripped => ripped.ToArray()));
        foreach (var victim in victims)
            victim.Stamped = false;
    }

    private void MoveMops()
    {
        foreach (var mop in _mops)
        {
            for (var y = mop.Y - MopHalfHeight; y < mop.Y + MopHalfHeight; y++)
                Array.Clear(_owner, y * Width + mop.X, MopStep);

            _mopped.Add([mop.X, mop.Y]);
            mop.X += MopStep;
        }

        _mops.RemoveAll(mop => mop.X >= Width);
    }

    private void Ram(Player player)
    {
        foreach (var cell in CellsAround(player.X, player.Y, RadiusOf(player)))
            _owner[cell] = 0;
    }

    private void Stamp(Player player)
    {
        foreach (var cell in CellsAround(player.X, player.Y, RadiusOf(player)))
        {
            _owner[cell] = player.Id;
            _stampedAt[cell] = _travelled[player.Id];
        }

        player.Stamped = true;
    }

    private static IEnumerable<int> CellsAround(double centerX, double centerY, double radius)
    {
        var top = Math.Max(0, (int)(centerY - radius));
        var bottom = Math.Min(Height - 1, (int)(centerY + radius));
        var left = Math.Max(0, (int)(centerX - radius));
        var right = Math.Min(Width - 1, (int)(centerX + radius));

        for (var y = top; y <= bottom; y++)
        for (var x = left; x <= right; x++)
        {
            if (Distance((x + 0.5, y + 0.5), (centerX, centerY)) <= radius)
                yield return y * Width + x;
        }
    }

    private void Kill(List<Player> crashed)
    {
        foreach (var player in crashed)
        {
            player.Alive = false;
            player.DiedAt = _tick;
        }

        // Bringing a teammate back must not cost points, so only the first crash in a round counts.
        var scoring = crashed.Where(p => !p.WasRevived).ToList();
        foreach (var survivor in _players.Where(p => p.Alive))
            survivor.Score += scoring.Count(p => Side(p) != Side(survivor));

        var sidesLeft = _players.Where(p => p.Alive).GroupBy(Side).ToList();

        // With 4 teams this adds up to 3, 2, 1 and 0 points, from the winner to the first team out.
        if (_teamMode)
        {
            var teamsOut = crashed.Select(p => p.Team).Distinct().Count(team => sidesLeft.All(side => side.Key != team));
            foreach (var side in sidesLeft)
                _teamScores[side.Key] += teamsOut;
        }

        var onlyBotsLeft = !sidesLeft.Any(side => _players.Any(p => !p.IsBot && Side(p) == side.Key));
        if (sidesLeft.Count > (_sidesAtStart > 1 ? 1 : 0) && !onlyBotsLeft)
            return;

        _phase = Phase.RoundEnd;
        _phaseTicksLeft = RoundEndTicks;
        _banner = sidesLeft.Count == 1 ? $"{SideName(sidesLeft[0].First())} {Wins} rundę"
            : sidesLeft.Count > 1 ? "Boty wygrywają rundę"
            : _sidesAtStart > 1 ? "Remis" : "Kraksa";
    }

    private void FinishRound()
    {
        var sides = _players.GroupBy(Side)
            .Select(side => (Name: SideName(side.First()), Score: _teamMode ? _teamScores[side.Key] : side.First().Score))
            .OrderByDescending(side => side.Score)
            .ToList();

        if (sides[0].Score >= Target && (sides.Count == 1 || sides[0].Score - sides[1].Score >= WinningLead))
        {
            var mvp = _players.OrderByDescending(p => p.Takedowns).ThenByDescending(p => p.Score).First();
            BackToLobby($"{sides[0].Name} {Wins} grę!");
            _mvp = mvp.Takedowns > 0 ? $"MVP meczu: {mvp.Name} · skoszeni rywale: {mvp.Takedowns}" : "";
            SendState();
        }
        else
        {
            StartRound();
        }
    }

    private void AbandonGame()
    {
        BackToLobby("");
        ResetScores();
    }

    private void ResetScores()
    {
        foreach (var player in _players)
            player.Score = player.Takedowns = 0;
        Array.Clear(_teamScores);
    }

    private void BackToLobby(string banner)
    {
        _phase = Phase.Lobby;
        _banner = banner;
        _mvp = "";
        _players.RemoveAll(p => !p.IsPresent);
        SyncBots();

        foreach (var player in _players)
            player.InRound = player.Alive = false;
    }

    private void BroadcastPositions()
    {
        var moved = _players.Where(p => p.Moved).ToList();
        var message = new
        {
            moves = moved.Select(PositionMessage).ToArray(),
            holes = _holes.ToArray(),
            piles = _piles.ToArray(),
            steered = _steered.ToArray(),
            mops = _mopped.ToArray(),
            wiped = _wiped.ToArray(),
            ripped = _ripped.ToArray(),
            jumping = moved.Where(p => p.IsJumping).Select(p => p.Id).ToArray(),
            hurt = moved.Where(IsHurt).Select(p => p.Id).ToArray(),
            dusted = _dusted.ToArray(),
            revived = _revived.ToArray(),
            teleportMs = _teleportsAt.TryPeek(out var teleportAt) ? (teleportAt - _tick) * 1000 / TicksPerSecond : 0,
            cleared = _cleared,
            happened = _happened,
            boxes = _boxes.ToArray(),
            duelStartsMs = Math.Max(0, _duelStartsAt - _tick) * 1000 / TicksPerSecond,
            duelMs = InDuel ? (_duelEndsAt - _tick) * 1000 / TicksPerSecond : 0,
            portals = _portals.ToArray()
        };
        _history.Add(message);
        _ = hub.Clients.All.SendAsync("tick", message);

        _holes.Clear();
        _piles.Clear();
        _steered.Clear();
        _mopped.Clear();
        _wiped.Clear();
        _ripped.Clear();
        _dusted.Clear();
        _revived.Clear();
        _portals.Clear();
        _cleared = _happened = false;
        foreach (var player in moved)
            player.Moved = player.Wrapped = player.Stamped = false;
    }

    private int[] PositionMessage(Player player) =>
    [
        player.Id,
        Hundredths(player.X),
        Hundredths(player.Y),
        player.Stamped && !player.Wrapped ? 1 : 0,
        AngleOf(player),
        (int)RadiusOf(player),
        (int)SpeedOf(player),
        player.Effects.Keys.Sum(kind => 1 << (int)kind),
        .. player.Effects.OrderBy(effect => effect.Key).Select(effect => PercentLeft(effect.Value)),
        .. player.Effects.OrderBy(effect => effect.Key).Select(effect => effect.Value.Level)
    ];

    private int PercentLeft(Effect effect) =>
        Math.Max(0, (effect.ExpiresAt - _tick) * 100 / effect.Ticks);

    private static int Tenths(double value) => (int)Math.Round(value * 10);

    private static int Hundredths(double value) => (int)Math.Round(value * 100);

    private static int AngleOf(Player player) => (int)Math.Round(player.Angle * 1000);

    private void SendState() => _ = hub.Clients.All.SendAsync("state", StateMessage());

    private void SendPowerUps()
    {
        _ = hub.Clients.All.SendAsync("powerUps", _powerUps.ToArray(), _picked.ToArray());
        _picked.Clear();
    }

    private object StateMessage() => new
    {
        phase = _phase.ToString(),
        teamMode = _teamMode,
        teamCount = _teamCount,
        hostPicksTeams = _hostPicksTeams,
        teamScores = _teamScores.ToArray(),
        teamGains = _teamScores.Zip(_teamScoresAtRoundStart, (now, before) => now - before).ToArray(),
        target = Target,
        autoTarget = _hostTarget == null,
        powerUps = _powerUpsEnabled,
        powerUpFrequency = (int)_powerUpFrequency,
        allowedPowerUps = _allowedPowerUps.Order().ToArray(),
        bots = _players.Count(p => p.IsBot),
        maxBots = MaxPlayers - _players.Count(p => !p.IsBot),
        botLevel = (int)_botLevel,
        banner = _banner,
        mvp = _mvp,
        round = _round,
        startsInMs = _phase == Phase.Countdown ? _phaseTicksLeft * 1000 / TicksPerSecond : 0,
        hostId = Host?.Id ?? 0,
        players = _players.Select(p => new
        {
            id = p.Id,
            name = p.Name,
            team = p.Team,
            skin = p.Skin,
            score = p.Score,
            gain = p.Score - p.ScoreAtRoundStart,
            alive = p.Alive,
            inRound = p.InRound,
            connected = p.IsPresent,
            isBot = p.IsBot
        }).ToArray()
    };

    private object RoundMessage() => new { start = _startPositions, history = _history.ToArray() };
}
