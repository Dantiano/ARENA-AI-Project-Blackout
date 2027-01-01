# Compilar APK no Linux

## Pré-requisitos

1. **JDK 21** (obrigatório para Gradle 8.14 + SDK 36):
   ```bash
   sudo apt install openjdk-21-jdk
   java -version  # deve mostrar 21.x
   ```

2. **Android SDK** (command-line tools):
   ```bash
   mkdir -p ~/android-sdk/cmdline-tools
   cd ~/android-sdk/cmdline-tools
   curl -LO https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip
   unzip commandlinetools-linux-11076708_latest.zip
   mv cmdline-tools latest
   ```

3. **Variáveis de ambiente** (adicione ao `~/.bashrc`):
   ```bash
   export ANDROID_HOME="$HOME/android-sdk"
   export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
   export PATH="$ANDROID_HOME/platform-tools:$PATH"
   ```

4. **Instalar SDK 36 + build-tools**:
   ```bash
   sdkmanager "platforms;android-36" "build-tools;36.0.0" "platform-tools"
   sdkmanager --licenses
   ```

## Compilar

```bash
cd ARENA-AI-Project-Blackout
npm ci
npm run build
npx cap sync android
cd android
chmod +x gradlew
./gradlew assembleDebug
```

O APK estará em:
`android/app/build/outputs/apk/debug/app-debug.apk`

## Instalar no celular

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Ou copie o APK para o celular e instale com "Instalar de fonte desconhecida".

## Release (assinado)

Gere o keystore:
```bash
keytool -genkeypair -v -keystore release.jks -alias blackout -keyalg RSA -keysize 2048 -validity 10000
```

Adicione ao `android/app/build.gradle` dentro de `android { }`:
```groovy
signingConfigs {
    release {
        storeFile file("release.jks")
        storePassword System.getenv("KEYSTORE_PASSWORD")
        keyAlias "blackout"
        keyPassword System.getenv("KEY_PASSWORD")
    }
}
buildTypes {
    release {
        signingConfig signingConfigs.release
    }
}
```

Compile:
```bash
export KEYSTORE_PASSWORD="sua-senha"
export KEY_PASSWORD="sua-senha"
./gradlew assembleRelease
```

APK release: `android/app/build/outputs/apk/release/app-release.apk`
