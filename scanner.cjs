// The published extractor still applies ExpoModulesCorePlugin.gradle, removed in SDK 54.
const fs=require("fs")
const path="node_modules/expo-text-extractor/android/build.gradle"
fs.writeFileSync(path,`plugins {
 id 'com.android.library'
 id 'expo-module-gradle-plugin'
}
group = 'expo.modules.textextractor'
version = '1.0.0'
android {
 namespace "expo.modules.textextractor"
 defaultConfig {
  versionCode 1
  versionName "1.0.0"
 }
}
dependencies { implementation 'com.google.mlkit:text-recognition:16.0.1' }
`)
