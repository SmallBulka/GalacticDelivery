# Galactic Delivery

Космическая 3D-игра-курьер на **React + Vite + Babylon.js + Havok**.  
Вы управляете кораблём, следите за энергией, собираете топливные контейнеры и выполняете задания на планетах.


## Запуск

Нужны **Node.js 18+** и npm.

```bash
npm install
npm run dev
```

Откройте адрес из терминала (обычно `http://localhost:5173`).

Сборка:

```bash
npm run build
npm run preview
```

## Деплой на GitHub Pages

Репозиторий на GitHub должен называться **`GalacticDelivery`** — в `vite.config.ts` указан `base: '/GalacticDelivery/'`.

### Первый раз

1. Создайте пустой репозиторий на [github.com/new](https://github.com/new) с именем `GalacticDelivery`.
2. Привяжите remote и отправьте код:

```bash
git remote add origin https://github.com/<ваш-логин>/GalacticDelivery.git
git push -u origin main
```

3. На GitHub: **Settings → Pages → Build and deployment → Source** → выберите **Deploy from a branch**.
4. Branch: **`gh-pages`**, folder: **`/ (root)`**.
5. После `npm run deploy` сайт будет доступен по адресу:

`https://SmallBulka.github.io/GalacticDelivery/`

> **Важно:** не выбирайте ветки `main` или `old-code` — там исходники, а не сборка.  
> Ошибка `404 src/main.tsx` как раз означает, что Pages отдаёт dev-версию `index.html`.

### Автодеплой через GitHub Actions (опционально)

Если push в `main` прошёл успешно: **Settings → Pages → Source → GitHub Actions**.

### Ручной деплой

```bash
npm run deploy
```

Затем подождите 1–2 минуты и откройте:

`https://SmallBulka.github.io/GalacticDelivery/`

### Если видите белый экран или 404

1. Открывайте URL **с `/GalacticDelivery/`** в конце (не корень github.io).
2. Жёсткое обновление: **Ctrl+Shift+R**.
3. Проверьте, что в Pages выбрана ветка **`gh-pages`**, а не `main`.

## Как играть

1. **Энергия** тратится в полёте (полоска / процент на спидометре слева внизу).  
   На нуле тяга отключается — нажмите **R**, чтобы сбросить позицию и заряд.
2. **Банки** рядом с кораблём пополняют энергию на **+10%**.
3. **Задания** — планеты с цветной атмосферой и кольцом. Список слева; маркер над кораблём указывает цель.
4. После загрузки при первом запуске откроется короткое введение. Полная справка — кнопка **«?»**.

### Управление

| Клавиши | Действие |
|--------|----------|
| W / S | вперёд / назад |
| A / D | рысканье |
| ↑ ↓ ← → | тангаж и крен |
| 1 | камера от первого лица |
| 2 | камера от третьего лица |
| R | перезапуск (позиция + заряд) |

Геймпад: левый стик — тяга и рысканье, правый — тангаж и крен.  
Громкость и параметры полёта — **«⚙ Настройки»**.

## Стек

- React 19, Vite 6, TypeScript  
- `@babylonjs/core` / gui / loaders  
- `@babylonjs/havok` (физика)

## Структура (кратко)

```
src/babylon/     — сцена, корабль, планеты, квесты, HUD
public/model/    — GLB модели
public/textures/ — текстуры и skybox
public/audio/    — музыка и SFX
```
