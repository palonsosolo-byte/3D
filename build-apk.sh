#!/bin/bash

# Скрипт для сборки APK из веб-приложения
# Требования: Node.js, Android Studio, Java JDK 17

set -e

echo "🚀 Начало сборки APK для Калькулятора 3D-печати..."
echo ""

# Проверка зависимостей
echo "📋 Проверка зависимостей..."

if ! command -v node &> /dev/null; then
    echo "❌ Node.js не установлен. Установите с https://nodejs.org"
    exit 1
fi

if ! command -v java &> /dev/null; then
    echo "❌ Java не установлена. Установите JDK 17"
    exit 1
fi

if [ ! -d "$ANDROID_HOME" ] && [ ! -d "$ANDROID_SDK_ROOT" ]; then
    echo "⚠️  ANDROID_HOME не установлен. Убедитесь, что Android Studio установлен."
    echo "   Установите Android Studio: https://developer.android.com/studio"
fi

echo "✅ Зависимости проверены"
echo ""

# Шаг 1: Установка зависимостей npm
echo "📦 Шаг 1/6: Установка npm зависимостей..."
npm install
echo ""

# Шаг 2: Сборка веб-приложения
echo "🔨 Шаг 2/6: Сборка веб-приложения..."
npm run build
echo ""

# Шаг 3: Добавление Android платформы (если не добавлена)
if [ ! -d "android" ]; then
    echo "📱 Шаг 3/6: Добавление Android платформы..."
    npx cap add android
else
    echo "📱 Шаг 3/6: Android платформа уже добавлена, пропускаем..."
fi
echo ""

# Шаг 4: Синхронизация веб-контента с Android
echo "🔄 Шаг 4/6: Синхронизация веб-контента с Android..."
npx cap sync android
echo ""

# Шаг 5: Копирование иконок (если есть)
if [ -f "icon.png" ]; then
    echo "🎨 Шаг 5/6: Копирование иконок..."
    mkdir -p android/app/src/main/res/mipmap-xxxhdpi
    mkdir -p android/app/src/main/res/mipmap-xxhdpi
    mkdir -p android/app/src/main/res/mipmap-xhdpi
    mkdir -p android/app/src/main/res/mipmap-hdpi
    mkdir -p android/app/src/main/res/mipmap-mdpi
    
    # Для простоты копируем одну иконку во все размеры
    # В реальном проекте нужно создать иконки разных размеров
    cp icon.png android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png
    cp icon.png android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png
    cp icon.png android/app/src/main/res/mipmap-xhdpi/ic_launcher.png
    cp icon.png android/app/src/main/res/mipmap-hdpi/ic_launcher.png
    cp icon.png android/app/src/main/res/mipmap-mdpi/ic_launcher.png
    echo "✅ Иконки скопированы"
else
    echo "⚠️  Шаг 5/6: Файл icon.png не найден, используем стандартные иконки"
fi
echo ""

# Шаг 6: Сборка APK
echo "🏗️  Шаг 6/6: Сборка APK..."
cd android

if [ -f "./gradlew" ]; then
    chmod +x ./gradlew
    ./gradlew assembleDebug
    echo ""
    echo "✅ APK успешно собран!"
    echo ""
    echo "📍 Путь к APK:"
    echo "   android/app/build/outputs/apk/debug/app-debug.apk"
    echo ""
    echo "📲 Для установки на устройство:"
    echo "   1. Подключите Android-телефон по USB"
    echo "   2. Включите 'Отладка по USB' в настройках разработчика"
    echo "   3. Выполните: adb install app/build/outputs/apk/debug/app-debug.apk"
    echo ""
    echo "📤 Или скопируйте APK на телефон и установите вручную"
else
    echo "❌ Gradle не найден. Откройте проект в Android Studio:"
    echo "   npx cap open android"
    echo "   Затем: Build → Build APK"
fi

cd ..

echo ""
echo "🎉 Готово!"
