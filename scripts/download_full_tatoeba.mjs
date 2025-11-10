#!/usr/bin/env node
import fs from 'fs';
import https from 'https';
import path from 'path';
import { fileURLToPath } from 'url';
import { createGunzip } from 'zlib';
import { pipeline } from 'stream/promises';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const TEMP_DIR = path.join(ROOT, 'temp-tatoeba');

console.log('📥 Downloading FULL Tatoeba Chinese-English corpus...\n');
console.log('⚠️  This will download ~200MB of data and process it.');
console.log('⏱️  Estimated time: 5-10 minutes\n');

fs.mkdirSync(TEMP_DIR, { recursive: true });

// Download helper
async function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode === 302 || response.statusCode === 301) {
        // Follow redirect
        return downloadFile(response.headers.location, dest).then(resolve).catch(reject);
      }
      
      response.pipe(file);
      
      let downloaded = 0;
      const total = parseInt(response.headers['content-length'], 10);
      
      response.on('data', (chunk) => {
        downloaded += chunk.length;
        const percent = ((downloaded / total) * 100).toFixed(1);
        process.stdout.write(`\r  Progress: ${percent}%`);
      });
      
      file.on('finish', () => {
        file.close();
        console.log('\n');
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

async function main() {
  try {
    // Download sentences
    console.log('📥 Step 1/3: Downloading sentences database...');
    const sentencesUrl = 'https://downloads.tatoeba.org/exports/sentences.csv';
    const sentencesFile = path.join(TEMP_DIR, 'sentences.csv');
    await downloadFile(sentencesUrl, sentencesFile);
    
    // Download links
    console.log('📥 Step 2/3: Downloading translation links...');
    const linksUrl = 'https://downloads.tatoeba.org/exports/links.csv';
    const linksFile = path.join(TEMP_DIR, 'links.csv');
    await downloadFile(linksUrl, linksFile);
    
    // Process data
    console.log('📊 Step 3/3: Processing Chinese-English pairs...');
    
    // Load sentences
    console.log('  Loading sentences...');
    const sentencesContent = fs.readFileSync(sentencesFile, 'utf8');
    const sentenceLines = sentencesContent.split('\n');
    
    const sentences = {};
    for (const line of sentenceLines) {
      if (!line) continue;
      const parts = line.split('\t');
      if (parts.length < 3) continue;
      
      const [id, lang, text] = parts;
      
      // Only keep Chinese (cmn) and English (eng)
      if (lang === 'cmn' || lang === 'eng') {
        sentences[id] = { lang, text };
      }
    }
    
    console.log(`  Loaded ${Object.keys(sentences).length} Chinese/English sentences`);
    
    // Load links
    console.log('  Loading translation links...');
    const linksContent = fs.readFileSync(linksFile, 'utf8');
    const linkLines = linksContent.split('\n');
    
    const examples = [];
    const seenPairs = new Set();
    
    for (const line of linkLines) {
      if (!line) continue;
      const parts = line.split('\t');
      if (parts.length < 2) continue;
      
      const [id1, id2] = parts;
      
      const sent1 = sentences[id1];
      const sent2 = sentences[id2];
      
      if (!sent1 || !sent2) continue;
      
      // Check if one is Chinese and other is English
      let zh, en;
      if (sent1.lang === 'cmn' && sent2.lang === 'eng') {
        zh = sent1.text;
        en = sent2.text;
      } else if (sent1.lang === 'eng' && sent2.lang === 'cmn') {
        zh = sent2.text;
        en = sent1.text;
      } else {
        continue;
      }
      
      // Deduplicate
      const pairKey = `${zh}|||${en}`;
      if (seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);
      
      examples.push({ zh, en });
      
      if (examples.length % 10000 === 0) {
        console.log(`  Processed ${examples.length} pairs...`);
      }
    }
    
    console.log(`\n✅ Found ${examples.length} Chinese-English sentence pairs!\n`);
    
    // Create index by character
    console.log('📑 Creating character index...');
    const index = {};
    
    for (const example of examples) {
      for (const char of example.zh) {
        if (!index[char]) {
          index[char] = [];
        }
        // Limit to 20 examples per character to keep file size reasonable
        if (index[char].length < 20) {
          index[char].push(example);
        }
      }
    }
    
    console.log(`  Indexed ${Object.keys(index).length} unique characters\n`);
    
    // Save examples
    const examplesPath = path.join(ROOT, 'public', 'examples.json');
    const indexPath = path.join(ROOT, 'public', 'examples-index.json');
    
    // Save all examples
    fs.writeFileSync(examplesPath, JSON.stringify(examples, null, 2));
    console.log(`✅ Saved ${examples.length} examples to: examples.json`);
    
    // Save index
    fs.writeFileSync(indexPath, JSON.stringify(index, null, 2));
    console.log(`✅ Saved index for ${Object.keys(index).length} characters to: examples-index.json`);
    
    // Statistics
    console.log(`\n📊 Statistics:`);
    console.log(`   Total sentence pairs: ${examples.length.toLocaleString()}`);
    console.log(`   Unique characters indexed: ${Object.keys(index).length.toLocaleString()}`);
    console.log(`   Average examples per character: ${(examples.length / Object.keys(index).length).toFixed(1)}`);
    
    // Sample coverage
    const testChars = ['超', '级', '的', '我', '你', '是', '学', '习'];
    console.log(`\n📈 Sample coverage:`);
    for (const char of testChars) {
      const count = index[char] ? index[char].length : 0;
      console.log(`   "${char}": ${count} examples`);
    }
    
    // Cleanup
    console.log(`\n🧹 Cleaning up temporary files...`);
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
    console.log(`✅ Done!`);
    
    console.log(`\n🎉 Success! Your app now has examples for virtually ALL Chinese words!`);
    console.log(`\n📝 Next: Restart your dev server to see the changes`);
    console.log(`   pnpm dev\n`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.log('\n💡 Falling back to curated examples...');
    
    // If download fails, run the curated version
    const { execSync } = await import('child_process');
    execSync('node scripts/download_tatoeba.mjs', { stdio: 'inherit' });
  }
}

main();

