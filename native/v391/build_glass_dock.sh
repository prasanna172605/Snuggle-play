#!/bin/sh
set -eu
: "${ANDROID_JAR:?}" "${BUILD_TOOLS:?}" "${ECJ_JAR:?}" "${APKTOOL_JAR:?}" "${MANIFEST_APK:?}" "${OUT_DIR:?}"
mkdir -p "$OUT_DIR/classes" "$OUT_DIR/dex"
java -jar "$ECJ_JAR" -1.8 -bootclasspath "$ANDROID_JAR:$BUILD_TOOLS/core-lambda-stubs.jar" -d "$OUT_DIR/classes" "$(dirname "$0")/SPGlassDock.java" "$(dirname "$0")/GlassOptics.java"
"$BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --min-api 24 --output "$OUT_DIR/dex" $(find "$OUT_DIR/classes" -name '*.class')
python - "$MANIFEST_APK" "$OUT_DIR" <<'PY'
import sys,zipfile,pathlib
p=pathlib.Path(sys.argv[2])
with zipfile.ZipFile(sys.argv[1]) as a,zipfile.ZipFile(p/'glassdock.apk','w') as z:
 z.writestr('AndroidManifest.xml',a.read('AndroidManifest.xml'));z.writestr('classes.dex',(p/'dex/classes.dex').read_bytes())
PY
java -jar "$APKTOOL_JAR" d -r -f "$OUT_DIR/glassdock.apk" -o "$OUT_DIR/glassdock-smali"
