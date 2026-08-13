#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "$0")/.." && pwd)"
source_icon="$repo_root/apps/public/public/brand/avtoline-icon-any.png"
maskable_icon="$repo_root/apps/public/public/brand/avtoline-icon-maskable.png"
mobile_root="$repo_root/apps/mobile"
working_jpeg="/tmp/avtoline-mobile-icon-source.jpg"
maskable_jpeg="/tmp/avtoline-mobile-maskable-source.jpg"

mkdir -p "$mobile_root/assets/branding"
cp "$source_icon" "$mobile_root/assets/branding/avtoline-app-icon.png"

# App Store icons cannot contain alpha. JPEG is used as a deterministic flattening
# intermediate, then all native PNG variants are generated from the same source.
sips -s format jpeg -s formatOptions best "$source_icon" --out "$working_jpeg" >/dev/null
sips -s format jpeg -s formatOptions best "$maskable_icon" --out "$maskable_jpeg" >/dev/null

resize() {
  local size="$1"
  local output="$2"
  sips -s format png -z "$size" "$size" "$working_jpeg" --out "$output" >/dev/null
}

android_res="$mobile_root/android/app/src/main/res"
resize 48  "$android_res/mipmap-mdpi/ic_launcher.png"
resize 72  "$android_res/mipmap-hdpi/ic_launcher.png"
resize 96  "$android_res/mipmap-xhdpi/ic_launcher.png"
resize 144 "$android_res/mipmap-xxhdpi/ic_launcher.png"
resize 192 "$android_res/mipmap-xxxhdpi/ic_launcher.png"

ios_icons="$mobile_root/ios/Runner/Assets.xcassets/AppIcon.appiconset"
resize 20   "$ios_icons/Icon-App-20x20@1x.png"
resize 40   "$ios_icons/Icon-App-20x20@2x.png"
resize 60   "$ios_icons/Icon-App-20x20@3x.png"
resize 29   "$ios_icons/Icon-App-29x29@1x.png"
resize 58   "$ios_icons/Icon-App-29x29@2x.png"
resize 87   "$ios_icons/Icon-App-29x29@3x.png"
resize 40   "$ios_icons/Icon-App-40x40@1x.png"
resize 80   "$ios_icons/Icon-App-40x40@2x.png"
resize 120  "$ios_icons/Icon-App-40x40@3x.png"
resize 120  "$ios_icons/Icon-App-60x60@2x.png"
resize 180  "$ios_icons/Icon-App-60x60@3x.png"
resize 76   "$ios_icons/Icon-App-76x76@1x.png"
resize 152  "$ios_icons/Icon-App-76x76@2x.png"
resize 167  "$ios_icons/Icon-App-83.5x83.5@2x.png"
resize 1024 "$ios_icons/Icon-App-1024x1024@1x.png"

ios_launch="$mobile_root/ios/Runner/Assets.xcassets/LaunchImage.imageset"
resize 300 "$ios_launch/LaunchImage.png"
resize 600 "$ios_launch/LaunchImage@2x.png"
resize 900 "$ios_launch/LaunchImage@3x.png"

mkdir -p "$android_res/drawable-nodpi"
resize 300 "$android_res/drawable-nodpi/launch_image.png"
sips -s format png -z 432 432 "$maskable_jpeg" \
  --out "$android_res/drawable-nodpi/ic_launcher_foreground.png" >/dev/null

