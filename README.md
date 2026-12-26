# Snuggle Play

Android rebranding overlay derived from the public [smartworldarafath/Netmirror](https://github.com/smartworldarafath/Netmirror) repository at commit `2b4b90ba4e356982e659415f642c07bc7deb71ab`. This repository contains the authored rebranding script rather than claiming ownership of upstream decompiled code. Original notices, the upstream AGPL-3.0 license, and other third-party rights must be respected. Snuggle Play is not affiliated with NetMirror or any media service.

## Rebrand

- Android app ID: `com.prasanna.snuggleplay` (distinct from `app.netmirror.nmv2`).
- Launcher label: Snuggle Play.
- Separate file provider and initialization authorities, and signature permission.
- New original launcher and embedded app icon artwork; selected displayed branding and client release URLs updated.
- Existing UI layout retained. No media service, playback or access-control changes made by this overlay. Use only authorized content and sources.

## Build provenance

The test APK was built with Apktool 3.0.3, Android build tools 35.0.1 and Java 21, using Python 3 and Pillow 13.0.0 for the overlay. The build inherited upstream version 3.8.6-beta.2, code 386; Android 7+ and target SDK 35; four Android ABIs. APK signature schemes v2 and v3 and zip alignment were verified. No physical-device run has been performed.

For a reproducible authorized source checkout, use the upstream commit identified above, retain its license and run `python rebrand.py /path/to/checkout` before compiling with Apktool. Use a privately maintained signing key for APK alignment/signing and subsequent releases. Never commit a keystore or password.

## Source and rights

The upstream repository is expressly marked AGPL-3.0, but it also contains decompiled third-party components. Its license does not independently establish permission to redistribute those components. Review the original component licenses before public binary redistribution. The overlay is provided under AGPL-3.0, with the upstream license linked [here](https://github.com/smartworldarafath/Netmirror/blob/2b4b90ba4e356982e659415f642c07bc7deb71ab/LICENSE).

## UI update 3.8.7 (code 387)

Apply the original rebrand overlay to a clean, authorized checkout of the pinned upstream commit, then run `overhaul.py`, `visual_guard.py`, and `finalize_ui.py` in that order. `snuggle-mark.base64` contains the owner-supplied symbol-only logo; the font in the upstream package matches the Snuggle Musix DotGothic16 font (SHA-256 3ad9af88726d42b40f7f365f0dcac785af73cf20ea6f1d5b44e57cc21150b8f1). OFL notice is under fonts/.

- Branding, About/social links, footer and profile removal, search panel, centered search, scrolling dock, provider selection UI. Provider selection requires explicit authorized catalog connections, and unavailable options are labeled rather than fabricated.
- Material You native system-derived palette with older Android fallback, and Nothing-theme styling based on the Snuggle Musix reference. Glass styling approximates the visual treatment; it is not the native AGSL refraction engine.
- Bounded catalog transition mask to mitigate old UI flashes; device verification required.
- Group Enjoy replaces the old visible beta setup entry but is not marked live: `group-enjoy/` contains the tested, local two-client room-service prototype. Production deployment and authorized Android player integration remain pending.

Validation: offline DOM fixture passed, room-service two-client test passed, Android APK compiled and signature verified with the same certificate as the previous app. Physical-device startup, UI appearance, provider connections and live group playback have not been verified. The signed test artifact is supplied privately to the owner; no public binary release.

## Snuggle Play 1.0 presentation revision

After applying the prior rebranding and UI overlays to the authorized upstream checkout, run `revision1.py`. Use Apktool **force build (`-f`)** after changing version metadata, because incremental resource compilation can retain the old package version. Android version code remains monotonic (388 for 1.0) and the application ID remains com.prasanna.snuggleplay. Preserve the same private signing key for updates.

The revision removes the old provider drawer and relocates existing, actual catalog controls into a horizontal strip, retaining their normal handlers. Five labels are shown; absent integrations are explicitly identified as not connected. No new NetMirror.ltd service, unauthorized media integration or streaming endpoint was added. Other changes: header Settings, four-item navigation, real sliding indicator and swipe, separate Search in glass mode, glass-only compact Home/Search, standard Material/Nothing navigation, cleaned footer with Prasanna links, responsive genre tiles including Kollywood and All OTT search toggle, and short original S-mark launch animation.

The optical lens uses size-aware SVG displacement maps with separate main and Search surfaces. Actual Chromium 159 synthetic pixel test passed: 3360/8120 edge pixels changed and 0/5320 center pixels changed against a scale-zero control. DOM fixture, four-tab screenshot layout, theme and splash completion tests passed. This is browser-rendered evidence, not verification on the user's Android WebView. Existing Group Enjoy prototype remains undeployed.

## Snuggle Play 1.0 build 389

Apply revision1, compile the native Quick Controls helper with `native/build_quick_controls.sh`, and run `python revision2.py /path/to/checkout --native-smali-dir /path/to/quickcontrols-smali/smali`. Force rebuild the APK and sign with the same private key. The package remains com.prasanna.snuggleplay and the version name remains 1.0.

All three themes now use floating navigation with only the active label; Material You is the fresh-install theme, and only Liquid Glass has optical effects and icon-only compact docking. Existing provider controls are proxied with 26px logos and selected provider and actual related categories first. Original provider page contents and access controls are preserved. The Search back control and switch styling, browsing scroll, splash branding and native Quick Controls have been updated. A remote PHP warning is presented as a catalog error; the upstream server has not been repaired. ZEE5 and SonyLIV remain unconnected where no existing authorized integration is available.

Both Chromium fixtures passed, native Java/DEX compilation and forced Android APK build succeeded, and APK v2/v3 signing, package name, versionName and versionCode were verified. Physical Android device behavior and live catalog data are not verified.

## Snuggle Play 1.0 build 390

Apply revision2 to the authorized source, compile native controls using `native/v390/build_quick_controls.sh`, then run `python revision3.py /path/to/checkout --native-smali-dir /path/to/quickcontrols-smali/smali`. Force build and sign with the original private key. Version code 390, name 1.0, same package and signing certificate.

The provider rail is placed below the fixed header, with exact obsolete promotional sections and generic header categories suppressed while their handlers remain mounted. The dock has compact icon-only navigation, revised drag hit testing, and stronger optical edge treatment; the search overlay uses one scrolling surface and a single search glyph. Native quick controls are redesigned and a focused lower-right React gear detection suppresses the old ball. Player fullscreen layout is landscape-only; exit pauses media, closes to details, and leaves Resume rather than a detail-page Pause button. Existing media sources, access controls, and endpoints are unchanged. No media fetched for tests.

Chromium provider and search/navigation regressions, mocked player UI state regression, Java/DEX compile, APK forced build, and APK signature/metadata all passed. Physical device and Android WebView-specific optical effect/legacy gear suppression remain unverified.

## Snuggle Play 1.0 build 391

Apply revision3, compile the isolated local optical dock with `native/v391/build_glass_dock.sh`, and apply `python revision4.py /path/to/checkout --native-smali-dir /path/to/glassdock-smali/smali`. Force rebuild resources and preserve the same private signing key. Package/name unchanged; build code 391.

The provider rail is separate from the carousel, directly beneath the header. Obsolete categories/promotional rows are masked without removing original handlers. Related categories are discovered from existing controls. Visual switch delays are shorter; upstream response time is unchanged. Touch gestures use the original routing handlers; icons and active labels are white.

Native optical rendering samples only the local browse WebView crop in memory, refracts the edge pixels, and draws white icons; it disables when entering the player or a secure window and falls back when sampling is unusable. No screenshots are written or shared. The optical test verified 6,585 displaced edge pixels versus a zero-displacement control, and unchanged center/outside pixels. Mobile touch, provider regression, native geometry handshake, player opt-out, Android build and signing passed. Device-specific sampling and live catalog behavior remain unverified.


## Snuggle Play 1.0 build 392

After revision4 compile `native/v392/build_glass_dock.sh` and apply `revision5.py` to the authorized checkout. Force rebuild and preserve private signing key. Version code 392, version name 1.0.

Visual corrections: nested and image-only legacy promo strips and generic buttons, marketing banner (not legal notices), Hotstar-related controls grouped when existing actionable catalog controls are found, local loading decoration, scroll-correct native optical sampler with commit synchronization, modest localized curvature, neutral tint and white icons. No endpoints, media access, playback sources or third-party player watermarks changed. Browser fixtures, native Android compile, synthetic displacement/scroll raster test, APK compile and signature verified. Actual device UI and live remote loading overlays not verified.


## Snuggle Play 1.0 build 393 — integrated visual test candidate

Apply revision5, compile `native/v393/build_glass_dock.sh`, then apply `revision6.py` and force rebuild. Application ID, version name and private signing identity retained, version code 393.

One fixed presentation header/rail replaces scroll-dependent position logic; existing provider controls are relocated visually without altering source access or routes. Legacy promotional row and exact marketing banners are masked while legal notices remain. Search fills the viewport with working original tab navigation and one active label. The native optical dock retains valid frames across scroll and heartbeat changes, uses one compositor path and smoothly settles to a stable fallback only after prolonged sampling failure. The local About diagnostic snapshots allowlisted UI geometry, counts and fixed collection flags before opening the dialog; it contains no URLs, content titles, cookies or account data, is copied only by user action, and never sends network requests.

Full assembled app-script regression with network disabled and synthetic catalog markup passed at 360x800, 390x844 and 412x915. Final packaged enhancer matches the locally tested bytes. Native Java six-second frame-state and raster tests, browser scroll/heartbeat and safety guards, Android compile and APK v2/v3 signature passed. The physical Android device, actual live server markup and availability of every requested related catalog remain unverified; no new streaming integrations added.
