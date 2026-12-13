# MATH-GENIUS

Учебная платформа на казахском языке для 5 и 6 классов. Учителя готовят уроки и тесты с Gemini. Ученики проходят тест один раз, а результат сохраняется в журнале Firestore.

## Запуск
Установите Node.js 22, выполните npm ci и npm start. Настройки сервера задаются через переменные окружения или локальный файл .env. Для входа включите Email/Password в Firebase Authentication.

## Размещение
[Развернуть на Render](https://dashboard.render.com/blueprint/new?repo=https%3A%2F%2Fgithub.com%2FJojosent%2FMATH-GENIUS)

В настройках сервиса укажите GEMINI_API_KEY, FIREBASE_API_KEY (веб-ключ Firebase), FIREBASE_ADMIN_JSON (содержимое JSON сервисного аккаунта) и TEACHER_CODE (закрытый код регистрации преподавателей). После запуска Render предоставляет HTTPS-адрес.
