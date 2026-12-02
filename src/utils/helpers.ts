import { t } from '../i18n/translations';
import type { ToolDefinition } from '../data/toolsCatalog';

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function copyTextToClipboard(text: string, btn?: HTMLButtonElement | null): void {
  const finish = () => {
    if (!btn) return;
    const orig = btn.dataset.origLabel || btn.textContent || t('btn_copy');
    btn.dataset.origLabel = orig;
    btn.textContent = t('btn_copied');
    btn.classList.add('bg-emerald-600', 'hover:bg-emerald-700');
    btn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
    setTimeout(() => {
      btn.textContent = t('btn_copy');
      btn.classList.remove('bg-emerald-600', 'hover:bg-emerald-700');
      btn.classList.add('bg-blue-600', 'hover:bg-blue-700');
    }, 1500);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(finish).catch(() => fallbackCopy(text, finish));
  } else {
    fallbackCopy(text, finish);
  }
}

function fallbackCopy(text: string, cb: () => void): void {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    cb();
  } finally {
    document.body.removeChild(ta);
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadTextFile(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  downloadBlob(new Blob([content], { type: mime }), filename);
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function renderAdSlot(
  variant: 'leaderboard' | 'sidebar' | 'inarticle' | 'bottom'
): string {
  const dims =
    variant === 'leaderboard' || variant === 'bottom'
      ? 'min-h-[90px] w-full max-w-[728px] mx-auto overflow-x-auto'
      : variant === 'sidebar'
      ? 'min-h-[250px] w-full max-w-[300px] mx-auto overflow-hidden'
      : 'min-h-[120px] w-full';

  const biceaMode =
    variant === 'sidebar'
      ? 'sidebar'
      : variant === 'inarticle'
      ? 'native'
      : 'leaderboard';

  const innerMarkup =
    biceaMode === 'native'
      ? `<div id="container-a7fb1d91cb64bcddd5de23dae1ade21b"></div>`
      : '';

  return `
    <aside class="my-4" aria-label="${escapeHtml(t('advertisement'))}">
      <div class="text-[11px] uppercase tracking-wider text-neutral-500 text-center mb-1">${escapeHtml(t('advertisement'))}</div>
      <div class="ad-slot-shell rounded-lg flex flex-col items-center justify-center p-1 text-center ${dims}">
        <div class="adsbygoogle w-full flex items-center justify-center text-xs text-neutral-500 tabular-nums" data-ad-slot="protoolssync-${variant}" data-bicea-ad="${biceaMode}">
          ${innerMarkup}
        </div>
      </div>
    </aside>
  `;
}

export function hydrateAdSlots(root: ParentNode = document): void {
  const slots = root.querySelectorAll<HTMLElement>('[data-bicea-ad]');
  slots.forEach((slot) => {
    if (slot.dataset.adLoaded === '1') return;
    slot.dataset.adLoaded = '1';
    const mode = slot.dataset.biceaAd;

    if (mode === 'leaderboard' || mode === 'sidebar') {
      const isSidebar = mode === 'sidebar';
      const w = isSidebar ? 300 : 728;
      const h = isSidebar ? 250 : 90;
      const key = isSidebar
        ? '2f9c1f0671379e9038112e9d8153400f'
        : '52040b96fe695f665b32d8bb737c5b3b';

      const iframe = document.createElement('iframe');
      iframe.width = String(w);
      iframe.height = String(h);
      iframe.title = `${t('advertisement')} ${w}x${h}`;
      iframe.setAttribute('scrolling', 'no');
      iframe.setAttribute('frameborder', '0');
      iframe.style.border = '0';
      iframe.style.maxWidth = '100%';
      iframe.style.overflow = 'hidden';
      iframe.style.display = 'block';
      iframe.srcdoc = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:0;background:transparent;display:flex;justify-content:center;align-items:center;"><script>atOptions={'key':'${key}','format':'iframe','height':${h},'width':${w},'params':{}};<\/script><script data-cfasync="false" src="https://bicea.org/22/${key}"><\/script></body></html>`;
      slot.innerHTML = '';
      slot.appendChild(iframe);
    } else if (mode === 'native') {
      // Ensure fresh native container script execution on route/slot mount
      document
        .querySelectorAll('script[data-bicea-native="1"]')
        .forEach((old) => old.remove());
      const script = document.createElement('script');
      script.async = true;
      script.setAttribute('fetchpriority', 'high');
      script.setAttribute('data-cfasync', 'false');
      script.setAttribute('data-bicea-native', '1');
      script.src = 'https://bicea.org/21/a7fb1d91cb64bcddd5de23dae1ade21b';
      slot.prepend(script);
    }
  });
}

export function getToolIconSvg(icon: ToolDefinition['icon']): string {
  const common = 'w-5 h-5 text-blue-400 shrink-0';
  switch (icon) {
    case 'text':
      return `<svg class="${common}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg>`;
    case 'ai':
      return `<svg class="${common}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6v6H9z"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/></svg>`;
    case 'image':
      return `<svg class="${common}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`;
    case 'design':
      return `<svg class="${common}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.586 7.586"/></svg>`;
    case 'pdf':
      return `<svg class="${common}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15h6"/><path d="M9 11h6"/></svg>`;
    case 'seo':
      return `<svg class="${common}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>`;
    case 'video':
      return `<svg class="${common}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><polygon points="10 9 16 12 10 15 10 9"/></svg>`;
  }
}
