#!/bin/bash

# Исправленный скрипт для подбора пароля RAR
# Решает проблему с блокировкой recovery файла

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

echo "🔧 Исправление проблемы с recovery файлом..."

# Полностью удаляем каталог .john и создаём заново
rm -rf ~/.john 2>/dev/null
mkdir -p ~/.john

# Также убиваем все процессы john, если они запущены
pkill -f "john.*hash.txt" 2>/dev/null
sleep 1

echo "✅ Recovery файл очищен"
echo ""

echo "🔓 Запуск подбора пароля для RAR5"
echo "   Режим: alnum (буквы + цифры)"
echo "   Длина: 4-6 символов"
echo ""
echo "⚠️  Это может занять время (минуты или часы)"
echo "   Нажмите Ctrl+C для остановки"
echo ""

# Запускаем подбор с явным указанием не использовать recovery файл
# Используем опцию --session для создания отдельной сессии
john --format=RAR5 --incremental=alnum --min-length=4 --max-length=6 --session=rar_crack hash.txt

echo ""
echo "📋 Результат:"
john --show hash.txt

echo ""
if john --show hash.txt 2>/dev/null | grep -q "1 password hash cracked"; then
    echo "🎉 ПАРОЛЬ НАЙДЕН!"
    echo ""
    john --show hash.txt
else
    echo "💡 Пароль пока не найден. Попробуйте:"
    echo "   - Только цифры: john --format=RAR5 --incremental=digits --session=rar_crack hash.txt"
    echo "   - Увеличить длину: john --format=RAR5 --incremental=alnum --min-length=6 --max-length=8 --session=rar_crack hash.txt"
    echo "   - Продолжить: john --restore=rar_crack"
fi
















