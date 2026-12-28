#!/bin/sh
# 규칙 시험: 처음 한 번 FB=<폴더>에 npm i firebase-tools@13.29.1 @firebase/rules-unit-testing@3.0.4 firebase@10.14.1 jsdom 을 해 두고 돌려요. (Java 필요)
# 사용법: FB=/home/claude/fb sh tools/story-rail/test/run.sh rules|sync
HERE=$(cd "$(dirname "$0")" && pwd); APP="$HERE/../../../story-rail"
cp "$HERE/../firebase.json" "$APP/database.rules.json" "$FB/"; cp "$HERE"/*.mjs "$FB/"
cd "$FB" && RULES="$APP/database.rules.json" APP="$APP" npx firebase emulators:exec --only ${2:-database} --project demo-story-rail "node $1.test.mjs"
