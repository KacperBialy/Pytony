using Curves;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls(builder.Configuration["urls"] ?? "http://0.0.0.0:5080");
builder.Services.AddSignalR();
builder.Services.AddSingleton<Game>();
builder.Services.AddHostedService(services => services.GetRequiredService<Game>());

var app = builder.Build();
var builtAt = File.GetLastWriteTimeUtc(typeof(Game).Assembly.Location);

app.MapGet("/", (HttpContext context, IWebHostEnvironment environment) =>
{
    context.Response.Headers.CacheControl = "no-cache";
    var page = File.ReadAllText(Path.Combine(environment.WebRootPath, "index.html"));
    return Results.Content(page.Replace("{version}", $"{builtAt:yyyyMMddHHmmss}"), "text/html; charset=utf-8");
});
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = context => context.Context.Response.Headers.CacheControl = "no-cache"
});
app.MapHub<GameHub>("/hub");
app.MapGet("/version", () => builtAt);
app.Run();
