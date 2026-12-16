# 📱 Сборка Android-приложения «Калькулятор 3D-печати»

## Требования

Перед сборкой убедитесь, что у вас установлены:

1. **Node.js** (v18+) — [nodejs.org](https://nodejs.org)
2. **Android Studio** — [developer.android.com](https://developer.android.com/studio)
3. **Java JDK 17** (входит в Android Studio)
4. **Android SDK** (устанавливается через Android Studio)

---

## 🚀 Быстрая сборка

### Шаг 1: Установка зависимостей

```bash
npm install
```

### Шаг 2: Добавление Android-платформы

```bash
npx cap add android
```

> ⚠️ Эта команда создаст папку `android/` с нативным проектом.
> Если папка уже существует — пропустите этот шаг.

### Шаг 3: Синхронизация веб-сборки с Android

```bash
npx cap sync android
```

Эта команда:
- Собирает веб-приложение (`npm run build`)
- Копирует файлы `dist/` в `android/app/src/main/assets/public/`

### Шаг 4: Открытие проекта в Android Studio

```bash
npx cap open android
```

Или откройте вручную: `File → Open → папка android/`

### Шаг 5: Сборка APK

В Android Studio:
1. **Build → Build Bundle(s) / APK(s) → Build APK(s)**
2. Или для отладочной версии: `./gradlew assembleDebug` из папки `android/`

Готовый APK будет в:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 📦 Команды (шпаргалка)

| Команда | Описание |
|---------|----------|
| `npm run build` | Сборка веб-приложения |
| `npm run cap:sync` | Build + sync с Android |
| `npm run cap:open` | Открыть в Android Studio |
| `npm run cap:run` | Запустить на подключённом устройстве |
| `npm run android:build` | Полная сборка APK |

---

## 📲 Запуск на устройстве

1. Включите **Отладку по USB** на телефоне:
   - Настройки → О телефоне → 7 раз тапните на «Номер сборки»
   - Настройки → Разработчикам → Отладка по USB
2. Подключите телефон по USB
3. Выполните:
```bash
npx cap run android
```

---

## 🎨 Настройка иконки приложения

1. Подготовьте иконку 1024×1024 px (PNG)
2. Используйте [capacitor-assets](https://capacitorjs.com/docs/guides/splash-screens-and-icons):

```bash
npm install -D @capacitor/assets
npx capacitor-assets generate --android
```

Или вручную замените файлы в:
```
android/app/src/main/res/mipmap-*/ic_launcher.png
```

---

## 📝 Подписанный APK (для публикации)

Для release-версии нужно подписать приложение:

1. Создайте keystore:
```bash
keytool -genkey -v -keystore release-key.jks -keyalg RSA -keysize 2048 \
  -validity 10000 -alias my-key
```

2. В `android/app/build.gradle` добавьте:
```gradle
android {
    signingConfigs {
        release {
            storeFile file('../release-key.jks')
            storePassword 'your_password'
            keyAlias 'my-key'
            keyPassword 'your_password'
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled true
            proguardFiles getDefaultProguardFile('proguard-android.txt')
        }
    }
}
```

3. Соберите release:
```bash
cd android && ./gradlew assembleRelease
```

---

## ⚙️ Конфигурация

Основные настройки в `capacitor.config.ts`:

```typescript
{
  appId: 'com.print3d.calculator',  // ID приложения
  appName: 'Калькулятор 3D-печати', // Название
  webDir: 'dist',                    // Папка с веб-файлами
}
```

---

## 🐛 Решение проблем

| Проблема | Решение |
|----------|---------|
| `npx cap add android` ошибка | Удалите папку `android/` и повторите |
| Белый экран | Выполните `npx cap sync android` |
| Gradle не найден | Установите Android Studio и SDK |
| JDK не найден | Укажите `JAVA_HOME` в переменных окружения |
| Старый Gradle | `cd android && ./gradlew wrapper --gradle-version 8.4` |

---

## 📊 Структура проекта

```
├── android/           ← Нативный Android-проект (создаётся автоматически)
├── dist/              ← Собранный веб-контент
├── src/
│   ├── App.tsx        ← Основной компонент (калькулятор)
│   ├── main.tsx       ← Точка входа
│   └── index.css      ← Стили мобильного приложения
├── capacitor.config.ts ← Конфигурация Capacitor
├── index.html         ← HTML-шаблон
├── package.json       ← Зависимости и скрипты
└── vite.config.js     ← Конфигурация Vite
```
