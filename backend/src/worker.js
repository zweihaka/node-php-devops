const fs = require('fs');

// === ЗАГРУЗКА СЕКРЕТОВ ===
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

const checkServer = (host, port) => {
  return new Promise((resolve) => {
    if (!host || !port) {
      console.warn(`⚠️ Invalid host/port: ${host}:${port}`);
      return resolve({ status: 'down', responseTime: null });
    }

    const start = Date.now();
    const socket = new net.Socket();
    let resolved = false;

    const cleanup = () => {
      socket.destroy();
    };

    const doResolve = (result) => {
      if (resolved) return;
      resolved = true;
      cleanup();
      resolve(result);
    };

    socket.setTimeout(5000);

    // ВАЖНО: слушатели ДО connect()
    socket.on('connect', () => {
      const responseTime = Date.now() - start;
      doResolve({ status: 'up', responseTime });
    });

    socket.on('error', () => {
      doResolve({ status: 'down', responseTime: null });
    });

    socket.on('timeout', () => {
      doResolve({ status: 'down', responseTime: null });
    });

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
  console.error('Failed to connect to MySQL after retries.');
  process.exit(1);
};

const runChecks = async () => {
  try {
    const [servers] = await pool.execute('SELECT * FROM servers');
    console.log(`🔍 Found ${servers.length} servers to check`);

    for (const server of servers) {
      console.log(`Checking ${server.name} (${server.host}:${server.port})...`);
      
      const result = await checkServer(server.host, server.port);
      
      await pool.execute(
        'INSERT INTO checks (server_id, status, response_time) VALUES (?, ?, ?)',
        [server.id, result.status, result.responseTime]
      );
      
      await redis.set(
        `server:${server.id}:status`,
        JSON.stringify({ ...result, host: server.host, name: server.name }),
        { EX: 60 }
      );
      
      console.log(`✅ ${server.name} → ${result.status} (${result.responseTime || 'N/A'}ms)`);
    }
  } catch (err) {
    console.error('Worker error:', err);
  }
};

waitForDB().then(() => {
  runChecks();
  setInterval(runChecks, 15000);
});

const http = require('http');

// --- HTTP Server for Health Checks & Metrics ---
const PORT = 4002;

const server = http.createServer(async (req, res) => {
  if (req.url === '/health' || req.url === '/metrics') {
    // For now, we'll just return a 200 OK to keep Prometheus happy
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('OK');
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(PORT, () => {
  console.log(`🚀 Health check server listening on port ${PORT}`);
});
