namespace Curves;

public enum BotLevel { Easy, Normal, Hard }

public partial class Game
{
    private const int BotPathStepTicks = 2;
    private const int BlindBotSightTicks = 60;
    private const int BotMargin = 1;
    private const int BotRayLength = 160;
    private const int BotRayStep = 8;
    private const int RoomCell = 20;
    private const int RoomColumns = Width / RoomCell;
    private const int RoomRows = Height / RoomCell;
    private const int RoomProbeStep = 4;
    private const int EnoughRoom = 300;
    private const int AttackStepTicks = 5;
    private const int AttackSightTicks = 100;
    private const int AmbushLead = 60;
    private const double HumanAppeal = 2;
    private const double RoomWeight = 120;
    private const double OpennessWeight = 40;
    private const double PowerUpWeight = 140;
    private const double PowerUpReach = 700;
    private const double CutOffWeight = 400;
    private const double ChaseWeight = 120;
    private const double ChaseReach = 700;
    private const double SpareTeammateWeight = 400;
    private const int FlankDistance = 90;
    private const int LegTicks = 16;
    private const int MaxLegs = 12;
    private const int MaxLegsTried = 400;
    private const double SteeringCost = 2;
    private static readonly string[] BotNames =
    [
        "Janusz", "Grażyna", "Seba", "Karyna", "Mirek", "Halina", "Brajan", "Dżesika",
        "Zenek", "Bożena", "Wiesiek", "Krystyna", "Heniek", "Danuta", "Zdzichu", "Jadzia"
    ];
    private static readonly (double Cos, double Sin)[] BotProbes =
        [.. new[] { 0, -0.8, 0.8, -1.6, 1.6 }.Select(angle => (Math.Cos(angle), Math.Sin(angle)))];
    private static readonly double[] BotRayAngles = [0, -0.5, 0.5, -1, 1, -1.6, 1.6];

    // Each path is: steer this way, for this many ticks, then steer that way for as long again, then go straight.
    private static readonly (int First, int Ticks, int Second)[] BotPaths =
    [
        (0, 0, 0),
        .. from first in new[] { -1, 1 }
           from ticks in new[] { 7, 16, 33, 67 }
           from second in new[] { 0, -first }
           select (first, ticks, second),
        .. from second in new[] { -1, 1 }
           from ticks in new[] { 10, 20, 33 }
           select (0, ticks, second)
    ];

    private static readonly (int Turn, int Ticks)[] EscapePaths =
        [(0, 0), (-1, 16), (1, 16), (-1, 37), (1, 37), (-1, 81), (1, 81)];

    private readonly bool[] _roomTaken = new bool[RoomColumns * RoomRows];
    private readonly int[] _roomSeen = new int[RoomColumns * RoomRows];
    private readonly int[] _roomQueue = new int[EnoughRoom + 4];
    private int _roomSearch;
    private int _botCount;
    private BotLevel _botLevel = BotLevel.Normal;

    private readonly record struct Course(double X, double Y, double Cos, double Sin, double Step, double Radius);

    private record BotPlan(
        PowerUp? Target,
        Player? Victim,
        List<(double X, double Y)[]> VictimEscapes,
        List<(double X, double Y)[]> TeammateEscapes,
        int Flank);

    private readonly record struct BotMove(
        double Step,
        double Radius,
        double TurnStep,
        double Sway,
        bool OnNokia,
        int SwaysUntil,
        int WallsFrom,
        int TrailsFrom);

    private (int ThinkTicks, int SightTicks, double Blunder, int ReactionTicks, double Aggression) BotSkill => _botLevel switch
    {
        BotLevel.Easy => (18, 36, 0.08, 2 * TicksPerSecond, 0.2),
        BotLevel.Normal => (10, 75, 0.02, TicksPerSecond, 0.6),
        _ => (3, 180, 0, TicksPerSecond / 3, 1)
    };

    public void SetBots(string connectionId, int count)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId))
                return;

            _botCount = Math.Clamp(count, 0, MaxPlayers - _players.Count(p => !p.IsBot));
            SyncBots();
            SendState();
        }
    }

    public void SetBotLevel(string connectionId, BotLevel level)
    {
        lock (_lock)
        {
            if (!IsHostInLobby(connectionId) || !Enum.IsDefined(level))
                return;

            _botLevel = level;
            SendState();
        }
    }

    private void SyncBots()
    {
        var humans = _players.Count(p => !p.IsBot);
        var wanted = Host == null ? 0 : Math.Min(_botCount, MaxPlayers - humans);

        while (_players.Count - humans > wanted)
            _players.RemoveAt(_players.FindLastIndex(p => p.IsBot));

        while (_players.Count - humans < wanted)
        {
            _players.Add(new Player
            {
                Id = FreeId(),
                Token = Guid.NewGuid().ToString(),
                IsBot = true,
                Name = BotNames.Select(name => $"Bot {name}").First(name => _players.All(p => p.Name != name)),
                Team = SmallestTeam(),
                Skin = FirstFreeSkin()
            });
        }

        if (!_hostPicksTeams)
            BalanceBots();
    }

    private void BalanceBots()
    {
        var bots = _players.Where(p => p.IsBot).ToList();
        foreach (var bot in bots)
            bot.Team = NoTeam;

        foreach (var bot in bots)
            bot.Team = SmallestTeam();
    }

    private void SteerBots(List<Player> alive)
    {
        if (alive.Any(p => p.IsBot))
            MapRoom();

        foreach (var bot in alive.Where(p => p.IsBot))
        {
            if (TicksWith(bot, PowerUpKind.CookieBanner) > BotSkill.ReactionTicks)
                Dismiss(bot, PowerUpKind.CookieBanner);
            if (TicksWith(bot, PowerUpKind.Captcha) > 3 * BotSkill.ReactionTicks)
                Dismiss(bot, PowerUpKind.Captcha);

            if ((_tick + bot.Id) % BotSkill.ThinkTicks != 0)
                continue;

            var turn = Random.Shared.NextDouble() < BotSkill.Blunder
                ? Random.Shared.Next(-1, 2)
                : BestTurn(bot, alive);
            if (Has(bot, PowerUpKind.LeftHandTraffic) && TicksWith(bot, PowerUpKind.LeftHandTraffic) > BotSkill.ReactionTicks)
                turn = -turn;

            Steer(bot, turn);
        }
    }

    private int TicksWith(Player player, PowerUpKind kind) =>
        player.Effects.TryGetValue(kind, out var effect) ? _tick - effect.Since : 0;

    private int BestTurn(Player bot, List<Player> alive)
    {
        alive = alive.Where(p => p.Box == bot.Box).ToList();
        var others = alive.Where(p => p != bot).ToList();
        var courses = others.Select(CourseOf).ToArray();
        var team = alive.Where(p => p.IsBot && Side(p) == Side(bot)).ToList();
        var target = InDuel || Has(bot, PowerUpKind.DogInTheManger)
            ? null
            : _powerUps
                .Where(u => u.Kind != PowerUpKind.Snap && CanTake(bot, u.Kind) && team.All(p => Detour(p, u) >= Detour(bot, u)))
                .MinBy(u => Detour(bot, u));
        var victim = others
            .Where(p => Side(p) != Side(bot))
            .MinBy(p => team.Sum(mate => Distance((p.X, p.Y), (mate.X, mate.Y))) / (p.IsBot ? 1 : HumanAppeal));
        var teammate = others
            .Where(p => Side(p) == Side(bot))
            .MinBy(p => Distance((p.X, p.Y), (bot.X, bot.Y)));

        var plan = new BotPlan(
            target,
            victim,
            victim == null || IgnoresTrails(victim) ? [] : EscapesOf(victim),
            teammate == null || IgnoresTrails(teammate) ? [] : EscapesOf(teammate),
            FlankOf(bot, team, victim));

        var best = BotPaths
            .Select(path => (path.First, Rating: RatePath(bot, path, courses, plan)))
            .MaxBy(path => path.Rating);
        return best.Rating < SightOf(bot) && _botLevel == BotLevel.Hard ? WayOut(bot, courses) : best.First;
    }

    // Teammates hunt one victim together: one goes for the front, the others close the sides.
    private static int FlankOf(Player bot, List<Player> team, Player? victim)
    {
        if (victim == null || team.Count < 2)
            return 0;

        var order = team.OrderBy(p => SideStep(p, victim)).ToList();
        return Math.Sign(2 * order.IndexOf(bot) - (order.Count - 1));
    }

    private static double SideStep(Player player, Player victim) =>
        (player.Y - victim.Y) * Math.Cos(victim.Angle) - (player.X - victim.X) * Math.Sin(victim.Angle);

    // When every simple path ends in a crash, looks for any winding one that lasts longer.
    private int WayOut(Player bot, Course[] courses)
    {
        var move = MoveOf(bot);
        var trail = new (double X, double Y)[MaxLegs * LegTicks / BotPathStepTicks];
        var gracePoints = (int)Math.Min(trail.Length, OwnTrailGrace / (move.Step * BotPathStepTicks));
        var (longest, best, tried) = (-1, 0, 0);
        Explore(bot.X, bot.Y, bot.Angle, 0, 0);
        return best;

        void Explore(double x, double y, double angle, int leg, int first)
        {
            if (leg == MaxLegs || longest >= MaxLegs * LegTicks || tried > MaxLegsTried)
                return;

            foreach (var turn in (ReadOnlySpan<int>)[0, -1, 1])
            {
                tried++;
                var (legX, legY, legAngle) = (x, y, angle);
                var start = leg * LegTicks;
                var tick = start + 1;
                while (tick <= start + LegTicks)
                {
                    var steer = move.OnNokia && tick > start + 1 ? 0 : turn;
                    if (!TryStep(bot, move, courses, steer, tick, ref legX, ref legY, ref legAngle))
                        break;

                    if (tick % BotPathStepTicks == 0)
                    {
                        var point = tick / BotPathStepTicks - 1;
                        var older = Math.Max(0, point - gracePoints);
                        trail[point] = (legX, legY);
                        if (tick > move.TrailsFrom && Crosses(trail.AsSpan(0, older), trail[point], 2 * move.Radius))
                            break;
                    }

                    tick++;
                }

                var choice = leg == 0 ? turn : first;
                if (tick - 1 > longest)
                    (longest, best) = (tick - 1, choice);
                if (tick > start + LegTicks)
                    Explore(legX, legY, legAngle, leg + 1, choice);
            }
        }
    }

    private int SightOf(Player bot) =>
        Has(bot, PowerUpKind.Blackout) || Has(bot, PowerUpKind.Captcha) || Has(bot, PowerUpKind.Drill)
            || Has(bot, PowerUpKind.Trip)
            ? Math.Min(BotSkill.SightTicks, BlindBotSightTicks)
            : BotSkill.SightTicks;

    private BotMove MoveOf(Player bot) => new(
        SpeedOf(bot) / TicksPerSecond,
        RadiusOf(bot),
        TurnStep * TurnFactorOf(bot),
        SwayOf(bot),
        Has(bot, PowerUpKind.Nokia),
        _botLevel == BotLevel.Hard ? Math.Max(TicksLeft(bot, PowerUpKind.Beer), bot.HurtsUntil - _tick) : 0,
        Math.Max(
            Math.Max(TicksLeft(bot, PowerUpKind.Teleport), Math.Max(TicksLeft(bot, PowerUpKind.Nap), TicksLeft(bot, PowerUpKind.Resurrection))),
            Math.Max(TicksLeft(bot, PowerUpKind.Schengen), TicksLeft(bot, PowerUpKind.Kebab))),
        new[]
        {
            TicksLeft(bot, PowerUpKind.Teleport), TicksLeft(bot, PowerUpKind.Nap), TicksLeft(bot, PowerUpKind.Kebab),
            TicksLeft(bot, PowerUpKind.Pendolino), TicksLeft(bot, PowerUpKind.Granny),
            TicksLeft(bot, PowerUpKind.Resurrection),
            bot.IsJumping ? bot.JumpEndsAt - _tick : 0
        }.Max());

    // Moves one tick ahead, and returns false when that ends in a crash.
    private bool TryStep(Player bot, BotMove move, Course[] courses, int turn, int tick, ref double x, ref double y, ref double angle)
    {
        angle += move.OnNokia ? turn * Math.PI / 2 : turn * move.TurnStep;
        if (tick < move.SwaysUntil && !move.OnNokia)
            angle += Math.Sin((_tick + tick) * BeerSwayFrequency) * move.Sway * TurnStep;

        x += Math.Cos(angle) * move.Step;
        y += Math.Sin(angle) * move.Step;
        if (tick <= move.WallsFrom)
            (x, y) = ((x + Width) % Width, (y + Height) % Height);

        if (tick % BotPathStepTicks != 0)
            return true;

        var radius = move.Radius;
        if (tick > move.WallsFrom && (x < radius || y < radius || x > Width - radius || y > Height - radius))
            return false;

        return tick <= move.TrailsFrom
            || (!MeetsTrail(bot, x, y, angle, radius, tick * move.Step) && !MeetsOther(x, y, radius, tick, courses));
    }

    private static double Detour(Player bot, PowerUp powerUp)
    {
        var bearing = Math.Atan2(powerUp.Y - bot.Y, powerUp.X - bot.X) - bot.Angle;
        return Distance((powerUp.X, powerUp.Y), (bot.X, bot.Y))
            + Math.Abs(Math.IEEERemainder(bearing, 2 * Math.PI)) * Speed / (TurnStep * TicksPerSecond);
    }

    private double RatePath(Player bot, (int First, int Ticks, int Second) path, Course[] courses, BotPlan plan)
    {
        var sight = SightOf(bot);
        var move = MoveOf(bot);
        var target = plan.Target;
        var (x, y, angle) = (bot.X, bot.Y, bot.Angle);
        var caughtAt = sight;
        Span<(double X, double Y)> trail = stackalloc (double, double)[sight / AttackStepTicks];
        var trailLength = 0;
        var closest = target == null ? 0 : Distance((x, y), (target.X, target.Y));

        for (var tick = 1; tick <= sight; tick++)
        {
            var turn = move.OnNokia
                ? tick == 1 ? path.First : tick == path.Ticks + 1 ? path.Second : 0
                : tick <= path.Ticks ? path.First : tick <= 2 * path.Ticks ? path.Second : 0;
            if (!TryStep(bot, move, courses, turn, tick, ref x, ref y, ref angle))
                return tick;

            if (tick % AttackStepTicks == 0)
                trail[trailLength++] = (x, y);

            if (target == null)
                continue;

            closest = Math.Min(closest, Distance((x, y), (target.X, target.Y)));
            if (caughtAt == sight && closest < PowerUpRadius + move.Radius)
                caughtAt = tick;
        }

        var pickup = target == null
            ? 0
            : Math.Max(0, 1 - Math.Max(0, closest - PowerUpRadius) / PowerUpReach) + 1 - (double)caughtAt / sight;
        var attack = plan.Victim == null
            ? 0
            : CutOffWeight * CutOff(trail, plan.VictimEscapes, move.Radius)
                + ChaseWeight * Chase(x, y, sight, plan.Victim, plan.Flank);

        return sight
            + PowerUpWeight * pickup
            + BotSkill.Aggression * attack
            - SpareTeammateWeight * CutOff(trail, plan.TeammateEscapes, move.Radius)
            + RoomWeight * Room(x, y, trail)
            + OpennessWeight * Openness(x, y, angle)
            + SpareTeammateWeight
            - (path.First == 0 ? 0 : SteeringCost);
    }

    // Where the victim could go next, one point per attack step, up to the first thing already in the way.
    private List<(double X, double Y)[]> EscapesOf(Player victim)
    {
        var step = SpeedOf(victim) / TicksPerSecond;
        var radius = RadiusOf(victim);
        var escapes = new List<(double X, double Y)[]>();

        foreach (var (turn, ticks) in EscapePaths)
        {
            var (x, y, angle) = (victim.X, victim.Y, victim.Angle);
            var points = new List<(double X, double Y)>();
            for (var tick = 1; tick <= AttackSightTicks; tick++)
            {
                angle += tick <= ticks ? turn * TurnStep : 0;
                x += Math.Cos(angle) * step;
                y += Math.Sin(angle) * step;
                if (tick % AttackStepTicks != 0)
                    continue;

                if (x < radius || y < radius || x > Width - radius || y > Height - radius
                    || MeetsTrail(victim, x, y, angle, radius, tick * step))
                    break;

                points.Add((x, y));
            }

            escapes.Add([.. points]);
        }

        return escapes;
    }

    // The share of the victim's ways out that a line along this trail would close.
    private static double CutOff(ReadOnlySpan<(double X, double Y)> trail, List<(double X, double Y)[]> escapes, double radius)
    {
        var (open, closed) = (0, 0);
        foreach (var escape in escapes)
        {
            open += escape.Length;
            for (var i = 1; i < escape.Length; i++)
            {
                if (!Crosses(trail[..Math.Min(i, trail.Length)], escape[i], radius + Radius))
                    continue;

                closed += escape.Length - i;
                break;
            }
        }

        return open == 0 ? 0 : (double)closed / open;
    }

    private static bool Crosses(ReadOnlySpan<(double X, double Y)> trail, (double X, double Y) point, double reach)
    {
        foreach (var (x, y) in trail)
        {
            var (dx, dy) = (x - point.X, y - point.Y);
            if (dx * dx + dy * dy < reach * reach)
                return true;
        }

        return false;
    }

    private double Chase(double x, double y, int sight, Player victim, int flank)
    {
        var ambush = Ahead(victim, SpeedOf(victim) / TicksPerSecond * sight / 2 + AmbushLead);
        var (sin, cos) = Math.SinCos(victim.Angle);
        ambush = (ambush.X - sin * flank * FlankDistance, ambush.Y + cos * flank * FlankDistance);
        ambush = (Math.Clamp(ambush.X, AmbushLead, Width - AmbushLead), Math.Clamp(ambush.Y, AmbushLead, Height - AmbushLead));
        return Math.Max(0, 1 - Distance((x, y), ambush) / ChaseReach);
    }

    private void MapRoom()
    {
        Array.Clear(_roomTaken);
        for (var y = RoomProbeStep / 2; y < Height; y += RoomProbeStep)
        for (var x = RoomProbeStep / 2; x < Width; x += RoomProbeStep)
        {
            if (_owner[y * Width + x] != 0)
                _roomTaken[y / RoomCell * RoomColumns + x / RoomCell] = true;
        }
    }

    private static int RoomCellAt(double x, double y) =>
        Math.Clamp((int)y / RoomCell, 0, RoomRows - 1) * RoomColumns + Math.Clamp((int)x / RoomCell, 0, RoomColumns - 1);

    // How much free space can be reached from the end of this trail without crossing it, where 1 means enough not to be trapped.
    private double Room(double x, double y, ReadOnlySpan<(double X, double Y)> trail)
    {
        _roomSearch++;
        foreach (var point in trail)
            _roomSeen[RoomCellAt(point.X, point.Y)] = _roomSearch;

        var start = RoomCellAt(x, y);
        _roomQueue[0] = start;
        _roomSeen[start] = _roomSearch;
        var found = 1;

        for (var next = 0; next < found && found < EnoughRoom; next++)
        {
            var cell = _roomQueue[next];
            var column = cell % RoomColumns;
            if (column > 0)
                Visit(cell - 1);
            if (column < RoomColumns - 1)
                Visit(cell + 1);
            if (cell >= RoomColumns)
                Visit(cell - RoomColumns);
            if (cell < RoomColumns * (RoomRows - 1))
                Visit(cell + RoomColumns);
        }

        return Math.Min(1, (double)found / EnoughRoom);

        void Visit(int cell)
        {
            if (_roomTaken[cell] || _roomSeen[cell] == _roomSearch)
                return;

            _roomSeen[cell] = _roomSearch;
            _roomQueue[found++] = cell;
        }
    }

    private int TicksLeft(Player player, PowerUpKind kind) =>
        player.Effects.TryGetValue(kind, out var effect) ? effect.ExpiresAt - _tick : 0;

    private bool MeetsTrail(Player bot, double x, double y, double angle, double radius, double distanceAhead)
    {
        var (sin, cos) = Math.SinCos(angle);
        foreach (var probe in BotProbes)
        {
            var cellX = (int)(x + (cos * probe.Cos - sin * probe.Sin) * (radius + BotMargin));
            var cellY = (int)(y + (sin * probe.Cos + cos * probe.Sin) * (radius + BotMargin));
            if (cellX is < 0 or >= Width || cellY is < 0 or >= Height)
                continue;

            var cell = cellY * Width + cellX;
            if (_owner[cell] != 0
                && (_owner[cell] != bot.Id || _travelled[bot.Id] + distanceAhead - _stampedAt[cell] > OwnTrailGrace))
                return true;
        }

        return false;
    }

    private Course CourseOf(Player player) => new(
        player.X,
        player.Y,
        Math.Cos(player.Angle),
        Math.Sin(player.Angle),
        SpeedOf(player) / TicksPerSecond,
        RadiusOf(player));

    private static bool MeetsOther(double x, double y, double radius, int ticksAhead, Course[] courses)
    {
        foreach (var other in courses)
        {
            var (dx, dy) = (x - other.X, y - other.Y);
            var along = Math.Clamp(dx * other.Cos + dy * other.Sin, 0, other.Step * ticksAhead);
            var (offX, offY) = (dx - other.Cos * along, dy - other.Sin * along);
            var reach = radius + other.Radius + BotMargin;
            if (offX * offX + offY * offY < reach * reach)
                return true;
        }

        return false;
    }

    private double Openness(double x, double y, double angle)
    {
        var free = 0;
        foreach (var ray in BotRayAngles)
        {
            var (sin, cos) = Math.SinCos(angle + ray);
            for (var length = BotRayStep; length <= BotRayLength; length += BotRayStep)
            {
                var (rayX, rayY) = (x + cos * length, y + sin * length);
                if (rayX is < 0 or >= Width || rayY is < 0 or >= Height || _owner[(int)rayY * Width + (int)rayX] != 0)
                    break;

                free += BotRayStep;
            }
        }

        return (double)free / (BotRayLength * BotRayAngles.Length);
    }
}
