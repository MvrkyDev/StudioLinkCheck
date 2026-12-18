import { spawn } from 'node:child_process';
export class StudioMcpClient {
  constructor(executable) {
    this.next = 1;
    this.pending = new Map();
    this.buffer = '';
    this.stderr = '';
    this.notifications = [];
    this.process = spawn(executable, ['--stdio'], {
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe']
    });
    this.process.stdin.on('error', e => this.fail(e));
    this.process.stdout.setEncoding('utf8');
    this.process.stderr.setEncoding('utf8');
    this.process.stderr.on('data', s => {
      this.stderr = (this.stderr + s).slice(-4000);
    });
    this.process.stdout.on('data', s => {
      this.buffer += s;
      if (this.buffer.length > 2000000) {
        this.close();
        return;
      }
      let i;
      while ((i = this.buffer.indexOf('\n')) !== -1) {
        const line = this.buffer.slice(0, i);
        this.buffer = this.buffer.slice(i + 1);
        if (!line.trim()) continue;
        try {
          const message = JSON.parse(line),
            p = this.pending.get(message.id);
          if (p) {
            this.pending.delete(message.id);
            clearTimeout(p.timer);
            message.error ? p.reject(new Error(JSON.stringify(message.error))) : p.resolve(message.result);
          } else if (message.id !== undefined && message.method) {
            this.send({
              jsonrpc: '2.0',
              id: message.id,
              error: {
                code: -32601,
                message: 'No client request capability negotiated'
              }
            });
          } else {
            this.notifications.push(message);
            if (this.notifications.length > 100) this.notifications.shift();
          }
        } catch (error) {
          this.fail(error);
        }
      }
    });
    this.process.on('error', e => this.fail(e));
    this.process.on('exit', (code, signal) => this.fail(new Error('Studio MCP process exited: ' + code + ' ' + signal)));
  }
  fail(error) {
    for (const p of this.pending.values()) {
      clearTimeout(p.timer);
      p.reject(error);
    }
    this.pending.clear();
  }
  send(message) {
    this.process.stdin.write(JSON.stringify(message) + '\n');
  }
  request(method, params, timeout = 20000) {
    return new Promise((resolve, reject) => {
      const id = this.next++,
        timer = setTimeout(() => {
          this.pending.delete(id);
          reject(new Error('MCP timeout ' + method + ''));
        }, timeout);
      this.pending.set(id, {
        resolve,
        reject,
        timer
      });
      this.send({
        jsonrpc: '2.0',
        id,
        method,
        params
      });
    });
  }
  async initialize() {
    const info = await this.request('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: {
        name: 'StudioLinkCheck',
        version: '0.1.0'
      }
    });
    if (!['2025-06-18', '2025-03-26', '2024-11-05'].includes(info.protocolVersion)) {
      this.close();
      throw Error('Unsupported protocol ' + info.protocolVersion);
    }
    this.send({
      jsonrpc: '2.0',
      method: 'notifications/initialized'
    });
    const result = await this.request('tools/list', {});
    this.tools = result.tools;
    this.info = info;
    return info;
  }
  call(name, args, timeout) {
    if (name !== 'list_roblox_studios') throw Error('Only the Studio list is available.');
    return this.request('tools/call', {
      name,
      arguments: args
    }, timeout);
  }
  close() {
    this.process.stdin.end();
    this.process.kill();
  }
}
