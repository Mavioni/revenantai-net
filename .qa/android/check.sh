set -euo pipefail
adb shell getprop ro.build.version.release
adb shell getprop ro.product.model
adb shell dumpsys webviewupdate | head -30
adb install -r /tmp/revqa/qa.apk
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell input keyevent 82
adb shell svc power stayon true
adb shell settings put system screen_off_timeout 1800000
adb shell dumpsys power | grep -E 'Wakefulness=|Display Power:' || true
adb shell settings put global animator_duration_scale 1
adb logcat -c
adb shell am start -W net.revenantai.qa/.Main
trap 'adb logcat -d -s MotionQA:I AndroidRuntime:E' EXIT
tapped=0
for i in $(seq 1 100); do
  lines=$(adb logcat -d -s MotionQA:I)
  if [[ "$lines" == *"PASS Android"* ]]; then exit 0; fi
  if [[ "$lines" == *"FAIL "* ]]; then exit 1; fi
  if [[ "$tapped" == 0 && "$lines" =~ TAP[[:space:]]([0-9]+)[[:space:]]([0-9]+) ]]; then
    adb shell input tap "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]}"
    tapped=1
  fi
  sleep 1
done
exit 1
