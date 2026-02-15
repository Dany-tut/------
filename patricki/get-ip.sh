#!/bin/bash
# Скрипт для получения IP адреса для доступа к приложению с мобильного устройства

echo "🌐 IP адреса для доступа к приложению:"
echo ""
echo "Локальный доступ: http://localhost:3002"
echo ""

# Получаем IP адреса
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    IP=$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo "не найден")
    echo "Доступ с мобильного устройства:"
    echo "http://$IP:3002"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux
    IP=$(hostname -I | awk '{print $1}')
    echo "Доступ с мобильного устройства:"
    echo "http://$IP:3002"
else
    echo "Пожалуйста, найдите IP адрес вашего компьютера вручную"
fi

echo ""
echo "📱 Убедитесь, что мобильное устройство находится в той же Wi-Fi сети"



















