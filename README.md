# Fisle

Пошаговая гексагональная 3D-стратегия по мотивам **Antiyoy**: одиночная игра против ИИ, локальный хотсит на одном устройстве, онлайн-мультиплеер с комнатами по коду и паролю, туман войны и дипломатия.

> Оригинальная игра: [Antiyoy by yiotro](https://github.com/yiotro/Antiyoy)

Пример конфигурации контейнера:

## Docker Compose (`docker-compose.yml`)

```yaml
services:
  fisle:
    image: shtrmx/fisle-game:latest
    container_name: fisle
    ports:
      - "${PORT:-3000}:3000"
    environment:
      NODE_ENV: production
      PORT: 3000
      MAX_ROOMS: ${MAX_ROOMS:-100}
      MAX_ROOMS_PER_PLAYER: ${MAX_ROOMS_PER_PLAYER:-3}
    deploy:
      resources:
        limits:
          cpus: "${CPU_LIMIT:-1.0}"
          memory: "${MEMORY_LIMIT:-512M}"
    restart: unless-stopped
```

## Переменные окружения (`.env`)

```env
FISLE_VERSION=latest
PORT=3000
MAX_ROOMS=100
MAX_ROOMS_PER_PLAYER=3
CPU_LIMIT=1.0
MEMORY_LIMIT=512M
```

## Запуск через `docker run`

```bash
docker run -d \
  --name fisle \
  -p 3000:3000 \
  -e MAX_ROOMS=100 \
  -e MAX_ROOMS_PER_PLAYER=3 \
  --cpus="1.0" \
  --memory="512m" \
  shtrmx/fisle-game:latest
```

## Деплой на [Wispbyte](https://wispbyte.com)

1. В панели **Startup** укажите параметр **`JS_FILE` (Main File)**:
   ```text
   game/dist/server.mjs
   ```
2. Замените **Startup Command** на следующую команду (устанавливает зависимости, собирает статический фронтенд в `game/dist` и серверный бандл, подгружает `.env` и передаёт `PORT`, `MAX_ROOMS`, `MAX_ROOMS_PER_PLAYER`):
   ```bash
   if [[ -d .git ]] && [[ {{AUTO_UPDATE}} == "1" ]]; then git pull; fi; if [[ ! -z ${NODE_PACKAGES} ]]; then /usr/local/bin/npm install ${NODE_PACKAGES}; fi; if [[ ! -z ${UNNODE_PACKAGES} ]]; then /usr/local/bin/npm uninstall ${UNNODE_PACKAGES}; fi; if [[ -f /home/container/package.json ]]; then /usr/local/bin/npm install --include=dev && /usr/local/bin/npm run build; fi; if [[ -f /home/container/.env ]]; then set -a; source /home/container/.env; set +a; fi; NODE_ENV=production PORT=${PORT:-${SERVER_PORT:-3000}} MAX_ROOMS=${MAX_ROOMS:-100} MAX_ROOMS_PER_PLAYER=${MAX_ROOMS_PER_PLAYER:-3} /usr/local/bin/node /home/container/{{JS_FILE}}
   ```
3. (Опционально) Создайте файл `/home/container/.env` в корне контейнера для настройки лимитов и порта:
   ```env
   # Если PORT не указывать, автоматически используется SERVER_PORT от Wispbyte
   # PORT=25565
   MAX_ROOMS=100
   MAX_ROOMS_PER_PLAYER=3
   ```
   > Примечание: значения `0` для `MAX_ROOMS` или `MAX_ROOMS_PER_PLAYER` отключают соответствующий лимит. Сервер также подхватывает `.env` напрямую через `dotenv` из `/home/container/.env` или `/home/container/game/.env`.

