// The site can live in a sub-folder (GitHub Pages: /gowrishankar-chiropractor/). Every internal path goes through url().
const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
export const url = (p: string) => (p.startsWith('/') ? `${BASE}${p}` : p);
export const stripBase = (pathname: string) => (BASE && pathname.startsWith(BASE) ? pathname.slice(BASE.length) || '/' : pathname);
