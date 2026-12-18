/**
 * generate-sitemap.js
 * Gera, a partir de data/artigos.json:
 *  - sitemap.xml       → páginas fixas + todos os artigos
 *  - sitemap-news.xml  → só artigos das últimas 48h (Google Notícias)
 * e garante que o robots.txt aponte para os dois sitemaps
 * (sem reescrever o resto do robots.txt).
 *
 * Uso: node scripts/generate-sitemap.js
 * Roda no fim dos workflows que publicam artigos.
 */

import { writeFileSync, readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT      = join(__dirname, '..');
const BASE_URL  = 'https://www.empresasenegocios.com.br';
const PUB_NAME  = 'Empresas & Negócios';
const TODAY     = new Date().toISOString().split('T')[0];
const NEWS_WINDOW_MS = 48 * 60 * 60 * 1000;   // regra do Google Notícias: últimos 2 dias
const NEWS_MAX       = 1000;                  // limite por sitemap de notícias

// ─── PÁGINAS ESTÁTICAS ────────────────────────────────────────────────────────
const STATIC_PAGES = [
  { loc: '/',                              changefreq: 'hourly',  priority: '1.0' },
  { loc: '/pages/novidades.html',          changefreq: 'hourly',  priority: '0.9' },
  { loc: '/pages/startups.html',           changefreq: 'daily',   priority: '0.8' },
  { loc: '/pages/tecnologia.html',         changefreq: 'daily',   priority: '0.8' },
  { loc: '/pages/brasil.html',             changefreq: 'daily',   priority: '0.8' },
  { loc: '/pages/mundo.html',              changefreq: 'daily',   priority: '0.8' },
  { loc: '/pages/saude.html',              changefreq: 'daily',   priority: '0.7' },
  { loc: '/pages/industrias.html',         changefreq: 'daily',   priority: '0.7' },
  { loc: '/pages/sociedade.html',          changefreq: 'daily',   priority: '0.7' },
  { loc: '/pages/cultura.html',            changefreq: 'daily',   priority: '0.7' },
  { loc: '/pages/campinas.html',           changefreq: 'daily',   priority: '0.7' },
  { loc: '/pages/servicos.html',           changefreq: 'weekly',  priority: '0.7' },
  { loc: '/pages/vagas.html',              changefreq: 'hourly',  priority: '0.8' },
  { loc: '/pages/esportes.html',           changefreq: 'daily',   priority: '0.6' },
  { loc: '/pages/noticias-locais.html',    changefreq: 'daily',   priority: '0.6' },
  { loc: '/pages/tempo.html',              changefreq: 'hourly',  priority: '0.5' },
  { loc: '/pages/guia-seguranca-americana.html', changefreq: 'monthly', priority: '0.5' },
].filter(p => p.loc === '/' || existsSync(join(ROOT, p.loc)));

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function escXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Data do artigo: prefixo AAAA-MM-DD do arquivo, senão isoDate/date em formato ISO. */
function articleDate(a) {
  const fromUrl = String(a.url || '').match(/(\d{4}-\d{2}-\d{2})/);
  if (fromUrl) return fromUrl[1];
  for (const v of [a.isoDate, a.date]) {
    if (v && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  }
  return null;
}

// ─── LER ARTIGOS DO ÍNDICE ────────────────────────────────────────────────────
function getArticles() {
  const indexPath = join(ROOT, 'data', 'artigos.json');
  if (!existsSync(indexPath)) return [];

  const raw  = JSON.parse(readFileSync(indexPath, 'utf8'));
  const list = Array.isArray(raw) ? raw : (raw.articles || []);
  const seen = new Set();
  const out  = [];

  for (const a of list) {
    const url = String(a.url || '').replace(/^\//, '');
    if (!url || /^https?:/i.test(url) || seen.has(url)) continue;
    if (!existsSync(join(ROOT, url.split('#')[0].split('?')[0]))) continue;  // só páginas que existem
    seen.add(url);
    out.push({ url, date: articleDate(a), title: a.title || '', tag: a.tag || 'Negócios' });
  }
  // mais recentes primeiro
  return out.sort((x, y) => String(y.date).localeCompare(String(x.date)));
}

// ─── SITEMAP GERAL ────────────────────────────────────────────────────────────
function buildSitemap(articles) {
  const staticUrls = STATIC_PAGES.map(p => `  <url>
    <loc>${BASE_URL}${p.loc}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`);

  const articleUrls = articles.map(a => `  <url>
    <loc>${BASE_URL}/${a.url}</loc>${a.date ? `
    <lastmod>${a.date}</lastmod>` : ''}
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`);

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticUrls, ...articleUrls].join('\n')}
</urlset>
`;
}

// ─── SITEMAP DE NOTÍCIAS (Google Notícias) ────────────────────────────────────
function buildNewsSitemap(articles) {
  const now    = Date.now();
  // data sem hora → considera meio-dia de Brasília para medir as 48h
  const recent = articles
    .filter(a => a.date && now - new Date(`${a.date}T12:00:00-03:00`).getTime() < NEWS_WINDOW_MS)
    .slice(0, NEWS_MAX);

  const urls = recent.map(a => `  <url>
    <loc>${BASE_URL}/${a.url}</loc>
    <news:news>
      <news:publication>
        <news:name>${escXml(PUB_NAME)}</news:name>
        <news:language>pt</news:language>
      </news:publication>
      <news:publication_date>${a.date}</news:publication_date>
      <news:title>${escXml(a.title)}</news:title>
    </news:news>
  </url>`);

  // Sitemap de notícias vazio é válido e não prejudica o site
  return {
    count: recent.length,
    xml: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls.join('\n')}
</urlset>
`,
  };
}

// ─── ROBOTS.TXT: só garante as linhas de Sitemap ─────────────────────────────
function ensureRobots() {
  const path  = join(ROOT, 'robots.txt');
  let robots  = existsSync(path) ? readFileSync(path, 'utf8') : 'User-agent: *\nAllow: /\n';
  const lines = [`Sitemap: ${BASE_URL}/sitemap.xml`, `Sitemap: ${BASE_URL}/sitemap-news.xml`];
  let changed = false;
  for (const line of lines) {
    if (!robots.includes(line)) {
      robots = robots.replace(/\s*$/, '\n') + line + '\n';
      changed = true;
    }
  }
  if (changed) writeFileSync(path, robots, 'utf8');
  return changed;
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
function main() {
  const articles = getArticles();
  if (articles.length === 0) {
    // Proteção: nunca sobrescreve o sitemap com uma lista vazia
    console.error('❌  Nenhum artigo lido de data/artigos.json. Sitemaps não alterados.');
    process.exit(0);
  }

  writeFileSync(join(ROOT, 'sitemap.xml'), buildSitemap(articles), 'utf8');
  console.log(`✅  sitemap.xml: ${STATIC_PAGES.length} páginas fixas + ${articles.length} artigos`);

  const news = buildNewsSitemap(articles);
  writeFileSync(join(ROOT, 'sitemap-news.xml'), news.xml, 'utf8');
  console.log(`✅  sitemap-news.xml: ${news.count} artigos das últimas 48h`);

  if (ensureRobots()) console.log('✅  robots.txt: linhas de Sitemap adicionadas');
}

main();
