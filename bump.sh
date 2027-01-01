#!/bin/bash
# يضيف ?v=<stamp> لكل ملفات js/css في index.html عشان أي نشر جديد يتقرا فورًا
STAMP=$(date +%Y%m%d%H%M%S)
for d in "$@"; do
  [ -f "$d/index.html" ] || continue
  sed -i -E 's/(src="[^"?]+\.js)(\?v=[0-9]+)?"/\1?v='"$STAMP"'"/g' "$d/index.html"
  echo "$d -> $STAMP"
done
