// Pure HTML5 Canvas engines for Image Compression (20KB/50KB/100KB/200KB/1MB), Image Conversion, Logo, Meme, Business Card, Flyer, Poster, Invitation & Resume

export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image file.'));
    };
    img.src = url;
  });
}

export async function compressImageToTargetKB(
  file: File,
  targetKB: number
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number; qualityUsed: number }> {
  const img = await loadImageFromFile(file);
  const targetBytes = targetKB * 1024;
  let scale = 1;
  let bestBlob: Blob | null = null;
  let bestQuality = 0.85;
  let finalW = img.naturalWidth;
  let finalH = img.naturalHeight;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;

  const encodeAt = (w: number, h: number, q: number): Promise<Blob> => {
    canvas.width = Math.max(1, Math.round(w));
    canvas.height = Math.max(1, Math.round(h));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return new Promise((res) => canvas.toBlob((b) => res(b || new Blob()), 'image/jpeg', q));
  };

  // Try scaling down only if minimum quality at current scale still exceeds targetBytes
  for (let pass = 0; pass < 6; pass++) {
    finalW = Math.max(64, Math.round(img.naturalWidth * scale));
    finalH = Math.max(64, Math.round(img.naturalHeight * scale));

    let low = 0.08;
    let high = 0.95;
    let passBest: Blob | null = null;
    let passQ = 0.5;

    for (let step = 0; step < 7; step++) {
      const mid = (low + high) / 2;
      const b = await encodeAt(finalW, finalH, mid);
      if (b.size <= targetBytes) {
        passBest = b;
        passQ = mid;
        low = mid;
      } else {
        high = mid;
      }
    }

    if (passBest) {
      bestBlob = passBest;
      bestQuality = passQ;
      break;
    }

    // Even q=0.08 was larger than targetBytes: shrink dimensions
    bestBlob = await encodeAt(finalW, finalH, 0.08);
    bestQuality = 0.08;
    scale *= 0.72;
  }

  const finalBlob = bestBlob || (await encodeAt(finalW, finalH, 0.7));
  const dataUrl = await blobToDataUrl(finalBlob);
  return {
    blob: finalBlob,
    dataUrl,
    width: finalW,
    height: finalH,
    qualityUsed: Math.round(bestQuality * 100),
  };
}

export async function convertImageFormat(
  file: File,
  mime: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/bmp',
  quality = 0.92
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number }> {
  const img = await loadImageFromFile(file);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  if (mime === 'image/jpeg' || mime === 'image/bmp') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0);

  const effectiveMime = mime === 'image/bmp' ? 'image/png' : mime;
  const blob: Blob = await new Promise((res) =>
    canvas.toBlob((b) => res(b || new Blob()), effectiveMime, quality)
  );
  const dataUrl = await blobToDataUrl(blob);
  return { blob, dataUrl, width: canvas.width, height: canvas.height };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((res) => {
    const reader = new FileReader();
    reader.onload = () => res(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

// Logo Maker (renders to Canvas AND generates clean SVG)
export function renderLogoAssets(opts: {
  brand: string;
  slogan: string;
  shape: 'hexagon' | 'bolt' | 'orbit' | 'shield' | 'layers';
  accent: string;
  bg: string;
}): { pngDataUrl: string; svgText: string } {
  const brand = opts.brand.trim() || 'ProToolsSync';
  const slogan = opts.slogan.trim() || 'ALL TOOLS, ONE PLACE';

  const shapeSvgPath =
    opts.shape === 'hexagon'
      ? `<polygon points="100,28 152,58 152,118 100,148 48,118 48,58" fill="none" stroke="${opts.accent}" stroke-width="8"/><circle cx="100" cy="88" r="18" fill="${opts.accent}"/>`
      : opts.shape === 'bolt'
      ? `<polygon points="110,25 60,95 98,95 88,150 140,78 102,78" fill="${opts.accent}"/>`
      : opts.shape === 'orbit'
      ? `<circle cx="100" cy="88" r="34" fill="none" stroke="${opts.accent}" stroke-width="7"/><ellipse cx="100" cy="88" rx="64" ry="22" transform="rotate(-24 100 88)" fill="none" stroke="#ffffff" stroke-width="4"/>`
      : opts.shape === 'shield'
      ? `<path d="M100 26 L150 46 V92 C150 124 126 144 100 154 C74 144 50 124 50 92 V46 Z" fill="none" stroke="${opts.accent}" stroke-width="8"/><path d="M84 90 L96 102 L120 76" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round"/>`
      : `<polygon points="100,32 156,62 100,92 44,62" fill="${opts.accent}"/><polyline points="44,88 100,118 156,88" fill="none" stroke="#ffffff" stroke-width="6"/><polyline points="44,114 100,144 156,114" fill="none" stroke="${opts.accent}" stroke-width="6"/>`;

  const svgText = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400">
  <rect width="800" height="400" fill="${opts.bg}"/>
  <g transform="translate(55, 110)">${shapeSvgPath}</g>
  <text x="245" y="205" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="56" font-weight="700">${escapeXml(brand)}</text>
  <text x="248" y="248" fill="#9ca3af" font-family="system-ui, -apple-system, sans-serif" font-size="20" letter-spacing="3">${escapeXml(slogan.toUpperCase())}</text>
</svg>`;

  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 400;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, 800, 400);

  // Draw crisp emblem on canvas
  ctx.save();
  ctx.translate(155, 198);
  ctx.strokeStyle = opts.accent;
  ctx.fillStyle = opts.accent;
  ctx.lineWidth = 8;
  if (opts.shape === 'hexagon') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i - Math.PI / 6;
      const x = Math.cos(ang) * 58;
      const y = Math.sin(ang) * 58;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (opts.shape === 'bolt') {
    ctx.beginPath();
    ctx.moveTo(10, -60);
    ctx.lineTo(-40, 8);
    ctx.lineTo(-2, 8);
    ctx.lineTo(-12, 62);
    ctx.lineTo(40, -10);
    ctx.lineTo(2, -10);
    ctx.closePath();
    ctx.fill();
  } else if (opts.shape === 'orbit') {
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-0.4);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 64, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (opts.shape === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -62);
    ctx.lineTo(50, -42);
    ctx.lineTo(50, 4);
    ctx.quadraticCurveTo(50, 42, 0, 62);
    ctx.quadraticCurveTo(-50, 42, -50, 4);
    ctx.lineTo(-50, -42);
    ctx.closePath();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.lineTo(54, -26);
    ctx.lineTo(0, 4);
    ctx.lineTo(-54, -26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-54, 0);
    ctx.lineTo(0, 30);
    ctx.lineTo(54, 0);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(brand, 245, 205);
  ctx.fillStyle = '#9ca3af';
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillText(slogan.toUpperCase(), 248, 246);

  return { pngDataUrl: canvas.toDataURL('image/png'), svgText };
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Meme Generator
export async function renderMemeCanvas(opts: {
  file?: File | null;
  templateIndex: number;
  topText: string;
  bottomText: string;
  fontSize: number;
}): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 600;
  const ctx = canvas.getContext('2d')!;

  if (opts.file) {
    const img = await loadImageFromFile(opts.file);
    const ratio = Math.min(800 / img.naturalWidth, 600 / img.naturalHeight);
    const w = img.naturalWidth * ratio;
    const h = img.naturalHeight * ratio;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 800, 600);
    ctx.drawImage(img, (800 - w) / 2, (600 - h) / 2, w, h);
  } else {
    const palettes = [
      ['#0f172a', '#1d4ed8'],
      ['#18181b', '#2563eb'],
      ['#042f2e', '#0284c7'],
      ['#1e1b4b', '#3b82f6'],
    ];
    const [c1, c2] = palettes[opts.templateIndex % palettes.length];
    const grad = ctx.createLinearGradient(0, 0, 800, 600);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 600);

    // Subtle geometric meme backdrop grid
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    for (let x = 40; x < 800; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }
    for (let y = 40; y < 600; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(800, y);
      ctx.stroke();
    }
  }

  ctx.textAlign = 'center';
  ctx.font = `900 ${opts.fontSize}px Impact, Arial Black, system-ui, sans-serif`;
  ctx.lineWidth = Math.max(4, Math.round(opts.fontSize / 7));
  ctx.strokeStyle = '#000000';
  ctx.fillStyle = '#ffffff';

  const drawTextLines = (str: string, startY: number, dir: 1 | -1) => {
    const words = str.toUpperCase().split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const test = (cur + ' ' + w).trim();
      if (ctx.measureText(test).width > 740 && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    lines.forEach((line, idx) => {
      const y = dir === 1 ? startY + idx * (opts.fontSize + 6) : startY - (lines.length - 1 - idx) * (opts.fontSize + 6);
      ctx.strokeText(line, 400, y);
      ctx.fillText(line, 400, y);
    });
  };

  if (opts.topText.trim()) drawTextLines(opts.topText, 64, 1);
  if (opts.bottomText.trim()) drawTextLines(opts.bottomText, 565, -1);

  return canvas.toDataURL('image/png');
}

// Business Card Maker (1050x600 print-ready aspect)
export function renderBusinessCard(opts: {
  name: string;
  role: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  accent: string;
}): string {
  const c = document.createElement('canvas');
  c.width = 1050;
  c.height = 600;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#09090d';
  ctx.fillRect(0, 0, 1050, 600);

  // Subtle corner diagonal accent
  ctx.fillStyle = opts.accent;
  ctx.fillRect(0, 0, 18, 600);
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.arc(960, 100, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(opts.name || 'Alex Morgan', 78, 175);

  ctx.fillStyle = opts.accent;
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText(opts.role || 'Senior Product Lead', 78, 222);

  ctx.fillStyle = '#9ca3af';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText((opts.company || 'ProToolsSync Studio').toUpperCase(), 78, 95);

  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(78, 340);
  ctx.lineTo(972, 340);
  ctx.stroke();

  ctx.fillStyle = '#e5e7eb';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(opts.phone || '+1 (555) 234-8910', 78, 415);
  ctx.fillText(opts.email || 'alex@protoolssync.com', 78, 462);
  ctx.fillText(opts.website || 'https://protoolssync.com', 78, 509);

  return c.toDataURL('image/png');
}

// Flyer Maker / Poster Maker / Invitation Maker unified high-res Canvas Renderer
export function renderPrintDesignCanvas(opts: {
  kind: 'flyer' | 'poster' | 'invitation';
  title: string;
  subtitle: string;
  details: string;
  cta: string;
  accent: string;
  bg: string;
}): string {
  const c = document.createElement('canvas');
  c.width = 800;
  c.height = 1120;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = opts.bg;
  ctx.fillRect(0, 0, 800, 1120);

  // Frame border
  ctx.strokeStyle = opts.accent;
  ctx.lineWidth = opts.kind === 'invitation' ? 6 : 3;
  ctx.strokeRect(42, 42, 716, 1036);

  // Geometric focal header
  ctx.fillStyle = opts.accent;
  ctx.globalAlpha = 0.16;
  ctx.fillRect(42, 42, 716, 360);
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.fillStyle = opts.accent;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(
    (opts.kind === 'invitation' ? 'YOU ARE INVITED' : opts.kind === 'poster' ? 'SPECIAL EDITION' : 'FEATURED ANNOUNCEMENT'),
    400,
    130
  );

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 62px system-ui, sans-serif';
  wrapCanvasCenterText(ctx, opts.title || 'Annual Digital Summit 2026', 400, 225, 620, 74);

  ctx.fillStyle = '#d4d4d8';
  ctx.font = '500 30px system-ui, sans-serif';
  wrapCanvasCenterText(ctx, opts.subtitle || 'Design, Speed & Automation Workshop', 400, 480, 620, 42);

  ctx.strokeStyle = '#27272a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(180, 600);
  ctx.lineTo(620, 600);
  ctx.stroke();

  ctx.fillStyle = '#e4e4e7';
  ctx.font = '26px system-ui, sans-serif';
  wrapCanvasCenterText(
    ctx,
    opts.details || 'Saturday, December 19 · 6:00 PM\nGrand Tech Auditorium · Downtown',
    400,
    675,
    620,
    40
  );

  // Bottom CTA box
  ctx.fillStyle = opts.accent;
  ctx.fillRect(210, 910, 380, 76);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(opts.cta || 'RSVP AT PROTOOLSSYNC.COM', 400, 957);

  return c.toDataURL('image/png');
}

function wrapCanvasCenterText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number
) {
  let y = startY;
  for (const para of text.split('\n')) {
    const words = para.split(/\s+/);
    let line = '';
    for (const w of words) {
      const test = (line + ' ' + w).trim();
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        line = w;
        y += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
    }
  }
}

// Resume Builder HTML & Text generator
export function buildResumeDocument(data: {
  name: string;
  role: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  experience: string;
  education: string;
  skills: string;
}): { htmlPreview: string; downloadableHtml: string; plainText: string } {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');

  const skillsList = data.skills
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' · ');

  const htmlPreview = `
    <div class="bg-white text-neutral-900 p-6 rounded-lg font-sans text-sm leading-relaxed">
      <div class="border-b border-neutral-300 pb-4 mb-4">
        <h3 class="text-2xl font-bold text-neutral-950">${esc(data.name)}</h3>
        <p class="text-blue-700 font-semibold">${esc(data.role)}</p>
        <p class="text-xs text-neutral-600 mt-1">${esc(data.email)} · ${esc(data.phone)} · ${esc(data.location)}</p>
      </div>
      <div class="mb-4">
        <h4 class="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1">Professional Summary</h4>
        <p>${esc(data.summary)}</p>
      </div>
      <div class="mb-4">
        <h4 class="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1">Experience</h4>
        <p>${esc(data.experience)}</p>
      </div>
      <div class="mb-4">
        <h4 class="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1">Education</h4>
        <p>${esc(data.education)}</p>
      </div>
      <div>
        <h4 class="text-xs font-bold uppercase tracking-wider text-neutral-500 mb-1">Core Skills</h4>
        <p>${esc(skillsList)}</p>
      </div>
    </div>
  `;

  const downloadableHtml = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(data.name)} - Resume</title><style>body{font-family:system-ui,sans-serif;max-width:800px;margin:40px auto;padding:0 24px;color:#111;line-height:1.6}h1{margin:0;font-size:28px}h2{font-size:13px;text-transform:uppercase;color:#444;border-bottom:1px solid #ddd;padding-bottom:4px;margin-top:24px}</style></head><body><h1>${esc(data.name)}</h1><p><strong>${esc(data.role)}</strong></p><p>${esc(data.email)} · ${esc(data.phone)} · ${esc(data.location)}</p><h2>Professional Summary</h2><p>${esc(data.summary)}</p><h2>Experience</h2><p>${esc(data.experience)}</p><h2>Education</h2><p>${esc(data.education)}</p><h2>Skills</h2><p>${esc(skillsList)}</p></body></html>`;

  const plainText = `${data.name}\n${data.role}\n${data.email} | ${data.phone} | ${data.location}\n\nSUMMARY\n${data.summary}\n\nEXPERIENCE\n${data.experience}\n\nEDUCATION\n${data.education}\n\nSKILLS\n${skillsList}`;

  return { htmlPreview, downloadableHtml, plainText };
}
