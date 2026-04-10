const fs = require('fs');

// === СЕКРЕТЫ — САМОЕ ПЕРВОЕ, ЧТО ВЫПОЛНЯЕТСЯ ===
const secretKeys = ['DB_PASS', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
secretKeys.forEach(key => {
  const val = process.env[key];
  if (val && val.startsWith('/run/secrets/')) {
    try {
      process.env[key] = fs.readFileSync(val, 'utf8').trim();
      console.log(`✅ Secret loaded: ${key}`);
    } catch (e) {
      console.error(`❌ Can't load ${key} from file: ${e.message}`);
    }
  }
});

const express = require('express');
const authRoutes = require('./routes/auth');
const serverRoutes = require('./routes/servers');

const app = express();

require('./redis'); // теперь секреты уже загружены

app.use(express.json());
app.use('/api/servers', serverRoutes);
app.use('/api/auth', authRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
