# PixelPeel

Магазин скинов для CS2, Rust и Team Fortress 2. Откройте [страницу](public/index.html) в браузере или запустите `npm run dev` и перейдите на http://127.0.0.1:5389/. Для локального сервера нужен Python 3. Для сборки нужен Node.js. Установка пакетов не требуется.

На [главной](public/index.html) изначально показаны восемь товаров. В [полном каталоге](public/catalog.html) сразу доступен весь ассортимент. Команда `python3 tests/catalog.py` после сборки проверяет переходы, фильтры и сохранение корзины и избранного.

Команда `npm run build` проверяет идентификаторы, цены, изображения и синтаксис скриптов, затем копирует сайт в `dist/`. После сборки в окружении с Playwright и Chrome можно проверить заставку командой `python3 tests/loading.py`, появление элементов при прокрутке командой `python3 tests/scroll.py` и покупку командой `python3 tests/storefront.py`. Команда `python3 tests/responsive.py` проверяет адаптивную вёрстку, свайп в подборке Float, покупку касанием и поворот экрана с открытой корзиной. Команда `python3 tests/hero.py` проверяет автоматический показ карточек города, ручное управление и паузу.

[Видео загрузки](preview/loading.mp4) и [анимации главной](preview/entrances.mp4) записаны в Chrome.

## Данные

- В [Chips](https://github.com/VV-organization/chips-storefront/blob/main/frontend/src/data/catalog.json) взяты 68 предметов CS2, включая 17 Factory New. Снимок от 9 сентября 2026 года. Исходная цена умножается на курс рубля из записи и делится на 1,6.
- Из [Rust](https://vv-organization.github.io/wraply/catalog-data/rust.json) и [TF2](https://vv-organization.github.io/wraply/catalog-data/tf2.json) взято по 16 позиций. Цены пересчитаны из Wraps по отношению 1,8 / 1,6. [В Wraply](https://vv-organization.github.io/wraply/) также взяты комиссия 5% для Steam и формат Steam ID из 17 цифр.
- Цены в `public/catalog.js` и остаток Peels хранятся в сотых долях. Стоимость пополнения округляется до копейки. Каталог статический, без проверки текущих остатков.
- Оформление опирается на [Ethiack](https://ethiack.com/). Для локального просмотра использованы [видеофон города](https://ethiack.com/media-proxy/ethiack/2026-08-04T09-17-31.590Z-2026-06-29T11-26-06.102Z-ethiack-header.mp4) и кадр из него. Право публичного использования видео не подтверждено. Перед публикацией подтвердите права или замените видео и постер. Лицензии шрифтов лежат в `public/fonts/`.

## Метки города и витрина

На городских метках показаны Demonic Deer Skull, Popstar Nailgun, The Shooting Star, Pumpkin Hammer, The Bread Bite и Abyss SAP. В мобильной версии видны первые три. В каталог также добавлены Warhawk Grenade Launcher (Minimal Wear), Pyro Shark, Paititi Bone Knife и Rainbow Pony Thompson. Этих десяти названий нет в проверенных выгрузках Rust и TF2 для Wraply, Gems и Chips.

Изображения взяты с торговой площадки Steam. Адреса исходников сохранены рядом с файлами WebP. Рублёвые цены из [Rust](https://rust.tm/api/v2/prices/RUB.json) и [TF2](https://tf2.tm/api/v2/prices/RUB.json) от 20 декабря 2026 года разделены на 1,6 и округлены до сотой доли Peels.

## Сувенирные предметы CS2

В каталоге сохранены сувенирные варианты AWP | Corticera, AK-47 | Fire Serpent, Glock-18 | Gold Toof, FAMAS | Bad Trip, SSG 08 | Turbo Peek и MAC-10 | Stalker.

Изображения Steam и редкость взяты из [CSGO-API](https://github.com/ByMykel/CSGO-API/blob/main/public/api/en/skins.json). Это иллюстрации покрытия без наклеек конкретного экземпляра. Значения Float для этих записей отсутствуют, поэтому они не попадают в подборку по износу. За основу цены взят [рублёвый снимок Market.CSGO](https://market.csgo.com/api/v2/prices/RUB.json) от 20 декабря 2026 года. Цены конкретных позиций зависят от состояния и не подтверждают наличие товара в PixelPeel.

## Границы реализации

Это локальный интерфейс. Пополнение, списание и история работают в браузере через localStorage с ключом pixelpeel-v1. Баланс, избранное, корзина и сохранённая ссылка обмена привязаны к браузеру и адресу сайта. Steam ID проверяется только по формату. Реальных денежных операций, отправки предметов и авторизации Steam нет.

До запуска нужны серверные учётные записи, актуальный каталог, серверная проверка цен, остатков и баланса, подключение платежей, Steam и выдачи предметов. Локальные данные нельзя использовать для подтверждения платежей или заказов.
