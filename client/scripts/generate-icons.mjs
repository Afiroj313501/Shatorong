import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const svg = fs.readFileSync('client/public/favicon.svg', 'utf8');
const targets = [
  [32, 'client/public/favicon-32.png'],
  [180, 'client/public/icons/apple-touch-icon.png'],
  [192, 'client/public/icons/icon-192.png'],
  [512, 'client/public/icons/icon-512.png'],
];

for (const [size, out] of targets) {
  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: size } });
  fs.writeFileSync(out, resvg.render().asPng());
  console.log(`Generated ${out} (${size}x${size})`);
}
