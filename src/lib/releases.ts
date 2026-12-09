/**
 * Where the published Android files live. The APK's file name and its tag carry
 * the version, so the site and the release are built from the same number; the
 * releases page is offered beside it as the fallback when a version has no
 * release yet.
 */
export const RELEASES_URL = 'https://github.com/UserAsAdmin101/ASCEND/releases'

export function androidApkUrl(version: string): string {
  return `${RELEASES_URL}/download/v${version}/ascend-${version}.apk`
}

export const ALL_RELEASES_URL = `${RELEASES_URL}/latest`
