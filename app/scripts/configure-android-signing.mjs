import fs from "node:fs";

const gradlePath = "android/app/build.gradle";
let gradle = fs.readFileSync(gradlePath, "utf8");

if (!gradle.includes("versionCode")) throw new Error("Não encontrei versionCode no build.gradle");
if (!gradle.includes("versionName")) throw new Error("Não encontrei versionName no build.gradle");

gradle = gradle.replace(/versionCode\s+\d+/, "versionCode 11");
gradle = gradle.replace(/versionName\s+["'][^"']+["']/, 'versionName "1.0.12"');

if (!gradle.includes("signingConfigs")) {
  gradle = gradle.replace(
    /android\s*\{/,
    `android {
    signingConfigs {
        release {
            storeFile file("fitvidapro-release.jks")
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias "fitvidapro"
            keyPassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
        }
    }`
  );
}

if (!gradle.includes("signingConfig signingConfigs.release")) {
  const buildTypesIndex = gradle.indexOf("buildTypes");
  if (buildTypesIndex < 0) throw new Error("Não encontrei buildTypes no build.gradle");
  const releaseMatch = /release\s*\{/.exec(gradle.slice(buildTypesIndex));
  if (!releaseMatch) throw new Error("Não encontrei buildTypes.release no build.gradle");
  const insertAt = buildTypesIndex + releaseMatch.index + releaseMatch[0].length;
  gradle = gradle.slice(0, insertAt) +
    "\n            signingConfig signingConfigs.release" +
    gradle.slice(insertAt);
}

fs.writeFileSync(gradlePath, gradle);
console.log("Assinatura permanente configurada; versão 1.0.12 (versionCode 10).");
