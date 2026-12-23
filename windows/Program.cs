using System.Diagnostics;
using System.Media;
using System.Net;
using Microsoft.AspNetCore.StaticFiles;

static class Program
{
    const string Address = "http://127.0.0.1:18787";
    public static void OpenCabinet() =>
        Process.Start(new ProcessStartInfo(Address + "/") { UseShellExecute = true });

    [STAThread]
    static int Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        if (args.Contains("--check")) return AlarmChecks.Run();
        bool test = args.Contains("--test");
        bool trayOnly = args.Contains("--tray");
        using var mutex = new Mutex(true, test ? "PillKnows.Test" : "PillKnows.Desktop", out bool first);
        if (!first)
        {
            if (!trayOnly && !test) OpenCabinet();
            return test ? 1 : 0;
        }
        string directory = test ? Path.Combine(AppContext.BaseDirectory, "test-data") :
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PillKnows");
        string address = test ? "http://127.0.0.1:18788" : Address;
        try
        {
            var store = new AlarmStore(directory);
            store.Load();
            var app = Server(address, store);
            app.StartAsync().GetAwaiter().GetResult();
            try
            {
                using var tray = new AlarmTray(store, test ? directory : null);
                if (!trayOnly && !test) OpenCabinet();
                Application.Run(tray);
            }
            finally { app.StopAsync().GetAwaiter().GetResult(); }
            return 0;
        }
        catch (Exception ex)
        {
            if (test) File.WriteAllText(Path.Combine(AppContext.BaseDirectory, "test-error.txt"), ex.ToString());
            else MessageBox.Show("Windows alarms did not start. Check the app files and local port 18787.\n" +
                ex.Message, "PillKnows", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    static WebApplication Server(string address, AlarmStore store)
    {
        var builder = WebApplication.CreateSlimBuilder(new WebApplicationOptions {
            ContentRootPath = AppContext.BaseDirectory, WebRootPath = "wwwroot"
        });
        builder.Logging.ClearProviders();
        builder.WebHost.ConfigureKestrel(options => {
            options.Listen(IPAddress.Loopback, new Uri(address).Port);
            options.Limits.MaxRequestBodySize = 65536;
        });
        var app = builder.Build();
        string home = File.ReadAllText(Path.Combine(app.Environment.WebRootPath, "index.html"))
            .Replace("<head>", "<head><meta name=\"pillknows-windows\" content=\"1\">");
        app.Use(async (context, next) => {
            var request = context.Request;
            if (request.Host.Value != new Uri(address).Authority ||
                (request.Method == "POST" && (request.Headers.Origin != address || !request.HasJsonContentType())))
            {
                context.Response.StatusCode = 403;
                return;
            }
            context.Response.Headers["X-Frame-Options"] = "DENY";
            context.Response.Headers.CacheControl = "no-store";
            await next();
        });
        app.MapGet("/", () => Results.Content(home, "text/html"));
        app.MapPost("/windows/alarms", (Schedule schedule) => Results.StatusCode(store.Replace(schedule)));
        var types = new FileExtensionContentTypeProvider();
        types.Mappings[".traineddata"] = "application/octet-stream";
        app.UseStaticFiles(new StaticFileOptions { ContentTypeProvider = types });
        return app;
    }
}

sealed class AlarmTray : ApplicationContext
{
    readonly NotifyIcon icon;
    readonly System.Windows.Forms.Timer timer = new() { Interval = 1000 };
    readonly string? testDirectory;
    Form? alert;

    public AlarmTray(AlarmStore store, string? testDirectory)
    {
        this.testDirectory = testDirectory;
        var menu = new ContextMenuStrip();
        menu.Items.Add("Open PillKnows", null, (_, _) => Program.OpenCabinet());
        menu.Items.Add("Test alarm", null, (_, _) => ShowAlarm(true));
        menu.Items.Add("Reset alarms", null, (_, _) => {
            if (MessageBox.Show("Close PillKnows tabs first. Clear all Windows alarm times and release this browser pairing? " +
                "Reopening a cabinet with reminders enabled will restore its alarms.",
                "PillKnows", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return;
            try { store.Clear(); alert?.Close(); }
            catch (Exception e) { MessageBox.Show(e.Message, "Could not clear Windows alarms"); }
        });
        menu.Items.Add("Exit and pause alarms", null, (_, _) => ExitThread());
        icon = new NotifyIcon {
            Icon = SystemIcons.Information, Text = "PillKnows · Windows alarms",
            ContextMenuStrip = menu, Visible = testDirectory == null
        };
        icon.DoubleClick += (_, _) => Program.OpenCabinet();
        timer.Tick += (_, _) => {
            if (store.Ring(DateTime.Now)) ShowAlarm(false);
        };
        timer.Start();
    }

    void ShowAlarm(bool practice)
    {
        alert?.Close();
        var window = new Form {
            Text = practice ? "PillKnows · Test alarm" : "PillKnows · Reminder",
            StartPosition = FormStartPosition.CenterScreen, TopMost = true,
            FormBorderStyle = FormBorderStyle.FixedDialog, MaximizeBox = false,
            MinimizeBox = false, ClientSize = new Size(440, 180),
            BackColor = Color.FromArgb(252, 250, 243), ForeColor = Color.FromArgb(24, 59, 49),
            Font = new Font("Segoe UI", 12), AutoScaleMode = AutoScaleMode.Dpi
        };
        alert = window;
        var title = new Label { Text = practice ? "Test alarm" : "Scheduled time · " + DateTime.Now.ToShortTimeString(),
            AutoSize = true, Location = new Point(22, 18), Font = new Font("Segoe UI", 16, FontStyle.Bold) };
        var detail = new Label { Text = practice ? "This is a sound check only." : "Open Today to review your schedule.",
            AutoSize = true, Location = new Point(24, 64) };
        var open = new Button { Text = "Open PillKnows", Location = new Point(22, 116), Size = new Size(200, 44) };
        var dismiss = new Button { Text = "Dismiss", Location = new Point(236, 116), Size = new Size(180, 44) };
        window.Controls.AddRange([title, detail, open, dismiss]);
        open.Click += (_, _) => { window.Close(); Program.OpenCabinet(); };
        dismiss.Click += (_, _) => window.Close();
        window.CancelButton = dismiss;
        string wav = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows), "Media", "Alarm01.wav");
        using var check = testDirectory == null ? null : new SoundPlayer(wav);
        if (check != null && File.Exists(wav)) check.Load();
        var player = File.Exists(wav) ? new SoundPlayer(wav) : null;
        var chime = new System.Windows.Forms.Timer { Interval = 6000 };
        int remaining = practice ? 1 : 10;
        void Play()
        {
            if (testDirectory == null)
            {
                try
                {
                    if (player == null) SystemSounds.Exclamation.Play();
                    else { player.Load(); player.Play(); }
                }
                catch (Exception) { SystemSounds.Exclamation.Play(); }
            }
            if (--remaining <= 0) chime.Stop();
        }
        chime.Tick += (_, _) => Play();
        window.FormClosed += (_, _) => {
            chime.Dispose();
            player?.Stop();
            player?.Dispose();
            alert = null;
        };
        if (testDirectory != null)
        {
            // Exercise the real timer and form without sound or interrupting the desktop.
            window.Opacity = 0;
            window.ShowInTaskbar = false;
            window.TopMost = false;
            window.Shown += (_, _) => {
                File.WriteAllText(Path.Combine(testDirectory, "rang.txt"), title.Text);
                dismiss.PerformClick();
            };
        }
        window.Show();
        chime.Start();
        Play();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            timer.Dispose();
            alert?.Close();
            icon.Visible = false;
            icon.ContextMenuStrip?.Dispose();
            icon.Dispose();
        }
        base.Dispose(disposing);
    }
}
