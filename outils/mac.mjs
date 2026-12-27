// Construit GratGrat.app pour les deux puces, la signe localement (sans compte Apple) et la compresse.
import { packager } from '@electron/packager'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync as run } from 'node:child_process';
fs.mkdirSync('publication', { recursive: true });
for (const [arch, nom] of [['arm64', 'Apple-Silicon'], ['x64', 'Intel']]) {
  const [dir] = await packager({ dir: 'app', name: 'GratGrat', platform: 'darwin', arch, electronVersion: '39.8.10', icon: 'app/icon.icns', out: 'sortie/mac', overwrite: true, appBundleId: 'fr.gratgrat.jeu', appCategoryType: 'public.app-category.games', ignore: [/icon\./], quiet: true });
  const app = path.resolve(dir, 'GratGrat.app'), res = path.join(app, 'Contents/Resources');
  for (const f of fs.readdirSync(res)) if (f.endsWith('.lproj') && !/^(fr|en)/.test(f)) fs.rmSync(path.join(res, f), { recursive: true });
  if (process.platform === 'darwin') run('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
  else run(process.env.RCODESIGN || 'rcodesign', ['sign', app], { stdio: 'ignore' });
  const zip = path.resolve(`publication/GratGrat-Mac-${nom}.zip`); fs.rmSync(zip, { force: true });
  run('zip', ['-qry9', zip, 'GratGrat.app'], { cwd: path.dirname(app) }); console.log(zip);
}
