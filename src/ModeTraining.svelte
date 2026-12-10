<script lang="ts">
  import { campaignPause } from './campaignPause';
  import { untrack } from 'svelte';
  import AdvanceButton from './AdvanceButton.svelte';
  import { freshSlate, pressKey } from './vim/slate';
  import ProblemHelp from './ProblemHelp.svelte';
  import { lessonHelp, lessons, metGoal } from './modeLessons';

  const paused = campaignPause();
  let { onward, startIndex = 0, course = lessons, onclear, oncheckpoint }: {
    onward: () => void; startIndex?: number; course?: typeof lessons; onclear: () => void; oncheckpoint?: (n: number) => void;
  } = $props();

  let index = $state(untrack(() => startIndex < course.length ? startIndex : 0));
  let lesson = $derived(course[index]);
  let slate = $state(freshSlate());
  let solved = $state(false);
  let helpOpen = $state(false);
  const practiceKeys = [':', 'i', 'q', 'v', 'w', 'Enter', 'Escape'];
  const label = (key: string) => key === 'Escape' ? 'Esc' : key;

  function input(key: string) {
    if (solved) return;
    const before = slate;
    slate = pressKey(before, key);
    solved = metGoal(lesson.goal, before, slate, key);
    if (solved && index === course.length - 1) onclear();
  }

  function openSlate(next: number) {
    index = next;
    oncheckpoint?.(next);
    slate = freshSlate();
    solved = false;
  }

  function keydown(event: KeyboardEvent) {
    if (paused() || helpOpen || solved || event.defaultPrevented || event.isComposing || event.repeat ||
      event.metaKey || event.altKey || event.ctrlKey) return;
    const key = event.key;
    if (event.target instanceof HTMLButtonElement && (key === 'Enter' || key === ' ')) return;
    if (key.length !== 1 && !['Enter', 'Escape', 'Backspace'].includes(key)) return;
    if (event.target instanceof HTMLButtonElement) event.target.blur();
    event.preventDefault();
    input(key);
  }
</script>

<svelte:window onkeydown={keydown} />

<section class="training" aria-label="네 가지 자세 수련">
  <header>
    <h2>{lesson.prompt}</h2>
    <span>{index + 1} / {course.length}</span>
  </header>
  <div class="yard">
    <div class="slate" role="group" aria-label="수련 석판">
      {#if slate.closed}
        <div class="closed">석판 닫힘</div>
      {:else}
        <div class="line">{#each slate.text as letter, i}<span
          class:cursor={slate.mode !== 'COMMAND' && slate.column === i + 1}
          class:insert={slate.mode === 'INSERT'}
          class:selected={slate.anchor !== null && i + 1 >= Math.min(slate.anchor, slate.column) && i + 1 <= Math.max(slate.anchor, slate.column)}
        >{letter}</span>{/each}{#if slate.mode === 'INSERT' && slate.column > slate.text.length}<span class="cursor insert"> </span>{/if}</div>
        <div class="command">{#if slate.mode === 'COMMAND'}:{slate.command}<span class="caret"></span>{:else}~{/if}</div>
        <div class="modeline"><span>{slate.mode}</span><span>1,{slate.column}</span></div>
      {/if}
    </div>
    <p class="saved">보관함 <code>{slate.saved}</code></p>
  </div>
  <footer>
    <p class="feedback" aria-live="polite">
      {slate.message}
      {#if solved}{index === course.length - 1 ? '네 가지 자세 수련 완료!' : '수련 성공!'}{/if}
    </p>
    {#if solved}
      {#if index < course.length - 1}
        <AdvanceButton label="다음 석판" onclick={() => openSlate(index + 1)} />
      {:else}
        <AdvanceButton label="제2장 시작" onclick={onward} />
        <button type="button" onclick={() => openSlate(0)}>다시 수련하기</button>
      {/if}
    {:else}
      <ProblemHelp bind:open={helpOpen} hint={lessonHelp[lesson.goal].hint}
        answer={lessonHelp[lesson.goal].answer} origin="석판을 처음 열었을 때부터 누를 순서 · 다시 시작하려면 석판 초기화" />
      <div class="keys" role="group" aria-label={lesson.guide ? '시범 키 순서' : '수련 키'}>
        {#each lesson.guide ?? practiceKeys as key}
          <button type="button" disabled={slate.closed} onclick={(event) => {
            input(key);
            if (event.detail > 0) event.currentTarget.blur();
          }}>{label(key)}</button>
        {/each}
      </div>
      <button class="reset" type="button" onclick={() => openSlate(index)}>석판 초기화</button>
    {/if}
  </footer>
</section>

<style>
  .training { border: 2px solid #506458; background: #1b2c29; }
  header, .modeline { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  header { padding: 14px 18px; border-bottom: 2px solid #506458; }
  h2 { margin: 0; font-size: clamp(16px, 2.5vw, 21px); }
  header span { white-space: nowrap; color: #ffce80; }
  .yard { padding: clamp(24px, 7vw, 70px) 16px; background: repeating-linear-gradient(0deg, #455a4d 0 4px, #344a40 4px 7px, #405549 7px 32px); }
  .slate { max-width: 21em; margin: auto; color: #ecedda; background: #080c0b; border: 5px solid #8d9a7d; box-shadow: 4px 5px #24332d; font: clamp(18px, 4vw, 26px)/1.4 'D2Coding', monospace; }
  .line, .command, .closed { padding: 6px 12px; }
  .line, .command { white-space: pre-wrap; overflow-wrap: anywhere; }
  .modeline { background: #36433d; padding: 3px 8px; font-size: 14px; }
  .command { color: #a4b4b8; }
  .cursor, .caret { background: #ecedda; color: #080c0b; }
  .caret { display: inline-block; width: .55em; height: 1em; vertical-align: text-bottom; }
  .cursor.insert { background: transparent; color: inherit; box-shadow: inset 2px 0 #ffce80; }
  .selected { border-bottom: 3px solid #ffce80; background: #4c5142; }
  .selected.cursor { background: #ecedda; }
  @media (prefers-reduced-motion: no-preference) {
    .cursor:not(.insert), .caret { animation: blink 1.25s step-end infinite; }
    @keyframes blink { 65% { background: transparent; color: #ecedda; } }
  }
  .saved { color: #eef1d3; text-align: center; }
  code { font-family: 'D2Coding', monospace; }
  footer { padding: 12px 16px 20px; text-align: center; }
  .feedback { margin: 0; }
  .feedback:not(:empty) { margin-bottom: 8px; }
  .keys { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  button { min-width: 44px; min-height: 44px; padding: 0 10px; border: 2px solid #82937b; border-bottom-width: 5px; background: #34473e; color: inherit; font: inherit; cursor: pointer; }
  .keys button { font: 18px 'D2Coding', monospace; }
  button:focus-visible { outline: 2px solid #ffce80; outline-offset: 2px; }
  .reset { margin-top: 10px; min-height: 36px; border: 0; text-decoration: underline; background: transparent; }
</style>
