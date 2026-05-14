/**
 * IoT + Network Integration Module
 * Monitor IoT devices, gateways, and their network connectivity
 */

class IoTNetworkManager {
  constructor() {
    // IoT Gateways
    this.gateways = [
      { id: 'gw-01', name: 'Gateway Floor 1', ip: '192.168.10.1', protocol: 'MQTT', status: 'online', connectedDevices: 0, uptime: 0, lastSeen: null },
      { id: 'gw-02', name: 'Gateway Floor 2', ip: '192.168.10.2', protocol: 'MQTT', status: 'online', connectedDevices: 0, uptime: 0, lastSeen: null },
      { id: 'gw-03', name: 'Gateway Outdoor', ip: '192.168.10.3', protocol: 'CoAP', status: 'online', connectedDevices: 0, uptime: 0, lastSeen: null },
      { id: 'gw-04', name: 'Gateway Industrial', ip: '192.168.10.4', protocol: 'Modbus/TCP', status: 'online', connectedDevices: 0, uptime: 0, lastSeen: null },
    ];

    // IoT Devices
    this.devices = [
      { id: 'dev-001', name: 'Temperature Sensor A1', type: 'sensor', subtype: 'temperature', gateway: 'gw-01', status: 'active', battery: 87, signal: -45, lastValue: 0, unit: 'C' },
      { id: 'dev-002', name: 'Humidity Sensor A2', type: 'sensor', subtype: 'humidity', gateway: 'gw-01', status: 'active', battery: 72, signal: -52, lastValue: 0, unit: '%' },
      { id: 'dev-003', name: 'Motion Detector B1', type: 'sensor', subtype: 'motion', gateway: 'gw-01', status: 'active', battery: 91, signal: -38, lastValue: 0, unit: 'bool' },
      { id: 'dev-004', name: 'Smart Light C1', type: 'actuator', subtype: 'light', gateway: 'gw-02', status: 'active', battery: null, signal: -42, lastValue: 1, unit: 'on/off' },
      { id: 'dev-005', name: 'Smart Light C2', type: 'actuator', subtype: 'light', gateway: 'gw-02', status: 'active', battery: null, signal: -48, lastValue: 0, unit: 'on/off' },
      { id: 'dev-006', name: 'Door Lock D1', type: 'actuator', subtype: 'lock', gateway: 'gw-02', status: 'active', battery: 65, signal: -55, lastValue: 1, unit: 'locked' },
      { id: 'dev-007', name: 'Air Quality E1', type: 'sensor', subtype: 'air_quality', gateway: 'gw-02', status: 'active', battery: 83, signal: -40, lastValue: 0, unit: 'AQI' },
      { id: 'dev-008', name: 'Weather Station F1', type: 'sensor', subtype: 'weather', gateway: 'gw-03', status: 'active', battery: 95, signal: -60, lastValue: 0, unit: 'multi' },
      { id: 'dev-009', name: 'Soil Moisture G1', type: 'sensor', subtype: 'moisture', gateway: 'gw-03', status: 'active', battery: 45, signal: -68, lastValue: 0, unit: '%' },
      { id: 'dev-010', name: 'Security Camera H1', type: 'camera', subtype: 'surveillance', gateway: 'gw-03', status: 'active', battery: null, signal: -50, lastValue: 1, unit: 'stream' },
      { id: 'dev-011', name: 'Power Meter I1', type: 'sensor', subtype: 'power', gateway: 'gw-04', status: 'active', battery: null, signal: -35, lastValue: 0, unit: 'kW' },
      { id: 'dev-012', name: 'Flow Sensor J1', type: 'sensor', subtype: 'flow', gateway: 'gw-04', status: 'active', battery: null, signal: -42, lastValue: 0, unit: 'L/min' },
      { id: 'dev-013', name: 'Vibration Sensor K1', type: 'sensor', subtype: 'vibration', gateway: 'gw-04', status: 'active', battery: 78, signal: -58, lastValue: 0, unit: 'mm/s' },
      { id: 'dev-014', name: 'Pressure Sensor L1', type: 'sensor', subtype: 'pressure', gateway: 'gw-04', status: 'inactive', battery: 12, signal: -75, lastValue: 0, unit: 'bar' },
      { id: 'dev-015', name: 'Smart Valve M1', type: 'actuator', subtype: 'valve', gateway: 'gw-04', status: 'active', battery: null, signal: -44, lastValue: 1, unit: 'open/closed' },
    ];

    // Telemetry data history
    this.telemetryHistory = [];
    this.maxTelemetry = 100;

    // Network metrics for IoT
    this.networkMetrics = {
      totalMessages: 0,
      messagesPerSecond: 0,
      avgLatency: 0,
      packetLoss: 0,
      bandwidth: 0,
    };

    // Alerts
    this.iotAlerts = [];
    this.alertIdCounter = 1;

    // Start simulation
    this._startSimulation();
  }

  _startSimulation() {
    setInterval(() => {
      this._updateDevices();
      this._updateGateways();
      this._updateNetworkMetrics();
      this._checkAlerts();
      this._generateTelemetry();
    }, 4000);
  }

  _updateDevices() {
    this.devices.forEach(dev => {
      if (dev.status === 'inactive') return;

      // Random disconnection
      if (Math.random() < 0.02) {
        dev.status = 'disconnected';
        return;
      }
      if (dev.status === 'disconnected' && Math.random() < 0.3) {
        dev.status = 'active';
      }

      // Update signal strength
      dev.signal = Math.floor(-30 - Math.random() * 50);

      // Update battery
      if (dev.battery !== null) {
        dev.battery = Math.max(0, dev.battery - Math.random() * 0.1);
      }

      // Update sensor values
      switch (dev.subtype) {
        case 'temperature':
          dev.lastValue = parseFloat((20 + Math.random() * 15).toFixed(1));
          break;
        case 'humidity':
          dev.lastValue = parseFloat((40 + Math.random() * 40).toFixed(1));
          break;
        case 'motion':
          dev.lastValue = Math.random() < 0.3 ? 1 : 0;
          break;
        case 'air_quality':
          dev.lastValue = Math.floor(30 + Math.random() * 120);
          break;
        case 'moisture':
          dev.lastValue = parseFloat((20 + Math.random() * 60).toFixed(1));
          break;
        case 'power':
          dev.lastValue = parseFloat((0.5 + Math.random() * 10).toFixed(2));
          break;
        case 'flow':
          dev.lastValue = parseFloat((5 + Math.random() * 50).toFixed(1));
          break;
        case 'vibration':
          dev.lastValue = parseFloat((0.1 + Math.random() * 5).toFixed(2));
          break;
        case 'pressure':
          dev.lastValue = parseFloat((1 + Math.random() * 5).toFixed(2));
          break;
        case 'weather':
          dev.lastValue = parseFloat((25 + Math.random() * 10).toFixed(1));
          break;
      }
    });
  }

  _updateGateways() {
    this.gateways.forEach(gw => {
      gw.connectedDevices = this.devices.filter(d => d.gateway === gw.id && d.status === 'active').length;
      gw.uptime = Math.floor(Math.random() * 864000) + 3600;
      gw.lastSeen = new Date().toISOString();

      if (Math.random() < 0.01) {
        gw.status = 'degraded';
      } else if (gw.status === 'degraded' && Math.random() < 0.2) {
        gw.status = 'online';
      }
    });
  }

  _updateNetworkMetrics() {
    this.networkMetrics.totalMessages += Math.floor(Math.random() * 100);
    this.networkMetrics.messagesPerSecond = Math.floor(10 + Math.random() * 50);
    this.networkMetrics.avgLatency = parseFloat((5 + Math.random() * 30).toFixed(1));
    this.networkMetrics.packetLoss = parseFloat((Math.random() * 3).toFixed(2));
    this.networkMetrics.bandwidth = parseFloat((0.5 + Math.random() * 5).toFixed(2));
  }

  _checkAlerts() {
    // Low battery alerts
    this.devices.forEach(dev => {
      if (dev.battery !== null && dev.battery < 20 && dev.battery > 0) {
        if (!this.iotAlerts.find(a => a.deviceId === dev.id && a.type === 'low_battery' && !a.resolved)) {
          this.iotAlerts.push({
            id: `iot-alert-${this.alertIdCounter++}`,
            deviceId: dev.id,
            deviceName: dev.name,
            type: 'low_battery',
            severity: dev.battery < 10 ? 'critical' : 'warning',
            message: `Battery level at ${Math.floor(dev.battery)}%`,
            timestamp: new Date().toISOString(),
            resolved: false,
          });
        }
      }

      // Device disconnected
      if (dev.status === 'disconnected') {
        if (!this.iotAlerts.find(a => a.deviceId === dev.id && a.type === 'disconnected' && !a.resolved)) {
          this.iotAlerts.push({
            id: `iot-alert-${this.alertIdCounter++}`,
            deviceId: dev.id,
            deviceName: dev.name,
            type: 'disconnected',
            severity: 'warning',
            message: `Device disconnected from gateway`,
            timestamp: new Date().toISOString(),
            resolved: false,
          });
        }
      }
    });

    // Keep alert list manageable
    if (this.iotAlerts.length > 50) {
      this.iotAlerts = this.iotAlerts.slice(-50);
    }
  }

  _generateTelemetry() {
    const activeDevices = this.devices.filter(d => d.status === 'active');
    if (activeDevices.length === 0) return;

    const dev = activeDevices[Math.floor(Math.random() * activeDevices.length)];
    this.telemetryHistory.push({
      timestamp: new Date().toISOString(),
      deviceId: dev.id,
      deviceName: dev.name,
      type: dev.subtype,
      value: dev.lastValue,
      unit: dev.unit,
      signal: dev.signal,
    });

    if (this.telemetryHistory.length > this.maxTelemetry) {
      this.telemetryHistory.shift();
    }
  }

  // Public API
  getDevices() {
    return this.devices;
  }

  getGateways() {
    return this.gateways;
  }

  getDevice(id) {
    return this.devices.find(d => d.id === id);
  }

  getTelemetry(deviceId = null, limit = 50) {
    if (deviceId) {
      return this.telemetryHistory.filter(t => t.deviceId === deviceId).slice(-limit);
    }
    return this.telemetryHistory.slice(-limit);
  }

  getNetworkMetrics() {
    return this.networkMetrics;
  }

  getAlerts() {
    return this.iotAlerts.filter(a => !a.resolved).slice(-20);
  }

  resolveAlert(id) {
    const alert = this.iotAlerts.find(a => a.id === id);
    if (alert) alert.resolved = true;
    return alert;
  }

  getDashboard() {
    const totalDevices = this.devices.length;
    const activeDevices = this.devices.filter(d => d.status === 'active').length;
    const disconnectedDevices = this.devices.filter(d => d.status === 'disconnected').length;
    const lowBattery = this.devices.filter(d => d.battery !== null && d.battery < 20).length;
    const onlineGateways = this.gateways.filter(g => g.status === 'online').length;
    const activeAlerts = this.iotAlerts.filter(a => !a.resolved).length;

    return {
      summary: {
        totalDevices,
        activeDevices,
        disconnectedDevices,
        inactiveDevices: this.devices.filter(d => d.status === 'inactive').length,
        lowBattery,
        totalGateways: this.gateways.length,
        onlineGateways,
        activeAlerts,
      },
      gateways: this.gateways,
      devices: this.devices,
      networkMetrics: this.networkMetrics,
      recentTelemetry: this.telemetryHistory.slice(-10),
      alerts: this.iotAlerts.filter(a => !a.resolved).slice(-10),
    };
  }

  // Control actuator
  controlDevice(id, action) {
    const dev = this.devices.find(d => d.id === id);
    if (!dev || dev.type !== 'actuator') return null;

    switch (action) {
      case 'on': dev.lastValue = 1; break;
      case 'off': dev.lastValue = 0; break;
      case 'toggle': dev.lastValue = dev.lastValue ? 0 : 1; break;
    }
    return dev;
  }

  // Add new device
  addDevice(name, type, subtype, gateway, unit) {
    const id = `dev-${String(this.devices.length + 1).padStart(3, '0')}`;
    const device = {
      id, name, type, subtype, gateway,
      status: 'active',
      battery: type === 'sensor' ? 100 : null,
      signal: -40,
      lastValue: 0,
      unit,
    };
    this.devices.push(device);
    return device;
  }

  // Remove device
  removeDevice(id) {
    this.devices = this.devices.filter(d => d.id !== id);
  }
}

module.exports = IoTNetworkManager;
