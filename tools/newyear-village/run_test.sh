#!/bin/sh
# 함께 하기 시험(Firebase 에뮬레이터, 진짜 자료는 건드리지 않아요). 처음 한 번 FB=<폴더>에
#   npm i firebase-tools@13.29.1 @firebase/rules-unit-testing@3.0.4 firebase@10.14.1  (Java 필요)
# 사용법: FB=<폴더> sh tools/newyear-village/run_test.sh rules | sync database,auth (가족과 학급을 한꺼번에)
HERE=$(cd "$(dirname "$0")" && pwd); cp "$HERE/firebase.json" "$HERE/../../newyear-village/database.rules.json" "$FB/"; cp "$HERE"/*_test.mjs "$FB/"
C="node $1_test.mjs"; [ "$1" = sync ] && [ -z "$ONLY" ] && C="sh -c \"ONLY=family node sync_test.mjs & a=\\\$!; ONLY=class node sync_test.mjs; b=\\\$?; wait \\\$a && exit \\\$b\""
cd "$FB" && HERE="$HERE" npx firebase emulators:exec --only "${2:-database}" --project demo-newyear "$C"
