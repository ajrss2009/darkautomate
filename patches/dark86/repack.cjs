// node repack.cjs <base.asar> <stage dir> <out.asar> rel=arquivo ...  (extrai base, troca arquivos, reempacota)
const asar = require(process.env.ASAR_MOD);
const fs = require('fs'), path = require('path');
const [src, stage, out, ...pairs] = process.argv.slice(2);
(async () => {
  if (fs.existsSync(stage)) fs.rmSync(stage, { recursive: true, force: true });
  asar.extractAll(src, stage);
  const n0 = asar.listPackage(src).length;
  for (const pr of pairs) {
    const i = pr.indexOf('='); const rel = pr.slice(0, i), from = pr.slice(i + 1);
    const target = path.join(stage, ...rel.split('/'));
    if (!fs.existsSync(target)) throw new Error(rel + ' não existe no asar');
    fs.copyFileSync(from, target); console.log('trocado', rel);
  }
  await asar.createPackage(stage, out);
  console.log('arquivos', n0, '->', asar.listPackage(out).length, 'tamanho', fs.statSync(out).size);
})().catch((e) => { console.error(e); process.exit(1); });
