const fs = require('fs');

const secretKeys = ['DB_PASS', 'DB_USER', 'DB_NAME'];

secretKeys.forEach(key = > {
    const val = process.env[key];
    if (val && val.startsWith('/run/secrets/')){
        try {
            process.env[key] = fs.readFileSync(val, 'utf8').trim();
            console.log(`Secret ${key} loaded from file`);
        } catch(e){
            console.error (`Could not load secret ${key}`);
        }
    }
});

const pool = require('./db');
const redis = require('./redis');
const net = require('net');

const checkServer = (host, port) => {
    return new Promise((resolve) => {
        const start = Date.now();
        const socket = new net.Socket();
        
        socket.setTimeout(5000);
        
        socket.connect(port, host, () => {
            const responseTime = Date.now() - start;
            socket.destroy();
            resolve({ status: 'up', responseTime });
        });
        
        socket.on('error', () => {
            socket.destroy();
            resolve({ status: 'down', responseTime: null });
        });
        
        socket.on('timeout', () => {
            socket.destroy();
            resolve({ status: 'down', responseTime: null });
        });
    });
};

const waitForDB = async (retries = 5, delay = 5000) => {
    for (let i = 0; i < retries; i++){
        try {
            await pool.query('SELECT 1');
            console.log('MySQL is ready! Starting checks...');
            return true;
        } catch (err){
            console.log(`[WAITING FOR DB] Retry ${i + 1}/${retries}...`);
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
    console.error('Failed to connect to MySQL after multiple retries.');
    process.exit(1);
};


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
