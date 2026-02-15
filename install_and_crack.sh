#!/bin/bash

# Полная установка и использование John the Ripper для RAR файла

RAR_FILE="$HOME/Downloads/Put_k_ekzemplyaru_blanka_1.rar"

echo "🔍 Проверка установки Homebrew..."

if ! command -v brew &> /dev/null; then
    echo ""
    echo "❌ Homebrew не установлен"
    echo ""
    echo "📦 Для установки John the Ripper нужно сначала установить Homebrew"
    echo ""
    echo "Выполните в терминале:"
    echo "  /bin/bash -c \"\$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)\""
    echo ""
    echo "⚠️  ВАЖНО: При установке система запросит пароль администратора"
    echo "   - Символы НЕ будут видны при вводе (это нормально!)"
    echo "   - Просто введите пароль и нажмите Enter"
    echo ""
    echo "После установки Homebrew выполните:"
    echo "  eval \"\$(/opt/homebrew/bin/brew shellenv)\""
    echo "  brew install john-jumbo"
    echo ""
    exit 1
fi

echo "✅ Homebrew установлен"
echo ""

echo "🔍 Проверка установки John the Ripper..."

if ! command -v john &> /dev/null || ! command -v rar2john &> /dev/null; then
    echo "📦 Установка John the Ripper..."
    brew install john-jumbo
    
    if [ $? -ne 0 ]; then
        echo "❌ Ошибка установки"
        exit 1
    fi
else
    echo "✅ John the Ripper уже установлен"
fi

echo ""
echo "🔍 Проверка файла RAR..."

if [ ! -f "$RAR_FILE" ]; then
    echo "❌ Файл не найден: $RAR_FILE"
    echo ""
    echo "Проверьте путь к файлу"
    exit 1
fi

echo "✅ Файл найден: $RAR_FILE"
echo ""

cd ~/Downloads

echo "📝 Шаг 1: Извлечение хеша из RAR..."
rar2john Put_k_ekzemplyaru_blanka_1.rar > hash.txt

if [ $? -ne 0 ]; then
    echo "❌ Ошибка извлечения хеша"
    exit 1
fi

echo "✅ Хеш сохранён в: hash.txt"
echo ""

echo "🔐 Шаг 2: Подбор пароля..."
echo "   (Это может занять время...)"
echo ""

if [ -f "/usr/share/dict/words" ]; then
    echo "📚 Используем словарную атаку..."
    john --wordlist=/usr/share/dict/words hash.txt
else
    echo "🔨 Используем брутфорс (медленнее)..."
    john hash.txt
fi

echo ""
echo "📋 Шаг 3: Результаты подбора пароля:"
echo ""
john --show hash.txt

echo ""
echo "✅ Готово!"
echo ""
echo "💡 Если пароль не найден, попробуйте:"
echo "   - Брутфорс: john hash.txt"
echo "   - С ограничением длины: john --min-length=4 --max-length=6 hash.txt"
echo "   - Продолжить позже: john --restore"
















