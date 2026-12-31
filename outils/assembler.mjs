// Prépare la version hors ligne du jeu : app/jeu (livrée dans l'app) et publication/ (téléchargée par les mises à jour).
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const d = new Date(), p = n => String(n).padStart(2, '0');
const version = +(process.env.VERSION || `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}`);
const but = 'app/jeu', nm = 'node_modules';
fs.rmSync(but, { recursive: true, force: true }); fs.mkdirSync(but, { recursive: true });
const une = (s, re, par) => { if ((s.match(re) || []).length !== 1) throw new Error('Repère introuvable : ' + re); return s.replace(re, par); };
let h = fs.readFileSync('jeu/index.html', 'utf8');
h = une(h, /<style>@font-face\{[^<]*<\/style>\n/g, ''); // polices intégrées : l'app a ses propres fichiers
h = une(h, /<link rel="stylesheet" href="https:\/\/fonts[^>]*>/g, `<meta http-equiv="Content-Security-Policy" content="default-src 'none';script-src 'self' 'unsafe-inline';style-src 'self' 'unsafe-inline';font-src 'self';img-src 'self' data: blob:;connect-src wss://0.peerjs.com https://0.peerjs.com wss://relay.damus.io wss://nos.lol wss://relay.primal.net wss://nostr.mom wss://offchain.pub wss://nostr-pub.wellorder.net wss://relay.nostr.net wss://nostr.oxtr.dev">\n<link rel="stylesheet" href="fonts.css">`);
h = une(h, /https:\/\/cdn\.jsdelivr\.net\/npm\/three@[^"]*/g, 'three.min.js');
fs.writeFileSync(path.join(but, 'index.html'), h);
fs.copyFileSync(`${nm}/three/build/three.min.js`, `${but}/three.min.js`);
let css = '';
for (const [f, n, w] of [['lilita-one', 'Lilita One', 400], ['luckiest-guy', 'Luckiest Guy', 400], ['rye', 'Rye', 400], ['cinzel-decorative', 'Cinzel Decorative', 900], ['creepster', 'Creepster', 400], ['orbitron', 'Orbitron', 900], ['figtree', 'Figtree', 500], ['figtree', 'Figtree', 700], ['figtree', 'Figtree', 800]]) {
  const o = `${f}-${w}.woff2`; fs.copyFileSync(`${nm}/@fontsource/${f}/files/${f}-latin-${w}-normal.woff2`, `${but}/${o}`);
  css += `@font-face{font-family:'${n}';font-weight:${w};src:url(${o}) format('woff2')}\n`;
}
fs.writeFileSync(`${but}/fonts.css`, css);
const lic = [['three.js', `${nm}/three/LICENSE`], ['Lilita One', `${nm}/@fontsource/lilita-one/LICENSE`], ['Figtree', `${nm}/@fontsource/figtree/LICENSE`], ['Luckiest Guy', `${nm}/@fontsource/luckiest-guy/LICENSE`], ['Rye', `${nm}/@fontsource/rye/LICENSE`], ['Cinzel Decorative', `${nm}/@fontsource/cinzel-decorative/LICENSE`], ['Creepster', `${nm}/@fontsource/creepster/LICENSE`], ['Orbitron', `${nm}/@fontsource/orbitron/LICENSE`]];
fs.writeFileSync(`${but}/licences.txt`, lic.map(([n, f]) => `===== ${n} =====\n${fs.readFileSync(f, 'utf8')}`).join('\n'));
fs.writeFileSync(`${but}/version.json`, JSON.stringify({ version }));
const lot = JSON.stringify(Object.fromEntries(fs.readdirSync(but).map(f => [f, fs.readFileSync(path.join(but, f)).toString('base64')])));
fs.mkdirSync('publication', { recursive: true });
fs.writeFileSync('publication/jeu.json', lot);
const app = +fs.readFileSync('app/main.js', 'utf8').match(/APP_VERSION = (\d+)/)[1];
fs.writeFileSync('publication/version.json', JSON.stringify({ version, app, sha256: crypto.createHash('sha256').update(lot).digest('hex') }));
if (process.env.GITHUB_REPOSITORY) fs.writeFileSync('app/depot.json', JSON.stringify({ depot: process.env.GITHUB_REPOSITORY }));
console.log('GratGrat', version, (lot.length / 1e6).toFixed(1) + ' Mo');
