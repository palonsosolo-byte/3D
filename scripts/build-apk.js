#!/usr/bin/env node

/**
 * Скрипт для автоматической сборки APK из веб-приложения
 * Работает на Windows, macOS и Linux
 * 
 * Использование: node scripts/build-apk.js
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const isWindows = process.platform === 'win32';

function log(message, type = 'info') {
  const icons = {
    info: '📋',
    success: '✅',
    error: '❌',
    warning: '⚠️',
    step: '🔧',
    rocket: '🚀'
  };
  console.log(`${icons[type] || '📋'} ${message}`);
}

function run(command, options = {}) {
  try {
    log(`Выполнение: ${command}`, 'step');
    execSync(command, { 
      stdio: 'inherit',
      ...options 
    });
    return true;
  } catch (error) {
    return false;
  }
}

function checkDependency(name, command) {
  try {
    execSync(command, { stdio: 'ignore' });
    log(`${name} найден`, 'success');
    return true;
  } catch {
    log(`${name} не найден`, 'error');
    return false;
  }
}

async function main() {
  console.log('\n');
  log('Начало сборки APK для Калькулятора 3D-печати', 'rocket');
  console.log('\n');

  // Проверка зависимостей
  log('Проверка зависимостей...', 'info');
  
  const nodeOk = checkDependency('Node.js', 'node --version');
  const npmOk = checkDependency('npm', 'npm --version');
  const javaOk = checkDependency('Java', 'java -version');
  
  if (!nodeOk || !npmOk) {
    log('Установите Node.js: https://nodejs.org', 'error');
    process.exit(1);
  }
  
  if (!javaOk) {
    log('Установите Java JDK 17', 'error');
    process.exit(1);
  }
  
  const androidHome = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!androidHome) {
    log('ANDROID_HOME не установлен. Убедитесь, что Android Studio установлен', 'warning');
  }
  
  console.log('');

  // Шаг 1: Установка зависимостей npm
  log('Шаг 1/6: Установка npm зависимостей...', 'step');
  if (!run('npm install')) {
    log('Ошибка установки зависимостей', 'error');
    process.exit(1);
  }
  console.log('');

  // Шаг 2: Сборка веб-приложения
  log('Шаг 2/6: Сборка веб-приложения...', 'step');
  if (!run('npm run build')) {
    log('Ошибка сборки веб-приложения', 'error');
    process.exit(1);
  }
  console.log('');

  // Шаг 3: Добавление Android платформы
  const androidDir = path.join(process.cwd(), 'android');
  if (!fs.existsSync(androidDir)) {
    log('Шаг 3/6: Добавление Android платформы...', 'step');
    if (!run('npx cap add android')) {
      log('Ошибка добавления Android платформы', 'error');
      process.exit(1);
    }
  } else {
    log('Шаг 3/6: Android платформа уже добавлена, пропускаем...', 'step');
  }
  console.log('');

  // Шаг 4: Синхронизация веб-контента
  log('Шаг 4/6: Синхронизация веб-контента с Android...', 'step');
  if (!run('npx cap sync android')) {
    log('Ошибка синхронизации', 'error');
    process.exit(1);
  }
  console.log('');

  // Шаг 5: Копирование иконок
  const iconPath = path.join(process.cwd(), 'icon.png');
  if (fs.existsSync(iconPath)) {
    log('Шаг 5/6: Копирование иконок...', 'step');
    
    const sizes = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
    const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');
    
    sizes.forEach(size => {
      const mipmapDir = path.join(resDir, `mipmap-${size}`);
      if (!fs.existsSync(mipmapDir)) {
        fs.mkdirSync(mipmapDir, { recursive: true });
      }
      fs.copyFileSync(iconPath, path.join(mipmapDir, 'ic_launcher.png'));
    });
    
    log('Иконки скопированы', 'success');
  } else {
    log('Шаг 5/6: Файл icon.png не найден, используем стандартные иконки', 'warning');
  }
  console.log('');

  // Шаг 6: Сборка APK
  log('Шаг 6/6: Сборка APK...', 'step');
  
  const gradlew = isWindows ? 'gradlew.bat' : './gradlew';
  const gradlePath = path.join(androidDir, gradlew);
  
  if (fs.existsSync(gradlePath)) {
    if (!isWindows) {
      fs.chmodSync(gradlePath, '755');
    }
    
    const buildCommand = isWindows 
      ? `cd android && ${gradlew} assembleDebug`
      : `cd android && ${gradlew} assembleDebug`;
    
    if (!run(buildCommand)) {
      log('Ошибка сборки APK', 'error');
      process.exit(1);
    }
    
    console.log('');
    log('APK успешно собран!', 'success');
    console.log('');
    log('Путь к APK:', 'info');
    console.log('   android/app/build/outputs/apk/debug/app-debug.apk');
    console.log('');
    log('Для установки на устройство:', 'info');
    console.log('   1. Подключите Android-телефон по USB');
    console.log('   2. Включите "Отладка по USB" в настройках разработчика');
    console.log('   3. Выполните: adb install android/app/build/outputs/apk/debug/app-debug.apk');
    console.log('');
    log('Или скопируйте APK на телефон и установите вручную', 'info');
  } else {
    log('Gradle не найден. Откройте проект в Android Studio:', 'error');
    console.log('   npx cap open android');
    console.log('   Затем: Build → Build APK');
  }
  
  console.log('');
  log('Готово!', 'rocket');
  console.log('');
}

main().catch(error => {
  log(`Ошибка: ${error.message}`, 'error');
  process.exit(1);
});
