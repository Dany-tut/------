#!/bin/bash

# Запуск монитора в фоне с логированием

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_FILE="$HOME/word_password_monitor.log"

echo "🚀 Запуск монитора в фоне..."
echo "📝 Логи сохраняются в: $LOG_FILE"
echo ""

# Запускаем монитор в фоне
nohup "$SCRIPT_DIR/monitor_word_passwords.sh" >> "$LOG_FILE" 2>&1 &

MONITOR_PID=$!

echo "✅ Монитор запущен (PID: $MONITOR_PID)"
echo ""
echo "💡 Команды для управления:"
echo "   - Просмотр логов: tail -f $LOG_FILE"
echo "   - Остановить монитор: kill $MONITOR_PID"
echo "   - Проверить статус: ps aux | grep monitor_word_passwords"
echo ""

# Показываем последние строки лога
sleep 2
if [ -f "$LOG_FILE" ]; then
    echo "📋 Последние строки лога:"
    tail -5 "$LOG_FILE"
fi
















