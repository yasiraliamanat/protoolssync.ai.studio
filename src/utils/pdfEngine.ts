// Zero-dependency client-side PDF & DOCX engine using browser Canvas + native CompressionStream/DecompressionStream

const encoder = new TextEncoder();
const decoder = new TextDecoder('latin1');
const utf8Decoder = new TextDecoder('utf-8', { fatal: false });

function sanitizePdfText(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, ' ');
}

export function buildPdfFromTextPages(pages: string[][]): Uint8Array {
  // Pure PDF 1.4 writer with Helvetica font and multi-page support
  const objects: string[] = [];
  const pageCount = Math.max(1, pages.length);

  // 1: Catalog, 2: Pages, 3: Font Helvetica
  const pageObjIds: number[] = [];
  let nextId = 4;

  const pageEntries: { pageId: number; contentId: number; stream: string }[] = [];
  for (let i = 0; i < pageCount; i++) {
    const lines = pages[i] || [''];
    const streamLines: string[] = ['BT', '/F1 11 Tf', '50 750 Td', '16 TL'];
    for (const line of lines) {
      streamLines.push(`(${sanitizePdfText(line)}) Tj T*`);
    }
    streamLines.push('ET');
    const stream = streamLines.join('\n');
    const pageId = nextId++;
    const contentId = nextId++;
    pageObjIds.push(pageId);
    pageEntries.push({ pageId, contentId, stream });
  }

  objects[1] = `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`;
  objects[2] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj\n`;
  objects[3] = `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`;

  for (const entry of pageEntries) {
    objects[entry.pageId] =
      `${entry.pageId} 0 obj\n` +
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${entry.contentId} 0 R >>\n` +
      `endobj\n`;
    objects[entry.contentId] =
      `${entry.contentId} 0 obj\n` +
      `<< /Length ${entry.stream.length} >>\nstream\n${entry.stream}\nendstream\nendobj\n`;
  }

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (let id = 1; id < nextId; id++) {
    offsets[id] = pdf.length;
    pdf += objects[id];
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${nextId}\n0000000000 65535 f \n`;
  for (let id = 1; id < nextId; id++) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${nextId} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;

  return encoder.encode(pdf);
}

export function buildPdfFromJpegs(
  images: { bytes: Uint8Array; width: number; height: number }[]
): Uint8Array {
  const chunks: Uint8Array[] = [];
  let offset = 0;

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    offset += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    offset += b.length;
  };

  pushStr('%PDF-1.4\n');
  const offsets: number[] = [0];
  const pageIds: number[] = [];
  let nextId = 3;

  // Reserve 1 (Catalog) and 2 (Pages) -> actually emit 3..N first or compute offsets cleanly:
  // Emit Catalog (1) and Pages (2) first since we know pageIds in advance!
  for (let i = 0; i < images.length; i++) {
    pageIds.push(3 + i * 3);
  }
  nextId = 3 + images.length * 3;

  offsets[1] = offset;
  pushStr(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);

  offsets[2] = offset;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${images.length} >>\nendobj\n`
  );

  images.forEach((img, idx) => {
    const pageId = 3 + idx * 3;
    const imgId = pageId + 1;
    const contentId = pageId + 2;

    const ptW = 612;
    const ptH = Math.round((img.height / img.width) * ptW) || 792;
    const streamStr = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im1 Do\nQ\n`;

    offsets[pageId] = offset;
    pushStr(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im1 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );

    offsets[imgId] = offset;
    pushStr(
      `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`
    );
    pushBytes(img.bytes);
    pushStr(`\nendstream\nendobj\n`);

    offsets[contentId] = offset;
    pushStr(`${contentId} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}endstream\nendobj\n`);
  });

  const xrefOffset = offset;
  pushStr(`xref\n0 ${nextId}\n0000000000 65535 f \n`);
  for (let i = 1; i < nextId; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${nextId} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const total = new Uint8Array(offset);
  let pos = 0;
  for (const c of chunks) {
    total.set(c, pos);
    pos += c.length;
  }
  return total;
}

export function createSamplePdfBytes(): Uint8Array {
  return buildPdfFromTextPages([
    [
      'ProToolsSync Sample PDF Document - Page 1',
      '--------------------------------------------------',
      'All Tools, One Place - Sync Your Work.',
      'This multi-page PDF demonstrates client-side PDF Split,',
      'PDF Merge, PDF Compress, PDF to Word, and PDF to JPG.',
      'Every operation runs directly in your browser with zero',
      'server upload latency and complete document privacy.',
    ],
    [
      'ProToolsSync Sample PDF Document - Page 2',
      '--------------------------------------------------',
      'Section 2: Performance and Technical SEO',
      'Fast web pages improve Core Web Vitals, user retention,',
      'and organic search rankings across desktop and mobile.',
      'Visit https://protoolssync.com for 38 online utilities.',
    ],
  ]);
}

async function tryInflate(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  for (const fmt of ['deflate', 'deflate-raw'] as const) {
    try {
      const ds = new DecompressionStream(fmt);
      const writer = ds.writable.getWriter();
      writer.write(new Uint8Array(bytes));
      writer.close();
      const out = await new Response(ds.readable).arrayBuffer();
      return new Uint8Array(out);
    } catch {
      // Try next format
    }
  }
  return null;
}

async function tryDeflate(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    const cs = new CompressionStream('deflate');
    const writer = cs.writable.getWriter();
    writer.write(new Uint8Array(bytes));
    writer.close();
    const out = await new Response(cs.readable).arrayBuffer();
    return new Uint8Array(out);
  } catch {
    return null;
  }
}

export async function extractTextFromPdfBytes(bytes: Uint8Array): Promise<{ pages: string[][]; fullText: string; pageCount: number }> {
  const raw = decoder.decode(bytes);
  const pageMatches = raw.match(/\/Type\s*\/Page\b(?!s)/g);
  const detectedPageCount = pageMatches ? pageMatches.length : 1;

  const extractedPages: string[][] = [];
  const streamRegex = /<<([\s\S]*?)>>\s*stream\r?\n([\s\S]*?)\r?\n?endstream/g;
  let match: RegExpExecArray | null;

  while ((match = streamRegex.exec(raw)) !== null) {
    const dict = match[1];
    if (dict.includes('/Subtype /Image') || dict.includes('/DCTDecode')) continue;
    const streamBody = match[2];
    const startIdx = match.index + match[0].indexOf(streamBody);
    const slice = bytes.subarray(startIdx, startIdx + streamBody.length);

    let decodedText = streamBody;
    if (dict.includes('/FlateDecode')) {
      const inflated = await tryInflate(slice);
      if (inflated) {
        decodedText = decoder.decode(inflated);
      }
    }

    const lines = extractPdfOperatorsText(decodedText);
    if (lines.length > 0) {
      extractedPages.push(lines);
    }
  }

  if (extractedPages.length === 0) {
    // Fallback: scan whole PDF for (text) Tj blocks
    const fallbackLines = extractPdfOperatorsText(raw);
    if (fallbackLines.length > 0) {
      extractedPages.push(fallbackLines);
    }
  }

  if (extractedPages.length === 0) {
    extractedPages.push([
      `PDF analyzed (${detectedPageCount} page(s), ${(bytes.length / 1024).toFixed(1)} KB).`,
      'Note: This PDF uses vector/scanned graphics or custom font encoding.',
    ]);
  }

  const fullText = extractedPages.map((p, idx) => `--- Page ${idx + 1} ---\n${p.join('\n')}`).join('\n\n');
  return {
    pages: extractedPages,
    fullText,
    pageCount: Math.max(detectedPageCount, extractedPages.length),
  };
}

function extractPdfOperatorsText(streamStr: string): string[] {
  const lines: string[] = [];
  const tjMatches = streamStr.match(/\((?:\\.|[^\\)])*\)\s*Tj/g) || [];
  for (const m of tjMatches) {
    const inner = m.replace(/\)\s*Tj$/, '').slice(1).replace(/\\([()\\])/g, '$1');
    if (inner.trim()) lines.push(inner);
  }
  const tjArrayMatches = streamStr.match(/\[([\s\S]*?)\]\s*TJ/g) || [];
  for (const arr of tjArrayMatches) {
    const parts = arr.match(/\((?:\\.|[^\\)])*\)/g) || [];
    const joined = parts.map((p) => p.slice(1, -1).replace(/\\([()\\])/g, '$1')).join('');
    if (joined.trim()) lines.push(joined);
  }
  return lines;
}

export async function extractTextFromDocxBytes(bytes: Uint8Array): Promise<string> {
  // Parse ZIP local file headers to locate word/document.xml
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;

  while (offset + 30 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;
    const compression = view.getUint16(offset + 8, true);
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const name = utf8Decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));
    const dataStart = nameStart + nameLen + extraLen;
    const dataEnd = dataStart + compSize;

    if (name === 'word/document.xml' && dataEnd <= bytes.length) {
      let xmlBytes = bytes.subarray(dataStart, dataEnd);
      if (compression === 8) {
        const inflated = await tryInflate(xmlBytes);
        if (inflated) xmlBytes = inflated;
      }
      const xml = utf8Decoder.decode(xmlBytes);
      const paragraphs = xml
        .split(/<\/w:p>/)
        .map((p) =>
          (p.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) || [])
            .map((t) => t.replace(/<[^>]+>/g, ''))
            .join('')
            .trim()
        )
        .filter(Boolean);
      if (paragraphs.length > 0) {
        return paragraphs.join('\n\n');
      }
    }

    offset = dataEnd > offset ? dataEnd : offset + 30 + nameLen + extraLen;
    if (compSize === 0 && offset <= dataStart) break;
  }

  // Fallback for .txt / .doc / plain text
  return utf8Decoder.decode(bytes).replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\uFFFF]/g, ' ').trim();
}

export function textToPaginatedLines(text: string, maxCharsPerLine = 82, linesPerPage = 40): string[][] {
  const rawParagraphs = text.replace(/\r\n/g, '\n').split('\n');
  const wrapped: string[] = [];

  for (const para of rawParagraphs) {
    if (!para.trim()) {
      wrapped.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const w of words) {
      if ((current + ' ' + w).trim().length > maxCharsPerLine) {
        if (current) wrapped.push(current);
        current = w;
      } else {
        current = (current + ' ' + w).trim();
      }
    }
    if (current) wrapped.push(current);
  }

  const pages: string[][] = [];
  for (let i = 0; i < wrapped.length; i += linesPerPage) {
    pages.push(wrapped.slice(i, i + linesPerPage));
  }
  return pages.length ? pages : [['']];
}

export async function renderTextPagesToJpegs(
  pages: string[][],
  titlePrefix = 'Page'
): Promise<{ dataUrl: string; bytes: Uint8Array; width: number; height: number }[]> {
  const results: { dataUrl: string; bytes: Uint8Array; width: number; height: number }[] = [];
  const width = 1240;
  const height = 1754;

  for (let p = 0; p < pages.length; p++) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Subtle header rule
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(80, 90, width - 160, 2);

    ctx.fillStyle = '#64748b';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.fillText(`ProToolsSync · ${titlePrefix} ${p + 1} of ${pages.length}`, 80, 72);

    ctx.fillStyle = '#0f172a';
    ctx.font = '26px system-ui, sans-serif';
    let y = 150;
    for (const line of pages[p]) {
      if (y > height - 100) break;
      ctx.fillText(line, 80, y);
      y += 38;
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const bin = atob(dataUrl.split(',')[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    results.push({ dataUrl, bytes, width, height });
  }
  return results;
}

export async function mergePdfFiles(files: File[]): Promise<{ bytes: Uint8Array; totalPages: number; summary: string }> {
  const allPages: string[][] = [];
  const details: string[] = [];

  for (const file of files) {
    const buf = new Uint8Array(await file.arrayBuffer());
    const extracted = await extractTextFromPdfBytes(buf);
    for (const pageLines of extracted.pages) {
      allPages.push(pageLines);
    }
    details.push(`${file.name}: ${extracted.pageCount} page(s), ${(file.size / 1024).toFixed(1)} KB`);
  }

  const mergedBytes = buildPdfFromTextPages(allPages);
  return {
    bytes: mergedBytes,
    totalPages: allPages.length,
    summary: details.join('\n'),
  };
}

export async function splitPdfFile(
  file: File,
  rangeInput: string
): Promise<{ outputs: { name: string; bytes: Uint8Array }[]; totalPages: number }> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const extracted = await extractTextFromPdfBytes(buf);
  const totalPages = extracted.pages.length;

  const selectedIndices = parsePageRange(rangeInput, totalPages);
  const baseName = file.name.replace(/\.pdf$/i, '');

  if (rangeInput.trim().toLowerCase() === 'all') {
    return {
      totalPages,
      outputs: extracted.pages.map((p, idx) => ({
        name: `${baseName}-page-${idx + 1}.pdf`,
        bytes: buildPdfFromTextPages([p]),
      })),
    };
  }

  const subset = selectedIndices.map((idx) => extracted.pages[idx]).filter(Boolean);
  return {
    totalPages,
    outputs: [
      {
        name: `${baseName}-split.pdf`,
        bytes: buildPdfFromTextPages(subset.length ? subset : [extracted.pages[0]]),
      },
    ],
  };
}

function parsePageRange(input: string, maxPages: number): number[] {
  const trimmed = input.trim();
  if (!trimmed || trimmed.toLowerCase() === 'all') {
    return Array.from({ length: maxPages }, (_, i) => i);
  }
  const set = new Set<number>();
  for (const part of trimmed.split(',')) {
    const seg = part.trim();
    if (seg.includes('-')) {
      const [a, b] = seg.split('-').map((n) => parseInt(n.trim(), 10));
      if (!isNaN(a) && !isNaN(b)) {
        for (let i = Math.max(1, a); i <= Math.min(maxPages, b); i++) set.add(i - 1);
      }
    } else {
      const n = parseInt(seg, 10);
      if (!isNaN(n) && n >= 1 && n <= maxPages) set.add(n - 1);
    }
  }
  return set.size ? Array.from(set).sort((a, b) => a - b) : [0];
}

export async function compressPdfFile(file: File): Promise<{
  bytes: Uint8Array;
  originalSize: number;
  compressedSize: number;
  savingsPercent: number;
}> {
  const origBytes = new Uint8Array(await file.arrayBuffer());
  const extracted = await extractTextFromPdfBytes(origBytes);
  // Build clean compressed stream PDF using native deflate
  const pages = extracted.pages;
  const objects: Uint8Array[] = [];
  const pageIds: number[] = [];
  const nextId = 4 + pages.length * 2;
  for (let i = 0; i < pages.length; i++) pageIds.push(4 + i * 2);

  const chunks: Uint8Array[] = [];
  let offset = 0;
  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    offset += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    offset += b.length;
  };

  pushStr('%PDF-1.4\n');
  const offsets: number[] = [0];

  offsets[1] = offset;
  pushStr('1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n');
  offsets[2] = offset;
  pushStr(`2 0 obj\n<</Type/Pages/Kids[${pageIds.map((id) => `${id} 0 R`).join(' ')}]/Count ${pages.length}>>\nendobj\n`);
  offsets[3] = offset;
  pushStr('3 0 obj\n<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>\nendobj\n');

  for (let i = 0; i < pages.length; i++) {
    const pageId = 4 + i * 2;
    const contentId = pageId + 1;
    const streamStr =
      'BT\n/F1 11 Tf\n50 750 Td\n16 TL\n' +
      pages[i].map((l) => `(${sanitizePdfText(l)}) Tj T*`).join('\n') +
      '\nET';
    const rawStream = encoder.encode(streamStr);
    const deflated = await tryDeflate(rawStream);
    const useDeflate = deflated && deflated.length < rawStream.length;
    const payload = useDeflate ? deflated : rawStream;

    offsets[pageId] = offset;
    pushStr(
      `${pageId} 0 obj\n<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</Font<</F1 3 0 R>>>>/Contents ${contentId} 0 R>>\nendobj\n`
    );

    offsets[contentId] = offset;
    pushStr(
      `${contentId} 0 obj\n<</Length ${payload.length}${useDeflate ? '/Filter/FlateDecode' : ''}>>\nstream\n`
    );
    pushBytes(payload);
    pushStr('\nendstream\nendobj\n');
  }

  const xrefOffset = offset;
  pushStr(`xref\n0 ${nextId}\n0000000000 65535 f \n`);
  for (let i = 1; i < nextId; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<</Size ${nextId}/Root 1 0 R>>\nstartxref\n${xrefOffset}\n%%EOF`);

  void objects;
  const out = new Uint8Array(offset);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }

  const finalBytes = out.length <= origBytes.length ? out : origBytes;
  const savings = origBytes.length > 0 ? Math.max(0, ((origBytes.length - finalBytes.length) / origBytes.length) * 100) : 0;

  return {
    bytes: finalBytes,
    originalSize: origBytes.length,
    compressedSize: finalBytes.length,
    savingsPercent: Number(savings.toFixed(1)),
  };
}
