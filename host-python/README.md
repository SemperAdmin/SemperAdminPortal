# Semper Admin Portal local host, Python edition

One file, `semper_portal_host.py`. It uses only Python's standard library, so it needs nothing installed beyond Python 3.9 or later.

It serves the Portal on `http://127.0.0.1:8766` and forwards the Ask GunnyBot page's calls to `https://api.genai.mil`. The page and the API share one address. That means the browser does no cross-site (CORS) check, and the page finds the helper by itself. GenAI.mil refuses calls made straight from a browser, which is why the helper exists.

> **Status: not distributed.** The helper is not offered for download from the site until this app has an approval to operate (`HELPER_DOWNLOAD_ENABLED` is false in `src/lib/genai/local-host.ts`). The steps below are kept for when that changes.

## Run it on a Marine Corps network (MCEN) workstation

1. Once distribution is approved, download `semper_portal_host.py` and `start_semper_portal_host.bat`, and save both in your Downloads folder.
2. Double-click `start_semper_portal_host.bat`. It finds Python, Anaconda included, and starts the helper.
   Or, in PowerShell, in the folder where you saved the script, run:
   ```powershell
   py -I semper_portal_host.py
   ```
   If `py` is not found, use `python` instead.
3. A browser tab opens on `http://127.0.0.1:8766`. Open Ask GunnyBot in that tab.
4. Paste your STARK key and ask a question.
5. Leave the window open. Closing it, or pressing Ctrl+C, stops the helper.

The page itself is fetched from `semper-admin-portal.app.cloud.gov` through the same proxy, and kept in memory while the helper runs. To serve a local static build instead, put an `out` folder next to the script or pass `--webroot <folder>`.

The browser keeps role, terms and checklist progress separately for each address. What you saved at the cloud.gov address does not show in the helper's tab.

GenAI.mil is authorized for CUI and PII, including names, SSNs and DoD ID numbers. It is not authorized for PHI. Do not enter PHI. Before sending text that looks like an SSN or EDIPI, the page asks you to confirm, as SemperScribe does. You are responsible for what you submit.

## Outbound routes

| `--proxy` (or `SEMPER_PORTAL_PROXY`) | Routes tried, in order |
|---|---|
| `auto` (default) | `quanproxy:8080`, `quanproxy:8443`, `pndlproxy:8080`, `fstrproxy:8080`, direct |
| `quan`, `pndl`, `fstr` | that site on `:8080`, then `:8443`, then direct |
| `http://host:port` | that proxy, then direct |
| `none` | direct only |

These were measured on an MCEN workstation on 2026-11-29, with `curl.exe` against `api.genai.mil` and one run each:
- `quanproxy:8080`: 0.66 s, and no sign-in needed.
- Direct: 5.5 s.
- `quanproxy:8443`: 9.4 s.

How routing behaves:
- A route that can't be opened is skipped for five minutes.
- A chat request that reached GenAI.mil is never sent a second time.
- The console prints the route that worked.

This edition does not sign in to a proxy. A proxy that asks for a sign-in (HTTP 407) is reported and skipped.

## Security

- **Network:** listens on `127.0.0.1` only. On Windows it claims the port exclusively.
- **What it forwards:** two API paths, with one method each: `POST /api/v1/chat/completions` and `GET /api/v1/models`.
- **Who can use it:** it refuses requests from other origins and requests marked cross-site. It never sends CORS headers, so no other website can use it through your browser.
- **Your key:** stays in memory only. It is never stored, logged or printed.
- **Logging:** request and response bodies are never logged.
- **Certificates:** checked against the Windows certificate store. Verification is never turned off.
- **Limits:** request bodies over 8 MB are refused, and the in-memory page cache stops at 128 MB.
- **Page security policy:** the page gets a Content-Security-Policy that lets it talk to this host only.

## Tests

```bash
python -I -m unittest discover -s host-python -p "test_*.py"
```

The tests that use encrypted connections need the `openssl` command, to make a throwaway certificate. Where `openssl` is missing, those tests are skipped. CI runs the suite on Linux and Windows (`.github/workflows/python-host.yml`).
