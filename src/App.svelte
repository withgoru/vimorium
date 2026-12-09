<script lang="ts">
  import { drawTrainingYard } from './trainingYard';
  import { moveWord } from './vim/wordMotion';

  import { encounters, type CombatPhase, type SweepState } from './wordArmor';
  import { prefersReducedMotion } from 'svelte/motion';

  let encounterIndex = $state(0);
  let encounter = $derived(encounters[encounterIndex]);
  let canvas: HTMLCanvasElement;
  let column = $state(encounters[0].startColumn);
  let completed = $state(0);
  let mistakes = $state(0);
  let phase = $state<CombatPhase>('aim');
  let sweep = $state<SweepState>('idle');
  let waitingForDodge = $derived(sweep === 'warning' || sweep === 'hit');
  let progress = $state(0);
  let next = $derived(phase === 'aim' ? encounter.steps.at(completed) : undefined);

  $effect(() => drawTrainingYard(canvas, encounterIndex, completed, phase, progress, sweep));

  // The first dummy teaches a head-height sweep. A hit retries the dodge
  // where it happened, so the player can still see the pending Vim motion.
  $effect(() => {
    const state = sweep;
    if (state === 'idle') return;
    const delay = { warning: 2000, dodged: 550, hit: 650 }[state];
    const timer = window.setTimeout(() => {
      if (state === 'warning') sweep = 'hit';
      if (state === 'hit') sweep = 'warning';
      if (state === 'dodged') sweep = 'idle';
    }, delay);
    return () => clearTimeout(timer);
  });

  function dodge() {
    if (sweep === 'warning') sweep = 'dodged';
  }

  $effect(() => {
    const activePhase = phase;
    if (activePhase !== 'strike' && activePhase !== 'advance') return;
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
        column = encounters[encounterIndex].startColumn;
        completed = 0;
        phase = 'aim';
      } else {
        phase = encounterIndex + 1 < encounters.length ? 'advance' : 'complete';
      }
    }
    return () => cancelAnimationFrame(frame);
  });

  function enterKey(key: string) {
    if (!next || waitingForDodge) return;
    if (key !== next.key) {
      mistakes++;
      return;
    }
    const landing = moveWord(encounter.inscription, column, next.key);
    if (landing !== next.column) return;
    column = landing;
    completed++;
    mistakes = 0;
    if (encounterIndex === 0 && completed === 1) sweep = 'warning';
    if (completed === encounter.steps.length) {
      sweep = 'idle';
      phase = 'strike';
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (next && event.key.startsWith('Arrow')) {
      event.preventDefault();
      if (event.key === 'ArrowDown' && !event.repeat) dodge();
      return;
    }
    if (event.repeat) return;
    // Leave navigation and native button activation (Enter/Space) to the browser.
    if (!next || event.key.length !== 1 || event.key === ' ') return;
    event.preventDefault();
    enterKey(event.key);
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<main>
  <header>
    <h1>Vimorium</h1>
    <span>제1장 · 검 끝을 놓는 법</span>
  </header>
  <section aria-labelledby="mission">
    <div class="objective">
      <h2 id="mission">갑옷의 잠금쇠 세 개를 풀어라</h2>
      <span aria-label={`해제한 잠금쇠 ${completed}개, 총 ${encounter.steps.length}개`}>{completed} / {encounter.steps.length}</span>
    </div>
    <div class="yard">
      <canvas bind:this={canvas} width="320" height="144"
        aria-label="대나무 수련장에서 검사가 목각 인형을 겨눈다."></canvas>
      {#if phase !== 'advance'}
      <div class="buffer" role="group" aria-label="목각 인형의 Vim 편집창">
        <div class="line">{#each encounter.inscription as letter, i}<span class:cursor={i + 1 === column} class:target={i + 1 === next?.column}>{letter}</span>{/each}</div>
        <div class="empty" aria-hidden="true">~</div>
        <div class="modeline"><span>NORMAL</span><span>1,{column}</span></div>
      </div>
      {/if}
      {#if phase === 'strike'}<b class="crit">CRIT!</b>{/if}
    </div>
    <footer>
      <p aria-live="polite">
        {#if sweep === 'warning'}
          인형이 머리 높이로 휘두른다! ↓로 숙여
        {:else if sweep === 'hit'}
          피격! 같은 위치에서 다시 피할 수 있어.
        {:else if next}
          {#if sweep === 'dodged'}회피 성공 · {/if}
          {#if mistakes}다시 시도 · {/if}{next.hint} <strong>{encounter.inscription[next.column - 1]}</strong>를 겨눠
        {:else if phase === 'strike'}
          결정타! 갑옷이 갈라졌다.
        {:else if phase === 'advance'}
          다음 인형으로 전진 중…
        {:else}
          두 인형 격파 · 단어 갑옷 수련 완료!
        {/if}
      </p>
      <div class="keys" role="group" aria-label="수련 키 순서">
        {#each encounter.steps as step, index}
          <button type="button" class:current={index === completed} class:done={index < completed}
            aria-current={index === completed ? 'step' : undefined}
            disabled={!next || waitingForDodge} onclick={() => enterKey(step.key)}>
            {#key index === completed ? mistakes : 0}<span class:shake={index === completed && mistakes > 0}>{step.key}</span>{/key}
          </button>
        {/each}
      </div>
      {#if sweep === 'warning'}
        <button class="dodge" type="button" aria-label="아래로 회피" onclick={dodge}>↓ 회피</button>
      {/if}
    </footer>
  </section>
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
  .cursor { color: #080c0b; background: #ecedda; animation: blink 1.25s step-end infinite; }
  @keyframes blink { 65% { color: #ecedda; background: transparent; } }
  @media (prefers-reduced-motion: reduce) { .cursor { animation: none; } }
  .target { border-bottom: 2px solid #ffce80; }
  .empty { padding: 0 8px; color: #899bb8; }
  .modeline { background: #36433d; padding: 2px 6px; font-size: 12px; }
  footer { padding: 14px 12px 20px; text-align: center; border-top: 2px solid #506458; }
  .dodge { margin: 10px auto 0; background: #ffce80; color: #202e2e; }
  p { margin: 0 0 12px; font-size: 15px; }
  .keys { display: flex; gap: 8px; justify-content: center; }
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
