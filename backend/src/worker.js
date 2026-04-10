const fs = require('fs');
const http = require('http');
const net = require('net');
const client = require('prom-client');
const pool = require('./db');
const redis = require('./redis');

// === 1. PROMETHEUS METRICS SETUP ===
const register = new client.Registry();
client.collectDefaultMetrics({ register });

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

// === 2. SECRET LOADING ===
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

// === 3. CORE LOGIC FUNCTIONS ===

const checkServer = (host, port) => {
  return new Promise((resolve) => {
    if (!host || !port) {
      return resolve({ status: 'down', responseTime: null });
    }
    const start = Date.now();
    const socket = new net.Socket();
    let resolved = false;

    socket.setTimeout(5000);
    const doResolve = (result) => {
      if (resolved) return;
      resolved = true;
      socket.destroy();
      resolve(result);
    };

    socket.on('connect', () => {
      doResolve({ status: 'up', responseTime: Date.now() - start });
    });
    socket.on('error', () => doResolve({ status: 'down', responseTime: null }));
    socket.on('timeout', () => doResolve({ status: 'down', responseTime: null }));
    socket.connect(port, host);
  });
};

const waitForDB = async (retries = 5, delay = 5000) => {
  for (let i = 0; i < retries; i++) {
    try {
      await pool.query('SELECT 1');
      console.log('✅ MySQL is ready! Starting checks...');
      return true;
    } catch (err) {
      console.log(`[WAITING FOR DB] Retry ${i + 1}/${retries}...`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
  process.exit(1);
};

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

      // DB and Redis updates
      await pool.execute(
        'INSERT INTO checks (server_id, status, response_time) VALUES (?, ?, ?)',
        [server.id, result.status, result.responseTime]
      );
      await redis.set(`server:${server.id}:status`, JSON.stringify({ ...result, host: server.host, name: server.name }), { EX: 60 });
    }
  } catch (err) {
    console.error('Worker error:', err);
  }
};

// === 4. HTTP SERVER FOR PROMETHEUS ===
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

// === 5. EXECUTION ===
waitForDB().then(() => {
  runChecks();
  setInterval(runChecks, 15000);
});
