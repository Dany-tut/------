#!/bin/bash

# Скрипт для подбора пароля RAR файла
# Использует установленный John the Ripper

# Добавляем Homebrew в PATH
export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

RAR_FILE="$HOME/Downloads/Put_k_ekzemplyaru_blanka_1.rar"

echo "🔍 Проверка файла RAR..."
if [ ! -f "$RAR_FILE" ]; then
    echo "❌ Файл не найден: $RAR_FILE"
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

# Показываем первые строки хеша для проверки
echo "📋 Хеш (первые строки):"
head -2 hash.txt
echo ""

echo "🔐 Шаг 2: Подбор пароля..."
echo "   (Это может занять время...)"
echo "   Нажмите Ctrl+C, чтобы остановить и продолжить позже"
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
echo "💡 Полезные команды:"
echo "   - Показать пароль: john --show hash.txt"
echo "   - Продолжить подбор: john --restore"
echo "   - Проверить прогресс: john --status"
















