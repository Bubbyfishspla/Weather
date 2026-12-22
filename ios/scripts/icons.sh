#!/bin/sh
# Makes the app icons that can be picked in Settings from the web app's own pictures, so they are kept in one place.
# XcodeGen runs this before it writes the project (preGenCommand in project.yml). It needs only sips, which every Mac has.
set -e
cd "$(dirname "$0")/.."
SET=WeatherDX/Assets.xcassets
for k in sky golden aurora storm chart topo sea night; do
  d="$SET/Icon-$k.appiconset"
  mkdir -p "$d"
  for px in 120 152 167 180; do sips -z $px $px "../icons/$k-512.png" --out "$d/$px.png" >/dev/null; done
  cat > "$d/Contents.json" <<'JSON'
{
  "images" : [
    { "filename" : "120.png", "idiom" : "iphone", "scale" : "2x", "size" : "60x60" },
    { "filename" : "180.png", "idiom" : "iphone", "scale" : "3x", "size" : "60x60" },
    { "filename" : "152.png", "idiom" : "ipad", "scale" : "2x", "size" : "76x76" },
    { "filename" : "167.png", "idiom" : "ipad", "scale" : "2x", "size" : "83.5x83.5" }
  ],
  "info" : { "author" : "xcode", "version" : 1 }
}
JSON
done
