#!/bin/bash

# Альтернативные методы подбора пароля, если текущий не сработал

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

echo "🔍 АЛЬТЕРНАТИВНЫЕ МЕТОДЫ ПОДБОРА ПАРОЛЯ"
echo "========================================"
echo ""

# Проверяем текущий статус
echo "📊 Текущий статус:"
john --show hash.txt
echo ""

echo "💡 Если пароль не найден, попробуйте следующие методы:"
echo ""

echo "1️⃣  ТОЛЬКО ЦИФРЫ (самый быстрый вариант)"
echo "   Если пароль состоит только из цифр (0-9):"
echo "   john --format=RAR5 --incremental=digits hash.txt"
echo ""

echo "2️⃣  УВЕЛИЧИТЬ ДЛИНУ ПАРОЛЯ"
echo "   Если пароль длиннее 6 символов:"
echo "   john --format=RAR5 --incremental=alnum --min-length=6 --max-length=8 hash.txt"
echo "   john --format=RAR5 --incremental=alnum --min-length=8 --max-length=10 hash.txt"
echo ""

echo "3️⃣  ТОЛЬКО БУКВЫ (без цифр)"
echo "   Если пароль состоит только из букв:"
echo "   john --format=RAR5 --incremental=alpha hash.txt"
echo ""

echo "4️⃣  ВСЕ ASCII СИМВОЛЫ (включая спецсимволы)"
echo "   Если пароль содержит спецсимволы (!@#$% и т.д.):"
echo "   john --format=RAR5 --incremental=ascii --min-length=4 --max-length=6 hash.txt"
echo ""

echo "5️⃣  ИСПОЛЬЗОВАТЬ СЛОВАРЬ (если пароль - слово)"
echo "   Скачайте популярный словарь (например, rockyou.txt):"
echo "   john --format=RAR5 --wordlist=rockyou.txt hash.txt"
echo ""

echo "6️⃣  МАСКА (если знаете часть пароля)"
echo "   Например, если знаете, что пароль начинается с '123':"
echo "   john --format=RAR5 --mask='123?d?d?d' hash.txt"
echo "   (где ?d = цифра, ?l = буква, ?u = заглавная буква)"
echo ""

echo "7️⃣  ПОЛНЫЙ БРУТФОРС (самый медленный, но находит всё)"
echo "   ⚠️  Может занять дни или недели:"
echo "   john --format=RAR5 hash.txt"
echo ""

echo "========================================"
echo "📋 РЕКОМЕНДАЦИИ:"
echo ""
echo "1. Сначала попробуйте метод 1 (только цифры) - самый быстрый"
echo "2. Если не помогло - увеличьте длину (метод 2)"
echo "3. Если знаете что-то о пароле - используйте маску (метод 6)"
echo "4. Если пароль - слово - используйте словарь (метод 5)"
echo ""

echo "💾 Для сохранения прогресса используйте --session:"
echo "   john --format=RAR5 --incremental=digits --session=digits_crack hash.txt"
echo ""

echo "🔄 Для продолжения прерванного процесса:"
echo "   john --restore=digits_crack"
echo ""
















