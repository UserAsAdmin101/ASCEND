/**
 * Plan task A26. A WebView has no download manager, so the `<a download>` trick
 * that saves a backup in the browser does nothing inside the Android app. There
 * the file is written to the app's cache — the only directory the Share plugin
 * can hand out by default — and the system share sheet passes it to Files, Drive
 * or whatever the user picks. The cache copy is disposable: the point is the
 * shared file, not keeping it inside the app.
 */
export async function shareBackupFile(fileName: string, json: string): Promise<void> {
  const { Directory, Encoding, Filesystem } = await import('@capacitor/filesystem')
  const { Share } = await import('@capacitor/share')

  const { uri } = await Filesystem.writeFile({
    path: `ascend/${fileName}`,
    data: json,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
    recursive: true,
  })

  await Share.share({
    title: fileName,
    text: 'ASCEND backup',
    files: [uri],
    dialogTitle: 'Save or send this backup',
  })
}
