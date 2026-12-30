namespace Curves;

public readonly record struct Effect(int Since, int ExpiresAt, int Ticks, int Level);

public class Player
{
    public required int Id { get; init; }
    public required string Token { get; init; }
    public string? ConnectionId { get; set; }
    public bool IsBot { get; init; }
    public bool IsPresent => IsBot || ConnectionId != null;
    public string Name { get; set; } = "";
    public int Team { get; set; }
    public int Skin { get; set; }
    public int Score { get; set; }
    public int ScoreAtRoundStart { get; set; }
    public int Takedowns { get; set; }

    public bool InRound { get; set; }
    public bool Alive { get; set; }
    public int DiedAt { get; set; }
    public bool WasRevived { get; set; }
    public double X { get; set; }
    public double Y { get; set; }
    public double Angle { get; set; }
    public int Turn { get; set; }
    public int PressedTurn { get; set; }
    public Queue<(int At, int Turn)> LaggingTurns { get; } = [];
    public bool Drawing { get; set; }
    public double DistanceToGapChange { get; set; }
    public Dictionary<PowerUpKind, Effect> Effects { get; } = [];
    public bool Moved { get; set; }
    public bool Wrapped { get; set; }
    public bool Stamped { get; set; }
    public int ShouldersReady { get; set; }
    public int? Box { get; set; }
    public int JumpEndsAt { get; set; }
    public int HurtsUntil { get; set; }
    public bool IsJumping => JumpEndsAt > 0;
}
