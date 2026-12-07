# ERP Mobile POS — React Native CLI

Standalone React Native Android app for the ERP system. It uses the existing Laravel REST API (`/api/v1`) with Sanctum token auth.

## Features

- Admin login
- Dashboard category/product browsing
- Tablet-friendly POS cart with discount/VAT and checkout
- Customer selection/creation
- Sales list and sale details
- Settings for server URL and configuration refresh

## Requirements

- Node.js 22+
- Android SDK
- JDK 21 (used for the local build): `/home/shaik/android-sdk/jdk-21.0.13.1+2`
- Android tablet/device connected through `adb`

## Install on connected tablet

The current release APK has already been built and installed:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

Rebuild and install:

```bash
npm install

export ANDROID_HOME=/home/shaik/android-sdk
export ANDROID_SDK_ROOT=/home/shaik/android-sdk
export JAVA_HOME=/home/shaik/android-sdk/jdk-21.0.13.1+2
export PATH=$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH

cd android
./gradlew :app:assembleRelease --no-daemon -x lintVitalAnalyzeRelease -x lintVitalRelease
adb install -r app/build/outputs/apk/release/app-release.apk
```

## API URL

On first launch, open **Settings** and set the API URL to your ERP backend, for example:

```text
http://10.132.42.107:8084/api/v1
```

The tablet must be able to reach the ERP server over Wi-Fi. `localhost` will not work from the tablet.

## Package

```text
com.erpmobilepos
```
