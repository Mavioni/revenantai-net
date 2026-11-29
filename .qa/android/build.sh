set -euxo pipefail
mkdir -p /tmp/revqa/{res,assets/images,classes,dex}
BT=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
JAR="$ANDROID_HOME/platforms/android-35/android.jar"
if [[ ! -f "$JAR" ]]; then JAR=$(find "$ANDROID_HOME/platforms" -name android.jar | sort -V | tail -1); fi
cp index.html site.js site.css *.svg /tmp/revqa/assets/
cp images/*.jpg /tmp/revqa/assets/images/
cp .qa/android/probe.js /tmp/revqa/assets/
cd /tmp/revqa
"$BT/aapt" package -f -M "$GITHUB_WORKSPACE/.qa/android/AndroidManifest.xml" -A assets -I "$JAR" -F unsigned.apk
javac -source 8 -target 8 -classpath "$JAR" -d classes "$GITHUB_WORKSPACE/.qa/android/Main.java"
jar cf classes.jar -C classes .
"$BT/d8" --min-api 28 --lib "$JAR" --output dex classes.jar
(cd dex && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f 4 unsigned.apk aligned.apk
keytool -genkeypair -keystore qa.jks -storepass ephemeral -keypass ephemeral -alias qa -keyalg RSA -dname CN=ephemeral -validity 1
"$BT/apksigner" sign --ks qa.jks --ks-pass pass:ephemeral --key-pass pass:ephemeral --out qa.apk aligned.apk
