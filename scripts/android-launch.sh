#!/usr/bin/env bash
# Exercise the compiled release with a temporary test signer, never the upload key.
set -euo pipefail
sdk="$ANDROID_HOME"
if ! command -v tesseract >/dev/null; then
  sudo apt-get update -qq
  sudo apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng
fi
export PATH="$sdk/cmdline-tools/latest/bin:$sdk/platform-tools:$sdk/emulator:$PATH"
tools=$(find "$sdk/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
keytool -genkeypair -keystore "$RUNNER_TEMP/check.p12" -alias test -storepass localtest -keypass localtest -keyalg RSA -validity 2 -dname CN=Test
"$tools/apksigner" sign --ks "$RUNNER_TEMP/check.p12" --ks-pass pass:localtest --out "$RUNNER_TEMP/check.apk" app-release-unsigned.apk
# The disposable launch runner does not compile code. Recover space for emulator images.
for dir in "$sdk"/ndk/*; do
  [[ -d "$dir" ]] || continue
  sdkmanager --uninstall "ndk;${dir##*/}" >/dev/null
done
df -h "$HOME"
image='system-images;android-33;default;x86_64'
sdkmanager "$image" 'emulator' >/dev/null
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"
avdmanager create avd -n launch -k "$image" --device pixel --path "$ANDROID_AVD_HOME/launch.avd" --force
test -s "$ANDROID_AVD_HOME/launch.avd/config.ini"
if [[ ! -s "$ANDROID_AVD_HOME/launch.ini" ]]; then
  printf 'avd.ini.encoding=UTF-8\npath=%s/launch.avd\ntarget=android-33\n' "$ANDROID_AVD_HOME" > "$ANDROID_AVD_HOME/launch.ini"
fi
sed -i '/^disk.dataPartition.size/d' "$ANDROID_AVD_HOME/launch.avd/config.ini"
echo 'disk.dataPartition.size=2048M' >> "$ANDROID_AVD_HOME/launch.avd/config.ini"
emulator -list-avds
sudo chmod 666 /dev/kvm
emulator -avd launch -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader -partition-size 2048 -memory 2048 >"$RUNNER_TEMP/boot.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for i in {1..120}; do
  kill -0 "$pid" || { tail -40 "$RUNNER_TEMP/boot.log"; exit 1; }
  if [[ $(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r') == 1 ]]; then break; fi
  sleep 2
done
adb shell input keyevent 82
adb shell svc wifi disable
adb shell svc data disable
package=com.paytin.budget
if [[ -f Penny-v3.0.1.apk ]]; then
  "$tools/apksigner" sign --ks "$RUNNER_TEMP/check.p12" --ks-pass pass:localtest --out "$RUNNER_TEMP/previous.apk" Penny-v3.0.1.apk
  adb install "$RUNNER_TEMP/previous.apk"
  adb logcat -c
  adb shell am start -W -n "$package/.MainActivity" || true
  sleep 12
  if ! adb shell pidof "$package"; then
    echo 'Previous build exited'
    adb logcat -d AndroidRuntime:E ReactNativeJS:E libc:F '*:S' | tail -80
  fi
fi
adb install -r "$RUNNER_TEMP/check.apk"
find_control() {
  adb shell rm -f /sdcard/penny-controls.xml
  adb shell uiautomator dump /sdcard/penny-controls.xml >/dev/null
  adb exec-out cat /sdcard/penny-controls.xml > "$RUNNER_TEMP/penny-controls.xml"
  python3 - "$RUNNER_TEMP/penny-controls.xml" "$1" <<'PY'
import re,sys,xml.etree.ElementTree as ET
try:
    tree=ET.parse(sys.argv[1])
except ET.ParseError:
    sys.exit(0) # UIAutomator did not reach idle. Let the caller use OCR.
for node in tree.iter("node"):
    if node.get("package")!="com.paytin.budget": continue
    desc=node.get("content-desc","")
    label=node.get("text","")
    print(desc[:50],label[:50],node.get("bounds"),file=sys.stderr)
    if sys.argv[2] in (desc,label):
        l,t,r,b=map(int,re.findall(r'\d+',node.get("bounds")))
        print((l+r)//2,(t+b)//2)
        break
PY
}
for launch in first restart; do
  adb shell am force-stop "$package"
  adb logcat -c
  adb shell am start -W -n "$package/.MainActivity"
  ready=false
  for i in {1..6}; do
    sleep 4
    adb shell pidof "$package" >/dev/null || break
    adb exec-out screencap -p > "$RUNNER_TEMP/$launch.png"
    tesseract "$RUNNER_TEMP/$launch.png" stdout --psm 11 2>/dev/null > "$RUNNER_TEMP/welcome.txt"
    cat "$RUNNER_TEMP/welcome.txt"
    if [[ -n "$(find_control 'Try demo')" ]] || grep -Eiq 'Continue as guest|Try demo|Sign up|before.*payday|until.*payday|next payday|Sign in' "$RUNNER_TEMP/welcome.txt"; then
      ready=true
      break
    fi
  done
  sleep 4
  if ! $ready || ! adb shell pidof "$package"; then
    adb logcat -d -t 1200 AndroidRuntime:E ReactNativeJS:E libc:F '*:S' | tail -100
    exit 1
  fi
  echo "Passed offline Android launch: $launch"
done

# The welcome artwork is now the long-press shortcut into the offline demo.
read -r x y <<< "$(find_control 'Try demo')"
test -n "$x"
adb shell input swipe "$x" "$y" "$x" "$y" 1200
sleep 7
# Verify the new first-visit overlay and dismiss it before interacting with Home.
skip="$(find_control 'Skip tour')"
if [[ -z "$skip" ]]; then
  adb exec-out screencap -p > "$RUNNER_TEMP/tour.png"
  skip=$(tesseract "$RUNNER_TEMP/tour.png" stdout --psm 11 tsv 2>/dev/null |
    awk 'tolower($12)=="skip" && !found {print int($7+$9/2),int($8+$10/2); found=1}')
fi
read -r x y <<< "$skip"
test -n "$x"
adb shell input tap "$x" "$y"
sleep 3
echo "Found and tapped Skip tour"
adb exec-out screencap -p > "$RUNNER_TEMP/home.png"
# Continuous native movement can prevent UIAutomator from reaching idle.
# Find the orange printed wordmark and tap the kitten to its right.
if ! /usr/bin/python3 -c 'import PIL' 2>/dev/null; then
  sudo apt-get update -qq
  sudo apt-get install -y --no-install-recommends python3-pil
fi
target=$(/usr/bin/python3 - "$RUNNER_TEMP/home.png" <<'PYTHON'
from PIL import Image
import sys
im = Image.open(sys.argv[1]).convert("RGB")
w,h = im.size
rows=[]
for y in range(h//10,h//2):
    count=0
    for x in range(w//5,3*w//5,4):
        r,g,b=im.getpixel((x,y))
        count+=r>205 and 65<g<175 and b<110
    if count>w/40:
        rows.append(y)
if len(rows)>h//80:
    print(int(w*.57), rows[len(rows)//2])
PYTHON
)
if [[ -z "$target" ]]; then
  target="$(find_control 'Ask Penny')"
fi
read -r x y <<< "$target"
test -n "$x"
echo "Tapping Penny at $x $y"
adb shell input tap "$x" "$y"
sleep 7
adb shell pidof "$package"
adb exec-out screencap -p > "$RUNNER_TEMP/chat.png"
tesseract "$RUNNER_TEMP/chat.png" stdout --psm 11 2>/dev/null | tee "$RUNNER_TEMP/chat.txt"
[[ -n "$(find_control 'Question')" ]] || grep -Eiq 'Ask Penny|Remember this|Speak replies|See forecast' "$RUNNER_TEMP/chat.txt"
echo "Passed Android mascot to offline chat"
