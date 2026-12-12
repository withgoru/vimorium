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

## GitHub Pages 배포

1. 저장소의 **Settings → Pages → Build and deployment → Source**에서 **GitHub Actions**를 선택한다.
2. **Actions → Deploy Vimorium to GitHub Pages → Run workflow**에서 `main`을 선택해 실행한다.
3. 배포가 성공하면 실행 결과의 `github-pages` 주소에서 캠페인을 연다. 같은 주소 끝에 `?playtest`를 붙이면 첫 전투 관찰 모드로 시작한다. 기본 프로젝트 주소를 사용할 때 경로는 각각 `/vimorium/`과 `/vimorium/?playtest`다.

워크플로는 테스트와 타입 검사를 거친 뒤 `npm run build -- --base=./`로 상대 경로를 사용하는 정적 파일을 생성한다. [GitHub Pages 워크플로 안내](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

블로그와 게임의 방문을 분리하는 GTM 설정, 학습 이벤트, 검증 절차는 [GA4·GTM 추적 계획](gtm.md)에 정리했다.

## 줄 열기 플레이테스트

첫날에는 게임 주소 끝에 `?playtest=open-lines`를 붙여 시범·선택·응용 문제를 진행한다. 다음 날에는 `?playtest=open-lines-followup`에서 시범 없이 다른 문양으로 시작한다. 두 회차 모두 캠페인 진도와 별도로 실행된다. 중단하거나 종료할 때 진행자용 기록을 내려받을 수 있다. [관찰 절차와 기록표](playtests/open-line-transfer.md)
