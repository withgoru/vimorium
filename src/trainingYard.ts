import { encounters, type CombatPhase, type SweepState } from './wordArmor';

// Each digit paints a two-pixel tile. Dots leave the scenery visible.
const swordsman = [
  '...1111.....', '..122221....', '.12222221...', '..133441....',
  '...3441.....', '..155511....', '.15555531...', '155255133...',
  '..15551.....', '..112211....', '..12..21....', '.111..111...',
];
const dummy = [
  '....11111....', '...1222221...', '...1331331...', '....12221....',
  '..11133111...', '.1222222221..', '121333331221.', '121233321121.',
  '.1123332111..', '...122221....', '....1441.....', '....1441.....',
  '...114411....', '..11111111...',
];

const gatekeeper = [
  '.33..........33.', '.133..1111..331.', '..133122221331..',
  '...1222222221...', '...1233443321...', '....12222221....',
  '..111333333111..', '.12221222212221.', '1223313333133221',
  '1221212222121221', '.12121333312121.', '.11112222221111.',
  '..311222222113..', '....11111111....', '....12211221....',
  '...12221.12221..', '..111111.111111.',
];

function paintSprite(ctx: CanvasRenderingContext2D, pixels: string[], palette: string[], x: number, y: number) {
  pixels.forEach((row, j) => {
    Array.from(row).forEach((tile, i) => {
      if (tile === '.') return;
      ctx.fillStyle = palette[Number(tile) - 1];
      ctx.fillRect(x + i * 2, y + j * 2, 2, 2);
    });
  });
}

const trainingLocks = encounters.map(encounter => encounter.steps.length);

export function drawTrainingYard(
  canvas: HTMLCanvasElement, encounterIndex: number, openedLocks: number,
  phase: CombatPhase, progress: number, sweep: SweepState, locks: readonly number[] = trainingLocks, swordRaised = false, boss: boolean | 'sovereign' = false,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const block = (x: number, y: number, width: number, height: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };

  const advancing = phase === 'advance' ? progress : 0;
  const camera = Math.round((encounterIndex + advancing) * 256);

  // Stepped silhouettes keep the mountains crisp at the native resolution.
  block(0, 0, 320, 144, '#b3bb89');
  block(0, 38, 320, 33, '#c6c49a');
  block(65, 12, 14, 22, '#e4d8a6');
  block(61, 16, 22, 14, '#e4d8a6');
  for (let x = 0; x < 320; x += 4) {
    const horizon = x + Math.floor(camera / 4);
    const far = Math.floor(40 + 13 * Math.cos(horizon / 24) + 8 * Math.sin(horizon / 11));
    const near = Math.floor(62 + 11 * Math.sin(horizon / 36) + 7 * Math.cos(horizon / 15));
    block(x, far, 4, 80 - far, '#889c80');
    block(x, near, 4, 97 - near, '#667e6f');
  }

  // Bamboo leaves cluster around the joints of each stalk.
  for (const stalk of [3, 11, 22, 32, 116, 123, 137, 150, 164, 284, 297, 312]) {
    const x = (stalk - (Math.floor(camera / 2) % 320) + 320) % 320;
    const top = (stalk * 7) % 41;
    block(x, top, 2, 110 - top, '#485f52');
    for (let y = top + 6; y < 100; y += 16) {
      block(x - 1, y, 4, 2, '#78896a');
      block(x + 2, y - 2, 4, 2, '#516b57');
      block(x + 6, y - 4, 4, 2, '#516b57');
      block(x - 5, y - 4, 5, 2, '#516b57');
    }
  }

  if (boss) {
    for (const pillar of [191, 293]) {
      block(pillar, 37, 13, 79, '#495450');
      for (let y = 41; y < 113; y += 10) block(pillar, y, 13, 2, '#758174');
    }
    block(186, 34, 126, 8, '#374440');
    block(182, 31, 134, 4, '#a89c73');
  }
  block(0, 96, 320, 4, '#495e4e');
  for (let x = 5 - camera % 30; x < 320; x += 30) block(x, 91, 4, 23, '#465a4d');
  block(0, 113, 320, 3, '#a1a282');
  block(0, 116, 320, 28, '#6e7560');
  for (let row = 0; row < 3; row++) {
    const y = 118 + row * 9;
    block(0, y, 320, 1, '#4e5b4f');
    for (let x = 12 + (row % 2) * 18 - camera % 36; x < 320; x += 36) {
      block(x, y + 1, 1, 8, '#515f51');
      block(x + 2, y + 1, 13, 1, '#848a71');
    }
  }

  // Lunge to the dummy for the hit, then follow the swordsman down the path.
  let lunge = 0;
  if (phase === 'strike') lunge = Math.min(1, progress * 5);
  if (phase === 'advance') lunge = 1 - progress;
  if (phase === 'complete') lunge = 1;
  const stride = phase === 'advance' ? Math.round(Math.abs(Math.sin(progress * Math.PI * 6)) * 2) : 0;
  ctx.save();
  ctx.translate(Math.round(146 * lunge), -stride);
  block(55, 113, 28, 2, '#4a5549');
  if (sweep === 'dodged') {
    // Compress the pose around the feet to keep them on the ground.
    ctx.translate(0, 114);
    ctx.scale(1, 0.5);
    ctx.translate(0, -114);
  }
  if (sweep === 'hit') ctx.translate(-4, 0);
  paintSprite(ctx, swordsman, ['#202e2e', '#708b85', '#d2b688', '#fff0c6', '#859760'], 55, 90);
  for (let i = 0; i < 12; i++) {
    const x = 71 + i * (swordRaised ? 1 : 2);
    const y = 107 - i * (swordRaised ? 2 : 1);
    block(x, y, 3, 1, '#ece9c8');
    block(x, y + 1, 3, 1, '#718f87');
  }
  block(71, 104, 2, 7, '#e4b875');

  ctx.restore();

  const foe = boss ? gatekeeper : dummy;
  const palette = boss === 'sovereign' ? ['#2e2334', '#835873', '#e7bd71', '#ffe8ad'] : boss ? ['#292c39', '#566479', '#c69767', '#ffc878'] : ['#392f29', '#b78856', '#d4ac79', '#815e44'];
  locks.forEach((lockCount, index) => {
    const x = 233 + index * 256 - camera;
    if (x < -28 || x >= canvas.width) return;
    const shattered = index < encounterIndex || (index === encounterIndex &&
      (phase === 'advance' || phase === 'complete' || (phase === 'strike' && progress >= 0.2)));
    block(x, 113, 28, 2, '#4a5549');
    if (shattered) {
      paintSprite(ctx, foe.slice(0, 4), palette, x + 12, 106);
      paintSprite(ctx, foe.slice(-5), palette, x - 3, 104);
      block(x + 4, 110, 4, 2, '#b78856');
      return;
    }
    const attacking = index === encounterIndex && sweep !== 'idle';
    const windup = attacking && sweep === 'warning';
    if (boss === 'sovereign') {
      for (const tip of [6, 14, 22]) block(x + tip, 71, 4, 6, '#ffce80');
      block(x + 6, 77, 20, 3, '#b88656');
    }
    paintSprite(ctx, foe, palette, x, 114 - foe.length * 2 + (windup ? 2 : 0));
    if (attacking) {
      if (windup) {
        // Raised staff and dashed guide show the path before the blow.
        for (let i = 0; i < 7; i++) block(x - 9 + i * 2, 88 + i, 4, 2, '#ffc078');
        for (let mark = 56; mark < x; mark += 10) block(mark, 96, 5, 1, '#ffbb76');
      } else {
        block(56, 95, x - 52, 2, '#ffcf87');
        block(x - 18, 94, 23, 3, '#be8950');
      }
    }
    const firstLock = index === encounterIndex ? openedLocks : 0;
    for (let lock = firstLock; lock < lockCount; lock++) {
      const lockY = (windup ? 102 : 100) + 4 * Math.floor(lock / 3);
      const lockX = x + 7 + (lock % 3) * 4;
      block(lockX, lockY, 3, 4, '#51392a');
      block(lockX, lockY, 2, 2, '#ffce80');
    }
  });
}
