# Vimorium

픽셀 수련장에서 Vim을 익히는 웹게임이다. Svelte와 TypeScript로 화면을 구성하고 Vite로 개발 서버와 정적 빌드를 실행한다.

## 로컬 개발

Node.js 24.12.0과 npm 11.6.2에서 검증한다. Node 버전 관리 도구를 쓰는 경우 저장소의 `.nvmrc`를 사용할 수 있다.

```sh
npm ci
npm run dev
```

터미널에 표시된 주소를 열면 Vimorium 시작 화면이 보인다. 현재 필수 환경변수는 없다. 로컬 설정 파일이 필요하면 `cp .env.example .env`로 만든다.

## 검증과 빌드

```sh
npm run check
npm run build
npm run preview
```

정적 배포 대상은 `dist/`다. 첫 전투의 목표와 개발 순서는 [기획서](GAME_DESIGN.md)와 [이슈 백로그](BACKLOG.md)에 정리했다.
