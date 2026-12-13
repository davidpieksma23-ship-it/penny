# Penny release preference

For each completed app update, publish a signed Android APK on GitHub Releases unless the user asks to hold publication. Keep the Android package ID and signing identity unchanged for upgrades.

1. Increment the app version, package and lockfile versions, and Android versionCode. Use a new version for each release.
2. Run npm test and verify the changed screens or behavior.
3. Commit the tested changes, tag the commit with the matching vX.Y.Z version, and push main and the tag. The Android workflow builds and publishes the APK and checksum on tag push.
4. Monitor GitHub Actions through completion. Verify the release is published and the APK and checksum are uploaded. Give the user the direct APK link. If blocked, report the exact failure.
