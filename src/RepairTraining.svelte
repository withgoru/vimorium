<script lang="ts">
  import { campaignPause } from './campaignPause';
  import AdvanceButton from './AdvanceButton.svelte';
  import { tick, untrack } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { editingChapters, restored, techniqueUsed, type Technique, type Repair } from './repairEncounters';
  import { chapterSlates, openLineDemo } from './chapterSlates';
  import { followupRepairs, type OpenLineTrial } from './openLineTrial';
  import ProblemHelp from './ProblemHelp.svelte';
  import RivetShield from './RivetShield.svelte';
  import { findFangRivet } from './repairEncounters';
  import { comparePosition } from './vim/register';
  import { combatKey, playMacroStep } from './vim/macro';
  import { drawTrainingYard } from './trainingYard';
  import type { SweepState } from './wordArmor';

  const paused = campaignPause();
  let { chapter, onward, openLineTrial, reviewSlate, startIndex = 0, onclear, oncheckpoint }: {
    chapter: keyof typeof editingChapters; onward?: () => void; openLineTrial?: OpenLineTrial; reviewSlate?: Repair; startIndex?: number;
    onclear: () => void; oncheckpoint?: (n: number) => void;
  } = $props();
  let slates = $derived.by(() => {
    if (reviewSlate) return [reviewSlate];
    if (openLineTrial) return openLineTrial === 'first-day' ? [openLineDemo] : [];
    return chapterSlates[chapter];
  });
  let battles = $derived.by(() => {
    if (openLineTrial === 'next-day') return followupRepairs;
    const chapterBattles = editingChapters[chapter].encounters;
    return openLineTrial ? chapterBattles.filter(repair => repair.openLinePractice) : chapterBattles;
  });
  let encounters = $derived(reviewSlate ? slates : [...slates, ...battles]);
  let index = $state(untrack(() => startIndex < encounters.length ? startIndex : 0));
  let isSlate = $derived(index < slates.length);
  let events = $state<string[]>([]);
  function observe(action: string) {
    if (openLineTrial) events.push(`문제 ${index + 1} · ${action}`);
  }

  let sweep = $state<SweepState>('idle');
  let waitingForDodge = $derived(sweep === 'warning' || sweep === 'hit');
  let repair = $derived(encounters[index]);
  let report = $derived([
    openLineTrial === 'first-day' ? '첫날' : '다음 날',
    ...events,
    `현재 문제 ${index + 1} · ${repair.prompt}`,
  ].join('\n'));

  let buffer = $state(untrack(() => encounters[index].start));
  let used = $state<Set<Technique>>(new Set());
  let solved = $derived(restored(repair, buffer, used));
  let hintVisible = $state(untrack(() => !encounters[index].delayHint));
  let canvas = $state<HTMLCanvasElement>();
  let viewport = $state<HTMLDivElement>();
  let locks = $derived(encounters.map(encounter => encounter.start.macro ? encounter.goal.length : 1));
  let opened = $derived(buffer.macro ? repair.goal.filter((line, row) => line === buffer.lines[row]).length : 0);
  let helpOpen = $state(false);
  let solution = $derived.by(() => {
    const keys = [...repair.guide];
    if (repair.sweepAfterDelete) keys.splice(1, 0, '↓');
    if (repair.recordSweep) keys.splice(keys.indexOf('q') + 3, 0, '↓');
    return keys;
  });
  let keypadOpen = $state(false);
  let practiceKeys = $derived(buffer.mode === 'INSERT'
    ? ['m', 'n', 'o', 's', 'u', 'Backspace', 'Escape']
    : ['o', 'O', ...(buffer.history.length ? ['u'] : [])]);
  let playing = $derived(buffer.macro?.phase === 'playing');

  $effect(() => {
    if (solved && index === encounters.length - 1) untrack(onclear);
  });

  let selection = $derived.by(() => {
    if (!buffer.anchor) return null;
    const { anchor, cursor } = buffer;
    return comparePosition(anchor, cursor) <= 0 ? [anchor, cursor] : [cursor, anchor];
  });

  function selected(row: number, column: number) {
    const cell = { row, column };
    return selection && comparePosition(selection[0], cell) <= 0 && comparePosition(cell, selection[1]) <= 0;
  }

  let rivet = $derived(repair.rivetArmor ? findFangRivet(buffer.lines) : undefined);

  // Match the visible buffer to the demonstration so hints recover after undo.
  let guideStep = $derived.by(() => {
    let example = repair.start;
    for (let i = 0; i < repair.guide.length; i++) {
      const sameMacro = example.macro?.phase === buffer.macro?.phase &&
        (example.macro?.keys ?? []).join('\0') === (buffer.macro?.keys ?? []).join('\0');
      if (example.file?.command === buffer.file?.command && sameMacro && example.anchor?.row === buffer.anchor?.row && example.anchor?.column === buffer.anchor?.column &&
          (chapter !== 4 || (example.register?.kind === buffer.register?.kind && example.register?.text === buffer.register?.text)) &&
          example.query === buffer.query &&
          (!example.lastSearch || example.lastSearch === buffer.lastSearch) &&
          (chapter !== 5 || !example.lastChange || (example.lastChange.command === buffer.lastChange?.command &&
            example.lastChange.typed?.join('\n') === buffer.lastChange?.typed?.join('\n'))) &&
          example.pending === buffer.pending && example.mode === buffer.mode && example.cursor.row === buffer.cursor.row &&
          example.cursor.column === buffer.cursor.column && example.lines.length === buffer.lines.length &&
          example.lines.every((line, row) => line === buffer.lines[row])) return i;
      example = combatKey(example, repair.guide[i]);
      while (example.macro?.phase === 'playing') example = playMacroStep(example);
    }
    return -1;
  });

  $effect(() => {
    hintVisible = !repair.rivetArmor && !repair.delayHint;
    if (!repair.delayHint) return;
    const timer = window.setTimeout(() => hintVisible = true, 1100);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    const phase = sweep;
    if (paused() || phase === 'idle' || helpOpen) return;
    const timer = window.setTimeout(() => {
      sweep = phase === 'warning' ? 'hit' : phase === 'hit' ? 'warning' : 'idle';
    }, { warning: 2000, hit: 650, dodged: 550 }[phase]);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    if (paused() || buffer.macro?.phase !== 'playing') return;
    // Expose the next register key before applying it to the live buffer.
    const timer = window.setTimeout(() => buffer = playMacroStep(buffer), prefersReducedMotion.current ? 0 : 220);
    return () => clearTimeout(timer);
  });

  function dodge() {
    if (sweep === 'warning') sweep = 'dodged';
  }

  $effect(() => {
    if (!canvas) return;
    const surface = canvas;
    const encounter = index;
    const boss = repair.boss === '최종보스' ? 'sovereign' : !!repair.boss;
    if (!solved || prefersReducedMotion.current) {
      drawTrainingYard(surface, encounter, opened, solved ? 'complete' : 'aim', 0, sweep, locks, !!buffer.pending, boss);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(draw);
    function draw(now: number) {
      const fraction = Math.min(1, (now - start) / 550);
      drawTrainingYard(surface, encounter, 1, 'strike', fraction, 'idle', locks, false, boss);
      if (fraction < 1) frame = requestAnimationFrame(draw);
    }
    return () => cancelAnimationFrame(frame);
  });

  function open(next: number) {
    sweep = 'idle';
    keypadOpen = false;
    used = new Set();
    index = next;
    oncheckpoint?.(next);
    buffer = encounters[next].start;
  }

  async function input(key: string) {
    if (solved || playing || waitingForDodge) return;
    const before = buffer;
    buffer = combatKey(before, key);
    if (openLineTrial && before.mode === 'NORMAL') {
      if ((key === 'o' || key === 'O') && buffer.mode === 'INSERT' && buffer.lines.length === before.lines.length + 1) {
        observe(`${key} · ${before.cursor.row}행에서 ${buffer.cursor.row}행 열기`);
      }
      if (key === 'u' && buffer.history.length < before.history.length) observe('u · 되돌림');
    }
    if (solved) observe('완료');
    if (repair.techniques) {
      const skill = techniqueUsed(before, key, buffer);
      if (skill) used = new Set([...used, skill]);
    }
    if (repair.recordSweep && before.macro?.phase === 'recording' && before.macro.keys.length === 0 && key === 'w') sweep = 'warning';
    if (repair.sweepAfterDelete && !before.pending && buffer.pending === 'd') sweep = 'warning';
    if (solved) sweep = 'idle';
    await tick();
    const cursor = viewport?.querySelector<HTMLElement>('.cursor');
    if (viewport && cursor) {
      const box = viewport.getBoundingClientRect();
      const cell = cursor.getBoundingClientRect();
      if (cell.right > box.right) viewport.scrollLeft += cell.right - box.right;
      if (cell.left < box.left) viewport.scrollLeft -= box.left - cell.left;
      if (cell.bottom > box.bottom) viewport.scrollTop += cell.bottom - box.bottom;
      if (cell.top < box.top) viewport.scrollTop -= box.top - cell.top;
    }
  }

  function keydown(event: KeyboardEvent) {
    if (paused() || helpOpen || solved || event.isComposing || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (chapter >= 3 && key.startsWith('Arrow')) {
      event.preventDefault();
      if (!event.repeat && key === 'ArrowDown') dodge();
      return;
    }
    if ((key === 'Enter' || key === ' ') && event.target instanceof HTMLElement && event.target.closest('button, a, summary')) return;
    if (key.length !== 1 && !['Enter', 'Escape', 'Backspace'].includes(key)) return;
    if (event.target instanceof HTMLButtonElement) event.target.blur();
    event.preventDefault();
    input(key);
  }
</script>

<svelte:window onkeydown={keydown} />

<section aria-label={isSlate ? '석판 연습' : editingChapters[chapter].arena}>
  <header><h2>{repair.prompt}</h2><span>{repair.boss ?? (isSlate ? '석판' : '전투')} {isSlate ? index + 1 : index - slates.length + 1} / {isSlate ? slates.length : encounters.length - slates.length}</span></header>
  <div class="yard" class:practice={isSlate} class:open-line={!!repair.openLinePractice}>
    {#if !isSlate}
    <canvas bind:this={canvas} width="320" height="144" aria-label={repair.boss === "최종보스" ? "세 봉인을 두른 성문의 군주" : buffer.macro ? "성문 앞에서 두 겹 갑옷의 수문장과 마주 선 검사" : "문양을 두른 목각 인형과 검사"}></canvas>
    {/if}
    <div class="buffer" role="group" aria-label={isSlate ? "수련 석판" : "갑옷의 Vim 편집창"}>
      <div class="viewport" bind:this={viewport}>
        {#each buffer.lines as line, r}
          <div class="line">{#each line as letter, c}<span
            class:cursor={r + 1 === buffer.cursor.row && c + 1 === buffer.cursor.column}
            class:insert={buffer.mode === 'INSERT'}
            class:rivet-cell={r === rivet?.row && c === rivet?.column}
            class:space={chapter === 3 && letter === ' '}
            class:selected={selected(r + 1, c + 1)}
            class:crack={r === 0 && letter === 'x' && c + 1 === repair.crack}
          >{letter}</span>{/each}{#if r + 1 === buffer.cursor.row && buffer.cursor.column > line.length}<span class="cursor" class:selected={selected(r + 1, buffer.cursor.column)} class:insert={buffer.mode === 'INSERT'}> </span>{/if}</div>
        {/each}
      </div>
      {#if buffer.file && buffer.file.command !== null}
        <div class="modeline search" aria-label="명령줄">:{buffer.file.command}▏</div>
      {:else if buffer.mode === 'SEARCH'}
        <div class="modeline search" role="group" aria-label="검색 입력"><span>/{buffer.query}<b aria-hidden="true">▏</b></span></div>
      {:else}
      <div class="modeline"><span>{buffer.mode}{buffer.pending ? ' · ' + buffer.pending + ' …' : ''}</span><span>{buffer.cursor.row},{buffer.cursor.column}</span></div>
      {/if}
    </div>
    {#if solved && !isSlate}<b class="crit">CRIT!</b>{/if}
  </div>
  <footer>
    <div class="goal"><span>목표 문양</span><pre>{#each repair.goal.join('\n') as letter}<span class:space={chapter === 3 && letter === ' '}>{letter}</span>{/each}</pre>{#if chapter === 3 && repair.goal.some(line => line.includes(' '))}<small>· 공백</small>{/if}</div>
    {#if repair.techniques}
      <ul class="techniques" aria-label="봉인 해제 조건">
        {#each repair.techniques as skill}<li>{used.has(skill) ? '✓' : '□'} {skill}</li>{/each}
      </ul>
    {/if}
    {#if buffer.macro}
      <div class="register" role="group" aria-label="매크로 슬롯 a">
        <span>슬롯 a</span><small>{buffer.macro.phase === 'recording' ? '● 기록 중' : playing ? '▶ 재생 중' : '기록'}</small>
        <code>{#each buffer.macro.keys as key, i}<span class:active={playing && i === buffer.macro.index}>{key.length === 1 ? key : '〈' + key + '〉'}</span>{:else}비어 있음{/each}</code>
        <small>갑옷 {opened} / {repair.goal.length}</small>
      </div>
    {/if}
    {#if chapter === 4}
      <div class="register" role="group" aria-label="복사칸"><span>복사칸</span>
        {#if buffer.register}<small>{buffer.register.kind === 'line' ? '줄' : '글자'}</small><pre>{buffer.register.text}</pre>
        {:else}<small>비어 있음</small>{/if}
      </div>
    {/if}
    {#if repair.rivetArmor}
      <RivetShield armor={repair.rivetArmor} attached={!!rivet} />
      <small class="rivet-key">▣ fang 앞 공백 한 칸 = 리벳</small>
    {/if}
    <p aria-live="polite">
      {#if solved && isSlate}석판 수련 성공!
      {:else if solved && openLineTrial && index === encounters.length - 1}줄 열기 수련 완료!
      {:else if solved}{index === encounters.length - 1 ? `제${chapter}장 완료 · ${editingChapters[chapter].complete}` : '결정타! 문양이 복원됐다.'}
      {:else if buffer.file?.closed}봉인을 일찍 닫았어. 문양 초기화로 다시 도전해.
      {:else if buffer.file && buffer.macro?.replayChangedText && !playing && opened === repair.goal.length}마지막 균열을 베었다! :wq와 Enter로 봉인 기록을 저장하고 닫아라.
      {:else if buffer.message}{buffer.message}
      {:else if buffer.mode === 'SEARCH'}찾을 글자를 입력하고 Enter로 검 끝을 옮겨라.
      {:else if chapter === 5 && repair.guide[guideStep] === 'n'}n으로 다음 줄의 같은 저주를 찾아라.
      {:else if chapter === 5 && repair.guide[guideStep] === '.'}점(.)으로 방금 한 변경을 이 위치에 반복해라.
      {:else if sweep === 'warning'}갑옷이 머리 높이로 휘두른다! ↓로 숙여라.
      {:else if sweep === 'hit'}피격! 검은 그대로다. 다음 휘두르기를 피해라.
      {:else if playing}기록한 키가 둘째 갑옷에서 차례로 실행된다.
      {:else if buffer.macro?.phase === 'choose-record'}a를 눌러 기록할 슬롯을 열어라.
      {:else if buffer.macro?.phase === 'choose-play'}a를 눌러 이 위치에서 연속기를 재생해라.
      {:else if isSlate && buffer.macro?.phase === 'recording'}재생할 동작을 입력하고 일반 자세에서 q로 기록을 마쳐라.
      {:else if buffer.macro?.phase === 'recording'}약점 x를 베고 다음 줄 첫 칸에 선 뒤 q로 기록을 마쳐라.
      {:else if buffer.macro && opened === repair.goal.length}둘째 갑옷의 변경을 u로 되돌리고 기록한 연속기로 마무리해라.
      {:else if buffer.macro?.keys.length && guideStep >= 0}@a로 기록한 연속기를 펼쳐라.
      {:else if repair.rivetArmor && buffer.mode === 'NORMAL' && !buffer.pending && buffer.history.length}방패와 목표를 비교해. u로 방금 벤 범위를 되돌릴 수 있어.
      {:else if buffer.pending === 'y'}y를 한 번 더 누르면 현재 줄이 복사칸에 담긴다.
      {:else if buffer.mode === 'VISUAL'}밑줄을 따라 복사할 글자를 고르고 y로 담아라.
      {:else if buffer.pending}{buffer.pending} 입력됨 · {buffer.pending.endsWith('i') ? '안쪽 대상을 골라라.' : '검이 닿을 범위를 골라라.'}
      {:else if openLineTrial && repair.openLinePractice && buffer.mode === 'INSERT'}새 줄의 위치와 목표 문양을 비교해.
      {:else if openLineTrial && repair.openLinePractice && buffer.history.length}현재 문양과 목표 문양을 비교해.
      {:else if repair.openLinePractice && buffer.mode === 'INSERT'}새 줄의 위치를 확인해. 잘못 열었다면 Esc를 누른 뒤 u로 되돌릴 수 있어.
      {:else if repair.openLinePractice && buffer.history.length}목표 문양과 비교해. 마지막 변경은 u로 되돌릴 수 있어.
      {:else if repair.openLinePractice === 'choice'}줄을 열 방향을 골라.
      {:else if repair.openLinePractice === 'challenge'}커서가 있는 줄과 목표 문양을 비교해.
      {:else if buffer.mode === 'INSERT'}글자를 새기고 Esc로 검을 들어라.
      {:else if guideStep < 0}목표와 비교해 봐. 잘못 벤 글자는 u로 되돌릴 수 있어.
      {:else if repair.crack}밑줄 친 x 위에 검을 놓고 그 글자만 베어라.
      {:else}{repair.prompt}.{/if}
    </p>
    {#if solved}
      {#if index < encounters.length - 1}
        <AdvanceButton label={isSlate ? (index + 1 === slates.length ? '전투 시작' : '다음 석판') : repair.boss === '중간보스' ? '최종보스 도전' : repair.boss ? '다음 봉인' : '다음 문양'} onclick={() => open(index + 1)} />
      {:else}
        {#if onward}<AdvanceButton label={`제${chapter + 1}장 시작`} onclick={onward} />{/if}
        <AdvanceButton label={openLineTrial ? "줄 열기 다시 수련하기" : `제${chapter}장 다시 수련하기`} onclick={() => { observe('전체 수련 다시 시작'); open(0); }} shortcut={!onward} />
      {/if}
    {:else}
      {#if !playing}
        <ProblemHelp bind:open={helpOpen} hint={waitingForDodge ? '↓로 몸을 숙이면 문양과 입력 도중의 명령이 그대로 남아. 회피 뒤 이어서 입력해.' : repair.hint}
          onview={openLineTrial ? (level) => observe(level + ' 열람') : undefined}
          answer={solution} origin={isSlate ? '석판 초기 위치에서 누를 순서' : '문양을 처음 열었을 때부터 누를 순서 · 다시 시작하려면 문양 초기화'} />
      {/if}
      {#if repair.openLinePractice}
        {#if repair.openLinePractice === 'challenge'}
          <button type="button" aria-expanded={keypadOpen} onclick={() => keypadOpen = !keypadOpen}>입력 키패드</button>
        {/if}
        {#if repair.openLinePractice === 'choice' || keypadOpen}
          <div class="keys" role="group" aria-label="편집 입력 키">
            {#each practiceKeys as key}
              <button type="button" onclick={(event) => {
                input(key);
                if (event.detail > 0) event.currentTarget.blur();
              }}>{key === 'Escape' ? 'Esc' : key}</button>
            {/each}
          </div>
        {/if}
      {:else if hintVisible}
        <div class="keys" role="group" aria-label="추천 키 순서">
          {#each repair.guide as key, i}
            <button disabled={waitingForDodge || playing} class:done={chapter >= 3 && i < guideStep} aria-current={guideStep === i ? 'step' : undefined} onclick={(event) => {
              input(key);
              if (event.detail > 0) event.currentTarget.blur();
            }}>{key === 'Escape' ? 'Esc' : key}</button>
          {/each}
        </div>
      {/if}
      {#if repair.rivetArmor}
        <div class="keys" role="group" aria-label="범위 선택 키">
          {#each ['d', 'e', 'w', ...(buffer.history.length ? ['u'] : [])] as key}
            <button disabled={waitingForDodge} onclick={(event) => {
              input(key);
              if (event.detail > 0) event.currentTarget.blur();
            }}>{key}</button>
          {/each}
        </div>
      {/if}
      {#if sweep === 'warning'}<button class="dodge" aria-label="아래로 회피" onclick={dodge}>↓ 회피</button>{/if}
      <button class="reset" onclick={() => { observe('초기화'); open(index); }}>{isSlate ? '석판 초기화' : '문양 초기화'}</button>
    {/if}
  </footer>
  {#if openLineTrial}
    <details class="observations">
      <summary>진행자용 관찰 기록</summary>
      <pre>{report}</pre>
      <a href={`data:text/plain;charset=utf-8,${encodeURIComponent(report)}`} download={`vimorium-${openLineTrial}.txt`}>기록 내려받기</a>
    </details>
  {/if}
</section>

<style>
  section { border: 2px solid #506458; background: #1b2c29; }
  header, .modeline { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  header { padding: 14px 16px; }
  header span { color: #ffce80; white-space: nowrap; }
  h2 { margin: 0; font-size: clamp(16px, 2.5vw, 21px); }
  .yard { position: relative; }
  canvas { display: block; width: 100%; image-rendering: pixelated; }
  .buffer { position: absolute; right: 3%; bottom: 44%; width: max-content; min-width: 28%; max-width: 94%;
    border: 2px solid #778976; background: #080c0b; font: clamp(16px, 3vw, 25px)/1.15 'D2Coding', monospace; }
  .practice { display: grid; place-items: center; min-height: 160px; padding: 24px 12px;
    background: repeating-linear-gradient(0deg, #455a4d 0 4px, #344a40 4px 7px, #405549 7px 32px); }
  .practice .buffer { position: static; min-width: min(18ch, 95%); border: 4px solid #8d9a7d; box-shadow: 4px 5px #24332d; }
  .observations { padding: 0 16px 14px; }
  .observations summary { cursor: pointer; }
  .observations pre { margin: 8px 0; max-height: 12em; overflow: auto; white-space: pre-wrap; }
  .observations a { color: #ffce80; }
  .viewport { overflow: auto; max-height: 3.7em; }
  .open-line .viewport { max-height: 5em; }
  .line { width: max-content; min-height: 1.2em; padding: 0 6px; white-space: pre; }
  .modeline { padding: 2px 6px; background: #36433d; font-size: 12px; }
  .search { background: #182524; color: #ffce80; overflow-wrap: anywhere; }
  .cursor { color: #080c0b; background: #ecedda; }
  .cursor.insert { color: inherit; background: transparent; box-shadow: inset 2px 0 #ffce80; }
  @media (prefers-reduced-motion: no-preference) {
    .cursor:not(.insert) { animation: blink 1.25s step-end infinite; }
    @keyframes blink { 65% { color: #ecedda; background: transparent; } }
  }
  .done { transform: translateY(2px); border-bottom-width: 2px; }
  .dodge { margin-top: 8px; color: #18251d; background: #ffce80; }
  .space { position: relative; }
  .space::after { content: '·' / ''; position: absolute; left: 0; opacity: .65; }
  .space.rivet-cell::after { content: '▣' / ''; opacity: 1; }
  section:has(.rivet-key) .crit { left: 51%; }
  .rivet-key { display: block; margin-top: 4px; }
  .selected { background: #415c4c; text-decoration: underline 2px #ffce80; }
  .selected.cursor { color: #080c0b; background: #ecedda; }
  .techniques { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; list-style: none; padding: 0; color: #ffce80; }
  .register { margin-top: 8px; min-width: 0; }
  .register code { max-width: 100%; padding: 4px 8px; overflow-wrap: anywhere; color: #ffce80; background: #121d1d; font: 16px 'D2Coding', monospace; }
  .register .active { color: #18251d; background: #ffce80; }
  .register pre { max-width: 100%; overflow: auto; }
  .crack { border-bottom: 2px solid #ffce80; }
  .crit { position: absolute; left: 70%; bottom: 21%; color: #ffce80; text-shadow: 2px 2px #262919; }
  footer { position: relative; padding: 12px 16px 18px; text-align: center; }
  .goal, .keys, .register { display: flex; justify-content: center; align-items: center; gap: 8px; flex-wrap: wrap; }
  pre { margin: 0; padding: 4px 8px; color: #c3db99; background: #121d1d; text-align: left; font: 16px 'D2Coding', monospace; }
  button { min-height: 44px; min-width: 44px; padding: 0 10px; border: 2px solid #82937b; border-bottom-width: 5px;
    background: #34473e; color: inherit; font: inherit; cursor: pointer; }
  .keys button { font: 18px 'D2Coding', monospace; }
  [aria-current='step'] { color: #18251d; background: #c3db99; }
  button:focus-visible { outline: 2px solid #ffce80; }
  .reset { margin-top: 8px; border: 0; background: transparent; text-decoration: underline; }
</style>
