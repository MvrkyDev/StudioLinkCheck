import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { StudioMcpClient } from './client.mjs';
function findHelper() {
  if (process.platform !== 'win32') throw Error('Open this app on Windows with Studio installed.');
  const query = String.raw`
 $ErrorActionPreference='Stop'
 $env:PSModulePath="$PSHOME\Modules"
 [Console]::OutputEncoding=[Text.Encoding]::UTF8
 if ($env:STUDIO_MCP_EXE) {
   $items=Get-Item -LiteralPath $env:STUDIO_MCP_EXE
 } else {
   $roots=@("$env:LOCALAPPDATA\Roblox\Versions","$env:ProgramFiles\Roblox\Versions")
   $roots+=Get-PSDrive -PSProvider FileSystem | Where-Object {$_.Name.Length -eq 1 -and !$_.DisplayRoot} | ForEach-Object {Join-Path $_.Root 'Roblox\Versions'}
   $items=foreach ($root in $roots) { Get-ChildItem -Path "$root\version-*\StudioMCP.exe" -File -ErrorAction SilentlyContinue }
 }
 foreach ($item in ($items | Sort-Object LastWriteTime -Descending)) {
   if ($item.Name -ne 'StudioMCP.exe' -or $item.FullName.StartsWith('\\')) {continue}
   $sig=Get-AuthenticodeSignature -LiteralPath $item.FullName
   if ($sig.Status -eq 'Valid' -and $sig.SignerCertificate.Subject -match '^CN=Roblox Corporation,') {
     $item.FullName
     break
   }
 }
 `;
  const exe = join(process.env.SystemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const file = execFileSync(exe, ['-NoProfile', '-NonInteractive', '-Command', query], {
    windowsHide: true,
    timeout: 18000,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore']
  }).trim();
  if (!file) throw Error('No verified copy of StudioMCP.exe found. Check the installation guide.');
  return file;
}
export async function check() {
  let file;
  try {
    file = findHelper();
  } catch {
    throw Error('Could not find a verified Roblox helper. Check the Studio installation and the folder tips in the guide.');
  }
  const client = new StudioMcpClient(file);
  try {
    const info = await client.initialize();
    const tools = client.tools.map(t => t.name).sort();
    let sessions = 'This helper does not offer a Studio list.';
    if (tools.includes('list_roblox_studios')) {
      try {
        const response = await client.call('list_roblox_studios', {}, 7000);
        if (response.isError) throw Error();
        const data = response.structuredContent || JSON.parse(response.content[0].text);
        const list = Array.isArray(data) ? data : data.studios || data.instances;
        sessions = Array.isArray(list)
          ? list.length ? 'Open Studio sessions: ' + list.length : 'No sessions yet. Open a place and try again.'
          : 'Studio replied, but the session count was unavailable.';
              } catch {
        sessions = 'No reply from Studio. Open a place, then try again.';
      }
    }
    return {
      protocol: info.protocolVersion,
      tools,
      sessions
    };
  } catch {
    throw Error('The helper did not finish the handshake. Open Studio and try again.');
  } finally {
    client.close();
  }
}
