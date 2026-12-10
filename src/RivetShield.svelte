<script lang="ts">
  import type { RivetArmor } from './repairEncounters';

  let { armor, attached }: { armor: RivetArmor; attached: boolean } = $props();
  let canvas: HTMLCanvasElement;

  $effect(() => {
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 28, 24);

    const block = (x: number, y: number, width: number, height: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width, height);
    };

    const edge = '#292d2b', plate = '#70847a', light = '#e3dfb4';
    // Stepped plate, with a split seam or two intact reinforcement bands.
    block(1, 1, 20, 13, edge);
    block(3, 14, 16, 3, edge);
    block(6, 17, 10, 3, edge);
    block(9, 20, 4, 2, edge);
    block(3, 3, 16, 10, plate);
    block(5, 13, 12, 3, plate);
    block(8, 16, 6, 2, plate);
    if (armor === 'cracked') {
      block(2, 1, 4, 2, light);
      block(5, 3, 3, 2, edge);
      block(7, 5, 2, 2, edge);
      block(5, 7, 4, 2, edge);
      block(6, 9, 3, 2, edge);
    } else {
      block(3, 4, 16, 2, light);
      block(5, 13, 12, 2, light);
    }
    block(9, 7, 6, 6, edge);
    if (attached) {
      block(9, 7, 5, 5, '#edbb72');
      block(10, 8, 3, 1, '#fff4cf');
      block(11, 10, 2, 1, edge);
    } else {
      block(10, 8, 4, 4, light);
      block(11, 9, 2, 2, edge);
      block(21, 20, 6, 3, edge);
      block(22, 19, 4, 3, '#edbb72');
    }
  });
</script>

<figure class="rivet-shield" aria-label={armor === 'cracked' ? '금이 간 방패' : '띠 두 개로 보강한 방패'}>
  <canvas bind:this={canvas} width="28" height="24" aria-hidden="true"></canvas>
  <figcaption aria-live="polite">{attached ? '리벳 고정' : '리벳 빠짐'}</figcaption>
</figure>

<style>
  figure { position: absolute; left: 68%; top: 0; transform: translateY(-100%); width: 8.75%; margin: -9% 0 0; pointer-events: none; }
  canvas { display: block; width: 100%; image-rendering: pixelated; }
  figcaption { position: absolute; top: 100%; left: 38%; transform: translateX(-50%); padding: 1px 3px;
    color: #ecedda; background: #24332d; font: clamp(10px, 1.6vw, 14px)/1.25 'D2Coding', monospace; white-space: nowrap; }
</style>
