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
    Pothole,
    Beer,
    Truck,
    CookieBanner,
    Nokia,
    Blackout,
    PolishRoads,
    LeftHandTraffic,
    Drill,
    Pig,
    Snap,
    RadomLady,
    Relocation,
    Captcha,
    DogInTheManger
}

public class Mop(int y)
{
    public int X { get; set; }
    public int Y { get; } = y;
}

public record PowerUp(int Id, PowerUpKind Kind, int X, int Y)
{
    public static bool IsGood(PowerUpKind kind) => kind <= PowerUpKind.Pothole;
}
