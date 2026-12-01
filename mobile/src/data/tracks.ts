import { ImageSourcePropType } from 'react-native';
import { formatSec } from '../theme';
import bonesCatalog from './bones.json';

export type VersionLabel = 'Original' | 'Sped Up' | 'Slowed' | 'Super Slowed' | 'Ultra Slowed';

export type MusicTrack = {
  id: string;
  baseTrackId?: string;
  title: string;
  artist: string;
  album: string;
  releaseTitle: string;
  releaseKey: string;
  versionLabel: VersionLabel;
  playbackRate: number;
  source: number | string;
  cover?: ImageSourcePropType;
  durationSec: number;
  duration: string;
  rights: 'CC BY 4.0' | 'Статус прав не указан';
  style: string;
  color: string;
  isGeneratedVersion?: boolean;
  skipAutoVersions?: boolean;
};

const covers = {
  hero: require('../../assets/stevsmedia-hero.png'),
};

const assetBase = 'https://stevsone.github.io/StevsMedia/assets';
const encodeAssetPath = (path: string) => path.split('/').map(encodeURIComponent).join('/');
const coverColors = ['#292b30', '#38363a', '#454545', '#272b30', '#484641', '#292d34', '#3c383a', '#2b302e'];

const rawCatalog: RawTrack[] = bonesCatalog.map((item) => ({
  id: item.id,
  title: item.title,
  artist: item.artist,
  album: item.album,
  source: `${assetBase}/audio/${encodeAssetPath(item.file)}`,
  cover: { uri: `${assetBase}/covers/${encodeAssetPath(item.cover.replace(/^\.\/assets\/covers\//, ''))}` },
  durationSec: item.duration,
  rights: 'Статус прав не указан',
  style: item.style,
  color: coverColors[(item.art || 0) % coverColors.length],
  skipAutoVersions: true,
}));

type RawTrack = {
  id: string;
  title: string;
  artist: string;
  album: string;
  source: number | string;
  cover?: ImageSourcePropType;
  durationSec: number;
  rights: 'CC BY 4.0' | 'Статус прав не указан';
  style: string;
  color: string;
  customRate?: number;
  skipAutoVersions?: boolean;
};

function detectNativeVersion(title: string): { label: VersionLabel; rate: number } {
  const lower = title.toLowerCase();
  if (/speed up|sped up/.test(lower)) return { label: 'Sped Up', rate: 1.16 };
  if (/ultra slowed/.test(lower)) return { label: 'Ultra Slowed', rate: 0.66 };
  if (/super slowed/.test(lower)) return { label: 'Super Slowed', rate: 0.76 };
  if (/slowed/.test(lower)) return { label: 'Slowed', rate: 0.86 };
  return { label: 'Original', rate: 1.0 };
}

export const tracks: MusicTrack[] = rawCatalog.map((item) => {
  const cleanRelease = item.album.replace(/\s*\((?:Versions|Speed Up|Sped Up|Super Slowed|Ultra Slowed|Slowed)\)\s*/gi, '').trim();
  const native = detectNativeVersion(item.title);
  return {
    id: item.id,
    title: item.title,
    artist: item.artist,
    album: cleanRelease,
    releaseTitle: cleanRelease,
    releaseKey: `bones-album:${cleanRelease.toLowerCase()}`,
    versionLabel: native.label,
    playbackRate: item.customRate ?? 1.0,
    source: item.source,
    cover: item.cover,
    durationSec: item.durationSec,
    duration: formatSec(item.durationSec),
    rights: item.rights,
    style: item.style,
    color: item.color,
    skipAutoVersions: item.skipAutoVersions,
  };
});

const VERSION_PROFILES: { slug: string; label: VersionLabel; targetRate: number; suffix: string }[] = [
  { slug: 'original', label: 'Original', targetRate: 1.0, suffix: '' },
  { slug: 'sped-up', label: 'Sped Up', targetRate: 1.18, suffix: ' (Sped Up)' },
  { slug: 'slowed', label: 'Slowed', targetRate: 0.86, suffix: ' (Slowed)' },
  { slug: 'super-slowed', label: 'Super Slowed', targetRate: 0.76, suffix: ' (Super Slowed)' },
  { slug: 'ultra-slowed', label: 'Ultra Slowed', targetRate: 0.66, suffix: ' (Ultra Slowed)' },
];

export const releaseVersionTracks: MusicTrack[] = tracks.flatMap((base) => {
  if (base.skipAutoVersions) return [];
  const cleanTitle = base.title.replace(/\s*\((?:Speed Up|Sped Up|Super Slowed|Ultra Slowed|Slowed)\)\s*/gi, '').trim();
  const nativeRate = detectNativeVersion(base.title).rate;
  return VERSION_PROFILES.filter((vp) => vp.label !== base.versionLabel).map((vp) => {
    const relRate = Number(((vp.targetRate / nativeRate) * (base.playbackRate || 1)).toFixed(3));
    const clampedRate = Math.max(0.55, Math.min(1.45, relRate));
    const dur = Math.max(15, Math.round(base.durationSec / (vp.targetRate / nativeRate)));
    return {
      ...base,
      id: `${base.id}--${vp.slug}`,
      baseTrackId: base.id,
      title: `${cleanTitle}${vp.suffix}`,
      versionLabel: vp.label,
      playbackRate: clampedRate,
      durationSec: dur,
      duration: formatSec(dur),
      isGeneratedVersion: true,
    };
  });
});

export const allCatalogWithVersions: MusicTrack[] = [...tracks, ...releaseVersionTracks];

export function getReleaseVersions(releaseKeyOrTrackId: string, extraTracks: MusicTrack[] = []): MusicTrack[] {
  const pool = [...allCatalogWithVersions, ...extraTracks];
  const seed = pool.find((t) => t.id === releaseKeyOrTrackId || t.releaseKey === releaseKeyOrTrackId.toLowerCase());
  const key = seed ? seed.releaseKey : releaseKeyOrTrackId.toLowerCase();
  const order = new Map(VERSION_PROFILES.map((v, i) => [v.label, i]));
  const matching = pool.filter((t) => t.releaseKey === key);
  const byVersion = new Map<VersionLabel, MusicTrack>();
  for (const item of matching) {
    if (!byVersion.has(item.versionLabel) || !item.isGeneratedVersion) {
      byVersion.set(item.versionLabel, item);
    }
  }
  return [...byVersion.values()].sort((a, b) => (order.get(a.versionLabel) ?? 0) - (order.get(b.versionLabel) ?? 0));
}

export const artistNames: string[] = [...new Set(tracks.flatMap((t) => t.artist.split(/,\s*/)).filter(Boolean))];

export type BrowseGenre = {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  cover: ImageSourcePropType;
  filter: (t: MusicTrack) => boolean;
};

export const browseGenres: BrowseGenre[] = [
  { id: 'night-drive', tag: '01 / MOOD', title: 'Ночной драйв', subtitle: 'Тёмное стекло и ночные дороги', cover: covers.hero, filter: (t) => /night|drive/i.test(`${t.title} ${t.artist} ${t.style}`) },
  { id: 'phonk', tag: '02 / PHONK', title: 'Phonk / Drift', subtitle: 'Тяжёлый бас и ритм', cover: covers.hero, filter: (t) => /phonk|funk/i.test(`${t.title} ${t.style}`) },
  { id: 'slowed', tag: '03 / VERSIONS', title: 'Slowed & Reverb', subtitle: 'Замедленные версии', cover: covers.hero, filter: (t) => t.versionLabel === 'Slowed' || t.versionLabel === 'Super Slowed' || t.versionLabel === 'Ultra Slowed' },
  { id: 'sped-up', tag: '04 / ENERGY', title: 'Sped Up', subtitle: 'Ускоренный темп и драйв', cover: covers.hero, filter: (t) => t.versionLabel === 'Sped Up' },
];

export function baseArtistMonthlyListeners(name: string): number {
  if (name.toUpperCase() === 'BONES') return 4820410;
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return 18500 + (hash % 850000);
}

export function baseTrackPlayCount(trackId: string): number {
  let hash = 2166136261;
  for (const ch of trackId) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return 18400 + ((hash >>> 0) % 940000);
}
