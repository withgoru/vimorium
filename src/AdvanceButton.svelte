<script lang="ts">
  import { campaignPause } from './campaignPause';
  const paused = campaignPause();
  let { label, onclick, shortcut = true }: { label: string; onclick: () => void; shortcut?: boolean } = $props();
  let button: HTMLButtonElement;

  function keydown(event: KeyboardEvent) {
    if (paused() || !shortcut || event.key !== 'Enter' || event.defaultPrevented || event.isComposing ||
        event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    // Tab or assistive technology can focus a different action, such as replay.
    if (event.target !== button && event.target !== button.closest('main') && event.target !== document.body &&
        event.target !== document.documentElement && event.target !== window) return;
    event.preventDefault();
    if (!event.repeat) button.click();
  }
</script>

<svelte:window onkeydown={keydown} />
<button type="button" bind:this={button} {onclick} aria-keyshortcuts={shortcut ? 'Enter' : undefined}>
  {label}{#if shortcut} <kbd aria-hidden="true">Enter</kbd>{/if}
</button>

<style>
  button { display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    min-height: 44px; padding: 0 12px; border: 2px solid #82937b; border-bottom-width: 5px;
    background: #34473e; color: inherit; font: inherit; cursor: pointer; }
  button:focus-visible { outline: 2px solid #ffce80; outline-offset: 2px; }
  kbd { border: 1px solid #82937b; border-radius: 2px; padding: 1px 4px; font: 13px 'D2Coding', monospace; }
</style>
