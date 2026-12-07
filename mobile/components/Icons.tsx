import React from 'react';
import { Platform, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

export type IconName =
  | 'home'
  | 'home-outline'
  | 'search'
  | 'library'
  | 'library-outline'
  | 'plus'
  | 'plus-circle'
  | 'check-circle'
  | 'play'
  | 'pause'
  | 'skip-prev'
  | 'skip-next'
  | 'shuffle'
  | 'shuffle-smart'
  | 'repeat'
  | 'repeat-one'
  | 'heart'
  | 'heart-outline'
  | 'devices'
  | 'stats'
  | 'clock'
  | 'megaphone'
  | 'settings'
  | 'compose'
  | 'verified'
  | 'share'
  | 'back'
  | 'chevron-down'
  | 'chevron-right'
  | 'more'
  | 'close'
  | 'queue'
  | 'music'
  | 'upload'
  | 'user'
  | 'stop'
  | 'eye-off'
  | 'sparkles'
  | 'phone'
  | 'laptop'
  | 'globe'
  | 'mail'
  | 'chevron-up'
  | 'shield'
  | 'download-circle'
  | 'download-circle-filled'
  | 'list'
  | 'grid'
  | 'check'
  | 'lock'
  | 'lock-open'
  | 'trash'
  | 'edit'
  | 'users'
  | 'user-minus'
  | 'waveform'
  | 'copy'
  | 'info'
  | 'camera'
  | 'volume-mute'
  | 'timer'
  | 'help-circle'
  | 'send'
  | 'watch';

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
};

// Crisp native SVG renderer for Expo Web (iPhone Safari PWA & Android Browser)
function WebSvgIcon({ name, size = 22, color = '#f5f6f8' }: IconProps) {
  const s = React.createElement;
  const baseProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    style: { display: 'block', flexShrink: 0 },
  };

  switch (name) {
    case 'home':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('path', { d: 'M11.37 3.14a1 1 0 0 1 1.26 0l8.37 6.8a1.5 1.5 0 0 1 .55 1.16v8.9A1.5 1.5 0 0 1 20.05 21.5h-4.8a.75.75 0 0 1-.75-.75v-5.75a1 1 0 0 0-1-1h-3a1 1 0 0 0-1 1v5.75a.75.75 0 0 1-.75.75h-4.8A1.5 1.5 0 0 1 2.45 20v-8.9c0-.45.2-.88.55-1.16l8.37-6.8Z' })
      );
    case 'home-outline':
      return s('svg', baseProps,
        s('path', { d: 'M3.5 10.4 12 3.5l8.5 6.9v9.1a1.5 1.5 0 0 1-1.5 1.5h-4.5v-6.2a1 1 0 0 0-1-1h-3a1 1 0 0 0-1 1v5.75H5a1.5 1.5 0 0 1-1.5-1.5v-9.1Z' })
      );
    case 'search':
      return s('svg', { ...baseProps, strokeWidth: 2.1 },
        s('circle', { cx: 10.8, cy: 10.8, r: 6.8 }),
        s('path', { d: 'm16 16 4.5 4.5' })
      );
    case 'library':
      return s('svg', { ...baseProps, strokeWidth: 2.3 },
        s('path', { d: 'M5 4.5v15' }),
        s('path', { d: 'M10.2 4.5v15' }),
        s('path', { d: 'M15 5.2 20 19.2' })
      );
    case 'library-outline':
      return s('svg', { ...baseProps, strokeWidth: 1.9 },
        s('path', { d: 'M5 4.5v15' }),
        s('path', { d: 'M10.2 4.5v15' }),
        s('path', { d: 'M15 5.2 20 19.2' })
      );
    case 'plus':
      return s('svg', { ...baseProps, strokeWidth: 2.1 },
        s('path', { d: 'M12 5v14M5 12h14' })
      );
    case 'plus-circle':
      return s('svg', { ...baseProps, strokeWidth: 1.9 },
        s('circle', { cx: 12, cy: 12, r: 9 }),
        s('path', { d: 'M12 8v8M8 12h8' })
      );
    case 'check-circle':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('circle', { cx: 12, cy: 12, r: 10 }),
        s('path', {
          d: 'M8 12.4 10.8 15.2 16.5 9.2',
          fill: 'none',
          stroke: '#08090c',
          strokeWidth: 2.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        })
      );
    case 'play':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('path', { d: 'M7 4.8v14.4a.8.8 0 0 0 1.22.68l11.6-7.2a.8.8 0 0 0 0-1.36L8.22 4.12A.8.8 0 0 0 7 4.8Z' })
      );
    case 'pause':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('rect', { x: 6, y: 4.5, width: 4.2, height: 15, rx: 1.4 }),
        s('rect', { x: 13.8, y: 4.5, width: 4.2, height: 15, rx: 1.4 })
      );
    case 'skip-prev':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('rect', { x: 5, y: 5, width: 2.5, height: 14, rx: 1 }),
        s('path', { d: 'M18.6 5.4v13.2a.7.7 0 0 1-1.08.58L8.8 12.58a.7.7 0 0 1 0-1.16l8.72-6.6a.7.7 0 0 1 1.08.58Z' })
      );
    case 'skip-next':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('rect', { x: 16.5, y: 5, width: 2.5, height: 14, rx: 1 }),
        s('path', { d: 'M5.4 5.4v13.2a.7.7 0 0 0 1.08.58l8.72-6.6a.7.7 0 0 0 0-1.16L6.48 4.82A.7.7 0 0 0 5.4 5.4Z' })
      );
    case 'shuffle':
      return s('svg', baseProps,
        s('path', { d: 'M3 7h2.4c2.1 0 3.7 1.1 5 3.1l.4.6M13.2 13.3l.4.6c1.3 2 2.9 3.1 5 3.1H21M18 14l3 3-3 3M3 17h2.4c2.1 0 3.7-1.1 5-3.1l3.2-4.8C14.9 7.1 16.5 6 18.6 6H21M18 3l3 3-3 3' })
      );
    case 'shuffle-smart':
      return s('svg', baseProps,
        s('path', {
          d: 'M6.2 1.6C6.5 4.4 7.8 5.7 10.6 6C7.8 6.3 6.5 7.6 6.2 10.4C5.9 7.6 4.6 6.3 1.8 6C4.6 5.7 5.9 4.4 6.2 1.6Z',
          fill: color,
          stroke: 'none',
        }),
        s('path', {
          d: 'M5.5 18.2c2.2 0 3.7-1.2 5.3-3.6l2.4-3.6c1.5-2.3 3-3.5 5.1-3.5H20.5M17.5 4.5 20.8 7.5 17.5 10.5M12.8 14.1c1.4 2.1 2.9 3.4 5.3 3.4H20.5M17.5 14.5 20.8 17.5 17.5 20.5',
        })
      );
    case 'repeat':
      return s('svg', baseProps,
        s('path', { d: 'M16.8 3.4 20 6.5l-3.2 3.1M4 10.6V9.2A2.7 2.7 0 0 1 6.7 6.5H20M7.2 20.6 4 17.5l3.2-3.1M20 13.4v1.4a2.7 2.7 0 0 1-2.7 2.7H4' })
      );
    case 'repeat-one':
      return s('svg', baseProps,
        s('path', { d: 'M16.8 3.4 20 6.5l-3.2 3.1M4 10.6V9.2A2.7 2.7 0 0 1 6.7 6.5H20M7.2 20.6 4 17.5l3.2-3.1M20 13.4v1.4a2.7 2.7 0 0 1-2.7 2.7H4' }),
        s('path', { d: 'M10.8 10.7 12.3 9.4v5.3', strokeWidth: 2.15 })
      );
    case 'heart':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('path', { d: 'M12 20.6s-8.2-5.1-8.2-11.1A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.2 3.1c0 6-8.2 11.1-8.2 11.1Z' })
      );
    case 'heart-outline':
      return s('svg', baseProps,
        s('path', { d: 'M12 20.2s-8-4.9-8-10.7a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8c0 5.8-8 10.7-8 10.7Z' })
      );
    case 'devices':
      return s('svg', baseProps,
        s('rect', { x: 2.5, y: 4.5, width: 12, height: 9.5, rx: 1.8 }),
        s('path', { d: 'M6 17.5h5' }),
        s('rect', { x: 14.5, y: 8.5, width: 7, height: 11.5, rx: 1.6 }),
        s('circle', { cx: 18, cy: 15.8, r: 1.6 })
      );
    case 'stats':
      return s('svg', baseProps,
        s('path', { d: 'M4 4v16h16' }),
        s('path', { d: 'm7.5 15 3.5-5 3 3 4.5-6.5' })
      );
    case 'clock':
      return s('svg', baseProps,
        s('circle', { cx: 12, cy: 12, r: 8.8 }),
        s('path', { d: 'M12 7.5v4.8l3.2 2' })
      );
    case 'megaphone':
      return s('svg', baseProps,
        s('path', { d: 'M18.5 5.5v13l-8-3.2H6a2.5 2.5 0 0 1-2.5-2.5v-1.6A2.5 2.5 0 0 1 6 8.7h4.5l8-3.2Z' }),
        s('path', { d: 'M7.5 15.3 9 19.5' })
      );
    case 'settings':
      return s('svg', baseProps,
        s('circle', { cx: 12, cy: 12, r: 3.1 }),
        s('path', { d: 'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z' })
      );
    case 'compose':
      return s('svg', baseProps,
        s('path', { d: 'M12 4.5H6A2.5 2.5 0 0 0 3.5 7v11A2.5 2.5 0 0 0 6 20.5h11a2.5 2.5 0 0 0 2.5-2.5v-6' }),
        s('path', { d: 'M18.2 3.8a2.1 2.1 0 0 1 3 3L12.5 15.5l-4 1 1-4 8.7-8.7Z' })
      );
    case 'verified':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('path', { d: 'M12 2.2 14.7 4l3.2-.2 1.2 3 2.7 1.8-.9 3.1.9 3.1-2.7 1.8-1.2 3-3.2-.2L12 21.8 9.3 20l-3.2.2-1.2-3-2.7-1.8.9-3.1-.9-3.1 2.7-1.8 1.2-3 3.2.2L12 2.2Z' }),
        s('path', {
          d: 'M8.5 12.2 10.9 14.6 15.8 9.4',
          fill: 'none',
          stroke: '#08090c',
          strokeWidth: 2.2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        })
      );
    case 'share':
      return s('svg', baseProps,
        s('path', { d: 'M12 3.5v11.5M7.5 8 12 3.5 16.5 8' }),
        s('path', { d: 'M5 13.5v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5' })
      );
    case 'back':
      return s('svg', { ...baseProps, strokeWidth: 2.2 },
        s('path', { d: 'm15 18-6-6 6-6' })
      );
    case 'chevron-down':
      return s('svg', { ...baseProps, strokeWidth: 2.2 },
        s('path', { d: 'm6 9 6 6 6-6' })
      );
    case 'chevron-right':
      return s('svg', { ...baseProps, strokeWidth: 2.2 },
        s('path', { d: 'm9 6 6 6-6 6' })
      );
    case 'more':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('circle', { cx: 5.5, cy: 12, r: 1.8 }),
        s('circle', { cx: 12, cy: 12, r: 1.8 }),
        s('circle', { cx: 18.5, cy: 12, r: 1.8 })
      );
    case 'close':
      return s('svg', { ...baseProps, strokeWidth: 2.2 },
        s('path', { d: 'M6 6l12 12M18 6 6 18' })
      );
    case 'queue':
      return s('svg', baseProps,
        s('path', { d: 'M4 6h16M4 12h11M4 18h7' }),
        s('path', { d: 'M17 13v6l4.5-3-4.5-3Z', fill: color, stroke: 'none' })
      );
    case 'music':
      return s('svg', baseProps,
        s('path', { d: 'M9 18V5.5l11-2V16' }),
        s('circle', { cx: 6.5, cy: 18, r: 2.5 }),
        s('circle', { cx: 17.5, cy: 16, r: 2.5 })
      );
    case 'upload':
      return s('svg', baseProps,
        s('path', { d: 'M12 15.5V4.5m-4 4 4-4 4 4' }),
        s('path', { d: 'M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2' })
      );
    case 'user':
      return s('svg', baseProps,
        s('circle', { cx: 12, cy: 8.5, r: 3.8 }),
        s('path', { d: 'M4.5 19.5c1.5-3.6 4.4-5.2 7.5-5.2s6 1.6 7.5 5.2' })
      );
    case 'stop':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2.2 })
      );
    case 'eye-off':
      return s('svg', baseProps,
        s('path', { d: 'M3 3l18 18' }),
        s('path', { d: 'M10.5 10.6a2.5 2.5 0 0 0 3 3' }),
        s('path', { d: 'M6.5 6.8C4.4 8.2 3 10.1 2.2 12c1.7 3.8 5.4 6.2 9.8 6.2 1.8 0 3.5-.4 5-1.2M14.3 5.9A10.7 10.7 0 0 1 21.8 12a11.3 11.3 0 0 1-2.5 3.6' })
      );
    case 'sparkles':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('path', { d: 'M12 2.5 14 8l5.5 2-5.5 2-2 5.5-2-5.5L4.5 10 10 8l2-5.5Z' })
      );
    case 'phone':
      return s('svg', baseProps,
        s('rect', { x: 6, y: 2.5, width: 12, height: 19, rx: 2.4 }),
        s('path', { d: 'M10.5 18.5h3' })
      );
    case 'laptop':
      return s('svg', baseProps,
        s('rect', { x: 3, y: 4, width: 18, height: 12, rx: 2 }),
        s('path', { d: 'M2 19h20' })
      );
    case 'globe':
      return s('svg', baseProps,
        s('circle', { cx: 12, cy: 12, r: 9 }),
        s('path', { d: 'M3.5 12h17M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18' })
      );
    case 'mail':
      return s('svg', baseProps,
        s('rect', { x: 3, y: 5, width: 18, height: 14, rx: 2.2 }),
        s('path', { d: 'm4 7 8 6 8-6' })
      );
    case 'chevron-up':
      return s('svg', baseProps,
        s('path', { d: 'm6 15 6-6 6 6' })
      );
    case 'shield':
      return s('svg', baseProps,
        s('path', { d: 'M12 2.5 4.5 5.8v5.7c0 4.9 3.2 9.2 7.5 10.5 4.3-1.3 7.5-5.6 7.5-10.5V5.8L12 2.5Z' }),
        s('path', { d: 'm9 12.2 2.1 2.1 4.2-4.5' })
      );
    case 'download-circle':
      return s('svg', { ...baseProps, strokeWidth: 1.9 },
        s('circle', { cx: 12, cy: 12, r: 9 }),
        s('path', { d: 'M12 6.8v8.2m-3.1-3.1 3.1 3.1 3.1-3.1' })
      );
    case 'download-circle-filled':
      return s('svg', { ...baseProps, fill: color, stroke: 'none' },
        s('circle', { cx: 12, cy: 12, r: 10 }),
        s('path', {
          d: 'M12 7v7.5m-3-3 3 3 3-3',
          fill: 'none',
          stroke: '#08090c',
          strokeWidth: 2.3,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        })
      );
    case 'list':
      return s('svg', { ...baseProps, strokeWidth: 2 },
        s('path', { d: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01' })
      );
    case 'grid':
      return s('svg', { ...baseProps, strokeWidth: 2 },
        s('rect', { x: 3, y: 3, width: 7, height: 7, rx: 1.2 }),
        s('rect', { x: 14, y: 3, width: 7, height: 7, rx: 1.2 }),
        s('rect', { x: 3, y: 14, width: 7, height: 7, rx: 1.2 }),
        s('rect', { x: 14, y: 14, width: 7, height: 7, rx: 1.2 })
      );
    case 'check':
      return s('svg', { ...baseProps, strokeWidth: 2.4 },
        s('path', { d: 'M5 12.5 9.8 17.3 19 7.5' })
      );
    case 'lock':
      return s('svg', baseProps,
        s('rect', { x: 5, y: 11, width: 14, height: 9.5, rx: 2 }),
        s('path', { d: 'M8 11V7.8a4 4 0 0 1 8 0V11' })
      );
    case 'lock-open':
      return s('svg', baseProps,
        s('rect', { x: 5, y: 11, width: 14, height: 9.5, rx: 2 }),
        s('path', { d: 'M8 11V7.8a4 4 0 0 1 7.6-1.7' })
      );
    case 'trash':
      return s('svg', baseProps,
        s('path', { d: 'M4 6.5h16M9.5 6.5V4.8a1.3 1.3 0 0 1 1.3-1.3h2.4a1.3 1.3 0 0 1 1.3 1.3v1.7' }),
        s('path', { d: 'M6.5 6.5l1 13a1.8 1.8 0 0 0 1.8 1.7h5.4a1.8 1.8 0 0 0 1.8-1.7l1-13' }),
        s('path', { d: 'M10 11v6M14 11v6' })
      );
    case 'edit':
      return s('svg', baseProps,
        s('path', { d: 'M16.8 3.6a2.1 2.1 0 0 1 3 3L8.2 18.2l-4.2 1.1 1.1-4.2L16.8 3.6Z' })
      );
    case 'users':
      return s('svg', baseProps,
        s('circle', { cx: 9, cy: 8.5, r: 3.2 }),
        s('path', { d: 'M3.2 19c1.2-3 3.5-4.5 5.8-4.5s4.6 1.5 5.8 4.5' }),
        s('circle', { cx: 16.5, cy: 9.5, r: 2.4 }),
        s('path', { d: 'M16.5 14.5c1.8.2 3.4 1.4 4.3 3.8' })
      );
    case 'user-minus':
      return s('svg', baseProps,
        s('circle', { cx: 12, cy: 12, r: 9 }),
        s('circle', { cx: 12, cy: 9.3, r: 2.8 }),
        s('path', { d: 'M7.5 17.5c1-2.4 2.7-3.5 4.5-3.5s3.5 1.1 4.5 3.5' })
      );
    case 'waveform':
      return s('svg', { ...baseProps, strokeWidth: 2.1 },
        s('path', { d: 'M3 12v1M6.5 8.5v7M10 5.5v13M13.5 9v6M17 7v10M20.5 10.5v3' })
      );
    case 'copy':
      return s('svg', baseProps,
        s('path', { d: 'M10 14a4.5 4.5 0 0 0 6.4 0l2.6-2.6a4.5 4.5 0 0 0-6.4-6.4L11 6.6' }),
        s('path', { d: 'M14 10a4.5 4.5 0 0 0-6.4 0L5 12.6a4.5 4.5 0 0 0 6.4 6.4L13 17.4' })
      );
    case 'info':
      return s('svg', baseProps,
        s('circle', { cx: 12, cy: 12, r: 9 }),
        s('path', { d: 'M12 16v-4.5M12 8h.01' })
      );
    case 'camera':
      return s('svg', baseProps,
        s('path', { d: 'M4 8.5A2 2 0 0 1 6 6.5h2.2l1.4-2h4.8l1.4 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9Z' }),
        s('circle', { cx: 12, cy: 13, r: 3.3 })
      );
    case 'volume-mute':
      return s('svg', baseProps,
        s('path', { d: 'M11 5.5 6.5 9H3.5v6h3L11 18.5v-13Z' }),
        s('path', { d: 'm15.5 9.5 5 5M20.5 9.5l-5 5' })
      );
    case 'timer':
      return s('svg', baseProps,
        s('circle', { cx: 12, cy: 13, r: 7.5 }),
        s('path', { d: 'M12 9.2V13l2.6 1.6M9.5 3h5M12 3v2.5' })
      );
    case 'help-circle':
      return s('svg', baseProps,
        s('circle', { cx: 12, cy: 12, r: 9 }),
        s('path', { d: 'M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.6M12 17.2h.01' })
      );
    case 'send':
      return s('svg', baseProps,
        s('path', { d: 'M21 3.5 10 14.5M21 3.5l-7 17.5-4-6.5-6.5-4L21 3.5Z' })
      );
    case 'watch':
      return s('svg', baseProps,
        s('rect', { x: 6, y: 5.5, width: 12, height: 13, rx: 3.5 }),
        s('path', { d: 'M9 5.5V2.8a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2.7M9 18.5v2.7a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-2.7' }),
        s('path', { d: 'M12 9.5V12l1.8 1.2' })
      );
  }
}

const nativeMap: Record<IconName, keyof typeof Ionicons.glyphMap> = {
  home: 'home',
  'home-outline': 'home-outline',
  search: 'search',
  library: 'library',
  'library-outline': 'library-outline',
  plus: 'add',
  'plus-circle': 'add-circle-outline',
  'check-circle': 'checkmark-circle',
  play: 'play',
  pause: 'pause',
  'skip-prev': 'play-skip-back',
  'skip-next': 'play-skip-forward',
  shuffle: 'shuffle',
  'shuffle-smart': 'shuffle',
  repeat: 'repeat',
  'repeat-one': 'repeat',
  heart: 'heart',
  'heart-outline': 'heart-outline',
  devices: 'desktop-outline',
  stats: 'trending-up',
  clock: 'time-outline',
  megaphone: 'megaphone-outline',
  settings: 'settings-outline',
  compose: 'create-outline',
  verified: 'checkmark-circle',
  share: 'share-outline',
  back: 'chevron-back',
  'chevron-down': 'chevron-down',
  'chevron-right': 'chevron-forward',
  more: 'ellipsis-horizontal',
  close: 'close',
  queue: 'list',
  music: 'musical-notes-outline',
  upload: 'cloud-upload-outline',
  user: 'person-outline',
  stop: 'stop',
  'eye-off': 'eye-off-outline',
  sparkles: 'sparkles',
  phone: 'phone-portrait-outline',
  laptop: 'laptop-outline',
  globe: 'globe-outline',
  mail: 'mail-outline',
  'chevron-up': 'chevron-up',
  shield: 'shield-checkmark-outline',
  'download-circle': 'arrow-down-circle-outline',
  'download-circle-filled': 'arrow-down-circle',
  list: 'list-outline',
  grid: 'grid-outline',
  check: 'checkmark',
  lock: 'lock-closed-outline',
  'lock-open': 'lock-open-outline',
  trash: 'trash-outline',
  edit: 'pencil-outline',
  users: 'people-outline',
  'user-minus': 'person-circle-outline',
  waveform: 'pulse-outline',
  copy: 'link-outline',
  info: 'information-circle-outline',
  camera: 'camera-outline',
  'volume-mute': 'volume-mute-outline',
  timer: 'timer-outline',
  'help-circle': 'help-circle-outline',
  send: 'paper-plane-outline',
  watch: 'watch-outline',
};

export function AppIcon({ name, size = 22, color = '#f5f6f8' }: IconProps) {
  if (Platform.OS === 'web') {
    return <WebSvgIcon name={name} size={size} color={color} />;
  }
  if (name === 'shuffle-smart') {
    const starSize = Math.max(9, Math.round(size * 0.44));
    return (
      <View style={{ width: size + 4, height: size + 4, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="shuffle" size={size} color={color} style={{ transform: [{ translateX: 2 }, { translateY: 2 }] }} />
        <Text
          style={{
            position: 'absolute',
            top: -2,
            left: -1,
            fontSize: starSize,
            lineHeight: starSize + 2,
            color,
            fontWeight: '900',
          }}
        >
          ✦
        </Text>
      </View>
    );
  }
  if (name === 'repeat-one') {
    const digitSize = Math.max(8, Math.round(size * 0.36));
    return (
      <View style={{ width: size + 2, height: size + 2, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="repeat" size={size + 2} color={color} />
        <Text
          style={{
            position: 'absolute',
            fontSize: digitSize,
            lineHeight: digitSize + 2,
            fontWeight: '900',
            color,
          }}
        >
          1
        </Text>
      </View>
    );
  }
  return <Ionicons name={nativeMap[name]} size={size} color={color} />;
}

export function SmLogoMark({ height = 22 }: { height?: number }) {
  const width = Math.round((height * 420) / 234);
  if (Platform.OS === 'web') {
    const s = React.createElement;
    return s(
      'svg',
      {
        width,
        height,
        viewBox: '0 0 420 234',
        fill: 'none',
        style: { display: 'block', flexShrink: 0 },
      },
      s('path', {
        fill: '#F4F6FA',
        d: 'M 256.5 8.6 L 221.2 49.5 L 97.5 49.5 Q 92.8 50.2 90.3 61.2 L 88.8 73.6 L 171.5 74.0 Q 194.5 76.5 202.8 91.5 Q 209.5 103.5 204.0 129.0 L 195.8 156.2 Q 189.2 173.5 170.0 179.0 Q 156.0 183.4 134.0 183.6 L 5.5 184.1 L 4.9 181.0 Q 22.8 159.8 35.0 149.8 L 46.5 139.7 L 145.5 139.7 Q 149.5 139.4 151.6 134.2 L 156.2 119.1 L 153.1 112.8 L 58.0 111.5 Q 43.0 109.5 37.8 98.5 Q 32.5 87.5 36.5 71.0 L 44.0 47.0 Q 51.0 27.5 64.5 16.8 Q 78.5 6.4 97.0 5.6 L 256.5 8.6 Z',
      }),
      s('path', {
        fill: '#F4F6FA',
        d: 'M 413.3 19.4 L 415.1 27.7 L 363.3 177.8 L 304.4 227.3 L 300.7 227.3 L 342.9 98.3 Q 336.6 100.5 296.0 141.5 L 255.5 182.5 L 238.3 184.1 L 234.1 177.8 L 216.9 96.6 Q 212.5 85.0 202.0 77.5 L 183.1 66.5 L 260.0 65.5 L 266.3 108.1 L 269.3 110.3 L 352.0 22.4 Q 357.5 18.6 367.0 18.8 L 413.3 19.4 Z',
      })
    );
  }
  return (
    <View style={{ justifyContent: 'center', alignItems: 'center' }}>
      <Text
        style={{
          color: '#f5f6f8',
          fontSize: Math.round(height * 0.72),
          fontWeight: '900',
          fontStyle: 'italic',
          letterSpacing: -1,
        }}
      >
        SM
      </Text>
    </View>
  );
}
