const path = require('path');
const express = require('express');
const nunjucks = require('nunjucks');
try { process.loadEnvFile(); } catch { /* sin .env */ }

const app = express();
app.set('trust proxy', true); // detrás de ngrok

const env = nunjucks.configure(path.join(__dirname, 'views'), { autoescape: true, express: app, noCache: true });
app.set('view engine', 'html');
env.addFilter('mxn', (v) => {
  const n = Number(v ?? 0), dec = Number.isInteger(n) ? 0 : 2;
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
});

// El webhook va PRIMERO: lleva su propio express.raw y no debe pasar por otros parsers.
app.use(require('./src/routes/webhook'));
app.use('/static', express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(require('./src/routes/vistas'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => console.log(`Servidor en http://localhost:${PORT}/mesas`));
