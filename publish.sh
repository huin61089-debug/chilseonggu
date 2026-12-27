#!/bin/bash
# 시험을 통과하면 깃허브에 올리고, 인터넷 주소에 반영될 때까지 기다린다.
# 쓰는 법: ./publish.sh "무엇을 고쳤는지"
set -euo pipefail
cd "$(dirname "$0")"
[ "$(git branch --show-current)" = main ] || { echo "main 가지에서 실행하세요. 인터넷 주소는 main을 보여 줍니다."; exit 1; }
node --test > /dev/null || { echo "시험에 실패해 올리지 않았습니다."; exit 1; }
v=$(date +%y%m%d%H%M%S)
sed -i '' -E "s/\?v=[0-9]+/?v=$v/" index.html                    # 새로고침하면 새 파일을 받게 한다
sed -i '' -E "s/'chilseonggu-[0-9]+'/'chilseonggu-$v'/" sw.js
git add -A
git commit -q -m "${1:-칠성구 수정}"
git push -q origin main
for _ in $(seq 1 60); do
  if curl -s "https://huin61089-debug.github.io/chilseonggu/?check=$RANDOM" | grep -q "v=$v"; then echo "반영됨: https://huin61089-debug.github.io/chilseonggu/"; exit 0; fi
  sleep 5
done
echo "올렸지만 5분 안에 반영된 것을 확인하지 못했습니다."; exit 1
