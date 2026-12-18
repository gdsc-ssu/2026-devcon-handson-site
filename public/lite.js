// 서버 없이 브라우저에서 Gemini를 직접 호출한다. 키 전송 범위는 lite.html의 CSP로 제한.

const $ = (id) => document.getElementById(id);

// ?model=<id> 로 모델 교체 (리허설용)
const MODEL = new URLSearchParams(location.search).get('model') || 'gemini-3.5-flash';
const YEAR = DevConCard.targetYear();
$('model').textContent = `model ${MODEL}`;
document.title = `DevCon ${YEAR} 신년운세 Lite`;

// Cloud 콘솔 Gemini Platform에서 만든 키(AQ.)는 Vertex AI 엔드포인트로, 프로젝트 경로와 함께 보낸다.
// AI Studio 키(AIza)는 Gemini API 엔드포인트로 보낸다.
const isPlatformKey = (key) => key.startsWith('AQ.');
const PROJECT_OK = /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/;
function endpoint(key, project) {
  const model = encodeURIComponent(MODEL);
  return isPlatformKey(key)
    ? `https://aiplatform.googleapis.com/v1/projects/${encodeURIComponent(project)}/locations/global/publishers/google/models/${model}:generateContent`
    : `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

// 붙여넣을 때 섞여 드는 공백과 보이지 않는 문자를 지운다
const readKey = () => $('key').value.normalize('NFKC').replace(/[\s​-‍⁠﻿]/g, '');

const fortuneSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    keyword: { type: 'string' },
    emoji: { type: 'string' },
    scores: {
      type: 'array',
      minItems: 4,
      maxItems: 4,
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          value: { type: 'integer', minimum: 0, maximum: 100 },
        },
        required: ['name', 'value'],
      },
    },
    fortune: { type: 'string' },
    lucky: { type: 'string' },
  },
  required: ['title', 'keyword', 'emoji', 'scores', 'fortune', 'lucky'],
};

// src/prompt.ts와 동일하게 유지
function buildPrompt({ name, birth, sajuText, interests, tone, year, yearHan }) {
  return [
    `당신은 GDG DevCon 부스에서 개발자들의 신년운세를 봐 주는 "${tone}"입니다. 그 말투로 써 주세요.`,
    `아래 사주로 ${year}년 ${yearHan}년 신년운세 카드를 만들어 주세요.`,
    ``,
    `- 이름: ${name}`,
    `- 출생: ${birth} (양력)`,
    sajuText,
    `- 요즘 관심사나 고민: ${interests || '(알려주지 않음)'}`,
    ``,
    `사주팔자는 앱이 계산한 값이니 다시 계산하지 말고 그대로 쓰세요. 시주가 모름이면 시주 없이 봐 주세요.`,
    `일간의 오행과 ${year}년 ${yearHan}년의 오행이 어떻게 만나는지를 풀이의 근거로 삼으세요.`,
    ``,
    `규칙:`,
    `- 모든 텍스트는 한국어. 재미있고 따뜻하게, 겁주는 말은 빼고`,
    `- 명리 용어는 꼭 필요한 것만, 쉬운 말로 풀어서`,
    `- 건강·투자에 대해 단정하지 말 것`,
    `- title: 일간과 ${year}년 기운을 엮은 칭호 (예: "불씨를 만난 큰 나무", 15자 이내)`,
    `- keyword: ${year}년을 한 단어로 (8자 이내)`,
    `- emoji: 운세를 나타내는 이모지 1개`,
    `- scores: 총운, 개발운, 재물운, 인연운 순서로 4개, 각 value는 50~99`,
    `- fortune: ${year}년 총운을 3~4문장으로 자세히. 일간과 ${year}년 기운이 만나는 사주 근거를 쉬운 말로 풀고, 상반기·하반기 흐름과 개발·커리어에서 살릴 점과 조심할 점을 담아서 (200~250자)`,
    `- lucky: 개운 처방 2~3가지. 행운의 기술 스택·습관·색 등 개발자다운 것으로 (100자 이내)`,
  ].join('\n');
}

async function generateFortune(key, project, input) {
  const res = await fetch(endpoint(key, project), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: buildPrompt(input) }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseJsonSchema: fortuneSchema,
        temperature: 1.0,
      },
    }),
  });
  const data = await res.json().catch(() => ({}));
  const err = Array.isArray(data) ? data[0]?.error : data.error;
  if (!res.ok) throw new Error(explain(res.status, err, key));

  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('');
  if (!text) throw new Error('Gemini가 빈 응답을 보냈어요. 한 번 더 눌러 주세요.');

  const card = JSON.parse(text);
  card.scores = card.scores.slice(0, 4).map((s) => ({
    name: s.name,
    value: Math.max(0, Math.min(100, Math.round(s.value))),
  }));
  return card;
}

function explain(status, err = {}, key) {
  const reason = err.details?.find((d) => d.reason)?.reason ?? '';
  const msg = err.message ?? '';
  if (reason === 'API_KEY_INVALID' || /API key not valid/i.test(msg)) {
    return '키가 올바르지 않아요. API 키 화면에서 복사 버튼으로 키 전체를 다시 복사해 주세요.';
  }
  if (/SERVICE_DISABLED|has not been used|is disabled/i.test(reason + msg)) {
    return '프로젝트에서 API가 아직 켜지는 중이에요. API 키 화면에서 "사용 설정"을 눌렀는지 확인하고 1~2분 뒤 다시 시도해 주세요.';
  }
  if (status === 404) {
    return isPlatformKey(key)
      ? `프로젝트 ID를 확인해 주세요. 이 프로젝트에서 모델(${MODEL})을 찾지 못했어요.`
      : `모델(${MODEL})을 찾을 수 없어요. 부스 스태프에게 알려 주세요.`;
  }
  if (status === 400 || status === 401 || status === 403) {
    return '이 키로는 호출 권한이 없어요. 키를 만든 프로젝트와 프로젝트 ID가 같은지 확인해 주세요. (' + msg + ')';
  }
  if (status === 429) {
    return 'Gemini 서버가 붐벼요. 1분쯤 뒤에 다시 눌러 주세요.';
  }
  return `요청 실패 (${status}) ${msg}`;
}

DevConCard.attach($('card'));

const toggleProject = () => $('project-row').classList.toggle('hidden', !isPlatformKey(readKey()));
$('key').addEventListener('input', toggleProject);
$('no-time').addEventListener('change', (e) => { $('time').disabled = e.target.checked; });

// bfcache 복원 시 키 입력값 제거
window.addEventListener('pageshow', () => { $('key').value = ''; toggleProject(); });

// 생년월일 칸: 숫자만 받고, 다 채우면 다음 칸으로 넘어간다
const BIRTH_IDS = ['by', 'bm', 'bd'];
BIRTH_IDS.forEach((id, i) => {
  const el = document.getElementById(id);
  el.addEventListener('input', () => {
    el.value = el.value.replace(/\D/g, '');
    const full = id === 'by' ? el.value.length === 4 : el.value.length === 2 || (id === 'bm' && +el.value > 1) || (id === 'bd' && +el.value > 3);
    if (full && BIRTH_IDS[i + 1]) document.getElementById(BIRTH_IDS[i + 1]).focus();
  });
});
// 입력한 생년월일을 검사해서 { y, m, d } 로 돌려준다
function readBirth() {
  const [y, m, d] = BIRTH_IDS.map((id) => +document.getElementById(id).value);
  const thisYear = new Date().getFullYear();
  if (!(y >= 1920 && y <= thisYear)) throw new Error(`태어난 해를 4자리로 넣어 주세요. (예: 1999)`);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (!m || !d || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) throw new Error(`${y}년 ${m || '?'}월 ${d || '?'}일은 없는 날짜예요. 월과 일을 확인해 주세요.`);
  return { y, m, d };
}

function readInput() {
  const key = readKey();
  if (!/^[A-Za-z0-9._-]+$/.test(key)) throw new Error('API 키 칸에 키가 아닌 내용이 들어 있어요. AQ.로 시작하는 키를 다시 복사해 주세요.');
  const project = $('project').value.trim();
  if (isPlatformKey(key) && !PROJECT_OK.test(project)) {
    throw new Error('프로젝트 ID를 넣어 주세요. 프로젝트 이름이 아니라 devcon-nickname-123456처럼 생긴 ID예요.');
  }
  const { y, m: mo, d } = readBirth();
  const noTime = $('no-time').checked;
  const time = $('time').value;
  if (!noTime && !/^\d{2}:\d{2}/.test(time)) throw new Error('태어난 시간을 넣거나 "몰라요"를 눌러 주세요.');

  const saju = Saju.calc(y, mo, d, noTime ? null : +time.slice(0, 2));
  const yp = Saju.yearPillar(YEAR);
  return {
    key, project, saju,
    name: $('name').value.trim().slice(0, 30),
    birth: `${y}년 ${mo}월 ${d}일 ${noTime ? '(시간 모름)' : `${+time.slice(0, 2)}시 ${+time.slice(3, 5)}분`}`,
    sajuText: Saju.describe(saju),
    interests: $('interests').value.trim().slice(0, 100),
    tone: $('tone').value,
    year: YEAR,
    yearHan: `${yp.kor}(${yp.han})`,
  };
}

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('submit');
  $('error').textContent = '';
  btn.disabled = true;
  btn.textContent = '도사가 사주를 펼쳐 보는 중…';
  try {
    const input = readInput();
    const card = await generateFortune(input.key, input.project, input);
    render(input.name, input.saju, card);
    $('after').classList.remove('hidden');
  } catch (err) {
    $('error').textContent = '⚠️ ' + (err instanceof SyntaxError ? '응답을 읽지 못했어요. 한 번 더 눌러 주세요.' : err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = '다시 보기';
  }
});

let story;
$('save').addEventListener('click', async () => {
  try {
    await DevConStory.save(await story);
  } catch {
    $('error').textContent = '⚠️ 이미지를 만들지 못했어요. 화면을 캡처해 주세요.';
  }
});

function render(name, saju, card) {
  DevConCard.render($('card'), { name, saju, card, year: YEAR });
  const save = $('save');
  save.classList.remove('hidden');
  save.disabled = true;
  story = DevConStory.prepare({
    name, saju, card, year: YEAR,
    pill: 'Gemini API 핸즈온', foot: 'DevCon · Gemini API', logoSrc: 'assets/gdg-logo-color.svg',
  });
  story.finally(() => { save.disabled = false; }).catch(() => {});
}
