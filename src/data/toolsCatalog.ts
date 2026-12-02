export type ToolCategoryId =
  | 'all'
  | 'text'
  | 'image'
  | 'pdf'
  | 'seo'
  | 'video';

export interface ToolDefinition {
  slug: string;
  category: Exclude<ToolCategoryId, 'all'>;
  popular?: boolean;
  icon: 'text' | 'image' | 'pdf' | 'seo' | 'video' | 'ai' | 'design';
}

export const TOOL_CATEGORIES: { id: ToolCategoryId; i18nKey: string }[] = [
  { id: 'all', i18nKey: 'cat_all' },
  { id: 'text', i18nKey: 'cat_text' },
  { id: 'image', i18nKey: 'cat_image' },
  { id: 'pdf', i18nKey: 'cat_pdf' },
  { id: 'seo', i18nKey: 'cat_seo' },
  { id: 'video', i18nKey: 'cat_video' },
];

export const TOOLS_CATALOG: ToolDefinition[] = [
  // Text & AI Writing (11 tools)
  { slug: 'word-counter', category: 'text', popular: true, icon: 'text' },
  { slug: 'case-converter', category: 'text', popular: true, icon: 'text' },
  { slug: 'text-summarizer', category: 'text', popular: true, icon: 'text' },
  { slug: 'article-rewriter', category: 'text', icon: 'text' },
  { slug: 'grammar-checker', category: 'text', popular: true, icon: 'text' },
  { slug: 'paraphraser', category: 'text', popular: true, icon: 'text' },
  { slug: 'small-text-generator', category: 'text', icon: 'text' },
  { slug: 'citation-generator', category: 'text', icon: 'text' },
  { slug: 'plagiarism-checker', category: 'text', popular: true, icon: 'ai' },
  { slug: 'ai-detector', category: 'text', popular: true, icon: 'ai' },
  { slug: 'ai-writer', category: 'text', icon: 'ai' },

  // Image & Design Studio (9 tools)
  { slug: 'image-compressor', category: 'image', popular: true, icon: 'image' },
  { slug: 'image-converter', category: 'image', popular: true, icon: 'image' },
  { slug: 'logo-maker', category: 'image', icon: 'design' },
  { slug: 'resume-builder', category: 'image', icon: 'design' },
  { slug: 'meme-generator', category: 'image', icon: 'design' },
  { slug: 'business-card-maker', category: 'image', icon: 'design' },
  { slug: 'flyer-maker', category: 'image', icon: 'design' },
  { slug: 'poster-maker', category: 'image', icon: 'design' },
  { slug: 'invitation-maker', category: 'image', icon: 'design' },

  // PDF Utilities (6 tools)
  { slug: 'pdf-merge', category: 'pdf', popular: true, icon: 'pdf' },
  { slug: 'pdf-split', category: 'pdf', icon: 'pdf' },
  { slug: 'pdf-compress', category: 'pdf', popular: true, icon: 'pdf' },
  { slug: 'pdf-to-word', category: 'pdf', icon: 'pdf' },
  { slug: 'word-to-pdf', category: 'pdf', icon: 'pdf' },
  { slug: 'pdf-to-jpg', category: 'pdf', icon: 'pdf' },

  // SEO, Domain & Webmaster (10 tools)
  { slug: 'keyword-density', category: 'seo', icon: 'seo' },
  { slug: 'keyword-research', category: 'seo', popular: true, icon: 'seo' },
  { slug: 'keyword-difficulty', category: 'seo', icon: 'seo' },
  { slug: 'domain-age', category: 'seo', icon: 'seo' },
  { slug: 'domain-authority', category: 'seo', icon: 'seo' },
  { slug: 'domain-hosting', category: 'seo', icon: 'seo' },
  { slug: 'meta-tag-generator', category: 'seo', icon: 'seo' },
  { slug: 'meta-tag-analyzer', category: 'seo', icon: 'seo' },
  { slug: 'server-status', category: 'seo', icon: 'seo' },
  { slug: 'google-cache-checker', category: 'seo', icon: 'seo' },

  // Video Downloaders (2 tools)
  { slug: 'video-downloader', category: 'video', popular: true, icon: 'video' },
  { slug: 'facebook-video-downloader', category: 'video', icon: 'video' },
];

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS_CATALOG.find((t) => t.slug === slug);
}
