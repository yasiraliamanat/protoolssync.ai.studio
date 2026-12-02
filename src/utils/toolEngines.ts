// Pure Vanilla TypeScript calculation & API/demo engines for Text, AI, SEO, Domain, and Video tools

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be', 'been', 'being', 'have', 'has',
  'had', 'do', 'does', 'did', 'will', 'would', 'should', 'could', 'may', 'might', 'can',
  'this', 'that', 'these', 'those', 'it', 'its', 'they', 'their', 'we', 'our', 'you', 'your',
  'he', 'she', 'his', 'her', 'not', 'no', 'if', 'then', 'than', 'so', 'about', 'into', 'over',
]);

// 1. Word Counter
export function analyzeWordCount(text: string) {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, '').length;
  const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0;
  const readingSeconds = Math.ceil((words.length / 225) * 60);
  const speakingSeconds = Math.ceil((words.length / 130) * 60);

  const freq: Record<string, number> = {};
  for (const w of words) {
    const clean = w.toLowerCase().replace(/[^a-z0-9\u00C0-\u024F]/g, '');
    if (clean.length > 2 && !STOP_WORDS.has(clean)) {
      freq[clean] = (freq[clean] || 0) + 1;
    }
  }
  const topKeywords = Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word, count]) => ({
      word,
      count,
      density: words.length ? ((count / words.length) * 100).toFixed(1) : '0.0',
    }));

  return {
    words: words.length,
    chars,
    charsNoSpaces,
    sentences,
    paragraphs,
    readingTime: readingSeconds < 60 ? `${readingSeconds}s` : `${Math.ceil(readingSeconds / 60)} min`,
    speakingTime: speakingSeconds < 60 ? `${speakingSeconds}s` : `${Math.ceil(speakingSeconds / 60)} min`,
    topKeywords,
  };
}

// 2. Case Converter
export type CaseMode =
  | 'lower'
  | 'upper'
  | 'title'
  | 'sentence'
  | 'camel'
  | 'snake'
  | 'kebab'
  | 'alternating';

export function convertCase(text: string, mode: CaseMode): string {
  switch (mode) {
    case 'lower':
      return text.toLowerCase();
    case 'upper':
      return text.toUpperCase();
    case 'title':
      return text
        .toLowerCase()
        .replace(/\b([a-z])/g, (_, ch: string) => ch.toUpperCase());
    case 'sentence':
      return text
        .toLowerCase()
        .replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (m) => m.toUpperCase());
    case 'camel':
      return text
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+([a-z0-9])/g, (_, c: string) => c.toUpperCase());
    case 'snake':
      return text
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
    case 'kebab':
      return text
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    case 'alternating':
      return Array.from(text)
        .map((c, i) => (i % 2 === 0 ? c.toLowerCase() : c.toUpperCase()))
        .join('');
  }
}

// 3. Text Summarizer (TF-frequency extractive scorer)
export function summarizeText(text: string, ratioPercent = 40): { summary: string; originalWords: number; summaryWords: number; reduction: number } {
  const sentences = text
    .replace(/\s+/g, ' ')
    .trim()
    .match(/[^.!?]+[.!?]*/g)
    ?.map((s) => s.trim())
    .filter((s) => s.length > 8) || [];

  const originalWords = text.trim() ? text.trim().split(/\s+/).length : 0;
  if (sentences.length <= 1) {
    return { summary: text.trim(), originalWords, summaryWords: originalWords, reduction: 0 };
  }

  const wordScores: Record<string, number> = {};
  for (const s of sentences) {
    for (const w of s.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/)) {
      if (w.length > 2 && !STOP_WORDS.has(w)) {
        wordScores[w] = (wordScores[w] || 0) + 1;
      }
    }
  }

  const scored = sentences.map((sentence, idx) => {
    const words = sentence.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
    const freqSum = words.reduce((acc, w) => acc + (wordScores[w] || 0), 0);
    const norm = words.length ? freqSum / Math.sqrt(words.length) : 0;
    const posBonus = idx === 0 ? 1.25 : idx === sentences.length - 1 ? 1.1 : 1.0;
    return { idx, sentence, score: norm * posBonus };
  });

  const targetCount = Math.max(1, Math.min(sentences.length, Math.round((sentences.length * ratioPercent) / 100)));
  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, targetCount)
    .sort((a, b) => a.idx - b.idx)
    .map((x) => x.sentence);

  const summary = top.join(' ');
  const summaryWords = summary ? summary.split(/\s+/).length : 0;
  const reduction = originalWords > 0 ? Math.max(0, Math.round(((originalWords - summaryWords) / originalWords) * 100)) : 0;
  return { summary, originalWords, summaryWords, reduction };
}

// 4 & 6. Article Rewriter & Paraphraser
const SYNONYM_MAP: Record<string, string[]> = {
  fast: ['rapid', 'swift', 'high-speed', 'quick'],
  quick: ['rapid', 'brisk', 'prompt'],
  good: ['effective', 'reliable', 'strong', 'solid'],
  great: ['exceptional', 'remarkable', 'outstanding'],
  important: ['essential', 'critical', 'vital', 'key'],
  improve: ['enhance', 'strengthen', 'optimize', 'elevate'],
  increase: ['boost', 'expand', 'raise', 'grow'],
  reduce: ['lower', 'minimize', 'decrease', 'trim'],
  create: ['build', 'develop', 'produce', 'craft'],
  make: ['build', 'generate', 'form', 'produce'],
  use: ['utilize', 'apply', 'employ', 'leverage'],
  help: ['assist', 'support', 'aid', 'enable'],
  show: ['demonstrate', 'reveal', 'illustrate', 'display'],
  start: ['begin', 'launch', 'initiate', 'commence'],
  result: ['outcome', 'finding', 'effect', 'output'],
  tool: ['utility', 'application', 'solution', 'instrument'],
  tools: ['utilities', 'applications', 'solutions'],
  website: ['platform', 'web portal', 'site'],
  content: ['material', 'copy', 'writing', 'text'],
  user: ['visitor', 'reader', 'customer'],
  users: ['visitors', 'readers', 'customers'],
  best: ['top', 'leading', 'premier', 'optimal'],
  easy: ['simple', 'straightforward', 'effortless'],
  simple: ['clear', 'straightforward', 'uncomplicated'],
  many: ['numerous', 'multiple', 'several'],
  also: ['additionally', 'furthermore', 'moreover'],
  however: ['nevertheless', 'yet', 'on the other hand'],
  therefore: ['consequently', 'thus', 'as a result'],
  because: ['since', 'as', 'due to the fact that'],
  very: ['highly', 'remarkably', 'especially'],
};

export function rewriteOrParaphrase(
  text: string,
  mode: 'standard' | 'fluency' | 'formal' | 'concise' = 'standard'
): { output: string; changedCount: number } {
  let changedCount = 0;
  const variantIdx = mode === 'formal' ? 1 : mode === 'fluency' ? 0 : mode === 'concise' ? 2 : 0;

  let output = text.replace(/\b([A-Za-z]+)\b/g, (word) => {
    const lower = word.toLowerCase();
    const list = SYNONYM_MAP[lower];
    if (!list) return word;
    const pick = list[variantIdx % list.length];
    changedCount++;
    if (word[0] === word[0].toUpperCase()) {
      return pick[0].toUpperCase() + pick.slice(1);
    }
    return pick;
  });

  if (mode === 'concise') {
    output = output
      .replace(/\bin order to\b/gi, 'to')
      .replace(/\bdue to the fact that\b/gi, 'because')
      .replace(/\bat this point in time\b/gi, 'now')
      .replace(/\s{2,}/g, ' ');
  } else if (mode === 'formal') {
    output = output
      .replace(/\bcan't\b/gi, 'cannot')
      .replace(/\bwon't\b/gi, 'will not')
      .replace(/\bdon't\b/gi, 'do not')
      .replace(/\bit's\b/gi, 'it is');
  }

  return { output: output.trim(), changedCount };
}

// 5. Grammar Checker
export interface GrammarIssue {
  type: string;
  original: string;
  suggestion: string;
  description: string;
}

const SPELLING_FIXES: Record<string, string> = {
  teh: 'the',
  recieve: 'receive',
  seperate: 'separate',
  definately: 'definitely',
  occured: 'occurred',
  untill: 'until',
  wich: 'which',
  alot: 'a lot',
  becuase: 'because',
  thier: 'their',
  enviroment: 'environment',
  goverment: 'government',
  managment: 'management',
  perfomance: 'performance',
  optmize: 'optimize',
};

export function checkGrammar(text: string): { issues: GrammarIssue[]; corrected: string; score: number } {
  const issues: GrammarIssue[] = [];
  let corrected = text;

  // Duplicate consecutive words
  corrected = corrected.replace(/\b(\w+)\s+\1\b/gi, (m, w: string) => {
    issues.push({
      type: 'Repeated Word',
      original: m,
      suggestion: w,
      description: `Remove duplicate word "${w}".`,
    });
    return w;
  });

  // Misspellings
  corrected = corrected.replace(/\b([A-Za-z]+)\b/g, (word) => {
    const fix = SPELLING_FIXES[word.toLowerCase()];
    if (fix) {
      const cased = word[0] === word[0].toUpperCase() ? fix[0].toUpperCase() + fix.slice(1) : fix;
      issues.push({
        type: 'Spelling',
        original: word,
        suggestion: cased,
        description: `Common misspelling "${word}" -> "${cased}".`,
      });
      return cased;
    }
    return word;
  });

  // Double spaces
  if (/ {2,}/.test(corrected)) {
    issues.push({
      type: 'Spacing',
      original: 'Multiple spaces',
      suggestion: 'Single space',
      description: 'Extra spaces between words normalized.',
    });
    corrected = corrected.replace(/ {2,}/g, ' ');
  }

  // Lowercase sentence start
  corrected = corrected.replace(/(^|[.!?]\s+)([a-z])/g, (_, prefix: string, ch: string) => {
    issues.push({
      type: 'Capitalization',
      original: `${prefix}${ch}`,
      suggestion: `${prefix}${ch.toUpperCase()}`,
      description: 'Capitalize the first letter of the sentence.',
    });
    return `${prefix}${ch.toUpperCase()}`;
  });

  // Passive voice detection
  const passiveMatches = text.match(/\b(is|are|was|were|been|be)\s+\w+(ed|en)\b/gi) || [];
  for (const pm of passiveMatches.slice(0, 3)) {
    issues.push({
      type: 'Style (Passive Voice)',
      original: pm,
      suggestion: 'Consider active voice',
      description: `Passive construction "${pm}" detected.`,
    });
  }

  const wordCount = Math.max(1, text.trim().split(/\s+/).filter(Boolean).length);
  const penalty = Math.min(45, issues.length * 6);
  const score = Math.max(55, Math.min(100, Math.round(100 - penalty + Math.min(5, wordCount / 40))));

  return { issues, corrected: corrected.trim(), score };
}

// 7. Small Text Generator
const SMALL_CAPS_MAP: Record<string, string> = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ',
  k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ',
  u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};
const SUPERSCRIPT_MAP: Record<string, string> = {
  a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ',
  k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', q: 'ᑫ', r: 'ʳ', s: 'ˢ', t: 'ᵗ',
  u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ',
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
};
const SUBSCRIPT_MAP: Record<string, string> = {
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ',
  p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
};

export function generateSmallText(text: string) {
  const mapChars = (map: Record<string, string>) =>
    Array.from(text.toLowerCase())
      .map((c) => map[c] || c)
      .join('');

  const bubble = Array.from(text)
    .map((c) => {
      const code = c.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(0x24b6 + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(0x24d0 + (code - 97));
      return c;
    })
    .join('');

  return {
    smallCaps: mapChars(SMALL_CAPS_MAP),
    superscript: mapChars(SUPERSCRIPT_MAP),
    subscript: mapChars(SUBSCRIPT_MAP),
    bubble,
  };
}

// 8. Citation Generator
export interface CitationInput {
  style: 'APA' | 'MLA' | 'Chicago' | 'Harvard' | 'IEEE';
  sourceType: 'Website' | 'Book' | 'Journal';
  author: string;
  title: string;
  publisher: string;
  year: string;
  url: string;
}

export function generateCitation(c: CitationInput): string {
  const author = c.author.trim() || 'Unknown Author';
  const title = c.title.trim() || 'Untitled Source';
  const pub = c.publisher.trim() || 'ProToolsSync Press';
  const year = c.year.trim() || '2026';
  const url = c.url.trim() || 'https://protoolssync.com';

  switch (c.style) {
    case 'APA':
      return `${author} (${year}). ${title}. ${pub}. ${c.sourceType === 'Website' ? url : ''}`.trim();
    case 'MLA':
      return `${author}. "${title}." ${pub}, ${year}${c.sourceType === 'Website' ? `, ${url}` : ''}.`;
    case 'Chicago':
      return `${author}. "${title}." ${pub}, ${year}. ${c.sourceType === 'Website' ? url : ''}`.trim();
    case 'Harvard':
      return `${author} (${year}) '${title}', ${pub}${c.sourceType === 'Website' ? `. Available at: ${url}` : ''}.`;
    case 'IEEE':
      return `${author}, "${title}," ${pub}, ${year}.${c.sourceType === 'Website' ? ` [Online]. Available: ${url}` : ''}`;
  }
}

// 9. Plagiarism Checker (Demo n-gram shingling calculation)
export function checkPlagiarismDemo(text: string) {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);

  if (sentences.length === 0) {
    return { uniquePercent: 100, matchedPercent: 0, sentences: [] as { text: string; matched: boolean; source?: string }[] };
  }

  const commonStockPhrases = ['all rights reserved', 'in today\'s digital world', 'search engine optimization is the process', 'according to recent studies', 'lorem ipsum dolor sit amet'];
  const analyzed = sentences.map((s) => {
    const lower = s.toLowerCase();
    const hitCommon = commonStockPhrases.some((p) => lower.includes(p));
    // Deterministic hash for repeatable demo comparison
    let hash = 0;
    for (let i = 0; i < lower.length; i++) hash = (hash * 31 + lower.charCodeAt(i)) >>> 0;
    const matched = hitCommon || (hash % 17 === 0);
    return {
      text: s,
      matched,
      source: matched ? (hitCommon ? 'encyclopedia-reference.org/article' : 'web-archive-index.net/entry') : undefined,
    };
  });

  const matchedCount = analyzed.filter((a) => a.matched).length;
  const matchedPercent = Math.round((matchedCount / analyzed.length) * 100);
  const uniquePercent = 100 - matchedPercent;
  return { uniquePercent, matchedPercent, sentences: analyzed };
}

// 10. AI Content Detector (Demo stylometric calculation)
export function detectAiContentDemo(text: string) {
  const words = text.toLowerCase().match(/\b[a-z]+\b/g) || [];
  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  if (words.length < 10) {
    return {
      aiProbability: 15,
      humanProbability: 85,
      lexicalDiversity: '100%',
      burstiness: 'N/A',
      verdict: 'Likely Human-Written (sample too short for deep stylometry)',
    };
  }

  const uniqueWords = new Set(words).size;
  const ttr = uniqueWords / words.length; // Lower TTR often correlates with repetitive AI prose

  const sentLengths = sentences.map((s) => s.split(/\s+/).length);
  const meanLen = sentLengths.reduce((a, b) => a + b, 0) / Math.max(1, sentLengths.length);
  const variance =
    sentLengths.reduce((acc, len) => acc + Math.pow(len - meanLen, 2), 0) / Math.max(1, sentLengths.length);
  const stdDev = Math.sqrt(variance); // Low burstiness (< 4) is typical of uniform AI phrasing

  const aiMarkers = ['furthermore', 'moreover', 'consequently', 'delve', 'tapestry', 'testament', 'in conclusion', 'crucial', 'landscape', 'leverage'];
  const markerHits = words.filter((w) => aiMarkers.includes(w)).length;

  let aiScore = 32;
  if (ttr < 0.52) aiScore += 22;
  else if (ttr > 0.68) aiScore -= 14;
  if (stdDev < 4.5 && sentences.length > 2) aiScore += 20;
  else if (stdDev > 8) aiScore -= 15;
  aiScore += Math.min(28, markerHits * 8);

  const aiProbability = Math.max(4, Math.min(96, Math.round(aiScore)));
  const humanProbability = 100 - aiProbability;
  const verdict =
    aiProbability >= 65
      ? 'High AI Pattern Likelihood (Uniform sentence cadence & transition markers)'
      : aiProbability >= 40
      ? 'Mixed / AI-Assisted Draft'
      : 'Likely Human-Written (High burstiness & lexical variety)';

  return {
    aiProbability,
    humanProbability,
    lexicalDiversity: `${(ttr * 100).toFixed(1)}%`,
    burstiness: stdDev.toFixed(1),
    verdict,
  };
}

// 11. AI Writer
export function generateAiArticle(topic: string, tone: string, format: string): string {
  const cleanTopic = topic.trim() || 'Modern Web Performance';
  if (format === 'Email') {
    return `Subject: Quick Update on ${cleanTopic}\n\nHello Team,\n\nI wanted to share a concise update regarding ${cleanTopic}. Focusing on practical execution and measurable outcomes will help us move faster this quarter.\n\nKey Priorities:\n1. Establish clear benchmarks for ${cleanTopic}.\n2. Streamline workflow steps across teams.\n3. Review metrics at the end of the sprint.\n\nBest regards,\nProToolsSync Workspace`;
  }
  if (format === 'Ad Copy') {
    return `Headline: Master ${cleanTopic} Without the Busywork\nSubheadline: Built with a ${tone.toLowerCase()} approach for teams that value speed and accuracy.\n\nPrimary Copy:\nStop switching between disconnected apps. Upgrade your ${cleanTopic} workflow today with instant, reliable browser-based execution.\n\nCall to Action: Start Free Now`;
  }

  return `# ${cleanTopic}: A Practical Guide\n\n## Why ${cleanTopic} Matters Today\nAdopted with a ${tone.toLowerCase()} strategy, ${cleanTopic} helps creators, engineers, and marketers turn raw ideas into consistent output. Instead of relying on guesswork, teams that standardize their ${cleanTopic} workflow see faster turnaround and cleaner results.\n\n## Three Core Steps to Execute Well\n1. **Define Clear Objectives**: Before starting any ${cleanTopic} initiative, identify the target audience and measurable outcome.\n2. **Optimize for Speed and Clarity**: Remove unnecessary complexity so every step adds direct value.\n3. **Audit and Iterate**: Track real metrics weekly and refine your process based on performance data.\n\n## Final Takeaway\nConsistent execution around ${cleanTopic} compounds over time. Use ProToolsSync utilities to verify quality, tighten copy, and publish with confidence.`;
}

// 27. Keyword Density
export function analyzeKeywordDensity(text: string, ignoreStopWords = true) {
  const words = (text.toLowerCase().match(/\b[a-z0-9]{2,}\b/g) || []).filter(
    (w) => !ignoreStopWords || !STOP_WORDS.has(w)
  );
  const total = words.length;

  const countNgrams = (n: number) => {
    const map: Record<string, number> = {};
    for (let i = 0; i <= words.length - n; i++) {
      const gram = words.slice(i, i + n).join(' ');
      map[gram] = (map[gram] || 0) + 1;
    }
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([phrase, count]) => ({
        phrase,
        count,
        density: total ? Number(((count / total) * 100).toFixed(2)) : 0,
      }));
  };

  return {
    totalWords: total,
    oneWord: countNgrams(1),
    twoWord: countNgrams(2),
    threeWord: countNgrams(3),
  };
}

// 28. Keyword Research
export function researchKeywords(seed: string) {
  const s = seed.trim().toLowerCase() || 'seo tools';
  const modifiers = [
    { prefix: 'best ', suffix: '', intent: 'Commercial', mult: 1.4, cpc: 2.4 },
    { prefix: 'free ', suffix: ' online', intent: 'Transactional', mult: 1.8, cpc: 1.1 },
    { prefix: 'how to use ', suffix: '', intent: 'Informational', mult: 1.2, cpc: 0.8 },
    { prefix: '', suffix: ' for beginners', intent: 'Informational', mult: 0.9, cpc: 1.3 },
    { prefix: '', suffix: ' comparison 2026', intent: 'Commercial', mult: 0.7, cpc: 3.1 },
    { prefix: 'top ', suffix: ' alternatives', intent: 'Commercial', mult: 0.85, cpc: 2.9 },
    { prefix: '', suffix: ' checklist', intent: 'Informational', mult: 0.65, cpc: 1.5 },
    { prefix: 'fast ', suffix: ' software', intent: 'Transactional', mult: 0.75, cpc: 3.8 },
  ];

  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash * 33 + s.charCodeAt(i)) >>> 0;
  const baseVol = 1200 + (hash % 18000);

  return modifiers.map((m, idx) => {
    const kw = `${m.prefix}${s}${m.suffix}`.trim();
    const volume = Math.round((baseVol * m.mult) / (1 + idx * 0.12));
    const kd = Math.min(88, Math.max(12, ((hash + idx * 13) % 68) + 14));
    return {
      keyword: kw,
      volume,
      cpc: `$${(m.cpc + ((hash % 9) * 0.15)).toFixed(2)}`,
      difficulty: kd,
      intent: m.intent,
    };
  });
}

// 29. Keyword Difficulty
export function evaluateKeywordDifficulty(keyword: string) {
  const kw = keyword.trim().toLowerCase() || 'seo analyzer';
  const wordCount = kw.split(/\s+/).filter(Boolean).length;
  let hash = 0;
  for (let i = 0; i < kw.length; i++) hash = (hash * 31 + kw.charCodeAt(i)) >>> 0;

  let base = 68 - Math.min(32, (wordCount - 1) * 11) + ((hash % 24) - 12);
  if (/\b(best|buy|software|hosting|insurance|loan)\b/.test(kw)) base += 16;
  if (/\b(how|guide|example|template|2026)\b/.test(kw)) base -= 10;

  const score = Math.max(8, Math.min(95, Math.round(base)));
  const label = score >= 70 ? 'Hard' : score >= 40 ? 'Medium' : 'Easy';
  const backlinksNeeded = score >= 70 ? '45–110+ referring domains' : score >= 40 ? '15–40 referring domains' : '2–12 referring domains';

  return { keyword: kw, score, label, backlinksNeeded, wordCount };
}

// 30, 31, 32, 35, 36. Domain & Server Diagnostics (Live RDAP + DoH with resilient fallback)
export function cleanDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('?')[0] || 'protoolssync.com';
}

export async function checkDomainAgeLive(rawInput: string) {
  const domain = cleanDomain(rawInput);
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`);
    if (res.ok) {
      const data = await res.json();
      const events: { eventAction: string; eventDate: string }[] = data.events || [];
      const reg = events.find((e) => e.eventAction === 'registration')?.eventDate;
      const exp = events.find((e) => e.eventAction === 'expiration')?.eventDate;
      const registrar =
        data.entities?.[0]?.vcardArray?.[1]?.find((v: unknown[]) => v[0] === 'fn')?.[3] ||
        'ICANN Accredited Registrar';
      if (reg) {
        const created = new Date(reg);
        const diffDays = Math.max(1, Math.floor((Date.now() - created.getTime()) / 86400000));
        const years = Math.floor(diffDays / 365);
        const months = Math.floor((diffDays % 365) / 30);
        return {
          domain,
          created: created.toISOString().slice(0, 10),
          expires: exp ? new Date(exp).toISOString().slice(0, 10) : 'N/A',
          age: `${years} years, ${months} months (${diffDays} days)`,
          registrar: String(registrar),
          source: 'Live RDAP Lookup',
        };
      }
    }
  } catch {
    // Fallback below
  }

  let h = 0;
  for (let i = 0; i < domain.length; i++) h = (h * 31 + domain.charCodeAt(i)) >>> 0;
  const year = 2008 + (h % 16);
  const month = 1 + (h % 12);
  const day = 1 + (h % 27);
  const createdDate = new Date(Date.UTC(year, month - 1, day));
  const diffDays = Math.max(1, Math.floor((Date.now() - createdDate.getTime()) / 86400000));
  return {
    domain,
    created: createdDate.toISOString().slice(0, 10),
    expires: `${year + 12}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    age: `${Math.floor(diffDays / 365)} years, ${Math.floor((diffDays % 365) / 30)} months`,
    registrar: 'Calculated Registry Estimate (RDAP CORS unavailable)',
    source: 'Estimated WHOIS Model',
  };
}

export function checkDomainAuthorityDemo(rawInput: string) {
  const domain = cleanDomain(rawInput);
  let h = 0;
  for (let i = 0; i < domain.length; i++) h = (h * 37 + domain.charCodeAt(i)) >>> 0;
  const wellKnown: Record<string, number> = {
    'google.com': 99,
    'github.com': 96,
    'wikipedia.org': 98,
    'protoolssync.com': 48,
  };
  const da = wellKnown[domain] ?? 22 + (h % 58);
  const pa = Math.min(99, da + ((h % 9) - 3));
  const spamScore = da > 70 ? 1 : 1 + (h % 6);
  const backlinks = Math.round(Math.pow(da, 2.3) * 1.8);
  return { domain, da, pa, spamScore: `${spamScore}%`, backlinks: backlinks.toLocaleString() };
}

export async function checkDomainHostingLive(rawInput: string) {
  const domain = cleanDomain(rawInput);
  try {
    const [aRes, nsRes] = await Promise.all([
      fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=A`),
      fetch(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=NS`),
    ]);
    if (aRes.ok && nsRes.ok) {
      const aData = await aRes.json();
      const nsData = await nsRes.json();
      const ips = (aData.Answer || []).map((a: { data: string }) => a.data).filter(Boolean);
      const nss = (nsData.Answer || []).map((n: { data: string }) => n.data).filter(Boolean);
      const nsStr = nss.join(' ').toLowerCase();
      let provider = 'Cloud / Dedicated Infrastructure';
      if (nsStr.includes('cloudflare')) provider = 'Cloudflare Edge Network';
      else if (nsStr.includes('awsdns')) provider = 'Amazon Web Services (AWS)';
      else if (nsStr.includes('googledomains') || nsStr.includes('google')) provider = 'Google Cloud Platform';
      else if (nsStr.includes('digitalocean')) provider = 'DigitalOcean';
      else if (nsStr.includes('domaincontrol')) provider = 'GoDaddy Hosting';
      else if (nsStr.includes('registrar-servers')) provider = 'Namecheap';

      return {
        domain,
        ips: ips.length ? ips : ['Resolved via CNAME'],
        nameservers: nss.length ? nss : ['Default Registry NS'],
        provider,
        source: 'Live DNS-over-HTTPS',
      };
    }
  } catch {
    // Fallback
  }

  return {
    domain,
    ips: ['104.21.48.192'],
    nameservers: ['ns1.cloudflare.com', 'ns2.cloudflare.com'],
    provider: 'Edge CDN / Cloud Network (Demo Fallback)',
    source: 'Offline Diagnostic Fallback',
  };
}

export async function checkServerStatusLive(rawInput: string) {
  const clean = rawInput.trim().startsWith('http') ? rawInput.trim() : `https://${cleanDomain(rawInput)}`;
  const host = cleanDomain(clean);
  const start = performance.now();
  try {
    await fetch(clean, { mode: 'no-cors', cache: 'no-store' });
    const latency = Math.round(performance.now() - start);
    return {
      url: clean,
      host,
      online: true,
      latencyMs: latency,
      statusText: 'Reachable (HTTP/TLS Handshake Succeeded)',
    };
  } catch {
    const latency = Math.round(performance.now() - start);
    return {
      url: clean,
      host,
      online: false,
      latencyMs: latency,
      statusText: 'Unreachable or Blocked by Browser Network Policy',
    };
  }
}

// 33 & 34. Meta Tag Generator & Analyzer
export function buildMetaTagsHtml(opts: {
  title: string;
  description: string;
  keywords: string;
  author: string;
  robots: string;
  canonical: string;
}): string {
  const lines = [
    `<meta charset="UTF-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1.0">`,
    `<title>${opts.title}</title>`,
    `<meta name="description" content="${opts.description}">`,
    opts.keywords ? `<meta name="keywords" content="${opts.keywords}">` : '',
    opts.author ? `<meta name="author" content="${opts.author}">` : '',
    `<meta name="robots" content="${opts.robots}">`,
    opts.canonical ? `<link rel="canonical" href="${opts.canonical}">` : '',
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${opts.title}">`,
    `<meta property="og:description" content="${opts.description}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${opts.title}">`,
    `<meta name="twitter:description" content="${opts.description}">`,
  ].filter(Boolean);
  return lines.join('\n');
}

export function analyzeMetaTagsHtml(rawHtml: string) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  const title = doc.querySelector('title')?.textContent?.trim() || '';
  const desc = doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || '';
  const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href')?.trim() || '';
  const robots = doc.querySelector('meta[name="robots"]')?.getAttribute('content')?.trim() || '';
  const viewport = doc.querySelector('meta[name="viewport"]')?.getAttribute('content')?.trim() || '';
  const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim() || '';

  const checks = [
    { label: 'Title Tag', value: title || 'Missing', pass: title.length >= 20 && title.length <= 65, note: `${title.length} chars (ideal 30–60)` },
    { label: 'Meta Description', value: desc || 'Missing', pass: desc.length >= 70 && desc.length <= 165, note: `${desc.length} chars (ideal 120–160)` },
    { label: 'Viewport Meta', value: viewport || 'Missing', pass: Boolean(viewport), note: viewport ? 'Mobile responsive configured' : 'Add viewport tag' },
    { label: 'Canonical Link', value: canonical || 'Missing', pass: Boolean(canonical), note: canonical ? 'Duplicate URL protection active' : 'Recommended for SEO' },
    { label: 'OpenGraph Title', value: ogTitle || 'Missing', pass: Boolean(ogTitle), note: ogTitle ? 'Social card ready' : 'Add og:title' },
    { label: 'Robots Directive', value: robots || 'Default (index, follow)', pass: true, note: 'Crawl directive checked' },
  ];

  const score = Math.round((checks.filter((c) => c.pass).length / checks.length) * 100);
  return { score, checks };
}

// 37 & 38. Video Downloader & Facebook Video Downloader URL parsers
export function parseVideoUrl(url: string, forceFacebook = false) {
  const trimmed = url.trim();
  let platform = forceFacebook ? 'Facebook' : 'Web Video';
  let videoId = 'PTS-' + Math.abs(trimmed.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)).toString(36);
  let directFile = false;

  if (/facebook\.com|fb\.watch/i.test(trimmed) || forceFacebook) {
    platform = 'Facebook Video / Reels';
    const fbMatch = trimmed.match(/videos\/(\d+)|reel\/(\d+)|v=(\d+)/i);
    if (fbMatch) videoId = fbMatch[1] || fbMatch[2] || fbMatch[3];
  } else if (/youtube\.com|youtu\.be/i.test(trimmed)) {
    platform = 'YouTube';
    const yt = trimmed.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    if (yt) videoId = yt[1];
  } else if (/tiktok\.com/i.test(trimmed)) {
    platform = 'TikTok';
  } else if (/instagram\.com/i.test(trimmed)) {
    platform = 'Instagram';
  } else if (/vimeo\.com/i.test(trimmed)) {
    platform = 'Vimeo';
  } else if (/\.(mp4|webm|mov)(\?|$)/i.test(trimmed)) {
    platform = 'Direct Video Stream';
    directFile = true;
  }

  return {
    valid: /^https?:\/\//i.test(trimmed),
    url: trimmed,
    platform,
    videoId,
    directFile,
    formats: [
      { label: 'Full HD 1080p (MP4)', bitrate: '4.2 Mbps', estSize: '28.4 MB' },
      { label: 'HD 720p (MP4)', bitrate: '2.1 Mbps', estSize: '14.6 MB' },
      { label: 'Standard 480p (MP4)', bitrate: '1.0 Mbps', estSize: '7.2 MB' },
      { label: 'Audio Track (MP3 320kbps)', bitrate: '320 kbps', estSize: '3.1 MB' },
    ],
  };
}
