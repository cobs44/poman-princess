/* 포만공주 — 일러스트(SVG) 생성기. 모든 그림은 코드로 그린 오리지널 에셋입니다. */
(function () {
  let uid = 0;
  const nextId = (p) => p + '-' + (++uid);
  const INK = '#5B3A3A';

  /* 공주/왕자 아바타. pig: 0~3 (1 코, 2 귀, 3 꼬리), tiara: UR 카드용 */
  function avatar({ gender = 'f', pig = 0, hair = '#8A5A4A', size = 80, tiara = false } = {}) {
    const fem = gender !== 'm';
    const on = (b) => (b ? '' : ' display="none"');
    return `<svg class="ava" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="${fem ? '공주' : '왕자'} 아바타${pig ? ', 꿀꿀 ' + pig + '단계' : ''}">
<g${on(pig >= 2)}><path d="M30 40 L20 8 L52 26 Z" fill="#EDB3C0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M90 40 L100 8 L68 26 Z" fill="#EDB3C0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></g>
<path${on(fem)} d="M18 62 C18 26 40 14 60 14 C80 14 102 26 102 62 L104 106 C92 112 80 108 76 102 L44 102 C40 108 28 112 16 106 Z" fill="${hair}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
<ellipse cx="60" cy="64" rx="34" ry="32" fill="#FCEDE4" stroke="${INK}" stroke-width="2"/>
<path${on(fem)} d="M25 58 C27 32 44 23 60 23 C76 23 93 32 95 58 C87 47 77 43 71 40 C66 47 57 49 50 44 C44 51 34 54 25 58 Z" fill="${hair}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
<path${on(!fem)} d="M25 58 C23 30 41 19 60 19 C80 19 97 30 95 58 C89 45 78 39 62 41 C46 38 33 45 25 58 Z" fill="${hair}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
<g${on(fem && !tiara)}><path d="M80 22 L69 13 L69 31 Z" fill="#D98BA0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M80 22 L91 13 L91 31 Z" fill="#D98BA0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="80" cy="22" r="3.5" fill="#fff" stroke="${INK}" stroke-width="1.5"/></g>
<g${on(tiara)}><path d="M42 24 L46 8 L53 18 L60 4 L67 18 L74 8 L78 24 Z" fill="#E9CF86" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="16" r="3" fill="#E7AABA" stroke="${INK}" stroke-width="1.2"/></g>
<ellipse cx="47" cy="66" rx="4.5" ry="6" fill="#4A2E2E"/><ellipse cx="73" cy="66" rx="4.5" ry="6" fill="#4A2E2E"/>
<circle cx="48.6" cy="63.4" r="1.7" fill="#fff"/><circle cx="74.6" cy="63.4" r="1.7" fill="#fff"/>
<ellipse cx="37" cy="76" rx="6" ry="3.5" fill="#EDB3C0" opacity=".75"/><ellipse cx="83" cy="76" rx="6" ry="3.5" fill="#EDB3C0" opacity=".75"/>
<path${on(pig < 1)} d="M54 80 Q60 85 66 80" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
<g${on(pig >= 1)}><ellipse cx="60" cy="80" rx="10" ry="7" fill="#EDB3C0" stroke="${INK}" stroke-width="2"/><ellipse cx="56.5" cy="80" rx="1.8" ry="2.6" fill="${INK}"/><ellipse cx="63.5" cy="80" rx="1.8" ry="2.6" fill="${INK}"/></g>
<path${on(pig >= 3)} d="M96 98 c8 -3 11 5 5 8 c-6 3 -7 -5 -1 -8 c6 -3 11 1 11 6" fill="none" stroke="#D98BA0" stroke-width="4" stroke-linecap="round"/>
</svg>`;
  }

  const star = (size = 16, color = '#D9B56A', cls = '') =>
    `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2L13.6 10.4L22 12L13.6 13.6L12 22L10.4 13.6L2 12L10.4 10.4Z" fill="${color}"/></svg>`;

  const heart = (size = 14, fill = '#E7AABA', stroke = INK) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.3-9.2C1.4 8.4 3.6 5 7 5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.4 0 5.6 3.4 4.3 6.8C19.5 16.4 12 21 12 21z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

  /* 통통한 젤리 하트 (ref07 의 부푼 하트를 자수 톤으로) */
  function puffyHeart(size = 40, c1 = '#F6C3D1', c2 = '#D9849C') {
    const id = nextId('ph');
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><defs><radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient></defs><path d="M12 21s-7.5-4.6-9.3-9.2C1.4 8.4 3.6 5 7 5c2.1 0 3.6 1.2 5 3 1.4-1.8 2.9-3 5-3 3.4 0 5.6 3.4 4.3 6.8C19.5 16.4 12 21 12 21z" fill="url(#${id})" stroke="#fff" stroke-width="1.2"/></svg>`;
  }

  const bow = (w = 60, color = '#C97D93') =>
    `<svg width="${w}" height="${w / 2}" viewBox="0 0 60 30" fill="none" aria-hidden="true"><path d="M30 15C22 4 8 4 8 12C8 20 22 20 30 15ZM30 15C38 4 52 4 52 12C52 20 38 20 30 15Z" stroke="${color}" stroke-width="1.6"/><path d="M30 15L23 28M30 15L37 28" stroke="${color}" stroke-width="1.6" stroke-linecap="round"/><circle cx="30" cy="15" r="2.6" fill="${color}"/></svg>`;

  /* 리본에 매달린 초승달 (ref11 재해석) */
  const moon = (size = 70) =>
    `<svg width="${size * 2.4}" height="${size}" viewBox="0 0 168 70" fill="none" aria-hidden="true">
<path d="M4 30 C30 10 52 30 70 22" stroke="#C9D4EA" stroke-width="1.6" stroke-linecap="round"/>
<path d="M164 30 C138 10 116 30 98 22" stroke="#C9D4EA" stroke-width="1.6" stroke-linecap="round"/>
<path d="M84 22 C74 12 60 12 60 19 C60 26 74 26 84 22Z M84 22 C94 12 108 12 108 19 C108 26 94 26 84 22Z" stroke="#DCE4F3" stroke-width="1.6"/>
<path d="M84 22 L78 36 M84 22 L90 36" stroke="#DCE4F3" stroke-width="1.6" stroke-linecap="round"/>
<path d="M92 40 A16 16 0 1 1 78 64 A12 12 0 1 0 92 40Z" fill="#F3DE9E"/>
</svg>`;

  const cherry = (size = 26) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c-1 5-4 8-6 11M12 3c1 4 3 7 6 10M12 3c2-1 5-1 6 1-2 1-4 1-6-1z" fill="none" stroke="#7A8F5A" stroke-width="1.4" stroke-linecap="round"/><circle cx="6.5" cy="17" r="4" fill="#E58FA5" stroke="${INK}" stroke-width="1.2"/><circle cx="17.5" cy="16" r="4" fill="#E58FA5" stroke="${INK}" stroke-width="1.2"/><circle cx="5.3" cy="15.6" r="1" fill="#fff"/><circle cx="16.3" cy="14.6" r="1" fill="#fff"/></svg>`;

  /* 음식 아이콘 4종 (룰렛) */
  const FOOD = {
    bowl: '<path d="M3 11h18a9 7 0 0 1-18 0z" fill="#FBF8F4" stroke="#5B3A3A" stroke-width="1.4"/><path d="M6 11c1-3 3-4 6-4s5 1 6 4" fill="#F3DE9E" stroke="#5B3A3A" stroke-width="1.2"/><circle cx="10" cy="8.5" r="1" fill="#E58FA5"/><circle cx="14" cy="8" r="1" fill="#9BB57A"/>',
    plate: '<ellipse cx="12" cy="14" rx="10" ry="5" fill="#FBF8F4" stroke="#5B3A3A" stroke-width="1.4"/><path d="M6 13c0-4 3-6 6-6s6 2 6 6z" fill="#F3C9A0" stroke="#5B3A3A" stroke-width="1.2"/><path d="M9 11c1 1 2 1 3 0s2-1 3 0" fill="none" stroke="#E58FA5" stroke-width="1.2"/>',
    roll: '<circle cx="7" cy="12" r="4.2" fill="#3E3A3A"/><circle cx="7" cy="12" r="2.8" fill="#FBF8F4"/><circle cx="7" cy="12" r="1.1" fill="#E5A43B"/><circle cx="17" cy="12" r="4.2" fill="#3E3A3A"/><circle cx="17" cy="12" r="2.8" fill="#FBF8F4"/><circle cx="17" cy="12" r="1.1" fill="#9BB57A"/>',
    slice: '<path d="M4 18L12 4l8 14z" fill="#F3DE9E" stroke="#5B3A3A" stroke-width="1.4" stroke-linejoin="round"/><path d="M6.5 14h11" stroke="#9BB57A" stroke-width="1.6"/><path d="M8 11h8" stroke="#E58FA5" stroke-width="1.6"/>'
  };
  const food = (kind, size = 26) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${FOOD[kind] || FOOD.bowl}</svg>`;

  const icon = (name, size = 22) => {
    const P = {
      home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
      log: 'M12 21s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z',
      wheel: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4',
      diary: 'M6 3h11a2 2 0 0 1 2 2v16H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 3v18M11 8h5M11 12h5',
      card: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 16h6M12 7.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5z',
      back: 'M15 5l-7 7 7 7',
      plus: 'M12 5v14M5 12h14',
      gallery: 'M4 4h16v16H4zM4 15l5-5 4 4 3-3 4 4M15.5 8.5h.01',
      close: 'M6 6l12 12M18 6L6 18'
    };
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[name]}"/></svg>`;
  };

  window.Art = { avatar, star, heart, puffyHeart, bow, moon, cherry, food, icon };
})();
