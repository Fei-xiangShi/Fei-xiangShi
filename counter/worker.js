import { DurableObject } from 'cloudflare:workers';

export class ProfileViews extends DurableObject {
  increment() {
    const storage = this.ctx.storage.kv;
    const views = (storage.get('views') ?? 0) + 1;
    storage.put('views', views);
    return 3000 + views;
  }
}

function catGirl(digit, index) {
  const colors = ['#ff9fc6', '#a8dafd', '#c2abff', '#ffbf92', '#81e2d5', '#ffc1df', '#b5bfff'];
  const hair = colors[index % colors.length];
  const delay = -(index * 0.23);
  return `<g transform="translate(${index * 76 + 2} 7)">
    <ellipse cx="36" cy="106" rx="30" ry="4" fill="#9580ba" opacity=".23"/>
    <g stroke="#422e50" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
      <animateTransform attributeName="transform" type="translate" values="0 0;0 -5;0 0" dur="1.8s" begin="${delay}s" repeatCount="indefinite"/>
      <path fill="${hair}" d="M8 43Q2 25 11 4Q14 0 27 15Q36 12 45 15Q59 0 62 4Q70 26 64 43L70 76Q60 85 50 78H22Q9 85 2 76Z"/>
      <path fill="#ff819f" stroke="none" d="M11 23L14 9L23 18ZM49 18L59 9L62 23Z"/>
      <ellipse cx="36" cy="43" rx="26" ry="23" fill="#fff0df"/>
      <path fill="${hair}" d="M8 47Q2 14 36 14Q70 14 64 47Q54 41 51 30L49 37Q40 34 37 26Q36 34 26 38L28 30Q23 39 15 40L12 52Z"/>
      <path fill="#fff5ce" d="M52 23L55 17L58 23L64 25L58 28L55 34L52 28L46 25Z"/>
      <g transform="translate(36 46)"><g fill="#422e50" stroke="none">
        <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 .08;1 1;1 1" keyTimes="0;.76;.79;.82;1" dur="3.5s" begin="${delay}s" repeatCount="indefinite"/>
        <ellipse cx="-11" rx="4" ry="6"/><ellipse cx="11" rx="4" ry="6"/>
        <circle cx="-12" cy="-2" r="1.7" fill="white"/><circle cx="10" cy="-2" r="1.7" fill="white"/>
      </g></g>
      <path d="M31 54Q33 58 36 54Q39 58 41 54" fill="none" stroke-width="1.6"/>
      <path d="M16 53h5M51 53h5" stroke="#ff97ad" stroke-width="4"/>
      <rect x="10" y="61" width="52" height="44" rx="10" fill="#211a33"/>
      <text x="36" y="96" text-anchor="middle" font-family="monospace" font-size="35" font-weight="bold" stroke="none" fill="${hair}">${digit}</text>
      <g fill="#fff0df"><rect x="9" y="58" width="14" height="11" rx="5"/><rect x="49" y="58" width="14" height="11" rx="5"/></g>
    </g>
  </g>`;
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
    const width = digits.length * 76;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="120" viewBox="0 0 ${width} 120" role="img" aria-label="Profile views: ${views}">
      ${Array.from(digits, catGirl).join('')}
    </svg>`;
    return new Response(svg, { headers });
  },
};
