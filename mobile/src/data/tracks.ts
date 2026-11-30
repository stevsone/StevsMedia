import { ImageSourcePropType } from 'react-native';
import { formatSec } from '../theme';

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
};

const covers = {
  funkMalaya: require('../../assets/covers/FUNK MALAYA.jpg'),
  gta6: require('../../assets/covers/GTA 6 FUNK.jpg'),
  diosa: require('../../assets/covers/MONTAGEM DIOSA.jpg'),
  lunaye: require('../../assets/covers/MONTAGEM LUNAYE.jpg'),
  ninay: require('../../assets/covers/MONTAGEM NINAY (Speed Up).jpg'),
  rosae: require('../../assets/covers/MONTAGEM ROSAE.jpg'),
  diabolica: require('../../assets/covers/MTG DIABOLICA (Slowed).jpg'),
  rakata: require('../../assets/covers/RAKATA.jpg'),
  unaSenal: require('../../assets/covers/UNA SEÑAL.jpg'),
};

const audios = {
  funkMalaya: require('../../assets/audio/FUNK MALAYA.mp3'),
  gta6: require('../../assets/audio/GTA 6 FUNK.mp3'),
  diosa: require('../../assets/audio/MONTAGEM DIOSA.mp3'),
  lunaye: require('../../assets/audio/MONTAGEM LUNAYE.mp3'),
  ninay: require('../../assets/audio/MONTAGEM NINAY (Speed Up).mp3'),
  rosae: require('../../assets/audio/MONTAGEM ROSAE.mp3'),
  diabolica: require('../../assets/audio/MTG DIABOLICA (Slowed).mp3'),
  rakata: require('../../assets/audio/RAKATA.mp3'),
  tikiTiki: require('../../assets/audio/TIKI TIKI (Slowed).mp3'),
  unaSenal: require('../../assets/audio/UNA SEÑAL.mp3'),
  bastilla: require('../../assets/audio/bastilla-brazilian-phonk.mp3'),
};

type RawTrack = {
  id: string;
  title: string;
  artist: string;
  album: string;
  source: number;
  cover?: ImageSourcePropType;
  durationSec: number;
  rights: 'CC BY 4.0' | 'Статус прав не указан';
  style: string;
  color: string;
  customRate?: number;
};

const rawCatalog: RawTrack[] = [
  { id: 'import-funk-malaya', title: 'FUNK MALAYA', artist: 'T$R', album: 'FUNK MALAYA', source: audios.funkMalaya, cover: covers.funkMalaya, durationSec: 107, rights: 'Статус прав не указан', style: 'Montagem / Brazilian funk', color: '#5c2428' },
  { id: 'import-gta-6-funk', title: 'GTA 6 FUNK', artist: 'Dhruv Vajasi', album: 'GTA 6 FUNK', source: audios.gta6, cover: covers.gta6, durationSec: 94, rights: 'Статус прав не указан', style: 'Montagem / Brazilian funk', color: '#2b323d' },
  { id: 'import-montagem-diosa', title: 'MONTAGEM DIOSA', artist: 'Nxmiya', album: 'MONTAGEM DIOSA', source: audios.diosa, cover: covers.diosa, durationSec: 100, rights: 'Статус прав не указан', style: 'Montagem / Brazilian funk', color: '#453226' },
  { id: 'import-montagem-lunaye', title: 'MONTAGEM LUNAYE', artist: 'ASTARYU', album: 'MONTAGEM LUNAYE', source: audios.lunaye, cover: covers.lunaye, durationSec: 130, rights: 'Статус прав не указан', style: 'Montagem / Brazilian funk', color: '#253830' },
  { id: 'import-montagem-ninay-speed', title: 'MONTAGEM NINAY (Speed Up)', artist: 'ASTARYU, ANTMAG', album: 'MONTAGEM NINAY', source: audios.ninay, cover: covers.ninay, durationSec: 130, rights: 'Статус прав не указан', style: 'Montagem / Brazilian funk', color: '#3b372c' },
  { id: 'import-montagem-rosae', title: 'MONTAGEM ROSAE', artist: 'ASTARYU', album: 'MONTAGEM ROSAE', source: audios.rosae, cover: covers.rosae, durationSec: 134, rights: 'Статус прав не указан', style: 'Montagem / Brazilian funk', color: '#33293d' },
  { id: 'import-mtg-diabolica-slowed', title: 'MTG DIABÓLICA (Slowed)', artist: 'DJ SXD', album: 'MTG DIABÓLICA', source: audios.diabolica, cover: covers.diabolica, durationSec: 115, rights: 'Статус прав не указан', style: 'Montagem / Brazilian funk', color: '#3a2630' },
  { id: 'import-rakata', title: 'RAKATA', artist: 'vamplug', album: 'RAKATA', source: audios.rakata, cover: covers.rakata, durationSec: 91, rights: 'Статус прав не указан', style: 'Montagem / Brazilian funk', color: '#293230' },
  { id: 'import-tiki-tiki-slowed', title: 'TIKI TIKI (Slowed)', artist: 'QMIIR, SALIMA CHICA', album: 'TIKI TIKI', source: audios.tikiTiki, durationSec: 122, rights: 'Статус прав не указан', style: 'Montagem / Brazilian funk', color: '#2d2f36' },
  { id: 'import-una-senal', title: 'UNA SEÑAL', artist: 'harakiri_phobia', album: 'UNA SEÑAL', source: audios.unaSenal, cover: covers.unaSenal, durationSec: 97, rights: 'Статус прав не указан', style: 'Montagem / Night Drive', color: '#2c353d' },
  { id: 'bones-hdmi', title: 'HDMI', artist: 'BONES', album: 'Rotten', source: audios.diabolica, cover: covers.diabolica, durationSec: 139, rights: 'Статус прав не указан', style: 'Underground / Dark Phonk', color: '#2b2429', customRate: 0.94 },
  { id: 'bones-dirt', title: 'Dirt', artist: 'BONES', album: 'Scumbag', source: audios.unaSenal, cover: covers.unaSenal, durationSec: 121, rights: 'Статус прав не указан', style: 'Underground / Dark Phonk', color: '#272c32', customRate: 0.9 },
  { id: 'bones-ctrlaltdelete', title: 'CtrlAltDelete', artist: 'BONES', album: 'UNRENDERED', source: audios.lunaye, cover: covers.lunaye, durationSec: 152, rights: 'Статус прав не указан', style: 'Underground / Night Drive', color: '#222b28', customRate: 0.88 },
  { id: 'bones-sodium', title: 'Sodium', artist: 'BONES', album: 'Banshee', source: audios.diosa, cover: covers.diosa, durationSec: 118, rights: 'Статус прав не указан', style: 'Underground / Dark Phonk', color: '#312924', customRate: 0.92 },
  { id: 'bones-oxygen', title: 'Oxygen', artist: 'BONES', album: 'SoftwareUpdate1.0', source: audios.rakata, cover: covers.rakata, durationSec: 114, rights: 'Статус прав не указан', style: 'Underground / Trap Metal', color: '#282a2e', customRate: 0.96 },
  { id: 'bones-returnofthepimp', title: 'ReturnOfThePimp', artist: 'BONES', album: 'Garbage', source: audios.funkMalaya, cover: covers.funkMalaya, durationSec: 128, rights: 'Статус прав не указан', style: 'Underground / Night Drive', color: '#392326', customRate: 0.91 },
  { id: 'emin-nilsen-bastilla', title: 'BASTILLA | BRAZILIAN PHONK', artist: 'Emin Nilsen', album: 'Brazilian Phonk', source: audios.bastilla, cover: covers.rakata, durationSec: 100, rights: 'CC BY 4.0', style: 'Brazilian phonk', color: '#352e2c' },
];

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
    releaseKey: cleanRelease.toLowerCase(),
    versionLabel: native.label,
    playbackRate: item.customRate ?? 1.0,
    source: item.source,
    cover: item.cover,
    durationSec: item.durationSec,
    duration: formatSec(item.durationSec),
    rights: item.rights,
    style: item.style,
    color: item.color,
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

export const artistNames = ['BONES', ...new Set(tracks.flatMap((t) => t.artist.split(/,\s*/)).filter((n) => n !== 'BONES'))];

export type BrowseGenre = {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  cover: ImageSourcePropType;
  filter: (t: MusicTrack) => boolean;
};

export const browseGenres: BrowseGenre[] = [
  { id: 'montagem', tag: '01 / BRAZILIAN FUNK', title: 'Montagem', subtitle: 'Агрессивный ритм и бас', cover: covers.diosa, filter: (t) => /montagem|funk/i.test(`${t.title} ${t.album} ${t.style}`) },
  { id: 'bones', tag: '02 / UNDERGROUND', title: 'BONES · TeamSESH', subtitle: 'Тёмный андеграунд и рэп', cover: covers.diabolica, filter: (t) => /bones/i.test(t.artist) },
  { id: 'phonk', tag: '03 / PHONK', title: 'Brazilian Phonk', subtitle: 'Ночной драйв и тяжёлый 808', cover: covers.funkMalaya, filter: (t) => /phonk|funk/i.test(`${t.title} ${t.style}`) },
  { id: 'slowed', tag: '04 / VERSIONS', title: 'Slowed & Reverb', subtitle: 'Глубокие замедленные версии', cover: covers.lunaye, filter: (t) => t.versionLabel === 'Slowed' },
  { id: 'super-slowed', tag: '05 / DEEP', title: 'Super & Ultra Slowed', subtitle: 'Максимальная вязкость звука', cover: covers.rosae, filter: (t) => t.versionLabel === 'Super Slowed' || t.versionLabel === 'Ultra Slowed' },
  { id: 'sped-up', tag: '06 / ENERGY', title: 'Sped Up', subtitle: 'Ускоренный темп и драйв', cover: covers.ninay, filter: (t) => t.versionLabel === 'Sped Up' },
  { id: 'night-drive', tag: '07 / MOOD', title: 'Ночной драйв', subtitle: 'Тёмное стекло и ночные дороги', cover: covers.unaSenal, filter: (t) => /night|bones|una|rakata/i.test(`${t.title} ${t.artist} ${t.style}`) },
  { id: 'bass', tag: '08 / CLUB', title: 'Bass Boosted', subtitle: 'Мощные биты для наушников', cover: covers.gta6, filter: (t) => /gta|rakata|funk|montagem/i.test(`${t.title} ${t.album}`) },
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
