const path = require('node:path');
const dns = require('node:dns').promises;
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const express = require('express');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DIST_DIR = path.join(__dirname, 'dist');

function isPrivateOrReservedIp(ip) {
  const family = net.isIP(ip);
  if (!family) return true;
  if (family === 4) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some(n => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  const low = ip.toLowerCase();
  if (low === '::' || low === '::1') return true;
  if (low.startsWith('fc') || low.startsWith('fd')) return true;
  if (low.startsWith('fe8') || low.startsWith('fe9') || low.startsWith('fea') || low.startsWith('feb')) return true;
  if (low.startsWith('ff')) return true;
  if (low.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(low.slice(7));
  }
  return false;
}

async function assertSafePublicUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || '').trim());
  } catch {
    throw new Error('Invalid URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are allowed');
  }
  const host = parsed.hostname;
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Disallowed host');
  }
  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) throw new Error('Disallowed IP');
    return parsed;
  }
  const addrs = await dns.lookup(host, { all: true, verbatim: true });
  if (!addrs.length || addrs.some(a => isPrivateOrReservedIp(a.address))) {
    throw new Error('Disallowed IP');
  }
  return parsed;
}

function fetchHtmlSafe(urlStr, maxRedirects = 4, timeoutMs = 7000, maxBytes = 1500000) {
  return new Promise((resolve, reject) => {
    let redirects = 0;
    const go = async currentUrl => {
      let parsed;
      try {
        parsed = await assertSafePublicUrl(currentUrl);
      } catch (err) {
        reject(err);
        return;
      }
      const mod = parsed.protocol === 'https:' ? https : http;
      const req = mod.request(parsed, {
        method: 'GET',
        timeout: timeoutMs,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; DimensionelleReader/1.0)',
          'Accept': 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
          'Accept-Language': 'en-US,en;q=0.8'
        }
      }, res => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          if (redirects >= maxRedirects) {
            reject(new Error('Too many redirects'));
            return;
          }
          redirects += 1;
          try {
            const nextUrl = new URL(res.headers.location, parsed).toString();
            go(nextUrl);
          } catch {
            reject(new Error('Invalid redirect URL'));
          }
          return;
        }
        const ctype = String(res.headers['content-type'] || '').toLowerCase();
        if (status >= 400) {
          res.resume();
          reject(new Error(`Upstream status ${status}`));
          return;
        }
        if (ctype && !ctype.includes('text/html') && !ctype.includes('xhtml') && !ctype.includes('text/plain')) {
          res.resume();
          resolve({ finalUrl: parsed.toString(), html: '', contentType: ctype });
          return;
        }
        const chunks = [];
        let total = 0;
        res.on('data', chunk => {
          total += chunk.length;
          if (total <= maxBytes) {
            chunks.push(chunk);
          } else {
            res.destroy();
          }
        });
        res.on('end', () => {
          resolve({ finalUrl: parsed.toString(), html: Buffer.concat(chunks).toString('utf8'), contentType: ctype });
        });
        res.on('close', () => {
          if (total > maxBytes) {
            resolve({ finalUrl: parsed.toString(), html: Buffer.concat(chunks).toString('utf8'), contentType: ctype });
          }
        });
        res.on('error', reject);
      });
      req.on('timeout', () => {
        req.destroy(new Error('Request timed out'));
      });
      req.on('error', reject);
      req.end();
    };
    go(urlStr);
  });
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '…')
    .replace(/&rsquo;|&lsquo;/gi, "'")
    .replace(/&rdquo;|&ldquo;/gi, '"')
    .replace(/&#(\d+);/g, (_m, n) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 && code < 1114112 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => {
      const code = parseInt(h, 16);
      return Number.isFinite(code) && code > 0 && code < 1114112 ? String.fromCodePoint(code) : '';
    });
}

function cleanText(raw) {
  return decodeHtmlEntities(String(raw || '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaMap(html) {
  const meta = {};
  const re = /<meta\s+([^>]*?)\/?>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1];
    const keyM = attrs.match(/(?:property|name)\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'>]+))/i);
    const valM = attrs.match(/content\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i);
    const key = (keyM?.[1] || keyM?.[2] || keyM?.[3] || '').trim().toLowerCase();
    const val = decodeHtmlEntities((valM?.[1] || valM?.[2] || valM?.[3] || '').trim());
    if (key && val && !meta[key]) meta[key] = val;
  }
  return meta;
}

function extractReadableText(html) {
  let body = String(html || '');
  const articleM = body.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  const mainM = !articleM ? body.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) : null;
  if (articleM) body = articleM[1];
  else if (mainM) body = mainM[1];
  else {
    const bodyM = body.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
    if (bodyM) body = bodyM[1];
  }
  body = body
    .replace(/<(script|style|noscript|svg|nav|footer|header|aside|form|button|iframe)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const blocks = [];
  const seen = new Set();
  const blockRe = /<(h[1-4]|p|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let bm;
  while ((bm = blockRe.exec(body))) {
    const tag = bm[1].toLowerCase();
    const txt = cleanText(bm[2]);
    if (!txt) continue;
    if (tag === 'p' && txt.length < 28) continue;
    if (tag === 'li' && txt.length < 18) continue;
    if (seen.has(txt)) continue;
    seen.add(txt);
    blocks.push(txt);
    if (blocks.join('\n\n').length > 26000) break;
  }
  return blocks.join('\n\n').slice(0, 26000).trim();
}

function resolveMaybeRelativeUrl(candidate, baseUrl) {
  const s = String(candidate || '').trim();
  if (!s) return '';
  try {
    const resolved = new URL(s, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return '';
    return resolved.toString();
  } catch {
    return '';
  }
}

app.disable('x-powered-by');
app.get('/api/url-meta', async (req, res) => {
  const rawUrl = String(req.query.url || '').trim();
  if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
    return res.status(400).json({ ok: false, error: 'Valid http/https URL required' });
  }
  let fallbackParsed = null;
  try { fallbackParsed = new URL(rawUrl); } catch {
    return res.status(400).json({ ok: false, error: 'Invalid URL' });
  }
  const fallbackDomain = fallbackParsed.hostname.replace(/^www\./i, '');
  try {
    const { finalUrl, html, contentType } = await fetchHtmlSafe(rawUrl);
    const parsedFinal = new URL(finalUrl);
    const domain = parsedFinal.hostname.replace(/^www\./i, '');
    if (contentType.includes('text/plain') && html) {
      return res.json({
        ok: true,
        url: finalUrl,
        domain,
        title: parsedFinal.pathname.split('/').pop() || domain,
        description: html.slice(0, 200).replace(/\s+/g, ' ').trim(),
        image: '',
        favicon: `${parsedFinal.origin}/favicon.ico`,
        author: '',
        year: '',
        contentText: html.slice(0, 26000).trim()
      });
    }
    const meta = extractMetaMap(html);
    const titleM = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const title = (meta['og:title'] || meta['twitter:title'] || (titleM ? cleanText(titleM[1]) : '') || domain).slice(0, 160);
    const description = (meta['og:description'] || meta['twitter:description'] || meta['description'] || '').slice(0, 320);
    const image = resolveMaybeRelativeUrl(meta['og:image'] || meta['twitter:image'] || '', finalUrl);
    const iconM = html.match(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]*href=["']([^"']+)["']/i)
      || html.match(/<link[^>]+href=["']([^"']+)["'][^>]*rel=["'][^"']*icon[^"']*["']/i);
    const favicon = resolveMaybeRelativeUrl(iconM?.[1] || `${parsedFinal.origin}/favicon.ico`, finalUrl);
    const author = (meta['author'] || meta['article:author'] || '').slice(0, 120);
    const pubRaw = meta['article:published_time'] || meta['date'] || '';
    const yearM = String(pubRaw).match(/\b(19|20)\d{2}\b/);
    const contentText = extractReadableText(html);
    res.setHeader('Cache-Control', 'private, max-age=300');
    return res.json({
      ok: true,
      url: finalUrl,
      domain,
      title,
      description,
      image,
      favicon,
      author,
      year: yearM ? yearM[0] : '',
      contentText
    });
  } catch (err) {
    return res.json({
      ok: false,
      url: fallbackParsed.toString(),
      domain: fallbackDomain,
      title: fallbackDomain,
      description: '',
      image: '',
      favicon: '',
      author: '',
      year: '',
      contentText: '',
      error: String(err?.message || 'Could not fetch preview')
    });
  }
});

function escHtmlAttr(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildSidebarWebBridgeScript(finalUrl) {
  const safeUrlJson = JSON.stringify(String(finalUrl || '')).replace(/</g, '\\u003c');
  return `<script data-sr-web-bridge="1">
(function(){
  var PAGE_URL = ${safeUrlJson};
  function post(msg) {
    try { window.parent.postMessage(Object.assign({ __srWeb: true }, msg), '*'); } catch(_) {}
  }
  function notifyLoaded() {
    post({ type: 'loaded', url: PAGE_URL, title: document.title || '' });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', notifyLoaded);
  else notifyLoaded();
  window.addEventListener('load', notifyLoaded);
  document.addEventListener('click', function(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var raw = (a.getAttribute('href') || '').trim();
    if (!raw || raw.charAt(0) === '#') return;
    if (/^(javascript:|mailto:|tel:|data:|blob:)/i.test(raw)) return;
    if (a.hasAttribute('download')) return;
    var target = (a.getAttribute('target') || '').toLowerCase();
    var abs = '';
    try { abs = new URL(raw, PAGE_URL).toString(); } catch(_) { return; }
    if (!/^https?:\\/\\//i.test(abs)) return;
    if (target === '_blank') {
      e.preventDefault();
      post({ type: 'nav', url: abs });
      return;
    }
    e.preventDefault();
    post({ type: 'nav', url: abs });
  }, true);
  var selTimer = null;
  document.addEventListener('mouseup', function() {
    clearTimeout(selTimer);
    selTimer = setTimeout(function() {
      try {
        var sel = window.getSelection ? window.getSelection() : null;
        var text = sel ? String(sel.toString() || '').trim() : '';
        if (text.length >= 3 && sel.rangeCount > 0) {
          var r = sel.getRangeAt(0).getBoundingClientRect();
          post({
            type: 'select',
            text: text.slice(0, 2400),
            url: PAGE_URL,
            rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
          });
        } else {
          post({ type: 'select-clear' });
        }
      } catch(_) {}
    }, 30);
  }, true);
  document.addEventListener('mousedown', function() {
    clearTimeout(selTimer);
    post({ type: 'select-clear' });
  }, true);
})();
</script>`;
}

app.get('/api/web-proxy', async (req, res) => {
  const rawUrl = String(req.query.url || '').trim();
  if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.status(400).send('<!doctype html><html><body style="font:14px system-ui,sans-serif;padding:24px;color:#334155">Invalid website URL.</body></html>');
  }
  let parsedReq;
  try {
    parsedReq = new URL(rawUrl);
  } catch {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(400).send('<!doctype html><html><body style="font:14px system-ui,sans-serif;padding:24px;color:#334155">Invalid website URL.</body></html>');
  }
  try {
    const { finalUrl, html, contentType } = await fetchHtmlSafe(rawUrl, 5, 9000, 2500000);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'private, max-age=120');

    if (contentType && !contentType.includes('text/html') && !contentType.includes('xhtml') && !contentType.includes('text/plain')) {
      return res.send(`<!doctype html><html><body style="font:14px/1.5 system-ui,sans-serif;padding:28px;color:#1e293b"><p>This link points to a non-HTML resource (<strong>${escHtmlAttr(contentType)}</strong>).</p><p><a href="${escHtmlAttr(finalUrl)}" target="_blank" rel="noopener noreferrer" style="color:#111827;font-weight:600">Open directly ↗</a></p></body></html>`);
    }
    if (contentType.includes('text/plain')) {
      return res.send(`<!doctype html><html><head><meta charset="utf-8"><style>body{font:13.5px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;padding:20px;white-space:pre-wrap;color:#18181b;margin:0;}</style></head><body>${escHtmlAttr(html)}${buildSidebarWebBridgeScript(finalUrl)}</body></html>`);
    }

    let doc = String(html || '')
      .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?\s*(?:content-security-policy|x-frame-options|refresh)\s*["']?[^>]*>/gi, '');

    const baseTag = `<base href="${escHtmlAttr(finalUrl)}">`;
    if (/<head\b[^>]*>/i.test(doc)) {
      doc = doc.replace(/<head\b[^>]*>/i, m => `${m}${baseTag}`);
    } else if (/<html\b[^>]*>/i.test(doc)) {
      doc = doc.replace(/<html\b[^>]*>/i, m => `${m}<head>${baseTag}</head>`);
    } else {
      doc = `<!doctype html><html><head><meta charset="utf-8">${baseTag}</head><body>${doc}</body></html>`;
    }

    const bridge = buildSidebarWebBridgeScript(finalUrl);
    if (/<\/body>/i.test(doc)) {
      doc = doc.replace(/<\/body>/i, `${bridge}</body>`);
    } else {
      doc += bridge;
    }
    return res.send(doc);
  } catch (err) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const safeHref = escHtmlAttr(parsedReq.toString());
    const safeMsg = escHtmlAttr(err?.message || 'Unable to load website');
    return res.status(200).send(`<!doctype html><html><head><meta charset="utf-8"><style>body{font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:32px 24px;color:#1f2937;background:#fafafa;margin:0}.box{max-width:420px;margin:28px auto;background:#fff;border:1px solid rgba(15,23,42,.1);border-radius:12px;padding:20px}.t{font-weight:600;font-size:15px;margin:0 0 6px}.s{font-size:12.5px;color:#64748b;margin:0 0 14px;word-break:break-word}.a{display:inline-block;background:#111216;color:#fff;text-decoration:none;font-size:12.5px;font-weight:500;padding:7px 13px;border-radius:8px}</style></head><body><div class="box"><p class="t">Couldn’t load this page in the sidebar</p><p class="s">${safeMsg}</p><a class="a" href="${safeHref}" target="_blank" rel="noopener noreferrer">Open in new tab ↗</a></div></body></html>`);
  }
});

app.get('/firebase-applet-config.json', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'firebase-applet-config.json'));
});
app.use('/vendor/pdfjs', express.static(path.join(__dirname, 'node_modules', 'pdfjs-dist', 'build'), {
  maxAge: '7d',
  setHeaders(res, filePath) {
    if (filePath.endsWith('.mjs')) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    }
  }
}));
app.use('/vendor/pdfjs-fonts', express.static(path.join(__dirname, 'node_modules', 'pdfjs-dist', 'standard_fonts'), { maxAge: '7d' }));
app.use('/vendor/pdfjs-cmaps', express.static(path.join(__dirname, 'node_modules', 'pdfjs-dist', 'cmaps'), { maxAge: '7d' }));
app.use(express.static(PUBLIC_DIR, { index: 'index.html' }));
app.use(express.static(DIST_DIR, { index: 'index.html' }));

app.get('*', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Dimensionelle · Mindspace running at http://${HOST}:${PORT}`);
});
