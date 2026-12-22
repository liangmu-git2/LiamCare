// MeetingSense - tiny read-only probe used by LiamCare's "pause breaks while in a
// meeting" feature (Tencent Meeting / WeMeet and DingTalk).
//
// It prints a single JSON object describing:
//   - visible top-level windows that belong to meeting apps (pid, exe, class, title, minimized)
//   - apps that currently hold the microphone or the webcam (Windows ConsentStore, LastUsedTimeStop == 0)
//   - process names that currently have an *active* audio playback / capture session
//     on the default speakers / microphone (Windows Core Audio)
//
// The probe only reads local state, it never touches the network and exits immediately.
// Build (Windows, .NET Framework 4.x):
//   csc.exe /nologo /optimize+ /target:exe /out:MeetingSense.exe MeetingSense.cs
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using Microsoft.Win32;

namespace MeetingSense
{
    internal static class Program
    {
        // Process names (lower-case, without .exe) of the meeting applications we watch.
        private static readonly string[] TargetNames = new string[] { "wemeetapp", "dingtalk", "tblive" };

        private static int Main()
        {
            string json = Collect();
            Console.Out.Write(json + "\n");
            Console.Out.Flush();
            return 0;
        }

        private static string Collect()
        {
            Dictionary<uint, string> running = FindTargetProcesses();
            List<string> windows = new List<string>();
            List<string> renderActive = new List<string>();
            List<string> captureActive = new List<string>();
            List<string> micInUse = ReadActiveConsentStore("microphone");
            List<string> camInUse = ReadActiveConsentStore("webcam");

            if (running.Count > 0)
            {
                CollectWindows(running, windows);
                CollectActiveAudioSessions(renderActive, captureActive);
            }

            DateTime epoch = new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc);
            long now = (long)(DateTime.UtcNow - epoch).TotalMilliseconds;

            StringBuilder sb = new StringBuilder();
            sb.Append("{\"ok\":true,\"now\":").Append(now);
            sb.Append(",\"targetsRunning\":").Append(running.Count > 0 ? "true" : "false");
            sb.Append(",\"windows\":[");
            AppendFragments(sb, windows);
            sb.Append("],\"micInUse\":[");
            AppendQuotedStrings(sb, micInUse);
            sb.Append("],\"camInUse\":[");
            AppendQuotedStrings(sb, camInUse);
            sb.Append("],\"renderActive\":[");
            AppendQuotedStrings(sb, renderActive);
            sb.Append("],\"captureActive\":[");
            AppendQuotedStrings(sb, captureActive);
            sb.Append("]}");
            return sb.ToString();
        }

        // ---------------- processes / windows ----------------

        private static Dictionary<uint, string> FindTargetProcesses()
        {
            Dictionary<uint, string> running = new Dictionary<uint, string>();
            Process[] processes;
            try
            {
                processes = Process.GetProcesses();
            }
            catch
            {
                return running;
            }
            foreach (Process p in processes)
            {
                try
                {
                    string name = p.ProcessName.ToLowerInvariant();
                    if (Array.IndexOf(TargetNames, name) >= 0)
                    {
                        running[(uint)p.Id] = name;
                    }
                }
                catch
                {
                    // process exited or is not accessible, ignore
                }
                finally
                {
                    p.Dispose();
                }
            }
            return running;
        }

        private delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

        [DllImport("user32.dll")]
        private static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lParam);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int GetWindowTextW(IntPtr hWnd, StringBuilder sb, int max);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int GetClassNameW(IntPtr hWnd, StringBuilder sb, int max);

        [DllImport("user32.dll")]
        private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);

        [DllImport("user32.dll")]
        private static extern bool IsWindowVisible(IntPtr hWnd);

        [DllImport("user32.dll")]
        private static extern bool IsIconic(IntPtr hWnd);

        private static void CollectWindows(Dictionary<uint, string> running, List<string> output)
        {
            EnumWindows(delegate(IntPtr hWnd, IntPtr lParam)
            {
                try
                {
                    if (!IsWindowVisible(hWnd)) return true;
                    uint pid;
                    GetWindowThreadProcessId(hWnd, out pid);
                    string exe;
                    if (!running.TryGetValue(pid, out exe)) return true;
                    if (GetWindowTextLengthW(hWnd) == 0) return true;
                    StringBuilder title = new StringBuilder(512);
                    GetWindowTextW(hWnd, title, title.Capacity);
                    if (title.Length == 0) return true;
                    StringBuilder cls = new StringBuilder(256);
                    GetClassNameW(hWnd, cls, cls.Capacity);
                    StringBuilder item = new StringBuilder();
                    item.Append("{\"pid\":").Append(pid);
                    item.Append(",\"exe\":\"").Append(Escape(exe)).Append("\"");
                    item.Append(",\"class\":\"").Append(Escape(cls.ToString())).Append("\"");
                    item.Append(",\"title\":\"").Append(Escape(title.ToString())).Append("\"");
                    item.Append(",\"minimized\":").Append(IsIconic(hWnd) ? "true" : "false");
                    item.Append("}");
                    output.Add(item.ToString());
                }
                catch
                {
                    // ignore a single broken window
                }
                return true;
            }, IntPtr.Zero);
        }

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int GetWindowTextLengthW(IntPtr hWnd);

        // ---------------- microphone / camera usage ----------------

        private static List<string> ReadActiveConsentStore(string kind)
        {
            List<string> active = new List<string>();
            string path = "Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\" + kind + "\\NonPackaged";
            try
            {
                using (RegistryKey baseKey = RegistryKey.OpenBaseKey(RegistryHive.CurrentUser, RegistryView.Registry64))
                using (RegistryKey root = baseKey.OpenSubKey(path))
                {
                    if (root == null) return active;
                    foreach (string name in root.GetSubKeyNames())
                    {
                        try
                        {
                            using (RegistryKey sub = root.OpenSubKey(name))
                            {
                                if (sub == null) continue;
                                object stop = sub.GetValue("LastUsedTimeStop");
                                if (stop == null) continue;
                                long value = Convert.ToInt64(stop);
                                if (value == 0) active.Add(name);
                            }
                        }
                        catch
                        {
                            // skip malformed entry
                        }
                    }
                }
            }
            catch
            {
                // registry unavailable, return what we have
            }
            return active;
        }

        // ---------------- Core Audio active sessions ----------------

        [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
        private class MMDeviceEnumeratorComObject
        {
        }

        [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IMMDeviceEnumerator
        {
            [PreserveSig] int EnumAudioEndpoints(int dataFlow, int stateMask, out IMMDeviceCollection devices);
            [PreserveSig] int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice device);
        }

        [Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IMMDeviceCollection
        {
            [PreserveSig] int GetCount(out uint count);
            [PreserveSig] int Item(uint index, out IMMDevice device);
        }

        [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IMMDevice
        {
            [PreserveSig] int Activate(ref Guid iid, int clsCtx, IntPtr activationParams,
                [MarshalAs(UnmanagedType.IUnknown)] out object iface);
        }

        [Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IAudioSessionManager2
        {
            [PreserveSig] int GetAudioSessionControl(IntPtr audioSessionGuid, int streamFlags, out IntPtr sessionControl);
            [PreserveSig] int GetSimpleAudioVolume(IntPtr audioSessionGuid, int streamFlags, out IntPtr simpleVolume);
            [PreserveSig] int GetSessionEnumerator(out IAudioSessionEnumerator sessionEnum);
        }

        [Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IAudioSessionEnumerator
        {
            [PreserveSig] int GetCount(out int count);
            [PreserveSig] int GetSession(int index, out IAudioSessionControl2 session);
        }

        [Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface IAudioSessionControl2
        {
            [PreserveSig] int GetState(out int state);
            [PreserveSig] int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string name);
            [PreserveSig] int SetDisplayName([MarshalAs(UnmanagedType.LPWStr)] string name, IntPtr eventContext);
            [PreserveSig] int GetIconPath([MarshalAs(UnmanagedType.LPWStr)] out string path);
            [PreserveSig] int SetIconPath([MarshalAs(UnmanagedType.LPWStr)] string path, IntPtr eventContext);
            [PreserveSig] int GetGroupingParam(out Guid g);
            [PreserveSig] int SetGroupingParam(ref Guid g, IntPtr eventContext);
            [PreserveSig] int RegisterAudioSessionNotification(IntPtr newNotifications);
            [PreserveSig] int UnregisterAudioSessionNotification(IntPtr newNotifications);
            [PreserveSig] int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
            [PreserveSig] int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
            [PreserveSig] int GetProcessId(out uint pid);
            [PreserveSig] int IsSystemSoundsSession();
            [PreserveSig] int SetDuckingPreference(bool optOut);
        }

        private static void CollectActiveAudioSessions(List<string> renderActive, List<string> captureActive)
        {
            CollectActiveAudioSessionsForFlow(0, renderActive);
            CollectActiveAudioSessionsForFlow(1, captureActive);
        }

        private static void CollectActiveAudioSessionsForFlow(int flow, List<string> output)
        {
            try
            {
                IMMDeviceEnumerator enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
                IMMDeviceCollection devices;
                // DEVICE_STATE_ACTIVE = 0x1, all active endpoints (the app may play on a non-default speaker)
                if (enumerator.EnumAudioEndpoints(flow, 1, out devices) != 0 || devices == null) return;

                uint deviceCount;
                if (devices.GetCount(out deviceCount) != 0) return;

                for (uint d = 0; d < deviceCount; d++)
                {
                    try
                    {
                        IMMDevice device;
                        if (devices.Item(d, out device) != 0 || device == null) continue;
                        CollectActiveAudioSessionsFromDevice(device, output);
                    }
                    catch
                    {
                        // ignore a single broken endpoint
                    }
                }
            }
            catch
            {
                // Core Audio unavailable (e.g. no audio device), ignore
            }
        }

        private static void CollectActiveAudioSessionsFromDevice(IMMDevice device, List<string> output)
        {
            Guid iid = typeof(IAudioSessionManager2).GUID;
            object managerObject;
            if (device.Activate(ref iid, 23, IntPtr.Zero, out managerObject) != 0 || managerObject == null) return;

            IAudioSessionManager2 manager = (IAudioSessionManager2)managerObject;
            IAudioSessionEnumerator sessions;
            if (manager.GetSessionEnumerator(out sessions) != 0 || sessions == null) return;

            int count;
            if (sessions.GetCount(out count) != 0) return;

            for (int i = 0; i < count; i++)
            {
                try
                {
                    IAudioSessionControl2 session;
                    if (sessions.GetSession(i, out session) != 0 || session == null) continue;
                    int state;
                    if (session.GetState(out state) != 0) continue;
                    // 0 = Inactive, 1 = Active, 2 = Expired
                    if (state != 1) continue;
                    uint pid;
                    if (session.GetProcessId(out pid) != 0 || pid == 0) continue;
                    string name = ProcessNameOf(pid);
                    if (name != null && Array.IndexOf(TargetNames, name) >= 0 && !output.Contains(name))
                    {
                        output.Add(name);
                    }
                }
                catch
                {
                    // ignore a single broken session
                }
            }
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
                return null;
            }
        }

        // ---------------- JSON helpers ----------------

        private static void AppendFragments(StringBuilder sb, List<string> items)
        {
            for (int i = 0; i < items.Count; i++)
            {
                if (i > 0) sb.Append(",");
                sb.Append(items[i]);
            }
        }

        private static void AppendQuotedStrings(StringBuilder sb, List<string> items)
        {
            for (int i = 0; i < items.Count; i++)
            {
                if (i > 0) sb.Append(",");
                sb.Append("\"").Append(Escape(items[i])).Append("\"");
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