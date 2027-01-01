export const DEFAULT_GITHUB_OWNER = 'manti1206';
export const DEFAULT_GITHUB_REPO = 'The-System';
export const DEFAULT_UPDATE_TIMEOUT_MS = 8000;

export interface SemverVersion {
  major: number;
  minor: number;
  patch: number;
  build?: number;
}

export interface GitHubReleaseAsset {
  name?: unknown;
  browser_download_url?: unknown;
  content_type?: unknown;
}

export interface GitHubReleaseResponse {
  tag_name?: unknown;
  name?: unknown;
  body?: unknown;
  html_url?: unknown;
  published_at?: unknown;
  assets?: unknown;
}

export type FetchLike = (
  input: string,
  init?: RequestInit,
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

export interface UpdateCheckOptions {
  currentVersion: string;
  currentBuild?: number;
  owner?: string;
  repo?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  fetchFn?: FetchLike;
}

export type UpdateErrorReason =
  | 'timeout'
  | 'aborted'
  | 'http'
  | 'invalid-response'
  | 'network';

export type UpdateKind = 'major' | 'minor' | 'patch' | 'build';

export type UpdateCheckResult =
  | {
      status: 'update-available';
      currentVersion: string;
      latestVersion: string;
      releaseName: string;
      releaseNotes: string;
      releaseUrl: string;
      apkUrl: string | null;
      publishedAt: string | null;
    }
  | {
      status: 'up-to-date';
      currentVersion: string;
      latestVersion: string;
      releaseUrl: string | null;
    }
  | {
      status: 'error';
      reason: UpdateErrorReason;
      message: string;
      statusCode?: number;
    };

const SEMVER_PATTERN =
  /^v?(\d+)\.(\d+)\.(\d+)(?:-(?:b|build\.?)(\d+)|\+(\d+))?$/i;

export function parseSemver(raw: string): SemverVersion | null {
  const trimmed = raw.trim();
  const match = SEMVER_PATTERN.exec(trimmed);
  if (!match) return null;

  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);
  const buildRaw = match[4] ?? match[5];

  if (
    !Number.isInteger(major) ||
    !Number.isInteger(minor) ||
    !Number.isInteger(patch)
  ) {
    return null;
  }

  if (buildRaw !== undefined) {
    const build = Number(buildRaw);
    if (!Number.isInteger(build)) return null;
    return { major, minor, patch, build };
  }

  return { major, minor, patch };
}

export function compareVersions(
  a: string,
  b: string,
  options?: { compareBuild?: boolean },
): -1 | 0 | 1 | null {
  const parsedA = parseSemver(a);
  const parsedB = parseSemver(b);
  if (!parsedA || !parsedB) return null;

  if (parsedA.major !== parsedB.major) {
    return parsedA.major > parsedB.major ? 1 : -1;
  }
  if (parsedA.minor !== parsedB.minor) {
    return parsedA.minor > parsedB.minor ? 1 : -1;
  }
  if (parsedA.patch !== parsedB.patch) {
    return parsedA.patch > parsedB.patch ? 1 : -1;
  }

  if (options?.compareBuild) {
    const buildA = parsedA.build ?? 0;
    const buildB = parsedB.build ?? 0;
    if (buildA !== buildB) {
      return buildA > buildB ? 1 : -1;
    }
  }

  return 0;
}

export function isNewerVersion(
  currentVersion: string,
  latestVersion: string,
  currentBuild?: number,
): boolean {
  const current = parseSemver(currentVersion);
  const latest = parseSemver(latestVersion);
  if (!current || !latest) return false;

  const baseCompare = compareVersions(latestVersion, currentVersion, {
    compareBuild: false,
  });
  if (baseCompare === null) return false;
  if (baseCompare > 0) return true;
  if (baseCompare < 0) return false;

  if (latest.build !== undefined) {
    const effectiveCurrentBuild = currentBuild ?? current.build;
    if (effectiveCurrentBuild !== undefined) {
      return latest.build > effectiveCurrentBuild;
    }
  }

  return false;
}

export function classifyUpdateKind(
  currentVersion: string,
  latestVersion: string,
  currentBuild?: number,
): UpdateKind | null {
  if (!isNewerVersion(currentVersion, latestVersion, currentBuild)) {
    return null;
  }
  const current = parseSemver(currentVersion);
  const latest = parseSemver(latestVersion);
  if (!current || !latest) return null;

  if (latest.major > current.major) return 'major';
  if (latest.minor > current.minor) return 'minor';
  if (latest.patch > current.patch) return 'patch';
  return 'build';
}

export function computeDownloadProgress(
  bytesWritten: number,
  totalBytesExpected: number,
): number {
  if (
    !Number.isFinite(bytesWritten) ||
    !Number.isFinite(totalBytesExpected) ||
    totalBytesExpected <= 0 ||
    bytesWritten <= 0
  ) {
    return 0;
  }
  return Math.round(Math.min(1, bytesWritten / totalBytesExpected) * 1000) / 1000;
}

export function formatBytesToMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.0 MB';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function findApkAssetUrl(
  assets: readonly GitHubReleaseAsset[] | undefined,
): string | null {
  if (!Array.isArray(assets)) return null;

  for (const asset of assets) {
    if (!asset || typeof asset !== 'object') continue;
    const name = typeof asset.name === 'string' ? asset.name : '';
    const url =
      typeof asset.browser_download_url === 'string'
        ? asset.browser_download_url
        : '';
    const contentType =
      typeof asset.content_type === 'string' ? asset.content_type : '';

    const isApk =
      name.toLowerCase().endsWith('.apk') ||
      contentType === 'application/vnd.android.package-archive';

    if (isApk && url.length > 0) {
      return url;
    }
  }

  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function checkForAppUpdate(
  options: UpdateCheckOptions,
): Promise<UpdateCheckResult> {
  const owner = options.owner ?? DEFAULT_GITHUB_OWNER;
  const repo = options.repo ?? DEFAULT_GITHUB_REPO;
  const timeoutMs = options.timeoutMs ?? DEFAULT_UPDATE_TIMEOUT_MS;
  const fetchFn: FetchLike | undefined = options.fetchFn ?? globalThis.fetch;

  if (!fetchFn) {
    return {
      status: 'error',
      reason: 'network',
      message: 'No fetch implementation available.',
    };
  }

  if (options.signal?.aborted) {
    return {
      status: 'error',
      reason: 'aborted',
      message: 'Update check was aborted before starting.',
    };
  }

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort();
  };

  if (options.signal) {
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, Math.max(1, timeoutMs));

  const endpoint = `https://api.github.com/repos/${encodeURIComponent(
    owner,
  )}/${encodeURIComponent(repo)}/releases/latest`;

  try {
    const response = await fetchFn(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return {
        status: 'error',
        reason: 'http',
        statusCode: response.status,
        message: `GitHub Releases request failed with status ${response.status}.`,
      };
    }

    const payload: unknown = await response.json();
    if (!isRecord(payload) || typeof payload.tag_name !== 'string') {
      return {
        status: 'error',
        reason: 'invalid-response',
        message: 'GitHub Releases response is missing tag_name.',
      };
    }

    const tagName = payload.tag_name.trim();
    if (!parseSemver(tagName)) {
      return {
        status: 'error',
        reason: 'invalid-response',
        message: `Release tag "${tagName}" is not a valid semver version.`,
      };
    }

    const releaseUrl =
      typeof payload.html_url === 'string' ? payload.html_url : null;

    if (
      !isNewerVersion(options.currentVersion, tagName, options.currentBuild)
    ) {
      return {
        status: 'up-to-date',
        currentVersion: options.currentVersion,
        latestVersion: tagName,
        releaseUrl,
      };
    }

    const assets = Array.isArray(payload.assets)
      ? (payload.assets as GitHubReleaseAsset[])
      : undefined;

    return {
      status: 'update-available',
      currentVersion: options.currentVersion,
      latestVersion: tagName,
      releaseName:
        typeof payload.name === 'string' && payload.name.trim().length > 0
          ? payload.name.trim()
          : tagName,
      releaseNotes: typeof payload.body === 'string' ? payload.body : '',
      releaseUrl:
        releaseUrl ??
        `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(
          repo,
        )}/releases/latest`,
      apkUrl: findApkAssetUrl(assets),
      publishedAt:
        typeof payload.published_at === 'string' ? payload.published_at : null,
    };
  } catch (error) {
    if (timedOut) {
      return {
        status: 'error',
        reason: 'timeout',
        message: `Update check timed out after ${timeoutMs}ms.`,
      };
    }

    if (
      options.signal?.aborted ||
      (error instanceof Error && error.name === 'AbortError')
    ) {
      return {
        status: 'error',
        reason: 'aborted',
        message: 'Update check was aborted.',
      };
    }

    return {
      status: 'error',
      reason: 'network',
      message:
        error instanceof Error ? error.message : 'Network error checking updates.',
    };
  } finally {
    clearTimeout(timer);
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}
