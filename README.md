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
