/**
 * The local host helper is not offered for download until the app has an
 * approval to operate. These tests hold that: the flag is off, no copy of the
 * helper sits in public/downloads, and the setup panel renders no link to it.
 * The port the page names must still be the one the script binds by default.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { AskPortalSetup } from "@/components/domain/ask-portal-setup";
import path from "node:path";
import {
  HELPER_DOWNLOAD_ENABLED,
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

describe("local host download (disabled pending approval)", () => {
  it("keeps the download flag off", () => {
    expect(HELPER_DOWNLOAD_ENABLED).toBe(false);
  });

  it("does not serve the helper files from public/downloads", () => {
    for (const name of [HOST_SCRIPT_NAME, HOST_LAUNCHER_NAME]) {
      expect(existsSync(path.join(root, "public", "downloads", name)), name).toBe(false);
    }
    expect(existsSync(path.join(root, "host-python", HOST_SCRIPT_NAME))).toBe(true);
  });

  it("renders no link to the helper with the flag off", () => {
    const html = renderToStaticMarkup(createElement(AskPortalSetup, { downloadEnabled: false }));
    expect(html).toContain("not available for download");
    expect(html).not.toMatch(/<a[\s>]/);
    expect(html).not.toContain("href=");
    expect(html).not.toMatch(/downloads\/|\.py|\.bat|PowerShell|Downloads folder/i);
  });

  it("renders no link by default", () => {
    const html = renderToStaticMarkup(createElement(AskPortalSetup));
    expect(html).not.toContain("href=");
    expect(html).not.toMatch(/\.py|\.bat/);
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

  it("keeps a CRLF, ASCII batch starter in host-python that runs the script", () => {
    const bat = readFileSync(
      path.join(root, "host-python", HOST_LAUNCHER_NAME)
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
