# ASCEND V3.1 · Local launch preview

Run node server.cjs from the extracted folder, then visit http://127.0.0.1:4511/. No npm dependencies. The server binds to loopback. Set SITE_URL when hosting behind a proxy to generate absolute canonical, social image and sitemap links.

This site is separate from the Android app. No APK is bundled. Both download buttons and the QR use GitHub release v0.12.0 by default. After initial render the site requests public metadata from GitHub for UserAsAdmin101/ASCEND. A matching stable release with the expected APK asset updates all three links. If the API or QR library is unavailable the bundled release remains usable. The installation screenshots show the Android 14 Downloads and source-permission screens from a separate test emulator.

The WebGL relief and fog load progressively with a static photographic fallback. The film is rendered in the browser. AI-generated photography, fictional app records and the original screen captures come from the earlier isolated launch previews. Music and illustrative pitch exercises use Web Audio. The pitch exercise uses a frequency slider and never accesses a microphone. Demo missions, XP, virtual altitude and savings projections reset on reload. Only motion and intro preferences are stored locally. Use a fresh browser profile to replay the intro.

Font, QR and Three.js licenses are in assets. For future release updates keep the fallback APK version, size, image and link consistent.

Verified in Chrome across ten viewport sizes, including portrait and landscape, with throttled loading, keyboard and touch tests. Android 14 emulator WebView smoke test covered the hero, navigation and tour playback. Physical devices and Safari were not tested.

Production marketing site: https://ascend-nu-ashy.vercel.app/ (Vercel). Android and the prior browser app are deployed independently.
