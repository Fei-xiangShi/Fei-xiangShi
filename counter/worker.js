import { DurableObject } from 'cloudflare:workers';
import theme from './booru-lewd.json';

export class ProfileViews extends DurableObject {
  increment() {
    const storage = this.ctx.storage.kv;
    const views = (storage.get('views') ?? 0) + 1;
    storage.put('views', views);
    return 3000 + views;
  }
}

function renderDigit(digit, index) {
  return `<image x="${index * 45}" width="45" height="100" xlink:href="data:image/gif;base64,${theme.digits[digit]}"/>`;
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
    const width = digits.length * 45;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="100" viewBox="0 0 ${width} 100" style="image-rendering:pixelated" role="img" aria-label="Profile views: ${views}">
      ${Array.from(digits, renderDigit).join('')}
    </svg>`;
    return new Response(svg, { headers });
  },
};
