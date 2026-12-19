const { credits = [], repoUrl } = window.HANDSON ?? {};

// 오늘(한국 시간) 날짜가 지정된 링크가 있으면 그것만, 아니면 전부 보여 준다
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const valid = credits.filter((c) => c.url);
const todays = valid.filter((c) => c.date === today);
const shown = todays.length ? todays : valid;

const box = document.getElementById('credit-links');
for (const c of shown) {
  const a = document.createElement('a');
  a.className = 'btn small';
  const label = shown.length > 1 ? `${c.label} 크레딧` : '크레딧';
  if (c.closed) {
    a.classList.add('closed');
    a.setAttribute('aria-disabled', 'true');
    a.textContent = `${label} 마감`;
  } else {
    a.href = c.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = `${label} 등록하기 ↗`;
  }
  box.append(a);
}
if (!shown.length) document.getElementById('credit-missing').classList.remove('hidden');

const full = document.getElementById('full-link');
if (repoUrl) {
  const params = new URLSearchParams({
    cloudshell_git_repo: repoUrl,
    cloudshell_tutorial: 'tutorial.md',
    show: 'ide,terminal',
  });
  full.href = `https://shell.cloud.google.com/cloudshell/editor?${params}`;
} else {
  full.removeAttribute('target');
  full.addEventListener('click', (e) => {
    e.preventDefault();
    alert('Full 코스 링크가 아직 설정되지 않았어요. 부스 스태프에게 문의해 주세요.');
  });
}
