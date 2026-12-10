<script lang="ts">
  import { untrack } from 'svelte';
  import SmithyContract from './SmithyContract.svelte';
  import ChapterReview from './ChapterReview.svelte';
  import Campaign from './Campaign.svelte';
  import { chapters, furthest, later, progressKey, readProgress, type Chapter, type Progress } from './campaignProgress';

  const trial = new URLSearchParams(window.location.search).get('playtest');
  const playtest = trial !== null;
  const openLineTrial = trial === 'open-lines' ? 'first-day' :
    trial === 'open-lines-followup' ? 'next-day' : undefined;
  const names = ['조준', '편집', '범위', '복사', '검색', '성문'];
  let progress = $state<Progress>(playtest ? { cleared: 0, checkpoint: 0 } : readProgress());
  let current = $state<Chapter>(untrack(() => openLineTrial ? 2 : furthest(progress)));
  let entry = $state(untrack(() => progress.cleared < current ? progress.checkpoint : 0));
  let visit = $state(0);
  let smithyOpen = $state(false);
  let review = $state<Chapter>();
  let notice = $state('');

  function save(value: Progress) {
    if (playtest) return;
    progress = later(later(progress, readProgress()), value);
    try { localStorage.setItem(progressKey, JSON.stringify(progress)); } catch { /* Keep playing in memory. */ }
  }

  function travel(chapter: Chapter) {
    if (chapter > furthest(progress)) return;
    review = undefined;
    notice = '';
    current = chapter;
    entry = chapter > progress.cleared ? progress.checkpoint : 0;
    visit++;
  }

  function sync(event: StorageEvent) {
    if (!playtest && event.key === progressKey) progress = later(progress, readProgress());
  }
</script>

<svelte:window onstorage={sync} />
{#key visit}
  <Campaign start={current} checkpoint={entry} {playtest} {openLineTrial} paused={review !== undefined || smithyOpen} onnavigate={travel}
    onclear={() => save({ cleared: current, checkpoint: 0 })}
    oncheckpoint={(checkpoint) => {
      if (current === progress.cleared + 1) save({ cleared: progress.cleared, checkpoint });
    }}>
    {#snippet map()}
      {#if openLineTrial}
        <a class="campaign-link" href={window.location.pathname}>캠페인으로 돌아가기</a>
      {:else if !playtest}
        <nav aria-label="수련 미니맵">
          <ol>
            {#each chapters as chapter}
              {@const cleared = chapter <= progress.cleared}
              {@const locked = chapter > furthest(progress)}
              <li><button disabled={locked || (chapter === current && !cleared)}
                class:cleared aria-current={chapter === current ? 'step' : undefined}
                aria-label={`제${chapter}장 ${names[chapter - 1]} · ${cleared ? '클리어 · 다시 수련' : locked ? '잠김' : '도전 중'}`}
                aria-haspopup={cleared ? 'dialog' : undefined}
                onclick={() => {
                  notice = '';
                  if (cleared) review = chapter;
                  else travel(chapter);
                }}>
                <span>{chapter} · {names[chapter - 1]}</span>
                <small>{chapter === current ? '현 위치' : cleared ? '복습' : locked ? '잠김' : '이어하기'}{cleared ? ' ✓' : ''}</small>
              </button></li>
            {/each}
          </ol>
          {#if progress.cleared === chapters.length}
            <button class="smithy-link" aria-haspopup="dialog" onclick={() => smithyOpen = true}>대장간 의뢰</button>
          {/if}
        </nav>
        <div class="review-status" role="status">{notice}</div>
      {/if}
    {/snippet}
  </Campaign>
{/key}
{#if smithyOpen}
  <SmithyContract onreturn={() => smithyOpen = false} />
{:else if review !== undefined}
  <ChapterReview chapter={review} name={names[review - 1]} onreplay={travel} onreturn={(completed) => {
    if (completed) notice = `제${review}장 석판 복습 완료`;
    review = undefined;
  }} />
{/if}

<style>
  .review-status:not(:empty) { margin-bottom: 12px; color: #c3db99; }
  .campaign-link { display: inline-block; color: #ffce80; margin-bottom: 12px; }
  .smithy-link { width: auto; margin: 8px 0 0 auto; padding-inline: 12px; border-color: #b39a70; }
  nav { margin: 0 0 14px; }
  ol { display: grid; grid-template-columns: repeat(6, 1fr); list-style: none; gap: 5px; padding: 0; margin: 0; }
  li { position: relative; min-width: 0; }
  li + li::before { content: ''; position: absolute; top: 50%; left: -5px; width: 5px; height: 3px; background: #687a6b; }
  button { width: 100%; min-height: 44px; display: grid; place-content: center; padding: 3px;
    border: 2px solid #768570; background: #273833; color: #e9e9cf; font: inherit; cursor: pointer; }
  button:disabled { color: #a3afa0; border-color: #45594d; cursor: default; }
  button.cleared { border-bottom: 4px solid #9bb285; }
  button[aria-current] { color: #ffce80; border-color: #ffce80; }
  button:focus-visible { outline: 2px solid #ffce80; outline-offset: 2px; }
  small { font-size: 11px; }
  @media (max-width: 520px) { ol { grid-template-columns: repeat(3, 1fr); } li:nth-child(4)::before { display: none; } }
</style>
