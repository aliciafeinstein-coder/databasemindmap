const fs = require('node:fs');
const path = require('node:path');
const express = require('express');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DIST_DIR = path.join(__dirname, 'dist');

// Keep dist/index.html synced with public/index.html so static dist and tests always work
try {
  const src = path.join(PUBLIC_DIR, 'index.html');
  if (fs.existsSync(src)) {
    fs.mkdirSync(DIST_DIR, { recursive: true });
    fs.copyFileSync(src, path.join(DIST_DIR, 'index.html'));
  }
} catch (err) {
  console.warn('Could not sync dist/index.html:', err.message);
}

app.disable('x-powered-by');
app.use(express.static(PUBLIC_DIR, { index: 'index.html' }));
app.use(express.static(DIST_DIR, { index: 'index.html' }));

app.get('*', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Dimensionelle · Mindspace running at http://${HOST}:${PORT}`);
});
