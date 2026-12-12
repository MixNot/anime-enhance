#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
dest="$PWD/dist/safari"
mkdir -p "$dest"
# Let Apple's packager generate a project matching the installed Xcode.
xcrun safari-web-extension-packager "$PWD/extension" --project-location "$dest" --app-name "Anime Enhance" --bundle-identifier "local.animeenhance.Anime-Enhance" --macos-only --copy-resources --no-open --no-prompt
app="$dest/Anime Enhance/Anime Enhance"
cp safari/{Style.css,Script.js} "$app/Resources/"
cp safari/Main.html "$app/Resources/Base.lproj/"
sips -z 256 256 icons/128.png --out "$app/Resources/Icon.png" >/dev/null
open "$dest/Anime Enhance/Anime Enhance.xcodeproj"
