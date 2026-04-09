const fs = require('fs');
const secretKeys = ['DB_PASS', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
const express = require('express');
const authRoutes = require('./routes/auth');
const serverRoutes = require('./routes/servers');
const axios = require('axios');

const app = express();

secretKeys.forEach(key => {
    const val = process.env[key];
    if (val && val.startsWith('/run/secrets/')){
        try {
            process.env[key] = fs.readFileSync(val, 'utf8').trim();
        } catch (e){
            console.error(`Cant do that to ${key} from file`);
        }
    }
});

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
