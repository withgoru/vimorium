<script lang="ts">
  import { onMount, tick } from 'svelte';
  import type { Chapter } from './campaignProgress';
  import ModeTraining from './ModeTraining.svelte';
  import RepairTraining from './RepairTraining.svelte';
  import { lessons } from './modeLessons';
  import { chapterSlates, openLineDemo } from './chapterSlates';

  let { chapter, name, onreturn, onreplay }: {
    chapter: Chapter; name: string; onreturn: (completed: boolean) => void; onreplay: (chapter: Chapter) => void;
  } = $props();
  const modeLesson = lessons.find(lesson => lesson.goal === 'select')!;
  let slate = $derived(chapter === 2 ? openLineDemo : chapter === 1 ? undefined : chapterSlates[chapter][0]);
  let studying = $state(false);
  let dialog: HTMLDialogElement;
  let heading: HTMLHeadingElement;
  onMount(() => dialog.showModal());

  async function start() {
    studying = true;
    await tick();
    heading.focus();
  }

  function leave(completed = false) {
    dialog.close();
    onreturn(completed);
    if (studying) document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
  }

  function replay() {
    dialog.close();
    onreplay(chapter);
  }
</script>

<dialog bind:this={dialog} aria-labelledby="review-heading" oncancel={(event) => {
  event.preventDefault();
  if (!studying) leave();
}}>
  <h2 id="review-heading" tabindex="-1" bind:this={heading}>제{chapter}장 · {name} 복습</h2>
  {#if studying}
    {#if chapter === 1}
      <ModeTraining course={[modeLesson]} onclear={() => leave(true)} onward={() => leave(true)} />
    {:else}
      <RepairTraining {chapter} reviewSlate={slate} onclear={() => leave(true)} />
    {/if}
    <button class="back" onclick={() => leave()}>복습 그만하고 돌아가기</button>
  {:else}
    <p>{slate?.prompt ?? modeLesson.prompt}</p>
    <button class="primary" onclick={start}>대표 석판 한 문제</button>
    <button onclick={replay}>장 처음부터</button>
    <button class="back" onclick={() => leave()}>취소</button>
  {/if}
</dialog>

<style>
  dialog { box-sizing: border-box; width: min(92vw, 40rem); max-height: 88vh; overflow: auto;
    padding: clamp(12px, 3vw, 20px); border: 3px solid #839879; background: #182824; color: #ecedda; }
  dialog::backdrop { background: rgb(8 12 11 / 78%); }
  h2 { margin: 0 0 14px; font-size: 20px; }
  h2:focus { outline: 0; }
  p { margin: 0 0 16px; }
  button { min-height: 44px; margin: 2px 4px 2px 0; padding: 4px 10px; border: 2px solid #82937b;
    background: #34473e; color: inherit; font: inherit; cursor: pointer; }
  .primary { background: #c3db99; color: #18251d; }
  .back { background: transparent; }
  button:focus-visible { outline: 2px solid #ffce80; outline-offset: 2px; }
</style>
