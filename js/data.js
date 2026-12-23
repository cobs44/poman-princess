/* 포만공주 — 데모 데이터. 실제 서비스에선 서버(친구 목록, 기록)로 대체됩니다. */
window.PomanData = {
  HAIRS: ['#8A5A4A', '#3E3036', '#C9A26B', '#B0697E', '#7B6A9E'],

  /* 카드 창 배경 테마 — 꾸미기/수집 요소 */
  THEMES: [
    { id: 'gingham', label: '로즈 깅엄' },
    { id: 'night', label: '별밤' },
    { id: 'stripe', label: '리본 스트라이프' },
    { id: 'lace', label: '레이스' },
    { id: 'meadow', label: '체리 들판' }
  ],

  /* 데모 친구 (공주단) */
  FRIENDS: [
    { id: 'bora', name: '보라', gender: 'f', hair: '#3E3036', theme: 'night', pig: 0, streak: 8, today: 50, rate: 92, vis: 'friends', visits: { today: 6, total: 212 }, hearts: 31 },
    { id: 'yuri', name: '유리', gender: 'f', hair: '#C9A26B', theme: 'meadow', pig: 1, streak: 1, today: 62, rate: 71, vis: 'public', visits: { today: 3, total: 98 }, hearts: 12 },
    { id: 'dasom', name: '다솜', gender: 'f', hair: '#B0697E', theme: 'lace', pig: 0, streak: 4, today: 55, rate: 85, vis: 'friends', visits: { today: 2, total: 64 }, hearts: 9 },
    { id: 'junho', name: '준호', gender: 'm', hair: '#4A3A33', theme: 'stripe', pig: 2, streak: 0, today: 52, rate: 57, vis: 'private' }
  ],

  /* 공주 갤러리 — 전체공개 카드 (데모) */
  GALLERY: [
    { id: 'g1', username: 'cherry_bl', name: '체리블라썸', gender: 'f', hair: '#B0697E', theme: 'meadow', pig: 0, streak: 12, today: 50, rate: 94, vis: 'public', hearts: 58, visits: { today: 14, total: 1203 } },
    { id: 'g2', username: 'moonribbon', name: '달빛리본', gender: 'f', hair: '#3E3036', theme: 'night', pig: 0, streak: 5, today: 55, rate: 88, vis: 'public', hearts: 41, visits: { today: 9, total: 640 } },
    { id: 'g3', username: 'jelly_mal', name: '말랑젤리', gender: 'f', hair: '#C9A26B', theme: 'lace', pig: 1, streak: 2, today: 62, rate: 73, vis: 'public', hearts: 17, visits: { today: 4, total: 188 } },
    { id: 'yuri', username: 'yuri_yu', name: '유리', gender: 'f', hair: '#C9A26B', theme: 'meadow', pig: 1, streak: 1, today: 62, rate: 71, vis: 'public', hearts: 12, visits: { today: 3, total: 98 } },
    { id: 'g4', username: 'lemon_soda', name: '레몬소다', gender: 'm', hair: '#4A3A33', theme: 'stripe', pig: 0, streak: 3, today: 80, rate: 66, vis: 'public', hearts: 8, visits: { today: 2, total: 71 } },
    { id: 'g5', username: 'lavender_p', name: '라벤더', gender: 'f', hair: '#7B6A9E', theme: 'gingham', pig: 2, streak: 0, today: null, rate: 52, vis: 'public', hearts: 3, visits: { today: 1, total: 25 } }
  ],

  /* 오늘 뭐 먹지 룰렛 — 베스트 포만감별 추천 양 */
  MENU: [
    { name: '김밥', icon: 'roll', amt: { 55: '반 줄, 꼭꼭 씹어서', 65: '반 줄 + 2알', 75: '3/4 줄', 80: '한 줄' } },
    { name: '떡볶이', icon: 'bowl', amt: { 55: '떡 8개, 국물은 맛만', 65: '떡 10개 + 어묵 1장', 75: '1인분의 3/4', 80: '1인분, 튀김은 패스' } },
    { name: '비빔밥', icon: 'bowl', amt: { 55: '밥 1/2 공기 + 나물 듬뿍', 65: '밥 2/3 공기', 75: '밥 3/4 공기', 80: '한 그릇, 고추장 조금' } },
    { name: '샐러드', icon: 'plate', amt: { 55: '한 볼 + 닭가슴살', 65: '한 볼 + 빵 한 조각', 75: '한 볼 + 수프', 80: '한 볼 + 빵 두 조각' } },
    { name: '파스타', icon: 'plate', amt: { 55: '반 접시, 토마토 소스', 65: '2/3 접시', 75: '3/4 접시', 80: '한 접시, 빵은 패스' } },
    { name: '샌드위치', icon: 'slice', amt: { 55: '반 쪽 + 우유', 65: '반 쪽 + 과일', 75: '한 쪽', 80: '한 쪽 + 수프' } },
    { name: '쌀국수', icon: 'bowl', amt: { 55: '면 반, 고기·숙주 듬뿍', 65: '면 2/3', 75: '면 3/4', 80: '한 그릇, 국물 반' } },
    { name: '오므라이스', icon: 'plate', amt: { 55: '반 접시', 65: '2/3 접시', 75: '3/4 접시', 80: '한 접시, 소스 조금' } }
  ],

  /* 다이어리 — 친구들이 나에게 남긴 삼행시 (데모) */
  SEED_DIARY: [
    { from: 'bora', heads: ['공', '주', '단'], lines: ['공주처럼 우아하게 먹고', '주말에도 55%에서 멈추는', '단짝이 있어서 든든해'], acro: true, date: '12.21' },
    { from: 'dasom', heads: [], lines: ['저녁 55%에서 멈춘 거 진짜 멋있었어. 우리 이번 주 반짝 세트 꼭 하자!'], acro: false, date: '12.22' }
  ]
};
