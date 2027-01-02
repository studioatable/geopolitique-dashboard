#!/bin/bash
# Construit l'APK signé. Outils : paquets Ubuntu aapt, apksigner, zipalign, dalvik-exchange, libandroid-23-java, JDK.
# La clé est lue hors du dépôt : KEYSTORE (fichier) et KEYSTORE_PASS_FILE (fichier contenant le mot de passe).
set -euo pipefail
cd "$(dirname "$0")"; B=build; JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
: "${KEYSTORE:?indique le fichier de clé}" "${KEYSTORE_PASS_FILE:?indique le fichier du mot de passe}"
rm -rf "$B"; mkdir -p "$B/stubs" "$B/classes" "$B/assets"
cp -r ../www "$B/assets/www"
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -d "$B/stubs" $(find stubs -name '*.java') 2>/dev/null
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$JAR" -cp "$B/stubs" -d "$B/classes" $(find src -name '*.java')
aapt package -f -M AndroidManifest.xml -S res -A "$B/assets" -I "$JAR" -F "$B/a.apk"
(cd "$B" && dalvik-exchange --dex --min-sdk-version=26 --output=classes.dex classes && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 "$B/a.apk" "$B/b.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass "file:$KEYSTORE_PASS_FILE" --min-sdk-version 26 --out "$B/tribus-en-pagaille.apk" "$B/b.apk"
apksigner verify --min-sdk-version 26 --print-certs "$B/tribus-en-pagaille.apk" | head -2
echo "Permissions :"; aapt dump permissions "$B/tribus-en-pagaille.apk"; ls -l "$B/tribus-en-pagaille.apk"
