const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

/**
 * StevsMedia Expo Config Plugin:
 * Automatically configures native OS Dark/Light Adaptive App Icons:
 *  - Android 8–16+: `mipmap-anydpi-v26` (Light marble SM) + `mipmap-night-anydpi-v26` (Dark obsidian marble SM)
 *  - iOS / iPadOS 18+: dual-appearance `AppIcon.appiconset` (Light marble SM + Dark appearance obsidian marble SM)
 */
function withThemeAppIcon(config) {
  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      const resDir = path.join(modConfig.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res');
      const imgDir = path.join(projectRoot, 'assets', 'images');

      const drawableNodpi = path.join(resDir, 'drawable-nodpi');
      const anydpiDay = path.join(resDir, 'mipmap-anydpi-v26');
      const anydpiNight = path.join(resDir, 'mipmap-night-anydpi-v26');

      fs.mkdirSync(drawableNodpi, { recursive: true });
      fs.mkdirSync(anydpiDay, { recursive: true });
      fs.mkdirSync(anydpiNight, { recursive: true });

      const copies = [
        ['android-icon-foreground.png', 'sm_launcher_fg_dark.png'],
        ['android-icon-background.png', 'sm_launcher_bg_dark.png'],
        ['android-icon-foreground-light.png', 'sm_launcher_fg_light.png'],
        ['android-icon-background-light.png', 'sm_launcher_bg_light.png'],
      ];

      let copiedAll = true;
      for (const [srcName, dstName] of copies) {
        const src = path.join(imgDir, srcName);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(drawableNodpi, dstName));
        } else {
          copiedAll = false;
        }
      }

      if (copiedAll) {
        const lightXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@drawable/sm_launcher_bg_light"/>
  <foreground android:drawable="@drawable/sm_launcher_fg_light"/>
</adaptive-icon>
`;
        const darkXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@drawable/sm_launcher_bg_dark"/>
  <foreground android:drawable="@drawable/sm_launcher_fg_dark"/>
</adaptive-icon>
`;
        fs.writeFileSync(path.join(anydpiDay, 'ic_launcher.xml'), lightXml, 'utf8');
        fs.writeFileSync(path.join(anydpiDay, 'ic_launcher_round.xml'), lightXml, 'utf8');
        fs.writeFileSync(path.join(anydpiNight, 'ic_launcher.xml'), darkXml, 'utf8');
        fs.writeFileSync(path.join(anydpiNight, 'ic_launcher_round.xml'), darkXml, 'utf8');
      }

      return modConfig;
    },
  ]);

  config = withDangerousMod(config, [
    'ios',
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      const iosRoot = modConfig.modRequest.platformProjectRoot;
      const imgDir = path.join(projectRoot, 'assets', 'images');
      const lightSrc = path.join(imgDir, 'icon-light.png');
      const darkSrc = path.join(imgDir, 'icon.png');
      if (!fs.existsSync(lightSrc) || !fs.existsSync(darkSrc)) return modConfig;

      const entries = fs.existsSync(iosRoot) ? fs.readdirSync(iosRoot) : [];
      for (const entry of entries) {
        const iconSetDir = path.join(iosRoot, entry, 'Images.xcassets', 'AppIcon.appiconset');
        if (fs.existsSync(iconSetDir)) {
          fs.copyFileSync(lightSrc, path.join(iconSetDir, 'App-Icon-1024x1024@1x.png'));
          fs.copyFileSync(darkSrc, path.join(iconSetDir, 'App-Icon-Dark-1024x1024@1x.png'));
          const contents = {
            images: [
              {
                filename: 'App-Icon-1024x1024@1x.png',
                idiom: 'universal',
                platform: 'ios',
                size: '1024x1024',
              },
              {
                appearances: [{ appearance: 'luminosity', value: 'dark' }],
                filename: 'App-Icon-Dark-1024x1024@1x.png',
                idiom: 'universal',
                platform: 'ios',
                size: '1024x1024',
              },
            ],
            info: { author: 'xcode', version: 1 },
          };
          fs.writeFileSync(path.join(iconSetDir, 'Contents.json'), JSON.stringify(contents, null, 2));
        }
      }
      return modConfig;
    },
  ]);

  return config;
}

module.exports = withThemeAppIcon;
