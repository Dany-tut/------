#!/bin/bash

# Дополнительные методы подбора пароля

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

echo "🔓 Продолжаем подбор пароля для RAR файла"
echo ""

# Проверяем текущий статус
echo "📊 Текущий статус:"
john --status
echo ""

echo "🔐 Выберите метод подбора:"
echo ""
echo "1️⃣  Брутфорс 4-6 символов (цифры + буквы) - РЕКОМЕНДУЕТСЯ"
echo "2️⃣  Брутфорс только цифры (0-9)"
echo "3️⃣  Брутфорс только буквы (a-z, A-Z)"
echo "4️⃣  Брутфорс 6-8 символов"
echo "5️⃣  Полный брутфорс (может занять дни)"
echo ""

read -p "Выберите вариант (1-5): " choice

case $choice in
    1)
        echo ""
        echo "🔨 Запуск брутфорса 4-6 символов (цифры + буквы)..."
        echo "   Нажмите Ctrl+C для остановки"
        echo ""
        john --format=RAR5 --min-length=4 --max-length=6 hash.txt
        ;;
    2)
        echo ""
        echo "🔨 Запуск брутфорса только цифры..."
        echo "   Нажмите Ctrl+C для остановки"
        echo ""
        john --format=RAR5 --incremental=digits hash.txt
        ;;
    3)
        echo ""
        echo "🔨 Запуск брутфорса только буквы..."
        echo "   Нажмите Ctrl+C для остановки"
        echo ""
        john --format=RAR5 --incremental=alpha hash.txt
        ;;
    4)
        echo ""
        echo "🔨 Запуск брутфорса 6-8 символов..."
        echo "   Нажмите Ctrl+C для остановки"
        echo ""
        john --format=RAR5 --min-length=6 --max-length=8 hash.txt
        ;;
    5)
        echo ""
        echo "🔨 Запуск полного брутфорса..."
        echo "   ⚠️  Это может занять ОЧЕНЬ долго (дни или недели)!"
        echo "   Нажмите Ctrl+C для остановки"
        echo ""
        john --format=RAR5 hash.txt
        ;;
    *)
        echo ""
        echo "🔨 Запуск брутфорса 4-6 символов (по умолчанию)..."
        echo "   Нажмите Ctrl+C для остановки"
        echo ""
        john --format=RAR5 --min-length=4 --max-length=6 hash.txt
        ;;
esac

echo ""
echo "📋 Проверка результатов:"
john --show hash.txt

echo ""
echo "💡 Команды:"
echo "   - Показать пароль: john --show hash.txt"
echo "   - Продолжить позже: john --restore"
echo "   - Проверить прогресс: john --status"
















