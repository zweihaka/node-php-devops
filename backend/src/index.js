const fs = require('fs');

// === ЗАГРУЗКА СЕКРЕТОВ (самое первое!) ===
const secretKeys = ['DB_PASS', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
secretKeys.forEach(key => {
  const val = process.env[key];
  if (val && val.startsWith('/run/secrets/')) {
    try {
      process.env[key] = fs.readFileSync(val, 'utf8').trim();
      console.log(`✅ Secret loaded: ${key}`);
    } catch (e) {
      console.error(`❌ Can't load ${key}: ${e.message}`);
    }
  }
});

const express = require('express');
const promBundle = require('express-prom-bundle');

// Prometheus middleware (с хорошими настройками)
const metricsMiddleware = promBundle({
  includeMethod: true,
  includePath: true,
  includeStatusCode: true,
  includeUp: true,
  customLabels: { app: 'backend' },
  metricsPath: '/metrics',           // ← основной эндпоинт для Prometheus
  promClient: {
    collectDefaultMetrics: {
      timeout: 10000,
      gcDurationBuckets: [0.001, 0.01, 0.1, 0.5, 1, 2, 5],
    }
  }
});

const authRoutes = require('./routes/auth');
const serverRoutes = require('./routes/servers');

const app = express();

// === Применяем Prometheus middleware СНАЧАЛА ===
app.use(metricsMiddleware);

// Парсим JSON
app.use(express.json());

// Роуты
app.use('/api/servers', serverRoutes);
app.use('/api/auth', authRoutes);

// Старый healthcheck оставляем для удобства
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Prometheus metrics endpoint
app.get('/metrics', (req, res) => {
  res.set('Content-Type', 'text/plain');
  res.end(require('prom-client').register.metrics());
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Backend running on port ${PORT}`);
  console.log(`📊 Metrics available at http://localhost:${PORT}/metrics`);
});

require('./redis');
