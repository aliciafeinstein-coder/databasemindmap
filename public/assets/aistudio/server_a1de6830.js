import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const LOCAL_RESTORED_HTML = path.join(__dirname, 'local', 'workspace.html');
const TEMPLATE_HTML = path.join(__dirname, 'baseline', 'workspace-v29.template.html');

function buildFallbackPdfBase64(titleText) {
  const safeText = titleText.replace(/[()\\]/g, '');
  const stream = `BT\n/F1 14 Tf\n72 720 Td\n(${safeText}) Tj\n0 -22 Td\n/F1 11 Tf\n(Local private brief asset is not included in the Git repository.) Tj\nET\n`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}endstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8').toString('base64');
}

function buildFallbackPageSvgDataUri(label) {
  const escaped = label
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="707" height="1000" viewBox="0 0 707 1000">
  <rect width="707" height="1000" fill="#ffffff"/>
  <rect x="44" y="44" width="619" height="912" rx="8" fill="#fafafa" stroke="#e4e4e7" stroke-width="2"/>
  <text x="80" y="130" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="22" font-weight="600" fill="#27272a">${escaped}</text>
  <text x="80" y="172" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="14" fill="#71717a">Private local assignment brief assets are excluded from this repository.</text>
  <text x="80" y="200" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif" font-size="14" fill="#71717a">Run python3 tools/restore_baseline.py locally with the V29 file to restore them.</text>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
}

const FALLBACK_BRIEF_PDF_B64 = buildFallbackPdfBase64('Cell Biology Assignment Brief (Placeholder)');

const FALLBACK_BRIEF_BUNDLE = JSON.stringify([
  {
    name: 'Original PDF (local asset not loaded)',
    pdf: `data:application/pdf;base64,${FALLBACK_BRIEF_PDF_B64}`,
    anchors: {},
    pages: [
      {
        ratio: 0.707,
        im: buildFallbackPageSvgDataUri('Original Assignment Brief PDF'),
        lines: [],
      },
    ],
  },
  {
    name: 'Word copy (local asset not loaded)',
    pdf: `data:application/pdf;base64,${FALLBACK_BRIEF_PDF_B64}`,
    anchors: {},
    pages: [
      {
        ratio: 0.707,
        im: buildFallbackPageSvgDataUri('Assignment Brief Word Copy'),
        lines: [],
      },
    ],
  },
]);

const FALLBACK_WORD_LIST = JSON.stringify(
  '\n' +
    [
      'active', 'amino', 'atp', 'bilayer', 'biology', 'carrier', 'cell', 'cells',
      'cellular', 'channel', 'chloroplast', 'chromosome', 'concentration', 'cytoplasm',
      'diffusion', 'dna', 'electron', 'endoplasmic', 'energy', 'enzyme', 'eukaryotic',
      'facilitated', 'function', 'golgi', 'gradient', 'hydrophilic', 'hydrophobic',
      'ion', 'lipid', 'lysosome', 'membrane', 'mitochondria', 'mitochondrion',
      'molecule', 'molecular', 'movement', 'nuclear', 'nucleus', 'organelle',
      'osmosis', 'passive', 'permeability', 'permeable', 'phospholipid', 'plasma',
      'potential', 'prokaryotic', 'protein', 'reticulum', 'ribosome', 'rna',
      'selective', 'selectively', 'simple', 'solute', 'structure', 'surface',
      'transport', 'vacuole', 'vesicle', 'water',
    ].join('\n') +
    '\n'
);

let cachedTemplateHtml = null;

const UI_HEAD_INJECT = `
<meta name="description" content="Cell Biology Learning Studio workspace and PDF study environment.">
<meta property="og:title" content="Learning Studio">
<meta property="og:description" content="Cell Biology Learning Studio workspace and PDF study environment.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Source+Serif+4:ital,wght@0,400;0,600;1,400&display=swap">
<link rel="stylesheet" href="/ui/studio-polish.css">
<link rel="stylesheet" href="/ui/video-interactions.css">
`;

const UI_BODY_INJECT = `<script src="/ui/studio-polish.js" defer></script><script src="/ui/block-interactions.js" defer></script><script src="/ui/video-interactions.js" defer></script>`;

function renderWorkspaceHtml({ rawV29 = false } = {}) {
  let html;
  if (fs.existsSync(LOCAL_RESTORED_HTML)) {
    html = fs.readFileSync(LOCAL_RESTORED_HTML, 'utf8');
  } else {
    if (!cachedTemplateHtml) {
      const raw = fs.readFileSync(TEMPLATE_HTML, 'utf8');
      cachedTemplateHtml = raw
        .replace('__LOCAL_BRIEF_DATA__', () => FALLBACK_BRIEF_PDF_B64)
        .replace('__LOCAL_BRIEF_BUNDLE__', () => FALLBACK_BRIEF_BUNDLE)
        .replace('__LOCAL_WORD_LIST__', () => FALLBACK_WORD_LIST);
    }
    html = cachedTemplateHtml;
  }

  if (rawV29) {
    return html;
  }

  const headIdx = html.indexOf('</head>');
  if (headIdx !== -1) {
    html = html.slice(0, headIdx) + UI_HEAD_INJECT + html.slice(headIdx);
  }
  const bodyIdx = html.lastIndexOf('</body>');
  if (bodyIdx !== -1) {
    html = html.slice(0, bodyIdx) + UI_BODY_INJECT + html.slice(bodyIdx);
  }

  return html.replace(/<title>[^<]*<\/title>/, '<title>Learning Studio · Cell Biology</title>');
}

const app = express();

app.disable('x-powered-by');
app.use('/ui', express.static(path.join(__dirname, 'public')));

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    mode: fs.existsSync(LOCAL_RESTORED_HTML) ? 'restored-v29' : 'template-fallback',
  });
});

app.get(['/', '/index.html', '/workspace.html', '/local/workspace.html'], (req, res) => {
  try {
    const rawV29 = req.query.raw === 'v29';
    const html = renderWorkspaceHtml({ rawV29 });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(html);
  } catch (err) {
    console.error('Failed to render workspace HTML:', err);
    res.status(500).send('Failed to load Learning Studio workspace.');
  }
});

app.listen(PORT, HOST, () => {
  console.log(`Learning Studio server listening on http://${HOST}:${PORT}`);
});
