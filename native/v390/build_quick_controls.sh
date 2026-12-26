#!/bin/sh
# Compile isolated Java controls into Smali using locally installed authorized Android build tools.
set -eu
: "${ANDROID_JAR:?set path to Android SDK platform android.jar}"
: "${BUILD_TOOLS:?set path to Android SDK build-tools directory}"
: "${ECJ_JAR:?set path to Eclipse Java compiler jar}"
: "${APKTOOL_JAR:?set path to official Apktool jar}"
: "${MANIFEST_APK:?set path to prior authorized APK for dummy manifest}"
: "${OUT_DIR:?set private output work directory}"
mkdir -p "$OUT_DIR/classes" "$OUT_DIR/dex"
java -jar "$ECJ_JAR" -1.8 -bootclasspath "$ANDROID_JAR:$BUILD_TOOLS/core-lambda-stubs.jar" -d "$OUT_DIR/classes" "$(dirname "$0")/SPQuickControls.java"
"$BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --min-api 24 --output "$OUT_DIR/dex" $(find "$OUT_DIR/classes" -name '*.class')
python - "$MANIFEST_APK" "$OUT_DIR" <<'PY'
import sys,zipfile,pathlib
p=pathlib.Path(sys.argv[2])
with zipfile.ZipFile(sys.argv[1]) as a,zipfile.ZipFile(p/'quickcontrols.apk','w') as z:
 z.writestr('AndroidManifest.xml',a.read('AndroidManifest.xml'));z.writestr('classes.dex',(p/'dex/classes.dex').read_bytes())
PY
java -jar "$APKTOOL_JAR" d -r -f "$OUT_DIR/quickcontrols.apk" -o "$OUT_DIR/quickcontrols-smali"
