/**
 * Plan task A26. A WebView has no download manager, so the `<a download>` trick
 * that saves a backup in the browser does nothing inside the Android app. There
 * the file is written to the app's cache — the only directory the Share plugin
 * can hand out by default — and the system share sheet passes it to Files, Drive
 * or whatever the user picks.
 */

/** What the app can honestly say happened to the file. */
export type ShareOutcome = 'shared' | 'unconfirmed' | 'cancelled'

/**
 * Android's chooser reports the app it handed the file to as `activityType`, and
 * an empty id when the sheet closed without one. The plugin also resolves empty
 * when the app went to the background mid-share, so an empty id means "cannot
 * tell", never "saved" (see SharePlugin.activityResult).
 */
export function readShareResult(result: { activityType?: string }): ShareOutcome {
  return result.activityType ? 'shared' : 'unconfirmed'
}

/** The plugin rejects with "Share canceled" when the user dismisses the sheet. */
export function isShareCancelled(error: unknown): boolean {
  return /cancel/i.test(error instanceof Error ? error.message : String(error))
}

export async function shareBackupFile(fileName: string, json: string): Promise<ShareOutcome> {
  const { Directory, Encoding, Filesystem } = await import('@capacitor/filesystem')
  const { Share } = await import('@capacitor/share')
  const path = `ascend/${fileName}`

  const { uri } = await Filesystem.writeFile({
    path,
    data: json,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
    recursive: true,
  })

  // Nothing was handed off, so the readable copy in the cache goes too.
  const discard = () => Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(() => {})

  try {
    const result = await Share.share({
      title: fileName,
      text: 'ASCEND backup',
      files: [uri],
      dialogTitle: 'Save or send this backup',
    })
    const outcome = readShareResult(result)
    if (outcome !== 'shared') await discard()
    return outcome
  } catch (error) {
    await discard()
    if (isShareCancelled(error)) return 'cancelled'
    throw error
  }
}
