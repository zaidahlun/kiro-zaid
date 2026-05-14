const http = require('http');
const fs = require('fs');
const path = require('path');
const NetworkMonitor = require('./monitor');

const PORT = process.env.PORT || 3000;
const monitor = new NetworkMonitor();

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
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  try {
    // GET /api/status - Run monitoring check
    if (pathname === '/api/status' && req.method === 'GET') {
      const results = await monitor.runCheck();
      res.writeHead(200);
      res.end(JSON.stringify(results));
      return;
    }

    // GET /api/history - Get monitoring history
    if (pathname === '/api/history' && req.method === 'GET') {
      const history = monitor.getHistory();
      res.writeHead(200);
      res.end(JSON.stringify(history));
      return;
    }

    // GET /api/hosts - Get monitored hosts
    if (pathname === '/api/hosts' && req.method === 'GET') {
      const hosts = monitor.getHosts();
      res.writeHead(200);
      res.end(JSON.stringify(hosts));
      return;
    }

    // POST /api/hosts - Add a new host
    if (pathname === '/api/hosts' && req.method === 'POST') {
      const body = await parseBody(req);
      if (!body.name || !body.host) {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'name and host are required' }));
        return;
      }
      const ports = body.ports || [80];
      monitor.addHost(body.name, body.host, ports);
      res.writeHead(201);
      res.end(JSON.stringify({ message: 'Host added', hosts: monitor.getHosts() }));
      return;
    }

    // DELETE /api/hosts/:host - Remove a host
    if (pathname.startsWith('/api/hosts/') && req.method === 'DELETE') {
      const host = decodeURIComponent(pathname.split('/api/hosts/')[1]);
      monitor.removeHost(host);
      res.writeHead(200);
      res.end(JSON.stringify({ message: 'Host removed', hosts: monitor.getHosts() }));
      return;
    }

    // GET /api/system - Get system info
    if (pathname === '/api/system' && req.method === 'GET') {
      const stats = monitor.getSystemStats();
      const interfaces = monitor.getNetworkInterfaces();
      res.writeHead(200);
      res.end(JSON.stringify({ system: stats, interfaces }));
      return;
    }

    // GET /api/ping/:host - Ping specific host
    if (pathname.startsWith('/api/ping/') && req.method === 'GET') {
      const host = decodeURIComponent(pathname.split('/api/ping/')[1]);
      const result = await monitor.ping(host);
      res.writeHead(200);
      res.end(JSON.stringify(result));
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
  console.log(`📡 API available at http://localhost:${PORT}/api/status`);
});
