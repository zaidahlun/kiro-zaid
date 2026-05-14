// ===== State =====
let currentData = null;
let refreshInterval = null;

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

function timeAgo(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleTimeString('id-ID');
}

// ===== API =====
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

// ===== Tab Navigation =====
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const tab = item.getAttribute('data-tab');
    switchTab(tab);
  });
});

function switchTab(tab) {
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelector(`[data-tab="${tab}"]`).classList.add('active');
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.getElementById(`tab-${tab}`).classList.add('active');

  const titles = {
    dashboard: 'Dashboard', sdn: 'SDN Routing', ai: 'AI Traffic Analysis',
    cloud: 'Hybrid Cloud Lab', iot: 'IoT + Network', hosts: 'Host Management',
    system: 'System Information', history: 'Monitoring History', docs: 'Documentation'
  };
  document.getElementById('pageTitle').textContent = titles[tab] || 'Dashboard';

  if (tab === 'sdn') loadSDN();
  if (tab === 'ai') loadAI();
  if (tab === 'cloud') loadCloud();
  if (tab === 'iot') loadIoT();
  if (tab === 'system') loadSystemInfo();
  if (tab === 'history') loadHistory();
  if (tab === 'hosts') loadHosts();
}

// ===== Refresh =====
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
  document.getElementById('lastUpdate').textContent = `Last update: ${new Date().toLocaleTimeString('id-ID')}`;
}

// ===== Auto Refresh =====
document.getElementById('autoRefresh').addEventListener('change', (e) => {
  e.target.checked ? startAutoRefresh() : stopAutoRefresh();
});

function startAutoRefresh() {
  stopAutoRefresh();
  refreshInterval = setInterval(refreshData, 30000);
}

function stopAutoRefresh() {
  if (refreshInterval) { clearInterval(refreshInterval); refreshInterval = null; }
}



// ===== DASHBOARD =====
function updateDashboard(data) {
  const hosts = data.hosts || [];
  const online = hosts.filter(h => h.ping && h.ping.alive).length;
  const offline = hosts.length - online;
  const latencies = hosts.filter(h => h.ping && h.ping.time).map(h => h.ping.time);
  const avgLatency = latencies.length > 0 ? (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(1) : 0;
  const openPorts = hosts.reduce((acc, h) => acc + (h.ports || []).filter(p => p.open).length, 0);

  document.getElementById('hostsOnline').textContent = online;
  document.getElementById('hostsOffline').textContent = offline;
  document.getElementById('avgLatency').textContent = `${avgLatency} ms`;
  document.getElementById('openPorts').textContent = openPorts;

  renderHostGrid(hosts);
  renderLatencyChart(hosts);
}

function renderHostGrid(hosts) {
  const grid = document.getElementById('hostGrid');
  if (!hosts || hosts.length === 0) { grid.innerHTML = '<div class="loading">No hosts configured</div>'; return; }

  grid.innerHTML = hosts.map(host => {
    const isAlive = host.ping && host.ping.alive;
    const latency = host.ping && host.ping.time ? `${host.ping.time.toFixed(1)} ms` : 'N/A';
    const portsHtml = (host.ports || []).map(p => `<span class="port-badge ${p.open ? 'open' : 'closed'}">:${p.port} ${p.open ? 'open' : 'closed'}</span>`).join('');

    return `<div class="host-card">
      <div class="host-card-header">
        <div><div class="host-card-title">${escapeHtml(host.name)}</div><div class="host-card-address">${escapeHtml(host.host)}</div></div>
        <span class="status-badge ${isAlive ? 'online' : 'offline'}">${isAlive ? 'Online' : 'Offline'}</span>
      </div>
      <div class="host-card-stats">
        <div class="stat-item"><span class="stat-label">Latency</span><span class="stat-value">${latency}</span></div>
        <div class="stat-item"><span class="stat-label">Ports</span><span class="stat-value">${(host.ports || []).length}</span></div>
        <div class="stat-item"><span class="stat-label">Open</span><span class="stat-value">${(host.ports || []).filter(p => p.open).length}</span></div>
      </div>
      ${portsHtml ? `<div class="host-card-ports">${portsHtml}</div>` : ''}
    </div>`;
  }).join('');
}

function renderLatencyChart(hosts) {
  const container = document.getElementById('latencyChart');
  const maxLatency = Math.max(...hosts.filter(h => h.ping && h.ping.time).map(h => h.ping.time), 1);

  container.innerHTML = hosts.map(host => {
    const time = host.ping && host.ping.time ? host.ping.time : 0;
    const pct = maxLatency > 0 ? (time / maxLatency) * 100 : 0;
    let cls = ''; if (time > 200) cls = 'high'; else if (time > 100) cls = 'medium';
    return `<div class="chart-bar-group">
      <div class="chart-value">${time > 0 ? time.toFixed(0) + 'ms' : 'N/A'}</div>
      <div class="chart-bar ${cls}" style="height: ${Math.max(pct, 3)}%"></div>
      <div class="chart-label">${escapeHtml(host.name)}</div>
    </div>`;
  }).join('');
}

// ===== HOST MANAGEMENT =====
async function loadHosts() {
  const hosts = await fetchAPI('hosts');
  const list = document.getElementById('hostList');
  if (!hosts || hosts.length === 0) { list.innerHTML = '<div class="loading">No hosts configured</div>'; return; }
  list.innerHTML = hosts.map(host => `<div class="host-list-item">
    <div class="host-list-item-info">
      <span class="host-list-item-name">${escapeHtml(host.name)}</span>
      <span class="host-list-item-details">${escapeHtml(host.host)} | Ports: ${host.ports.join(', ')}</span>
    </div>
    <button class="btn btn-danger" onclick="removeHost('${escapeHtml(host.host)}')">Remove</button>
  </div>`).join('');
}

async function addHost() {
  const name = document.getElementById('hostName').value.trim();
  const host = document.getElementById('hostAddress').value.trim();
  const portsStr = document.getElementById('hostPorts').value.trim();
  if (!name || !host) { alert('Please enter a name and host address'); return; }
  const ports = portsStr ? portsStr.split(',').map(p => parseInt(p.trim())).filter(p => !isNaN(p)) : [80];
  await fetch('/api/hosts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, host, ports }) });
  document.getElementById('hostName').value = '';
  document.getElementById('hostAddress').value = '';
  document.getElementById('hostPorts').value = '';
  loadHosts();
}

async function removeHost(host) {
  if (!confirm(`Remove host "${host}"?`)) return;
  await fetch(`/api/hosts/${encodeURIComponent(host)}`, { method: 'DELETE' });
  loadHosts();
}

// ===== SYSTEM INFO =====
async function loadSystemInfo() {
  const data = await fetchAPI('system');
  if (!data) return;
  const sys = data.system;
  document.getElementById('systemInfo').innerHTML = `
    <div class="info-row"><span class="info-label">Hostname</span><span class="info-value">${escapeHtml(sys.hostname)}</span></div>
    <div class="info-row"><span class="info-label">Platform</span><span class="info-value">${sys.platform} (${sys.arch})</span></div>
    <div class="info-row"><span class="info-label">CPU</span><span class="info-value">${escapeHtml(sys.cpuModel)}</span></div>
    <div class="info-row"><span class="info-label">Cores</span><span class="info-value">${sys.cpuCount}</span></div>
    <div class="info-row"><span class="info-label">Memory</span><span class="info-value">${formatBytes(sys.usedMemory)} / ${formatBytes(sys.totalMemory)}</span></div>
    <div class="info-row"><span class="info-label">Memory %</span><span class="info-value">${sys.memoryUsagePercent}%</span></div>
    <div class="info-row" style="flex-direction:column;align-items:stretch;gap:4px;">
      <div class="progress-bar"><div class="progress-fill ${getProgressColor(parseFloat(sys.memoryUsagePercent))}" style="width:${sys.memoryUsagePercent}%"></div></div>
    </div>
    <div class="info-row"><span class="info-label">Uptime</span><span class="info-value">${formatUptime(sys.uptime)}</span></div>
    <div class="info-row"><span class="info-label">Load Avg</span><span class="info-value">${sys.loadAvg.map(l => l.toFixed(2)).join(' | ')}</span></div>`;

  const interfaces = data.interfaces.filter(i => !i.internal);
  document.getElementById('interfacesList').innerHTML = interfaces.length === 0 ? '<div class="loading">No external interfaces</div>' :
    interfaces.map(iface => `<div class="interface-item">
      <div class="interface-name">${escapeHtml(iface.interface)}</div>
      <div class="interface-details">Address: ${iface.address} | ${iface.family} | MAC: ${iface.mac}</div>
    </div>`).join('');
}

// ===== HISTORY =====
async function loadHistory() {
  const history = await fetchAPI('history');
  const list = document.getElementById('historyList');
  if (!history || history.length === 0) { list.innerHTML = '<div class="loading">No history yet. Click Refresh to start monitoring.</div>'; return; }
  list.innerHTML = history.slice().reverse().map(entry => {
    const time = new Date(entry.timestamp).toLocaleString('id-ID');
    const online = entry.hosts.filter(h => h.ping && h.ping.alive).length;
    const offline = entry.hosts.length - online;
    return `<div class="history-item">
      <div class="history-time">${time}</div>
      <div class="history-summary">
        <span style="color:var(--accent-green)">&#9679; ${online} Online</span>
        <span style="color:var(--accent-red)">&#9679; ${offline} Offline</span>
      </div>
    </div>`;
  }).join('');
}



// ===== SDN ROUTING =====
async function loadSDN() {
  const topology = await fetchAPI('sdn/topology');
  const flows = await fetchAPI('sdn/flows');
  const policies = await fetchAPI('sdn/policies');

  if (!topology) return;

  // Summary
  document.getElementById('sdnSwitches').textContent = topology.stats.totalSwitches;
  document.getElementById('sdnLinks').textContent = topology.stats.totalLinks;
  document.getElementById('sdnFlows').textContent = topology.stats.totalFlows;
  document.getElementById('sdnAvgUtil').textContent = topology.stats.avgUtilization + '%';

  // Switches Grid
  document.getElementById('sdnSwitchGrid').innerHTML = topology.switches.map(sw => `
    <div class="host-card">
      <div class="host-card-header">
        <div><div class="host-card-title">${escapeHtml(sw.name)}</div><div class="host-card-address">${sw.ip} | ${sw.type}</div></div>
        <span class="status-badge ${sw.status}">${sw.status}</span>
      </div>
      <div class="host-card-stats">
        <div class="stat-item"><span class="stat-label">Ports</span><span class="stat-value">${sw.ports}</span></div>
        <div class="stat-item"><span class="stat-label">Flows</span><span class="stat-value">${sw.activeFlows}</span></div>
        <div class="stat-item"><span class="stat-label">Throughput</span><span class="stat-value">${sw.throughput} Mbps</span></div>
      </div>
    </div>`).join('');

  // Links Table
  const linksBody = document.querySelector('#sdnLinksTable tbody');
  linksBody.innerHTML = topology.links.map(link => {
    const srcName = topology.switches.find(s => s.id === link.src)?.name || link.src;
    const dstName = topology.switches.find(s => s.id === link.dst)?.name || link.dst;
    const color = getProgressColor(link.utilization);
    return `<tr>
      <td>${link.id}</td><td>${escapeHtml(srcName)}</td><td>${escapeHtml(dstName)}</td>
      <td>${link.bandwidth} Mbps</td>
      <td><div class="util-bar"><div class="progress-bar"><div class="progress-fill ${color}" style="width:${link.utilization}%"></div></div><span>${link.utilization}%</span></div></td>
      <td>${link.latency} ms</td>
    </tr>`;
  }).join('');

  // Flow Table
  if (flows) {
    const flowBody = document.querySelector('#sdnFlowTable tbody');
    flowBody.innerHTML = flows.slice(-15).reverse().map(f => `<tr>
      <td class="mono">${f.id}</td><td class="mono">${f.srcIP}</td><td class="mono">${f.dstIP}</td>
      <td>${f.protocol}</td>
      <td><span class="status-badge ${f.action === 'DROP' ? 'critical' : f.action === 'REDIRECT' ? 'warning' : 'active'}">${f.action}</span></td>
      <td>${f.packets.toLocaleString()}</td>
    </tr>`).join('');
  }

  // Policies
  if (policies) {
    document.getElementById('sdnPoliciesList').innerHTML = policies.map(p => `
      <div class="host-list-item">
        <div class="host-list-item-info">
          <span class="host-list-item-name">${escapeHtml(p.name)} <span class="status-badge ${p.status}">${p.status}</span></span>
          <span class="host-list-item-details">Type: ${p.type} | Priority: ${p.priority} | Match: ${p.matchCriteria} | Action: ${p.action}</span>
        </div>
      </div>`).join('');
  }
}



// ===== AI TRAFFIC ANALYSIS =====
async function loadAI() {
  const dashboard = await fetchAPI('ai/dashboard');
  const traffic = await fetchAPI('ai/traffic?limit=30');
  const anomalies = await fetchAPI('ai/anomalies');
  const predictions = await fetchAPI('ai/predictions');
  const protocols = await fetchAPI('ai/protocols');

  if (!dashboard) return;

  // Summary Cards
  document.getElementById('aiTrafficRate').textContent = dashboard.currentTraffic;
  document.getElementById('aiBandwidth').textContent = dashboard.bandwidth + ' Mbps';
  document.getElementById('aiAnomalies').textContent = dashboard.activeAnomalies;
  document.getElementById('aiModelAccuracy').textContent = dashboard.model.accuracy + '%';

  // Traffic Chart
  if (traffic && traffic.length > 0) {
    const maxPps = Math.max(...traffic.map(t => t.packetsPerSec), 1);
    document.getElementById('aiTrafficChart').innerHTML = traffic.map((t, i) => {
      const pct = (t.packetsPerSec / maxPps) * 100;
      let cls = '';
      if (t.packetsPerSec > maxPps * 0.8) cls = 'high';
      else if (t.packetsPerSec > maxPps * 0.5) cls = 'medium';
      else cls = 'cyan';
      return `<div class="chart-bar-group">
        <div class="chart-value">${t.packetsPerSec}</div>
        <div class="chart-bar ${cls}" style="height:${Math.max(pct, 2)}%"></div>
        <div class="chart-label">${i % 5 === 0 ? timeAgo(t.timestamp) : ''}</div>
      </div>`;
    }).join('');
  }

  // AI Model Info
  const model = dashboard.model;
  document.getElementById('aiModelInfo').innerHTML = `
    <div class="info-row"><span class="info-label">Model</span><span class="info-value">${model.name}</span></div>
    <div class="info-row"><span class="info-label">Status</span><span class="info-value"><span class="status-badge active">${model.status}</span></span></div>
    <div class="info-row"><span class="info-label">Accuracy</span><span class="info-value">${model.accuracy}%</span></div>
    <div class="info-row"><span class="info-label">Last Trained</span><span class="info-value">${new Date(model.lastTrained).toLocaleDateString('id-ID')}</span></div>
    <div class="info-row"><span class="info-label">Methods</span><span class="info-value" style="font-size:10px;text-align:right;max-width:200px">${model.detectionMethods.join(', ')}</span></div>
    <div class="info-row"><span class="info-label">Categories</span><span class="info-value" style="font-size:10px">
      Normal: ${dashboard.categories.normal.percentage}% |
      Suspicious: ${dashboard.categories.suspicious.percentage}% |
      Malicious: ${dashboard.categories.malicious.percentage}%
    </span></div>`;

  // Predictions
  if (predictions && predictions.length > 0) {
    document.getElementById('aiPredictions').innerHTML = predictions.map(p => `
      <div class="host-list-item">
        <div class="host-list-item-info">
          <span class="host-list-item-name">${p.predictedPackets} pps <span class="status-badge ${p.riskLevel === 'high' ? 'critical' : p.riskLevel === 'medium' ? 'warning' : 'active'}">${p.riskLevel} risk</span></span>
          <span class="host-list-item-details">Confidence: ${p.confidence}% | ${new Date(p.timestamp).toLocaleTimeString('id-ID')}</span>
        </div>
      </div>`).join('');
  } else {
    document.getElementById('aiPredictions').innerHTML = '<div class="loading">Generating predictions...</div>';
  }

  // Anomalies
  if (anomalies && anomalies.length > 0) {
    document.getElementById('aiAnomaliesList').innerHTML = anomalies.slice().reverse().map(a => `
      <div class="alert-item ${a.severity}">
        <div class="alert-icon">${a.severity === 'critical' ? '&#9888;' : '&#9679;'}</div>
        <div class="alert-content">
          <div class="alert-title">${a.type.replace(/_/g, ' ').toUpperCase()}</div>
          <div class="alert-desc">${escapeHtml(a.description)}</div>
          <div class="alert-time">${timeAgo(a.timestamp)}</div>
        </div>
        <div class="alert-confidence">AI: ${a.aiConfidence}%</div>
      </div>`).join('');
  } else {
    document.getElementById('aiAnomaliesList').innerHTML = '<div class="loading">No anomalies detected</div>';
  }

  // Protocol Distribution
  if (protocols) {
    const colors = ['var(--accent-blue)', 'var(--accent-green)', 'var(--accent-purple)', 'var(--accent-cyan)', 'var(--accent-yellow)', 'var(--accent-orange)', 'var(--accent-red)', '#fb7185'];
    const sorted = Object.entries(protocols).sort((a, b) => b[1].percentage - a[1].percentage);
    document.getElementById('aiProtocolDist').innerHTML = sorted.map(([proto, data], i) => `
      <div class="protocol-bar-item">
        <div class="protocol-bar-label">${proto}</div>
        <div class="protocol-bar-track"><div class="protocol-bar-fill" style="width:${data.percentage}%;background:${colors[i % colors.length]}"></div></div>
        <div class="protocol-bar-value">${data.percentage}%</div>
      </div>`).join('');
  }
}



// ===== HYBRID CLOUD LAB =====
async function loadCloud() {
  const data = await fetchAPI('cloud/dashboard');
  if (!data) return;

  const { summary, environments, connections, services } = data;

  // Summary Cards
  document.getElementById('cloudEnvs').textContent = summary.totalEnvironments;
  document.getElementById('cloudInstances').textContent = summary.totalInstances;
  document.getElementById('cloudServices').textContent = `${summary.runningServices}/${summary.totalServices}`;
  document.getElementById('cloudCost').textContent = `$${summary.totalMonthlyCost.toLocaleString()}`;

  // Environments Grid
  document.getElementById('cloudEnvGrid').innerHTML = environments.map(env => {
    const cpuColor = getProgressColor(env.resources.cpu);
    const memColor = getProgressColor(env.resources.memory);
    const storColor = getProgressColor(env.resources.storage);
    return `<div class="host-card">
      <div class="host-card-header">
        <div><div class="host-card-title">${escapeHtml(env.name)}</div><div class="host-card-address">${env.provider} | ${env.region}</div></div>
        <span class="status-badge ${env.status}">${env.status}</span>
      </div>
      <div class="host-card-stats">
        <div class="stat-item"><span class="stat-label">Type</span><span class="stat-value">${env.type}</span></div>
        <div class="stat-item"><span class="stat-label">Instances</span><span class="stat-value">${env.instances}</span></div>
        <div class="stat-item"><span class="stat-label">Cost</span><span class="stat-value">$${env.cost}</span></div>
      </div>
      <div class="resource-bars">
        <div class="resource-row"><span class="resource-label">CPU</span><div class="resource-bar-track"><div class="resource-bar-fill" style="width:${env.resources.cpu}%;background:var(--accent-${cpuColor === 'red' ? 'red' : cpuColor === 'yellow' ? 'yellow' : 'green'})"></div></div><span class="resource-value">${env.resources.cpu}%</span></div>
        <div class="resource-row"><span class="resource-label">MEM</span><div class="resource-bar-track"><div class="resource-bar-fill" style="width:${env.resources.memory}%;background:var(--accent-${memColor === 'red' ? 'red' : memColor === 'yellow' ? 'yellow' : 'blue'})"></div></div><span class="resource-value">${env.resources.memory}%</span></div>
        <div class="resource-row"><span class="resource-label">STOR</span><div class="resource-bar-track"><div class="resource-bar-fill" style="width:${env.resources.storage}%;background:var(--accent-${storColor === 'red' ? 'red' : storColor === 'yellow' ? 'yellow' : 'purple'})"></div></div><span class="resource-value">${env.resources.storage}%</span></div>
      </div>
    </div>`;
  }).join('');

  // Connections Table
  const connBody = document.querySelector('#cloudConnTable tbody');
  connBody.innerHTML = connections.map(c => {
    const srcName = environments.find(e => e.id === c.src)?.name || c.src;
    const dstName = environments.find(e => e.id === c.dst)?.name || c.dst;
    return `<tr>
      <td>${escapeHtml(srcName)}</td><td>${escapeHtml(dstName)}</td><td>${c.type}</td>
      <td><span class="status-badge ${c.status}">${c.status}</span></td>
      <td>${c.latency} ms</td><td>${c.packetLoss}%</td>
    </tr>`;
  }).join('');

  // Services Table
  const svcBody = document.querySelector('#cloudServicesTable tbody');
  svcBody.innerHTML = services.map(s => {
    const envName = environments.find(e => e.id === s.environment)?.name || s.environment;
    return `<tr>
      <td><strong>${escapeHtml(s.name)}</strong></td><td>${escapeHtml(envName)}</td><td>${s.type}</td>
      <td><span class="status-badge ${s.status}">${s.status}</span></td>
      <td>${s.replicas}</td>
      <td><div class="util-bar"><div class="progress-bar"><div class="progress-fill ${getProgressColor(s.cpu)}" style="width:${s.cpu}%"></div></div><span>${s.cpu}%</span></div></td>
      <td><div class="util-bar"><div class="progress-bar"><div class="progress-fill ${getProgressColor(s.memory)}" style="width:${s.memory}%"></div></div><span>${s.memory}%</span></div></td>
    </tr>`;
  }).join('');
}



// ===== IoT + NETWORK INTEGRATION =====
async function loadIoT() {
  const data = await fetchAPI('iot/dashboard');
  if (!data) return;

  const { summary, gateways, devices, networkMetrics, recentTelemetry, alerts } = data;

  // Summary Cards
  document.getElementById('iotDevices').textContent = `${summary.activeDevices}/${summary.totalDevices}`;
  document.getElementById('iotGateways').textContent = `${summary.onlineGateways}/${summary.totalGateways}`;
  document.getElementById('iotMsgRate').textContent = networkMetrics.messagesPerSecond;
  document.getElementById('iotAlerts').textContent = summary.activeAlerts;

  // Gateways Grid
  document.getElementById('iotGatewayGrid').innerHTML = gateways.map(gw => `
    <div class="host-card">
      <div class="host-card-header">
        <div><div class="host-card-title">${escapeHtml(gw.name)}</div><div class="host-card-address">${gw.ip} | ${gw.protocol}</div></div>
        <span class="status-badge ${gw.status}">${gw.status}</span>
      </div>
      <div class="host-card-stats">
        <div class="stat-item"><span class="stat-label">Devices</span><span class="stat-value">${gw.connectedDevices}</span></div>
        <div class="stat-item"><span class="stat-label">Uptime</span><span class="stat-value">${formatUptime(gw.uptime)}</span></div>
      </div>
    </div>`).join('');

  // Devices Table
  const devBody = document.querySelector('#iotDevicesTable tbody');
  devBody.innerHTML = devices.map(d => {
    const gwName = gateways.find(g => g.id === d.gateway)?.name || d.gateway;
    const batteryHtml = d.battery !== null
      ? `<div class="util-bar"><div class="progress-bar"><div class="progress-fill ${d.battery > 50 ? 'green' : d.battery > 20 ? 'yellow' : 'red'}" style="width:${d.battery}%"></div></div><span>${Math.floor(d.battery)}%</span></div>`
      : '<span style="color:var(--text-muted)">AC</span>';
    const signalStr = d.signal > -40 ? 'Excellent' : d.signal > -55 ? 'Good' : d.signal > -70 ? 'Fair' : 'Weak';
    const signalColor = d.signal > -40 ? 'var(--accent-green)' : d.signal > -55 ? 'var(--accent-blue)' : d.signal > -70 ? 'var(--accent-yellow)' : 'var(--accent-red)';
    return `<tr>
      <td><strong>${escapeHtml(d.name)}</strong></td>
      <td>${d.type} / ${d.subtype}</td>
      <td class="mono">${escapeHtml(gwName)}</td>
      <td><span class="status-badge ${d.status}">${d.status}</span></td>
      <td class="mono">${d.lastValue} ${d.unit}</td>
      <td>${batteryHtml}</td>
      <td><span style="color:${signalColor}">${d.signal} dBm (${signalStr})</span></td>
    </tr>`;
  }).join('');

  // Telemetry
  if (recentTelemetry && recentTelemetry.length > 0) {
    document.getElementById('iotTelemetryList').innerHTML = recentTelemetry.slice().reverse().map(t => `
      <div class="host-list-item">
        <div class="host-list-item-info">
          <span class="host-list-item-name">${escapeHtml(t.deviceName)} <span style="color:var(--text-muted);font-weight:400;font-size:11px">(${t.type})</span></span>
          <span class="host-list-item-details">Value: ${t.value} ${t.unit} | Signal: ${t.signal} dBm | ${timeAgo(t.timestamp)}</span>
        </div>
      </div>`).join('');
  } else {
    document.getElementById('iotTelemetryList').innerHTML = '<div class="loading">Waiting for telemetry data...</div>';
  }

  // IoT Alerts
  if (alerts && alerts.length > 0) {
    document.getElementById('iotAlertsList').innerHTML = alerts.map(a => `
      <div class="alert-item ${a.severity}">
        <div class="alert-icon">${a.severity === 'critical' ? '&#9888;' : '&#9679;'}</div>
        <div class="alert-content">
          <div class="alert-title">${escapeHtml(a.deviceName)} - ${a.type.replace(/_/g, ' ')}</div>
          <div class="alert-desc">${escapeHtml(a.message)}</div>
          <div class="alert-time">${timeAgo(a.timestamp)}</div>
        </div>
      </div>`).join('');
  } else {
    document.getElementById('iotAlertsList').innerHTML = '<div class="loading">No active alerts</div>';
  }
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  refreshData();
  startAutoRefresh();
});
