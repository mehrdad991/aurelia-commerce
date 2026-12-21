using System.Diagnostics;
using System.Net.Sockets;

namespace Store.API.Services;

/// <summary>
/// Automatically starts the Next.js frontend (Store.Web on port 3000) when Store.API
/// runs in Development mode, if port 3000 is not already active. On a fresh clone the
/// frontend packages don't exist yet, so this installs them first instead of letting
/// `npm run dev` fail. All of it happens in the background: the API shouldn't sit
/// still for the minutes a first package download can take.
/// </summary>
public sealed class FrontendDevServerHostedService(
    IHostEnvironment env,
    IConfiguration config,
    ILogger<FrontendDevServerHostedService> logger) : IHostedService, IDisposable
{
    private readonly CancellationTokenSource _shutdown = new();
    private Process? _currentProcess;
    private Task? _startupTask;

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

        // Fire and forget on purpose, with the task kept so shutdown can wait for it.
        _startupTask = Task.Run(() => PrepareAndStartFrontendAsync(webProjectDir, _shutdown.Token));
        return Task.CompletedTask;
    }

    private async Task PrepareAndStartFrontendAsync(string webProjectDir, CancellationToken cancellationToken)
    {
        try
        {
            if (!FrontendPackagesInstalled(webProjectDir))
            {
                if (!await InstallFrontendPackagesAsync(webProjectDir, cancellationToken))
                    return;
            }

            // Installing takes a while, and someone may have started the
            // frontend by hand in the meantime.
            if (IsPortListening("127.0.0.1", 3000))
            {
                logger.LogInformation("Store.Web frontend is already running on http://localhost:3000.");
                return;
            }

            _currentProcess = StartNpm(webProjectDir, "npm run dev");
            if (_currentProcess is not null)
                logger.LogInformation(
                    "Started Store.Web Next.js dev server on http://localhost:3000 (PID: {Pid}). " +
                    "Watch for its \"Ready\" line below.", _currentProcess.Id);
        }
        catch (OperationCanceledException)
        {
            // The API is shutting down; there's nothing left to start.
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex,
                "Could not auto-start the Store.Web frontend. You can run it yourself with " +
                "\"npm install\" and then \"npm run dev\" in src/Store.Web.");
        }
    }

    // Checking for Next itself rather than just the node_modules folder, because
    // an install that died halfway leaves the folder behind without a working
    // frontend in it.
    private static bool FrontendPackagesInstalled(string webProjectDir) =>
        File.Exists(Path.Combine(webProjectDir, "node_modules", "next", "package.json"));

    private async Task<bool> InstallFrontendPackagesAsync(string webProjectDir, CancellationToken cancellationToken)
    {
        logger.LogInformation(
            "Frontend packages aren't installed yet, which is normal on a fresh clone. " +
            "Running npm install in src/Store.Web; the API keeps working while this downloads.");

        // npm install rather than npm ci, plus generous fetch retries: on a
        // connection that drops partway through, a second attempt picks up from
        // the cache instead of throwing the whole download away.
        const string installCommand =
            "npm install --fetch-retries=5 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000";

        for (var attempt = 1; attempt <= 2; attempt++)
        {
            _currentProcess = StartNpm(webProjectDir, installCommand);
            if (_currentProcess is null)
                return false;

            await _currentProcess.WaitForExitAsync(cancellationToken);
            var exitCode = _currentProcess.ExitCode;
            _currentProcess.Dispose();
            _currentProcess = null;

            if (exitCode == 0 && FrontendPackagesInstalled(webProjectDir))
            {
                logger.LogInformation("Frontend packages installed.");
                return true;
            }

            logger.LogWarning(
                "npm install didn't finish cleanly (attempt {Attempt} of 2, exit code {ExitCode}). " +
                "This is usually the network dropping the download rather than anything in the code.",
                attempt, exitCode);
        }

        logger.LogWarning(
            "Giving up on the automatic frontend startup for this run. The API is still up; " +
            "run \"npm install\" and then \"npm run dev\" in src/Store.Web when your connection settles.");
        return false;
    }

    private Process? StartNpm(string webProjectDir, string command)
    {
        var isWindows = OperatingSystem.IsWindows();
        var psi = new ProcessStartInfo
        {
            FileName = isWindows ? "cmd.exe" : "/bin/sh",
            Arguments = isWindows ? $"/c {command}" : $"-c \"{command}\"",
            WorkingDirectory = webProjectDir,
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true
        };

        var process = Process.Start(psi);
        if (process is null)
            return null;

        process.OutputDataReceived += (_, e) =>
        {
            if (!string.IsNullOrWhiteSpace(e.Data))
                logger.LogInformation("[Store.Web] {Line}", e.Data);
        };
        process.ErrorDataReceived += (_, e) =>
        {
            // Warning, not Debug. npm and Next report their real failures here,
            // and hiding them is how a fresh clone used to fail in silence.
            if (!string.IsNullOrWhiteSpace(e.Data))
                logger.LogWarning("[Store.Web] {Line}", e.Data);
        };
        process.BeginOutputReadLine();
        process.BeginErrorReadLine();
        return process;
    }

    public async Task StopAsync(CancellationToken cancellationToken)
    {
        // Cancel first so an install in progress doesn't go on to start a dev
        // server we're in the middle of shutting down, then kill whichever
        // process is actually running.
        await _shutdown.CancelAsync();
        StopCurrentProcess();

        if (_startupTask is not null)
        {
            // A short wait is enough; the process is already dead, and shutdown
            // shouldn't hang on a task that has nothing left to do.
            await Task.WhenAny(_startupTask, Task.Delay(TimeSpan.FromSeconds(5), CancellationToken.None));
        }
    }

    public void Dispose()
    {
        StopCurrentProcess();
        _shutdown.Dispose();
    }

    private void StopCurrentProcess()
    {
        if (_currentProcess is { HasExited: false })
        {
            try
            {
                _currentProcess.Kill(entireProcessTree: true);
            }
            catch
            {
                // Ignore cleanup exceptions
            }
        }
        _currentProcess?.Dispose();
        _currentProcess = null;
    }

    private static bool IsPortListening(string host, int port)
    {
        try
        {
            using var client = new TcpClient();
            var result = client.BeginConnect(host, port, null, null);
            if (!result.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(350)))
                return false;

            // EndConnect is what actually tells us the outcome. Checking
            // client.Connected on its own isn't enough, because a refused
            // connection can still leave it reporting true.
            client.EndConnect(result);
            return true;
        }
        catch
        {
            return false;
        }
    }
}
