import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  checkForAppUpdate,
  classifyUpdateKind,
  computeDownloadProgress,
  formatBytesToMb,
  isNewerVersion,
  parseSemver,
  type FetchLike,
} from '../src/lib/updater';

describe('parseSemver and isNewerVersion', () => {
  it('parses standard semver, v-prefix, and build suffixes', () => {
    assert.deepEqual(parseSemver('0.1.0'), { major: 0, minor: 1, patch: 0 });
    assert.deepEqual(parseSemver('v1.2.3'), { major: 1, minor: 2, patch: 3 });
    assert.deepEqual(parseSemver('v0.1.0-b12'), {
      major: 0,
      minor: 1,
      patch: 0,
      build: 12,
    });
    assert.deepEqual(parseSemver('0.2.0+7'), {
      major: 0,
      minor: 2,
      patch: 0,
      build: 7,
    });
    assert.equal(parseSemver('latest'), null);
    assert.equal(parseSemver('1.2'), null);
  });

  it('compares semantic versions and optional build numbers', () => {
    assert.equal(isNewerVersion('0.1.0', 'v0.1.1'), true);
    assert.equal(isNewerVersion('0.1.0', 'v0.2.0'), true);
    assert.equal(isNewerVersion('0.2.0', 'v0.1.9'), false);
    assert.equal(isNewerVersion('0.1.0', 'v0.1.0'), false);
    assert.equal(isNewerVersion('0.1.0', 'v0.1.0-b5', 4), true);
    assert.equal(isNewerVersion('0.1.0', 'v0.1.0-b4', 4), false);
    assert.equal(isNewerVersion('0.1.0-b2', 'v0.1.0-b3'), true);
    assert.equal(isNewerVersion('0.1.0', 'not-a-version'), false);
  });

  it('classifies update kind and formats download progress', () => {
    assert.equal(classifyUpdateKind('0.2.0', 'v1.0.0'), 'major');
    assert.equal(classifyUpdateKind('0.2.0', 'v0.3.0'), 'minor');
    assert.equal(classifyUpdateKind('0.2.0', 'v0.2.1'), 'patch');
    assert.equal(classifyUpdateKind('0.2.0', 'v0.2.0-b12', 10), 'build');
    assert.equal(classifyUpdateKind('0.2.0', 'v0.2.0-b10', 10), null);

    assert.equal(computeDownloadProgress(0, 100), 0);
    assert.equal(computeDownloadProgress(50, 0), 0);
    assert.equal(computeDownloadProgress(50, 100), 0.5);
    assert.equal(computeDownloadProgress(150, 100), 1);

    assert.equal(formatBytesToMb(0), '0.0 MB');
    assert.equal(formatBytesToMb(5 * 1024 * 1024), '5.0 MB');
    assert.equal(formatBytesToMb(12.4 * 1024 * 1024), '12.4 MB');
  });
});

describe('checkForAppUpdate', () => {
  it('returns update-available with APK download URL when a newer release exists', async () => {
    const fetchFn: FetchLike = async (url) => {
      assert.equal(
        url,
        'https://api.github.com/repos/manti1206/The-System/releases/latest',
      );
      return {
        ok: true,
        status: 200,
        json: async () => ({
          tag_name: 'v0.2.0-b10',
          name: 'The System v0.2.0 (Build 10)',
          body: 'Initial Phase 2 release',
          html_url: 'https://github.com/manti1206/The-System/releases/tag/v0.2.0-b10',
          published_at: '2026-12-30T19:00:00Z',
          assets: [
            {
              name: 'checksums.txt',
              browser_download_url: 'https://example.com/checksums.txt',
              content_type: 'text/plain',
            },
            {
              name: 'The-System-v0.2.0-b10.apk',
              browser_download_url: 'https://example.com/The-System-v0.2.0-b10.apk',
              content_type: 'application/vnd.android.package-archive',
            },
          ],
        }),
      };
    };

    const result = await checkForAppUpdate({
      currentVersion: '0.1.0',
      currentBuild: 1,
      fetchFn,
    });

    assert.equal(result.status, 'update-available');
    if (result.status === 'update-available') {
      assert.equal(result.latestVersion, 'v0.2.0-b10');
      assert.equal(
        result.apkUrl,
        'https://example.com/The-System-v0.2.0-b10.apk',
      );
    }
  });

  it('returns up-to-date when release is not newer', async () => {
    const fetchFn: FetchLike = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        tag_name: 'v0.1.0-b1',
        html_url: 'https://github.com/manti1206/The-System/releases/tag/v0.1.0-b1',
      }),
    });

    const result = await checkForAppUpdate({
      currentVersion: '0.1.0',
      currentBuild: 1,
      fetchFn,
    });

    assert.equal(result.status, 'up-to-date');
  });

  it('returns http error details for non-OK responses', async () => {
    const fetchFn: FetchLike = async () => ({
      ok: false,
      status: 404,
      json: async () => ({ message: 'Not Found' }),
    });

    const result = await checkForAppUpdate({
      currentVersion: '0.1.0',
      fetchFn,
    });

    assert.equal(result.status, 'error');
    if (result.status === 'error') {
      assert.equal(result.reason, 'http');
      assert.equal(result.statusCode, 404);
    }
  });

  it('aborts and reports timeout when request exceeds timeoutMs', async () => {
    const fetchFn: FetchLike = async (_url, init) =>
      new Promise((_resolve, reject) => {
        const signal = init?.signal;
        if (!signal) {
          reject(new Error('expected AbortSignal to be passed to fetch'));
          return;
        }
        signal.addEventListener(
          'abort',
          () => {
            const abortError = new Error('The operation was aborted.');
            abortError.name = 'AbortError';
            reject(abortError);
          },
          { once: true },
        );
      });

    const result = await checkForAppUpdate({
      currentVersion: '0.1.0',
      timeoutMs: 25,
      fetchFn,
    });

    assert.equal(result.status, 'error');
    if (result.status === 'error') {
      assert.equal(result.reason, 'timeout');
    }
  });

  it('propagates external AbortController cancellation as aborted', async () => {
    const externalController = new AbortController();

    const fetchFn: FetchLike = async (_url, init) =>
      new Promise((_resolve, reject) => {
        const signal = init?.signal;
        if (!signal) {
          reject(new Error('expected AbortSignal to be passed to fetch'));
          return;
        }
        signal.addEventListener(
          'abort',
          () => {
            const abortError = new Error('Aborted externally');
            abortError.name = 'AbortError';
            reject(abortError);
          },
          { once: true },
        );
        setTimeout(() => externalController.abort(), 10);
      });

    const result = await checkForAppUpdate({
      currentVersion: '0.1.0',
      timeoutMs: 5000,
      signal: externalController.signal,
      fetchFn,
    });

    assert.equal(result.status, 'error');
    if (result.status === 'error') {
      assert.equal(result.reason, 'aborted');
    }
  });
});
