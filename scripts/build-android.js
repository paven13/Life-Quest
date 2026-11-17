const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('=== LifeQuest Android Build Pipeline ===\n');

const rootDir = path.resolve(__dirname, '..');
const apiDir = path.join(rootDir, 'src', 'app', 'api');
const tempApiDir = path.join(rootDir, 'src', 'app', '_api_temp');
const outDir = path.join(rootDir, 'out');
const androidWebAssetsDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'assets', 'web');

// 1. Clean previous build artifacts (preserve .next/cache)
console.log('1. Cleaning previous build artifacts...');
const nextCacheDir = path.join(rootDir, '.next');
if (fs.existsSync(nextCacheDir)) {
  for (const entry of fs.readdirSync(nextCacheDir)) {
    if (entry === 'cache') continue;
    fs.rmSync(path.join(nextCacheDir, entry), { recursive: true, force: true });
  }
}

// 2. Temporarily isolate server-side API routes for static frontend export
let apiMoved = false;
if (fs.existsSync(apiDir)) {
  console.log('2. Isolating server-side API routes for client HTML export...');
  fs.renameSync(apiDir, tempApiDir);
  apiMoved = true;
}

try {
  // 3. Run Next.js static export
  console.log('3. Exporting optimized static web assets...');
  execSync('npx next build', {
    cwd: rootDir,
    env: { ...process.env, NEXT_EXPORT: 'true' },
    stdio: 'inherit',
  });
  console.log('✓ Next.js export completed successfully.');
} finally {
  // 4. Always restore server API routes
  if (apiMoved && fs.existsSync(tempApiDir)) {
    console.log('4. Restoring server API routes...');
    fs.renameSync(tempApiDir, apiDir);
    console.log('✓ Server API routes restored.');
  }
}

// 5. Copy exported web bundle into Android assets directory
console.log('5. Syncing static bundle to Android assets/web...');
if (fs.existsSync(androidWebAssetsDir)) {
  fs.rmSync(androidWebAssetsDir, { recursive: true, force: true });
}
fs.mkdirSync(androidWebAssetsDir, { recursive: true });

function copyRecursiveSync(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  if (isDirectory) {
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    fs.readdirSync(src).forEach((childItemName) => {
      copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
    });
  } else {
    fs.copyFileSync(src, dest);
  }
}

copyRecursiveSync(outDir, androidWebAssetsDir);
console.log('✓ Assets synchronized to android/app/src/main/assets/web.');

// 6. Assemble Android Debug APK
console.log('6. Compiling Android Debug APK via Gradle...');
const androidDir = path.join(rootDir, 'android');

let workingAndroidDir = androidDir;
let mappedDrive = null;

if (process.platform === 'win32' && /[ !]/.test(rootDir)) {
  try {
    mappedDrive = 'X:';
    try { execSync(`subst ${mappedDrive} /d`, { stdio: 'ignore' }); } catch {}
    execSync(`subst ${mappedDrive} "${rootDir}"`, { stdio: 'ignore' });
    workingAndroidDir = `${mappedDrive}\\android`;
  } catch (err) {
    workingAndroidDir = androidDir;
  }
}

try {
  const gradlewCmd = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew';
  execSync(`${gradlewCmd} assembleDebug`, {
    cwd: workingAndroidDir,
    stdio: 'inherit',
  });
} finally {
  if (mappedDrive) {
    try { execSync(`subst ${mappedDrive} /d`, { stdio: 'ignore' }); } catch {}
  }
}

const apkPath = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
if (fs.existsSync(apkPath)) {
  const stats = fs.statSync(apkPath);
  const sizeMb = (stats.size / (1024 * 1024)).toFixed(1);
  console.log(`\n🎉 Android build successful!`);
  console.log(`Binary: ${apkPath} (${sizeMb} MB)`);
} else {
  console.error('\n⚠️ Build completed, but app-debug.apk was not found.');
}

