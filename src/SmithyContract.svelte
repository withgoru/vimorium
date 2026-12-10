<script lang="ts">
  import { onMount } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import ProblemHelp from './ProblemHelp.svelte';
  import { newEquipmentFile, readyToDeliver, smithySolutions } from './smithyContract';
  import { editInscription } from './vim/inscription';
  import { comparePosition } from './vim/register';

  let { onreturn }: { onreturn: () => void } = $props();
  let dialog: HTMLDialogElement;
  let editor: HTMLDivElement;
  let file = $state(newEquipmentFile());
  let delivered = $state(false);
  let feedback = $state('');
  let helpOpen = $state(false);
  let keypad = $state(false);

  let solution = $state<(typeof smithySolutions)[number]>();
  let example = $state(newEquipmentFile());
  let step = $state(0);
  let playing = $state(false);
  let shown = $derived(solution ? example : file);
  let keys = $derived(file.mode === 'INSERT' || file.mode === 'SEARCH'
    ? [...'inorstu', 'Backspace', 'Enter', 'Escape'] : [...'/nhjkl$bcwi.u', 'Escape']);
  const label = (key: string) => key === 'Escape' ? 'Esc' : key;

  onMount(() => {
    dialog.showModal();
    editor.focus();
  });

  function input(key: string) {
    feedback = '';
    file = editInscription(file, key);
    editor.focus();
  }

  function keydown(event: KeyboardEvent) {
    if (helpOpen || delivered || event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target instanceof HTMLButtonElement && (event.key === 'Enter' || event.key === ' ')) return;
    if (event.key.length !== 1 && !['Escape', 'Enter', 'Backspace'].includes(event.key)) return;
    event.preventDefault();
    input(event.key);
  }

  function selected(row: number, column: number) {
    if (!shown.anchor) return false;
    const cell = { row, column };
    const a = comparePosition(shown.anchor, cell), b = comparePosition(shown.cursor, cell);
    return (a <= 0 && b >= 0) || (a >= 0 && b <= 0);
  }

  function deliver() {
    if (readyToDeliver(file)) {
      delivered = true;
      feedback = '납품 완료 · 검과 방패의 재료가 iron으로 바뀌었다.';
    } else {
      feedback = file.mode !== 'NORMAL' || file.pending ? 'Esc로 일반 모드에 돌아온 뒤 납품해.' :
        '납품 보류 · 두 element 값과 나머지 줄의 내용, 들여쓰기를 확인해.';
      editor.focus();
    }
  }

  function replay(next: (typeof smithySolutions)[number]) {
    solution = next;
    example = newEquipmentFile();
    step = 0;
    playing = !prefersReducedMotion.current;
  }

  function nextKey() {
    if (!solution || step >= solution.keys.length) return;
    example = editInscription(example, solution.keys[step]);
    step++;
    if (step === solution.keys.length) playing = false;
  }

  $effect(() => {
    if (!playing || !solution || step >= solution.keys.length) return;
    const timer = window.setTimeout(nextKey, 360);
    return () => clearTimeout(timer);
  });

  function showDelivery() {
    playing = false;
    solution = undefined;
  }

  function leave() {
    dialog.close();
    onreturn();
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
  }
</script>

<svelte:window onkeydown={keydown} />
<dialog bind:this={dialog} aria-labelledby="smithy-title" oncancel={(event) => {
  event.preventDefault();
  if (delivered) leave();
}}>
  <h2 id="smithy-title">대장간 의뢰 · 장비 재료 교체</h2>
  <p>“검과 방패의 <code>element</code> 값을 둘 다 <code>rust</code>에서 <code>iron</code>으로 고쳐 줘. 수치와 들여쓰기는 그대로 부탁해.”</p>
  <div class="editor" role="group" aria-label="장비 설정 편집창" tabindex="-1" bind:this={editor}>
    <div class="filebar">equipment.yml <span>{solution ? '풀이 재생' : delivered ? '납품본' : '편집 중'}</span></div>
    <div class="lines">
      {#each shown.lines as line, r}
        <div class="row"><span class="number" aria-hidden="true">{r + 1}</span><code>{#each line as letter, c}<span
          class:cursor={shown.cursor.row === r + 1 && shown.cursor.column === c + 1}
          class:insert={shown.mode === 'INSERT'} class:selected={selected(r + 1, c + 1)}>{letter}</span>{/each}{#if shown.cursor.row === r + 1 && shown.cursor.column > line.length}<span class="cursor" class:insert={shown.mode === 'INSERT'}> </span>{/if}</code></div>
      {/each}
    </div>
    <div class="mode"><span>{shown.mode === 'SEARCH' ? '/' + shown.query + '▏' : shown.mode}{shown.pending ? ' · ' + shown.pending : ''}</span><span>{shown.cursor.row},{shown.cursor.column}</span></div>
  </div>
  <p class="feedback" role="status">{feedback || shown.message}</p>
  {#if !delivered}
    <ProblemHelp bind:open={helpOpen} hint="rust를 검색하고 단어 안쪽을 iron으로 바꿔. 다음 일치에서 방금 한 변경을 반복할 수 있어."
      answer={smithySolutions[0].keys} origin="원본에서 시작하는 검색 풀이" />
    <button aria-expanded={keypad} onclick={() => keypad = !keypad}>입력 키패드</button>
    {#if keypad}
      <div class="keys" role="group" aria-label="편집 입력 키">
        {#each keys as key}<button onclick={() => input(key)}>{label(key)}</button>{/each}
      </div>
    {/if}
    <button class="primary" onclick={deliver}>납품하기</button>
    <button onclick={() => { file = newEquipmentFile(); feedback = ''; editor.focus(); }}>원본으로 초기화</button>
  {:else}
    <div class="choices" role="group" aria-label="다른 풀이 보기">
      {#each smithySolutions as route}<button onclick={() => replay(route)}>{route.name} 재생</button>{/each}
    </div>
    {#if solution}
      <div class="playback">
        <p>{solution.name} · {step} / {solution.keys.length} <kbd>{step ? label(solution.keys[step - 1]) : '시작'}</kbd></p>
        <button disabled={step === solution.keys.length} onclick={() => playing = !playing}>{playing ? '일시정지' : '자동 재생'}</button>
        <button disabled={step === solution.keys.length} onclick={() => { playing = false; nextKey(); }}>다음 키</button>
        <button onclick={showDelivery}>내 납품본 보기</button>
      </div>
    {/if}
  {/if}
  <button class="back" onclick={leave}>캠페인으로 돌아가기</button>
</dialog>

<style>
  dialog { width: min(92vw, 38rem); max-height: 90vh; overflow: auto; padding: clamp(14px, 3vw, 24px);
    border: 3px solid #9b8d72; background: #232e28; color: #ecedda; }
  dialog::backdrop { background: rgb(8 12 11 / 78%); }
  h2 { margin: 0 0 10px; font-size: 21px; }
  p { margin: 8px 0 14px; }
  code, .editor, .keys, kbd { font-family: 'D2Coding', monospace; }
  .editor { border: 2px solid #82937b; background: #0b100e; }
  .editor:focus { outline: none; }
  .filebar, .mode { display: flex; align-items: center; justify-content: space-between; padding: 4px 8px; background: #38453c; }
  .mode, .filebar span { font-size: 13px; }
  .lines { overflow: auto; max-height: 38vh; padding: 8px 0; }
  .row { display: flex; min-width: max-content; line-height: 1.4; }
  .row code { white-space: pre; padding-right: 8px; }
  .number { min-width: 3ch; margin-right: 1ch; text-align: right; color: #9aa996; }
  .cursor { color: #0b100e; background: #ecedda; }
  .selected { text-decoration: underline; background: #45604c; }
  .cursor.insert { color: inherit; background: transparent; box-shadow: inset 2px 0 #ffce80; }
  @media (prefers-reduced-motion: no-preference) {
    .cursor:not(.insert) { animation: blink 1.25s step-end infinite; }
    @keyframes blink { 65% { color: inherit; background: transparent; } }
  }
  .feedback:empty { margin: 8px 0; }
  button, kbd { border: 2px solid #82937b; background: #34473e; color: inherit; }
  button { min-height: 44px; margin: 2px 2px 2px 0; padding: 3px 9px; font: inherit; cursor: pointer; }
  button:focus-visible { outline: 2px solid #ffce80; outline-offset: 2px; }
  button:disabled { opacity: .55; }
  .primary { background: #c3db99; color: #18251d; }
  .back { display: block; margin-top: 12px; background: transparent; }
  .keys { display: flex; flex-wrap: wrap; gap: 3px; margin: 6px 0; }
  .keys button { min-width: 40px; }
  .playback { margin-top: 10px; }
  kbd { padding: 2px 5px; color: #ffce80; }
</style>
