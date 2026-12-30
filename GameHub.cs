using Microsoft.AspNetCore.SignalR;

namespace Curves;

public class GameHub(Game game) : Hub
{
    public override Task OnConnectedAsync()
    {
        game.Watch(Context.ConnectionId);
        return Task.CompletedTask;
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        game.Leave(Context.ConnectionId);
        return Task.CompletedTask;
    }

    public int Join(string token, string name) => game.Join(Context.ConnectionId, token, name);

    public void Turn(int direction, int sentAt) => game.Turn(Context.ConnectionId, direction, sentAt);

    public void AcceptCookies() => game.AcceptCookies(Context.ConnectionId);

    public void SolveCaptcha() => game.SolveCaptcha(Context.ConnectionId);

    public void SetTeam(int team) => game.SetTeam(Context.ConnectionId, team);

    public void AssignTeam(int playerId, int team) => game.AssignTeam(Context.ConnectionId, playerId, team);

    public void ShuffleTeams() => game.ShuffleTeams(Context.ConnectionId);

    public void SetHostPicksTeams(bool enabled) => game.SetHostPicksTeams(Context.ConnectionId, enabled);

    public void SetSkin(int skin) => game.SetSkin(Context.ConnectionId, skin);

    public void SetTeamMode(bool enabled) => game.SetTeamMode(Context.ConnectionId, enabled);

    public void SetTeamCount(int count) => game.SetTeamCount(Context.ConnectionId, count);

    public void SetPowerUps(bool enabled) => game.SetPowerUps(Context.ConnectionId, enabled);

    public void SetPowerUpFrequency(PowerUpFrequency frequency) => game.SetPowerUpFrequency(Context.ConnectionId, frequency);

    public void AllowPowerUps(PowerUpKind[] kinds, bool allowed) => game.AllowPowerUps(Context.ConnectionId, kinds, allowed);

    public void SetBots(int count) => game.SetBots(Context.ConnectionId, count);

    public void SetBotLevel(BotLevel level) => game.SetBotLevel(Context.ConnectionId, level);

    public void SetTarget(int target) => game.SetTarget(Context.ConnectionId, target);

    public void SetAutoTarget() => game.SetAutoTarget(Context.ConnectionId);

    public void Start() => game.Start(Context.ConnectionId);

    public void Stop() => game.Stop(Context.ConnectionId);
}
