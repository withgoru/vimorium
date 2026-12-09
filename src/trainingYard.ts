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

function paintSprite(ctx: CanvasRenderingContext2D, pixels: string[], palette: string[], x: number, y: number) {
  pixels.forEach((row, j) => {
    Array.from(row).forEach((tile, i) => {
      if (tile === '.') return;
      ctx.fillStyle = palette[Number(tile) - 1];
      ctx.fillRect(x + i * 2, y + j * 2, 2, 2);
    });
  });
}

export function drawTrainingYard(canvas: HTMLCanvasElement, openedLocks: number) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const block = (x: number, y: number, width: number, height: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };

  // Stepped silhouettes keep the mountains crisp at the native resolution.
  block(0, 0, 320, 144, '#b3bb89');
  block(0, 38, 320, 33, '#c6c49a');
  block(65, 12, 14, 22, '#e4d8a6');
  block(61, 16, 22, 14, '#e4d8a6');
  for (let x = 0; x < 320; x += 4) {
    const far = Math.floor(40 + 13 * Math.cos(x / 24) + 8 * Math.sin(x / 11));
    const near = Math.floor(62 + 11 * Math.sin(x / 36) + 7 * Math.cos(x / 15));
    block(x, far, 4, 80 - far, '#889c80');
    block(x, near, 4, 97 - near, '#667e6f');
  }

  // Bamboo leaves cluster around the joints of each stalk.
  for (const x of [3, 11, 22, 32, 116, 123, 137, 150, 164, 284, 297, 312]) {
    const top = (x * 7) % 41;
    block(x, top, 2, 110 - top, '#485f52');
    for (let y = top + 6; y < 100; y += 16) {
      block(x - 1, y, 4, 2, '#78896a');
      block(x + 2, y - 2, 4, 2, '#516b57');
      block(x + 6, y - 4, 4, 2, '#516b57');
      block(x - 5, y - 4, 5, 2, '#516b57');
    }
  }

  block(0, 96, 320, 4, '#495e4e');
  for (let x = 5; x < 320; x += 30) block(x, 91, 4, 23, '#465a4d');
  block(0, 113, 320, 3, '#a1a282');
  block(0, 116, 320, 28, '#6e7560');
  for (let row = 0; row < 3; row++) {
    const y = 118 + row * 9;
    block(0, y, 320, 1, '#4e5b4f');
    for (let x = 12 + (row % 2) * 18; x < 320; x += 36) {
      block(x, y + 1, 1, 8, '#515f51');
      block(x + 2, y + 1, 13, 1, '#848a71');
    }
  }

  block(55, 113, 28, 2, '#4a5549');
  paintSprite(ctx, swordsman, ['#202e2e', '#708b85', '#d2b688', '#fff0c6', '#859760'], 55, 90);
  for (let i = 0; i < 12; i++) {
    block(71 + i * 2, 107 - i, 3, 1, '#ece9c8');
    block(71 + i * 2, 108 - i, 3, 1, '#718f87');
  }
  block(71, 104, 2, 7, '#e4b875');

  block(233, 113, 28, 2, '#4a5549');
  paintSprite(ctx, dummy, ['#392f29', '#b78856', '#d4ac79', '#815e44'], 233, 86);
  for (let lock = openedLocks; lock < 3; lock++) {
    block(240 + lock * 4, 100, 3, 4, '#51392a');
    block(240 + lock * 4, 100, 2, 2, '#ffce80');
  }
}
