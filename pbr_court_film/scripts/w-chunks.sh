#!/bin/bash
# renders the film in 5 parts, one after another, skipping parts that already exist
cd "$(dirname "$0")/.."
export CHROME_PATH=${CHROME_PATH:-/opt/pw-browsers/chromium-1243/chrome-linux64/chrome} REMOTION_GL=${REMOTION_GL:-swangle}
R=(0:300 301:601 602:902 903:1203 1204:1504 1505:1805)
for i in "${!R[@]}"; do
  o=out/part$i.mp4; [ -s $o ] && continue
  node scripts/w-chunk.mjs $o ${R[$i]%:*} ${R[$i]#*:} 0.75 1 2>&1 | grep --line-buffered -v -i "memory\|docker\|lower amount" | grep --line-buffered -E "%|done|rror"
done
