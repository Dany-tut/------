# Установка OpenSSL для John the Ripper

## Проблема
John the Ripper требует заголовки OpenSSL для компиляции, но на macOS по умолчанию установлен LibreSSL.

## Решение 1: Установить OpenSSL через Homebrew (требует пароль)

```bash
brew install openssl
```

Затем перекомпилировать John the Ripper с указанием пути:
```bash
cd ~/john_install/john-1.9.0-jumbo-1/src
./configure --with-openssl=/opt/homebrew/opt/openssl
make -sj$(sysctl -n hw.ncpu)
```

## Решение 2: Использовать готовый бинарник

Скачать готовый бинарник John the Ripper для macOS (если доступен).

## Решение 3: Использовать альтернативные инструменты

- **Hashcat** (требует GPU, но быстрее)
- **RAR Password Recovery** (платный, но простой)
- Онлайн-сервисы для подбора паролей

## Решение 4: Простой перебор вручную

Если пароль простой, можно написать простой скрипт на Python/Node.js для перебора.
















