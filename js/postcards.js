/**
 * Default illustrated winter/Christmas postcards & photo item loader.
 * Zero external network dependencies — works offline, on GitHub Pages, and inside Bilibili Toy.
 */

const buildPostcardSvg = ({
  id,
  bgTop,
  bgBottom,
  accent,
  glow,
  title,
  artwork,
}) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <linearGradient id="bg-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bgTop}" />
      <stop offset="100%" stop-color="${bgBottom}" />
    </linearGradient>
    <radialGradient id="glow-${id}" cx="50%" cy="46%" r="52%">
      <stop offset="0%" stop-color="${glow}" stop-opacity="0.55" />
      <stop offset="100%" stop-color="${glow}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg-${id})" />
  <circle cx="300" cy="270" r="260" fill="url(#glow-${id})" />
  <g fill="#ffffff" opacity="0.65">
    <circle cx="88" cy="72" r="2.2" />
    <circle cx="152" cy="118" r="1.6" />
    <circle cx="242" cy="58" r="2" />
    <circle cx="364" cy="84" r="2.4" />
    <circle cx="448" cy="64" r="1.7" />
    <circle cx="518" cy="126" r="2.1" />
    <circle cx="72" cy="212" r="1.8" />
    <circle cx="534" cy="238" r="2" />
  </g>
  ${artwork}
  <text x="300" y="548" text-anchor="middle" fill="${accent}" font-family="'Georgia', 'Songti SC', serif" font-size="24" letter-spacing="4" opacity="0.9">${title}</text>
</svg>`.trim();

export const DEFAULT_POSTCARDS = [
  {
    id: 'snow-window',
    caption: '初雪落满窗沿的夜晚',
    date: '12.24 · 暖冬初雪',
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      buildPostcardSvg({
        id: 'window',
        bgTop: '#0d1b2a',
        bgBottom: '#1b263b',
        accent: '#f8d57e',
        glow: '#ffb703',
        title: 'FIRST SNOWFALL',
        artwork: `
          <rect x="150" y="120" width="300" height="330" rx="145" fill="#2c1d18" stroke="#d4a373" stroke-width="10" />
          <rect x="172" y="142" width="256" height="286" rx="128" fill="#ffe6a7" opacity="0.92" />
          <ellipse cx="300" cy="368" rx="96" ry="42" fill="#f59e0b" opacity="0.35" />
          <path d="M250 380 L250 315 L300 280 L350 315 L350 380 Z" fill="#7c2d12" opacity="0.82" />
          <rect x="284" y="330" width="32" height="50" rx="4" fill="#fde68a" />
          <line x1="300" y1="138" x2="300" y2="430" stroke="#3e2723" stroke-width="8" />
          <line x1="168" y1="292" x2="432" y2="292" stroke="#3e2723" stroke-width="8" />
          <path d="M165 426 Q300 412 435 426 L445 446 L155 446 Z" fill="#f8fafc" />
          <circle cx="220" cy="212" r="5" fill="#ffffff" />
          <circle cx="378" cy="236" r="4" fill="#ffffff" />
          <circle cx="264" cy="252" r="3" fill="#ffffff" />
        `,
      })
    )}`,
  },
  {
    id: 'pine-cabin',
    caption: '松林深处亮着灯的小木屋',
    date: '12.25 · 林间木屋',
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      buildPostcardSvg({
        id: 'cabin',
        bgTop: '#071c22',
        bgBottom: '#13313a',
        accent: '#fde68a',
        glow: '#f59e0b',
        title: 'PINEWOOD CABIN',
        artwork: `
          <path d="M0 440 Q180 395 320 428 Q460 456 600 416 L600 600 L0 600 Z" fill="#e2e8f0" opacity="0.92" />
          <polygon points="105,435 160,245 215,435" fill="#1b4332" />
          <polygon points="120,350 160,220 200,350" fill="#2d6a4f" />
          <polygon points="405,442 465,235 525,442" fill="#1b4332" />
          <polygon points="422,355 465,212 508,355" fill="#2d6a4f" />
          <rect x="232" y="318" width="142" height="106" rx="4" fill="#6b3e26" />
          <polygon points="212,324 303,246 394,324" fill="#8b2635" />
          <polygon points="212,324 303,246 394,324 382,334 303,262 224,334" fill="#f8fafc" />
          <rect x="334" y="252" width="22" height="44" fill="#5c331d" />
          <circle cx="348" cy="230" r="10" fill="#cbd5e1" opacity="0.65" />
          <circle cx="362" cy="206" r="14" fill="#cbd5e1" opacity="0.45" />
          <rect x="262" y="352" width="38" height="38" rx="4" fill="#fef08a" />
          <rect x="318" y="358" width="32" height="66" rx="4" fill="#451a03" />
          <circle cx="342" cy="392" r="3" fill="#fbbf24" />
        `,
      })
    )}`,
  },
  {
    id: 'winter-market',
    caption: '热红酒香气飘散的冬夜市集',
    date: '12.25 · 星夜市集',
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      buildPostcardSvg({
        id: 'market',
        bgTop: '#1d1128',
        bgBottom: '#3c1e3f',
        accent: '#fbcfe8',
        glow: '#f472b6',
        title: 'WINTER MARKET',
        artwork: `
          <circle cx="300" cy="260" r="126" fill="none" stroke="#f8d57e" stroke-width="5" opacity="0.9" />
          <circle cx="300" cy="260" r="92" fill="none" stroke="#fbcfe8" stroke-width="2" opacity="0.55" />
          <line x1="300" y1="134" x2="300" y2="386" stroke="#f8d57e" stroke-width="2.5" opacity="0.7" />
          <line x1="174" y1="260" x2="426" y2="260" stroke="#f8d57e" stroke-width="2.5" opacity="0.7" />
          <line x1="211" y1="171" x2="389" y2="349" stroke="#f8d57e" stroke-width="2.5" opacity="0.7" />
          <line x1="389" y1="171" x2="211" y2="349" stroke="#f8d57e" stroke-width="2.5" opacity="0.7" />
          <polygon points="246,445 300,260 354,445" fill="none" stroke="#f8d57e" stroke-width="6" />
          <circle cx="300" cy="134" r="11" fill="#fde68a" />
          <circle cx="389" cy="171" r="11" fill="#f9a8d4" />
          <circle cx="426" cy="260" r="11" fill="#fde68a" />
          <circle cx="389" cy="349" r="11" fill="#93c5fd" />
          <circle cx="211" cy="349" r="11" fill="#fde68a" />
          <circle cx="174" cy="260" r="11" fill="#f9a8d4" />
          <circle cx="211" cy="171" r="11" fill="#93c5fd" />
          <path d="M80 445 Q300 432 520 445 L520 485 L80 485 Z" fill="#2a1632" />
          <rect x="130" y="388" width="90" height="58" fill="#9d174d" rx="4" />
          <polygon points="122,388 175,356 228,388" fill="#fef3c7" />
          <rect x="380" y="388" width="90" height="58" fill="#0f766e" rx="4" />
          <polygon points="372,388 425,356 478,388" fill="#fef3c7" />
        `,
      })
    )}`,
  },
  {
    id: 'bell-tower',
    caption: '零点钟声敲响时的蓝色夜空',
    date: '12.24 · 平安钟声',
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      buildPostcardSvg({
        id: 'bell',
        bgTop: '#0b1026',
        bgBottom: '#1c2541',
        accent: '#bae6fd',
        glow: '#60a5fa',
        title: 'MIDNIGHT CHIME',
        artwork: `
          <circle cx="430" cy="150" r="46" fill="#fef08a" />
          <circle cx="448" cy="142" r="40" fill="#0e1630" />
          <rect x="242" y="218" width="116" height="236" fill="#1e293b" />
          <polygon points="232,222 300,118 368,222" fill="#334155" />
          <circle cx="300" cy="292" r="34" fill="#fef9c3" stroke="#d97706" stroke-width="5" />
          <line x1="300" y1="292" x2="300" y2="268" stroke="#1e293b" stroke-width="4" stroke-linecap="round" />
          <line x1="300" y1="292" x2="318" y2="292" stroke="#1e293b" stroke-width="4" stroke-linecap="round" />
          <rect x="278" y="366" width="44" height="88" rx="22" fill="#fde68a" opacity="0.88" />
          <path d="M0 450 Q160 434 300 450 Q450 464 600 442 L600 600 L0 600 Z" fill="#e0f2fe" opacity="0.88" />
        `,
      })
    )}`,
  },
  {
    id: 'warm-hearth',
    caption: '壁炉橘火与长筒袜的暖意',
    date: '12.25 · 炉边微光',
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      buildPostcardSvg({
        id: 'hearth',
        bgTop: '#24100d',
        bgBottom: '#431812',
        accent: '#fed7aa',
        glow: '#fb923c',
        title: 'WARM HEARTH',
        artwork: `
          <rect x="136" y="182" width="328" height="266" rx="8" fill="#5c281b" />
          <rect x="116" y="164" width="368" height="28" rx="6" fill="#7c3624" />
          <path d="M196 448 L196 292 Q196 238 300 238 Q404 238 404 292 L404 448 Z" fill="#180c0a" />
          <path d="M250 438 Q265 338 300 302 Q336 338 350 438 Z" fill="#f97316" />
          <path d="M270 438 Q282 365 300 340 Q318 365 330 438 Z" fill="#fde047" />
          <circle cx="300" cy="126" r="34" fill="none" stroke="#15803d" stroke-width="14" />
          <circle cx="280" cy="108" r="5" fill="#ef4444" />
          <circle cx="322" cy="112" r="5" fill="#ef4444" />
          <circle cx="302" cy="158" r="6" fill="#ef4444" />
          <path d="M168 192 L192 192 L192 246 Q192 266 172 266 L156 266 Q142 266 142 252 Q142 238 158 238 L168 238 Z" fill="#dc2626" />
          <rect x="164" y="188" width="32" height="12" rx="3" fill="#fef3c7" />
          <path d="M408 192 L432 192 L432 246 Q432 266 412 266 L396 266 Q382 266 382 252 Q382 238 398 238 L408 238 Z" fill="#16a34a" />
          <rect x="404" y="188" width="32" height="12" rx="3" fill="#fef3c7" />
        `,
      })
    )}`,
  },
  {
    id: 'wax-letter',
    caption: '寄给想一起过圣诞的你',
    date: '12.25 · 冬日来信',
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      buildPostcardSvg({
        id: 'letter',
        bgTop: '#161b33',
        bgBottom: '#2d325a',
        accent: '#fde68a',
        glow: '#fcd34d',
        title: 'WINTER LETTER',
        artwork: `
          <rect x="144" y="206" width="312" height="206" rx="12" fill="#f7eedc" stroke="#d4b483" stroke-width="4" />
          <polyline points="144,212 300,328 456,212" fill="none" stroke="#cbb082" stroke-width="4" />
          <line x1="152" y1="406" x2="246" y2="314" stroke="#dcc69e" stroke-width="3" />
          <line x1="448" y1="406" x2="354" y2="314" stroke="#dcc69e" stroke-width="3" />
          <circle cx="300" cy="316" r="32" fill="#9f1239" />
          <circle cx="300" cy="316" r="23" fill="#be123c" stroke="#fda4af" stroke-width="1.5" opacity="0.8" />
          <path d="M300 298 L305 310 L318 310 L308 318 L312 330 L300 322 L288 330 L292 318 L282 310 L295 310 Z" fill="#fde68a" />
        `,
      })
    )}`,
  },
];

export function loadPostcardImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function createPhotoItem({ src, caption, date }) {
  const image = await loadPostcardImage(src);
  return {
    src,
    caption: caption || '冬日记忆',
    date: date || '12.25',
    image,
  };
}

export async function loadDefaultPhotoItems() {
  const items = await Promise.all(
    DEFAULT_POSTCARDS.map((card) => createPhotoItem(card))
  );
  return items.filter((item) => Boolean(item.image));
}
