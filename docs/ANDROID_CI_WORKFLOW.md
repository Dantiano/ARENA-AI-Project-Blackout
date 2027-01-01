# GitHub Actions — Build Android APK

Este workflow não pôde ser enviado via git porque o token atual não possui o
escopo `workflow`. Para ativá-lo, crie o arquivo manualmente no GitHub em
`.github/workflows/build-android.yml` com o conteúdo abaixo, ou atualize o
token em **Settings → Developer settings → Personal access tokens** marcando
o escopo `workflow`.

```yaml
name: Build Android APK

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'

      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '21'

      - uses: android-actions/setup-android@v3

      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build
      - run: npx cap sync android

      - name: Build debug APK
        working-directory: android
        run: |
          chmod +x ./gradlew
          ./gradlew assembleDebug

      - uses: actions/upload-artifact@v4
        with:
          name: project-blackout-debug-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
```

O APK fica disponível como artifact na aba Actions após cada push na `main`.
