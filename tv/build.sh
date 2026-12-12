#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
command -v node >/dev/null || { echo 'Node.js >=18 is required'; exit 1; }
command -v java >/dev/null || { echo 'JDK 17 is required'; exit 1; }
if [ ! -d node_modules ]; then npm ci; fi
node tv/test-focus.cjs
cd android
bash gradlew assembleTv -PtvBuild=true -PreactNativeArchitectures=armeabi-v7a,arm64-v8a --stacktrace "$@"
cd app/build/outputs/apk/tv
sha256sum *.apk > SHA256SUMS.txt
cat SHA256SUMS.txt
