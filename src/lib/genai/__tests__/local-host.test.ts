/**
 * The local host download. public/downloads/semper_portal_host.py must be the
 * same file as host-python/semper_portal_host.py, the one with the tests: a
 * stale copy would hand users a helper nobody tested. The port the page names
 * must also be the one the script binds by default.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  HOST_SCRIPT_NAME,
  HOST_DEFAULT_PORT,
  HOST_DEFAULT_ORIGIN,
  HOST_LAUNCH_COMMAND,
  HOST_LAUNCHER_NAME,
  HOST_SCRIPT_PUBLIC_URL,
  hostDownloadHref,
  hostScriptHref,
  isLoopback,
} from "../local-host";

const root = process.cwd();
const source = readFileSync(path.join(root, "host-python", HOST_SCRIPT_NAME));
const served = readFileSync(path.join(root, "public", "downloads", HOST_SCRIPT_NAME));

describe("local host download", () => {
  it("serves the tested script byte for byte", () => {
    expect(served.equals(source)).toBe(true);
  });

  it("names the port the script binds by default", () => {
    const m = /^DEFAULT_PORT = (\d+)$/m.exec(source.toString("utf8"));
    expect(m).not.toBeNull();
    expect(Number(m![1])).toBe(HOST_DEFAULT_PORT);
    expect(HOST_DEFAULT_ORIGIN).toBe(`http://127.0.0.1:${HOST_DEFAULT_PORT}`);
  });

  it("links downloads under the deployment base path", () => {
    expect(hostScriptHref("")).toBe("/downloads/semper_portal_host.py");
    expect(hostScriptHref("/SemperAdminPortal")).toBe(
      "/SemperAdminPortal/downloads/semper_portal_host.py"
    );
    expect(hostDownloadHref(HOST_LAUNCHER_NAME, "/SemperAdminPortal")).toBe(
      "/SemperAdminPortal/downloads/start_semper_portal_host.bat"
    );
  });

  it("opens the cloud.gov copy by its full address", () => {
    expect(HOST_SCRIPT_PUBLIC_URL).toBe(
      "https://semper-admin-portal.app.cloud.gov/downloads/semper_portal_host.py"
    );
  });

  it("starts the downloaded file and skips the Microsoft Store placeholder", () => {
    expect(HOST_LAUNCH_COMMAND).toContain("\\Downloads\\semper_portal_host.py");
    expect(HOST_LAUNCH_COMMAND).toContain("-notlike '*WindowsApps*'");
    expect(HOST_LAUNCH_COMMAND).toContain("InstallPath");
    expect(HOST_LAUNCH_COMMAND).not.toMatch(/[\r\n]/);
    expect((HOST_LAUNCH_COMMAND.match(/'/g) ?? []).length % 2).toBe(0);
    expect((HOST_LAUNCH_COMMAND.match(/"/g) ?? []).length % 2).toBe(0);
    const depth = (s: string, o: string, c: string) => s.split(o).length - s.split(c).length;
    expect(depth(HOST_LAUNCH_COMMAND, "(", ")")).toBe(0);
    expect(depth(HOST_LAUNCH_COMMAND, "{", "}")).toBe(0);
  });

  it("serves a CRLF, ASCII batch starter that runs the script", () => {
    const bat = readFileSync(
      path.join(root, "public", "downloads", HOST_LAUNCHER_NAME)
    ).toString("latin1");
    expect(bat.replace(/\r\n/g, "")).not.toMatch(/\n/);
    expect(/^[\x09\x0a\x0d\x20-\x7e]*$/.test(bat)).toBe(true);
    expect(bat).toContain(`%~dp0${HOST_SCRIPT_NAME}`);
    expect(bat).toContain(`%USERPROFILE%\\Downloads\\${HOST_SCRIPT_NAME}`);
    expect(bat).toMatch(/findstr \/v \/i "WindowsApps"/);
    expect(bat).toContain("where $PATH:python.exe $PATH:py.exe");
    expect(bat).not.toMatch(/where python\.exe/);
    expect(bat).toContain("ExecutablePath");
    expect(bat).toMatch(/^pause\r?$/m);
  });

  it("forwards only chat completions and models", () => {
    const text = source.toString("utf8");
    expect(text).toContain('"/api/v1/chat/completions": "POST"');
    expect(text).toContain('"/api/v1/models": "GET"');
    expect(text).not.toContain("embeddings");
  });
});

describe("isLoopback", () => {
  it("accepts loopback hosts only", () => {
    for (const h of ["127.0.0.1", "127.1.2.3", "localhost", "LOCALHOST", "[::1]", "::1"]) {
      expect(isLoopback(h), h).toBe(true);
    }
    for (const h of [
      "128.0.0.1",
      "127.0.0.256",
      "semper-admin-portal.app.cloud.gov",
      "127.0.0.1.evil.example",
      "localhost.evil.example",
      "",
    ]) {
      expect(isLoopback(h), h).toBe(false);
    }
  });
});
