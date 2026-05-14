/**
 * AI Traffic Analysis Module
 * Simulated AI-powered network traffic analysis with anomaly detection
 */

class AITrafficAnalyzer {
  constructor() {
    this.trafficData = [];
    this.anomalies = [];
    this.predictions = [];
    this.alerts = [];
    this.maxDataPoints = 200;
    this.anomalyIdCounter = 1;
    this.alertIdCounter = 1;

    // AI Model parameters (simulated)
    this.model = {
      name: 'NetFlow-AI v2.1',
      accuracy: 94.7,
      lastTrained: new Date(Date.now() - 86400000).toISOString(),
      status: 'active',
      detectionMethods: ['Statistical Anomaly', 'Pattern Recognition', 'Behavioral Analysis', 'Deep Packet Inspection'],
    };

    // Traffic categories
    this.categories = {
      normal: { count: 0, percentage: 0 },
      suspicious: { count: 0, percentage: 0 },
      malicious: { count: 0, percentage: 0 },
      unknown: { count: 0, percentage: 0 },
    };

    // Protocol distribution
    this.protocolDist = {};

    // Start traffic simulation
    this._startSimulation();
  }

  _startSimulation() {
    // Generate initial data
    for (let i = 0; i < 60; i++) {
      this._generateTrafficPoint(Date.now() - (60 - i) * 5000);
    }

    // Continuous simulation
    setInterval(() => {
      this._generateTrafficPoint(Date.now());
      this._analyzeForAnomalies();
      this._generatePredictions();
    }, 5000);
  }

  _generateTrafficPoint(timestamp) {
    const baseTraffic = 500 + Math.sin(Date.now() / 50000) * 200;
    const noise = (Math.random() - 0.5) * 150;
    const spike = Math.random() < 0.05 ? Math.random() * 800 : 0;

    const protocols = ['HTTP', 'HTTPS', 'DNS', 'SSH', 'FTP', 'SMTP', 'MQTT', 'CoAP'];
    const protocol = protocols[Math.floor(Math.random() * protocols.length)];

    const point = {
      timestamp: new Date(timestamp).toISOString(),
      packetsPerSec: Math.max(0, Math.floor(baseTraffic + noise + spike)),
      bytesPerSec: Math.max(0, Math.floor((baseTraffic + noise + spike) * 1024)),
      connections: Math.floor(Math.random() * 200) + 50,
      protocol,
      bandwidth: Math.max(0, parseFloat(((baseTraffic + noise + spike) * 0.008).toFixed(2))),
      latency: parseFloat((Math.random() * 50 + 5).toFixed(1)),
    };

    this.trafficData.push(point);
    if (this.trafficData.length > this.maxDataPoints) {
      this.trafficData.shift();
    }

    // Update protocol distribution
    this.protocolDist[protocol] = (this.protocolDist[protocol] || 0) + point.packetsPerSec;

    // Update categories
    if (spike > 500) {
      this.categories.suspicious.count++;
    } else if (spike > 0) {
      this.categories.unknown.count++;
    } else {
      this.categories.normal.count++;
    }

    const total = this.categories.normal.count + this.categories.suspicious.count +
                  this.categories.malicious.count + this.categories.unknown.count;
    Object.keys(this.categories).forEach(key => {
      this.categories[key].percentage = total > 0 ? parseFloat((this.categories[key].count / total * 100).toFixed(1)) : 0;
    });

    return point;
  }

  _analyzeForAnomalies() {
    const recent = this.trafficData.slice(-10);
    if (recent.length < 5) return;

    const avgPackets = recent.reduce((a, p) => a + p.packetsPerSec, 0) / recent.length;
    const lastPoint = recent[recent.length - 1];

    // Detect anomalies based on threshold
    if (lastPoint.packetsPerSec > avgPackets * 2.5) {
      const anomaly = {
        id: `anomaly-${this.anomalyIdCounter++}`,
        timestamp: lastPoint.timestamp,
        type: 'traffic_spike',
        severity: lastPoint.packetsPerSec > avgPackets * 4 ? 'critical' : 'warning',
        description: `Traffic spike detected: ${lastPoint.packetsPerSec} pps (avg: ${Math.floor(avgPackets)} pps)`,
        metric: 'packets_per_second',
        value: lastPoint.packetsPerSec,
        threshold: Math.floor(avgPackets * 2.5),
        resolved: false,
        aiConfidence: parseFloat((85 + Math.random() * 14).toFixed(1)),
      };
      this.anomalies.push(anomaly);

      // Create alert
      this._createAlert(anomaly);

      if (this.anomalies.length > 50) this.anomalies.shift();
    }

    // Check for high latency
    if (lastPoint.latency > 40) {
      const anomaly = {
        id: `anomaly-${this.anomalyIdCounter++}`,
        timestamp: lastPoint.timestamp,
        type: 'high_latency',
        severity: lastPoint.latency > 80 ? 'critical' : 'warning',
        description: `High latency detected: ${lastPoint.latency}ms`,
        metric: 'latency_ms',
        value: lastPoint.latency,
        threshold: 40,
        resolved: false,
        aiConfidence: parseFloat((80 + Math.random() * 18).toFixed(1)),
      };
      this.anomalies.push(anomaly);
      if (this.anomalies.length > 50) this.anomalies.shift();
    }

    // Random DDoS simulation
    if (Math.random() < 0.02) {
      const anomaly = {
        id: `anomaly-${this.anomalyIdCounter++}`,
        timestamp: new Date().toISOString(),
        type: 'ddos_attempt',
        severity: 'critical',
        description: `Potential DDoS pattern detected from multiple sources`,
        metric: 'connection_rate',
        value: Math.floor(Math.random() * 5000) + 1000,
        threshold: 500,
        resolved: false,
        aiConfidence: parseFloat((70 + Math.random() * 25).toFixed(1)),
      };
      this.anomalies.push(anomaly);
      this.categories.malicious.count++;
      this._createAlert(anomaly);
      if (this.anomalies.length > 50) this.anomalies.shift();
    }
  }

  _createAlert(anomaly) {
    this.alerts.push({
      id: `alert-${this.alertIdCounter++}`,
      anomalyId: anomaly.id,
      timestamp: anomaly.timestamp,
      severity: anomaly.severity,
      title: anomaly.type.replace(/_/g, ' ').toUpperCase(),
      message: anomaly.description,
      acknowledged: false,
    });
    if (this.alerts.length > 30) this.alerts.shift();
  }

  _generatePredictions() {
    if (this.trafficData.length < 20) return;

    const recent = this.trafficData.slice(-20);
    const avgTraffic = recent.reduce((a, p) => a + p.packetsPerSec, 0) / recent.length;
    const trend = (recent[recent.length - 1].packetsPerSec - recent[0].packetsPerSec) / recent.length;

    this.predictions = [];
    for (let i = 1; i <= 6; i++) {
      const predicted = Math.max(0, Math.floor(avgTraffic + trend * i * 5 + (Math.random() - 0.5) * 100));
      this.predictions.push({
        timestamp: new Date(Date.now() + i * 30000).toISOString(),
        predictedPackets: predicted,
        confidence: parseFloat((90 - i * 5 + Math.random() * 5).toFixed(1)),
        riskLevel: predicted > avgTraffic * 2 ? 'high' : predicted > avgTraffic * 1.5 ? 'medium' : 'low',
      });
    }
  }

  // Public API
  getTrafficData(limit = 60) {
    return this.trafficData.slice(-limit);
  }

  getAnomalies() {
    return this.anomalies.slice(-20);
  }

  getAlerts() {
    return this.alerts;
  }

  acknowledgeAlert(id) {
    const alert = this.alerts.find(a => a.id === id);
    if (alert) alert.acknowledged = true;
    return alert;
  }

  getPredictions() {
    return this.predictions;
  }

  getModelInfo() {
    return this.model;
  }

  getCategories() {
    return this.categories;
  }

  getProtocolDistribution() {
    const total = Object.values(this.protocolDist).reduce((a, b) => a + b, 0);
    const result = {};
    Object.entries(this.protocolDist).forEach(([proto, count]) => {
      result[proto] = {
        count,
        percentage: total > 0 ? parseFloat((count / total * 100).toFixed(1)) : 0,
      };
    });
    return result;
  }

  getDashboardSummary() {
    const recent = this.trafficData.slice(-10);
    const avgPackets = recent.length > 0 ? Math.floor(recent.reduce((a, p) => a + p.packetsPerSec, 0) / recent.length) : 0;
    const avgBandwidth = recent.length > 0 ? parseFloat((recent.reduce((a, p) => a + p.bandwidth, 0) / recent.length).toFixed(2)) : 0;
    const activeAnomalies = this.anomalies.filter(a => !a.resolved).length;
    const unacknowledgedAlerts = this.alerts.filter(a => !a.acknowledged).length;

    return {
      currentTraffic: avgPackets,
      bandwidth: avgBandwidth,
      activeAnomalies,
      unacknowledgedAlerts,
      model: this.model,
      categories: this.categories,
      totalDataPoints: this.trafficData.length,
    };
  }
}

module.exports = AITrafficAnalyzer;
