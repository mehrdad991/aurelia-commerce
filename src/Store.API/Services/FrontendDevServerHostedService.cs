using System.Diagnostics;
using System.Net.Sockets;

namespace Store.API.Services;

/// <summary>
/// Automatically starts the Next.js frontend (Store.Web on port 3000) when Store.API
/// is launched from Visual Studio (F5 / Ctrl+F5) in Development mode, if port 3000 is not already active.
/// </summary>
public sealed class FrontendDevServerHostedService(
    IHostEnvironment env,
    IConfiguration config,
    ILogger<FrontendDevServerHostedService> logger) : IHostedService, IDisposable
{
    private Process? _frontendProcess;

    public Task StartAsync(CancellationToken cancellationToken)
    {
        if (!env.IsDevelopment() || !config.GetValue("Frontend:AutoStartFromApi", true))
            return Task.CompletedTask;

        if (IsPortListening("127.0.0.1", 3000))
        {
            logger.LogInformation("Store.Web frontend is already running on http://localhost:3000.");
            return Task.CompletedTask;
        }

        var webProjectDir = Path.GetFullPath(Path.Combine(env.ContentRootPath, "..", "Store.Web"));
        if (!Directory.Exists(webProjectDir) || !File.Exists(Path.Combine(webProjectDir, "package.json")))
        {
            logger.LogWarning("Store.Web directory not found at {Path}. Skipping automatic frontend startup.", webProjectDir);
            return Task.CompletedTask;
        }

        try
        {
            var isWindows = OperatingSystem.IsWindows();
            var psi = new ProcessStartInfo
            {
                FileName = isWindows ? "cmd.exe" : "/bin/sh",
                Arguments = isWindows ? "/c npm run dev" : "-c \"npm run dev\"",
                WorkingDirectory = webProjectDir,
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = true,
                RedirectStandardError = true
            };

            _frontendProcess = Process.Start(psi);
            if (_frontendProcess != null)
            {
                _frontendProcess.OutputDataReceived += (_, e) =>
                {
                    if (!string.IsNullOrWhiteSpace(e.Data))
                        logger.LogInformation("[Store.Web] {Line}", e.Data);
                };
                _frontendProcess.ErrorDataReceived += (_, e) =>
                {
                    if (!string.IsNullOrWhiteSpace(e.Data))
                        logger.LogDebug("[Store.Web] {Line}", e.Data);
                };
                _frontendProcess.BeginOutputReadLine();
                _frontendProcess.BeginErrorReadLine();
                logger.LogInformation("Started Store.Web Next.js dev server on http://localhost:3000 (PID: {Pid}).", _frontendProcess.Id);
            }
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Could not auto-start Store.Web Next.js frontend.");
        }

        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken)
    {
        StopFrontendProcess();
        return Task.CompletedTask;
    }

    public void Dispose()
    {
        StopFrontendProcess();
    }

    private void StopFrontendProcess()
    {
        if (_frontendProcess is { HasExited: false })
        {
            try
            {
                _frontendProcess.Kill(entireProcessTree: true);
            }
            catch
            {
                // Ignore cleanup exceptions
            }
        }
        _frontendProcess?.Dispose();
        _frontendProcess = null;
    }

    private static bool IsPortListening(string host, int port)
    {
        try
        {
            using var client = new TcpClient();
            var result = client.BeginConnect(host, port, null, null);
            var success = result.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(350));
            return success && client.Connected;
        }
        catch
        {
            return false;
        }
    }
}
