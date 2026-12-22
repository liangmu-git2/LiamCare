// FullscreenSense - tiny read-only probe used by LiamCare's "pause breaks while a
// fullscreen app is in the foreground" feature (presentations, fullscreen videos, ...).
//
// It prints a single JSON object:
//   {"ok":true,"fullscreen":true|false,"process":"<exe name without .exe>","class":"<window class>"}
//
// The probe only reads local window state, never touches the network and exits immediately.
// Build (Windows, .NET Framework 4.x):
//   csc.exe /nologo /optimize+ /target:exe /out:FullscreenSense.exe FullscreenSense.cs
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

namespace FullscreenSense
{
    internal static class Program
    {
        [StructLayout(LayoutKind.Sequential)]
        private struct RECT
        {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct MONITORINFO
        {
            public int cbSize;
            public RECT rcMonitor;
            public RECT rcWork;
            public uint dwFlags;
        }

        [DllImport("user32.dll")]
        private static extern IntPtr GetForegroundWindow();

        [DllImport("user32.dll")]
        private static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);

        [DllImport("user32.dll")]
        private static extern IntPtr MonitorFromWindow(IntPtr hWnd, uint flags);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern bool GetMonitorInfoW(IntPtr hMonitor, ref MONITORINFO info);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int GetClassNameW(IntPtr hWnd, StringBuilder sb, int max);

        [DllImport("user32.dll")]
        private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);

        [DllImport("user32.dll")]
        private static extern bool IsWindowVisible(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern bool IsIconic(IntPtr hWnd);

        // Shell / Start menu / lock screen / our own windows never count as an app fullscreen.
        private static readonly string[] IgnoredProcesses = new string[] {
            "liamcare", "fullscreensense", "explorer", "searchhost",
            "shellexperiencehost", "startmenuexperiencehost", "lockapp"
        };

        private static readonly string[] IgnoredClasses = new string[] {
            "Progman", "WorkerW", "Shell_TrayWnd", "Shell_SecondaryTrayWnd",
            "Windows.UI.Core.CoreWindow", "MultitaskingViewFrame",
            "ForegroundStaging", "XamlExplorerHostIslandWindow", "EdgeUiInputTopWndClass"
        };

        private static int Main()
        {
            Console.Out.Write(Collect() + "\n");
            Console.Out.Flush();
            return 0;
        }

        private static string Collect()
        {
            bool fullscreen = false;
            string process = "";
            string cls = "";

            try
            {
                IntPtr hWnd = GetForegroundWindow();
                if (hWnd != IntPtr.Zero && IsWindowVisible(hWnd) && !IsIconic(hWnd))
                {
                    StringBuilder classBuilder = new StringBuilder(256);
                    GetClassNameW(hWnd, classBuilder, classBuilder.Capacity);
                    cls = classBuilder.ToString();

                    uint pid;
                    GetWindowThreadProcessId(hWnd, out pid);
                    if (pid != 0)
                    {
                        process = ProcessNameOf(pid);
                    }

                    bool ignored = Array.IndexOf(IgnoredClasses, cls) >= 0 ||
                                   Array.IndexOf(IgnoredProcesses, process) >= 0;
                    if (!ignored)
                    {
                        RECT rect;
                        if (GetWindowRect(hWnd, out rect))
                        {
                            // MONITOR_DEFAULTTONEAREST = 2
                            IntPtr hMonitor = MonitorFromWindow(hWnd, 2);
                            MONITORINFO info = new MONITORINFO();
                            info.cbSize = Marshal.SizeOf(typeof(MONITORINFO));
                            if (hMonitor != IntPtr.Zero && GetMonitorInfoW(hMonitor, ref info))
                            {
                                RECT mon = info.rcMonitor;
                                fullscreen = rect.Left <= mon.Left && rect.Top <= mon.Top &&
                                             rect.Right >= mon.Right && rect.Bottom >= mon.Bottom;
                            }
                        }
                    }
                }
            }
            catch
            {
                fullscreen = false;
            }

            StringBuilder json = new StringBuilder();
            json.Append("{\"ok\":true,\"fullscreen\":").Append(fullscreen ? "true" : "false");
            json.Append(",\"process\":\"").Append(Escape(process)).Append("\"");
            json.Append(",\"class\":\"").Append(Escape(cls)).Append("\"}");
            return json.ToString();
        }

        private static string ProcessNameOf(uint pid)
        {
            try
            {
                using (Process p = Process.GetProcessById((int)pid))
                {
                    return p.ProcessName.ToLowerInvariant();
                }
            }
            catch
            {
                return "";
            }
        }

        private static string Escape(string s)
        {
            if (s == null) return "";
            StringBuilder sb = new StringBuilder(s.Length + 8);
            foreach (char c in s)
            {
                switch (c)
                {
                    case '"': sb.Append("\\\""); break;
                    case '\\': sb.Append("\\\\"); break;
                    case '\b': sb.Append("\\b"); break;
                    case '\f': sb.Append("\\f"); break;
                    case '\n': sb.Append("\\n"); break;
                    case '\r': sb.Append("\\r"); break;
                    case '\t': sb.Append("\\t"); break;
                    default:
                        if (c < 0x20 || c > 0x7e)
                        {
                            sb.Append("\\u").Append(((int)c).ToString("x4"));
                        }
                        else
                        {
                            sb.Append(c);
                        }
                        break;
                }
            }
            return sb.ToString();
        }
    }
}