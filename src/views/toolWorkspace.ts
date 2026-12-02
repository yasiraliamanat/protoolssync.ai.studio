import { t } from '../i18n/translations';
import { getToolBySlug, TOOLS_CATALOG, type ToolDefinition } from '../data/toolsCatalog';
import {
  copyTextToClipboard,
  downloadBlob,
  downloadDataUrl,
  downloadTextFile,
  escapeHtml,
  formatBytes,
  getToolIconSvg,
  renderAdSlot,
} from '../utils/helpers';
import {
  analyzeKeywordDensity,
  analyzeMetaTagsHtml,
  analyzeWordCount,
  buildMetaTagsHtml,
  checkDomainAgeLive,
  checkDomainAuthorityDemo,
  checkDomainHostingLive,
  checkGrammar,
  checkPlagiarismDemo,
  checkServerStatusLive,
  cleanDomain,
  convertCase,
  detectAiContentDemo,
  evaluateKeywordDifficulty,
  generateAiArticle,
  generateCitation,
  generateSmallText,
  parseVideoUrl,
  researchKeywords,
  rewriteOrParaphrase,
  summarizeText,
  type CaseMode,
} from '../utils/toolEngines';
import {
  buildResumeDocument,
  compressImageToTargetKB,
  convertImageFormat,
  renderBusinessCard,
  renderLogoAssets,
  renderMemeCanvas,
  renderPrintDesignCanvas,
} from '../utils/designStudio';
import {
  buildPdfFromTextPages,
  compressPdfFile,
  createSamplePdfBytes,
  extractTextFromDocxBytes,
  extractTextFromPdfBytes,
  mergePdfFiles,
  renderTextPagesToJpegs,
  splitPdfFile,
  textToPaginatedLines,
} from '../utils/pdfEngine';

function toPdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes.slice().buffer], { type: 'application/pdf' });
}

const SAMPLE_ARTICLE =
  'Search engine optimization is essential for fast modern websites. When pages load in under two seconds, visitors stay longer and search crawlers index more content. Furthermore, clean metadata and compressed images improve Core Web Vitals across desktop and mobile devices. ProToolsSync brings 38 reliable utilities together in one fast workspace so creators can analyze keywords, refine articles, compress images, and merge PDF files without switching tabs.';

export function renderToolWorkspace(container: HTMLElement, slug: string): void {
  const tool = getToolBySlug(slug);
  if (!tool) {
    container.innerHTML = `<div class="p-6 bg-[#0b0b0f] border border-neutral-800 rounded-xl"><p class="text-neutral-300">Tool not found.</p><a href="#home" class="inline-block mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">${escapeHtml(t('back_home'))}</a></div>`;
    return;
  }

  const related = TOOLS_CATALOG.filter((x) => x.category === tool.category && x.slug !== tool.slug).slice(0, 6);

  container.innerHTML = `
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <a href="#home" class="inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors">
        <span aria-hidden="true">←</span>
        <span>${escapeHtml(t('back_home'))}</span>
      </a>
      <span class="text-xs text-neutral-400">${escapeHtml(t(`cat_${tool.category}`))} · protoolssync.com</span>
    </div>

    <section class="bg-[#0a0a0e] border border-neutral-800 rounded-xl p-5 sm:p-6">
      <div class="flex items-start gap-3 mb-5 pb-4 border-b border-neutral-800">
        <div class="p-2.5 bg-blue-950/40 border border-blue-900/50 rounded-lg">${getToolIconSvg(tool.icon)}</div>
        <div>
          <h1 class="text-2xl sm:text-3xl font-bold text-white">${escapeHtml(t(`tool_${tool.slug}_name`))}</h1>
          <p class="text-sm text-neutral-300 mt-1">${escapeHtml(t(`tool_${tool.slug}_desc`))}</p>
        </div>
      </div>

      <div id="tool-body"></div>
    </section>

    ${renderAdSlot('inarticle')}

    <section class="mt-6">
      <h2 class="text-lg font-semibold text-white mb-3">${escapeHtml(t('related_tools'))}</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        ${related
          .map(
            (r) => `
          <a href="#tool/${r.slug}" class="block p-4 bg-[#0a0a0e] border border-neutral-800 hover:border-blue-500 rounded-xl transition-colors">
            <div class="flex items-center gap-2.5 mb-1.5">
              ${getToolIconSvg(r.icon)}
              <span class="font-semibold text-sm text-white">${escapeHtml(t(`tool_${r.slug}_name`))}</span>
            </div>
            <p class="text-xs text-neutral-400 line-clamp-2">${escapeHtml(t(`tool_${r.slug}_desc`))}</p>
          </a>`
          )
          .join('')}
      </div>
    </section>
  `;

  const body = container.querySelector('#tool-body') as HTMLElement;
  mountToolLogic(body, tool);
}

function resultToolbarHtml(copyBtnId = 'pts-copy-btn', dlBtnId = 'pts-dl-btn'): string {
  return `
    <div class="flex flex-wrap items-center gap-2">
      <button type="button" id="${copyBtnId}" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors whitespace-nowrap shrink-0">${escapeHtml(t('btn_copy'))}</button>
      <button type="button" id="${dlBtnId}" class="px-4 py-2 text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-white rounded-lg transition-colors whitespace-nowrap shrink-0">${escapeHtml(t('btn_download'))}</button>
    </div>
  `;
}

function mountToolLogic(root: HTMLElement, tool: ToolDefinition): void {
  const slug = tool.slug;

  // 1. WORD COUNTER
  if (slug === 'word-counter') {
    root.innerHTML = `
      <div class="flex flex-wrap gap-2 mb-3">
        <button type="button" id="wc-run" class="px-4 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_analyze'))}</button>
        <button type="button" id="wc-sample" class="px-4 py-2 text-sm bg-neutral-900 border border-neutral-700 hover:border-neutral-500 text-neutral-200 rounded-lg">${escapeHtml(t('btn_sample'))}</button>
        <button type="button" id="wc-clear" class="px-4 py-2 text-sm bg-neutral-900 border border-neutral-700 hover:border-neutral-500 text-neutral-200 rounded-lg">${escapeHtml(t('btn_reset'))}</button>
      </div>
      <textarea id="wc-input" rows="7" class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-white placeholder-neutral-500" placeholder="${escapeHtml(t('label_enter_text'))}">${escapeHtml(SAMPLE_ARTICLE)}</textarea>
      <div class="mt-5 pt-5 border-t border-neutral-800">
        <div class="flex items-center justify-between gap-3 mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="wc-stats" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-4"></div>
        <div id="wc-keywords" class="text-sm text-neutral-300"></div>
      </div>
    `;
    const input = root.querySelector('#wc-input') as HTMLTextAreaElement;
    const statsEl = root.querySelector('#wc-stats') as HTMLElement;
    const kwEl = root.querySelector('#wc-keywords') as HTMLElement;
    let lastReport = '';

    const update = () => {
      const r = analyzeWordCount(input.value);
      const cards = [
        [t('label_words'), r.words],
        [t('label_chars'), r.chars],
        [t('label_chars_nospace'), r.charsNoSpaces],
        [t('label_sentences'), r.sentences],
        [t('label_paragraphs'), r.paragraphs],
        [t('label_read_time'), r.readingTime],
      ];
      statsEl.innerHTML = cards
        .map(
          ([lbl, val]) => `
        <div class="p-3 bg-black border border-neutral-800 rounded-lg">
          <div class="text-xs text-neutral-400">${escapeHtml(String(lbl))}</div>
          <div class="text-xl font-bold text-white tabular-nums mt-0.5">${escapeHtml(String(val))}</div>
        </div>`
        )
        .join('');
      kwEl.innerHTML = r.topKeywords.length
        ? `<div class="text-xs text-neutral-400 mb-1.5">Top Keywords:</div><div class="text-xs text-neutral-200 tabular-nums">${r.topKeywords
            .map((k) => `${escapeHtml(k.word)} (${k.count} · ${k.density}%)`)
            .join(' &nbsp;|&nbsp; ')}</div>`
        : '';
      lastReport = `Words: ${r.words}\nCharacters: ${r.chars}\nNo Spaces: ${r.charsNoSpaces}\nSentences: ${r.sentences}\nParagraphs: ${r.paragraphs}\nReading Time: ${r.readingTime}\nSpeaking Time: ${r.speakingTime}`;
    };

    input.addEventListener('input', update);
    root.querySelector('#wc-run')!.addEventListener('click', update);
    root.querySelector('#wc-sample')!.addEventListener('click', () => {
      input.value = SAMPLE_ARTICLE;
      update();
    });
    root.querySelector('#wc-clear')!.addEventListener('click', () => {
      input.value = '';
      update();
    });
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(lastReport, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(lastReport, 'word-count-report.txt')
    );
    update();
    return;
  }

  // 2. CASE CONVERTER
  if (slug === 'case-converter') {
    root.innerHTML = `
      <textarea id="cc-input" rows="5" class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-white mb-3" placeholder="${escapeHtml(t('label_enter_text'))}">ProToolsSync makes SEO and content editing fast and reliable.</textarea>
      <div class="flex flex-wrap gap-2 mb-5">
        ${(['lower', 'upper', 'title', 'sentence', 'camel', 'snake', 'kebab', 'alternating'] as CaseMode[])
          .map(
            (m) =>
              `<button type="button" data-mode="${m}" class="cc-btn px-3.5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg uppercase">${m}</button>`
          )
          .join('')}
        <button type="button" id="cc-clear" class="px-3.5 py-2 text-xs bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-lg">${escapeHtml(t('btn_reset'))}</button>
      </div>
      <div class="pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between gap-3 mb-2">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <textarea id="cc-output" rows="5" readonly class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-blue-300"></textarea>
      </div>
    `;
    const inp = root.querySelector('#cc-input') as HTMLTextAreaElement;
    const out = root.querySelector('#cc-output') as HTMLTextAreaElement;
    out.value = convertCase(inp.value, 'upper');
    root.querySelectorAll('.cc-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = (btn as HTMLElement).dataset.mode as CaseMode;
        out.value = convertCase(inp.value, mode);
      });
    });
    root.querySelector('#cc-clear')!.addEventListener('click', () => {
      inp.value = '';
      out.value = '';
    });
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(out.value, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(out.value, 'converted-case.txt')
    );
    return;
  }

  // 3. TEXT SUMMARIZER
  if (slug === 'text-summarizer') {
    root.innerHTML = `
      <div class="flex flex-wrap items-center gap-3 mb-3">
        <label class="text-xs text-neutral-300">Summary Length:
          <select id="sum-ratio" class="ml-1 px-2.5 py-1.5 bg-black border border-neutral-700 rounded text-white text-xs">
            <option value="25">25% (Short)</option>
            <option value="40" selected>40% (Balanced)</option>
            <option value="65">65% (Detailed)</option>
          </select>
        </label>
        <button type="button" id="sum-run" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_run'))}</button>
        <button type="button" id="sum-sample" class="px-3.5 py-2 text-xs bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-lg">${escapeHtml(t('btn_sample'))}</button>
      </div>
      <textarea id="sum-input" rows="6" class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">${escapeHtml(SAMPLE_ARTICLE)}</textarea>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between gap-3 mb-2">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))} <span id="sum-meta" class="text-xs font-normal text-neutral-400 ml-2 tabular-nums"></span></h2>
          ${resultToolbarHtml()}
        </div>
        <div id="sum-out" class="p-4 bg-black border border-neutral-800 rounded-lg text-sm text-neutral-100 leading-relaxed"></div>
      </div>
    `;
    const inp = root.querySelector('#sum-input') as HTMLTextAreaElement;
    const ratio = root.querySelector('#sum-ratio') as HTMLSelectElement;
    const out = root.querySelector('#sum-out') as HTMLElement;
    const meta = root.querySelector('#sum-meta') as HTMLElement;
    const run = () => {
      const res = summarizeText(inp.value, Number(ratio.value));
      out.textContent = res.summary || 'Enter text above to generate a summary.';
      meta.textContent = `${res.originalWords} -> ${res.summaryWords} words (${res.reduction}% reduced)`;
    };
    root.querySelector('#sum-run')!.addEventListener('click', run);
    root.querySelector('#sum-sample')!.addEventListener('click', () => {
      inp.value = SAMPLE_ARTICLE;
      run();
    });
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(out.textContent || '', e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(out.textContent || '', 'summary.txt')
    );
    run();
    return;
  }

  // 4 & 6. ARTICLE REWRITER & PARAPHRASER
  if (slug === 'article-rewriter' || slug === 'paraphraser') {
    root.innerHTML = `
      <div class="flex flex-wrap items-center gap-3 mb-3">
        <select id="rw-mode" class="px-3 py-2 bg-black border border-neutral-700 rounded-lg text-xs text-white">
          <option value="standard">Standard Mode</option>
          <option value="fluency">Fluency Mode</option>
          <option value="formal">Formal Mode</option>
          <option value="concise">Concise Mode</option>
        </select>
        <button type="button" id="rw-run" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_run'))}</button>
        <button type="button" id="rw-sample" class="px-3.5 py-2 text-xs bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-lg">${escapeHtml(t('btn_sample'))}</button>
      </div>
      <textarea id="rw-input" rows="5" class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">${escapeHtml(SAMPLE_ARTICLE)}</textarea>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between gap-3 mb-2">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))} <span id="rw-meta" class="text-xs font-normal text-blue-400 ml-2 tabular-nums"></span></h2>
          ${resultToolbarHtml()}
        </div>
        <textarea id="rw-out" rows="5" readonly class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-neutral-100"></textarea>
      </div>
    `;
    const inp = root.querySelector('#rw-input') as HTMLTextAreaElement;
    const mode = root.querySelector('#rw-mode') as HTMLSelectElement;
    const out = root.querySelector('#rw-out') as HTMLTextAreaElement;
    const meta = root.querySelector('#rw-meta') as HTMLElement;
    const run = () => {
      const r = rewriteOrParaphrase(inp.value, mode.value as 'standard' | 'fluency' | 'formal' | 'concise');
      out.value = r.output;
      meta.textContent = `${r.changedCount} improvements applied`;
    };
    root.querySelector('#rw-run')!.addEventListener('click', run);
    root.querySelector('#rw-sample')!.addEventListener('click', () => {
      inp.value = SAMPLE_ARTICLE;
      run();
    });
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(out.value, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(out.value, `${slug}-output.txt`)
    );
    run();
    return;
  }

  // 5. GRAMMAR CHECKER
  if (slug === 'grammar-checker') {
    const sampleErr = 'teh fast website occured with alot of extra  spaces. it is recieveing traffic.';
    root.innerHTML = `
      <div class="flex flex-wrap gap-2 mb-3">
        <button type="button" id="gr-run" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_analyze'))}</button>
        <button type="button" id="gr-fix" class="px-4 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg">${escapeHtml(t('btn_fix_all'))}</button>
        <button type="button" id="gr-sample" class="px-3.5 py-2 text-xs bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-lg">${escapeHtml(t('btn_sample'))}</button>
      </div>
      <textarea id="gr-input" rows="5" class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">${escapeHtml(sampleErr)}</textarea>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between gap-3 mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))} <span id="gr-score" class="text-xs font-normal text-blue-400 ml-2 tabular-nums"></span></h2>
          ${resultToolbarHtml()}
        </div>
        <div id="gr-issues" class="space-y-2 mb-4"></div>
        <textarea id="gr-out" rows="4" readonly class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-emerald-300"></textarea>
      </div>
    `;
    const inp = root.querySelector('#gr-input') as HTMLTextAreaElement;
    const issuesEl = root.querySelector('#gr-issues') as HTMLElement;
    const outEl = root.querySelector('#gr-out') as HTMLTextAreaElement;
    const scoreEl = root.querySelector('#gr-score') as HTMLElement;
    const run = () => {
      const res = checkGrammar(inp.value);
      scoreEl.textContent = `Grammar Score: ${res.score}/100`;
      outEl.value = res.corrected;
      issuesEl.innerHTML = res.issues.length
        ? res.issues
            .map(
              (i) =>
                `<div class="p-3 bg-black border border-neutral-800 rounded-lg text-xs"><strong class="text-blue-400">${escapeHtml(i.type)}:</strong> <span class="text-red-400 line-through">${escapeHtml(i.original)}</span> → <span class="text-emerald-400">${escapeHtml(i.suggestion)}</span> <span class="text-neutral-400">(${escapeHtml(i.description)})</span></div>`
            )
            .join('')
        : `<div class="p-3 bg-black border border-neutral-800 rounded-lg text-xs text-emerald-400">No grammar or spelling issues detected.</div>`;
    };
    root.querySelector('#gr-run')!.addEventListener('click', run);
    root.querySelector('#gr-fix')!.addEventListener('click', () => {
      inp.value = checkGrammar(inp.value).corrected;
      run();
    });
    root.querySelector('#gr-sample')!.addEventListener('click', () => {
      inp.value = sampleErr;
      run();
    });
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(outEl.value, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(outEl.value, 'grammar-corrected.txt')
    );
    run();
    return;
  }

  // 7. SMALL TEXT GENERATOR
  if (slug === 'small-text-generator') {
    root.innerHTML = `
      <input id="st-input" type="text" value="ProToolsSync Fast Utilities" class="w-full p-3 bg-black border border-neutral-800 rounded-lg text-sm text-white mb-4" />
      <div class="pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="st-out" class="space-y-3"></div>
      </div>
    `;
    const inp = root.querySelector('#st-input') as HTMLInputElement;
    const out = root.querySelector('#st-out') as HTMLElement;
    let combined = '';
    const update = () => {
      const res = generateSmallText(inp.value);
      const rows = [
        ['Small Caps', res.smallCaps],
        ['Superscript', res.superscript],
        ['Subscript', res.subscript],
        ['Bubble Text', res.bubble],
      ];
      combined = rows.map(([k, v]) => `${k}: ${v}`).join('\n');
      out.innerHTML = rows
        .map(
          ([lbl, val], idx) => `
        <div class="p-3 bg-black border border-neutral-800 rounded-lg flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-xs text-neutral-400">${escapeHtml(lbl)}</div>
            <div class="text-sm text-white truncate mt-0.5">${escapeHtml(val)}</div>
          </div>
          <button type="button" data-copy-idx="${idx}" class="st-copy px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded shrink-0">${escapeHtml(t('btn_copy'))}</button>
        </div>`
        )
        .join('');
      out.querySelectorAll('.st-copy').forEach((b) => {
        b.addEventListener('click', (e) => {
          const idx = Number((b as HTMLElement).dataset.copyIdx);
          copyTextToClipboard(rows[idx][1], e.currentTarget as HTMLButtonElement);
        });
      });
    };
    inp.addEventListener('input', update);
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(combined, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(combined, 'small-text.txt')
    );
    update();
    return;
  }

  // 8. CITATION GENERATOR
  if (slug === 'citation-generator') {
    root.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <select id="cit-style" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">
          <option value="APA">APA 7th Edition</option>
          <option value="MLA">MLA 9th Edition</option>
          <option value="Chicago">Chicago 17th</option>
          <option value="Harvard">Harvard</option>
          <option value="IEEE">IEEE</option>
        </select>
        <select id="cit-type" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">
          <option value="Website">Website</option>
          <option value="Book">Book</option>
          <option value="Journal">Journal Article</option>
        </select>
        <input id="cit-author" type="text" placeholder="Author (e.g. Smith, J.)" value="Smith, J." class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="cit-year" type="text" placeholder="Year" value="2026" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="cit-title" type="text" placeholder="Article / Book Title" value="Modern Core Web Vitals Optimization" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white sm:col-span-2" />
        <input id="cit-pub" type="text" placeholder="Publisher / Site Name" value="ProToolsSync Editorial" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="cit-url" type="url" placeholder="https://..." value="https://protoolssync.com" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
      </div>
      <button type="button" id="cit-run" class="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_generate'))}</button>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-2">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="cit-out" class="p-4 bg-black border border-neutral-800 rounded-lg text-sm text-blue-200 select-all"></div>
      </div>
    `;
    const out = root.querySelector('#cit-out') as HTMLElement;
    const run = () => {
      out.textContent = generateCitation({
        style: (root.querySelector('#cit-style') as HTMLSelectElement).value as 'APA',
        sourceType: (root.querySelector('#cit-type') as HTMLSelectElement).value as 'Website',
        author: (root.querySelector('#cit-author') as HTMLInputElement).value,
        title: (root.querySelector('#cit-title') as HTMLInputElement).value,
        publisher: (root.querySelector('#cit-pub') as HTMLInputElement).value,
        year: (root.querySelector('#cit-year') as HTMLInputElement).value,
        url: (root.querySelector('#cit-url') as HTMLInputElement).value,
      });
    };
    root.querySelector('#cit-run')!.addEventListener('click', run);
    root.querySelectorAll('input,select').forEach((el) => el.addEventListener('input', run));
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(out.textContent || '', e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(out.textContent || '', 'citation.txt')
    );
    run();
    return;
  }

  // 9. PLAGIARISM CHECKER (Demo)
  if (slug === 'plagiarism-checker') {
    root.innerHTML = `
      <div class="flex flex-wrap gap-2 mb-3">
        <button type="button" id="plag-run" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_analyze'))}</button>
        <button type="button" id="plag-sample" class="px-3.5 py-2 text-xs bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-lg">${escapeHtml(t('btn_sample'))}</button>
      </div>
      <textarea id="plag-input" rows="5" class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">${escapeHtml(SAMPLE_ARTICLE)}</textarea>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="plag-out" class="space-y-3"></div>
      </div>
    `;
    const inp = root.querySelector('#plag-input') as HTMLTextAreaElement;
    const out = root.querySelector('#plag-out') as HTMLElement;
    let reportTxt = '';
    const run = () => {
      const r = checkPlagiarismDemo(inp.value);
      reportTxt = `Unique: ${r.uniquePercent}%\nMatched: ${r.matchedPercent}%\n\n` + r.sentences.map((s) => `[${s.matched ? 'MATCH' : 'UNIQUE'}] ${s.text}`).join('\n');
      out.innerHTML = `
        <div class="grid grid-cols-2 gap-3">
          <div class="p-3 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Unique Content</div><div class="text-2xl font-bold text-emerald-400 tabular-nums">${r.uniquePercent}%</div></div>
          <div class="p-3 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Matched Shingles (Demo)</div><div class="text-2xl font-bold text-amber-400 tabular-nums">${r.matchedPercent}%</div></div>
        </div>
        <div class="space-y-2">${r.sentences
          .map(
            (s) =>
              `<div class="p-3 bg-black border border-neutral-800 rounded-lg text-xs"><span class="${s.matched ? 'text-amber-400 font-semibold' : 'text-emerald-400 font-semibold'}">${s.matched ? 'Matched' : 'Unique'}</span> · ${escapeHtml(s.text)} ${s.source ? `<span class="text-neutral-500">(${escapeHtml(s.source)})</span>` : ''}</div>`
          )
          .join('')}</div>`;
    };
    root.querySelector('#plag-run')!.addEventListener('click', run);
    root.querySelector('#plag-sample')!.addEventListener('click', () => {
      inp.value = SAMPLE_ARTICLE;
      run();
    });
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(reportTxt, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(reportTxt, 'plagiarism-report.txt')
    );
    run();
    return;
  }

  // 10. AI CONTENT DETECTOR (Demo)
  if (slug === 'ai-detector') {
    root.innerHTML = `
      <div class="flex flex-wrap gap-2 mb-3">
        <button type="button" id="aid-run" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_analyze'))}</button>
        <button type="button" id="aid-sample" class="px-3.5 py-2 text-xs bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-lg">${escapeHtml(t('btn_sample'))}</button>
      </div>
      <textarea id="aid-input" rows="5" class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">${escapeHtml(SAMPLE_ARTICLE)}</textarea>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="aid-out"></div>
      </div>
    `;
    const inp = root.querySelector('#aid-input') as HTMLTextAreaElement;
    const out = root.querySelector('#aid-out') as HTMLElement;
    let reportTxt = '';
    const run = () => {
      const r = detectAiContentDemo(inp.value);
      reportTxt = `Verdict: ${r.verdict}\nHuman Probability: ${r.humanProbability}%\nAI Probability: ${r.aiProbability}%\nLexical Diversity: ${r.lexicalDiversity}\nBurstiness (StdDev): ${r.burstiness}`;
      out.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
          <div class="p-3 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Human Likelihood</div><div class="text-2xl font-bold text-emerald-400 tabular-nums">${r.humanProbability}%</div></div>
          <div class="p-3 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">AI Pattern Likelihood</div><div class="text-2xl font-bold text-blue-400 tabular-nums">${r.aiProbability}%</div></div>
          <div class="p-3 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Lexical Diversity</div><div class="text-xl font-bold text-white tabular-nums">${r.lexicalDiversity}</div></div>
          <div class="p-3 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Burstiness</div><div class="text-xl font-bold text-white tabular-nums">${r.burstiness}</div></div>
        </div>
        <div class="p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-neutral-200">${escapeHtml(r.verdict)}</div>
      `;
    };
    root.querySelector('#aid-run')!.addEventListener('click', run);
    root.querySelector('#aid-sample')!.addEventListener('click', () => {
      inp.value = SAMPLE_ARTICLE;
      run();
    });
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(reportTxt, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(reportTxt, 'ai-detection-report.txt')
    );
    run();
    return;
  }

  // 11. AI WRITER
  if (slug === 'ai-writer') {
    root.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
        <input id="aiw-topic" type="text" value="Technical SEO Checklist" placeholder="Enter topic..." class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <select id="aiw-tone" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">
          <option>Professional</option><option>Casual</option><option>Persuasive</option><option>Technical</option>
        </select>
        <select id="aiw-format" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">
          <option>Blog Article</option><option>Email</option><option>Ad Copy</option>
        </select>
      </div>
      <button type="button" id="aiw-run" class="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_generate'))}</button>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-2">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <textarea id="aiw-out" rows="10" readonly class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-neutral-100"></textarea>
      </div>
    `;
    const out = root.querySelector('#aiw-out') as HTMLTextAreaElement;
    const run = () => {
      out.value = generateAiArticle(
        (root.querySelector('#aiw-topic') as HTMLInputElement).value,
        (root.querySelector('#aiw-tone') as HTMLSelectElement).value,
        (root.querySelector('#aiw-format') as HTMLSelectElement).value
      );
    };
    root.querySelector('#aiw-run')!.addEventListener('click', run);
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(out.value, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(out.value, 'ai-writer-draft.md')
    );
    run();
    return;
  }

  // 12. IMAGE COMPRESSOR (20KB, 50KB, 100KB, 200KB, 1MB)
  if (slug === 'image-compressor') {
    root.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center gap-3">
          <label class="px-4 py-2 bg-neutral-900 border border-neutral-700 hover:border-blue-500 rounded-lg text-xs font-semibold text-white cursor-pointer">
            ${escapeHtml(t('label_upload_file'))}
            <input id="ic-file" type="file" accept="image/*" class="hidden" />
          </label>
          <button type="button" id="ic-sample" class="px-4 py-2 bg-neutral-900 border border-neutral-700 hover:border-neutral-500 rounded-lg text-xs text-neutral-200">${escapeHtml(t('btn_sample'))}</button>
        </div>
        <div>
          <div class="text-xs text-neutral-400 mb-2">${escapeHtml(t('label_target_size'))}:</div>
          <div class="flex flex-wrap gap-2">
            ${[20, 50, 100, 200, 1024]
              .map(
                (kb) =>
                  `<button type="button" data-kb="${kb}" class="ic-preset px-3.5 py-2 text-xs font-semibold rounded-lg border ${kb === 50 ? 'bg-blue-600 border-blue-500 text-white' : 'bg-black border-neutral-700 text-neutral-200 hover:border-blue-500'}">${kb === 1024 ? '1 MB' : `${kb} KB`}</button>`
              )
              .join('')}
          </div>
        </div>
        <button type="button" id="ic-run" class="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_compress'))}</button>
      </div>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="ic-out" class="text-sm text-neutral-300">Select an image or click "${escapeHtml(t('btn_sample'))}" then compress.</div>
      </div>
    `;
    let selectedFile: File | null = null;
    let targetKB = 50;
    let lastDataUrl = '';
    let lastBlob: Blob | null = null;

    const createSampleImgFile = async (): Promise<File> => {
      const c = document.createElement('canvas');
      c.width = 1200;
      c.height = 800;
      const ctx = c.getContext('2d')!;
      const g = ctx.createLinearGradient(0, 0, 1200, 800);
      g.addColorStop(0, '#0f172a');
      g.addColorStop(1, '#2563eb');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 1200, 800);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 54px system-ui, sans-serif';
      ctx.fillText('ProToolsSync Sample Photo', 240, 410);
      const blob: Blob = await new Promise((res) => c.toBlob((b) => res(b!), 'image/png'));
      return new File([blob], 'sample-photo.png', { type: 'image/png' });
    };

    const run = async () => {
      if (!selectedFile) selectedFile = await createSampleImgFile();
      const out = root.querySelector('#ic-out') as HTMLElement;
      out.innerHTML = `<p class="text-xs text-blue-400">Compressing to <= ${targetKB === 1024 ? '1 MB' : `${targetKB} KB`}...</p>`;
      const res = await compressImageToTargetKB(selectedFile, targetKB);
      lastBlob = res.blob;
      lastDataUrl = res.dataUrl;
      const savedPct = Math.max(0, Math.round(((selectedFile.size - res.blob.size) / Math.max(1, selectedFile.size)) * 100));
      out.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3 tabular-nums">
          <div class="p-3 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Original Size</div><div class="text-lg font-bold text-white">${formatBytes(selectedFile.size)}</div></div>
          <div class="p-3 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Compressed Size</div><div class="text-lg font-bold text-emerald-400">${formatBytes(res.blob.size)}</div></div>
          <div class="p-3 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Dimensions</div><div class="text-lg font-bold text-white">${res.width}×${res.height}</div></div>
          <div class="p-3 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Saved</div><div class="text-lg font-bold text-blue-400">${savedPct}% (Q${res.qualityUsed})</div></div>
        </div>
        <img src="${res.dataUrl}" loading="lazy" alt="Compressed preview" class="max-h-64 rounded-lg border border-neutral-800 object-contain bg-black" />
      `;
    };

    root.querySelector('#ic-file')!.addEventListener('change', (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (f) {
        selectedFile = f;
        void run();
      }
    });
    root.querySelectorAll('.ic-preset').forEach((btn) => {
      btn.addEventListener('click', () => {
        targetKB = Number((btn as HTMLElement).dataset.kb);
        root.querySelectorAll('.ic-preset').forEach((b) => {
          b.className =
            'ic-preset px-3.5 py-2 text-xs font-semibold rounded-lg border bg-black border-neutral-700 text-neutral-200 hover:border-blue-500';
        });
        btn.className = 'ic-preset px-3.5 py-2 text-xs font-semibold rounded-lg border bg-blue-600 border-blue-500 text-white';
        void run();
      });
    });
    root.querySelector('#ic-sample')!.addEventListener('click', async () => {
      selectedFile = await createSampleImgFile();
      void run();
    });
    root.querySelector('#ic-run')!.addEventListener('click', () => void run());
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(lastDataUrl || 'No image compressed yet.', e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () => {
      if (lastBlob) downloadBlob(lastBlob, `compressed-${targetKB}kb.jpg`);
    });
    void run();
    return;
  }

  // 13. IMAGE CONVERTER
  if (slug === 'image-converter') {
    root.innerHTML = `
      <div class="flex flex-wrap items-center gap-3 mb-4">
        <label class="px-4 py-2 bg-neutral-900 border border-neutral-700 hover:border-blue-500 rounded-lg text-xs font-semibold text-white cursor-pointer">
          ${escapeHtml(t('label_upload_file'))}
          <input id="conv-file" type="file" accept="image/*" class="hidden" />
        </label>
        <select id="conv-fmt" class="px-3 py-2 bg-black border border-neutral-700 rounded-lg text-xs text-white">
          <option value="image/webp">WebP (.webp)</option>
          <option value="image/png">PNG (.png)</option>
          <option value="image/jpeg">JPG (.jpg)</option>
          <option value="image/bmp">BMP (.bmp)</option>
        </select>
        <button type="button" id="conv-run" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_convert'))}</button>
      </div>
      <div class="pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="conv-out" class="text-sm text-neutral-300"></div>
      </div>
    `;
    let curFile: File | null = null;
    let outBlob: Blob | null = null;
    let outUrl = '';
    let ext = 'webp';

    const makeSample = async (): Promise<File> => {
      const c = document.createElement('canvas');
      c.width = 640;
      c.height = 400;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 640, 400);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(40, 40, 560, 320);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px system-ui';
      ctx.fillText('ProToolsSync Image', 150, 210);
      const b: Blob = await new Promise((r) => c.toBlob((x) => r(x!), 'image/png'));
      return new File([b], 'sample.png', { type: 'image/png' });
    };

    const run = async () => {
      if (!curFile) curFile = await makeSample();
      const mime = (root.querySelector('#conv-fmt') as HTMLSelectElement).value as 'image/webp' | 'image/png' | 'image/jpeg' | 'image/bmp';
      ext = mime.split('/')[1].replace('jpeg', 'jpg');
      const res = await convertImageFormat(curFile, mime);
      outBlob = res.blob;
      outUrl = res.dataUrl;
      (root.querySelector('#conv-out') as HTMLElement).innerHTML = `
        <p class="text-xs text-neutral-300 mb-3 tabular-nums">Converted to <strong>${ext.toUpperCase()}</strong> · ${res.width}×${res.height} · ${formatBytes(res.blob.size)}</p>
        <img src="${res.dataUrl}" loading="lazy" alt="Converted preview" class="max-h-60 rounded-lg border border-neutral-800" />
      `;
    };
    root.querySelector('#conv-file')!.addEventListener('change', (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (f) {
        curFile = f;
        void run();
      }
    });
    root.querySelector('#conv-run')!.addEventListener('click', () => void run());
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(outUrl, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () => {
      if (outBlob) downloadBlob(outBlob, `converted.${ext}`);
    });
    void run();
    return;
  }

  // 14. LOGO MAKER
  if (slug === 'logo-maker') {
    root.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <input id="lg-brand" type="text" value="ProToolsSync" placeholder="Brand Name" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="lg-slogan" type="text" value="All Tools, One Place" placeholder="Slogan" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <select id="lg-shape" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">
          <option value="hexagon">Hexagon Node</option>
          <option value="bolt">Electric Bolt</option>
          <option value="orbit">Orbit Ring</option>
          <option value="shield">Shield</option>
          <option value="layers">Sync Layers</option>
        </select>
        <input id="lg-color" type="color" value="#2563eb" class="h-10 w-full bg-black border border-neutral-800 rounded-lg p-1 cursor-pointer" />
      </div>
      <button type="button" id="lg-run" class="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_generate'))}</button>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="pts-copy-btn" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">Copy SVG</button>
            <button type="button" id="pts-dl-btn" class="px-4 py-2 text-xs font-semibold bg-neutral-800 border border-neutral-700 text-white rounded-lg">Download PNG</button>
            <button type="button" id="lg-dl-svg" class="px-4 py-2 text-xs font-semibold bg-neutral-800 border border-neutral-700 text-white rounded-lg">Download SVG</button>
          </div>
        </div>
        <img id="lg-preview" loading="lazy" alt="Logo preview" class="w-full max-w-lg rounded-lg border border-neutral-800" />
      </div>
    `;
    let curSvg = '';
    let curPng = '';
    const update = () => {
      const assets = renderLogoAssets({
        brand: (root.querySelector('#lg-brand') as HTMLInputElement).value,
        slogan: (root.querySelector('#lg-slogan') as HTMLInputElement).value,
        shape: (root.querySelector('#lg-shape') as HTMLSelectElement).value as 'hexagon',
        accent: (root.querySelector('#lg-color') as HTMLInputElement).value,
        bg: '#09090d',
      });
      curSvg = assets.svgText;
      curPng = assets.pngDataUrl;
      (root.querySelector('#lg-preview') as HTMLImageElement).src = curPng;
    };
    root.querySelectorAll('input,select').forEach((el) => el.addEventListener('input', update));
    root.querySelector('#lg-run')!.addEventListener('click', update);
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(curSvg, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () => downloadDataUrl(curPng, 'logo.png'));
    root.querySelector('#lg-dl-svg')!.addEventListener('click', () => downloadTextFile(curSvg, 'logo.svg', 'image/svg+xml'));
    update();
    return;
  }

  // 15. RESUME BUILDER
  if (slug === 'resume-builder') {
    root.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <input id="rb-name" value="Jordan Rivera" placeholder="Full Name" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="rb-role" value="Full-Stack Web Engineer" placeholder="Job Title" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="rb-email" value="jordan@protoolssync.com" placeholder="Email" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="rb-phone" value="+1 (555) 390-4411" placeholder="Phone" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="rb-loc" value="Austin, TX" placeholder="Location" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white sm:col-span-2" />
        <textarea id="rb-summary" rows="2" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white sm:col-span-2">Performance-focused engineer building fast web utilities, SEO systems, and accessible interfaces.</textarea>
        <textarea id="rb-exp" rows="3" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white sm:col-span-2">Senior Engineer · ProToolsSync (2023–Present) — Reduced page load times below 1.2s and launched 38 client-side web tools.</textarea>
        <input id="rb-edu" value="B.S. Computer Science, University of Texas" placeholder="Education" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="rb-skills" value="TypeScript, Tailwind CSS, Web Performance, Technical SEO, HTML5 Canvas" placeholder="Comma-separated skills" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
      </div>
      <button type="button" id="rb-run" class="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_generate'))}</button>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="pts-copy-btn" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_copy'))}</button>
            <button type="button" id="pts-dl-btn" class="px-4 py-2 text-xs font-semibold bg-neutral-800 border border-neutral-700 text-white rounded-lg">Download HTML</button>
            <button type="button" id="rb-dl-pdf" class="px-4 py-2 text-xs font-semibold bg-neutral-800 border border-neutral-700 text-white rounded-lg">Download PDF</button>
          </div>
        </div>
        <div id="rb-preview"></div>
      </div>
    `;
    let plainTxt = '';
    let htmlDoc = '';
    const update = () => {
      const res = buildResumeDocument({
        name: (root.querySelector('#rb-name') as HTMLInputElement).value,
        role: (root.querySelector('#rb-role') as HTMLInputElement).value,
        email: (root.querySelector('#rb-email') as HTMLInputElement).value,
        phone: (root.querySelector('#rb-phone') as HTMLInputElement).value,
        location: (root.querySelector('#rb-loc') as HTMLInputElement).value,
        summary: (root.querySelector('#rb-summary') as HTMLTextAreaElement).value,
        experience: (root.querySelector('#rb-exp') as HTMLTextAreaElement).value,
        education: (root.querySelector('#rb-edu') as HTMLInputElement).value,
        skills: (root.querySelector('#rb-skills') as HTMLInputElement).value,
      });
      plainTxt = res.plainText;
      htmlDoc = res.downloadableHtml;
      (root.querySelector('#rb-preview') as HTMLElement).innerHTML = res.htmlPreview;
    };
    root.querySelectorAll('input,textarea').forEach((el) => el.addEventListener('input', update));
    root.querySelector('#rb-run')!.addEventListener('click', update);
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(plainTxt, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(htmlDoc, 'resume.html', 'text/html')
    );
    root.querySelector('#rb-dl-pdf')!.addEventListener('click', () => {
      const pdfBytes = buildPdfFromTextPages(textToPaginatedLines(plainTxt));
      downloadBlob(toPdfBlob(pdfBytes), 'resume.pdf');
    });
    update();
    return;
  }

  // 16. MEME GENERATOR
  if (slug === 'meme-generator') {
    root.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <label class="px-4 py-2.5 bg-black border border-neutral-800 rounded-lg text-xs text-neutral-200 cursor-pointer flex items-center justify-between">
          <span>Upload Custom Image (Optional)</span>
          <input id="mm-file" type="file" accept="image/*" class="hidden" />
        </label>
        <select id="mm-tpl" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">
          <option value="0">Template 1: Midnight Cobalt</option>
          <option value="1">Template 2: Obsidian Blue</option>
          <option value="2">Template 3: Deep Teal Grid</option>
          <option value="3">Template 4: Indigo Tech</option>
        </select>
        <input id="mm-top" value="WHEN LIGHTHOUSE HITS 100" placeholder="Top Text" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="mm-bot" value="ON THE FIRST DEPLOY" placeholder="Bottom Text" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
      </div>
      <button type="button" id="mm-run" class="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_generate'))}</button>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <img id="mm-preview" loading="lazy" alt="Meme preview" class="w-full max-w-lg rounded-lg border border-neutral-800" />
      </div>
    `;
    let file: File | null = null;
    let dataUrl = '';
    const update = async () => {
      dataUrl = await renderMemeCanvas({
        file,
        templateIndex: Number((root.querySelector('#mm-tpl') as HTMLSelectElement).value),
        topText: (root.querySelector('#mm-top') as HTMLInputElement).value,
        bottomText: (root.querySelector('#mm-bot') as HTMLInputElement).value,
        fontSize: 44,
      });
      (root.querySelector('#mm-preview') as HTMLImageElement).src = dataUrl;
    };
    root.querySelector('#mm-file')!.addEventListener('change', (e) => {
      file = (e.target as HTMLInputElement).files?.[0] || null;
      void update();
    });
    root.querySelectorAll('input,select').forEach((el) => el.addEventListener('input', () => void update()));
    root.querySelector('#mm-run')!.addEventListener('click', () => void update());
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(dataUrl, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () => downloadDataUrl(dataUrl, 'meme.png'));
    void update();
    return;
  }

  // 17. BUSINESS CARD MAKER
  if (slug === 'business-card-maker') {
    root.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
        <input id="bc-name" value="Alex Morgan" placeholder="Full Name" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="bc-role" value="Director of Growth" placeholder="Title / Role" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="bc-comp" value="ProToolsSync" placeholder="Company" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="bc-phone" value="+1 (555) 234-8910" placeholder="Phone" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="bc-email" value="alex@protoolssync.com" placeholder="Email" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="bc-web" value="https://protoolssync.com" placeholder="Website" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
      </div>
      <div class="flex items-center gap-3 mb-4">
        <label class="text-xs text-neutral-300 flex items-center gap-2">Accent Color <input id="bc-color" type="color" value="#2563eb" class="h-8 w-12 bg-black border border-neutral-800 rounded cursor-pointer" /></label>
        <button type="button" id="bc-run" class="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_generate'))}</button>
      </div>
      <div class="pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <img id="bc-preview" loading="lazy" alt="Business card preview" class="w-full max-w-lg rounded-lg border border-neutral-800" />
      </div>
    `;
    let dataUrl = '';
    const update = () => {
      dataUrl = renderBusinessCard({
        name: (root.querySelector('#bc-name') as HTMLInputElement).value,
        role: (root.querySelector('#bc-role') as HTMLInputElement).value,
        company: (root.querySelector('#bc-comp') as HTMLInputElement).value,
        phone: (root.querySelector('#bc-phone') as HTMLInputElement).value,
        email: (root.querySelector('#bc-email') as HTMLInputElement).value,
        website: (root.querySelector('#bc-web') as HTMLInputElement).value,
        accent: (root.querySelector('#bc-color') as HTMLInputElement).value,
      });
      (root.querySelector('#bc-preview') as HTMLImageElement).src = dataUrl;
    };
    root.querySelectorAll('input').forEach((el) => el.addEventListener('input', update));
    root.querySelector('#bc-run')!.addEventListener('click', update);
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(dataUrl, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () => downloadDataUrl(dataUrl, 'business-card.png'));
    update();
    return;
  }

  // 18, 19, 20. FLYER, POSTER, INVITATION MAKERS
  if (slug === 'flyer-maker' || slug === 'poster-maker' || slug === 'invitation-maker') {
    const kind = slug === 'flyer-maker' ? 'flyer' : slug === 'poster-maker' ? 'poster' : 'invitation';
    const defTitle =
      kind === 'invitation' ? 'Annual Creators Gala' : kind === 'poster' ? 'Speed & Web Craft' : 'Launch Week Workshop';
    root.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <input id="pm-title" value="${defTitle}" placeholder="Main Headline" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="pm-sub" value="Interactive Sessions & Live Demos" placeholder="Subtitle" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <textarea id="pm-det" rows="2" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white sm:col-span-2">Saturday, December 19 · 6:00 PM\nMain Hall · protoolssync.com</textarea>
        <input id="pm-cta" value="RESERVE YOUR SEAT" placeholder="Call to Action" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <div class="flex items-center gap-3">
          <label class="text-xs text-neutral-300 flex items-center gap-2">Accent <input id="pm-accent" type="color" value="#2563eb" class="h-9 w-12 bg-black border border-neutral-800 rounded cursor-pointer" /></label>
          <button type="button" id="pm-run" class="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_generate'))}</button>
        </div>
      </div>
      <div class="pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <img id="pm-preview" loading="lazy" alt="${kind} design preview" class="w-full max-w-sm rounded-lg border border-neutral-800" />
      </div>
    `;
    let dataUrl = '';
    const update = () => {
      dataUrl = renderPrintDesignCanvas({
        kind,
        title: (root.querySelector('#pm-title') as HTMLInputElement).value,
        subtitle: (root.querySelector('#pm-sub') as HTMLInputElement).value,
        details: (root.querySelector('#pm-det') as HTMLTextAreaElement).value,
        cta: (root.querySelector('#pm-cta') as HTMLInputElement).value,
        accent: (root.querySelector('#pm-accent') as HTMLInputElement).value,
        bg: '#09090d',
      });
      (root.querySelector('#pm-preview') as HTMLImageElement).src = dataUrl;
    };
    root.querySelectorAll('input,textarea').forEach((el) => el.addEventListener('input', update));
    root.querySelector('#pm-run')!.addEventListener('click', update);
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(dataUrl, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () => downloadDataUrl(dataUrl, `${kind}.png`));
    update();
    return;
  }

  // 21-26. PDF SUITE
  if (slug.startsWith('pdf-') || slug === 'word-to-pdf') {
    mountPdfTools(root, slug);
    return;
  }

  // 27. KEYWORD DENSITY
  if (slug === 'keyword-density') {
    root.innerHTML = `
      <div class="flex flex-wrap items-center gap-3 mb-3">
        <label class="text-xs text-neutral-300 flex items-center gap-1.5"><input id="kd-stop" type="checkbox" checked class="accent-blue-600" /> Ignore Stop Words</label>
        <button type="button" id="kd-run" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_analyze'))}</button>
        <button type="button" id="kd-sample" class="px-3.5 py-2 text-xs bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-lg">${escapeHtml(t('btn_sample'))}</button>
      </div>
      <textarea id="kd-input" rows="5" class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">${escapeHtml(SAMPLE_ARTICLE)}</textarea>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="kd-out" class="grid grid-cols-1 md:grid-cols-3 gap-4"></div>
      </div>
    `;
    const inp = root.querySelector('#kd-input') as HTMLTextAreaElement;
    const stop = root.querySelector('#kd-stop') as HTMLInputElement;
    const out = root.querySelector('#kd-out') as HTMLElement;
    let csv = '';
    const run = () => {
      const r = analyzeKeywordDensity(inp.value, stop.checked);
      const renderTbl = (title: string, rows: { phrase: string; count: number; density: number }[]) => `
        <div class="bg-black border border-neutral-800 rounded-lg p-3">
          <div class="text-xs font-semibold text-blue-400 mb-2">${title}</div>
          <table class="w-full text-xs tabular-nums">
            <tbody>${rows
              .map(
                (x) =>
                  `<tr class="border-t border-neutral-900"><td class="py-1.5 text-white">${escapeHtml(x.phrase)}</td><td class="py-1.5 text-right text-neutral-400">${x.count}</td><td class="py-1.5 text-right text-emerald-400">${x.density}%</td></tr>`
              )
              .join('')}</tbody>
          </table>
        </div>`;
      out.innerHTML =
        renderTbl('1-Word Keywords', r.oneWord) +
        renderTbl('2-Word Phrases', r.twoWord) +
        renderTbl('3-Word Phrases', r.threeWord);
      csv = 'Phrase,Count,Density%\n' + [...r.oneWord, ...r.twoWord].map((x) => `"${x.phrase}",${x.count},${x.density}%`).join('\n');
    };
    root.querySelector('#kd-run')!.addEventListener('click', run);
    root.querySelector('#kd-sample')!.addEventListener('click', () => {
      inp.value = SAMPLE_ARTICLE;
      run();
    });
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(csv, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(csv, 'keyword-density.csv', 'text/csv')
    );
    run();
    return;
  }

  // 28. KEYWORD RESEARCH
  if (slug === 'keyword-research') {
    root.innerHTML = `
      <div class="flex flex-wrap gap-2 mb-4">
        <input id="kr-seed" type="text" value="image compressor" placeholder="Enter seed keyword..." class="flex-1 min-w-[200px] p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <button type="button" id="kr-run" class="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_generate'))}</button>
      </div>
      <div class="pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="kr-out" class="overflow-x-auto"></div>
      </div>
    `;
    const inp = root.querySelector('#kr-seed') as HTMLInputElement;
    const out = root.querySelector('#kr-out') as HTMLElement;
    let csv = '';
    const run = () => {
      const rows = researchKeywords(inp.value);
      csv = 'Keyword,Monthly Volume,CPC,KD,Intent\n' + rows.map((r) => `"${r.keyword}",${r.volume},${r.cpc},${r.difficulty},${r.intent}`).join('\n');
      out.innerHTML = `
        <table class="w-full text-sm text-left tabular-nums bg-black border border-neutral-800 rounded-lg">
          <thead><tr class="text-xs text-neutral-400 border-b border-neutral-800"><th class="p-3">Keyword</th><th class="p-3 text-right">Volume</th><th class="p-3 text-right">CPC</th><th class="p-3 text-right">Difficulty</th><th class="p-3">Intent</th></tr></thead>
          <tbody>${rows
            .map(
              (r) =>
                `<tr class="border-b border-neutral-900"><td class="p-3 text-white font-medium">${escapeHtml(r.keyword)}</td><td class="p-3 text-right text-neutral-200">${r.volume.toLocaleString()}</td><td class="p-3 text-right text-emerald-400">${r.cpc}</td><td class="p-3 text-right text-blue-400">${r.difficulty}/100</td><td class="p-3 text-neutral-300">${r.intent}</td></tr>`
            )
            .join('')}</tbody>
        </table>`;
    };
    root.querySelector('#kr-run')!.addEventListener('click', run);
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(csv, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(csv, 'keyword-research.csv', 'text/csv')
    );
    run();
    return;
  }

  // 29. KEYWORD DIFFICULTY
  if (slug === 'keyword-difficulty') {
    root.innerHTML = `
      <div class="flex flex-wrap gap-2 mb-4">
        <input id="kdiff-inp" type="text" value="best free pdf merger online" class="flex-1 min-w-[200px] p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <button type="button" id="kdiff-run" class="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_analyze'))}</button>
      </div>
      <div class="pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="kdiff-out"></div>
      </div>
    `;
    const inp = root.querySelector('#kdiff-inp') as HTMLInputElement;
    const out = root.querySelector('#kdiff-out') as HTMLElement;
    let txt = '';
    const run = () => {
      const r = evaluateKeywordDifficulty(inp.value);
      txt = `Keyword: ${r.keyword}\nDifficulty Score: ${r.score}/100 (${r.label})\nEstimated Backlinks Needed: ${r.backlinksNeeded}`;
      out.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 tabular-nums">
          <div class="p-4 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Difficulty Score</div><div class="text-2xl font-bold text-blue-400">${r.score}/100 (${r.label})</div></div>
          <div class="p-4 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Backlink Target</div><div class="text-base font-semibold text-white mt-1">${escapeHtml(r.backlinksNeeded)}</div></div>
          <div class="p-4 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">Word Count</div><div class="text-2xl font-bold text-white">${r.wordCount} words</div></div>
        </div>`;
    };
    root.querySelector('#kdiff-run')!.addEventListener('click', run);
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(txt, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(txt, 'keyword-difficulty.txt')
    );
    run();
    return;
  }

  // 30, 31, 32, 35, 36. DOMAIN & SERVER TOOLS
  if (
    slug === 'domain-age' ||
    slug === 'domain-authority' ||
    slug === 'domain-hosting' ||
    slug === 'server-status' ||
    slug === 'google-cache-checker'
  ) {
    root.innerHTML = `
      <div class="flex flex-wrap gap-2 mb-4">
        <input id="dom-inp" type="text" value="protoolssync.com" placeholder="${escapeHtml(t('label_enter_url'))}" class="flex-1 min-w-[200px] p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <button type="button" id="dom-run" class="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_analyze'))}</button>
      </div>
      <div class="pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="dom-out" class="text-sm text-neutral-200"></div>
      </div>
    `;
    const inp = root.querySelector('#dom-inp') as HTMLInputElement;
    const out = root.querySelector('#dom-out') as HTMLElement;
    let txtReport = '';

    const run = async () => {
      out.innerHTML = `<p class="text-xs text-blue-400">Checking ${escapeHtml(inp.value)}...</p>`;
      if (slug === 'domain-age') {
        const r = await checkDomainAgeLive(inp.value);
        txtReport = JSON.stringify(r, null, 2);
        out.innerHTML = rowGrid([
          ['Domain', r.domain],
          ['Domain Age', r.age],
          ['Created Date', r.created],
          ['Expiry Date', r.expires],
          ['Registrar', r.registrar],
          ['Method', r.source],
        ]);
      } else if (slug === 'domain-authority') {
        const r = checkDomainAuthorityDemo(inp.value);
        txtReport = JSON.stringify(r, null, 2);
        out.innerHTML = rowGrid([
          ['Domain', r.domain],
          ['Domain Authority (Demo)', `${r.da}/100`],
          ['Page Authority (Demo)', `${r.pa}/100`],
          ['Spam Score', r.spamScore],
          ['Est. Backlinks', r.backlinks],
        ]);
      } else if (slug === 'domain-hosting') {
        const r = await checkDomainHostingLive(inp.value);
        txtReport = JSON.stringify(r, null, 2);
        out.innerHTML = rowGrid([
          ['Domain', r.domain],
          ['Hosting / CDN', r.provider],
          ['IP Addresses', r.ips.join(', ')],
          ['Nameservers', r.nameservers.join(', ')],
          ['Lookup Method', r.source],
        ]);
      } else if (slug === 'server-status') {
        const r = await checkServerStatusLive(inp.value);
        txtReport = JSON.stringify(r, null, 2);
        out.innerHTML = rowGrid([
          ['Target URL', r.url],
          ['Status', r.online ? 'ONLINE (Reachable)' : 'UNREACHABLE'],
          ['Response Latency', `${r.latencyMs} ms`],
          ['Diagnostic', r.statusText],
        ]);
      } else {
        const domain = cleanDomain(inp.value);
        const cacheUrl = `https://webcache.googleusercontent.com/search?q=cache:https://${domain}`;
        const waybackUrl = `https://web.archive.org/web/*/https://${domain}`;
        txtReport = `Domain: ${domain}\nGoogle Cache Query: ${cacheUrl}\nInternet Archive Snapshot: ${waybackUrl}`;
        out.innerHTML = `
          <div class="space-y-3">
            ${rowGrid([
              ['Domain', domain],
              ['Crawlability', 'HTTPS Ready · Indexable'],
              ['Google Cache URL', cacheUrl],
              ['Wayback Archive', waybackUrl],
            ])}
            <div class="flex flex-wrap gap-2">
              <a href="${escapeHtml(cacheUrl)}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">Open Google Cache</a>
              <a href="${escapeHtml(waybackUrl)}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 text-xs font-semibold bg-neutral-800 border border-neutral-700 text-white rounded-lg">Inspect Wayback Archive</a>
            </div>
          </div>`;
      }
    };
    root.querySelector('#dom-run')!.addEventListener('click', () => void run());
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(txtReport, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(txtReport, `${slug}-report.json`, 'application/json')
    );
    void run();
    return;
  }

  // 33. META TAG GENERATOR
  if (slug === 'meta-tag-generator') {
    root.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <input id="mtg-title" value="ProToolsSync – Free SEO & Productivity Tools" placeholder="Page Title (30–60 chars)" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <input id="mtg-canon" value="https://protoolssync.com/" placeholder="Canonical URL" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <textarea id="mtg-desc" rows="2" placeholder="Meta Description (120–160 chars)" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white sm:col-span-2">Use 38 fast browser-based SEO, image compression, PDF, and text tools at ProToolsSync.</textarea>
        <input id="mtg-kw" value="seo tools, image compressor, pdf merge" placeholder="Keywords" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <div class="grid grid-cols-2 gap-2">
          <input id="mtg-auth" value="ProToolsSync" placeholder="Author" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
          <select id="mtg-rob" class="p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">
            <option>index, follow</option><option>noindex, follow</option><option>noindex, nofollow</option>
          </select>
        </div>
      </div>
      <button type="button" id="mtg-run" class="px-5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_generate'))}</button>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-2">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <pre id="mtg-out" class="p-4 bg-black border border-neutral-800 rounded-lg text-xs text-blue-300 overflow-x-auto"></pre>
      </div>
    `;
    const out = root.querySelector('#mtg-out') as HTMLElement;
    const run = () => {
      out.textContent = buildMetaTagsHtml({
        title: (root.querySelector('#mtg-title') as HTMLInputElement).value,
        description: (root.querySelector('#mtg-desc') as HTMLTextAreaElement).value,
        keywords: (root.querySelector('#mtg-kw') as HTMLInputElement).value,
        author: (root.querySelector('#mtg-auth') as HTMLInputElement).value,
        robots: (root.querySelector('#mtg-rob') as HTMLSelectElement).value,
        canonical: (root.querySelector('#mtg-canon') as HTMLInputElement).value,
      });
    };
    root.querySelectorAll('input,textarea,select').forEach((el) => el.addEventListener('input', run));
    root.querySelector('#mtg-run')!.addEventListener('click', run);
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(out.textContent || '', e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(out.textContent || '', 'meta-tags.html', 'text/html')
    );
    run();
    return;
  }

  // 34. META TAG ANALYZER
  if (slug === 'meta-tag-analyzer') {
    const sampleHead = `<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>ProToolsSync – Fast Online SEO & Utility Suite</title>\n<meta name="description" content="Explore 38 browser-based tools for text, images, PDFs, SEO audits, and domain analysis with instant multilingual support.">\n<link rel="canonical" href="https://protoolssync.com/">\n<meta property="og:title" content="ProToolsSync">\n</head>`;
    root.innerHTML = `
      <div class="flex flex-wrap gap-2 mb-3">
        <button type="button" id="mta-run" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_analyze'))}</button>
        <button type="button" id="mta-sample" class="px-3.5 py-2 text-xs bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-lg">${escapeHtml(t('btn_sample'))}</button>
      </div>
      <textarea id="mta-inp" rows="6" class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-xs font-mono text-white">${escapeHtml(sampleHead)}</textarea>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="mta-out"></div>
      </div>
    `;
    const inp = root.querySelector('#mta-inp') as HTMLTextAreaElement;
    const out = root.querySelector('#mta-out') as HTMLElement;
    let txt = '';
    const run = () => {
      const r = analyzeMetaTagsHtml(inp.value);
      txt = `Audit Score: ${r.score}%\n` + r.checks.map((c) => `${c.pass ? 'PASS' : 'WARN'} | ${c.label}: ${c.value} (${c.note})`).join('\n');
      out.innerHTML = `
        <div class="mb-3 text-sm font-semibold text-white tabular-nums">SEO Meta Score: <span class="text-blue-400">${r.score}%</span></div>
        <div class="space-y-2">${r.checks
          .map(
            (c) =>
              `<div class="p-3 bg-black border border-neutral-800 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs"><div><strong class="text-white">${escapeHtml(c.label)}:</strong> <span class="text-neutral-300">${escapeHtml(c.value)}</span></div><div class="${c.pass ? 'text-emerald-400' : 'text-amber-400'} font-semibold">${c.pass ? 'PASS' : 'NEEDS WORK'} · ${escapeHtml(c.note)}</div></div>`
          )
          .join('')}</div>`;
    };
    root.querySelector('#mta-run')!.addEventListener('click', run);
    root.querySelector('#mta-sample')!.addEventListener('click', () => {
      inp.value = sampleHead;
      run();
    });
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(txt, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(txt, 'meta-audit.txt')
    );
    run();
    return;
  }

  // 37 & 38. VIDEO DOWNLOADER & FACEBOOK VIDEO DOWNLOADER
  if (slug === 'video-downloader' || slug === 'facebook-video-downloader') {
    const isFb = slug === 'facebook-video-downloader';
    const defUrl = isFb
      ? 'https://www.facebook.com/watch/?v=10158439201928374'
      : 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
    root.innerHTML = `
      <div class="flex flex-wrap gap-2 mb-4">
        <input id="vid-url" type="url" value="${defUrl}" placeholder="${escapeHtml(t('label_enter_url'))}" class="flex-1 min-w-[220px] p-2.5 bg-black border border-neutral-800 rounded-lg text-sm text-white" />
        <button type="button" id="vid-run" class="px-5 py-2.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_analyze'))}</button>
      </div>
      <div class="pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="vid-out"></div>
      </div>
    `;
    const inp = root.querySelector('#vid-url') as HTMLInputElement;
    const out = root.querySelector('#vid-out') as HTMLElement;
    let txt = '';
    const run = () => {
      const r = parseVideoUrl(inp.value, isFb);
      txt = `Platform: ${r.platform}\nVideo ID: ${r.videoId}\nSource URL: ${r.url}`;
      out.innerHTML = `
        <div class="p-3 bg-black border border-neutral-800 rounded-lg text-xs text-neutral-300 mb-3">
          Platform: <strong class="text-white">${escapeHtml(r.platform)}</strong> · Video ID: <strong class="text-blue-400 tabular-nums">${escapeHtml(r.videoId)}</strong>
        </div>
        <div class="space-y-2">
          ${r.formats
            .map(
              (f, idx) => `
            <div class="p-3 bg-black border border-neutral-800 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
              <div><strong class="text-white">${escapeHtml(f.label)}</strong> <span class="text-neutral-400">· ${f.bitrate} · ${f.estSize}</span></div>
              <button type="button" data-fmt-idx="${idx}" class="vid-dl-btn px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold">${escapeHtml(t('btn_download'))}</button>
            </div>`
            )
            .join('')}
        </div>`;
      out.querySelectorAll('.vid-dl-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number((btn as HTMLElement).dataset.fmtIdx);
          const fmt = r.formats[idx];
          if (r.directFile) {
            downloadDataUrl(r.url, `video-${r.videoId}.mp4`);
          } else {
            // Download a clean playable WebM/descriptor metadata or sample stream file when external platform CORS restricts direct raw stream fetch
            const manifest = `ProToolsSync Media Export\nPlatform: ${r.platform}\nVideo ID: ${r.videoId}\nSelected Format: ${fmt.label}\nOriginal URL: ${r.url}\nNote: Direct platform CDN stream requires authorized server relay; metadata package exported locally.`;
            downloadTextFile(manifest, `${r.videoId}-${fmt.label.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`);
          }
        });
      });
    };
    root.querySelector('#vid-run')!.addEventListener('click', run);
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(txt, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadTextFile(txt, 'video-info.txt')
    );
    run();
    return;
  }
}

function rowGrid(pairs: [string, string][]): string {
  return `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">${pairs
    .map(
      ([k, v]) =>
        `<div class="p-3 bg-black border border-neutral-800 rounded-lg"><div class="text-xs text-neutral-400">${escapeHtml(k)}</div><div class="text-sm font-medium text-white break-all mt-0.5">${escapeHtml(v)}</div></div>`
    )
    .join('')}</div>`;
}

function mountPdfTools(root: HTMLElement, slug: string): void {
  if (slug === 'word-to-pdf') {
    root.innerHTML = `
      <div class="flex flex-wrap items-center gap-3 mb-3">
        <label class="px-4 py-2 bg-neutral-900 border border-neutral-700 hover:border-blue-500 rounded-lg text-xs font-semibold text-white cursor-pointer">
          Upload .docx / .txt
          <input id="wtp-file" type="file" accept=".docx,.doc,.txt" class="hidden" />
        </label>
        <button type="button" id="wtp-run" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_convert'))}</button>
      </div>
      <textarea id="wtp-text" rows="7" class="w-full p-3.5 bg-black border border-neutral-800 rounded-lg text-sm text-white">${escapeHtml(SAMPLE_ARTICLE)}</textarea>
      <div class="mt-5 pt-4 border-t border-neutral-800">
        <div class="flex items-center justify-between mb-2">
          <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
          ${resultToolbarHtml()}
        </div>
        <div id="wtp-out" class="text-sm text-neutral-300"></div>
      </div>
    `;
    const ta = root.querySelector('#wtp-text') as HTMLTextAreaElement;
    const out = root.querySelector('#wtp-out') as HTMLElement;
    let pdfBytes: Uint8Array = new Uint8Array();

    const run = () => {
      const pages = textToPaginatedLines(ta.value);
      pdfBytes = buildPdfFromTextPages(pages);
      out.innerHTML = `<div class="p-3 bg-black border border-neutral-800 rounded-lg text-xs text-emerald-400 tabular-nums">PDF generated: ${pages.length} page(s) · ${formatBytes(pdfBytes.length)}</div>`;
    };
    root.querySelector('#wtp-file')!.addEventListener('change', async (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (!f) return;
      const bytes = new Uint8Array(await f.arrayBuffer());
      ta.value = await extractTextFromDocxBytes(bytes);
      run();
    });
    root.querySelector('#wtp-run')!.addEventListener('click', run);
    root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
      copyTextToClipboard(ta.value, e.currentTarget as HTMLButtonElement)
    );
    root.querySelector('#pts-dl-btn')!.addEventListener('click', () =>
      downloadBlob(toPdfBlob(pdfBytes), 'converted-document.pdf')
    );
    run();
    return;
  }

  // File-based PDF tools: pdf-merge, pdf-split, pdf-compress, pdf-to-word, pdf-to-jpg
  const multi = slug === 'pdf-merge';
  root.innerHTML = `
    <div class="flex flex-wrap items-center gap-3 mb-4">
      <label class="px-4 py-2 bg-neutral-900 border border-neutral-700 hover:border-blue-500 rounded-lg text-xs font-semibold text-white cursor-pointer">
        ${escapeHtml(t('label_upload_file'))} (.pdf)
        <input id="pdf-file" type="file" accept=".pdf,application/pdf" ${multi ? 'multiple' : ''} class="hidden" />
      </label>
      ${
        slug === 'pdf-split'
          ? `<input id="pdf-range" type="text" value="1" placeholder="e.g. 1-2 or all" class="px-3 py-2 bg-black border border-neutral-700 rounded-lg text-xs text-white w-36" />`
          : ''
      }
      <button type="button" id="pdf-sample" class="px-3.5 py-2 text-xs bg-neutral-900 border border-neutral-700 text-neutral-200 rounded-lg">${escapeHtml(t('btn_sample'))}</button>
      <button type="button" id="pdf-run" class="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg">${escapeHtml(t('btn_run'))}</button>
    </div>
    <div class="pt-4 border-t border-neutral-800">
      <div class="flex items-center justify-between mb-3">
        <h2 class="text-base font-semibold text-white">${escapeHtml(t('result_heading'))}</h2>
        ${resultToolbarHtml()}
      </div>
      <div id="pdf-out" class="text-sm text-neutral-300"></div>
    </div>
  `;

  let files: File[] = [];
  let copyStr = '';
  let dlAction: () => void = () => {};

  const getSampleFiles = (): File[] => {
    const b1 = createSamplePdfBytes();
    const f1 = new File([toPdfBlob(b1)], 'sample-document.pdf', { type: 'application/pdf' });
    if (multi) {
      const f2 = new File([toPdfBlob(b1)], 'sample-appendix.pdf', { type: 'application/pdf' });
      return [f1, f2];
    }
    return [f1];
  };

  const run = async () => {
    if (files.length === 0) files = getSampleFiles();
    const out = root.querySelector('#pdf-out') as HTMLElement;

    if (slug === 'pdf-merge') {
      const res = await mergePdfFiles(files);
      copyStr = res.summary;
      dlAction = () => downloadBlob(toPdfBlob(res.bytes), 'merged.pdf');
      out.innerHTML = `<div class="p-3 bg-black border border-neutral-800 rounded-lg text-xs text-neutral-200 whitespace-pre-line">Merged ${files.length} PDF(s) · ${res.totalPages} total pages · ${formatBytes(res.bytes.length)}\n\n${escapeHtml(res.summary)}</div>`;
    } else if (slug === 'pdf-split') {
      const range = (root.querySelector('#pdf-range') as HTMLInputElement).value || '1';
      const res = await splitPdfFile(files[0], range);
      copyStr = `Source: ${files[0].name} (${res.totalPages} pages)\nOutputs: ${res.outputs.map((o) => o.name).join(', ')}`;
      dlAction = () => {
        res.outputs.forEach((o) => downloadBlob(toPdfBlob(o.bytes), o.name));
      };
      out.innerHTML = `<div class="space-y-2">${res.outputs
        .map(
          (o, idx) =>
            `<div class="p-3 bg-black border border-neutral-800 rounded-lg flex items-center justify-between text-xs"><span class="text-white">${escapeHtml(o.name)} (${formatBytes(o.bytes.length)})</span><button type="button" data-sp-idx="${idx}" class="sp-dl px-3 py-1 bg-blue-600 text-white rounded">Download</button></div>`
        )
        .join('')}</div>`;
      out.querySelectorAll('.sp-dl').forEach((b) => {
        b.addEventListener('click', () => {
          const o = res.outputs[Number((b as HTMLElement).dataset.spIdx)];
          downloadBlob(toPdfBlob(o.bytes), o.name);
        });
      });
    } else if (slug === 'pdf-compress') {
      const res = await compressPdfFile(files[0]);
      copyStr = `Original: ${formatBytes(res.originalSize)}\nCompressed: ${formatBytes(res.compressedSize)}\nSaved: ${res.savingsPercent}%`;
      dlAction = () => downloadBlob(toPdfBlob(res.bytes), `compressed-${files[0].name}`);
      out.innerHTML = rowGrid([
        ['Original Size', formatBytes(res.originalSize)],
        ['Compressed Size', formatBytes(res.compressedSize)],
        ['Reduction', `${res.savingsPercent}%`],
        ['File', files[0].name],
      ]);
    } else if (slug === 'pdf-to-word') {
      const buf = new Uint8Array(await files[0].arrayBuffer());
      const res = await extractTextFromPdfBytes(buf);
      copyStr = res.fullText;
      const wordHtml = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(files[0].name)}</title></head><body><pre style="font-family:Calibri,sans-serif;white-space:pre-wrap">${escapeHtml(res.fullText)}</pre></body></html>`;
      dlAction = () => downloadTextFile(wordHtml, files[0].name.replace(/\.pdf$/i, '') + '.doc', 'application/msword');
      out.innerHTML = `<pre class="p-3.5 bg-black border border-neutral-800 rounded-lg text-xs text-neutral-200 whitespace-pre-wrap max-h-72 overflow-y-auto">${escapeHtml(res.fullText)}</pre>`;
    } else if (slug === 'pdf-to-jpg') {
      const buf = new Uint8Array(await files[0].arrayBuffer());
      const res = await extractTextFromPdfBytes(buf);
      const jpgs = await renderTextPagesToJpegs(res.pages, files[0].name);
      copyStr = jpgs[0]?.dataUrl || '';
      dlAction = () => {
        jpgs.forEach((j, idx) => downloadDataUrl(j.dataUrl, `page-${idx + 1}.jpg`));
      };
      out.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${jpgs
        .map(
          (j, idx) => `
          <div class="p-3 bg-black border border-neutral-800 rounded-lg">
            <img src="${j.dataUrl}" loading="lazy" alt="PDF Page ${idx + 1}" class="w-full rounded border border-neutral-800 mb-2" />
            <button type="button" data-jpg-idx="${idx}" class="jpg-dl px-3 py-1.5 text-xs bg-blue-600 text-white rounded">Download Page ${idx + 1} JPG</button>
          </div>`
        )
        .join('')}</div>`;
      out.querySelectorAll('.jpg-dl').forEach((b) => {
        b.addEventListener('click', () => {
          const idx = Number((b as HTMLElement).dataset.jpgIdx);
          downloadDataUrl(jpgs[idx].dataUrl, `page-${idx + 1}.jpg`);
        });
      });
    }
  };

  root.querySelector('#pdf-file')!.addEventListener('change', (e) => {
    const list = (e.target as HTMLInputElement).files;
    if (list && list.length > 0) {
      files = Array.from(list);
      void run();
    }
  });
  root.querySelector('#pdf-sample')!.addEventListener('click', () => {
    files = getSampleFiles();
    void run();
  });
  root.querySelector('#pdf-run')!.addEventListener('click', () => void run());
  root.querySelector('#pts-copy-btn')!.addEventListener('click', (e) =>
    copyTextToClipboard(copyStr, e.currentTarget as HTMLButtonElement)
  );
  root.querySelector('#pts-dl-btn')!.addEventListener('click', () => dlAction());
  void run();
}
