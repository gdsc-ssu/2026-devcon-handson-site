// 부스 운영 전에 채울 값
window.HANDSON = {
  // 크레딧 등록(Cloud Credits Redemption) 링크. 날짜별로 다르다.
  // date(YYYY-MM-DD, 한국 시간)를 채우면 그날에는 그 링크만 보여 주고, 비워 두거나 다른 날이면 전부 보여 준다.
  // closed: true 이면 버튼을 비활성(마감)으로 보여 준다.
  credits: [
    { label: '1일차', date: '', closed: true, url: 'https://g.dev/credits/promo-9341140d0bbb969d' },
    { label: '2일차', date: '', url: 'https://g.dev/credits/promo-05b131d3eaff2e52' },
  ],
  // Full 코스 GitHub 저장소 URL
  repoUrl: 'https://github.com/gdsc-ssu/2026-devcon-handson',
};
