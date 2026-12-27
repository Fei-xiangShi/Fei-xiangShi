import { DurableObject } from 'cloudflare:workers';

export class ProfileViews extends DurableObject {
  increment() {
    const storage = this.ctx.storage.kv;
    const views = (storage.get('views') ?? 0) + 1;
    storage.put('views', views);
    return views;
  }
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/views.svg') {
      return new Response('Not found', { status: 404 });
    }
    const headers = {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    };
    if (request.method === 'HEAD') return new Response(null, { headers });
    if (request.method !== 'GET') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const views = await env.VIEWS.getByName('profile').increment();
    const digits = String(views).padStart(7, '0');
    const width = 110 + digits.length * 18;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="38" role="img" aria-label="Profile views: ${views}">
      <rect width="100%" height="100%" rx="7" fill="#141321"/>
      <g font-family="monospace" font-weight="bold">
        <text x="13" y="24" fill="#fe428e" font-size="14">(=^･ω･^=)</text>
        <text x="99" y="26" fill="#a9fef7" font-size="21" letter-spacing="5">${digits}</text>
      </g>
    </svg>`;
    return new Response(svg, { headers });
  },
};
