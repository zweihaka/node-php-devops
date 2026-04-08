const express = require('express');
const router = express.Router();
const pool = require('../db');
const auth = require('../middleware/auth');
const net = require('net');
const redisClient = require('../redis');

router.get('/', auth, async (req, res) => {
    const [rows] = await pool.execute(
        'SELECT * FROM servers WHERE user_id = ?',
        [req.user.id]
    );
    res.json(rows);
});

router.get('/status', auth, async (req, res) => {
    const [servers] = await pool.execute(
        'SELECT * FROM servers WHERE user_id = ?',
        [req.user.id]
    );

    const statuses = await Promise.all(servers.map(async (server) => {
    const cached = await redisClient.get(`server:${server.id}:status`);
    return {
        ...server,
        ...(cached ? JSON.parse(cached) : { status: 'unknown', responseTime: null })
    };
 }));

  res.json(statuses);
});

router.post('/', auth, async (req, res) => {
    const { name, host, port } = req.body;
    await pool.execute(
        'INSERT INTO servers (user_id, name, host, port) VALUES (?, ?, ?, ?)',
        [req.user.id, name, host, port || 80]
    );
    res.json({ message: 'Server added' });
});

router.delete('/:id', auth, async (req, res) => {

    await pool.execute(
        'DELETE FROM checks WHERE server_id = ?',
        [req.params.id]
    );

    await pool.execute(
        'DELETE FROM servers WHERE id = ? AND user_id = ?',
        [req.params.id, req.user.id]
    );
    res.json({ message: 'Server deleted' });
});

module.exports = router;
