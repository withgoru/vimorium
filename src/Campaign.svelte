<script lang="ts">
  import { provideCampaignPause } from './campaignPause';
  import AdvanceButton from './AdvanceButton.svelte';
  import { editingChapters } from './repairEncounters';
  import RepairTraining from './RepairTraining.svelte';
  import ModeTraining from './ModeTraining.svelte';
  import ProblemHelp from './ProblemHelp.svelte';
  import { drawTrainingYard } from './trainingYard';
  import { moveCursor, type Cursor } from './vim/wordMotion';

  import { encounters, hints, type CombatPhase, type SweepState } from './wordArmor';
  import { prefersReducedMotion } from 'svelte/motion';
  import { onMount, untrack, type Snippet } from 'svelte';
  import type { OpenLineTrial } from './openLineTrial';
  import type { Chapter } from './campaignProgress';

  let { start, checkpoint, playtest, openLineTrial, paused = false, map, onclear, oncheckpoint, onnavigate }: {
    start: Chapter; checkpoint: number; playtest: boolean; openLineTrial?: OpenLineTrial; paused?: boolean; map: Snippet;
    onclear: () => void; oncheckpoint: (n: number) => void; onnavigate: (chapter: Chapter) => void;
  } = $props();
  provideCampaignPause(() => paused);
  // Capture the bookmark once. Live progress writes must not reposition a running puzzle.
  const entry = untrack(() => checkpoint);
  const arrowSymbols = new Map([
    ['ArrowLeft', '←'], ['ArrowRight', '→'], ['ArrowUp', '↑'], ['ArrowDown', '↓'],
  ]);
  let firstInput = $state('');
  let firstLockSeconds = $state<number>();
  let missedSweeps = $state(0);
  let dodgeInput = $state('');
  let firstStrike = $state(false);
  // null means unanswered; 0 is the participant's explicit "don't know".
  let prediction = $state<number | null>(null);
  let helpOpen = $state(false);
  let viewedHelp = $state<'힌트' | '정답'>();
  let startedAt = 0;
  onMount(() => { startedAt = performance.now(); });

  let chapter = $state<'motions' | 'modes' | keyof typeof editingChapters>(
    untrack(() => start === 1 ? (entry >= encounters.length ? 'modes' : 'motions') : start));
  const nextChapter = { 2: 3, 3: 4, 4: 5, 5: 6, 6: undefined } as const;
  let onward = $derived.by(() => {
    const next = typeof chapter === 'number' ? nextChapter[chapter] : undefined;
    return next && (() => onnavigate(next));
  });
  let encounterIndex = $state(entry < encounters.length ? entry : 0);
  let encounter = $derived(encounters[encounterIndex]);
  let canvas = $state<HTMLCanvasElement>();
  let cursor = $state<Cursor>(untrack(() => encounters[encounterIndex].start));
  let completed = $state(0);
  let mistakes = $state(0);
  let phase = $state<CombatPhase>('aim');
  let sweep = $state<SweepState>('idle');
  let waitingForDodge = $derived(sweep === 'warning' || sweep === 'hit');
  let progress = $state(0);
  let askingPrediction = $derived(playtest && encounterIndex === 1 && prediction === null);
  let next = $derived(chapter === 'motions' && phase === 'aim' && !askingPrediction ? encounter.steps.at(completed) : undefined);

  let remainingKeys = $derived.by(() => {
    const keys: string[] = encounter.steps.slice(completed).map(step => step.key);
    if (encounterIndex === 0 && completed === 0) keys.splice(1, 0, '↓');
    if (waitingForDodge) keys.unshift('↓');
    return keys;
  });

  $effect(() => {
    if (chapter === 'motions' && canvas) drawTrainingYard(canvas, encounterIndex, completed, phase, progress, sweep);
  });

  // The first dummy teaches a head-height sweep. A hit retries the dodge
  // where it happened, so the player can still see the pending Vim motion.
  $effect(() => {
    const state = sweep;
    if (paused || state === 'idle' || helpOpen) return;
    const delay = { warning: 2000, dodged: 550, hit: 650 }[state];
    const timer = window.setTimeout(() => {
      if (state === 'warning') {
        if (playtest) missedSweeps++;
        sweep = 'hit';
      }
      if (state === 'hit') sweep = 'warning';
      if (state === 'dodged') sweep = 'idle';
    }, delay);
    return () => clearTimeout(timer);
  });

  function dodge(source: '방향키' | '회피 버튼') {
    if (sweep !== 'warning') return;
    if (playtest) dodgeInput = source;
    sweep = 'dodged';
  }

  $effect(() => {
    const activePhase = phase;
    if (paused || (activePhase !== 'strike' && activePhase !== 'advance')) return;
    const reduced = prefersReducedMotion.current;
    const duration = activePhase === 'strike' ? 650 : 850;
    const start = performance.now();
    let frame = requestAnimationFrame(tick);
    function tick(now: number) {
      const fraction = Math.min(1, (now - start) / duration);
      progress = reduced ? 1 : fraction;
      if (fraction < 1) {
        frame = requestAnimationFrame(tick);
        return;
      }
      progress = 0;
      if (activePhase === 'advance') {
        encounterIndex++;
        oncheckpoint(encounterIndex);
        cursor = encounters[encounterIndex].start;
        completed = 0;
        phase = 'aim';
      } else {
        phase = encounterIndex === 1 || encounterIndex + 1 === encounters.length ? 'complete' : 'advance';
      }
    }
    return () => cancelAnimationFrame(frame);
  });

  function recordFirstInput(source: string) {
    if (playtest && !firstInput) firstInput = source;
  }

  function enterKey(key: string, source: '키보드' | '키캡') {
    if (!next || waitingForDodge) return;
    recordFirstInput(source);
    if (key !== next.key) {
      mistakes++;
      return;
    }
    const landing = moveCursor(encounter.lines, cursor, next.key);
    if (landing.row !== next.row || landing.column !== next.column) return;
    cursor = landing;
    completed++;
    mistakes = 0;
    if (encounterIndex === 0 && completed === 1) {
      if (playtest) firstLockSeconds = Math.round((performance.now() - startedAt) / 1000);
      sweep = 'warning';
    }
    if (completed === encounter.steps.length) {
      if (playtest && encounterIndex === 0) firstStrike = true;
      sweep = 'idle';
      phase = 'strike';
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (paused || helpOpen || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    const arrow = arrowSymbols.get(event.key);
    if (next && arrow) {
      event.preventDefault();
      if (event.repeat) return;
      recordFirstInput(`방향키 ${arrow}`);
      if (event.key === 'ArrowDown') dodge('방향키');
      return;
    }
    if (event.repeat) return;
    // Leave navigation and native button activation (Enter/Space) to the browser.
    if (!next || event.key.length !== 1 || event.key === ' ') return;
    event.preventDefault();
    enterKey(event.key, '키보드');
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<main tabindex="-1">
  <header>
    <h1>Vimorium</h1>
    <span>{typeof chapter === 'number' ? `제${chapter}장 · ${editingChapters[chapter].title}` : chapter === 'modes' ? '제1장 · 네 가지 자세 석판' : '제1장 · 검 끝을 놓는 법'}</span>
  </header>
  {@render map()}
  {#if typeof chapter === 'number'}
    {#key chapter}
      <RepairTraining {chapter} {openLineTrial} onward={openLineTrial ? undefined : onward} startIndex={entry} {onclear} {oncheckpoint} />
    {/key}
  {:else if chapter === 'modes'}
    <ModeTraining startIndex={Math.max(0, entry - encounters.length)} {onclear}
      oncheckpoint={(i) => oncheckpoint(encounters.length + i)} onward={() => onnavigate(2)} />
  {:else}
  <section aria-labelledby="mission">
    <div class="objective">
      <h2 id="mission">{encounter.mission}</h2>
      <span aria-label={`해제한 잠금쇠 ${completed}개, 총 ${encounter.steps.length}개`}>{completed} / {encounter.steps.length}</span>
    </div>
    <div class="yard">
      <canvas bind:this={canvas} width="320" height="144"
        aria-label="대나무 수련장에서 검사가 목각 인형을 겨눈다."></canvas>
      {#if phase !== 'advance'}
      <div class="buffer" class:predicting={askingPrediction} role="group" aria-label="목각 인형의 Vim 편집창">
        {#if askingPrediction}
          <div class="line choices" role="group" aria-label="예상 도착 칸">{#each encounter.lines[0] as letter, i}<button type="button" class:cursor={i + 1 === cursor.column} aria-label={`${i + 1}열 ${letter === ' ' ? '공백' : letter}`} onclick={() => prediction = i + 1}>{letter}</button>{/each}</div>
        {:else}
        {#each encounter.lines as line, row}
          <div class="line">{#each line as letter, i}<span class:cursor={row + 1 === cursor.row && i + 1 === cursor.column} class:target={row + 1 === next?.row && i + 1 === next?.column}>{letter}</span>{/each}</div>
        {/each}
        {/if}
        <div class="empty" aria-hidden="true">~</div>
        <div class="modeline"><span>NORMAL</span><span>{cursor.row},{cursor.column}</span></div>
      </div>
      {/if}
      {#if phase === 'strike'}<b class="crit">CRIT!</b>{/if}
    </div>
    <footer>
      <p aria-live="polite">
        {#if askingPrediction}
          지금 w를 한 번 누르면 커서가 어디에 도착할까? 문양에서 한 칸을 골라봐.
        {:else if sweep === 'warning'}
          인형이 머리 높이로 휘두른다! ↓로 숙여
        {:else if sweep === 'hit'}
          피격! 같은 위치에서 다시 피할 수 있어.
        {:else if next}
          {#if sweep === 'dodged'}회피 성공 · {/if}
          {#if mistakes}다시 시도 · {/if}{hints[next.key]} <strong>{encounter.lines[next.row - 1][next.column - 1]}</strong>를 겨눠
        {:else if phase === 'strike'}
          결정타! 갑옷이 갈라졌다.
        {:else if phase === 'advance'}
          다음 인형으로 전진 중…
        {:else if encounterIndex === 1}
          두 인형 격파 · 단어 갑옷 수련 완료!
        {:else}
          마지막 갑옷이 열렸다! 네 가지 자세 석판에 도전해.
        {/if}
      </p>
      {#if next}
        <ProblemHelp bind:open={helpOpen}
          hint={waitingForDodge ? '검 끝의 위치를 기억하고 ↓로 몸을 숙여. 피한 뒤 다음 잠금쇠를 겨눠.' : `금빛 밑줄이 도착할 칸이야. 지금은 ‘${hints[next.key]}’ 위치를 찾아봐.`}
          answer={remainingKeys} origin="현재 위치에서 누를 순서"
          onview={(level) => { if (playtest && viewedHelp !== '정답') viewedHelp = level; }} />
      {/if}
      {#if askingPrediction}
        <button class="unsure" type="button" onclick={() => prediction = 0}>모르겠어요</button>
      {:else}
      <div class="keys" role="group" aria-label="수련 키 순서">
        {#each encounter.steps as step, index}
          <button type="button" class:current={index === completed} class:done={index < completed}
            aria-current={index === completed ? 'step' : undefined}
            disabled={!next || waitingForDodge} onclick={() => enterKey(step.key, '키캡')}>
            {#key index === completed ? mistakes : 0}<span class:shake={index === completed && mistakes > 0}>{step.key}</span>{/key}
          </button>
        {/each}
      </div>
      {/if}
      {#if !playtest && phase === 'complete' && encounterIndex === 1}
        <AdvanceButton label="줄 이동 수련 시작" onclick={() => phase = 'advance'} />
      {/if}
      {#if !playtest && phase === 'complete' && encounterIndex === encounters.length - 1}
        <AdvanceButton label="네 가지 자세 수련 시작" onclick={() => { chapter = 'modes'; oncheckpoint(encounters.length); }} />
      {/if}
      {#if sweep === 'warning'}
        <button class="dodge" type="button" aria-label="아래로 회피" onclick={() => dodge('회피 버튼')}>↓ 회피</button>
      {/if}
    </footer>
  </section>
  {#if playtest && phase === 'complete'}
    <section class="results" aria-label="플레이테스트 관찰 기록">
      <h2>이번 플레이 기록</h2>
      <p>첫 입력 {firstInput} · 첫 잠금쇠까지 {firstLockSeconds}초 · 첫 결정타 {firstStrike ? '성공' : '미도달'}</p>
      <p>회피 {dodgeInput} · 피격 {missedSweeps}회</p>
      {#if viewedHelp}<p>요청한 도움 · {viewedHelp}</p>{/if}
      <p>힌트 전 예측 {prediction ? `${prediction}열 (${encounter.lines[0][prediction - 1] === ' ' ? '공백' : encounter.lines[0][prediction - 1]})` : '모르겠어요'}</p>
    </section>
  {/if}
  {/if}
</main>

<style>
  @font-face { font-family: 'Google Sans Code'; src: url('/fonts/GoogleSansCode.ttf') format('truetype'); font-weight: 300 800; font-display: swap; }
  @font-face { font-family: 'Grandiflora One'; src: url('/fonts/GrandifloraOne-Regular.ttf') format('truetype'); font-display: swap; }
  @font-face { font-family: 'D2Coding'; src: url('/fonts/D2Coding-Regular.ttf') format('truetype'); font-display: swap; }
  :global(*) { box-sizing: border-box; }
  :global(body) {
    margin: 0;
    min-height: 100vh;
    background: #121d1d;
    color: #e9e9cf;
    font-family: 'Google Sans Code', 'Grandiflora One', serif;
  }
  main { width: min(94%, 960px); margin: clamp(18px, 5vw, 64px) auto; }
  header, .objective, .modeline { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  header { flex-wrap: wrap; margin-bottom: 18px; color: #c5cfaf; }
  h1 { margin: 0; color: #cadba7; font: bold clamp(22px, 4vw, 34px)/1 'Google Sans Code', monospace; text-transform: uppercase; letter-spacing: .08em; }
  header span { font-size: 14px; }
  section { border: 2px solid #506458; background: #1b2c29; }
  .objective { padding: 13px clamp(12px, 3vw, 24px); border-bottom: 2px solid #354a40; }
  h2 { margin: 0; font-size: clamp(14px, 2.3vw, 19px); }
  .objective span { font: 15px 'Google Sans Code', monospace; color: #ffce80; white-space: nowrap; }
  .yard { position: relative; }
  canvas { display: block; width: 100%; height: auto; image-rendering: pixelated; }
  .buffer { position: absolute; left: 77%; bottom: 43%; transform: translateX(-50%); width: max-content; min-width: clamp(116px, 24%, 210px); background: #080c0b; color: #ecedda; border: 2px solid #778976; font: clamp(16px, 2.8vw, 24px)/1.15 'D2Coding', monospace; }
  .crit { position: absolute; left: 77%; bottom: 20%; transform: translateX(-50%) rotate(-8deg); color: #ffce80; text-shadow: 2px 2px #262919; font: 800 clamp(18px, 4vw, 38px)/1 'Google Sans Code', monospace; }
  .buffer::after { content: ''; position: absolute; left: calc(50% - 5px); bottom: -7px; border: 5px solid transparent; border-top: 5px solid #778976; border-bottom: 0; }
  .line { padding: 5px 8px 0; white-space: pre; }
  .choices { display: flex; }
  .buffer.predicting { left: 50%; }
  .choices button { display: inline-block; min-width: 0; width: clamp(18px, 4vw, 32px); height: 44px; padding: 0; border: 0; font: inherit; color: inherit; background: transparent; }
  .choices button.cursor { background: #ecedda; color: #080c0b; }
  .choices button:hover, .choices button:focus-visible { outline: 2px solid #ffce80; z-index: 1; }
  .unsure { margin: 0 auto; font: inherit; }
  .results { margin-top: 1rem; padding: 1rem; }
  .results p { margin: .5rem 0 0; }
  .cursor { color: #080c0b; background: #ecedda; animation: blink 1.25s step-end infinite; }
  @keyframes blink { 65% { color: #ecedda; background: transparent; } }
  @media (prefers-reduced-motion: reduce) { .cursor { animation: none; } }
  .target { border-bottom: 2px solid #ffce80; }
  .empty { padding: 0 8px; color: #899bb8; }
  .modeline { background: #36433d; padding: 2px 6px; font-size: 12px; }
  footer { padding: 14px 12px 20px; text-align: center; border-top: 2px solid #506458; }
  .keys:has(+ :global([aria-keyshortcuts])) { margin-bottom: 12px; }
  .dodge { margin: 10px auto 0; background: #ffce80; color: #202e2e; }
  p { margin: 0 0 12px; font-size: 15px; }
  .keys { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; }
  button { display: grid; place-items: center; min-width: 44px; height: 44px; border: 2px solid #80917b; border-bottom-width: 5px; background: #34473e; color: inherit; font: 20px 'D2Coding', monospace; cursor: pointer; }
  button:disabled { cursor: default; }
  button:focus-visible { outline: 2px solid #ffce80; outline-offset: 2px; }
  .done { transform: translateY(2px); border-bottom-width: 2px; background: #21352c; }
  .current { color: #18251d; background: #c3db99; }
  @media (prefers-reduced-motion: no-preference) {
    .shake { animation: shake .22s ease-out; }
    @keyframes shake { 25%, 75% { transform: translateX(-3px); } 50% { transform: translateX(3px); } }
  }
</style>
