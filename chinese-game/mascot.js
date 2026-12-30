// น้องเปาจื่อ (包子) — มาสคอตจิบิ วาดด้วย SVG ทั้งตัว ไม่มีไฟล์ภาพ
// chibi(mood, pose): mood = open | happy | wink | worry | star · pose = wave | cheer | book | point | down
let chibiN = 0;
function chibi(mood = 'open', pose = 'wave') {
  const k = 'c' + (++chibiN);
  const hair = '#4a2a20', hairD = '#331a13', hairL = '#7a4a35', skin = '#ffe0c7', skinD = '#f7bf9d';
  const line = '#3a1f14', teal = '#118a87', tealD = '#0a6564', cream = '#fff6e6', creamD = '#ecd9bb', red = '#e23d4b', redD = '#b32634';

  const eye = (x, flip) => {
    const s = flip ? -1 : 1;
    if (mood === 'happy' || (mood === 'wink' && flip))
      return `<path d="M${x - 19} 178q19 -25 38 0" fill="none" stroke="${line}" stroke-width="6.5" stroke-linecap="round"/>`;
    return `<g class="blink"><ellipse cx="${x}" cy="172" rx="19" ry="25" fill="${line}"/>
      <ellipse cx="${x}" cy="177" rx="15" ry="18" fill="url(#${k}e)"/>
      <ellipse cx="${x}" cy="171" rx="7.5" ry="10" fill="#2a120a"/>
      ${mood === 'star'
        ? `<path d="M${x} 157l4 9 10 1-8 7 2 10-8-5-8 5 2-10-8-7 10-1z" fill="#fff"/>`
        : `<ellipse cx="${x - 6}" cy="161" rx="7" ry="8.5" fill="#fff"/><circle cx="${x + 7}" cy="184" r="4" fill="#fff" opacity=".9"/>`}
      <path d="M${x - 21 * s} 164q${6 * s} -20 ${23 * s} -19 ${14 * s} 1 ${19 * s} 15" fill="none" stroke="${line}" stroke-width="6" stroke-linecap="round"/>
      <path d="M${x - 20 * s} 163l${-7 * s} -5" stroke="${line}" stroke-width="4.5" stroke-linecap="round"/></g>`;
  };
  const brow = mood === 'worry'
    ? `<path d="M96 139q12 -9 25 -10M224 139q-12 -9 -25 -10" fill="none" stroke="${hairD}" stroke-width="4.5" stroke-linecap="round"/>`
    : `<path d="M98 135q11 -8 24 -5M222 135q-11 -8 -24 -5" fill="none" stroke="${hairD}" stroke-width="4" stroke-linecap="round"/>`;
  const mouth = {
    open: `<path d="M147 199q13 5 26 0q-2 17 -13 17t-13 -17z" fill="#a8323a" stroke="${line}" stroke-width="3" stroke-linejoin="round"/><path d="M152 210q8 -5 16 0q-3 5 -8 5t-8 -5z" fill="#ff8d8d"/>`,
    happy: `<path d="M141 197q19 7 38 0q-2 25 -19 25t-19 -25z" fill="#a8323a" stroke="${line}" stroke-width="3" stroke-linejoin="round"/><path d="M148 213q12 -8 24 0q-4 8 -12 8t-12 -8z" fill="#ff8d8d"/>`,
    wink: `<path d="M145 200q7 8 15 1q8 7 15 -1" fill="none" stroke="${line}" stroke-width="4" stroke-linecap="round"/>`,
    worry: `<path d="M148 210q6 -8 12 -2t12 -2" fill="none" stroke="${line}" stroke-width="4" stroke-linecap="round"/>`,
    star: `<ellipse cx="160" cy="207" rx="10" ry="12" fill="#a8323a" stroke="${line}" stroke-width="3"/>`,
  }[mood];

  // แขน: เสื้อแขนครีม ปลายแขนแดง มือกลม
  const arm = (d, hx, hy) => `<path d="${d}" fill="none" stroke="${line}" stroke-width="35" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${cream}" stroke-width="29" stroke-linecap="round"/>
    <circle cx="${hx}" cy="${hy}" r="15" fill="${skin}" stroke="${line}" stroke-width="3"/>`;
  const bun = (x, y, r) => `<g transform="translate(${x} ${y}) scale(${r})"><path d="M-30 14q-6 -36 30 -40q36 4 30 40q-30 12 -60 0z" fill="#fffaf0" stroke="${line}" stroke-width="3"/><path d="M-26 14q26 9 52 0q3 -8 2 -14q-24 14 -54 4z" fill="#f3dfc0"/><path d="M0 -25q-3 9 -13 13M0 -25q0 10 0 14M0 -25q3 9 13 13" stroke="${creamD}" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="-9" cy="1" r="2.6" fill="${line}"/><circle cx="9" cy="1" r="2.6" fill="${line}"/><path d="M-4 5q4 4 8 0" stroke="${line}" stroke-width="2.4" fill="none" stroke-linecap="round"/><ellipse cx="-16" cy="6" rx="4" ry="2.4" fill="#ffb3a0"/><ellipse cx="16" cy="6" rx="4" ry="2.4" fill="#ffb3a0"/></g>`;
  const arms = {
    wave: arm('M112 288q-22 14 -20 34', 92, 330) + bun(74, 326, .82) + `<g class="wave">${arm('M208 286q32 -4 46 -34', 259, 243)}</g>`,
    cheer: arm('M112 288q-34 -6 -46 -36', 61, 243) + arm('M208 288q34 -6 46 -36', 259, 243),
    point: arm('M112 288q-22 12 -18 34', 95, 330) + arm('M208 288q26 2 48 -12', 264, 271) + `<path d="M272 264l17 -9" stroke="${line}" stroke-width="13" stroke-linecap="round"/><path d="M272 264l17 -9" stroke="${skin}" stroke-width="8" stroke-linecap="round"/>`,
    down: arm('M112 288q-20 14 -20 36', 92, 332) + arm('M208 288q20 14 20 36', 228, 332),
    book: `<path d="M160 296q-26 -14 -56 -6v50q30 -8 56 6q26 -14 56 -6v-50q-30 -8 -56 6z" fill="${red}" stroke="${line}" stroke-width="3.5" stroke-linejoin="round"/><path d="M160 302q-22 -11 -48 -6v38q26 -5 48 6q22 -11 48 -6v-38q-26 -5 -48 6z" fill="${cream}"/><path d="M160 302v38" stroke="${creamD}" stroke-width="3"/><path d="M122 307q14 -2 27 4M122 318q14 -2 27 4M171 311q13 -6 27 -4M171 322q13 -6 27 -4" stroke="#c9a987" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="102" cy="322" r="14" fill="${skin}" stroke="${line}" stroke-width="3"/><circle cx="218" cy="322" r="14" fill="${skin}" stroke="${line}" stroke-width="3"/>`,
  }[pose];
  const sleeves = pose === 'book' ? `<path d="M112 286q-24 10 -14 32M208 286q24 10 14 32" fill="none" stroke="${line}" stroke-width="35" stroke-linecap="round"/><path d="M112 286q-24 10 -14 32M208 286q24 10 14 32" fill="none" stroke="${cream}" stroke-width="29" stroke-linecap="round"/>` : '';
  const topBun = (x, s) => `<g transform="translate(${x} 60) scale(${s} 1)"><circle r="37" fill="${hair}" stroke="${line}" stroke-width="4"/><path d="M-33 16a37 37 0 0 0 66 0q-30 16 -66 0z" fill="${hairD}"/><path d="M-21 -13q8 -14 24 -14M-15 2q4 -14 20 -17" stroke="${hairL}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M8 34q-26 -12 -36 0q2 16 18 18z" fill="${red}" stroke="${line}" stroke-width="3.5" stroke-linejoin="round"/><path d="M8 34q12 -20 26 -12q4 16 -12 24z" fill="${red}" stroke="${line}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="8" cy="36" r="8" fill="${redD}" stroke="${line}" stroke-width="3"/></g>`;

  return `<svg class="chibi" viewBox="0 0 320 412" role="img" aria-label="${document.documentElement.lang === 'en' ? 'Baozi' : 'น้องเปาจื่อ'}">
  <defs><linearGradient id="${k}e" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="#6b3216"/><stop offset="1" stop-color="#f08a3c"/></linearGradient>
  <clipPath id="${k}h"><ellipse cx="160" cy="150" rx="100" ry="86"/></clipPath></defs>
  <ellipse cx="160" cy="397" rx="74" ry="10" fill="#000" opacity=".16"/>
  <g class="bob">
    <path d="M108 268h104q18 40 8 76h-120q-10 -36 8 -76z" fill="${red}" stroke="${line}" stroke-width="4"/>
    <path d="M134 346v32M186 346v32" stroke="${line}" stroke-width="31" stroke-linecap="round"/><path d="M134 346v28M186 346v28" stroke="${cream}" stroke-width="24" stroke-linecap="round"/>
    <path d="M113 394q-3 -22 20 -22t20 22zM167 394q-3 -22 20 -22t20 22z" fill="${red}" stroke="${line}" stroke-width="3.5" stroke-linejoin="round"/><path d="M113 390h40M167 390h40" stroke="${cream}" stroke-width="5"/>
    <path d="M118 262q42 -14 84 0q18 44 14 90q-56 16 -112 0q-4 -46 14 -90z" fill="${teal}" stroke="${line}" stroke-width="4"/>
    <path d="M186 258l16 4q18 44 14 90q-14 5 -28 6q10 -50 -2 -100z" fill="${tealD}"/>
    <path d="M160 268v88" stroke="${cream}" stroke-width="4"/><path d="M105 344q55 15 110 0" stroke="${cream}" stroke-width="7" fill="none"/>
    <circle cx="168" cy="300" r="3.5" fill="${cream}"/><circle cx="168" cy="320" r="3.5" fill="${cream}"/>
    <text x="134" y="316" font-family="'Noto Sans SC',sans-serif" font-weight="700" font-size="24" text-anchor="middle" fill="${cream}">学</text>
    ${sleeves}
    <path d="M128 252q32 22 64 0l7 15q-39 24 -78 0z" fill="${cream}" stroke="${line}" stroke-width="3.5" stroke-linejoin="round"/>
    ${pose === 'book' ? '' : arms}
    <g class="head" transform="translate(0 15)">
      ${topBun(82, -1)}${topBun(238, 1)}
      <path d="M54 160q-8 -108 106 -108t106 108q2 52 -24 74h-164q-26 -22 -24 -74z" fill="${hairD}" stroke="${line}" stroke-width="4"/>
      <ellipse cx="63" cy="176" rx="13" ry="16" fill="${skin}" stroke="${line}" stroke-width="3.5"/><ellipse cx="257" cy="176" rx="13" ry="16" fill="${skin}" stroke="${line}" stroke-width="3.5"/>
      <path d="M66 150q0 -76 94 -76t94 76q4 48 -24 74q-26 22 -70 22t-70 -22q-28 -26 -24 -74z" fill="${skin}" stroke="${line}" stroke-width="4"/>
      <path d="M72 128q20 30 60 22q40 -6 60 -22q22 26 58 20q-2 -70 -90 -70t-88 50z" fill="${skinD}"/>
      <ellipse cx="90" cy="202" rx="17" ry="9.5" fill="#ff9d8a" opacity=".75"/><ellipse cx="230" cy="202" rx="17" ry="9.5" fill="#ff9d8a" opacity=".75"/>
      <path d="M83 199l-4 6M92 199l-4 6M227 199l-4 6M236 199l-4 6" stroke="#e8705f" stroke-width="2.6" stroke-linecap="round"/>
      ${eye(116, false)}${eye(204, true)}${mouth}
      <path d="M57 172q-14 -122 103 -124q117 2 103 124q-5 -28 -20 -46q-7 10 -21 14q-2 -12 -9 -22q-13 16 -41 20q6 -9 6 -20q-20 22 -62 24q5 -7 6 -16q-16 9 -28 8q-14 14 -17 38z" fill="${hair}" stroke="${line}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M92 84q26 -24 62 -24M88 104q6 -8 12 -12M196 66q28 8 42 34" stroke="${hairL}" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M158 50q-10 -26 10 -34q-4 14 8 32" fill="${hair}" stroke="${line}" stroke-width="4" stroke-linejoin="round"/>
      ${brow}
      ${mood === 'worry' ? `<path d="M246 112q12 18 0 24q-12 -6 0 -24z" fill="#8fd3f0" stroke="${line}" stroke-width="3"/>` : ''}
    </g>
    ${pose === 'book' ? arms : ''}
  </g></svg>`;
}
