# ✅ Homebrew установлен! Что делать дальше?

## Шаг 1: Добавить Homebrew в PATH

Выполните в терминале:

```bash
eval "$(/opt/homebrew/bin/brew shellenv)"
```

Или для постоянного добавления (чтобы не вводить каждый раз):

```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zshrc
source ~/.zshrc
```

## Шаг 2: Установить John the Ripper

```bash
brew install john-jumbo
```

Это займёт несколько минут.

## Шаг 3: Проверить установку

```bash
john --version
rar2john --help
```

Должны увидеть версию и справку.

## Шаг 4: Подобрать пароль для вашего RAR файла

```bash
# Перейти в директорию с файлом
cd ~/Downloads

# Извлечь хеш из RAR
rar2john Put_k_ekzemplyaru_blanka_1.rar > hash.txt

# Подобрать пароль (словарная атака - быстрее)
john --wordlist=/usr/share/dict/words hash.txt

# Показать найденный пароль
john --show hash.txt
```

## 💡 Полезные команды

- **Проверить прогресс:** `john --status`
- **Продолжить позже:** `john --restore`
- **Ограничить длину пароля:** `john --min-length=4 --max-length=6 hash.txt`
- **Использовать несколько ядер:** `john --fork=4 hash.txt`
















