import { en, type Dict } from './en';
import { te } from './te';
import type { Lang } from '../data/site';

export const dicts: Record<Lang, Dict> = { en, te };
export const t = (lang: Lang): Dict => dicts[lang];

import { url, stripBase } from '../lib/url';
export { url };

// '/how-it-works/' -> '/te/how-it-works/' for Telugu (with the sub-folder in front, if any).
export const href = (lang: Lang, path: string) => url(lang === 'te' ? `/te${path === '/' ? '/' : path}` : path);

// The same page in the other language. The not-found page has no Telugu twin, so it links to the home page.
export const counterpart = (pathname: string): { lang: Lang; path: string } => {
  const p = stripBase(pathname);
  const te = p.startsWith('/te/') || p === '/te';
  if (/^\/(te\/)?404/.test(p)) return te ? { lang: 'en', path: url('/') } : { lang: 'te', path: url('/te/') };
  return te ? { lang: 'en', path: url(p.replace(/^\/te/, '') || '/') } : { lang: 'te', path: url(`/te${p}`) };
};

export type { Dict };
