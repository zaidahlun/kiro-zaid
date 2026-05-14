/**
 * SDN Routing Module
 * Software Defined Networking - Simulated SDN controller with routing management
 */

class SDNController {
  constructor() {
    // Virtual network topology
    this.switches = [
      { id: 'sw-001', name: 'Core Switch 1', ip: '10.0.0.1', type: 'core', status: 'active', ports: 48, activeFlows: 0, throughput: 0 },
      { id: 'sw-002', name: 'Core Switch 2', ip: '10.0.0.2', type: 'core', status: 'active', ports: 48, activeFlows: 0, throughput: 0 },
      { id: 'sw-003', name: 'Distribution Switch 1', ip: '10.0.1.1', type: 'distribution', status: 'active', ports: 24, activeFlows: 0, throughput: 0 },
      { id: 'sw-004', name: 'Distribution Switch 2', ip: '10.0.1.2', type: 'distribution', status: 'active', ports: 24, activeFlows: 0, throughput: 0 },
      { id: 'sw-005', name: 'Access Switch 1', ip: '10.0.2.1', type: 'access', status: 'active', ports: 24, activeFlows: 0, throughput: 0 },
      { id: 'sw-006', name: 'Access Switch 2', ip: '10.0.2.2', type: 'access', status: 'active', ports: 24, activeFlows: 0, throughput: 0 },
      { id: 'sw-007', name: 'Access Switch 3', ip: '10.0.2.3', type: 'access', status: 'warning', ports: 12, activeFlows: 0, throughput: 0 },
    ];

    // Links between switches
    this.links = [
      { id: 'link-01', src: 'sw-001', dst: 'sw-003', bandwidth: 10000, utilization: 0, latency: 1 },
      { id: 'link-02', src: 'sw-001', dst: 'sw-004', bandwidth: 10000, utilization: 0, latency: 1 },
      { id: 'link-03', src: 'sw-002', dst: 'sw-003', bandwidth: 10000, utilization: 0, latency: 1 },
      { id: 'link-04', src: 'sw-002', dst: 'sw-004', bandwidth: 10000, utilization: 0, latency: 1 },
      { id: 'link-05', src: 'sw-003', dst: 'sw-005', bandwidth: 1000, utilization: 0, latency: 2 },
      { id: 'link-06', src: 'sw-003', dst: 'sw-006', bandwidth: 1000, utilization: 0, latency: 2 },
      { id: 'link-07', src: 'sw-004', dst: 'sw-006', bandwidth: 1000, utilization: 0, latency: 2 },
      { id: 'link-08', src: 'sw-004', dst: 'sw-007', bandwidth: 1000, utilization: 0, latency: 3 },
    ];

    // Flow table entries
    this.flowTable = [];
    this.flowIdCounter = 1;

    // Routing policies
    this.policies = [
      { id: 'pol-01', name: 'Load Balance', type: 'load-balance', priority: 100, status: 'active', matchCriteria: 'src=10.0.0.0/8', action: 'round-robin' },
      { id: 'pol-02', name: 'QoS Priority', type: 'qos', priority: 200, status: 'active', matchCriteria: 'dscp=46', action: 'priority-queue' },
      { id: 'pol-03', name: 'Firewall Block', type: 'security', priority: 300, status: 'active', matchCriteria: 'dst-port=23', action: 'drop' },
      { id: 'pol-04', name: 'VLAN Routing', type: 'vlan', priority: 50, status: 'active', matchCriteria: 'vlan=100-200', action: 'route' },
    ];

    // Start simulation
    this._simulateTraffic();
  }

  // Simulate live traffic and flow updates
  _simulateTraffic() {
    setInterval(() => {
      // Update switch stats
      this.switches.forEach(sw => {
        if (sw.status === 'active') {
          sw.activeFlows = Math.floor(Math.random() * 500) + 50;
          sw.throughput = Math.floor(Math.random() * (sw.type === 'core' ? 8000 : 2000)) + 100;
        } else {
          sw.activeFlows = Math.floor(Math.random() * 100);
          sw.throughput = Math.floor(Math.random() * 500);
        }
      });

      // Update link utilization
      this.links.forEach(link => {
        link.utilization = Math.floor(Math.random() * 85) + 5;
        link.latency = parseFloat((Math.random() * 5 + 0.5).toFixed(2));
      });

      // Generate some flow entries
      if (this.flowTable.length < 50) {
        this._generateFlow();
      }
      // Remove old flows
      if (this.flowTable.length > 40) {
        this.flowTable.shift();
      }
    }, 5000);
  }

  _generateFlow() {
    const protocols = ['TCP', 'UDP', 'ICMP', 'HTTP', 'HTTPS', 'DNS'];
    const actions = ['FORWARD', 'DROP', 'REDIRECT', 'MIRROR'];
    const srcIP = `10.0.${Math.floor(Math.random() * 3)}.${Math.floor(Math.random() * 254) + 1}`;
    const dstIP = `10.0.${Math.floor(Math.random() * 3)}.${Math.floor(Math.random() * 254) + 1}`;

    this.flowTable.push({
      id: `flow-${this.flowIdCounter++}`,
      srcIP,
      dstIP,
      srcPort: Math.floor(Math.random() * 60000) + 1024,
      dstPort: [80, 443, 22, 53, 8080, 3306][Math.floor(Math.random() * 6)],
      protocol: protocols[Math.floor(Math.random() * protocols.length)],
      action: actions[Math.floor(Math.random() * actions.length)],
      packets: Math.floor(Math.random() * 10000),
      bytes: Math.floor(Math.random() * 5000000),
      switchId: this.switches[Math.floor(Math.random() * this.switches.length)].id,
      timestamp: new Date().toISOString(),
    });
  }

  // Get full topology
  getTopology() {
    return {
      switches: this.switches,
      links: this.links,
      stats: {
        totalSwitches: this.switches.length,
        activeSwitches: this.switches.filter(s => s.status === 'active').length,
        totalLinks: this.links.length,
        avgUtilization: (this.links.reduce((a, l) => a + l.utilization, 0) / this.links.length).toFixed(1),
        totalFlows: this.flowTable.length,
      }
    };
  }

  // Get flow table
  getFlowTable() {
    return this.flowTable.slice(-30);
  }

  // Get routing policies
  getPolicies() {
    return this.policies;
  }

  // Add routing policy
  addPolicy(name, type, priority, matchCriteria, action) {
    const policy = {
      id: `pol-${String(this.policies.length + 1).padStart(2, '0')}`,
      name, type, priority, matchCriteria, action, status: 'active'
    };
    this.policies.push(policy);
    return policy;
  }

  // Toggle policy status
  togglePolicy(id) {
    const policy = this.policies.find(p => p.id === id);
    if (policy) {
      policy.status = policy.status === 'active' ? 'disabled' : 'active';
    }
    return policy;
  }

  // Delete policy
  deletePolicy(id) {
    this.policies = this.policies.filter(p => p.id !== id);
  }

  // Get switch details
  getSwitch(id) {
    return this.switches.find(s => s.id === id);
  }

  // Update switch status
  updateSwitchStatus(id, status) {
    const sw = this.switches.find(s => s.id === id);
    if (sw) sw.status = status;
    return sw;
  }
}

module.exports = SDNController;
