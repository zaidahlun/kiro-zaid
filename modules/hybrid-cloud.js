/**
 * Hybrid Cloud Lab Module
 * Monitor and manage hybrid cloud environments (on-premise + multi-cloud)
 */

class HybridCloudLab {
  constructor() {
    // Cloud environments
    this.environments = [
      {
        id: 'env-on-prem',
        name: 'On-Premise DC',
        type: 'on-premise',
        provider: 'Local',
        region: 'Jakarta, ID',
        status: 'healthy',
        resources: { cpu: 0, memory: 0, storage: 0, network: 0 },
        instances: 12,
        cost: 0,
      },
      {
        id: 'env-aws',
        name: 'AWS Production',
        type: 'public-cloud',
        provider: 'AWS',
        region: 'ap-southeast-1',
        status: 'healthy',
        resources: { cpu: 0, memory: 0, storage: 0, network: 0 },
        instances: 8,
        cost: 2450,
      },
      {
        id: 'env-azure',
        name: 'Azure Staging',
        type: 'public-cloud',
        provider: 'Azure',
        region: 'Southeast Asia',
        status: 'healthy',
        resources: { cpu: 0, memory: 0, storage: 0, network: 0 },
        instances: 5,
        cost: 1800,
      },
      {
        id: 'env-gcp',
        name: 'GCP Analytics',
        type: 'public-cloud',
        provider: 'GCP',
        region: 'asia-southeast1',
        status: 'warning',
        resources: { cpu: 0, memory: 0, storage: 0, network: 0 },
        instances: 4,
        cost: 1200,
      },
    ];

    // Services running across environments
    this.services = [
      { id: 'svc-01', name: 'API Gateway', environment: 'env-aws', type: 'gateway', status: 'running', replicas: 3, cpu: 0, memory: 0, requests: 0 },
      { id: 'svc-02', name: 'Auth Service', environment: 'env-aws', type: 'microservice', status: 'running', replicas: 2, cpu: 0, memory: 0, requests: 0 },
      { id: 'svc-03', name: 'Database Primary', environment: 'env-on-prem', type: 'database', status: 'running', replicas: 1, cpu: 0, memory: 0, requests: 0 },
      { id: 'svc-04', name: 'Database Replica', environment: 'env-azure', type: 'database', status: 'running', replicas: 2, cpu: 0, memory: 0, requests: 0 },
      { id: 'svc-05', name: 'ML Pipeline', environment: 'env-gcp', type: 'compute', status: 'running', replicas: 4, cpu: 0, memory: 0, requests: 0 },
      { id: 'svc-06', name: 'Message Queue', environment: 'env-on-prem', type: 'messaging', status: 'running', replicas: 3, cpu: 0, memory: 0, requests: 0 },
      { id: 'svc-07', name: 'CDN Edge', environment: 'env-aws', type: 'cdn', status: 'running', replicas: 5, cpu: 0, memory: 0, requests: 0 },
      { id: 'svc-08', name: 'Monitoring Agent', environment: 'env-on-prem', type: 'agent', status: 'running', replicas: 1, cpu: 0, memory: 0, requests: 0 },
      { id: 'svc-09', name: 'Log Aggregator', environment: 'env-azure', type: 'logging', status: 'degraded', replicas: 2, cpu: 0, memory: 0, requests: 0 },
      { id: 'svc-10', name: 'Container Registry', environment: 'env-gcp', type: 'registry', status: 'running', replicas: 1, cpu: 0, memory: 0, requests: 0 },
    ];

    // VPN/Connectivity between environments
    this.connections = [
      { id: 'conn-01', src: 'env-on-prem', dst: 'env-aws', type: 'VPN IPSec', status: 'connected', bandwidth: 1000, latency: 0, packetLoss: 0 },
      { id: 'conn-02', src: 'env-on-prem', dst: 'env-azure', type: 'ExpressRoute', status: 'connected', bandwidth: 2000, latency: 0, packetLoss: 0 },
      { id: 'conn-03', src: 'env-aws', dst: 'env-gcp', type: 'VPN IPSec', status: 'connected', bandwidth: 5000, latency: 0, packetLoss: 0 },
      { id: 'conn-04', src: 'env-azure', dst: 'env-gcp', type: 'Peering', status: 'connected', bandwidth: 3000, latency: 0, packetLoss: 0 },
    ];

    // Cost history
    this.costHistory = [];

    // Start simulation
    this._startSimulation();
  }

  _startSimulation() {
    // Generate initial cost history
    for (let i = 30; i >= 0; i--) {
      const date = new Date(Date.now() - i * 86400000);
      this.costHistory.push({
        date: date.toISOString().split('T')[0],
        onPremise: 0,
        aws: Math.floor(70 + Math.random() * 30),
        azure: Math.floor(50 + Math.random() * 25),
        gcp: Math.floor(35 + Math.random() * 15),
      });
    }

    // Continuous simulation
    setInterval(() => {
      this._updateResources();
      this._updateConnections();
      this._updateServices();
    }, 5000);
  }

  _updateResources() {
    this.environments.forEach(env => {
      env.resources.cpu = parseFloat((30 + Math.random() * 50).toFixed(1));
      env.resources.memory = parseFloat((40 + Math.random() * 40).toFixed(1));
      env.resources.storage = parseFloat((20 + Math.random() * 60).toFixed(1));
      env.resources.network = parseFloat((10 + Math.random() * 70).toFixed(1));

      // Random status changes
      if (Math.random() < 0.02) {
        env.status = env.resources.cpu > 80 ? 'warning' : 'healthy';
      }
    });
  }

  _updateConnections() {
    this.connections.forEach(conn => {
      conn.latency = parseFloat((5 + Math.random() * 30).toFixed(1));
      conn.packetLoss = parseFloat((Math.random() * 2).toFixed(2));
      conn.currentBandwidth = Math.floor(conn.bandwidth * (0.3 + Math.random() * 0.6));

      if (conn.packetLoss > 1.5) {
        conn.status = 'degraded';
      } else {
        conn.status = 'connected';
      }
    });
  }

  _updateServices() {
    this.services.forEach(svc => {
      svc.cpu = parseFloat((10 + Math.random() * 70).toFixed(1));
      svc.memory = parseFloat((20 + Math.random() * 60).toFixed(1));
      svc.requests = Math.floor(Math.random() * 5000);

      if (Math.random() < 0.01 && svc.status === 'running') {
        svc.status = 'degraded';
      } else if (Math.random() < 0.05 && svc.status === 'degraded') {
        svc.status = 'running';
      }
    });
  }

  // Public API
  getEnvironments() {
    return this.environments;
  }

  getServices() {
    return this.services;
  }

  getConnections() {
    return this.connections;
  }

  getCostSummary() {
    const totalMonthlyCost = this.environments.reduce((a, e) => a + e.cost, 0);
    return {
      totalMonthlyCost,
      byProvider: {
        onPremise: this.environments.filter(e => e.type === 'on-premise').reduce((a, e) => a + e.cost, 0),
        aws: this.environments.filter(e => e.provider === 'AWS').reduce((a, e) => a + e.cost, 0),
        azure: this.environments.filter(e => e.provider === 'Azure').reduce((a, e) => a + e.cost, 0),
        gcp: this.environments.filter(e => e.provider === 'GCP').reduce((a, e) => a + e.cost, 0),
      },
      history: this.costHistory.slice(-14),
      forecast: totalMonthlyCost * 1.05,
    };
  }

  getDashboard() {
    const totalInstances = this.environments.reduce((a, e) => a + e.instances, 0);
    const healthyEnvs = this.environments.filter(e => e.status === 'healthy').length;
    const runningServices = this.services.filter(s => s.status === 'running').length;
    const connectedLinks = this.connections.filter(c => c.status === 'connected').length;

    return {
      environments: this.environments,
      summary: {
        totalEnvironments: this.environments.length,
        healthyEnvironments: healthyEnvs,
        totalInstances,
        totalServices: this.services.length,
        runningServices,
        degradedServices: this.services.filter(s => s.status === 'degraded').length,
        connectedLinks,
        totalLinks: this.connections.length,
        totalMonthlyCost: this.environments.reduce((a, e) => a + e.cost, 0),
      },
      connections: this.connections,
      services: this.services,
    };
  }

  // Scale a service
  scaleService(id, replicas) {
    const svc = this.services.find(s => s.id === id);
    if (svc) {
      svc.replicas = replicas;
    }
    return svc;
  }

  // Migrate service between environments
  migrateService(id, targetEnv) {
    const svc = this.services.find(s => s.id === id);
    if (svc) {
      svc.environment = targetEnv;
      svc.status = 'migrating';
      setTimeout(() => { svc.status = 'running'; }, 10000);
    }
    return svc;
  }
}

module.exports = HybridCloudLab;
