<script lang="ts">
  import { drawTrainingYard } from './trainingYard';
  import { moveWord } from './vim/wordMotion';

  const inscription = 'iron fang';
  const steps = [
    { key: 'w', hint: '다음 단어의 첫 글자' },
    { key: 'b', hint: '앞 단어의 첫 글자' },
    { key: 'e', hint: '현재 단어의 끝 글자' },
  ] as const;
  let canvas: HTMLCanvasElement;
  let column = $state(1);
  let completed = $state(0);
  let mistakes = $state(0);
  let next = $derived(steps.at(completed));
  let target = $derived(next && moveWord(inscription, column, next.key));

  $effect(() => drawTrainingYard(canvas, completed));

  function enterKey(key: string) {
    if (!next) return;
    if (key !== next.key) {
      mistakes++;
      return;
    }
    column = moveWord(inscription, column, next.key);
    completed++;
    mistakes = 0;
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.repeat) return;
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
      <span aria-label={`해제한 잠금쇠 ${completed}개, 총 ${steps.length}개`}>{completed} / {steps.length}</span>
    </div>
    <div class="yard">
      <canvas bind:this={canvas} width="320" height="144"
        aria-label="대나무 수련장에서 검사가 목각 인형을 겨눈다."></canvas>
      <div class="buffer" role="group" aria-label="목각 인형의 Vim 편집창">
        <div class="line">{#each inscription as letter, i}<span class:cursor={i + 1 === column} class:target={i + 1 === target}>{letter}</span>{/each}</div>
        <div class="empty" aria-hidden="true">~</div>
        <div class="modeline"><span>NORMAL</span><span>1,{column}</span></div>
      </div>
    </div>
    <footer>
      <p aria-live="polite">
        {#if next && target}
          {#if mistakes}다시 시도 · {/if}{next.hint} <strong>{inscription[target - 1]}</strong>를 겨눠
        {:else}
          잠금쇠 세 개를 모두 풀었다!
        {/if}
      </p>
      <div class="keys" role="group" aria-label="수련 키 순서">
        {#each steps as step, index}
          <button type="button" class:current={index === completed} class:done={index < completed}
            aria-current={index === completed ? 'step' : undefined}
            disabled={!next} onclick={() => enterKey(step.key)}>
            {#key index === completed ? mistakes : 0}<span class:shake={index === completed && mistakes > 0}>{step.key}</span>{/key}
          </button>
        {/each}
      </div>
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
  .buffer { position: absolute; left: 77%; bottom: 43%; transform: translateX(-50%); width: clamp(116px, 24%, 210px); background: #080c0b; color: #ecedda; border: 2px solid #778976; font: clamp(16px, 2.8vw, 24px)/1.15 'D2Coding', monospace; }
  .buffer::after { content: ''; position: absolute; left: calc(50% - 5px); bottom: -7px; border: 5px solid transparent; border-top: 5px solid #778976; border-bottom: 0; }
  .line { padding: 5px 8px 0; white-space: pre; }
  .cursor { color: #080c0b; background: #ecedda; animation: blink 1.25s step-end infinite; }
  @keyframes blink { 65% { color: #ecedda; background: transparent; } }
  @media (prefers-reduced-motion: reduce) { .cursor { animation: none; } }
  .target { border-bottom: 2px solid #ffce80; }
  .empty { padding: 0 8px; color: #899bb8; }
  .modeline { background: #36433d; padding: 2px 6px; font-size: 12px; }
  footer { padding: 14px 12px 20px; text-align: center; border-top: 2px solid #506458; }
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
