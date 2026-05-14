// ===== State =====
let currentData = null;
let refreshInterval = null;

// ===== Tab Navigation =====
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const tab = item.getAttribute('data-tab');
    switchTab(tab);
  });
});

function switchTab(tab) {
  // Update nav
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelector(`[data-tab="${tab}"]`).classList.add('active');

  // Update content
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.getElementById(`tab-${tab}`).classList.add('active');

  // Update title
  const titles = {
    dashboard: 'Dashboard',
    hosts: 'Host Management',
    system: 'System Information',
    history: 'Monitoring History'
  };
  document.getElementById('pageTitle').textContent = titles[tab] || 'Dashboard';

  // Load tab-specific data
  if (tab === 'system') loadSystemInfo();
  if (tab === 'history') loadHistory();
  if (tab === 'hosts') loadHosts();
}

// ===== API Calls =====
async function fetchAPI(endpoint) {
  try {
    const res = await fetch(`/api/${endpoint}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    return null;
  }
}

// ===== Refresh Data =====
async function refreshData() {
  const btn = document.getElementById('refreshBtn');
  btn.disabled = true;
  btn.innerHTML = '&#8987; Loading...';

  const data = await fetchAPI('status');

  if (data) {
    currentData = data;
    updateDashboard(data);
    updateLastUpdate();
  }

  btn.disabled = false;
  btn.innerHTML = '&#8635; Refresh';
}

function updateLastUpdate() {
  const now = new Date();
  document.getElementById('lastUpdate').textContent =
    `Last update: ${now.toLocaleTimeString('id-ID')}`;
}

// ===== Dashboard Update =====
function updateDashboard(data) {
  const hosts = data.hosts || [];

  // Summary cards
  const online = hosts.filter(h => h.ping && h.ping.alive).length;
  const offline = hosts.length - online;
  const latencies = hosts.filter(h => h.ping && h.ping.time).map(h => h.ping.time);
  const avgLatency = latencies.length > 0
    ? (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(1)
    : 0;
  const openPorts = hosts.reduce((acc, h) => {
    return acc + (h.ports || []).filter(p => p.open).length;
  }, 0);

  document.getElementById('hostsOnline').textContent = online;
  document.getElementById('hostsOffline').textContent = offline;
  document.getElementById('avgLatency').textContent = `${avgLatency} ms`;
  document.getElementById('openPorts').textContent = openPorts;

  // Host grid
  renderHostGrid(hosts);

  // Latency chart
  renderLatencyChart(hosts);
}

// ===== Host Grid =====
function renderHostGrid(hosts) {
  const grid = document.getElementById('hostGrid');

  if (!hosts || hosts.length === 0) {
    grid.innerHTML = '<div class="loading">No hosts configured</div>';
    return;
  }

  grid.innerHTML = hosts.map(host => {
    const isAlive = host.ping && host.ping.alive;
    const latency = host.ping && host.ping.time ? `${host.ping.time.toFixed(1)} ms` : 'N/A';
    const portsHtml = (host.ports || []).map(p => {
      const cls = p.open ? 'open' : 'closed';
      return `<span class="port-badge ${cls}">:${p.port} ${p.open ? 'open' : 'closed'}</span>`;
    }).join('');

    return `
      <div class="host-card">
        <div class="host-card-header">
          <div>
            <div class="host-card-title">${escapeHtml(host.name)}</div>
            <div class="host-card-address">${escapeHtml(host.host)}</div>
          </div>
          <span class="status-badge ${isAlive ? 'online' : 'offline'}">
            ${isAlive ? 'Online' : 'Offline'}
          </span>
        </div>
        <div class="host-card-stats">
          <div class="stat-item">
            <span class="stat-label">Latency</span>
            <span class="stat-value">${latency}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Ports Checked</span>
            <span class="stat-value">${(host.ports || []).length}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Ports Open</span>
            <span class="stat-value">${(host.ports || []).filter(p => p.open).length}</span>
          </div>
        </div>
        ${portsHtml ? `<div class="host-card-ports">${portsHtml}</div>` : ''}
      </div>
    `;
  }).join('');
}

// ===== Latency Chart =====
function renderLatencyChart(hosts) {
  const container = document.getElementById('latencyChart');
  const maxLatency = Math.max(...hosts.filter(h => h.ping && h.ping.time).map(h => h.ping.time), 1);

  container.innerHTML = hosts.map(host => {
    const time = host.ping && host.ping.time ? host.ping.time : 0;
    const heightPercent = maxLatency > 0 ? (time / maxLatency) * 100 : 0;
    let barClass = '';
    if (time > 200) barClass = 'high';
    else if (time > 100) barClass = 'medium';

    return `
      <div class="chart-bar-group">
        <div class="chart-value">${time > 0 ? time.toFixed(0) + 'ms' : 'N/A'}</div>
        <div class="chart-bar ${barClass}" style="height: ${Math.max(heightPercent, 3)}%"></div>
        <div class="chart-label">${escapeHtml(host.name)}</div>
      </div>
    `;
  }).join('');
}

// ===== Host Management =====
async function loadHosts() {
  const hosts = await fetchAPI('hosts');
  const list = document.getElementById('hostList');

  if (!hosts || hosts.length === 0) {
    list.innerHTML = '<div class="loading">No hosts configured</div>';
    return;
  }

  list.innerHTML = hosts.map(host => `
    <div class="host-list-item">
      <div class="host-list-item-info">
        <span class="host-list-item-name">${escapeHtml(host.name)}</span>
        <span class="host-list-item-details">${escapeHtml(host.host)} | Ports: ${host.ports.join(', ')}</span>
      </div>
      <button class="btn btn-danger" onclick="removeHost('${escapeHtml(host.host)}')">Remove</button>
    </div>
  `).join('');
}

async function addHost() {
  const name = document.getElementById('hostName').value.trim();
  const host = document.getElementById('hostAddress').value.trim();
  const portsStr = document.getElementById('hostPorts').value.trim();

  if (!name || !host) {
    alert('Please enter a name and host address');
    return;
  }

  const ports = portsStr
    ? portsStr.split(',').map(p => parseInt(p.trim())).filter(p => !isNaN(p))
    : [80];

  const res = await fetch('/api/hosts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, host, ports })
  });

  if (res.ok) {
    document.getElementById('hostName').value = '';
    document.getElementById('hostAddress').value = '';
    document.getElementById('hostPorts').value = '';
    loadHosts();
  }
}

async function removeHost(host) {
  if (!confirm(`Remove host "${host}"?`)) return;

  await fetch(`/api/hosts/${encodeURIComponent(host)}`, { method: 'DELETE' });
  loadHosts();
}

// ===== System Info =====
async function loadSystemInfo() {
  const data = await fetchAPI('system');
  if (!data) return;

  const sys = data.system;
  const sysInfo = document.getElementById('systemInfo');

  const memUsed = formatBytes(sys.usedMemory);
  const memTotal = formatBytes(sys.totalMemory);

  sysInfo.innerHTML = `
    <div class="info-row">
      <span class="info-label">Hostname</span>
      <span class="info-value">${escapeHtml(sys.hostname)}</span>
    </div>
    <div class="info-row">
      <span class="info-label">Platform</span>
      <span class="info-value">${sys.platform} (${sys.arch})</span>
    </div>
    <div class="info-row">
      <span class="info-label">CPU</span>
      <span class="info-value">${escapeHtml(sys.cpuModel)}</span>
    </div>
    <div class="info-row">
      <span class="info-label">CPU Cores</span>
      <span class="info-value">${sys.cpuCount}</span>
    </div>
    <div class="info-row">
      <span class="info-label">Memory</span>
      <span class="info-value">${memUsed} / ${memTotal}</span>
    </div>
    <div class="info-row">
      <span class="info-label">Memory Usage</span>
      <span class="info-value">${sys.memoryUsagePercent}%</span>
    </div>
    <div class="info-row" style="flex-direction: column; align-items: stretch; gap: 4px;">
      <div style="display:flex;justify-content:space-between;">
        <span class="info-label">Memory Bar</span>
        <span class="info-value">${sys.memoryUsagePercent}%</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill ${getProgressColor(parseFloat(sys.memoryUsagePercent))}" style="width: ${sys.memoryUsagePercent}%"></div>
      </div>
    </div>
    <div class="info-row">
      <span class="info-label">Uptime</span>
      <span class="info-value">${formatUptime(sys.uptime)}</span>
    </div>
    <div class="info-row">
      <span class="info-label">Load Average</span>
      <span class="info-value">${sys.loadAvg.map(l => l.toFixed(2)).join(' | ')}</span>
    </div>
  `;

  // Network Interfaces
  const intList = document.getElementById('interfacesList');
  const interfaces = data.interfaces.filter(i => !i.internal);

  if (interfaces.length === 0) {
    intList.innerHTML = '<div class="loading">No external interfaces found</div>';
    return;
  }

  intList.innerHTML = interfaces.map(iface => `
    <div class="interface-item">
      <div class="interface-name">${escapeHtml(iface.interface)}</div>
      <div class="interface-details">
        Address: ${iface.address}<br>
        Family: ${iface.family} | Netmask: ${iface.netmask}<br>
        MAC: ${iface.mac}
      </div>
    </div>
  `).join('');
}

// ===== History =====
async function loadHistory() {
  const history = await fetchAPI('history');
  const list = document.getElementById('historyList');

  if (!history || history.length === 0) {
    list.innerHTML = '<div class="loading">No history data yet. Click Refresh to start monitoring.</div>';
    return;
  }

  list.innerHTML = history.reverse().map(entry => {
    const time = new Date(entry.timestamp).toLocaleString('id-ID');
    const online = entry.hosts.filter(h => h.ping && h.ping.alive).length;
    const offline = entry.hosts.length - online;
    const openPorts = entry.hosts.reduce((acc, h) =>
      acc + (h.ports || []).filter(p => p.open).length, 0);

    return `
      <div class="history-item">
        <div class="history-time">${time}</div>
        <div class="history-summary">
          <span style="color: var(--accent-green);">&#9679; ${online} Online</span>
          <span style="color: var(--accent-red);">&#9679; ${offline} Offline</span>
          <span style="color: var(--accent-purple);">&#9906; ${openPorts} Open Ports</span>
        </div>
      </div>
    `;
  }).join('');
}

// ===== Auto Refresh =====
document.getElementById('autoRefresh').addEventListener('change', (e) => {
  if (e.target.checked) {
    startAutoRefresh();
  } else {
    stopAutoRefresh();
  }
});

function startAutoRefresh() {
  stopAutoRefresh();
  refreshInterval = setInterval(refreshData, 30000);
}

function stopAutoRefresh() {
  if (refreshInterval) {
    clearInterval(refreshInterval);
    refreshInterval = null;
  }
}

// ===== Utility Functions =====
function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function getProgressColor(percent) {
  if (percent >= 80) return 'red';
  if (percent >= 60) return 'yellow';
  return 'green';
}

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', () => {
  refreshData();
  startAutoRefresh();
});
