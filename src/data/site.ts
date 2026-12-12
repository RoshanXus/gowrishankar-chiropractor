// Facts shared by both languages. Words live in src/i18n/en.ts and src/i18n/te.ts.
import { url } from '../lib/url';
// Text in [square brackets] is a fact still needed from Gowri Shankar.

export const site = {
  phones: [
    { label: '+91 99635 23356', tel: '+919963523356' },
    { label: '+91 90328 23356', tel: '+919032823356' },
  ],
  whatsapp: 'https://wa.me/919963523356',
  instagram: 'https://www.instagram.com/chiropractor.gowrishankar/',
  youtube: 'https://www.youtube.com/@gowrishankarchiropractor',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=3shul+Chiropractor+Hyderabad',
};

export type Region = 'neck' | 'upper' | 'thoracic' | 'lower' | 'sacral' | 'none';
export type Lang = 'en' | 'te';

// One entry per condition; the words for each are in the dictionaries under the same slug.
export const conditionKeys: { slug: string; region: Region; photo: string }[] = [
  { slug: 'neck-pain', region: 'neck', photo: 'neck' },
  { slug: 'frozen-shoulder', region: 'upper', photo: 'shoulder' },
  { slug: 'posture', region: 'thoracic', photo: 'posture' },
  { slug: 'lower-back-disc-bulge', region: 'lower', photo: 'lowerback' },
  { slug: 'sciatica', region: 'sacral', photo: 'sciatica' },
  { slug: 'joint-pain', region: 'none', photo: 'joint' },
];

// His own videos. kind 'ig' = Instagram reel, 'yt' = YouTube Short. Likes as shown on Instagram in December 2026.
export interface Reel { id: string; kind: 'ig' | 'yt'; likes?: string }
export const reels: Record<string, Reel> = {
  cervical: { id: 'DU-0oUrkoBA', kind: 'ig', likes: '235K' },
  discs: { id: 'Df9tpiJvwGY', kind: 'ig', likes: '43K' },
  shoulderRecovery: { id: 'DdWSxw0P9C3', kind: 'ig', likes: '335K' },
  shoulderAmma: { id: 'DX8i5cdRhyT', kind: 'ig', likes: '203K' },
  sciatica: { id: 'De0-puQP3gD', kind: 'ig', likes: '61K' },
  parents: { id: 'DgO1dS1xrMM', kind: 'ig', likes: '38K' },
  smile: { id: 'DfoaSFCvP63', kind: 'ig', likes: '83K' },
  oneYear: { id: 'EklZjDItTV0', kind: 'yt' },
  painToSmile: { id: 'DegVqRPvWBD', kind: 'ig', likes: '345K' },
  dgp: { id: 'DeVtkOFPsJk', kind: 'ig' },
  acp: { id: 'Dgw1SSpvNvP', kind: 'ig' },
  divi: { id: 'DanMNiWPwf-', kind: 'ig', likes: '159K' },
};

export const reelUrl = (r: Reel) =>
  r.kind === 'ig' ? `https://www.instagram.com/reel/${r.id}/` : `https://www.youtube.com/shorts/${r.id}`;
export const reelPoster = (r: Reel) => url(`/media/reel-${r.kind === 'yt' ? 'yt-' : ''}${r.id}`);

export const resultOrder = ['cervical', 'discs', 'shoulderRecovery', 'shoulderAmma', 'sciatica', 'parents', 'smile', 'oneYear'] as const;
