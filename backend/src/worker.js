const fs = require('fs');
const http = require('http');
const client = require('prom-client'); // Import prom-client

// === PROMETHEUS SETUP ===
const register = new client.Registry();
client.collectDefaultMetrics({ register });

// Custom metrics to track your checks
const checkCounter = new client.Counter({
  name: 'worker_checks_total',
  help: 'Total number of server checks performed',
  labelNames: ['status', 'server_name'],
});
const responseTimeGauge = new client.Gauge({
  name: 'worker_check_response_time_ms',
  help: 'Response time of the last check in milliseconds',
  labelNames: ['server_name'],
});

register.registerMetric(checkCounter);
register.registerMetric(responseTimeGauge);

// === EXISTING SECRET LOADING ===
const secretKeys = ['DB_PASS', 'DB_USER', 'DB_NAME'];
secretKeys.forEach(key => {
  const val = process.env[key];
  if (val && val.startsWith('/run/secrets/')) {
    try {
      process.env[key] = fs.readFileSync(val, 'utf8').trim();
      console.log(`✅ Worker secret loaded: ${key}`);
    } catch (e) {
      console.error(`❌ Worker can't load ${key}: ${e.message}`);
    }
  }
});

const pool = require('./db');
const redis = require('./redis');
const net = require('net');

// ... (keep your existing checkServer and waitForDB functions exactly as they are) ...

const runChecks = async () => {
  try {
    const [servers] = await pool.execute('SELECT * FROM servers');
    for (const server of servers) {
      const result = await checkServer(server.host, server.port);
      
      // Update Prometheus Metrics
      checkCounter.inc({ status: result.status, server_name: server.name });
      if (result.responseTime) {
        responseTimeGauge.set({ server_name: server.name }, result.responseTime);
      }

      // Existing DB/Redis logic
      await pool.execute(
        'INSERT INTO checks (server_id, status, response_time) VALUES (?, ?, ?)',
        [server.id, result.status, result.responseTime]
      );
      await redis.set(`server:${server.id}:status`, JSON.stringify({ ...result, host: server.host, name: server.name }), { EX: 60 });
      
      console.log(`✅ ${server.name} → ${result.status}`);
    }
  } catch (err) {
    console.error('Worker error:', err);
  }
};

// === START HTTP SERVER FOR PROMETHEUS ===
const server = http.createServer(async (req, res) => {
  if (req.url === '/health' || req.url === '/metrics') {
    res.setHeader('Content-Type', register.contentType);
    res.end(await register.metrics());
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(4000, () => {
  console.log('🚀 Worker metrics server listening on port 4000');
});

waitForDB().then(() => {
  runChecks();
  setInterval(runChecks, 15000);
});
