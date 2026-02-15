# 🚀 Быстрый старт: John the Ripper для RAR

## Шаг 1: Установка Homebrew

Откройте терминал и выполните:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

**Вам потребуется:**
- Ввести пароль администратора
- Нажать Enter для подтверждения

После установки выполните (для Apple Silicon Mac):

```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zshrc
eval "$(/opt/homebrew/bin/brew shellenv)"
```

Или для Intel Mac:

```bash
echo 'eval "$(/usr/local/bin/brew shellenv)"' >> ~/.zshrc
eval "$(/usr/local/bin/brew shellenv)"
```

## Шаг 2: Установка John the Ripper

```bash
brew install john-jumbo
```

## Шаг 3: Проверка установки

```bash
john --version
```

Должна отобразиться версия, например: `John the Ripper 1.9.0-jumbo-1`

## Шаг 4: Использование

### Извлечь хеш из RAR:

```bash
rar2john ваш_файл.rar > hash.txt
```

### Подобрать пароль:

```bash
# Быстрый способ - словарная атака
john --wordlist=/usr/share/dict/words hash.txt

# Или брутфорс (медленнее)
john hash.txt
```

### Показать найденный пароль:

```bash
john --show hash.txt
```

## 📋 Полная инструкция

Смотрите файл `JOHN_RIPPER_GUIDE.md` для подробной документации.
















