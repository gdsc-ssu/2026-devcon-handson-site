# DevCon Cloud 핸즈온 안내 페이지

[2026-devcon-handson](https://github.com/gdsc-ssu/2026-devcon-handson) 핸즈온의 안내 페이지와 Lite 코스입니다.

- `/` 크레딧 등록, 새 프로젝트 만들기, 코스 선택
- `/lite.html` Lite 코스: 내 프로젝트의 Gemini API 키로 캐릭터 카드 만들기

## 배포

정적 파일만 있는 사이트로, Cloudflare Workers에 배포합니다.

```sh
npx wrangler deploy
```

`https://2026-devcon.gdgocsoongsil.com`으로 연결됩니다. 도메인은 `wrangler.jsonc`의 `routes`에서 바꿀 수 있습니다.

배포 전에 `public/config.js`의 `creditUrl`을 채우세요.

## API 키 처리

Lite 코스는 서버 없이 브라우저에서 Gemini API를 직접 호출합니다.

- 키는 `generativelanguage.googleapis.com`으로만 전송됩니다 (`lite.html`의 CSP `connect-src`).
- 키는 저장하지 않습니다.
