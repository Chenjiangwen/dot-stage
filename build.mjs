// 把引擎 + 主题包拼成单文件页面。
// 用法：node build.mjs [主题名=ocean]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const pack = process.argv[2] || 'ocean';

const read = (p) => readFileSync(join(here, p), 'utf8');
const core = `  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
`;
let js = [core, read('src/kit.js'), read('src/stage.js'), read(`packs/${pack}.js`), read('src/fills.js'), read('src/player.js'), read('src/ui.js')].join('\n');

const shell = read('src/shell.html');
if (!shell.includes('/*__APP__*/')) throw new Error('src/shell.html 缺少 /*__APP__*/ 占位符');
const marker = '/*__APP__*/';
const html = shell.replace(marker, () => `(() => {\n  'use strict';\n${js}\n})();`);
if (html === shell) throw new Error('构建结果未包含应用脚本');
const out = pack === 'ocean' ? 'index.html' : `${pack}.html`;
writeFileSync(join(here, out), html);
console.log(`${out} written: ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
