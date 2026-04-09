const express = require('express');
const authRoutes = require('./routes/auth');
const serverRoutes = require('./routes/servers');
const axios = require('axios');

const app = express();

require('./redis');

app.use(express.json());
app.use('/api/servers', serverRoutes);
app.use('/api/auth', authRoutes);

app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
