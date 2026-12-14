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
  year?: number;
  plays?: number;
  explicit?: boolean;
  catalogRank?: number;
  isGeneratedVersion?: boolean;
  skipAutoVersions?: boolean;
};

export type ArtistAlbum = {
  releaseKey: string;
  title: string;
  artist: string;
  year: number;
  cover?: ImageSourcePropType;
  color: string;
  tracks: MusicTrack[];
  isAlbum: boolean;
};

export type ArtistSocialLink = {
  id: 'spotify' | 'youtube' | 'instagram' | 'soundcloud' | 'x' | 'tiktok';
  label: string;
  url: string;
};

export type ArtistProfile = {
  name: string;
  verified: boolean;
  monthlyListeners: number;
  avatar: ImageSourcePropType;
  banner: ImageSourcePropType;
  since: number;
  albumsCount: number;
  bio: string;
  playlistsNote: string;
  concertsNote: string;
  socials?: ArtistSocialLink[];
};

export const BONES_AVATAR: ImageSourcePropType = require('../../assets/bones-avatar.jpg');
export const BONES_BANNER: ImageSourcePropType = require('../../assets/bones-banner.jpg');
export const QMIIR_AVATAR: ImageSourcePropType = require('../../assets/qmiir-avatar.jpg');
export const QMIIR_BANNER: ImageSourcePropType = require('../../assets/qmiir-banner.jpg');
export const XAVIER_WULF_AVATAR: ImageSourcePropType = require('../../assets/xavier-wulf-avatar.jpg');
export const XAVIER_WULF_BANNER: ImageSourcePropType = require('../../assets/xavier-wulf-banner.jpg');
export const CHRIS_TRAVIS_AVATAR: ImageSourcePropType = require('../../assets/chris-travis-avatar.jpg');
export const CHRIS_TRAVIS_BANNER: ImageSourcePropType = require('../../assets/chris-travis-banner.jpg');
export const BREVIN_KIM_AVATAR: ImageSourcePropType = require('../../assets/brevin-kim-avatar.jpg');
export const BREVIN_KIM_BANNER: ImageSourcePropType = require('../../assets/brevin-kim-banner.jpg');
export const ELIOZIE_AVATAR: ImageSourcePropType = require('../../assets/eliozie-avatar.jpg');
export const ELIOZIE_BANNER: ImageSourcePropType = require('../../assets/eliozie-banner.jpg');
export const WEEKLY_COVER: ImageSourcePropType = require('../../assets/weekly-discoveries-cover.jpg');
export const RELEASE_RADAR_COVER: ImageSourcePropType = require('../../assets/release-radar-cover.jpg');
export const RELEASE_RADAR_BANNER: ImageSourcePropType = require('../../assets/release-radar-banner.jpg');
export const TELEGRAM_PLAYLIST_COVER: ImageSourcePropType = require('../../assets/telegram-playlist-cover.jpg');
export const FAVORITES_COVER: ImageSourcePropType = require('../../assets/favorites-cover.jpg');
export const HERO_IMAGE: ImageSourcePropType = require('../../assets/stevsmedia-hero.png');

export const STATION_STREAM_COVER: ImageSourcePropType = require('../../assets/stations/for-stream.jpg');
export const STATION_RUNNING_COVER: ImageSourcePropType = require('../../assets/stations/for-running.jpg');
export const STATION_VIBE_COVER: ImageSourcePropType = require('../../assets/stations/for-vibe.jpg');
export const STATION_WORKOUT_COVER: ImageSourcePropType = require('../../assets/stations/for-workout.jpg');
export const STATION_CHILL_COVER: ImageSourcePropType = require('../../assets/stations/for-chill.jpg');

export const WEEKLY_DISCOVERIES_ID = 'weekly-discoveries';
export const RELEASE_RADAR_ID = 'release-radar';
export const TELEGRAM_PLAYLIST_ID = 'telegram-playlist';

export type VibeStationDef = {
  id: string;
  title: string;
  subtitle: string;
  cover: ImageSourcePropType;
  glowColor: string;
  artists: string[];
  keywords: string[];
};

export const VIBE_STATIONS: VibeStationDef[] = [
  {
    id: 'stream',
    title: 'Для стрима',
    subtitle: 'Фоновый бит и драйв для эфиров',
    cover: STATION_STREAM_COVER,
    glowColor: '#a855f7',
    artists: ['QMIIR', 'BONES', 'eliozie'],
    keywords: ['hdmi', 'ctrlaltdelete', 'sodium', 'gta', 'phonk', 'cyber', 'night', 'drift', 'beat'],
  },
  {
    id: 'running',
    title: 'Для бега',
    subtitle: 'Темп и энергия для пробежек',
    cover: STATION_RUNNING_COVER,
    glowColor: '#38bdf8',
    artists: ['QMIIR', 'Xavier Wulf', 'Chris Travis'],
    keywords: ['speed', 'turbo', 'run', 'fast', 'drift', 'montagem', 'brasil', 'sped', 'energy', 'road'],
  },
  {
    id: 'vibe',
    title: 'Для вайба',
    subtitle: 'Ночной звук и атмосферный бит',
    cover: STATION_VIBE_COVER,
    glowColor: '#c084fc',
    artists: ['BONES', 'Chris Travis', 'Brevin Kim'],
    keywords: ['night', 'rain', 'vibe', 'dream', 'cloud', 'slowed', 'smoke', 'city', 'neon'],
  },
  {
    id: 'workout',
    title: 'Для тренировок',
    subtitle: 'Мощный бас и максимум фокуса',
    cover: STATION_WORKOUT_COVER,
    glowColor: '#e11d48',
    artists: ['QMIIR', 'Xavier Wulf', 'BONES'],
    keywords: ['phonk', 'hard', 'dark', 'trap', 'bass', 'rage', 'montagem', 'carcass', 'cadaver', 'heavy'],
  },
  {
    id: 'chill',
    title: 'Для отдыха',
    subtitle: 'Спокойная атмосфера и перезагрузка',
    cover: STATION_CHILL_COVER,
    glowColor: '#94a3b8',
    artists: ['BONES', 'Brevin Kim', 'eliozie'],
    keywords: ['chill', 'burden', 'withered', 'acoustic', 'inlovingmemory', 'remnants', 'forest', 'calm', 'soft'],
  },
];

export function buildVibeStationTracks(
  stationId: string,
  pool: MusicTrack[] = tracks,
  limit = 50
): MusicTrack[] {
  const station = VIBE_STATIONS.find((s) => s.id === stationId) || VIBE_STATIONS[0];
  const scored = pool
    .map((t, idx) => {
      const hay = `${t.title} ${t.artist} ${t.album} ${t.style}`.toLowerCase();
      let score = 0;
      for (let i = 0; i < station.artists.length; i += 1) {
        if (t.artist.toLowerCase().includes(station.artists[i].toLowerCase())) {
          score += 42 - i * 8;
        }
      }
      for (const kw of station.keywords) {
        if (hay.includes(kw)) score += 16;
      }
      // Deterministic station spread so each of the 5 stations has a distinct 50-track flow
      const seed = (idx * 2654435761 + station.id.charCodeAt(0) * 97) >>> 0;
      return { track: t, score, tie: seed % 1000 };
    })
    .sort((a, b) => b.score - a.score || (b.track.plays || 0) - (a.track.plays || 0) || a.tie - b.tie);
  return scored.slice(0, Math.min(limit, pool.length)).map((x) => x.track);
}

export function isYearRecapSeasonActive(now = new Date()): boolean {
  // Strictly December 1 (00:00) through December 31 (23:59:59)
  return now.getMonth() === 11;
}

export function getYearRecapTargetYear(now = new Date()): number {
  return now.getFullYear();
}

export const ARTIST_PROFILES: Record<string, ArtistProfile> = {
  BONES: {
    name: 'BONES',
    verified: true,
    monthlyListeners: 4820410,
    avatar: BONES_AVATAR,
    banner: BONES_BANNER,
    since: 2013,
    albumsCount: 63,
    bio: 'Элмо Кеннеди О’Коннор (BONES) — основатель коллектива TeamSESH и пионер андеграундного cloud rap / dark trap. Более 100 независимых релизов, культовая VHS-эстетика, мрачная атмосфера ночного тумана и собственный звук вне мейнстрим-лейблов.',
    playlistsNote: 'Редакторы StevsMedia добавили треки в подборки: Открытия недели, TeamSESH Essentials и Ночной драйв.',
    concertsNote: 'Недавние выступления: Los Angeles, Berlin, London, Tokyo и тур TeamSESH.',
    socials: [
      { id: 'spotify', label: 'Spotify', url: 'https://open.spotify.com/artist/5v2WhpA59TJSdPh7LCx1lN' },
      { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@TeamSESHBones' },
      { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/teamseshbones/' },
      { id: 'soundcloud', label: 'SoundCloud', url: 'https://soundcloud.com/teamsesh' },
      { id: 'x', label: 'X (Twitter)', url: 'https://x.com/TeamSESH' },
    ],
  },
  QMIIR: {
    name: 'QMIIR',
    verified: true,
    monthlyListeners: 2418950,
    avatar: QMIIR_AVATAR,
    banner: QMIIR_BANNER,
    since: 2023,
    albumsCount: 37,
    bio: 'QMIIR — исполнитель и продюсер в жанре Brazilian Funk / Phonk и Montagem. Автор вирусных хитов TIKI TIKI, YALA, MONTAGEM AHORA, BOKA BOA и 37 релизов с полными подборками Slowed, Super Slowed, Ultra Slowed и Sped Up версий.',
    playlistsNote: 'Редакторы StevsMedia добавили треки в подборки: Открытия недели, Ночной драйв и Phonk / Montagem.',
    concertsNote: 'Независимые студийные релизы и мировые фонк-плейлисты.',
    socials: [
      { id: 'spotify', label: 'Spotify', url: 'https://open.spotify.com/artist/20grbXINI9PPalsRLgh9oP' },
      { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@qmiir' },
      { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/qmiirmusic/' },
      { id: 'soundcloud', label: 'SoundCloud', url: 'https://soundcloud.com/qmiir' },
    ],
  },
  'Xavier Wulf': {
    name: 'Xavier Wulf',
    verified: true,
    monthlyListeners: 2845120,
    avatar: XAVIER_WULF_AVATAR,
    banner: XAVIER_WULF_BANNER,
    since: 2012,
    albumsCount: 24,
    bio: 'Xavier Wulf — основатель Hollow Squad и один из главных голосов мемфисского андеграунда. Сочетает тяжёлый фонк-бас, японскую дрифт-культуру и знаковые коллаборации с BONES и Chris Travis.',
    playlistsNote: 'Редакторы StevsMedia добавили треки в подборки: Открытия недели, Ночной драйв и Коллаборации.',
    concertsNote: 'Выступления на андеграунд-площадках США, Европы и фестивалях автомобильной культуры.',
    socials: [
      { id: 'spotify', label: 'Spotify', url: 'https://open.spotify.com/artist/3uo0ix4Y67XHVWBhXXIY1S' },
      { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@XavierWulf' },
      { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/xavierwulf/' },
      { id: 'soundcloud', label: 'SoundCloud', url: 'https://soundcloud.com/xavierwulf' },
      { id: 'x', label: 'X (Twitter)', url: 'https://x.com/xavierwulf' },
      { id: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@thehollowsquad' },
    ],
  },
  'Chris Travis': {
    name: 'Chris Travis',
    verified: true,
    monthlyListeners: 1934680,
    avatar: CHRIS_TRAVIS_AVATAR,
    banner: CHRIS_TRAVIS_BANNER,
    since: 2012,
    albumsCount: 20,
    bio: 'Chris Travis — лидер движения Waterboyz и первопроходец мемфисского cloud rap. Мрачный гипнотический звук, десятки независимых релизов и культовые фиты в составе Seshollowaterboyz.',
    playlistsNote: 'Редакторы StevsMedia добавили треки в подборки: Открытия недели, Ночной драйв и Коллаборации.',
    concertsNote: 'Сольные туры и андеграунд-шоу в США и Европе.',
    socials: [
      { id: 'spotify', label: 'Spotify', url: 'https://open.spotify.com/artist/6TxY5T8v9RjF7Ry4XQvWT5' },
      { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@ChrisTravisWBZ' },
      { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/kenshintravis/' },
      { id: 'soundcloud', label: 'SoundCloud', url: 'https://soundcloud.com/christravis' },
      { id: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@kenshintravis' },
    ],
  },
  'Brevin Kim': {
    name: 'Brevin Kim',
    verified: true,
    monthlyListeners: 642890,
    avatar: BREVIN_KIM_AVATAR,
    banner: BREVIN_KIM_BANNER,
    since: 2018,
    albumsCount: 9,
    bio: 'Brevin Kim — бостонский дуэт братьев, объединяющий альтернативный хип-хоп, гитарный пост-панк и мрачную электронику. Известны совместными релизами с BONES и фирменной тёмной эстетикой.',
    playlistsNote: 'Редакторы StevsMedia добавили треки в подборки: Открытия недели и Коллаборации.',
    concertsNote: 'Живые выступления в США и независимые студийные релизы.',
    socials: [
      { id: 'spotify', label: 'Spotify', url: 'https://open.spotify.com/artist/7lU8Gtn7moZmPqqu4oPkEh' },
      { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@Brevin_Kim' },
      { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/brevinkim/' },
      { id: 'soundcloud', label: 'SoundCloud', url: 'https://soundcloud.com/brevinkim' },
      { id: 'x', label: 'X (Twitter)', url: 'https://x.com/BrevinKim' },
    ],
  },
  eliozie: {
    name: 'eliozie',
    verified: true,
    monthlyListeners: 418520,
    avatar: ELIOZIE_AVATAR,
    banner: ELIOZIE_BANNER,
    since: 2019,
    albumsCount: 7,
    bio: 'eliozie — исполнитель и продюсер на стыке тёмного андеграунд-рэпа, холодной электроники и атмосферного саунд-дизайна. Отметился совместным треком BrokenBlade с BONES.',
    playlistsNote: 'Редакторы StevsMedia добавили треки в подборки: Открытия недели и Ночной драйв.',
    concertsNote: 'Независимые релизы и андеграунд-коллаборации.',
    socials: [
      { id: 'spotify', label: 'Spotify', url: 'https://open.spotify.com/artist/6ZH20HENHKQWhOcmZ5OYq7' },
      { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/@eliozie' },
      { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/eliozie/' },
      { id: 'soundcloud', label: 'SoundCloud', url: 'https://soundcloud.com/eliozie' },
      { id: 'x', label: 'X (Twitter)', url: 'https://x.com/eliozie' },
    ],
  },
};

const assetBase = 'https://stevsone.github.io/StevsMedia/assets';
const encodeAssetPath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

// Moody obsidian / espresso / slate tint palette for the floating mini-player & album heroes
const coverColors = [
  '#3c2519',
  '#222836',
  '#381d27',
  '#1d2f29',
  '#2e263d',
  '#3c2d1e',
  '#232b31',
  '#35212a',
];

type BonesJsonItem = {
  id: string;
  title: string;
  artist: string;
  album: string;
  year?: number;
  file: string;
  cover?: string;
  duration: number;
  art?: number;
  style?: string;
  plays?: number;
  explicit?: boolean;
  catalogRank?: number;
};

function detectNativeVersion(title: string): { label: VersionLabel; rate: number } {
  const lower = title.toLowerCase();
  if (/speed up|sped up/.test(lower)) return { label: 'Sped Up', rate: 1.16 };
  if (/ultra slowed/.test(lower)) return { label: 'Ultra Slowed', rate: 0.66 };
  if (/super slowed/.test(lower)) return { label: 'Super Slowed', rate: 0.76 };
  if (/slowed/.test(lower)) return { label: 'Slowed', rate: 0.86 };
  return { label: 'Original', rate: 1.0 };
}

export const tracks: MusicTrack[] = (bonesCatalog as BonesJsonItem[]).map((item) => {
  const cleanRelease = String(item.album || item.title)
    .replace(/\s*\((?:Versions|Speed Up|Sped Up|Super Slowed|Ultra Slowed|Slowed)\)\s*/gi, '')
    .trim();
  const primaryArtistSlug = String(item.artist || 'bones')
    .split(/,\s*/)[0]
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') || 'artist';
  const relPrefix = String(item.id || '').startsWith('bones-') ? 'bones-album' : `${primaryArtistSlug}-album`;
  const native = detectNativeVersion(item.title);
  const coverRel = item.cover ? item.cover.replace(/^\.\/assets\/covers\//, '') : '';
  return {
    id: item.id,
    title: item.title,
    artist: item.artist,
    album: cleanRelease,
    releaseTitle: cleanRelease,
    releaseKey: `${relPrefix}:${cleanRelease.toLowerCase()}`,
    versionLabel: native.label,
    playbackRate: 1.0,
    source: `${assetBase}/audio/${encodeAssetPath(item.file)}`,
    cover: coverRel ? { uri: `${assetBase}/covers/${encodeAssetPath(coverRel)}` } : undefined,
    durationSec: Number(item.duration) || 120,
    duration: formatSec(Number(item.duration) || 120),
    rights: 'Статус прав не указан',
    style: item.style || 'Cloud Rap / TeamSESH',
    color: coverColors[(item.art || 0) % coverColors.length],
    year: item.year,
    plays: item.plays,
    explicit: Boolean(item.explicit),
    catalogRank: item.catalogRank,
    skipAutoVersions: true,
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
  const matching = pool.filter((t) => t.releaseKey === key);

  // For studio albums (like BONES discography), return every unique track in the album!
  if (matching.some((t) => t.skipAutoVersions)) {
    const unique = new Map<string, MusicTrack>();
    for (const item of matching) {
      if (!unique.has(item.id)) unique.set(item.id, item);
    }
    return [...unique.values()];
  }

  const order = new Map(VERSION_PROFILES.map((v, i) => [v.label, i]));
  const byVersion = new Map<VersionLabel, MusicTrack>();
  for (const item of matching) {
    if (!byVersion.has(item.versionLabel) || !item.isGeneratedVersion) {
      byVersion.set(item.versionLabel, item);
    }
  }
  return [...byVersion.values()].sort((a, b) => (order.get(a.versionLabel) ?? 0) - (order.get(b.versionLabel) ?? 0));
}

export function getGroupedAlbums(pool: MusicTrack[] = tracks): ArtistAlbum[] {
  const map = new Map<string, MusicTrack[]>();
  for (const tr of pool) {
    const arr = map.get(tr.releaseKey) ?? [];
    arr.push(tr);
    map.set(tr.releaseKey, arr);
  }
  return [...map.entries()]
    .map(([releaseKey, list]) => {
      const first = list[0];
      const year = Math.max(...list.map((t) => t.year || 2020));
      return {
        releaseKey,
        title: first.releaseTitle || first.album,
        artist: first.artist,
        year,
        cover: first.cover,
        color: first.color,
        tracks: list,
        isAlbum: list.length > 1,
      };
    })
    .sort((a, b) => b.year - a.year || b.tracks.length - a.tracks.length);
}

export function buildWeeklyDiscoveriesTracks(pool: MusicTrack[] = tracks): MusicTrack[] {
  const featuredTitles = [
    'HDMI',
    'AirplaneMode',
    'Sodium',
    'CtrlAltDelete',
    'LooseScrew',
    'Morning Dew',
    'RestInPeace',
    'Dirt',
    'Oxygen',
    'ReturnOfThePimp',
    'WhereTheTreesMeetTheFreeway',
    'DarkShadowBlunts',
    'Timberlake',
    'SystemPreferences',
    'BlackMold',
    'Corduroy',
    'SkeletonRaps',
    'Rocks',
    'FortyEightHours',
    'PlantsInTheVase',
  ];
  const picked: MusicTrack[] = [];
  const used = new Set<string>();
  for (const title of featuredTitles) {
    const hit = pool.find((t) => t.title.toLowerCase() === title.toLowerCase() && !used.has(t.id));
    if (hit) {
      picked.push(hit);
      used.add(hit.id);
    }
  }
  // Fill up to 30 tracks across diverse albums
  const seenAlbums = new Set(picked.map((t) => t.releaseKey));
  for (const t of pool) {
    if (picked.length >= 30) break;
    if (used.has(t.id)) continue;
    if (!seenAlbums.has(t.releaseKey) || picked.length >= 24) {
      picked.push(t);
      used.add(t.id);
      seenAlbums.add(t.releaseKey);
    }
  }
  return picked.slice(0, 30);
}

// Artists sorted by track frequency, with BONES always #1
export const artistNames: string[] = (() => {
  const counts = new Map<string, number>();
  for (const t of tracks) {
    for (const raw of t.artist.split(/,\s*/)) {
      const name = raw.trim();
      if (!name) continue;
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => {
      if (a[0] === 'BONES') return -1;
      if (b[0] === 'BONES') return 1;
      const aVer = Boolean(ARTIST_PROFILES[a[0]]?.verified);
      const bVer = Boolean(ARTIST_PROFILES[b[0]]?.verified);
      if (aVer !== bVer) return aVer ? -1 : 1;
      return b[1] - a[1];
    })
    .map(([name]) => name);
})();

export function getArtistProfile(name: string): ArtistProfile | null {
  const key = Object.keys(ARTIST_PROFILES).find((k) => k.toLowerCase() === name.trim().toLowerCase());
  return key ? ARTIST_PROFILES[key] : null;
}

export function getArtistAvatar(name: string, pool: MusicTrack[] = tracks): ImageSourcePropType | undefined {
  const prof = getArtistProfile(name);
  if (prof?.avatar) return prof.avatar;
  const target = name.trim().toLowerCase();
  const sample = pool.find(
    (t) =>
      t.cover &&
      t.artist
        .split(/,\s*/)
        .map((a) => a.trim().toLowerCase())
        .includes(target)
  );
  return sample?.cover;
}

export type BrowseGenre = {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  accent: string;
  cover: ImageSourcePropType;
  filter: (t: MusicTrack) => boolean;
};

const pickCover = (match: string): ImageSourcePropType =>
  tracks.find((t) => `${t.title} ${t.album}`.toLowerCase().includes(match.toLowerCase()) && t.cover)?.cover ??
  WEEKLY_COVER;

export const browseGenres: BrowseGenre[] = [
  {
    id: 'bones-essentials',
    tag: '01 / TEAMSESH',
    title: 'Хиты BONES',
    subtitle: 'Главные треки и классика',
    accent: '#2c1f24',
    cover: BONES_AVATAR,
    filter: (t) => (t.plays ?? 0) >= 20_000_000 || (t.catalogRank ?? 999) <= 25,
  },
  {
    id: 'night-drive',
    tag: '02 / NIGHT',
    title: 'Ночной драйв',
    subtitle: 'Атмосфера ночного города',
    accent: '#1e2532',
    cover: WEEKLY_COVER,
    filter: (t) => (t.year ?? 2020) >= 2020,
  },
  {
    id: 'dark-cloud',
    tag: '03 / CLASSIC',
    title: 'Классика 2014–2018',
    subtitle: 'Skinny, Powder, Garbage, Banshee',
    accent: '#242923',
    cover: pickCover('Powder'),
    filter: (t) => (t.year ?? 2020) <= 2018,
  },
  {
    id: 'collabs',
    tag: '04 / FEAT',
    title: 'Коллаборации',
    subtitle: 'Xavier Wulf, Eddy Baker, grayera',
    accent: '#2e2236',
    cover: pickCover('LooseScrew'),
    filter: (t) => t.artist.includes(','),
  },
];

export function baseArtistMonthlyListeners(name: string): number {
  const prof = getArtistProfile(name);
  if (prof) return prof.monthlyListeners;
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return 42000 + (hash % 890000);
}

export function baseTrackPlayCount(trackId: string): number {
  const hit = tracks.find((t) => t.id === trackId);
  if (hit?.plays) return hit.plays;
  let hash = 2166136261;
  for (const ch of trackId) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return 18400 + ((hash >>> 0) % 940000);
}
