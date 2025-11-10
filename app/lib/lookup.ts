interface DictEntry {
  trad: string;
  simp: string;
  pinyin: string;
  meanings: string[];
  hsk?: number;
}

interface Example {
  zh: string;
  en: string;
}

interface LookupResult {
  meanings: string[];
  entries: DictEntry[];
  hskLevel: number | null;
  examples: Example[];
}

export async function lookup(q: string): Promise<LookupResult> {
  if (!q) return { meanings: [], entries: [], hskLevel: null, examples: [] };
  
  const shardOf = (ch: string) => ch.codePointAt(0)!.toString(16).padStart(4, '0').slice(0, 2);

  const s = shardOf(q[0]!);
  const idx = await fetch(`/dict/${s}.json`).then(r => r.json()).catch(() => ({} as any));
  let res: DictEntry[] = (idx as any)[q] || [];

  if (!res.length && q.length > 1) {
    const parts = await Promise.all(
      [...q].map(async c => {
        const j = await fetch(`/dict/${shardOf(c)}.json`).then(r => r.json()).catch(() => ({}));
        return j[c] || [];
      })
    );
    res = parts.flat();
  }

  const seen = new Set<string>();
  const meanings: string[] = [];
  let hskLevel: number | null = null;

  for (const r of res) {
    // Get HSK level (prefer the lowest/earliest level)
    if (r.hsk && (hskLevel === null || r.hsk < hskLevel)) {
      hskLevel = r.hsk;
    }
    
    for (const m of r.meanings) {
      if (!seen.has(m)) { 
        seen.add(m); 
        meanings.push(m); 
      }
    }
  }

  // Fetch examples for the characters in the query
  let examples: Example[] = [];
  try {
    const [examplesData, examplesIndex] = await Promise.all([
      fetch('/examples.json').then(r => r.json()).catch(() => []),
      fetch('/examples-index.json').then(r => r.json()).catch(() => ({}))
    ]);
    
    // Collect example indices for all characters in query
    const exampleIndices = new Set<number>();
    for (const char of q) {
      if (examplesIndex[char]) {
        for (const idx of examplesIndex[char].slice(0, 3)) {
          exampleIndices.add(idx);
          if (exampleIndices.size >= 5) break;
        }
      }
      if (exampleIndices.size >= 5) break;
    }
    
    examples = Array.from(exampleIndices)
      .map(idx => examplesData[idx])
      .filter(Boolean)
      .slice(0, 5);
  } catch (e) {
    // Examples are optional
  }

  return { 
    meanings: meanings.slice(0, 16), 
    entries: res.slice(0, 8),
    hskLevel,
    examples
  };
}
