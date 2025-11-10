import fs from 'fs';
import path from 'path';

const SRC = 'data/cedict_ts.u8';
const OUTDIR = 'public/dict';
const HSK_MAP_PATH = 'public/hsk-map.json';

fs.mkdirSync(OUTDIR, { recursive: true });

const re = /^(\S+)\s+(\S+)\s+\[(.*?)\]\s+\/(.*)\/\s*$/;
const buckets = {};

// Load HSK mapping if it exists
let hskMap = {};
if (fs.existsSync(HSK_MAP_PATH)) {
  hskMap = JSON.parse(fs.readFileSync(HSK_MAP_PATH, 'utf8'));
  console.log(`📚 Loaded HSK mapping: ${Object.keys(hskMap).length} characters`);
}

const lines = fs.readFileSync(SRC, 'utf8').split('\n');
for (const line of lines) {
  if (!line || line[0] === '#') continue;
  const m = line.match(re);
  if (!m) continue;
  const [_, trad, simp, pin, gloss] = m;
  const meanings = gloss.split('/').filter(Boolean);
  
  for (const key of [trad, simp]) {
    const cp = key.codePointAt(0);
    if (cp == null) continue;
    const bucket = cp.toString(16).padStart(4, '0').slice(0, 2);
    (buckets[bucket] ||= {});
    
    // Check if this character or word has an HSK level
    let hskLevel = null;
    
    // For single characters, use the HSK map directly
    if (key.length === 1 && hskMap[key]) {
      hskLevel = hskMap[key];
    } else if (key.length > 1) {
      // For words, find the highest HSK level of component characters
      const levels = [...key].map(c => hskMap[c]).filter(Boolean);
      if (levels.length > 0) {
        hskLevel = Math.max(...levels);
      }
    }
    
    const entry = { 
      trad, 
      simp, 
      pinyin: pin, 
      meanings
    };
    
    // Add HSK level if found
    if (hskLevel) {
      entry.hsk = hskLevel;
    }
    
    (buckets[bucket][key] ||= []).push(entry);
  }
}

for (const [b, obj] of Object.entries(buckets)) {
  fs.writeFileSync(path.join(OUTDIR, `${b}.json`), JSON.stringify(obj));
}

console.log(`✅ Sharded dictionary written to ${OUTDIR}`);
console.log(`   Total shards: ${Object.keys(buckets).length}`);

// Count entries with HSK levels
let totalEntries = 0;
let entriesWithHSK = 0;
for (const bucket of Object.values(buckets)) {
  for (const entries of Object.values(bucket)) {
    for (const entry of entries) {
      totalEntries++;
      if (entry.hsk) entriesWithHSK++;
    }
  }
}

console.log(`   Total dictionary entries: ${totalEntries}`);
console.log(`   Entries with HSK levels: ${entriesWithHSK}`);
console.log(`   Coverage: ${((entriesWithHSK/totalEntries)*100).toFixed(1)}%`);
