import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, loadEnv } from 'vite';
import {
  assertNoLocalhostInReleaseArtifacts,
  buildManifestForConfig,
  isReleaseBuildEnabled,
  validateExtensionBuildConfig,
} from './buildHelpers.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const extensionRoot = path.resolve(currentDir, '..');

function loadPublicExtensionEnv() {
  // Strictly load only VITE_-prefixed public variables; backend secrets are never read.
  // Release builds load `.env` + `.env.production`; dev builds load `.env` + `.env.development`.
  // process.env overrides still take precedence for CI/CLI builds.
  const releaseMode = isReleaseBuildEnabled(process.env.AUTOFY_RELEASE_BUILD, process.argv.slice(2));
  const envMode = releaseMode ? 'production' : 'development';
  const loaded = loadEnv(envMode, extensionRoot, 'VITE_');
  const apiBaseUrl =
    process.env.VITE_API_BASE_URL !== undefined
      ? process.env.VITE_API_BASE_URL
      : loaded.VITE_API_BASE_URL || '';
  const googleClientId =
    process.env.VITE_GOOGLE_CLIENT_ID !== undefined
      ? process.env.VITE_GOOGLE_CLIENT_ID
      : loaded.VITE_GOOGLE_CLIENT_ID || '';

  return validateExtensionBuildConfig({
    apiBaseUrl,
    googleClientId,
    releaseMode,
  });
}

async function writeConfiguredManifest(publicEnv, outDirName) {
  const sourceManifestPath = path.resolve(extensionRoot, 'public/manifest.json');
  const distManifestPath = path.resolve(extensionRoot, outDirName, 'manifest.json');
  const raw = await fs.readFile(sourceManifestPath, 'utf8');
  const baseManifest = JSON.parse(raw);
  const outputManifest = buildManifestForConfig(baseManifest, publicEnv);
  const manifestText = `${JSON.stringify(outputManifest, null, 2)}\n`;
  await fs.writeFile(distManifestPath, manifestText, 'utf8');
  return manifestText;
}

async function verifyReleaseBundleHasNoLocalhost(outDirName) {
  const distDir = path.resolve(extensionRoot, outDirName);
  const targets = [
    path.join(distDir, 'manifest.json'),
    path.join(distDir, 'index.html'),
    path.join(distDir, 'background/serviceWorker.js'),
    path.join(distDir, 'content/contentScript.js'),
  ];
  const assetsDir = path.join(distDir, 'assets');
  try {
    const entries = await fs.readdir(assetsDir);
    for (const name of entries) {
      if (name.endsWith('.js') || name.endsWith('.css')) {
        targets.push(path.join(assetsDir, name));
      }
    }
  } catch {
    // No assets dir found.
  }

  const artifacts = [];
  for (const filePath of targets) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      artifacts.push({
        name: path.relative(extensionRoot, filePath).replace(/\\/g, '/'),
        content,
      });
    } catch {
      // Skip missing optional files.
    }
  }

  assertNoLocalhostInReleaseArtifacts(artifacts);
}

async function buildExtension() {
  const mode = 'production';
  const publicEnv = loadPublicExtensionEnv();
  // Separate output directories so development builds NEVER overwrite the production bundle.
  const outDirName = publicEnv.releaseMode ? 'dist' : 'dist-dev';

  const envDefine = {
    'import.meta.env.VITE_API_BASE_URL': JSON.stringify(publicEnv.apiBaseUrl),
    'import.meta.env.VITE_GOOGLE_CLIENT_ID': JSON.stringify(publicEnv.googleClientId),
    'import.meta.env.VITE_RELEASE_BUILD': JSON.stringify(publicEnv.releaseMode ? '1' : '0'),
  };

  console.info(
    `[build] Mode=${publicEnv.releaseMode ? 'release' : 'dev'}, outDir=extension/${outDirName}, VITE_API_BASE_URL=${publicEnv.apiBaseUrl}, VITE_GOOGLE_CLIENT_ID=${publicEnv.googleClientId ? 'configured' : 'missing'}`
  );

  if (!publicEnv.releaseMode && !publicEnv.googleClientId) {
    console.warn(
      '[build] Warning: VITE_GOOGLE_CLIENT_ID is empty in extension/.env. Google Sign-In will report unconfigured.'
    );
  }

  console.info('[build] Building popup UI...');
  await build({
    mode,
    root: extensionRoot,
    envDir: extensionRoot,
    configFile: path.resolve(extensionRoot, 'vite.config.js'),
    define: envDefine,
    build: {
      outDir: outDirName,
      emptyOutDir: true,
      sourcemap: false,
    },
  });

  console.info('[build] Building background service worker...');
  await build({
    mode,
    root: extensionRoot,
    envDir: extensionRoot,
    configFile: false,
    publicDir: false,
    define: envDefine,
    build: {
      outDir: `${outDirName}/background`,
      emptyOutDir: false,
      sourcemap: false,
      lib: {
        entry: path.resolve(extensionRoot, 'src/background/serviceWorker.js'),
        formats: ['es'],
        fileName: () => 'serviceWorker.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  console.info('[build] Building content script...');
  await build({
    mode,
    root: extensionRoot,
    envDir: extensionRoot,
    configFile: false,
    publicDir: false,
    build: {
      outDir: `${outDirName}/content`,
      emptyOutDir: false,
      sourcemap: false,
      lib: {
        entry: path.resolve(extensionRoot, 'src/content/contentScript.js'),
        name: 'AutofyContentScript',
        formats: ['iife'],
        fileName: () => 'contentScript.js',
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  await writeConfiguredManifest(publicEnv, outDirName);
  if (publicEnv.releaseMode) {
    await verifyReleaseBundleHasNoLocalhost(outDirName);
    console.info('[build] Release artifact scan passed: zero localhost URLs found.');
  }

  console.info(
    `[build] Chrome extension build complete: extension/${outDirName} (host_permissions: ${publicEnv.hostPermission})`
  );
}

buildExtension().catch((error) => {
  console.error('[build] Extension build failed:', error?.message || error);
  process.exit(1);
});
