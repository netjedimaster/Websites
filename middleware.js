// Apps built on booktoppro.com/build/ have no files in b/<slug>/: they are drawn by api/_live/serve.js from the paid $27.
// For an app page, check whether the static file the vercel.json rewrite would serve exists. If it does, do nothing
// (every app built by tools/bookapp/build.py is untouched). If not, draw it with /api/app?do=live (api/_live/serve.js).
export const config = { matcher: ['/:slug/', '/:slug/:sub/', '/:slug/:sub', '/:slug/:file(manifest.json|icon.svg|icon-180.png|icon-512.png)', '/b/:slug/', '/b/:slug/:sub/', '/b/:slug/:file(manifest.json|icon.svg|icon-180.png|icon-512.png)'] };

const PAGES = /^(|yes|done|edit|get|manifest\.json|icon\.svg|icon-180\.png|icon-512\.png)$/;
const NOT_APPS = /^(api|b|shared|build|pros|start|sample|p|s|u|k|m|trades|terms|kickstart|welcome|embed|media|case-studies|invoice|_vercel)$/;

export default async function middleware(request) {
  if (request.headers.get('x-bk-check')) return;  // our own file check below: let it through to the file
  const url = new URL(request.url);
  const host = url.hostname;
  let parts = url.pathname.split('/').filter(Boolean);
  const viaB = parts[0] === 'b';
  if (viaB) parts = parts.slice(1);
  else if (!/(^|\.)booktoppro\.com$/.test(host)) return;  // other domains: only /b/<slug>/ paths
  const [slug, sub = ''] = parts;
  // Short setup link /<slug>/setup-<8 chars>: api/app.js checks the code and sends him on to his setup page.
  const sm = parts.length === 2 && !viaB && /^[a-z0-9-]{3,60}$/.test(slug) && !NOT_APPS.test(slug) && sub.match(/^setup-([a-z0-9]{8})$/);
  if (sm) {
    const dest = new URL('/api/app', url.origin);
    dest.searchParams.set('do', 'setup'); dest.searchParams.set('a', slug); dest.searchParams.set('c', sm[1]);
    return new Response(null, { headers: { 'x-middleware-rewrite': dest.toString() } });
  }
  if (!slug || parts.length > 2 || NOT_APPS.test(slug) || !/^[a-z0-9-]{3,60}$/.test(slug) || !PAGES.test(sub)) return;
  const file = /\./.test(sub) ? `/b/${slug}/${sub}` : `/b/${slug}/${sub ? sub + '/' : ''}index.html`;
  try {
    const r = await fetch(new URL(file, url.origin), { method: 'HEAD', headers: { 'x-bk-check': '1' } });
    if (r.ok) return;
  } catch (e) { return; }
  const dest = new URL('/api/app', url.origin);
  dest.searchParams.set('do', 'live');
  dest.searchParams.set('a', slug);
  dest.searchParams.set('p', sub);
  return new Response(null, { headers: { 'x-middleware-rewrite': dest.toString() } });
}
