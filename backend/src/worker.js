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

runChecks();
setInterval(runChecks, 15000);
