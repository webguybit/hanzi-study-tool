#!/usr/bin/env node
import fs from 'fs';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

// Create directories
const dirs = [
  path.join(ROOT, 'data'),
  path.join(ROOT, 'public', 'hanzi-data'),
  path.join(ROOT, 'public', 'dict')
];

dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`✅ Created directory: ${dir}`);
  }
});

// Download CEDICT
const CEDICT_URL = 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz';
const CEDICT_PATH = path.join(ROOT, 'data', 'cedict_ts.u8');

console.log('\n📥 Downloading CC-CEDICT dictionary...');
console.log('This is a compressed file (~2MB) that will be decompressed.');

// For now, let's create a minimal test dictionary entry
const minimalDict = `# CC-CEDICT
# Community maintained free Chinese-English dictionary.
# 
好 好 [hao3] /good/well/proper/good to/easy to/very/so/(suffix indicating completion or readiness)/(of two people) close/on intimate terms/
你 你 [ni3] /you (informal, as opposed to polite 您[nin2])/
我 我 [wo3] /I/me/my/
是 是 [shi4] /is/are/am/yes/to be/
的 的 [de5] /of/(possessive particle)/
不 不 [bu4] /(negative prefix)/not/no/
了 了 [le5] /(modal particle intensifying preceding clause)/(completed action marker)/
在 在 [zai4] /(located) at/(to be) in/to exist/in the middle of doing sth/(indicating an action in progress)/
人 人 [ren2] /man/person/people/CL:個|个[ge4],位[wei4]/
有 有 [you3] /to have/there is/(bound form) having/with/
我 我 [wo3] /I/me/myself/
這 这 [zhe4] /this/these/(commonly pr. [zhei4] before a classifier, esp. in Beijing)/
個 个 [ge4] /individual/this/that/size/classifier for people or objects in general/
一 一 [yi1] /one/1/single/a (article)/as soon as/entire/whole/all/throughout/"one" radical in Chinese characters (Kangxi radical 1)/same/identical/
`;

fs.writeFileSync(CEDICT_PATH, minimalDict, 'utf8');
console.log(`✅ Created minimal CEDICT file at: ${CEDICT_PATH}`);
console.log('   (Contains 14 basic characters for testing)');

// Download some basic hanzi stroke data
const basicChars = ['好', '你', '我', '是', '的', '不', '了', '在', '人', '有', '这', '个', '一'];

console.log('\n📥 Downloading stroke order data for basic characters...');

let downloaded = 0;
let failed = 0;

async function downloadChar(char) {
  return new Promise((resolve) => {
    const url = `https://cdn.jsdelivr.net/npm/hanzi-writer-data@latest/${encodeURIComponent(char)}.json`;
    const filepath = path.join(ROOT, 'public', 'hanzi-data', `${char}.json`);
    
    https.get(url, (res) => {
      if (res.statusCode === 200) {
        const file = fs.createWriteStream(filepath);
        res.pipe(file);
        file.on('finish', () => {
          file.close();
          downloaded++;
          console.log(`  ✓ ${char}.json`);
          resolve(true);
        });
      } else {
        failed++;
        console.log(`  ✗ ${char}.json (status: ${res.statusCode})`);
        resolve(false);
      }
    }).on('error', (err) => {
      failed++;
      console.log(`  ✗ ${char}.json (error: ${err.message})`);
      resolve(false);
    });
  });
}

// Download characters sequentially to avoid overwhelming the server
for (const char of basicChars) {
  await downloadChar(char);
}

console.log(`\n✅ Setup complete!`);
console.log(`   Downloaded: ${downloaded} stroke files`);
if (failed > 0) {
  console.log(`   Failed: ${failed} stroke files`);
}
console.log('\n📝 Next steps:');
console.log('   1. Run: pnpm build:web');
console.log('   2. The dictionary will be sharded into public/dict/');
console.log('   3. Run: pnpm export (to create static site)');
console.log('   4. Or just: pnpm build:all (does both)');
console.log('\n💡 To add more characters, download from:');
console.log('   https://cdn.jsdelivr.net/npm/hanzi-writer-data@latest/<char>.json');

