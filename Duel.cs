namespace Curves;

public partial class Game
{
    private const int DuelDelayTicks = 3 * TicksPerSecond;
    private const int DuelTicks = 8 * TicksPerSecond;
    private const int MaxBoxSize = 500;
    private const int BoxesHeight = 700;
    private const int BoxWallThickness = 4;
    private const int BoxOwner = MaxPlayers + 1;
    private const int MaxBoxesInOneRow = 3;
    private const int BenchMargin = 25;

    private readonly List<int[]> _boxes = [];
    private bool _duelPending;
    private int _duelStartsAt;
    private int _duelEndsAt;
    private bool _cleared;

    private bool InDuel => _boxes.Count > 0;

    private void StartDuel()
    {
        _duelPending = false;
        var alive = _players.Where(p => p.Alive).ToArray();
        Random.Shared.Shuffle(alive);
        var (fights, bench) = MatchOpponents(alive);
        if (fights.Count == 0)
            return;

        _teleportsAt.Clear();
        _waitingForSound.Clear();
        _mops.Clear();
        _piles.Clear();
        Array.Clear(_owner);
        _cleared = true;
        _duelStartsAt = _tick + DuelDelayTicks;
        _duelEndsAt = _duelStartsAt + DuelTicks;

        var columns = fights.Count <= MaxBoxesInOneRow ? fights.Count : (fights.Count + 1) / 2;
        var rows = (fights.Count + columns - 1) / columns;
        var size = Math.Min(MaxBoxSize, Math.Min(Width / columns, BoxesHeight / rows));
        for (var i = 0; i < fights.Count; i++)
        {
            var row = i / columns;
            var boxesInRow = Math.Min(columns, fights.Count - row * columns);
            var left = (Width - boxesInRow * size) / 2 + i % columns * size;
            var top = (Height - rows * size) / 2 + row * size;
            _boxes.Add([left, top, size]);
            BuildWalls(left, top, size);

            var turn = Random.Shared.NextDouble() * 2 * Math.PI;
            for (var j = 0; j < fights[i].Count; j++)
            {
                var around = turn + j * 2 * Math.PI / fights[i].Count;
                MoveToDuel(
                    fights[i][j],
                    i,
                    left + size / 2.0 + Math.Cos(around) * size / 4,
                    top + size / 2.0 + Math.Sin(around) * size / 4,
                    around + Math.PI / 2);
            }
        }

        for (var i = 0; i < bench.Count; i++)
        {
            MoveToDuel(bench[i], null, (i + 1.0) * Width / (bench.Count + 1), Height - BenchMargin, -Math.PI / 2);
            var ticks = DuelDelayTicks + DuelTicks + WakeUpProtectionTicks;
            bench[i].Effects[PowerUpKind.Nap] = new Effect(_tick, _tick + ticks, ticks, 1);
        }
    }

    private (List<List<Player>> Fights, List<Player> Bench) MatchOpponents(Player[] alive)
    {
        var sides = alive.GroupBy(Side).Select(side => new Stack<Player>(side)).ToList();
        var fights = new List<List<Player>>();
        while (sides.Count(side => side.Count > 0) > 1)
            fights.Add(sides.OrderByDescending(side => side.Count).Take(2).Select(side => side.Pop()).ToList());

        var bench = sides.SelectMany(side => side).ToList();
        if (!_teamMode && fights.Count > 0)
        {
            fights[0].AddRange(bench);
            bench.Clear();
        }

        return (fights, bench);
    }

    private void MoveToDuel(Player player, int? box, double x, double y, double angle)
    {
        _portals.Add([Tenths(x), Tenths(y), Tenths(player.X), Tenths(player.Y)]);
        player.Box = box;
        (player.X, player.Y, player.Angle) = (x, y, angle);
        player.Effects.Clear();
        ApplyLaggingTurns(player);
        player.PressedTurn = 0;
        player.ShouldersReady = 0;
        player.JumpEndsAt = player.HurtsUntil = 0;
        player.Drawing = true;
        player.DistanceToGapChange = Random.Shared.Next(MinLineLength, MaxLineLength);
        player.Wrapped = true;
    }

    private void BuildWalls(int left, int top, int size)
    {
        for (var y = 0; y < size; y++)
        for (var x = 0; x < size; x++)
        {
            if (Math.Min(Math.Min(x, y), size - 1 - Math.Max(x, y)) < BoxWallThickness)
                _owner[(top + y) * Width + left + x] = BoxOwner;
        }
    }

    private bool IsDuelOver() =>
        _tick >= _duelEndsAt
        || _players.Where(p => p.Alive && p.Box != null)
            .GroupBy(p => p.Box)
            .All(box => box.Select(Side).Distinct().Count() < 2);

    private void EndDuel()
    {
        ClearBoxes();
        for (var cell = 0; cell < _owner.Length; cell++)
        {
            if (_owner[cell] == BoxOwner)
                _owner[cell] = 0;
        }

        foreach (var player in _players.Where(p => p.Alive && Has(p, PowerUpKind.Nap)))
            player.Effects[PowerUpKind.Nap] = player.Effects[PowerUpKind.Nap] with { ExpiresAt = _tick + WakeUpProtectionTicks };
    }

    private void ClearBoxes()
    {
        _boxes.Clear();
        _duelPending = false;
        _duelStartsAt = 0;
        foreach (var player in _players)
            player.Box = null;
    }
}
