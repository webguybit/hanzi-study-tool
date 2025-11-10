'use client';
import { useEffect, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import pinyin from 'pinyin';
import { lookup } from './lib/lookup';

const tone = (t:string) => pinyin(t, { style: pinyin.STYLE_TONE }).flat().join(' ');

export default function Home() {
  const [q, setQ] = useState('好');
  const [py, setPy] = useState('');
  const [meanings, setMeanings] = useState<string[]>([]);
  const [examples, setExamples] = useState<Array<{zh: string, en: string}>>([]);
  const [hskLevel, setHskLevel] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [strokeError, setStrokeError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const writerRef = useRef<any>(null);

  useEffect(() => {
    if (!q) return;
    
    setIsLoading(true);
    setStrokeError(null);
    setPy(tone(q));
    
    // Lookup dictionary
    lookup(q).then(d => {
      setMeanings(d.meanings);
      setHskLevel(d.hskLevel || null);
      setIsLoading(false);
    }).catch(() => {
      setMeanings([]);
      setHskLevel(null);
      setIsLoading(false);
    });

    // Lookup examples
    fetch(`/examples.json`)
      .then(r => r.json())
      .then((data: Array<{zh: string, en: string}>) => {
        const filtered = data.filter(ex => ex.zh.includes(q)).slice(0, 5);
        setExamples(filtered);
      })
      .catch(() => setExamples([]));

    // Stroke animation (first character only)
    if (!canvasRef.current) return;
    
    // Clear previous content and error
    canvasRef.current.innerHTML = '';
    
    const char = q[0]!;
    
    // First check if stroke data exists
    fetch(`/hanzi-data/${encodeURIComponent(char)}.json`, { method: 'HEAD' })
      .then(response => {
        if (!response.ok) {
          throw new Error('Stroke data not found');
        }
        
        // Data exists, create the writer
        const w = HanziWriter.create(canvasRef.current!, char, {
          width: 220, 
          height: 220, 
          showOutline: true,
          strokeAnimationSpeed: 1,
          delayBetweenStrokes: 200,
          charDataLoader: (char, ok, err) => {
            fetch(`/hanzi-data/${encodeURIComponent(char)}.json`)
              .then(r => r.json())
              .then(ok)
              .catch(err);
          }
        });
        
        writerRef.current = w;
        w.loopCharacterAnimation();
        setStrokeError(null);
      })
      .catch(() => {
        // Stroke data not available
        setStrokeError(`Stroke data not available for "${char}"`);
        writerRef.current = null;
        
        // Show placeholder
        if (canvasRef.current) {
          canvasRef.current.innerHTML = `
            <div style="width: 220px; height: 220px; display: flex; align-items: center; justify-content: center; flex-direction: column; background: #f5f5f5; border-radius: 4px;">
              <div style="font-size: 80px; color: #999; margin-bottom: 10px;">${char}</div>
              <div style="font-size: 12px; color: #999; text-align: center; padding: 0 20px;">Stroke data not downloaded</div>
            </div>
          `;
        }
      });
    
    return () => { 
      if (writerRef.current) {
        try {
          writerRef.current.hideCharacter();
        } catch (e) {
          // Ignore errors during cleanup
        }
      }
    };
  }, [q]);

  const handleAnimate = () => {
    if (writerRef.current) {
      try {
        writerRef.current.animateCharacter();
      } catch (e) {
        console.error('Animation error:', e);
      }
    }
  };

  const handleQuiz = () => {
    if (writerRef.current) {
      try {
        writerRef.current.quiz();
      } catch (e) {
        console.error('Quiz error:', e);
      }
    }
  };

  return (
    <main style={{
      maxWidth: 960, 
      margin: '0 auto', 
      padding: 20,
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{textAlign: 'center', marginBottom: 30}}>
        <h1 style={{fontSize: 36, margin: '10px 0', color: '#1a1a1a'}}>
          汉字助手 <span style={{fontSize: 24, color: '#666'}}>ZH Helper</span>
        </h1>
        <p style={{color: '#666', fontSize: 14, margin: 0}}>
          Offline Chinese Learning Tool • Translation • Pinyin • Stroke Animation • Examples
        </p>
      </div>

      <input
        value={q}
        onChange={e=>setQ(e.target.value.trim())}
        placeholder="输入汉字或词... (Type Chinese characters)"
        style={{
          width:'100%',
          padding: 15,
          fontSize:'1.3rem',
          border: '2px solid #e0e0e0',
          borderRadius: 8,
          outline: 'none',
          transition: 'border-color 0.2s',
          boxSizing: 'border-box'
        }}
        onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
        onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
      />

      {isLoading && (
        <div style={{textAlign: 'center', padding: 20, color: '#666'}}>
          Loading...
        </div>
      )}

      <div style={{
        display:'grid', 
        gridTemplateColumns: 'minmax(280px, 1fr) 2fr',
        gap: 30, 
        marginTop: 30
      }}>
        {/* Stroke Animation Panel */}
        <div style={{
          border: '1px solid #e0e0e0',
          borderRadius: 8,
          padding: 20,
          backgroundColor: '#fafafa'
        }}>
          <h2 style={{fontSize: 18, marginTop: 0, marginBottom: 15}}>
            Stroke Order Animation
          </h2>
          <div 
            ref={canvasRef} 
            style={{
              border:'2px solid #ddd', 
              borderRadius: 4,
              backgroundColor: 'white',
              marginBottom: 15
            }} 
          />
          <div style={{fontSize: 12, color: '#666', marginBottom: 10}}>
            {strokeError ? (
              <span style={{color: '#ff9800'}}>
                ⚠️ {strokeError}
              </span>
            ) : (
              <>Character: <strong>{q[0]}</strong></>
            )}
          </div>
          {!strokeError && (
            <div style={{display: 'flex', gap: 10}}>
              <button 
                onClick={handleAnimate}
                disabled={!writerRef.current}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  backgroundColor: writerRef.current ? '#4CAF50' : '#ccc',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  cursor: writerRef.current ? 'pointer' : 'not-allowed',
                  fontSize: 13
                }}
              >
                ▶ Animate
              </button>
              <button 
                onClick={handleQuiz}
                disabled={!writerRef.current}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  backgroundColor: writerRef.current ? '#2196F3' : '#ccc',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  cursor: writerRef.current ? 'pointer' : 'not-allowed',
                  fontSize: 13
                }}
              >
                ✏️ Quiz Me
              </button>
            </div>
          )}
          {strokeError && (
            <div style={{
              padding: 10,
              backgroundColor: '#fff3e0',
              borderRadius: 4,
              fontSize: 11,
              color: '#666',
              marginTop: 10
            }}>
              <strong>💡 To add stroke data:</strong><br/>
              Run <code style={{
                background: '#f5f5f5',
                padding: '2px 6px',
                borderRadius: 3,
                fontFamily: 'monospace'
              }}>pnpm download:strokes</code>
            </div>
          )}
        </div>

        {/* Information Panel */}
        <div>
          {/* Pinyin & HSK Level */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 15,
            marginBottom: 20
          }}>
            <div>
              <div style={{fontSize: 13, color: '#666', marginBottom: 5}}>Pinyin</div>
              <div style={{fontSize: 28, fontWeight: 'bold', color: '#1a1a1a'}}>
                {py || '—'}
              </div>
            </div>
            {hskLevel && (
              <div style={{
                padding: '8px 16px',
                backgroundColor: getHskColor(hskLevel),
                color: 'white',
                borderRadius: 20,
                fontSize: 14,
                fontWeight: 'bold',
                marginLeft: 'auto'
              }}>
                HSK {hskLevel}
              </div>
            )}
          </div>

          {/* Meanings */}
          <div style={{marginBottom: 25}}>
            <h3 style={{fontSize: 16, marginTop: 0, marginBottom: 10, color: '#1a1a1a'}}>
              📖 Meanings
            </h3>
            {meanings.length ? (
              <ul style={{
                margin: 0, 
                paddingLeft: 20,
                listStyle: 'none'
              }}>
                {meanings.map((m, i) => (
                  <li key={i} style={{
                    marginBottom: 8,
                    paddingLeft: 20,
                    position: 'relative',
                    fontSize: 15,
                    lineHeight: 1.6
                  }}>
                    <span style={{
                      position: 'absolute',
                      left: 0,
                      color: '#4CAF50'
                    }}>•</span>
                    {m}
                  </li>
                ))}
              </ul>
            ) : (
              <div>
                <div style={{color: '#999', fontSize: 14, marginBottom: 10}}>
                  No meanings found in dictionary
                </div>
                <div style={{
                  padding: 10,
                  backgroundColor: '#fff3e0',
                  borderRadius: 4,
                  fontSize: 11,
                  color: '#666'
                }}>
                  <strong>💡 To add full dictionary:</strong><br/>
                  Download full CEDICT (see README.md)
                </div>
              </div>
            )}
          </div>

          {/* Example Sentences */}
          <div>
            <h3 style={{fontSize: 16, marginTop: 0, marginBottom: 10, color: '#1a1a1a'}}>
              💬 Example Sentences
            </h3>
            {examples.length ? (
              <div>
                {examples.map((ex, i) => (
                  <div key={i} style={{
                    marginBottom: 15,
                    padding: 12,
                    backgroundColor: '#f5f5f5',
                    borderRadius: 6,
                    borderLeft: '3px solid #4CAF50'
                  }}>
                    <div style={{fontSize: 15, marginBottom: 5, color: '#1a1a1a'}}>
                      {ex.zh}
                    </div>
                    <div style={{fontSize: 13, color: '#666'}}>
                      {ex.en}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <div style={{color: '#999', fontSize: 14, marginBottom: 10}}>
                  No example sentences available
                </div>
                <div style={{
                  padding: 10,
                  backgroundColor: '#e3f2fd',
                  borderRadius: 4,
                  fontSize: 11,
                  color: '#666'
                }}>
                  <strong>💡 To add examples:</strong><br/>
                  Edit <code style={{
                    background: '#f5f5f5',
                    padding: '2px 6px',
                    borderRadius: 3,
                    fontFamily: 'monospace'
                  }}>scripts/download_hsk_data.mjs</code>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        marginTop: 40,
        paddingTop: 20,
        borderTop: '1px solid #e0e0e0',
        textAlign: 'center',
        fontSize: 12,
        color: '#999'
      }}>
        <p>
          Fully offline • CC-CEDICT Dictionary • Hanzi Writer • HSK Levels 1-9
        </p>
      </div>
    </main>
  );
}

function getHskColor(level: number): string {
  const colors: Record<number, string> = {
    1: '#4CAF50',  // Green
    2: '#8BC34A',  // Light Green
    3: '#FFC107',  // Amber
    4: '#FF9800',  // Orange
    5: '#FF5722',  // Deep Orange
    6: '#F44336',  // Red
    7: '#E91E63',  // Pink
    8: '#9C27B0',  // Purple
    9: '#673AB7',  // Deep Purple
  };
  return colors[level] || '#666';
}
