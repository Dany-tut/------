#!/bin/bash

# Запуск визуального монитора подбора паролей

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "🎨 Запуск визуального монитора подбора паролей..."
echo ""

# Проверяем Python
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 не найден. Установите Python3 для работы монитора."
    exit 1
fi

# Проверяем, не запущен ли уже сервер
if lsof -Pi :8888 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo "⚠️  Сервер уже запущен на порту 8888"
    echo "   Откройте браузер: http://localhost:8888/monitor.html"
    echo ""
    read -p "Перезапустить сервер? (y/n): " restart
    if [ "$restart" = "y" ]; then
        pkill -f "monitor_server.py"
        sleep 2
    else
        exit 0
    fi
fi

echo "🚀 Запуск веб-сервера..."
echo ""

# Запускаем сервер в фоне
python3 monitor_server.py > monitor_server.log 2>&1 &
SERVER_PID=$!

echo "✅ Сервер запущен (PID: $SERVER_PID)"
echo ""
echo "📱 Монитор будет открыт в браузере автоматически"
echo "   Или откройте вручную: http://localhost:8888/monitor.html"
echo ""
echo "💡 Команды для управления:"
echo "   - Остановить сервер: kill $SERVER_PID"
echo "   - Просмотр логов: tail -f monitor_server.log"
echo ""

sleep 3

# Проверяем, что сервер запустился
if ps -p $SERVER_PID > /dev/null; then
    echo "✅ Всё готово! Монитор должен открыться в браузере."
else
    echo "❌ Ошибка запуска сервера. Проверьте логи:"
    cat monitor_server.log
fi
















