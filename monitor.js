const { exec } = require('child_process');
const net = require('net');
const os = require('os');

class NetworkMonitor {
  constructor() {
    this.hosts = [
      { name: 'Google DNS', host: '8.8.8.8', ports: [53] },
      { name: 'Cloudflare DNS', host: '1.1.1.1', ports: [53] },
      { name: 'Localhost', host: '127.0.0.1', ports: [80, 443, 22] },
      { name: 'Google', host: 'google.com', ports: [80, 443] },
      { name: 'GitHub', host: 'github.com', ports: [80, 443] },
    ];
    this.history = [];
    this.maxHistory = 100;
  }

  // Ping a host using system ping command
  ping(host) {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const cmd = process.platform === 'win32'
        ? `ping -n 1 -w 3000 ${host}`
        : `ping -c 1 -W 3 ${host}`;

      exec(cmd, (error, stdout) => {
        const duration = Date.now() - startTime;

        if (error) {
          resolve({
            host,
            alive: false,
            time: null,
            error: 'Host unreachable',
          });
          return;
        }

        // Parse ping time from output
        let time = null;
        const timeMatch = stdout.match(/time[=<](\d+\.?\d*)\s*ms/i);
        if (timeMatch) {
          time = parseFloat(timeMatch[1]);
        } else {
          time = duration;
        }

        resolve({
          host,
          alive: true,
          time,
          error: null,
        });
      });
    });
  }

  // Check if a specific port is open
  checkPort(host, port, timeout = 3000) {
    return new Promise((resolve) => {
      const socket = new net.Socket();
      let resolved = false;

      const finish = (status) => {
        if (resolved) return;
        resolved = true;
        socket.destroy();
        resolve({
          host,
          port,
          open: status === 'open',
          status,
        });
      };

      socket.setTimeout(timeout);

      socket.on('connect', () => finish('open'));
      socket.on('timeout', () => finish('timeout'));
      socket.on('error', () => finish('closed'));

      socket.connect(port, host);
    });
  }

  // Get system network interfaces info
  getNetworkInterfaces() {
    const interfaces = os.networkInterfaces();
    const result = [];

    for (const [name, addresses] of Object.entries(interfaces)) {
      for (const addr of addresses) {
        result.push({
          interface: name,
          address: addr.address,
          family: addr.family,
          mac: addr.mac,
          internal: addr.internal,
          netmask: addr.netmask,
        });
      }
    }

    return result;
  }

  // Get system stats
  getSystemStats() {
    const cpus = os.cpus();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();

    return {
      hostname: os.hostname(),
      platform: os.platform(),
      arch: os.arch(),
      uptime: os.uptime(),
      cpuCount: cpus.length,
      cpuModel: cpus[0] ? cpus[0].model : 'Unknown',
      totalMemory: totalMem,
      freeMemory: freeMem,
      usedMemory: totalMem - freeMem,
      memoryUsagePercent: ((totalMem - freeMem) / totalMem * 100).toFixed(1),
      loadAvg: os.loadavg(),
    };
  }

  // Run full monitoring check
  async runCheck() {
    const timestamp = new Date().toISOString();
    const results = {
      timestamp,
      hosts: [],
      system: this.getSystemStats(),
      interfaces: this.getNetworkInterfaces(),
    };

    for (const target of this.hosts) {
      const pingResult = await this.ping(target.host);
      const portResults = [];

      for (const port of target.ports) {
        const portResult = await this.checkPort(target.host, port);
        portResults.push(portResult);
      }

      results.hosts.push({
        name: target.name,
        host: target.host,
        ping: pingResult,
        ports: portResults,
      });
    }

    // Store in history
    this.history.push(results);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }

    return results;
  }

  // Get monitoring history
  getHistory() {
    return this.history;
  }

  // Add a host to monitor
  addHost(name, host, ports = [80]) {
    this.hosts.push({ name, host, ports });
  }

  // Remove a host from monitoring
  removeHost(host) {
    this.hosts = this.hosts.filter(h => h.host !== host);
  }

  // Get current host list
  getHosts() {
    return this.hosts;
  }
}

module.exports = NetworkMonitor;
