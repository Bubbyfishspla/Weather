#!/bin/bash
# copies the work tree into the scratch branch with the stub, and pushes it
set -e
cd /tmp/scratch
find . -mindepth 1 -maxdepth 1 ! -name .git ! -name 'zz*' ! -name sync.sh -exec rm -rf {} + ; tar -C /home/claude/weather --exclude=./.git -cf - . | tar -xf -
sed -i 's#<script src="boot.js"></script>#<script src="zzstub.js"></script><script src="boot.js"></script>#' index.html
rm -f vercel.json
git add -A; git commit -qm "Preview ${1:-update} [skip ci]

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"; git push -q origin claude/scratch-preview 2>&1 | grep -v remote || true; git rev-parse --short HEAD
