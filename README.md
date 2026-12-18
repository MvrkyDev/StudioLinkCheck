# StudioLinkCheck – Roblox Studio MCP Checker

**[Download StudioLinkCheck.exe for Windows x64](https://github.com/MvrkyDev/StudioLinkCheck/releases/download/v0.1.0-beta.1/StudioLinkCheck.exe)** · [SHA-256](https://github.com/MvrkyDev/StudioLinkCheck/releases/download/v0.1.0-beta.1/SHA256SUMS.txt) · [Release notes](https://github.com/MvrkyDev/StudioLinkCheck/releases/tag/v0.1.0-beta.1)

**Beta · v0.1.0-beta.1**

Find out whether the local Roblox Studio MCP helper is responding, how many Studio sessions it sees and which tools it offers. Requires Roblox Studio on Windows.

![Open Studio and run the connection check.](docs/start.png)

## Getting started

1. Download **StudioLinkCheck.exe** and double-click it. The app opens in your default browser. There’s no installer or separate Node.js download.
2. Keep the terminal window open while you work. If the browser doesn’t open, copy the address from the terminal.
3. Click **Quit StudioLinkCheck** when you’re done. Closing the tab alone leaves the app running.

This beta is unsigned. You can compare the download with [SHA256SUMS.txt](https://github.com/MvrkyDev/StudioLinkCheck/releases/download/v0.1.0-beta.1/SHA256SUMS.txt) by running `Get-FileHash .\StudioLinkCheck.exe` in PowerShell from your download folder.

The interface runs on this computer. There’s no sign-in or telemetry.

## Try it

1. Open a place in Roblox Studio on Windows.
2. Click **Test connection**. The app looks for a signed Roblox Studio helper, starts it over standard input and output, and asks for its tool list.
3. A session count above zero means the helper saw Studio. A successful handshake by itself only confirms that the helper answered.

## If Studio is missing

Check that Studio is up to date and that its MCP connection is enabled. The app searches the usual local and Program Files folders plus Roblox/Versions at the root of local drives. For a custom installation, set the environment variable `STUDIO_MCP_EXE` to the full path of the installed StudioMCP.exe before starting the app. It must have a valid Roblox Corporation signature.

This checks the local helper directly. Your assistant may have separate permissions or configuration. The only tool call is `list_roblox_studios`, if available. No scripts run inside the place. No app settings are changed. Windows signature validation and the official helper may use their own system services. The helper is not included.

Independent project, unaffiliated with Roblox.

## Building the Windows app

Developers need Windows x64, Python 3.11 or newer and the official Node.js 26.15.1 Windows x64 ZIP. Verify the ZIP against the official checksums and extract it. Pass the full path to that copy of node.exe to the build script.

```powershell
python build.py "C:\Tools\node-v26.15.1-win-x64\node.exe"
```

The executable in **build** includes the UI, worker, runtime and licences. No extra files are needed at runtime. To test it, set TEST_EXE to its full path before running the browser test. The test launches the app in an empty folder with only the Windows system directory on PATH.

## Examples

The screenshots use a simulated reply. The tools and session count on your computer will vary.

Check the helper, session count and tool list.

![Check the helper, session count and tool list.](docs/example.png)

Search for a tool by name without calling it.

![Search for a tool by name without calling it.](docs/feature.png)

## Building the Windows app

Developers need Windows x64, Python 3.11 or newer and the official Node.js 26.15.1 Windows x64 ZIP. Verify the ZIP against the official checksums and extract it. Pass the full path to that copy of node.exe to the build script.

```powershell
python build.py "C:\Tools\node-v26.15.1-win-x64\node.exe"
```

The executable in **build** includes the UI, worker, runtime and licences. No extra files are needed at runtime. To test it, set TEST_EXE to its full path before running the browser test. The test launches the app in an empty folder with only the Windows system directory on PATH.

## Run the browser test

For development, use Node.js 24 with Playwright 1.62.1 and its Chromium browser available. Run `node test.cjs` from this folder. The default test uses a simulated reply. Set `LIVE_TEST=1` to check the installed helper.

## Licence

The app code is available under the [MIT licence](LICENSE). The embedded Node.js runtime and its dependencies have [separate notices](RUNTIME-LICENSE.txt). Both are available inside the app.
