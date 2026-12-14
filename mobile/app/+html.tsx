import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
        />
        <meta name="theme-color" content="#070809" media="(prefers-color-scheme: dark)" />
        <meta name="theme-color" content="#f4f5f7" media="(prefers-color-scheme: light)" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="StevsMedia" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="icon" href="./icon-dark.png" type="image/png" media="(prefers-color-scheme: dark)" />
        <link rel="icon" href="./icon-light.png" type="image/png" media="(prefers-color-scheme: light)" />
        <link rel="manifest" href="./manifest.json" />
        <link rel="apple-touch-icon" id="smAppleTouchIcon" href="./apple-touch-icon.png" />
        <title>StevsMedia</title>

        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
      </head>
      <body>
        {children}
        <script dangerouslySetInnerHTML={{ __html: registerOfflineSwScript }} />
      </body>
    </html>
  );
}

const responsiveBackground = `
html, body {
  background-color: #070809;
  color: #f4f5f7;
  overscroll-behavior: none;
  -webkit-tap-highlight-color: transparent;
}
input:focus, textarea:focus, button:focus {
  outline: none;
}
`;

const registerOfflineSwScript = `
(function() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', function() {
    navigator.serviceWorker.register('./sw.js').catch(function() {});
  });
})();
`;
