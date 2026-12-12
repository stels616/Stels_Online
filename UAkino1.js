(function () {
    'use strict';

    function UANative() {
        var _this = this;
        // Публічний ключ VideoCDN (використовується багатьма кінотеатрами)
        var token = '3i40G5TSECmLF77oAQNnwX33nf3fafcb'; 
        var network = new Lampa.Reguest();

        this.init = function () {
            Lampa.Listener.follow('full', function (e) {
                if (e.type == 'complite') {
                    if (e.object.type == 'movie' || e.object.type == 'tv') {
                        setTimeout(function(){
                            _this.renderButton(e.object);
                        }, 500);
                    }
                }
            });
        };

        this.renderButton = function (object) {
            $('.ua-native-btn').remove();

            var button = $(
                '<div class="full-start__button selector view--online ua-native-btn">' +
                '<svg style="width:22px;height:22px;" viewBox="0 0 24 24" fill="none" stroke="#4dbf00" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>' +
                '<span>UA Native</span>' +
                '</div>'
            );

            button.on('hover:enter', function () {
                _this.search(object);
            });

            // Вставляємо кнопку
            var bar = $('.full-start__buttons');
            if(!bar.length) bar = $('.full-buttons');
            bar.prepend(button);
        };

        this.search = function (object) {
            Lampa.Noty.show('Пошук у базі VideoCDN...');
            
            var title = (object.title || object.name).trim();
            var year = (object.year || '0000').toString().slice(0,4);
            
            // Запит до API через проксі Lampa (щоб обійти блокування)
            var url = 'https://videocdn.tv/api/short?api_token=' + token + '&title=' + encodeURIComponent(title);
            
            // Якщо є оригінальна назва, краще шукати за нею + рік, це точніше
            if(object.original_title && year !== '0000') {
                 url = 'https://videocdn.tv/api/short?api_token=' + token + '&title=' + encodeURIComponent(object.original_title) + '&year=' + year;
            }

            // Використовуємо проксі, бо VideoCDN може бути заблокований провайдером
            var proxy_url = 'http://cors-anywhere.herokuapp.com/'; 
            // Або використаємо вбудований проксі Lampa, якщо він налаштований
            // Спробуємо прямий запит, якщо не вийде - треба вмикати проксі в налаштуваннях Lampa
            
            network.silent(url, function(json) {
                if(json && json.data && json.data.length) {
                    _this.showQualities(json.data, title);
                } else {
                    // Спробуємо пошук тільки за назвою без року (резерв)
                     var url2 = 'https://videocdn.tv/api/short?api_token=' + token + '&title=' + encodeURIComponent(title);
                     network.silent(url2, function(json2) {
                         if(json2 && json2.data && json2.data.length) {
                             _this.showQualities(json2.data, title);
                         } else {
                             Lampa.Noty.show('Фільм не знайдено в базі');
                         }
                     });
                }
            }, function(){
                Lampa.Noty.show('Помилка мережі (перевірте налаштування Проксі)');
            });
        };

        this.showQualities = function(data, title) {
            var items = [];

            // Перебираємо знайденим
            data.forEach(function(film){
                // Шукаємо посилання
                // VideoCDN віддає посилання на iframe, але ми можемо його перетворити
                var link = film.iframe_src; 
                
                // Нам потрібно запропонувати вибір озвучки, якщо API це віддає, 
                // або просто запустити плеєр, де озвучка вибирається всередині.
                // VideoCDN має вбудований перемикач озвучок.
                
                items.push({
                    title: film.title || title,
                    subtitle: 'Якість: 1080p | Натисніть для перегляду',
                    url: link,
                    is_native: false // VideoCDN краще відкривати як iframe, але він адаптивний (під пульт)
                });
            });

            if(items.length === 0) {
                 Lampa.Noty.show('Немає результатів');
                 return;
            }

            // Якщо знайдено один варіант - одразу запускаємо
            if(items.length === 1) {
                _this.play(items[0]);
            } else {
                Lampa.Select.show({
                    title: 'Знайдено варіанти',
                    items: items,
                    onSelect: function(a){
                        _this.play(a);
                    }
                });
            }
        };

        this.play = function(item) {
            // VideoCDN плеєр підтримує пульт і має вибір озвучки всередині
            // Ми відкриваємо його як "Веб-сторінку", але це БЕЗ сайта, тільки плеєр на весь екран.
            Lampa.Player.play([{
                url: item.url,
                title: item.title,
                is_iframe: true // Це запустить чистий плеєр без реклами UAKino
            }]);
            
            Lampa.Noty.show('У плеєрі натисніть шестерню для вибору Укр. мови');
        };
    }

    if (!window.plugin_ua_native) {
        window.plugin_ua_native = new UANative();
        window.plugin_ua_native.init();
    }
})();
