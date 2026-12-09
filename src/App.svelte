<script lang="ts">
  import { onMount } from 'svelte';
  import { drawTrainingYard } from './trainingYard';

  let canvas: HTMLCanvasElement;
  onMount(() => drawTrainingYard(canvas));
</script>

<main>
  <header>
    <h1>Vimorium</h1>
    <span>제1장 · 검 끝을 놓는 법</span>
  </header>
  <section aria-labelledby="mission">
    <div class="objective">
      <h2 id="mission">갑옷의 잠금쇠 세 개를 풀어라</h2>
      <span aria-label="해제한 잠금쇠 0개, 총 3개">0 / 3</span>
    </div>
    <div class="yard">
      <canvas bind:this={canvas} width="320" height="144"
        aria-label="대나무 수련장에서 검사가 잠금쇠 세 개를 찬 목각 인형을 겨눈다."></canvas>
      <div class="buffer" role="group" aria-label="목각 인형의 Vim 편집창">
        <div class="line"><span class="cursor">i</span>ron <span class="target">f</span>ang</div>
        <div class="empty" aria-hidden="true">~</div>
        <div class="modeline"><span>NORMAL</span><span>1,1</span></div>
      </div>
    </div>
    <footer>
      <p>다음 단어의 첫 글자 <strong>f</strong>를 겨눠</p>
      <div class="keys" role="group" aria-label="수련 키 순서">
        {#each ['w', 'b', 'e'] as key, index}
          <kbd class:current={index === 0}>{key}</kbd>
        {/each}
      </div>
    </footer>
  </section>
</main>

<style>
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
  h1 { margin: 0; color: #cadba7; font: bold clamp(22px, 4vw, 34px)/1 monospace; text-transform: uppercase; letter-spacing: .08em; }
  header span { font-size: 14px; }
  section { border: 2px solid #506458; background: #1b2c29; }
  .objective { padding: 13px clamp(12px, 3vw, 24px); border-bottom: 2px solid #354a40; }
  h2 { margin: 0; font-size: clamp(14px, 2.3vw, 19px); }
  .objective span { font: 15px monospace; color: #ffce80; white-space: nowrap; }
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
  kbd { display: grid; place-items: center; min-width: 43px; height: 40px; border: 2px solid #80917b; border-bottom-width: 5px; background: #34473e; font: 20px 'D2Coding', monospace; }
  .current { color: #18251d; background: #c3db99; }
</style>
