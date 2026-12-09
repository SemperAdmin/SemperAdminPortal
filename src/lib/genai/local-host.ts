/**
 * The Semper Admin Portal local host, as Ask GunnyBot describes it.
 *
 * GenAI.mil refuses calls made straight from a browser, so the page needs a
 * helper on the user's own computer (host-python/semper_portal_host.py).
 *
 * The helper is NOT offered for download until the app has an approval to
 * operate. The site no longer serves the script or its launcher. The source
 * and tests stay in host-python/ for when the flag below is turned back on
 * (which also means serving the files from public/downloads again).
 */

/**
 * Master switch for the helper download and its run instructions. While
 * false, no download address or run step is rendered anywhere.
 */
export const HELPER_DOWNLOAD_ENABLED = false;

export const HOST_SCRIPT_NAME = "semper_portal_host.py";

/**
 * The address the helper serves on by default. Fixed, not random: the
 * browser keeps role and checklist state per address.
 */
export const HOST_DEFAULT_PORT = 8766;

export const HOST_DEFAULT_ORIGIN = `http://127.0.0.1:${HOST_DEFAULT_PORT}`;

/**
 * The double-click starter, kept in host-python/. Checked out as CRLF
 * (.gitattributes): cmd.exe misreads labels in an LF-only batch file.
 */
export const HOST_LAUNCHER_NAME = "start_semper_portal_host.bat";

/** The deployed cloud.gov site. */
export const PORTAL_CLOUDGOV_URL = "https://semper-admin-portal.app.cloud.gov";

/**
 * The script on the cloud.gov deployment, as a full address. Opening it in a
 * new tab and saving the page works where the in-page download does not.
 */
export const HOST_SCRIPT_PUBLIC_URL = `${PORTAL_CLOUDGOV_URL}/downloads/${HOST_SCRIPT_NAME}`;

const DEFAULT_BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Where the site serves a download, under the deployment's base path. */
export function hostDownloadHref(
  name: string,
  basePath: string = DEFAULT_BASE_PATH
): string {
  return `${basePath}/downloads/${name}`;
}

export function hostScriptHref(basePath: string = DEFAULT_BASE_PATH): string {
  return hostDownloadHref(HOST_SCRIPT_NAME, basePath);
}

/**
 * True for hosts that resolve to this machine without DNS: 127.0.0.0/8,
 * localhost, and the IPv6 loopback. URL.hostname brackets an IPv6 literal,
 * so both spellings pass.
 */
export function isLoopback(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost" || h === "[::1]" || h === "::1") return true;
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (!m) return false;
  return m[1] === "127" && m.slice(2).every((o) => Number(o) <= 255);
}

/**
 * One PowerShell line that finds Python and starts the helper from the
 * Downloads folder. `python` on PATH is often the Microsoft Store
 * placeholder under WindowsApps, so it is skipped. Anaconda is found through
 * the registry key Python installs write (PEP 514).
 */
export const HOST_LAUNCH_COMMAND =
  "$py = @(Get-Command python.exe, py.exe -All -ErrorAction SilentlyContinue | " +
  "Where-Object Source -notlike '*WindowsApps*' | ForEach-Object Source) + " +
  "@(Get-ChildItem HKCU:\\Software\\Python, HKLM:\\Software\\Python -Recurse -ErrorAction SilentlyContinue | " +
  "Where-Object PSChildName -eq InstallPath | " +
  "ForEach-Object { $_.GetValue('ExecutablePath'); $d = $_.GetValue(''); if ($d) { Join-Path $d 'python.exe' } }) | " +
  "Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1; " +
  'if ($py) { & $py -I "$HOME\\Downloads\\' +
  HOST_SCRIPT_NAME +
  '" } ' +
  "else { 'Python was not found. Install Python 3.9 or later, or Anaconda, from Software Center.' }";
