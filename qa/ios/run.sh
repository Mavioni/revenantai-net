#!/bin/bash
set -euo pipefail
xcodebuild -version
xcrun simctl list devices available --json > /tmp/ios-device-list.json
eval "$(python3 - <<'PY'
import json,re,shlex
groups=json.load(open('/tmp/ios-device-list.json'))['devices']
available=[(tuple(map(int,re.findall(r'\d+',r.split('iOS-')[-1]))),d.get('name',''),d['udid'],r) for r,devices in groups.items() if 'iOS-' in r for d in devices if d.get('isAvailable') and 'iPhone' in d.get('name','')]
if not available: raise RuntimeError('No iPhone simulator installed')
v,n,u,r=max(available,key=lambda item:(item[0],'Pro' in item[1],item[1]))
print("UDID="+shlex.quote(u))
print("MODEL="+shlex.quote(n))
print("RUNTIME="+shlex.quote(r))
PY
)"
echo "$MODEL on $RUNTIME"
xcrun simctl boot "$UDID" || true
xcrun simctl bootstatus "$UDID" -b
DIR="$RUNNER_TEMP/MotionTest.app"
mkdir -p "$DIR/site"
cp index.html site.css site.js mark.svg "$DIR/site/"
cp -R images "$DIR/site/"
cp qa/ios/test.js "$DIR/"
cat > "$DIR/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>net.revenantai.qa.motion</string>
<key>CFBundleName</key><string>MotionTest</string>
<key>CFBundleExecutable</key><string>MotionTest</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.0</string>
<key>CFBundleVersion</key><string>1</string>
<key>MinimumOSVersion</key><string>16.0</string>
<key>CFBundleSupportedPlatforms</key><array><string>iPhoneSimulator</string></array>
<key>UIDeviceFamily</key><array><integer>1</integer></array>
<key>UILaunchScreen</key><dict/>
</dict></plist>
PLIST
ARCH="$(uname -m)"
xcrun --sdk iphonesimulator clang -fobjc-arc -target "${ARCH}-apple-ios16.0-simulator" -Wno-incompatible-pointer-types -isysroot "$(xcrun --sdk iphonesimulator --show-sdk-path)" qa/ios/main.m -framework UIKit -framework WebKit -framework Foundation -o "$DIR/MotionTest"
codesign --force --sign - "$DIR"
xcrun simctl install "$UDID" "$DIR"
xcrun simctl launch "$UDID" net.revenantai.qa.motion
CONTAINER="$(xcrun simctl get_app_container "$UDID" net.revenantai.qa.motion data)"
for i in $(seq 1 50); do if test -f "$CONTAINER/Documents/result.json"; then break; fi; sleep 2; done
test -f "$CONTAINER/Documents/result.json"
cp "$CONTAINER/Documents/result.json" "$RUNNER_TEMP/result.json"
cat "$RUNNER_TEMP/result.json"
python3 -c 'import json,sys; sys.exit(0 if json.load(open(sys.argv[1]))["ok"] else 1)' "$RUNNER_TEMP/result.json"
