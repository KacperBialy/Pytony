namespace Curves;

public enum BotLevel { Easy, Normal, Hard }

public partial class Game
{
    private const int BotPathStepTicks = 2;
    private const int BlindBotSightTicks = 60;
    private const int BotMargin = 1;
    private const int BotRayLength = 160;
    private const int BotRayStep = 8;
    private const double OpennessWeight = 40;
    private const double PowerUpWeight = 45;
    private const double PowerUpReach = 500;
    private const double SteeringCost = 2;
    private static readonly string[] BotNames =
    [
        "Janusz", "Grażyna", "Seba", "Karyna", "Mirek", "Halina", "Brajan", "Dżesika",
        "Zenek", "Bożena", "Wiesiek", "Krystyna", "Heniek", "Danuta", "Zdzichu", "Jadzia"
    ];
    private static readonly double[] BotProbeAngles = [0, -0.8, 0.8, -1.6, 1.6];
    private static readonly double[] BotRayAngles = [0, -0.5, 0.5, -1, 1, -1.6, 1.6];

    // Each path is: steer this way, for this many ticks, then steer that way for as long again, then go straight.
    private static readonly (int First, int Ticks, int Second)[] BotPaths =
    [
        (0, 0, 0),
        .. from first in new[] { -1, 1 }
           from ticks in new[] { 8, 20, 41, 82 }
           from second in new[] { 0, -first }
           select (first, ticks, second),
        .. from second in new[] { -1, 1 }
           from ticks in new[] { 12, 25, 41 }
           select (0, ticks, second)
    ];

    private int _botCount;
    private BotLevel _botLevel = BotLevel.Normal;

    private (int ThinkTicks, int SightTicks, double Blunder, int ReactionTicks) BotSkill => _botLevel switch
    {
        BotLevel.Easy => (18, 36, 0.08, 2 * TicksPerSecond),
        BotLevel.Normal => (10, 75, 0.02, 3 * TicksPerSecond / 2),
        _ => (3, 170, 0, TicksPerSecond)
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
                Skin = FirstFreeSkin()
            });
        }

        BalanceBots();
    }

    private void BalanceBots()
    {
        var bots = _players.Where(p => p.IsBot).ToList();
        foreach (var bot in bots)
            bot.Team = -1;

        foreach (var bot in bots)
            bot.Team = SmallestTeam();
    }

    private void SteerBots(List<Player> alive)
    {
        foreach (var bot in alive.Where(p => p.IsBot))
        {
            if (TicksWith(bot, PowerUpKind.CookieBanner) > BotSkill.ReactionTicks)
                bot.Effects.Remove(PowerUpKind.CookieBanner);
            if (TicksWith(bot, PowerUpKind.Captcha) > 3 * BotSkill.ReactionTicks)
                bot.Effects.Remove(PowerUpKind.Captcha);

            if ((_tick + bot.Id) % BotSkill.ThinkTicks != 0)
                continue;

            var turn = Random.Shared.NextDouble() < BotSkill.Blunder
                ? Random.Shared.Next(-1, 2)
                : BestTurn(bot, alive);
            if (Has(bot, PowerUpKind.LeftHandTraffic) && TicksWith(bot, PowerUpKind.LeftHandTraffic) > BotSkill.ReactionTicks)
                turn = -turn;

            bot.Turn = turn;
            bot.PressedTurn = turn;
        }
    }

    private int TicksWith(Player player, PowerUpKind kind) =>
        player.Effects.TryGetValue(kind, out var expiresAt)
            ? _tick - (expiresAt - EffectSeconds[kind] * TicksPerSecond)
            : 0;

    private int BestTurn(Player bot, List<Player> alive)
    {
        var others = alive.Where(p => p != bot).ToList();
        var target = Has(bot, PowerUpKind.DogInTheManger)
            ? null
            : _powerUps
                .Where(u => u.Kind is not (PowerUpKind.Snap or PowerUpKind.Relocation))
                .MinBy(u => Distance((u.X, u.Y), (bot.X, bot.Y)));

        return BotPaths.MaxBy(path => RatePath(bot, path, others, target)).First;
    }

    private double RatePath(Player bot, (int First, int Ticks, int Second) path, List<Player> others, PowerUp? target)
    {
        var sight = BotSkill.SightTicks;
        if (Has(bot, PowerUpKind.Blackout) || Has(bot, PowerUpKind.Captcha) || Has(bot, PowerUpKind.Drill))
            sight = Math.Min(sight, BlindBotSightTicks);

        var onNokia = Has(bot, PowerUpKind.Nokia);
        var turnStep = TurnStep * (Has(bot, PowerUpKind.Truck) ? TruckTurnFactor : 1);
        var step = SpeedOf(bot) / TicksPerSecond;
        var radius = RadiusOf(bot);
        var wallsFrom = Math.Max(TicksLeft(bot, PowerUpKind.Schengen), TicksLeft(bot, PowerUpKind.Kebab));
        var trailsFrom = Math.Max(
            TicksLeft(bot, PowerUpKind.Kebab),
            Math.Max(TicksLeft(bot, PowerUpKind.Pendolino), TicksLeft(bot, PowerUpKind.Granny)));

        var (x, y, angle) = (bot.X, bot.Y, bot.Angle);
        var closest = target == null ? 0 : Distance((x, y), (target.X, target.Y));

        for (var tick = 1; tick <= sight; tick++)
        {
            if (onNokia)
                angle += (tick == 1 ? path.First : tick == path.Ticks + 1 ? path.Second : 0) * Math.PI / 2;
            else
                angle += (tick <= path.Ticks ? path.First : tick <= 2 * path.Ticks ? path.Second : 0) * turnStep;

            x += Math.Cos(angle) * step;
            y += Math.Sin(angle) * step;
            if (tick <= wallsFrom)
                (x, y) = ((x + Width) % Width, (y + Height) % Height);

            if (tick % BotPathStepTicks != 0)
                continue;

            if (tick > wallsFrom && (x < radius || y < radius || x > Width - radius || y > Height - radius))
                return tick;

            if (tick > trailsFrom && (MeetsTrail(bot, x, y, angle, radius, tick) || MeetsOther(x, y, radius, tick, others)))
                return tick;

            if (target != null)
                closest = Math.Min(closest, Distance((x, y), (target.X, target.Y)));
        }

        var reward = target == null ? 0 : PowerUpWeight * Math.Max(0, 1 - Math.Max(0, closest - PowerUpRadius) / PowerUpReach);
        return sight + reward + OpennessWeight * Openness(x, y, angle) - (path.First == 0 ? 0 : SteeringCost);
    }

    private int TicksLeft(Player player, PowerUpKind kind) =>
        player.Effects.TryGetValue(kind, out var expiresAt) ? expiresAt - _tick : 0;

    private bool MeetsTrail(Player bot, double x, double y, double angle, double radius, int ticksAhead)
    {
        foreach (var probe in BotProbeAngles)
        {
            var cellX = (int)(x + Math.Cos(angle + probe) * (radius + BotMargin));
            var cellY = (int)(y + Math.Sin(angle + probe) * (radius + BotMargin));
            if (cellX is < 0 or >= Width || cellY is < 0 or >= Height)
                continue;

            var cell = cellY * Width + cellX;
            if (_owner[cell] != 0
                && (_owner[cell] != bot.Id || _tick + ticksAhead - _stampedAt[cell] > OwnTrailGraceTicks))
                return true;
        }

        return false;
    }

    private static bool MeetsOther(double x, double y, double radius, int ticksAhead, List<Player> others)
    {
        foreach (var other in others)
        {
            var (dx, dy) = (x - other.X, y - other.Y);
            var (sin, cos) = Math.SinCos(other.Angle);
            var along = Math.Clamp(dx * cos + dy * sin, 0, SpeedOf(other) / TicksPerSecond * ticksAhead);
            if (Distance((dx, dy), (cos * along, sin * along)) < radius + RadiusOf(other) + BotMargin)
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
