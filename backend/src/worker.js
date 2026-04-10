const fs = require('fs'); // ← добавь

// === ЗАГРУЗКА СЕКРЕТОВ (точно как в index.js) ===
const secretKeys = ['DB_PASS', 'DB_USER', 'DB_NAME'];
secretKeys.forEach(key => {
  const val = process.env[key];
  if (val && val.startsWith('/run/secrets/')) {
    try {
      process.env[key] = fs.readFileSync(val, 'utf8').trim();
      console.log(`✅ Worker secret loaded: ${key}`);
    } catch (e) {
      console.error(`❌ Worker can't load ${key} from file: ${e.message}`);
    }
  }
});

const pool = require('./db');
const redis = require('./redis');
const net = require('net');

const checkServer = (host, port) => { /* без изменений */ };

const waitForDB = async (retries = 5, delay = 5000) => { /* без изменений */ };

const runChecks = async () => {
  try {
    const [servers] = await pool.execute('SELECT * FROM servers');
    for (const server of servers) {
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
      
      console.log(`${server.name} (${server.host}:${server.port}) -> ${result.status}`);
    }
  } catch (err) {
    console.error('Worker error:', err);
  }
};

waitForDB().then(() => {
  runChecks();
  setInterval(runChecks, 15000);
});
