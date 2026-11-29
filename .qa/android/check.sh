set -euo pipefail
adb shell getprop ro.build.version.release
adb shell getprop ro.product.model
adb shell dumpsys webviewupdate | head -30
adb shell wm size 420x860
adb shell wm density 160
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell settings put global hide_error_dialogs 1
adb shell settings put secure anr_show_background 0
adb shell pm disable-user --user 0 com.google.android.apps.nexuslauncher || true
adb install -r /tmp/revqa/qa.apk
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell input keyevent 82
adb shell svc power stayon true
adb shell settings put system screen_off_timeout 1800000
adb shell dumpsys power | grep -E 'Wakefulness=|Display Power:' || true
adb shell settings put global animator_duration_scale 1
sleep 10
adb logcat -c
adb shell am start --display 0 -W net.revenantai.qa/.Main
adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' || true
trap 'adb logcat -d -s MotionQA:I AndroidRuntime:E' EXIT
tapped=''
for i in $(seq 1 100); do
  lines=$(adb logcat -d -s MotionQA:I)
  if [[ "$lines" == *"PASS Android"* ]]; then exit 0; fi
  if [[ "$lines" == *"FAIL "* ]]; then exit 1; fi
  tap_line=$(echo "$lines" | grep -E 'MotionQA: TAP ' | tail -1 || true)
  if [[ "$tap_line" != "$tapped" && "$tap_line" =~ TAP[[:space:]][0-9]+[[:space:]]([0-9]+)[[:space:]]([0-9]+)[[:space:]]([0-9]+) ]]; then
    adb shell input -d "${BASH_REMATCH[1]}" tap "${BASH_REMATCH[2]}" "${BASH_REMATCH[3]}"
    tapped="$tap_line"
    adb shell dumpsys window | grep -E 'mCurrentFocus|mFocusedApp' || true
  fi
  sleep 1
done
exit 1
