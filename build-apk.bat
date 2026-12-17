@echo off
REM Скрипт для сборки APK из веб-приложения (Windows)
REM Требования: Node.js, Android Studio, Java JDK 17

echo.
echo 🚀 Начало сборки APK для Калькулятора 3D-печати...
echo.

REM Проверка зависимостей
echo 📋 Проверка зависимостей...

where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ❌ Node.js не установлен. Установите с https://nodejs.org
    pause
    exit /b 1
)

where java >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ❌ Java не установлена. Установите JDK 17
    pause
    exit /b 1
)

if "%ANDROID_HOME%"=="" (
    echo ⚠️  ANDROID_HOME не установлен. Убедитесь, что Android Studio установлен.
    echo    Установите Android Studio: https://developer.android.com/studio
)

echo ✅ Зависимости проверены
echo.

REM Шаг 1: Установка зависимостей npm
echo 📦 Шаг 1/6: Установка npm зависимостей...
call npm install
if %ERRORLEVEL% neq 0 (
    echo ❌ Ошибка установки зависимостей
    pause
    exit /b 1
)
echo.

REM Шаг 2: Сборка веб-приложения
echo 🏗️  Шаг 2/6: Сборка веб-приложения...
call npm run build
if %ERRORLEVEL% neq 0 (
    echo ❌ Ошибка сборки веб-приложения
    pause
    exit /b 1
)
echo.

REM Шаг 3: Добавление Android платформы (если не добавлена)
if not exist "android" (
    echo 📱 Шаг 3/6: Добавление Android платформы...
    call npx cap add android
    if %ERRORLEVEL% neq 0 (
        echo ❌ Ошибка добавления Android платформы
        pause
        exit /b 1
    )
) else (
    echo 📱 Шаг 3/6: Android платформа уже добавлена, пропускаем...
)
echo.

REM Шаг 4: Синхронизация веб-контента с Android
echo 🔄 Шаг 4/6: Синхронизация веб-контента с Android...
call npx cap sync android
if %ERRORLEVEL% neq 0 (
    echo ❌ Ошибка синхронизации
    pause
    exit /b 1
)
echo.

REM Шаг 5: Копирование иконок (если есть)
if exist "icon.png" (
    echo 🎨 Шаг 5/6: Копирование иконок...
    if not exist "android\app\src\main\res\mipmap-xxxhdpi" mkdir android\app\src\main\res\mipmap-xxxhdpi
    if not exist "android\app\src\main\res\mipmap-xxhdpi" mkdir android\app\src\main\res\mipmap-xxhdpi
    if not exist "android\app\src\main\res\mipmap-xhdpi" mkdir android\app\src\main\res\mipmap-xhdpi
    if not exist "android\app\src\main\res\mipmap-hdpi" mkdir android\app\src\main\res\mipmap-hdpi
    if not exist "android\app\src\main\res\mipmap-mdpi" mkdir android\app\src\main\res\mipmap-mdpi
    
    copy icon.png android\app\src\main\res\mipmap-xxxhdpi\ic_launcher.png >nul
    copy icon.png android\app\src\main\res\mipmap-xxhdpi\ic_launcher.png >nul
    copy icon.png android\app\src\main\res\mipmap-xhdpi\ic_launcher.png >nul
    copy icon.png android\app\src\main\res\mipmap-hdpi\ic_launcher.png >nul
    copy icon.png android\app\src\main\res\mipmap-mdpi\ic_launcher.png >nul
    echo ✅ Иконки скопированы
) else (
    echo ⚠️  Шаг 5/6: Файл icon.png не найден, используем стандартные иконки
)
echo.

REM Шаг 6: Сборка APK
echo 🏗️  Шаг 6/6: Сборка APK...
cd android

if exist "gradlew.bat" (
    call gradlew.bat assembleDebug
    if %ERRORLEVEL% neq 0 (
        echo ❌ Ошибка сборки APK
        cd ..
        pause
        exit /b 1
    )
    cd ..
    echo.
    echo ✅ APK успешно собран!
    echo.
    echo 📍 Путь к APK:
    echo    android\app\build\outputs\apk\debug\app-debug.apk
    echo.
    echo 📲 Для установки на устройство:
    echo    1. Подключите Android-телефон по USB
    echo    2. Включите 'Отладка по USB' в настройках разработчика
    echo    3. Выполните: adb install android\app\build\outputs\apk\debug\app-debug.apk
    echo.
    echo 📤 Или скопируйте APK на телефон и установите вручную
) else (
    cd ..
    echo ❌ Gradle не найден. Откройте проект в Android Studio:
    echo    npx cap open android
    echo    Затем: Build → Build APK
)

echo.
echo 🎉 Готово!
pause
