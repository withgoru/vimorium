# Vimorium의 GA4·GTM 추적 계획

Vimorium 방문과 학습 성과를 블로그와 분리해 분석한다. 기존 Google Tag Manager(GTM) 컨테이너를 공유하고, 기존 Analytics 계정에 게임 전용 GA4 속성과 웹 스트림을 만든다. 게임의 첫 학습 지표는 **첫 인형 격파율**이다. [Google의 GA4 계정 구성 예시](https://support.google.com/analytics/answer/9679158?hl=ko)

## 조사 시점과 적용 상태

2026년 12월 12일 확인 기준이다. 블로그는 `GTM-T5QZ8QX8`을 로드했다. 조사한 공개 컨테이너 설정에는 GA4 목적지 `G-24VJXZE2DK`가 있었고, 초기화 규칙에서 게임 경로 제외 조건은 보이지 않았다. Vimorium의 컨테이너를 같은 ID로 바꾸는 변경은 main에 병합됐지만, 확인 시점의 게임 공개 HTML에는 이전 ID `GTM-5LMPFXR3`가 있었다. 아래 단계는 후속 구현 계획이다. 재개할 때 공개 HTML, GTM 게시 버전, 두 속성의 실제 수신 상태를 다시 확인한다. [블로그](https://withgoru.github.io/) · [게임](https://withgoru.github.io/vimorium/) · [컨테이너 교체 PR](https://github.com/withgoru/vimorium/pull/61)

## 경로별 전송 규칙

GA4에서 `Vimorium` 속성에 웹 스트림 하나를 만들고 사이트 주소로 `https://withgoru.github.io/vimorium/`을 등록한다. 발급된 게임용 측정 ID(`G-…`)를 공유 컨테이너의 게임 전용 Google 태그에 지정한다. 스트림에 입력한 주소만으로는 경로가 제한되지 않는다.

| 방문 | 블로그 GA4 | 게임 GA4 |
|---|---|---|
| 블로그 홈과 글 | 수집 | 제외 |
| 운영 게임 `/vimorium/` | 제외 | 수집 |
| 게임의 모든 `?playtest` 모드 | 제외 | 제외 |
| 로컬 개발 서버 | 제외 | 제외 |

- 게임 Google 태그의 초기화 트리거와 모든 게임 맞춤 이벤트 트리거에 세 조건을 함께 건다. `Page Hostname`은 `withgoru.github.io`, `Page Path`는 정규식 `^/vimorium(/|$)`과 일치해야 하며, `new URLSearchParams(location.search).has('playtest')`는 거짓이어야 한다. `/vimorium-notes` 같은 블로그 글이나 쿼리 문자열에만 게임 주소가 있는 글은 게임 경로에 속하지 않는다.
- 기존 블로그 Google 태그와 GA4 이벤트 태그의 실행 조건에서 게임 경로 전체를 제외한다. 플레이테스트에도 블로그 태그가 실행되지 않아야 한다. 기존 `All Pages` 트리거를 남기고 트리거를 추가하면 둘 중 하나만 충족해도 실행된다. 다른 태그나 별도 설치 코드가 같은 측정 ID로 중복 전송하는지도 확인한다. [GTM 트리거 필터](https://support.google.com/tagmanager/answer/7679316?hl=ko) · [트리거 예외와 실행 조건](https://support.google.com/tagmanager/answer/7679318?hl=ko)
- 일반 게임 페이지가 열릴 때는 게임 Google 태그의 기본 `page_view`를 사용한다. 같은 URL 안에서 바뀌는 장과 석판은 게임 이벤트로 기록한다. 전환일 이전에 블로그 속성에 수집된 게임 방문은 기존 속성의 페이지 경로로 조회하고, 새 속성에서 집계하기 시작한 날짜를 기록한다. [GA4 페이지뷰](https://developers.google.com/analytics/devguides/collection/ga4/views) · [페이지 및 화면 보고서](https://support.google.com/analytics/answer/12926732?hl=ko)

## 게임 이벤트와 구현 지점

| GA4 이벤트 | 기록 시점 | 중복 방지와 주요 필드 |
|---|---|---|
| `page_view` | 일반 게임 문서를 열 때 | 기본 페이지뷰 1회. 태그 초기화 시 `entry_source` 지정 |
| `level_start` | 장에 진입한 뒤 첫 수련 조작을 처리할 때 | 장 도전당 1회. `level_name`, `entry_kind`(새 도전·이어하기·재도전) |
| `first_motion_success` | 첫 인형의 첫 잠금쇠에서 커서가 목표 칸에 도달할 때 | 첫 인형 시도당 1회. 키보드와 키캡의 공통 성공 판정 사용 |
| `first_encounter_complete` | 첫 인형의 마지막 잠금이 풀려 결정타 상태가 될 때 | 해당 시도당 1회. `level_name`, `challenge_id`, `entry_kind` |
| `help_view` | 힌트 창이나 정답을 실제로 펼칠 때 | 문제 시도당 힌트·정답 각 1회. `challenge_id`, `help_type` |
| `level_end` | 해당 장을 클리어할 때 | 도전당 1회. `level_name`, `success=true`, `entry_kind`. 6장은 마지막 봉인을 풀어야 완료 |

첫 인형은 키보드와 화면 키캡이 공유하는 성공 판정에 연결한다. 도움말은 F1과 버튼이 호출하는 열림 처리, 정답 펼침 처리를 사용한다. 장 완료는 진도 저장 전 실제 클리어 시점에서 기록한다. 저장값 복원, 다른 탭의 진도 동기화, 복습 창 닫기는 완료에서 제외한다. 미니맵 대표 석판 복습과 장 전체 재도전도 구분한다. [첫 전투 판정](src/Campaign.svelte) · [도움말](src/ProblemHelp.svelte) · [진도 처리](src/App.svelte) · [석판 복습](src/ChapterReview.svelte) · [GA4 권장 게임 이벤트](https://developers.google.com/analytics/devguides/collection/ga4/reference/events#level_end)

Svelte는 상태 전이가 확정될 때 이벤트와 허용된 값만 한 객체에 담아 보낸다. GTM의 맞춤 이벤트 트리거는 아래 예시의 `vimorium_first_encounter_complete`를 받고, GA4 이벤트 태그는 게임 측정 ID로 `first_encounter_complete`를 전송한다. 모든 필드를 이벤트마다 명시해 이전 문제의 값이 섞이지 않게 한다. 원시 키 입력, 편집 버퍼, 관찰 기록은 전송 대상에서 제외한다. [Google 데이터 레이어 가이드](https://developers.google.com/tag-platform/tag-manager/datalayer)

```js
window.dataLayer.push({
  event: 'vimorium_first_encounter_complete',
  level_name: 'chapter_01',
  challenge_id: 'first_dummy',
  entry_kind: 'new'
})
```

## 블로그 유입과 보고서

블로그의 게임 링크에 `/vimorium/?entry=blog`를 사용한다. 같은 호스트 안에서 이동하면 GA4의 추천 유입만으로는 해당 방문을 구별하기 어렵다. 게임 태그는 허용된 값 `blog`를 `entry_source=blog`로 기록하고 표식이 없으면 `unmarked`로 둔다. 이 값은 공유되거나 복사된 링크에도 남으므로 해석 단위는 ‘블로그 표식이 있는 링크로 입장’이다. 블로그 글에서의 링크 클릭은 필요할 때 블로그 속성에 `vimorium_link_click`으로 집계한다. 두 속성의 사용자 수를 일대일로 연결하지 않아도 게임 속성에서 입장 이후의 격파율을 비교할 수 있다. [GA4의 자체 추천 처리](https://support.google.com/analytics/answer/10327750?hl=ko)

| 보고서 | 집계 기준 |
|---|---|
| 첫 수련 퍼널 | 같은 세션에서 페이지 열기 → 1장 새 도전 시작 → 첫 명령 성공 → 첫 인형 격파 순으로 집계한다. 첫 인형 격파율은 1장 새 도전을 시작한 사용자 중 같은 세션에서 첫 인형을 격파한 비율이다. 입장 페이지의 `entry_source`로 유입별 퍼널도 비교한다. |
| 장별 완주율 | 같은 주에 해당 장을 처음 시작한 사용자 중 7일 안에 그 장을 클리어한 비율이다. 이어하기를 통한 완료를 포함하고 이미 클리어한 장의 재도전은 제외한다. |
| 문제별 도움 요청 | 문제별 힌트·정답 열람 사용자 수를 비교한다. 열람률이 필요해지면 2차로 `challenge_start`를 추가해 해당 문제를 시작한 사용자 수를 분모로 삼는다. |

GA4 관리의 맞춤 정의에서 `entry_source`, `entry_kind`, `challenge_id`, `help_type`을 이벤트 범위 측정기준으로 등록한다. 첫 수련 퍼널은 탐색에서 저장하고, 장 완주 보고서는 여러 세션에 걸친 7일 기간을 적용한다. [GA4 맞춤 측정기준](https://support.google.com/analytics/answer/14239696?hl=ko) · [유입경로 탐색](https://support.google.com/analytics/answer/9327974?hl=ko)

## 도입 순서와 완료 기준

1. 게임 웹 스트림을 만들고 공유 컨테이너 작업공간에 두 목적지의 조건을 설정한다. 블로그 홈과 글에서 기존 측정 ID로만 기본 페이지뷰가 한 번 발생하는지 GTM Preview로 확인한다.
2. 공유 컨테이너를 사용하는 게임 빌드로 경로 분기를 검증한 뒤 GTM 버전과 Pages 배포를 반영한다. 일반 게임 URL은 게임 ID로만 페이지뷰 1회, `?playtest`와 `?playtest=open-lines-followup`은 두 속성 모두 수집 요청 0회여야 한다.
3. 학습 이벤트를 별도 이슈와 PR로 구현한다. 키보드와 키캡, F1과 버튼, 새로고침과 이어하기, 석판 복습과 장 재도전을 각각 재현해 표의 횟수와 필드를 검증한다.
4. Tag Assistant의 태그 실행 순서, 브라우저 네트워크의 `g/collect` 목적지(`tid`)와 이벤트명(`en`), 양쪽 GA4 DebugView의 수신 결과를 대조한다. 블로그 표식 링크에서 첫 인형 격파까지 재현한 후 보고서를 저장하고 집계 시작일을 남긴다. [GTM 미리보기](https://support.google.com/tagmanager/answer/6107056?hl=ko) · [GA4 DebugView](https://support.google.com/analytics/answer/7201382?hl=ko)
