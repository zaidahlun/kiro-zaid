const http = require('http');
const fs = require('fs');
const path = require('path');
const NetworkMonitor = require('./monitor');
const SDNController = require('./modules/sdn-routing');
const AITrafficAnalyzer = require('./modules/ai-traffic');
const HybridCloudLab = require('./modules/hybrid-cloud');
const IoTNetworkManager = require('./modules/iot-network');

const PORT = process.env.PORT || 3000;

// Initialize all modules
const monitor = new NetworkMonitor();
const sdn = new SDNController();
const aiTraffic = new AITrafficAnalyzer();
const hybridCloud = new HybridCloudLab();
const iot = new IoTNetworkManager();

// MIME types for static files
const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

// Serve static files from public directory
function serveStatic(req, res) {
  let filePath = req.url === '/' ? '/index.html' : req.url;
  filePath = path.join(__dirname, 'public', filePath);

  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('500 Internal Server Error');
      }
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

// Parse JSON body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
  });
}

// API routes
async function handleAPI(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;

  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  try {
    // ==========================================
    // NETWORK MONITORING (Original)
    // ==========================================

    if (pathname === '/api/status' && req.method === 'GET') {
      const results = await monitor.runCheck();
      res.writeHead(200);
      res.end(JSON.stringify(results));
      return;
    }

    if (pathname === '/api/history' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(monitor.getHistory()));
      return;
    }

    if (pathname === '/api/hosts' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(monitor.getHosts()));
      return;
    }

    if (pathname === '/api/hosts' && req.method === 'POST') {
      const body = await parseBody(req);
      if (!body.name || !body.host) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'name and host are required' }));
        return;
      }
      monitor.addHost(body.name, body.host, body.ports || [80]);
      res.writeHead(201);
      res.end(JSON.stringify({ message: 'Host added', hosts: monitor.getHosts() }));
      return;
    }

    if (pathname.startsWith('/api/hosts/') && req.method === 'DELETE') {
      const host = decodeURIComponent(pathname.split('/api/hosts/')[1]);
      monitor.removeHost(host);
      res.writeHead(200);
      res.end(JSON.stringify({ message: 'Host removed', hosts: monitor.getHosts() }));
      return;
    }

    if (pathname === '/api/system' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify({ system: monitor.getSystemStats(), interfaces: monitor.getNetworkInterfaces() }));
      return;
    }

    if (pathname.startsWith('/api/ping/') && req.method === 'GET') {
      const host = decodeURIComponent(pathname.split('/api/ping/')[1]);
      const result = await monitor.ping(host);
      res.writeHead(200);
      res.end(JSON.stringify(result));
      return;
    }

    // ==========================================
    // SDN ROUTING
    // ==========================================

    if (pathname === '/api/sdn/topology' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(sdn.getTopology()));
      return;
    }

    if (pathname === '/api/sdn/flows' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(sdn.getFlowTable()));
      return;
    }

    if (pathname === '/api/sdn/policies' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(sdn.getPolicies()));
      return;
    }

    if (pathname === '/api/sdn/policies' && req.method === 'POST') {
      const body = await parseBody(req);
      const policy = sdn.addPolicy(body.name, body.type, body.priority, body.matchCriteria, body.action);
      res.writeHead(201);
      res.end(JSON.stringify(policy));
      return;
    }

    if (pathname.startsWith('/api/sdn/policies/') && pathname.endsWith('/toggle') && req.method === 'PUT') {
      const id = pathname.split('/api/sdn/policies/')[1].replace('/toggle', '');
      const policy = sdn.togglePolicy(id);
      res.writeHead(200);
      res.end(JSON.stringify(policy));
      return;
    }

    if (pathname.startsWith('/api/sdn/policies/') && req.method === 'DELETE') {
      const id = pathname.split('/api/sdn/policies/')[1];
      sdn.deletePolicy(id);
      res.writeHead(200);
      res.end(JSON.stringify({ message: 'Policy deleted' }));
      return;
    }

    if (pathname.startsWith('/api/sdn/switch/') && req.method === 'GET') {
      const id = pathname.split('/api/sdn/switch/')[1];
      res.writeHead(200);
      res.end(JSON.stringify(sdn.getSwitch(id)));
      return;
    }

    if (pathname.startsWith('/api/sdn/switch/') && req.method === 'PUT') {
      const id = pathname.split('/api/sdn/switch/')[1];
      const body = await parseBody(req);
      const sw = sdn.updateSwitchStatus(id, body.status);
      res.writeHead(200);
      res.end(JSON.stringify(sw));
      return;
    }

    // ==========================================
    // AI TRAFFIC ANALYSIS
    // ==========================================

    if (pathname === '/api/ai/dashboard' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(aiTraffic.getDashboardSummary()));
      return;
    }

    if (pathname === '/api/ai/traffic' && req.method === 'GET') {
      const limit = parseInt(url.searchParams.get('limit')) || 60;
      res.writeHead(200);
      res.end(JSON.stringify(aiTraffic.getTrafficData(limit)));
      return;
    }

    if (pathname === '/api/ai/anomalies' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(aiTraffic.getAnomalies()));
      return;
    }

    if (pathname === '/api/ai/alerts' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(aiTraffic.getAlerts()));
      return;
    }

    if (pathname.startsWith('/api/ai/alerts/') && pathname.endsWith('/ack') && req.method === 'PUT') {
      const id = pathname.split('/api/ai/alerts/')[1].replace('/ack', '');
      const alert = aiTraffic.acknowledgeAlert(id);
      res.writeHead(200);
      res.end(JSON.stringify(alert));
      return;
    }

    if (pathname === '/api/ai/predictions' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(aiTraffic.getPredictions()));
      return;
    }

    if (pathname === '/api/ai/model' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(aiTraffic.getModelInfo()));
      return;
    }

    if (pathname === '/api/ai/protocols' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(aiTraffic.getProtocolDistribution()));
      return;
    }

    // ==========================================
    // HYBRID CLOUD LAB
    // ==========================================

    if (pathname === '/api/cloud/dashboard' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(hybridCloud.getDashboard()));
      return;
    }

    if (pathname === '/api/cloud/environments' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(hybridCloud.getEnvironments()));
      return;
    }

    if (pathname === '/api/cloud/services' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(hybridCloud.getServices()));
      return;
    }

    if (pathname === '/api/cloud/connections' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(hybridCloud.getConnections()));
      return;
    }

    if (pathname === '/api/cloud/costs' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(hybridCloud.getCostSummary()));
      return;
    }

    if (pathname.startsWith('/api/cloud/services/') && pathname.endsWith('/scale') && req.method === 'PUT') {
      const id = pathname.split('/api/cloud/services/')[1].replace('/scale', '');
      const body = await parseBody(req);
      const svc = hybridCloud.scaleService(id, body.replicas);
      res.writeHead(200);
      res.end(JSON.stringify(svc));
      return;
    }

    if (pathname.startsWith('/api/cloud/services/') && pathname.endsWith('/migrate') && req.method === 'PUT') {
      const id = pathname.split('/api/cloud/services/')[1].replace('/migrate', '');
      const body = await parseBody(req);
      const svc = hybridCloud.migrateService(id, body.targetEnv);
      res.writeHead(200);
      res.end(JSON.stringify(svc));
      return;
    }

    // ==========================================
    // IoT + NETWORK INTEGRATION
    // ==========================================

    if (pathname === '/api/iot/dashboard' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(iot.getDashboard()));
      return;
    }

    if (pathname === '/api/iot/devices' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(iot.getDevices()));
      return;
    }

    if (pathname === '/api/iot/devices' && req.method === 'POST') {
      const body = await parseBody(req);
      const device = iot.addDevice(body.name, body.type, body.subtype, body.gateway, body.unit);
      res.writeHead(201);
      res.end(JSON.stringify(device));
      return;
    }

    if (pathname.startsWith('/api/iot/devices/') && pathname.endsWith('/control') && req.method === 'PUT') {
      const id = pathname.split('/api/iot/devices/')[1].replace('/control', '');
      const body = await parseBody(req);
      const dev = iot.controlDevice(id, body.action);
      res.writeHead(200);
      res.end(JSON.stringify(dev));
      return;
    }

    if (pathname.startsWith('/api/iot/devices/') && req.method === 'DELETE') {
      const id = pathname.split('/api/iot/devices/')[1];
      iot.removeDevice(id);
      res.writeHead(200);
      res.end(JSON.stringify({ message: 'Device removed' }));
      return;
    }

    if (pathname === '/api/iot/gateways' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(iot.getGateways()));
      return;
    }

    if (pathname === '/api/iot/telemetry' && req.method === 'GET') {
      const deviceId = url.searchParams.get('deviceId');
      const limit = parseInt(url.searchParams.get('limit')) || 50;
      res.writeHead(200);
      res.end(JSON.stringify(iot.getTelemetry(deviceId, limit)));
      return;
    }

    if (pathname === '/api/iot/network' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(iot.getNetworkMetrics()));
      return;
    }

    if (pathname === '/api/iot/alerts' && req.method === 'GET') {
      res.writeHead(200);
      res.end(JSON.stringify(iot.getAlerts()));
      return;
    }

    if (pathname.startsWith('/api/iot/alerts/') && pathname.endsWith('/resolve') && req.method === 'PUT') {
      const id = pathname.split('/api/iot/alerts/')[1].replace('/resolve', '');
      const alert = iot.resolveAlert(id);
      res.writeHead(200);
      res.end(JSON.stringify(alert));
      return;
    }

    // 404 for unknown API routes
    res.writeHead(404);
    res.end(JSON.stringify({ error: 'API endpoint not found' }));
  } catch (error) {
    res.writeHead(500);
    res.end(JSON.stringify({ error: error.message }));
  }
}

// Create HTTP server
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/')) {
    handleAPI(req, res);
  } else {
    serveStatic(req, res);
  }
});

server.listen(PORT, () => {
  console.log(`🖥️  Network Monitoring System running at http://localhost:${PORT}`);
  console.log(`📡 Modules loaded: Network Monitor, SDN Routing, AI Traffic, Hybrid Cloud, IoT`);
  console.log(`🌐 Dashboard: http://localhost:${PORT}`);
});
