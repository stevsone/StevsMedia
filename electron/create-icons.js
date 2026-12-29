const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const buildDir = path.resolve(__dirname, '..', 'build');
const pngPath = path.join(buildDir, 'icon.png');
const icnsPath = path.join(buildDir, 'icon.icns');
const paddedPngPath = path.join(buildDir, 'icon-macos.png');
const forceRebuild = process.argv.includes('--force');

const hasAll =
  fs.existsSync(icnsPath) &&
  fs.statSync(icnsPath).size > 1024 &&
  fs.existsSync(paddedPngPath);

if (!forceRebuild && hasAll) {
  console.log('StevsMedia macOS app icon ready.');
  process.exit(0);
}

if (!fs.existsSync(pngPath)) {
  throw new Error('Missing build/icon.png — required to generate build/icon.icns.');
}

if (process.platform !== 'darwin') {
  if (fs.existsSync(icnsPath)) {
    console.log('Using committed build/icon.icns on non-macOS host.');
    process.exit(0);
  }
  throw new Error('build/icon.icns must be generated on macOS or committed to build/.');
}

// 1. Render macOS Big Sur / Sequoia squircle icon (1024x1024)
const swiftScript = `
import AppKit
import CoreGraphics

let srcPath = CommandLine.arguments[1]
let dstAppPng = CommandLine.arguments[2]

guard let srcImage = NSImage(contentsOfFile: srcPath),
      let cgSrc = srcImage.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
  fputs("Failed to load source PNG\\n", stderr)
  exit(1)
}

func savePNG(_ cgImage: CGImage, to path: String) throws {
  let rep = NSBitmapImageRep(cgImage: cgImage)
  guard let data = rep.representation(using: .png, properties: [:]) else {
    throw NSError(domain: "png", code: 1)
  }
  try data.write(to: URL(fileURLWithPath: path))
}

// --- App Icon 1024x1024 macOS squircle ---
let size = 1024
let colorSpace = CGColorSpaceCreateDeviceRGB()
guard let ctx = CGContext(
  data: nil,
  width: size,
  height: size,
  bitsPerComponent: 8,
  bytesPerRow: size * 4,
  space: colorSpace,
  bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
) else { exit(1) }

ctx.clear(CGRect(x: 0, y: 0, width: size, height: size))
let inset: CGFloat = 100.0
let rect = CGRect(x: inset, y: inset, width: CGFloat(size) - inset * 2, height: CGFloat(size) - inset * 2)
let radius: CGFloat = rect.width * 0.225

ctx.saveGState()
ctx.setShadow(offset: CGSize(width: 0, height: -18), blur: 32, color: CGColor(red: 0, green: 0, blue: 0, alpha: 0.45))
ctx.addPath(CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil))
ctx.setFillColor(CGColor(red: 0.04, green: 0.045, blue: 0.055, alpha: 1.0))
ctx.fillPath()
ctx.restoreGState()

ctx.saveGState()
ctx.addPath(CGPath(roundedRect: rect, cornerWidth: radius, cornerHeight: radius, transform: nil))
ctx.clip()
ctx.interpolationQuality = .high
ctx.draw(cgSrc, in: rect)
ctx.restoreGState()

ctx.saveGState()
let rimRect = rect.insetBy(dx: 2.0, dy: 2.0)
ctx.addPath(CGPath(roundedRect: rimRect, cornerWidth: radius - 2.0, cornerHeight: radius - 2.0, transform: nil))
ctx.setStrokeColor(CGColor(red: 1.0, green: 1.0, blue: 1.0, alpha: 0.16))
ctx.setLineWidth(4.0)
ctx.strokePath()
ctx.restoreGState()

try savePNG(ctx.makeImage()!, to: dstAppPng)
`;

const tmpSwift = path.join(os.tmpdir(), `stevsmedia-icon-${Date.now()}.swift`);
fs.writeFileSync(tmpSwift, swiftScript);
try {
  execFileSync('swift', [tmpSwift, pngPath, paddedPngPath], { stdio: 'inherit' });
} finally {
  fs.rmSync(tmpSwift, { force: true });
}

const iconsetDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stevsmedia.iconset-'));
const finalIconset = `${iconsetDir}.iconset`;
fs.renameSync(iconsetDir, finalIconset);

const sizes = [16, 32, 128, 256, 512];
for (const size of sizes) {
  execFileSync('sips', ['-z', String(size), String(size), paddedPngPath, '--out', path.join(finalIconset, `icon_${size}x${size}.png`)], { stdio: 'ignore' });
  execFileSync('sips', ['-z', String(size * 2), String(size * 2), paddedPngPath, '--out', path.join(finalIconset, `icon_${size}x${size}@2x.png`)], { stdio: 'ignore' });
}

execFileSync('iconutil', ['-c', 'icns', finalIconset, '-o', icnsPath]);
fs.rmSync(finalIconset, { recursive: true, force: true });
console.log('Generated macOS squircle build/icon.icns.');
