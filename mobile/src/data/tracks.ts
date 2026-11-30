export type MusicTrack = {
  id: string;
  title: string;
  artist: string;
  album: string;
  source: number | string;
  duration: string;
  rights: 'CC BY 4.0' | 'Статус прав не указан';
  color: string;
};

export const tracks: MusicTrack[] = [
  { id: 'import-funk-malaya', title: 'FUNK MALAYA', artist: 'T$R', album: 'FUNK MALAYA', source: require('../../assets/audio/FUNK MALAYA.mp3'), duration: '1:47', rights: 'Статус прав не указан', color: '#8a3235' },
  { id: 'import-gta-6-funk', title: 'GTA 6 FUNK', artist: 'Dhruv Vajasi', album: 'GTA 6 FUNK', source: require('../../assets/audio/GTA 6 FUNK.mp3'), duration: '1:34', rights: 'Статус прав не указан', color: '#343b44' },
  { id: 'import-montagem-diosa', title: 'MONTAGEM DIOSA', artist: 'Nxmiya', album: 'MONTAGEM DIOSA', source: require('../../assets/audio/MONTAGEM DIOSA.mp3'), duration: '1:40', rights: 'Статус прав не указан', color: '#4a3548' },
  { id: 'import-montagem-lunaye', title: 'MONTAGEM LUNAYE', artist: 'ASTARYU', album: 'MONTAGEM LUNAYE', source: require('../../assets/audio/MONTAGEM LUNAYE.mp3'), duration: '2:10', rights: 'Статус прав не указан', color: '#343c41' },
  { id: 'import-montagem-ninay-speed', title: 'MONTAGEM NINAY (Speed Up)', artist: 'ASTARYU, ANTMAG', album: 'MONTAGEM NINAY', source: require('../../assets/audio/MONTAGEM NINAY (Speed Up).mp3'), duration: '2:10', rights: 'Статус прав не указан', color: '#51463b' },
  { id: 'import-montagem-rosae', title: 'MONTAGEM ROSAE', artist: 'ASTARYU', album: 'MONTAGEM ROSAE', source: require('../../assets/audio/MONTAGEM ROSAE.mp3'), duration: '2:14', rights: 'Статус прав не указан', color: '#364047' },
  { id: 'import-mtg-diabolica-slowed', title: 'MTG DIABÓLICA (Slowed)', artist: 'DJ SXD', album: 'MTG DIABÓLICA', source: require('../../assets/audio/MTG DIABOLICA (Slowed).mp3'), duration: '1:55', rights: 'Статус прав не указан', color: '#38323d' },
  { id: 'import-rakata', title: 'RAKATA', artist: 'vamplug', album: 'RAKATA', source: require('../../assets/audio/RAKATA.mp3'), duration: '1:31', rights: 'Статус прав не указан', color: '#353c39' },
  { id: 'import-tiki-tiki-slowed', title: 'TIKI TIKI (Slowed)', artist: 'QMIIR, SALIMA CHICA', album: 'TIKI TIKI', source: require('../../assets/audio/TIKI TIKI (Slowed).mp3'), duration: '2:02', rights: 'Статус прав не указан', color: '#3d3946' },
  { id: 'import-una-senal', title: 'UNA SEÑAL', artist: 'harakiri_phobia', album: 'UNA SEÑAL (Versions)', source: require('../../assets/audio/UNA SEÑAL.mp3'), duration: '1:37', rights: 'Статус прав не указан', color: '#38424b' },
  { id: 'emin-nilsen-bastilla', title: 'BASTILLA | BRAZILIAN PHONK', artist: 'Emin Nilsen', album: 'Brazilian Phonk', source: require('../../assets/audio/bastilla-brazilian-phonk.mp3'), duration: '1:40', rights: 'CC BY 4.0', color: '#51413e' },
];

export const artistNames = [...new Set(tracks.slice(0, 10).flatMap((track) => track.artist.split(', ')))];
