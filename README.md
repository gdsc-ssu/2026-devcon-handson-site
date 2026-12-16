# DevCon Cloud 핸즈온 안내 페이지

[2026-devcon-handson](https://github.com/gdsc-ssu/2026-devcon-handson) 핸즈온의 안내 페이지와 Lite 코스입니다.

- `/` 크레딧 등록, 새 프로젝트 만들기, 코스 선택
- `/lite.html` Lite 코스: 내 프로젝트의 Gemini API 키로 신년운세 카드 만들기

## 배포

정적 파일만 있는 사이트로, Cloudflare Workers에 배포합니다.

```sh
npx wrangler deploy
```

`https://2026-devcon.gdgocsoongsil.com`으로 연결됩니다. 도메인은 `wrangler.jsonc`의 `routes`에서 바꿀 수 있습니다.

배포 전에 `public/config.js`의 `credits`(날짜별 크레딧 링크)를 확인하세요. `date`를 채우면 그날엔 해당 링크만 보여요.

## API 키 처리

Lite 코스는 서버 없이 브라우저에서 Gemini API를 직접 호출합니다.

- Cloud 콘솔 Gemini Platform 키(`AQ.`)는 `aiplatform.googleapis.com`으로, 프로젝트 ID와 함께 보냅니다. AI Studio 키(`AIza`)는 `generativelanguage.googleapis.com`으로 보냅니다.
- 키는 이 두 주소로만 전송됩니다 (`lite.html`의 CSP `connect-src`).
- 키는 저장하지 않습니다.

## 공유 파일

`public/assets/`의 `story.js`, `card.js`는 핸즈온 저장소의 같은 파일과 동일하게 유지합니다. 사주 계산(`saju.js`)과 프롬프트(`lite.js`의 `buildPrompt`)는 핸즈온 저장소의 `src/saju.ts`, `src/prompt.ts`와 맞춥니다.
