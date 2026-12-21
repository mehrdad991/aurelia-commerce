using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Store.Infrastructure.Persistence;

namespace Store.Tests;

public sealed class TestWebApplicationFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string _connString = $"DataSource=file:aurelia_{Guid.NewGuid():N}?mode=memory&cache=shared";
    private SqliteConnection? _keepAliveConnection;

    public TestWebApplicationFactory()
    {
        Environment.SetEnvironmentVariable("ASPNETCORE_ENVIRONMENT", "Testing");
        Environment.SetEnvironmentVariable("Database__AutoMigrateAndSeed", "true");
        Environment.SetEnvironmentVariable("Frontend__AutoStartFromApi", "false");
        Environment.SetEnvironmentVariable("Jwt__SecretKey", $"test-{Guid.NewGuid():N}-{Guid.NewGuid():N}");
        Environment.SetEnvironmentVariable("Payments__MockGatewaySecret", $"test-{Guid.NewGuid():N}-{Guid.NewGuid():N}");
    }

    public async Task InitializeAsync()
    {
        _keepAliveConnection = new SqliteConnection(_connString);
        await _keepAliveConnection.OpenAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        builder.ConfigureServices(services =>
        {
            services.AddDbContext<StoreDbContext>(options =>
            {
                options.UseSqlite(_connString);
            });
        });
    }

    public new async Task DisposeAsync()
    {
        if (_keepAliveConnection != null)
            await _keepAliveConnection.DisposeAsync();

        await base.DisposeAsync();
    }
}
