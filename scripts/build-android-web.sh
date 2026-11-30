#!/usr/bin/env bash
# Builds the offline web bundle that the Android app ships (see ANDROID_APK.md).
set -euo pipefail
cd "$(dirname "$0")/.."
CAPACITOR_BUILD=1 npx vite build
rm -rf build/android-web
mkdir -p build/android-web
cp -r dist/client/. build/android-web/
mv build/android-web/_shell.html build/android-web/index.html
rm -f build/android-web/_headers
echo "Android web bundle ready in build/android-web"
