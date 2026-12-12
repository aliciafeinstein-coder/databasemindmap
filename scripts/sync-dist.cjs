const fs = require('node:fs');
const path = require('node:path');

const rootDir = path.resolve(__dirname, '..');
const srcFile = path.join(rootDir, 'public', 'index.html');
const distDir = path.join(rootDir, 'dist');
const distFile = path.join(distDir, 'index.html');

fs.mkdirSync(distDir, { recursive: true });
fs.copyFileSync(srcFile, distFile);
