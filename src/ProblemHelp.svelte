<script lang="ts">
  import { campaignPause } from './campaignPause';
  const paused = campaignPause();
  let { hint, answer, origin, open = $bindable(false), onview }: {
    hint: string;
    answer: readonly string[];
    origin: string;
    open?: boolean;
    onview?: (level: '힌트' | '정답') => void;
  } = $props();
  let dialog: HTMLDialogElement;
  let revealed = $state(false);

  function show() {
    if (dialog.open) return;
    revealed = false;
    dialog.showModal();
    open = true;
    onview?.('힌트');
  }

  function hide() {
    dialog.close();
    open = false;
  }

  function shortcut(event: KeyboardEvent) {
    if (paused() || event.key !== 'F1' || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    if (!event.repeat) show();
  }
</script>

<svelte:window onkeydown={shortcut} />
<button type="button" class="trigger" onclick={show} aria-haspopup="dialog" aria-keyshortcuts="F1">힌트 보기 <kbd aria-hidden="true">F1</kbd></button>
<dialog bind:this={dialog} aria-label="문제 도움말" oncancel={(event) => { event.preventDefault(); hide(); }}>
  <h2>힌트</h2>
  <p>{hint}</p>
  <button type="button" aria-expanded={revealed} onclick={() => {
    revealed = !revealed;
    if (revealed) onview?.('정답');
  }}>{revealed ? '정답 접기' : '정답 보기'}</button>
  {#if revealed}
    <p>{origin}</p>
    <div class="answer" role="group" aria-label="정답 키 순서">
      {#each answer as key}<kbd>{key === 'Escape' ? 'Esc' : key}</kbd>{/each}
    </div>
  {/if}
  <button type="button" class="close" onclick={hide}>닫기 <kbd aria-hidden="true">Esc</kbd></button>
</dialog>

<style>
  button { min-height: 44px; border: 2px solid #82937b; background: #34473e; padding: 4px 12px; color: inherit; font: inherit; cursor: pointer; }
  .trigger { margin: 4px 0 10px; }
  button:focus-visible { outline: 2px solid #ffce80; outline-offset: 2px; }
  dialog { box-sizing: border-box; width: min(90vw, 27rem); max-height: 85vh; overflow: auto; padding: 20px;
    border: 3px solid #839879; background: #1b2c29; color: #ecedda; text-align: left; }
  dialog::backdrop { background: rgb(8 12 11 / 75%); }
  h2 { margin: 0; font-size: 20px; }
  p { margin: 12px 0; }
  .close { display: block; margin-top: 16px; }
  kbd { font: 14px 'D2Coding', monospace; }
  .answer { display: flex; flex-wrap: wrap; gap: 5px; }
  .answer kbd { min-width: 1.5em; padding: 3px 5px; border: 1px solid #82937b; border-bottom-width: 3px;
    text-align: center; color: #ffce80; background: #121d1d; }
</style>
