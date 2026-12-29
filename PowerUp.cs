namespace Curves;

public enum PowerUpKind
{
    Kebab,
    Pendolino,
    SickLeave,
    ChildBenefit,
    Janitor,
    Schengen,
    Nap,
    Tracksuit,
    Granny,
    Beer,
    Truck,
    CookieBanner,
    Nokia,
    Blackout,
    GhostMan,
    LeftHandTraffic,
    Drill,
    Pig,
    Snap,
    RadomLady,
    Teleport,
    Captcha,
    DogInTheManger,
    CutCable,
    Rip,
    Jumper,
    Swift,
    Nothing,
    Happening,
    Trip,
    RunAway,
    Resurrection,
    Duel
}

public enum PowerUpFrequency { Rare, Normal, Often, Crazy }

public class Mop(int y)
{
    public int X { get; set; }
    public int Y { get; } = y;
}

public record PowerUp(int Id, PowerUpKind Kind, int X, int Y)
{
    public static bool IsGood(PowerUpKind kind) => kind is <= PowerUpKind.Granny or PowerUpKind.Jumper or PowerUpKind.Swift or PowerUpKind.Resurrection;
}
