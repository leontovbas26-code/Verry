// Онлайн-счётчик Verry (мгновенный, через SSE — длинные соединения).
//
// Как это работает:
// 1. Каждая открытая страница сайта (каталог, корзина, кабинет) один раз
//    подключается к серверу и держит соединение открытым.
// 2. Сервер считает открытые соединения: одно соединение = один посетитель
//    (одна открытая вкладка).
// 3. Как только кто-то зашёл или закрыл вкладку, сервер сразу рассылает всем
//    новое число в формате:  data: {"online":2}
// 4. Цифра показывается только в кабинете администратора
//    (элемент #admin-online-counter в cabinet/index.html). На остальных
//    страницах элемента нет — они только «считаются», ничего не показывая.
//
// Контракт с бекендом (реализуется в репозитории сервера, см. ONLINE_COUNTER.md):
//   GET /api/online/stream  -> text/event-stream, события вида {"online": N}
//
// Если сервер недоступен или эндпоинт ещё не добавлен, счётчик честно
// показывает «—», а каталог/корзина/кабинет продолжают работать как раньше:
// EventSource сам переподключается, а все ошибки глушатся try/catch.
(function () {
    'use strict';

    // Базовый адрес бекенда — тот же, что API_URL в страницах сайта.
    var ONLINE_STREAM_URL = 'https://verry-server.onrender.com/api/online/stream';

    try {
        // Не поддерживается браузером (очень старые) — тихо пропускаем.
        if (typeof EventSource === 'undefined') return;

        // Защита от двойного подключения, если скрипт подключён дважды.
        if (window.__verryOnlineSource) return;

        var counter = document.getElementById('admin-online-counter');

        var source = new EventSource(ONLINE_STREAM_URL);
        window.__verryOnlineSource = source;

        source.onmessage = function (event) {
            try {
                var data = JSON.parse(event.data);
                if (counter && typeof data.online === 'number') {
                    counter.textContent = data.online;
                }
            } catch (e) { /* сообщение не того формата — игнорируем */ }
        };

        source.onerror = function () {
            // Соединение потеряно (сервер спит на Render / эндпоинта ещё нет).
            // EventSource переподключится сам — пока показываем честный прочерк.
            if (counter) counter.textContent = '—';
        };
    } catch (e) { /* онлайн-счётчик не должен ломать страницу */ }
})();
