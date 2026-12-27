const DEFAULT_DEV_API_BASE_URL = 'http://localhost:5000';
const LOCALHOST_URL_REGEX =
  /https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\]|[a-z0-9.-]+\.localhost)(?::\d+)?\b/i;

export function isReleaseBuildEnabled(rawFlag, argv = []) {
  if (Array.isArray(argv) && argv.includes('--release')) {
    return true;
  }
  const value = String(rawFlag ?? '').trim().toLowerCase();
  return value === '1' || value === 'true';
}

function isLocalhostHostname(hostname = '') {
  const host = String(hostname || '').trim().toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.localhost')
  );
}

/**
 * Validates public extension build configuration.
 * - Development builds keep localhost fallback working.
 * - Release builds (`AUTOFY_RELEASE_BUILD=1` or `--release`) require an explicit HTTPS,
 *   non-localhost VITE_API_BASE_URL and non-empty VITE_GOOGLE_CLIENT_ID.
 */
export function validateExtensionBuildConfig({
  apiBaseUrl = '',
  googleClientId = '',
  releaseMode = false,
} = {}) {
  const trimmedApi = String(apiBaseUrl ?? '').trim().replace(/\/+$/, '');
  const trimmedGoogleId = String(googleClientId ?? '').trim();

  if (releaseMode) {
    if (!trimmedApi) {
      throw new Error(
        'Release build failed: VITE_API_BASE_URL is required when AUTOFY_RELEASE_BUILD=1.'
      );
    }

    let parsed;
    try {
      parsed = new URL(trimmedApi);
    } catch {
      throw new Error(
        `Release build failed: VITE_API_BASE_URL "${trimmedApi}" is not a valid URL.`
      );
    }

    if (parsed.protocol !== 'https:') {
      throw new Error(
        'Release build failed: VITE_API_BASE_URL must use HTTPS when AUTOFY_RELEASE_BUILD=1.'
      );
    }

    if (isLocalhostHostname(parsed.hostname)) {
      throw new Error(
        'Release build failed: VITE_API_BASE_URL must not point to localhost or 127.0.0.1.'
      );
    }

    if (!trimmedGoogleId) {
      throw new Error(
        'Release build failed: VITE_GOOGLE_CLIENT_ID is required when AUTOFY_RELEASE_BUILD=1.'
      );
    }

    return {
      apiBaseUrl: trimmedApi,
      apiOrigin: parsed.origin,
      hostPermission: `${parsed.origin}/*`,
      googleClientId: trimmedGoogleId,
      releaseMode: true,
    };
  }

  const devCandidate = trimmedApi || DEFAULT_DEV_API_BASE_URL;
  let parsedDev;
  try {
    parsedDev = new URL(devCandidate);
  } catch {
    throw new Error(`Invalid VITE_API_BASE_URL "${devCandidate}".`);
  }
  if (parsedDev.protocol !== 'http:' && parsedDev.protocol !== 'https:') {
    throw new Error('VITE_API_BASE_URL must use http: or https:.');
  }

  return {
    apiBaseUrl: devCandidate,
    apiOrigin: parsedDev.origin,
    hostPermission: `${parsedDev.origin}/*`,
    googleClientId: trimmedGoogleId,
    releaseMode: false,
  };
}

/**
 * Generates an output manifest copy with host_permissions strictly derived from
 * the validated API origin. Never mutates baseManifest or adds extra permissions.
 */
export function buildManifestForConfig(baseManifest, config) {
  if (!baseManifest || typeof baseManifest !== 'object') {
    throw new Error('Invalid base manifest.');
  }
  if (!config?.hostPermission) {
    throw new Error('Validated hostPermission is required to generate manifest.');
  }

  return {
    ...baseManifest,
    host_permissions: [config.hostPermission],
  };
}

/**
 * Scans release build artifacts to ensure no localhost/loopback URL ever leaks
 * into a production Chrome extension bundle or manifest.
 */
export function assertNoLocalhostInReleaseArtifacts(artifacts = []) {
  for (const artifact of artifacts) {
    const content = String(artifact?.content || '');
    const match = content.match(LOCALHOST_URL_REGEX);
    if (match) {
      throw new Error(
        `Release build failed: disallowed localhost URL "${match[0]}" found in ${artifact.name || 'build artifact'}.`
      );
    }
  }
  return true;
}
