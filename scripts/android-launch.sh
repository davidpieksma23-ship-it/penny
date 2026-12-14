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
if [[ -f Penny-v2.7.0.apk ]]; then
  "$tools/apksigner" sign --ks "$RUNNER_TEMP/check.p12" --ks-pass pass:localtest --out "$RUNNER_TEMP/previous.apk" Penny-v2.7.0.apk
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
    if grep -Eiq 'Continue as guest|Try demo|Sign up|before.*payday|until.*payday|next payday|Sign in' "$RUNNER_TEMP/welcome.txt"; then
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
