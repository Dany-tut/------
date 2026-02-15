#!/bin/bash

# Полная диагностика процесса подбора пароля

export PATH="/opt/homebrew/bin:$PATH"
export PATH="/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:$PATH"

cd ~/Downloads

echo "🔍 ПОЛНАЯ ДИАГНОСТИКА ПРОЦЕССА ПОДБОРА ПАРОЛЯ"
echo "=========================================="
echo ""

# 1. Проверка файла hash.txt
echo "1️⃣  Проверка файла hash.txt..."
if [ -f "hash.txt" ]; then
    echo "   ✅ Файл hash.txt существует"
    echo "   📋 Содержимое (первые строки):"
    head -2 hash.txt | sed 's/^/      /'
    echo ""
    
    # Проверяем формат хеша
    if grep -q "RAR5" hash.txt || grep -q "\$RAR5" hash.txt; then
        echo "   ✅ Формат хеша: RAR5 (правильно)"
    else
        echo "   ⚠️  Формат хеша может быть неправильным"
    fi
else
    echo "   ❌ Файл hash.txt НЕ НАЙДЕН!"
    echo "   Выполните: rar2john Put_k_ekzemplyaru_blanka_1.rar > hash.txt"
    exit 1
fi
echo ""

# 2. Проверка процесса john
echo "2️⃣  Проверка процесса John the Ripper..."
JOHN_PID=$(pgrep -f "john.*hash.txt" | head -1)
if [ -n "$JOHN_PID" ]; then
    echo "   ✅ Процесс ЗАПУЩЕН (PID: $JOHN_PID)"
    echo ""
    echo "   📊 Детальная информация о процессе:"
    ps -p $JOHN_PID -o pid,pcpu,pmem,etime,command | tail -1 | sed 's/^/      /'
    echo ""
    
    # Проверяем использование CPU
    CPU_USAGE=$(ps -p $JOHN_PID -o pcpu= | tr -d ' ')
    if (( $(echo "$CPU_USAGE > 50" | bc -l) )); then
        echo "   ✅ CPU использование: ${CPU_USAGE}% (процесс активно работает)"
    elif (( $(echo "$CPU_USAGE > 0" | bc -l) )); then
        echo "   ⚠️  CPU использование: ${CPU_USAGE}% (процесс работает, но медленно)"
    else
        echo "   ❌ CPU использование: 0% (процесс может быть зависшим)"
    fi
    
    # Проверяем время работы
    RUNTIME=$(ps -p $JOHN_PID -o etime= | tr -d ' ')
    echo "   ⏱️  Время работы: $RUNTIME"
else
    echo "   ❌ Процесс НЕ ЗАПУЩЕН!"
    echo "   Запустите: john --format=RAR5 --incremental=alnum --min-length=4 --max-length=6 --session=rar_crack hash.txt"
fi
echo ""

# 3. Проверка recovery файла
echo "3️⃣  Проверка recovery файла..."
if [ -f "$HOME/.john/john.rec" ]; then
    echo "   ✅ Recovery файл существует"
    if [ -f "$HOME/.john/john.rec.lock" ]; then
        echo "   ⚠️  Recovery файл ЗАБЛОКИРОВАН (может быть проблемой)"
    else
        echo "   ✅ Recovery файл не заблокирован (всё ОК)"
    fi
else
    echo "   ℹ️  Recovery файл не создан (это нормально для новой сессии)"
fi
echo ""

# 4. Проверка сессии
echo "4️⃣  Проверка сессии rar_crack..."
if [ -f "$HOME/.john/rar_crack.rec" ]; then
    echo "   ✅ Файл сессии существует"
    FILE_SIZE=$(stat -f%z "$HOME/.john/rar_crack.rec" 2>/dev/null || stat -c%s "$HOME/.john/rar_crack.rec" 2>/dev/null)
    if [ "$FILE_SIZE" -gt 0 ]; then
        echo "   ✅ Файл сессии не пустой (прогресс сохраняется)"
    else
        echo "   ⚠️  Файл сессии пустой"
    fi
else
    echo "   ℹ️  Файл сессии ещё не создан (это нормально в начале работы)"
fi
echo ""

# 5. Проверка результата
echo "5️⃣  Проверка результата подбора..."
RESULT=$(john --show hash.txt 2>&1)
if echo "$RESULT" | grep -q "1 password hash cracked"; then
    echo "   🎉 ПАРОЛЬ НАЙДЕН!"
    echo ""
    echo "$RESULT" | sed 's/^/      /'
elif echo "$RESULT" | grep -q "0 password hashes cracked"; then
    echo "   ⏳ Пароль пока не найден (процесс продолжается...)"
    echo "   Это нормально - подбор может занять время"
else
    echo "   ℹ️  Статус: процесс работает"
fi
echo ""

# 6. Проверка команд john
echo "6️⃣  Проверка доступности команд..."
if command -v john &> /dev/null; then
    echo "   ✅ Команда 'john' доступна"
    JOHN_VERSION=$(john 2>&1 | head -1)
    echo "      $JOHN_VERSION"
else
    echo "   ❌ Команда 'john' НЕ НАЙДЕНА!"
fi

if command -v rar2john &> /dev/null; then
    echo "   ✅ Команда 'rar2john' доступна"
else
    echo "   ⚠️  Команда 'rar2john' не найдена в PATH"
    echo "      Проверьте: export PATH=\"/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:\$PATH\""
fi
echo ""

# 7. Итоговая оценка
echo "=========================================="
echo "📋 ИТОГОВАЯ ОЦЕНКА:"
echo ""

if [ -n "$JOHN_PID" ]; then
    CPU_USAGE=$(ps -p $JOHN_PID -o pcpu= | tr -d ' ')
    if (( $(echo "$CPU_USAGE > 50" | bc -l) )); then
        echo "✅ ВСЁ РАБОТАЕТ ПРАВИЛЬНО!"
        echo ""
        echo "Процесс активно подбирает пароль."
        echo "Оставьте его работать и периодически проверяйте результат:"
        echo "  john --show hash.txt"
    else
        echo "⚠️  Процесс работает, но медленно"
        echo "Возможно, пароль сложный или процесс только начался"
    fi
else
    echo "❌ Процесс не запущен!"
    echo "Запустите процесс подбора пароля"
fi

echo ""
















