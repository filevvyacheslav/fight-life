/**
 * Основные скрипты интернет-магазина FIGHT LIFE
 * Стек: jQuery, Swiper (единая инициализация для всех слайдеров)
 * Все селекторы для скриптов используют префикс js-*
 */
(function ($) {
  'use strict';

  var DESKTOP_BREAKPOINT = 1200;

  /**
   * Обновляет CSS-переменную --header-height актуальной высотой нижней части шапки,
   * чтобы полноэкранное мобильное меню раскрывалось строго под шапкой.
   */
  function syncHeaderHeight() {
    var $headerBottom = $('.js-header-bottom');
    if (!$headerBottom.length) {
      return;
    }

    var height = Math.round($headerBottom.outerHeight());
    if (height > 0) {
      document.documentElement.style.setProperty('--header-height', height + 'px');
    }
  }

  /**
   * Инициализация полноэкранного меню (Планшет / Мобильный)
   */
  function initMobileMenu() {
    var $header = $('.js-header');
    var $toggleBtn = $('.js-menu-toggle');
    var $menuPanel = $('.js-menu-panel');
    var $body = $('body');

    if (!$header.length || !$toggleBtn.length || !$menuPanel.length) {
      return;
    }

    function openMenu() {
      syncHeaderHeight();
      $header.addClass('is-menu-open');
      $toggleBtn
        .addClass('is-active')
        .attr('aria-expanded', 'true')
        .attr('aria-label', 'Menü schließen');
      $menuPanel.attr('aria-hidden', 'false');
      $body.addClass('is-scroll-locked');
    }

    function closeMenu() {
      if (!$header.hasClass('is-menu-open')) {
        return;
      }

      $header.removeClass('is-menu-open');
      $toggleBtn
        .removeClass('is-active')
        .attr('aria-expanded', 'false')
        .attr('aria-label', 'Menü öffnen');
      $body.removeClass('is-scroll-locked');

      if ($(window).width() < DESKTOP_BREAKPOINT) {
        $menuPanel.attr('aria-hidden', 'true');
      } else {
        $menuPanel.removeAttr('aria-hidden');
      }
    }

    function updateAriaForViewport() {
      syncHeaderHeight();
      if ($(window).width() >= DESKTOP_BREAKPOINT) {
        closeMenu();
        $menuPanel.removeAttr('aria-hidden');
      } else if (!$header.hasClass('is-menu-open')) {
        $menuPanel.attr('aria-hidden', 'true');
      }
    }

    $toggleBtn.on('click', function () {
      if ($header.hasClass('is-menu-open')) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    // Закрытие мобильного меню при переходе по якорной ссылке
    $menuPanel.on('click', '.js-nav-link', function () {
      if ($(window).width() < DESKTOP_BREAKPOINT) {
        closeMenu();
      }
    });

    // Закрытие по клавише Escape (если открыт выбор языка — сначала закрывается он)
    $(document).on('keydown.flMobileMenu', function (event) {
      if (event.key === 'Escape' && $header.hasClass('is-menu-open')) {
        if ($('.js-lang-switcher.is-open').length) {
          return;
        }
        closeMenu();
        $toggleBtn.trigger('focus');
      }
    });

    $(window).on('resize.flMobileMenu', updateAriaForViewport);
    updateAriaForViewport();
  }

  /**
   * Инициализация переключателя языка (4 языка: DE, ES, EN, FR)
   */
  function initLangSwitcher() {
    var $switchers = $('.js-lang-switcher');
    if (!$switchers.length) {
      return;
    }

    // На file:// используется встроенный фолбэк-спрайт (#id), на http/https — внешний assets/img/sprite.svg
    var spritePath = window.location.protocol === 'file:' ? '' : 'assets/img/sprite.svg';

    function closeAllSwitchers() {
      $switchers.each(function () {
        var $switcher = $(this);
        $switcher.removeClass('is-open');
        $switcher.find('.js-lang-toggle').attr('aria-expanded', 'false');
      });
    }

    $switchers.each(function () {
      var $switcher = $(this);
      var $toggle = $switcher.find('.js-lang-toggle');
      var $code = $switcher.find('.js-lang-current-code');
      var $flagUse = $switcher.find('.js-lang-current-flag use');
      var $options = $switcher.find('.js-lang-option');

      if (!$toggle.length || !$options.length) {
        return;
      }

      $toggle.on('click', function (event) {
        event.stopPropagation();
        var isOpen = $switcher.hasClass('is-open');
        closeAllSwitchers();

        if (!isOpen) {
          $switcher.addClass('is-open');
          $toggle.attr('aria-expanded', 'true');
        }
      });

      $options.on('click', function () {
        var $option = $(this);
        var langCode = String($option.data('lang') || '').toUpperCase();
        var flagIcon = String($option.data('flag') || '');

        if (langCode && $code.length) {
          $code.text(langCode);
        }

        if (flagIcon && $flagUse.length) {
          $flagUse.attr('href', spritePath + '#' + flagIcon);
        }

        // Обновление активного пункта и перенос стрелки-индикатора
        $options.removeClass('is-active').attr('aria-selected', 'false');
        $option.addClass('is-active').attr('aria-selected', 'true');

        // Закрытие списка после выбора языка
        closeAllSwitchers();

        // Событие для последующей интеграции с WPML / Polylang на WordPress
        $switcher.trigger('fl:languageChanged', [{ code: langCode }]);
      });
    });

    // Закрытие при клике вне блока переключателя
    $(document).on('click.flLangSwitcher', function (event) {
      if (!$(event.target).closest('.js-lang-switcher').length) {
        closeAllSwitchers();
      }
    });

    // Закрытие по клавише Escape
    $(document).on('keydown.flLangSwitcher', function (event) {
      if (event.key === 'Escape' && $switchers.hasClass('is-open')) {
        closeAllSwitchers();
      }
    });
  }

  /**
   * Инициализация формы поиска в шапке
   */
  function initHeaderSearch() {
    var $form = $('.js-search-form');
    if (!$form.length) {
      return;
    }

    var $input = $form.find('.js-search-input');

    $form.on('submit', function (event) {
      if (!$input.length) {
        return;
      }

      var query = $.trim($input.val());
      if (!query) {
        // Не отправляем пустой запрос; возвращаем фокус в поле ввода
        event.preventDefault();
        $input.trigger('focus');
      }
    });
  }

  /**
   * Проверка счётчиков корзины и избранного (скрытие бейджа при 0 для WordPress)
   */
  function initHeaderCounters() {
    var $badges = $('.js-header-badge');
    if (!$badges.length) {
      return;
    }

    $badges.each(function () {
      var $badge = $(this);
      var count = parseInt($.trim($badge.text()), 10);
      if (isNaN(count) || count <= 0) {
        $badge.addClass('is-empty');
      } else {
        $badge.removeClass('is-empty');
      }
    });
  }

  /**
   * Форматирование числа с ведущим нулём (1 -> "01")
   */
  function padTwo(num) {
    return num < 10 ? '0' + num : String(num);
  }

  /**
   * Индивидуальные пресеты параметров для слайдеров проекта (единая инициализация Swiper)
   */
  var SWIPER_PRESETS = {
    hero: function ($slider) {
      var $prevBtn = $slider.find('.js-hero-prev');
      var $nextBtn = $slider.find('.js-hero-next');
      var $currentEl = $slider.find('.js-hero-current');
      var $totalEl = $slider.find('.js-hero-total');
      var $trackLeft = $slider.find('.js-hero-track-left');
      var $trackRight = $slider.find('.js-hero-track-right');
      var $fillLeft = $slider.find('.js-hero-fill-left');
      var $fillRight = $slider.find('.js-hero-fill-right');
      var totalSlides = $slider.find('.swiper-wrapper > .swiper-slide').length;

      if ($totalEl.length && totalSlides > 0) {
        $totalEl.text('/' + padTwo(totalSlides));
      }

      function updateCounter(swiper) {
        if ($currentEl.length) {
          $currentEl.text(padTwo((swiper.realIndex || 0) + 1));
        }
      }

      function setProgress(leftScale, rightScale) {
        if ($fillLeft.length) {
          $fillLeft.css('transform', 'scaleX(' + leftScale + ')');
        }
        if ($fillRight.length) {
          $fillRight.css('transform', 'scaleX(' + rightScale + ')');
        }
      }

      return {
        loop: totalSlides > 1,
        speed: 650,
        grabCursor: true,
        autoplay: {
          delay: 6000,
          disableOnInteraction: false
        },
        navigation: {
          prevEl: $prevBtn.length ? $prevBtn[0] : null,
          nextEl: $nextBtn.length ? $nextBtn[0] : null
        },
        on: {
          init: function (swiper) {
            updateCounter(swiper);
            setProgress(0, 0);
          },
          slideChange: function (swiper) {
            updateCounter(swiper);
            setProgress(0, 0);
          },
          // Последовательная заливка за 6 секунд: сначала левый трек (0->100%), затем правый (0->100%)
          autoplayTimeLeft: function (swiper, timeLeft, progress) {
            var elapsed = Math.min(1, Math.max(0, 1 - progress));
            var leftW = $trackLeft.length ? $trackLeft.outerWidth() : 64;
            var rightW = $trackRight.length ? $trackRight.outerWidth() : 400;
            var totalW = leftW + rightW;
            // Доля времени на левый трек пропорциональна ширине, но не менее 15% для визуальной плавности
            var split = totalW > 0 ? Math.min(0.35, Math.max(0.15, leftW / totalW)) : 0.15;

            if (elapsed <= split) {
              setProgress(elapsed / split, 0);
            } else {
              setProgress(1, (elapsed - split) / (1 - split));
            }
          }
        }
      };
    },

    clients: function ($slider) {
      var $section = $slider.closest('.js-clients');
      var $prevBtn = $section.find('.js-clients-prev');
      var $nextBtn = $section.find('.js-clients-next');
      var $pagination = $section.find('.js-clients-pagination');

      return {
        loop: true,
        speed: 500,
        slidesPerView: 'auto',
        slidesPerGroup: 1,
        spaceBetween: 32,
        grabCursor: true,
        navigation: {
          prevEl: $prevBtn.length ? $prevBtn[0] : null,
          nextEl: $nextBtn.length ? $nextBtn[0] : null
        },
        pagination: {
          el: $pagination.length ? $pagination[0] : null,
          clickable: true
        }
      };
    }
  };

  /**
   * Единая инициализация всех слайдеров проекта через Swiper
   */
  function initSwipers() {
    var $sliders = $('.js-swiper');
    if (!$sliders.length || typeof window.Swiper === 'undefined') {
      return;
    }

    $sliders.each(function () {
      var $slider = $(this);
      var presetName = $slider.data('swiper-preset');
      var presetOptions = presetName && SWIPER_PRESETS[presetName]
        ? SWIPER_PRESETS[presetName]($slider)
        : {};
      var customOptions = $slider.data('swiper-options') || {};
      var baseOptions = {
        watchOverflow: true
      };

      // eslint-disable-next-line no-new
      new window.Swiper(this, $.extend(true, {}, baseOptions, presetOptions, customOptions));
    });
  }

  /**
   * Ограничение числа в диапазоне [min, max]
   */
  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  /**
   * Плавная S-кривая (smoothstep) для мягкого кроссфейда слоёв без провала яркости
   */
  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /**
   * Единая скролл-сцена: «О компании» (текст -> галерея) -> «Видеоблок»
   * Секция сохраняет естественную высоту (соседние блоки сверху и снизу всегда видны).
   * Механика без прыжков и без пропусков:
   * 1) Как только блок доходит до центра экрана, на body ставится .is-scene-locked
   *    (overflow: hidden с компенсацией ширины скроллбара) — это мгновенно гасит любую
   *    инерцию браузера ровно на текущем пикселе (0px прыжка, невозможно пролететь мимо).
   * 2) При дальнейшей прокрутке строго по очереди идут фазы:
   *    Фаза 1: прокрутка всего текста до конца (+ короткая пауза);
   *    Фаза 2: горизонтальная прокрутка всех фото галереи (+ короткая пауза);
   *    Фаза 3: плавная смена блока «О компании» на «Видеоблок» (+ фиксация на видео);
   * 3) После показа видео блокировка снимается и страница прокручивается дальше как обычно.
   * Реализовано строго на jQuery.
   */
  function initAboutVideoScene() {
    var $scene = $('.js-about-scene');
    if (!$scene.length) {
      return;
    }

    var $body = $('body');
    var $stage = $scene.find('.about-scene__stage');
    var $aboutLayer = $scene.find('.js-about-layer');
    var $videoLayer = $scene.find('.js-video-layer');
    var $textWrap = $scene.find('.js-about-text-wrap');
    var $textInner = $scene.find('.js-about-text-inner');
    var $gallery = $scene.find('.js-about-gallery');
    var $galleryTrack = $scene.find('.js-about-gallery-track');

    if (!$stage.length || !$aboutLayer.length || !$videoLayer.length) {
      return;
    }

    var metrics = {
      textMaxScroll: 0,
      galleryMaxScroll: 0,
      phase1Dist: 440,
      pause1Dist: 70,
      phase2Dist: 680,
      pause2Dist: 70,
      phase3Dist: 320,
      holdDist: 220,
      totalDist: 1800
    };

    var currentDist = 0;
    var isSceneLocked = false;
    var isAnchorJumping = false;
    var anchorTimer = null;
    var touchStartY = 0;
    var lastRectTop = null;

    function getSceneRect() {
      var el = $scene[0];
      return el ? el.getBoundingClientRect() : null;
    }

    function getTargetTop(rectHeight) {
      var winH = $(window).height();
      return Math.max(24, Math.round((winH - rectHeight) / 2));
    }

    // Фиксация страницы ровно в текущей точке без прыжка и без сдвига ширины от скроллбара
    function lockScene() {
      if (isSceneLocked || $body.hasClass('is-scroll-locked')) {
        return;
      }

      var docEl = document.documentElement;
      var beforeW = docEl.clientWidth;
      isSceneLocked = true;
      $body.addClass('is-scene-locked');
      var shift = docEl.clientWidth - beforeW;
      if (shift > 0) {
        $body.css('padding-right', shift + 'px');
      }
    }

    function unlockScene() {
      if (!isSceneLocked) {
        return;
      }

      isSceneLocked = false;
      $body.removeClass('is-scene-locked');
      if (!$body.hasClass('is-scroll-locked')) {
        $body.css('padding-right', '');
      }
    }

    function renderProgress(dist) {
      currentDist = clamp(dist, 0, metrics.totalDist);

      // Фаза 1: прокрутка описания с 3 строк до самого конца
      var p1 = metrics.phase1Dist > 0 ? clamp(currentDist / metrics.phase1Dist, 0, 1) : 1;
      if ($textInner.length) {
        $textInner.css('transform', 'translate3d(0, ' + (-metrics.textMaxScroll * p1).toFixed(2) + 'px, 0)');
      }
      if ($textWrap.length) {
        $textWrap.toggleClass('is-text-end', p1 >= 0.98 || metrics.textMaxScroll === 0);
      }

      // Фаза 2 (после текста + микро-паузы): прокрутка фотогалереи
      var startP2 = metrics.phase1Dist + metrics.pause1Dist;
      var p2 = metrics.phase2Dist > 0 ? clamp((currentDist - startP2) / metrics.phase2Dist, 0, 1) : 1;
      if ($galleryTrack.length) {
        $galleryTrack.css('transform', 'translate3d(' + (-metrics.galleryMaxScroll * p2).toFixed(2) + 'px, 0, 0)');
      }

      // Фаза 3 (после галереи + микро-паузы): плавная смена на Видеоблок
      var startP3 = startP2 + metrics.phase2Dist + metrics.pause2Dist;
      var p3 = metrics.phase3Dist > 0 ? clamp((currentDist - startP3) / metrics.phase3Dist, 0, 1) : 1;

      var aboutOpacity = 1 - smoothstep(0.08, 0.94, p3);
      var videoOpacity = smoothstep(0.06, 0.92, p3);

      $aboutLayer.css({
        opacity: aboutOpacity.toFixed(3),
        visibility: aboutOpacity <= 0.001 ? 'hidden' : 'visible',
        transform: 'translate3d(0, ' + (-18 * p3).toFixed(2) + 'px, 0)',
        pointerEvents: p3 > 0.5 ? 'none' : 'auto'
      });

      $videoLayer.css({
        opacity: videoOpacity.toFixed(3),
        visibility: videoOpacity <= 0.001 ? 'hidden' : 'visible',
        transform: 'translate3d(0, ' + (20 * (1 - p3)).toFixed(2) + 'px, 0) scale(' + (0.98 + 0.02 * p3).toFixed(4) + ')',
        pointerEvents: p3 > 0.5 ? 'auto' : 'none'
      });
    }

    function recalcMetrics() {
      $stage.css('min-height', '');
      var aboutH = Math.ceil($aboutLayer.outerHeight() || 0);
      var videoCardH = Math.ceil($videoLayer.find('.video-card').outerHeight() || 0);
      $stage.css('min-height', Math.max(aboutH, videoCardH) + 'px');

      var wrapH = $textWrap.length ? $textWrap.innerHeight() : 0;
      var innerH = $textInner.length ? $textInner.outerHeight(true) : 0;
      metrics.textMaxScroll = Math.max(0, Math.ceil(innerH - wrapH));

      var galleryW = $gallery.length ? $gallery.innerWidth() : 0;
      var padLeft = $gallery.length ? parseFloat($gallery.css('padding-left')) || 0 : 0;
      var visibleW = Math.max(0, galleryW - padLeft);
      var trackW = $galleryTrack.length ? $galleryTrack.outerWidth(true) : 0;
      metrics.galleryMaxScroll = Math.max(0, Math.ceil(trackW - visibleW));

      var prevTotal = metrics.totalDist;
      var ratio = prevTotal > 0 ? clamp(currentDist / prevTotal, 0, 1) : 0;

      metrics.phase1Dist = metrics.textMaxScroll > 0 ? Math.max(380, Math.round(metrics.textMaxScroll * 2.6)) : 0;
      metrics.pause1Dist = metrics.phase1Dist > 0 ? 70 : 0;
      metrics.phase2Dist = metrics.galleryMaxScroll > 0 ? Math.max(520, Math.round(metrics.galleryMaxScroll * 0.85)) : 0;
      metrics.pause2Dist = metrics.phase2Dist > 0 ? 70 : 0;
      metrics.phase3Dist = 320;
      metrics.holdDist = 220;
      metrics.totalDist = Math.max(
        1,
        metrics.phase1Dist +
          metrics.pause1Dist +
          metrics.phase2Dist +
          metrics.pause2Dist +
          metrics.phase3Dist +
          metrics.holdDist
      );

      renderProgress(ratio * metrics.totalDist);
    }

    function advanceBy(deltaY) {
      // В фазе текста шаг мягче (~1 строка за щелчок колеса), чтобы весь текст спокойно читался
      var inTextPhase = currentDist < metrics.phase1Dist;
      var step = inTextPhase ? clamp(deltaY, -70, 70) : clamp(deltaY, -125, 125);
      renderProgress(currentDist + step);
    }

    // Обработка колеса / свайпа / клавиш, когда сцена уже зафиксирована или входит в точку фиксации
    function handleDirectionalInput(deltaY) {
      if ($body.hasClass('is-scroll-locked') || isAnchorJumping) {
        return false;
      }

      // Если сцена уже зафиксирована — двигаем строго фазы, а на краях бесшовно отпускаем страницу
      if (isSceneLocked) {
        if (deltaY > 0 && currentDist >= metrics.totalDist) {
          unlockScene();
          return false;
        }
        if (deltaY < 0 && currentDist <= 0) {
          unlockScene();
          return false;
        }
        advanceBy(deltaY);
        return true;
      }

      var rect = getSceneRect();
      if (!rect || rect.height <= 0) {
        return false;
      }

      var targetTop = getTargetTop(rect.height);

      // Если блок уже стоит у центра экрана — фиксируемся на месте без прыжка
      if (deltaY > 0 && currentDist < metrics.totalDist && rect.top <= targetTop && rect.top >= -Math.round(rect.height * 0.25)) {
        lockScene();
        advanceBy(deltaY);
        return true;
      }

      if (deltaY < 0 && currentDist > 0 && rect.top >= targetTop && rect.top <= targetTop + Math.round(rect.height * 0.35)) {
        lockScene();
        advanceBy(deltaY);
        return true;
      }

      return false;
    }

    // Разрешаем preventDefault для wheel и touchmove в jQuery (Chrome по умолчанию passive: true)
    if (!$.event.special.wheel) {
      $.event.special.wheel = {
        setup: function (_, ns, handle) {
          this.addEventListener('wheel', handle, { passive: false });
        },
        teardown: function (_, ns, handle) {
          this.removeEventListener('wheel', handle, { passive: false });
        }
      };
    }
    if (!$.event.special.touchmove) {
      $.event.special.touchmove = {
        setup: function (_, ns, handle) {
          this.addEventListener('touchmove', handle, { passive: false });
        },
        teardown: function (_, ns, handle) {
          this.removeEventListener('touchmove', handle, { passive: false });
        }
      };
    }

    // Колесо мыши / трекпад
    $(window).on('wheel.flAboutScene', function (jqEvent) {
      var e = jqEvent.originalEvent;
      if (!e || Math.abs(e.deltaY) < 0.5) {
        return;
      }

      var deltaY = e.deltaY;
      if (e.deltaMode === 1) {
        deltaY *= 32;
      } else if (e.deltaMode === 2) {
        deltaY *= $(window).height();
      }

      if (handleDirectionalInput(deltaY)) {
        e.preventDefault();
      }
    });

    // Сенсорные экраны (свайпы)
    $(window).on('touchstart.flAboutScene', function (jqEvent) {
      var touches = jqEvent.originalEvent && jqEvent.originalEvent.touches;
      if (touches && touches.length) {
        touchStartY = touches[0].clientY;
      }
    });

    $(window).on('touchmove.flAboutScene', function (jqEvent) {
      var e = jqEvent.originalEvent;
      if (!e || !e.touches || !e.touches.length) {
        return;
      }

      var currentY = e.touches[0].clientY;
      var deltaY = (touchStartY - currentY) * 1.4;
      touchStartY = currentY;

      if (Math.abs(deltaY) >= 0.5 && handleDirectionalInput(deltaY)) {
        e.preventDefault();
      }
    });

    // Клавиатурная прокрутка (ArrowDown / ArrowUp / PageDown / PageUp / Space)
    $(document).on('keydown.flAboutScene', function (event) {
      if ($body.hasClass('is-scroll-locked') || $(event.target).is('input, textarea, select')) {
        return;
      }

      var keyDelta = 0;
      if (event.key === 'ArrowDown') {
        keyDelta = 80;
      } else if (event.key === 'ArrowUp') {
        keyDelta = -80;
      } else if (event.key === 'PageDown' || (event.key === ' ' && !event.shiftKey)) {
        keyDelta = 140;
      } else if (event.key === 'PageUp' || (event.key === ' ' && event.shiftKey)) {
        keyDelta = -140;
      }

      if (keyDelta !== 0 && handleDirectionalInput(keyDelta)) {
        event.preventDefault();
      }
    });

    function finishAnchorJump() {
      isAnchorJumping = false;
      var r = getSceneRect();
      if (r) {
        var tTop = getTargetTop(r.height);
        renderProgress(r.top < tTop - 40 ? metrics.totalDist : 0);
        lastRectTop = r.top;
      }
    }

    // Не мешаем переходам по якорным ссылкам меню/подвала (ждём окончания плавной прокрутки любой длины)
    $(document).on('click.flAboutSceneAnchor', 'a[href^="#"]', function () {
      var href = String($(this).attr('href') || '');
      if (href.length > 1 && !$(this).hasClass('js-open-modal')) {
        unlockScene();
        isAnchorJumping = true;
        window.clearTimeout(anchorTimer);
        anchorTimer = window.setTimeout(finishAnchorJump, 500);
      }
    });

    // Обработчик scroll: мгновенно фиксирует блок в центре экрана, даже если страница докатилась по инерции
    $(window).on('scroll.flAboutScene', function () {
      var rect = getSceneRect();
      if (!rect || rect.height <= 0) {
        return;
      }

      if (isAnchorJumping) {
        lastRectTop = rect.top;
        window.clearTimeout(anchorTimer);
        anchorTimer = window.setTimeout(finishAnchorJump, 180);
        return;
      }

      if ($body.hasClass('is-scroll-locked') || isSceneLocked) {
        lastRectTop = rect.top;
        return;
      }

      var winH = $(window).height();
      var targetTop = getTargetTop(rect.height);

      if (lastRectTop !== null) {
        // Пересечение центра сверху вниз (обычный скролл или инерция Smooth Scroll)
        if (lastRectTop > targetTop && rect.top <= targetTop && currentDist < metrics.totalDist) {
          // Если за один сверхбыстрый рывок верх блока улетел за верх экрана — мягко выравниваем в кадр
          if (rect.top < 16) {
            try {
              window.scrollTo({ top: Math.max(0, Math.round($(window).scrollTop() + rect.top - targetTop)), left: 0, behavior: 'instant' });
            } catch (err) {
              $(window).scrollTop(Math.max(0, Math.round($(window).scrollTop() + rect.top - targetTop)));
            }
          }
          lockScene();
          var lockedRectDown = getSceneRect();
          lastRectTop = lockedRectDown ? lockedRectDown.top : targetTop;
          return;
        }

        // Пересечение центра снизу вверх (возврат к Видеоблоку снизу)
        if (lastRectTop < targetTop && rect.top >= targetTop && currentDist > 0) {
          if (rect.bottom > winH - 16 && winH > rect.height + 40) {
            try {
              window.scrollTo({ top: Math.max(0, Math.round($(window).scrollTop() + rect.top - targetTop)), left: 0, behavior: 'instant' });
            } catch (err2) {
              $(window).scrollTop(Math.max(0, Math.round($(window).scrollTop() + rect.top - targetTop)));
            }
          }
          lockScene();
          var lockedRectUp = getSceneRect();
          lastRectTop = lockedRectUp ? lockedRectUp.top : targetTop;
          return;
        }
      }

      // Синхронизация крайних состояний, когда блок полностью за пределами экрана
      if (rect.top > winH + 40 && currentDist !== 0) {
        renderProgress(0);
      } else if (rect.bottom < -40 && currentDist !== metrics.totalDist) {
        renderProgress(metrics.totalDist);
      }

      lastRectTop = rect.top;
    });

    $(window).on('resize.flAboutScene load.flAboutScene', recalcMetrics);
    $galleryTrack.find('img').on('load', recalcMetrics);

    recalcMetrics();
    var initRect = getSceneRect();
    if (initRect) {
      var initTargetTop = getTargetTop(initRect.height);
      renderProgress(initRect.top < initTargetTop - 40 ? metrics.totalDist : 0);
      lastRectTop = initRect.top;
    }
  }

  /**
   * Интерактив видеоблока: запуск встроенного плеера по клику на Play (jQuery)
   */
  function initVideoPlayer() {
    var $cards = $('.js-video-card');
    if (!$cards.length) {
      return;
    }

    $cards.each(function () {
      var $card = $(this);
      var $playBtn = $card.find('.js-video-play');
      var $closeBtn = $card.find('.js-video-close');
      var $player = $card.find('.js-video-player');
      var $mount = $card.find('.js-video-mount');

      if (!$playBtn.length || !$player.length || !$mount.length) {
        return;
      }

      function closeVideo() {
        $card.removeClass('is-playing');
        $player.attr('aria-hidden', 'true');
        $mount.empty();
      }

      $playBtn.on('click', function () {
        var src = $.trim(String($card.data('video-src') || ''));
        $mount.empty();

        if (src && /\.mp4(\?.*)?$/i.test(src)) {
          $('<video>', {
            src: src,
            controls: true,
            autoplay: true,
            playsinline: true,
            'class': 'video-card__embed'
          }).appendTo($mount);
        } else if (src) {
          var sep = src.indexOf('?') === -1 ? '?' : '&';
          $('<iframe>', {
            src: src + sep + 'autoplay=1&rel=0',
            title: 'FIGHT LIFE Video',
            allow: 'autoplay; fullscreen; picture-in-picture',
            allowfullscreen: true,
            'class': 'video-card__embed'
          }).appendTo($mount);
        } else {
          // Заглушка до подключения ссылки на видео в WordPress (data-video-src)
          $('<div class="video-card__placeholder">' +
            '<p class="title-h3">TOP TEAM SIBERIA — VIDEO</p>' +
            '<p class="text-p4">Videoquelle wird über WordPress (data-video-src) verbunden.</p>' +
            '</div>').appendTo($mount);
        }

        $card.addClass('is-playing');
        $player.attr('aria-hidden', 'false');
      });

      $closeBtn.on('click', closeVideo);

      $(document).on('keydown.flVideoPlayer', function (event) {
        if (event.key === 'Escape' && $card.hasClass('is-playing')) {
          closeVideo();
        }
      });
    });
  }

  /**
   * Анимация SVG-иконок в блоке «Преимущества» (строго на jQuery)
   * 1) Однократный запуск при попадании секции в область видимости (с задержкой по карточкам).
   * 2) Повторный запуск только для конкретной карточки при наведении (mouseenter).
   */
  function initAdvantagesAnimation() {
    var $section = $('.js-advantages');
    if (!$section.length) {
      return;
    }

    var $cards = $section.find('.js-advantage-card');
    if (!$cards.length) {
      return;
    }

    var hasRevealed = false;

    function triggerCardAnimation($card) {
      $card.removeClass('is-animating');
      // Принудительный reflow для чистого перезапуска CSS-анимации прорисовки контуров
      $card.each(function () {
        void this.offsetWidth;
      });
      $card.addClass('is-animating');
    }

    function checkVisibility() {
      if (hasRevealed) {
        return;
      }

      var winTop = $(window).scrollTop();
      var winH = $(window).height();
      var secTop = $section.offset().top;

      if (winTop + winH * 0.85 >= secTop) {
        hasRevealed = true;
        $cards.each(function (index) {
          var $card = $(this);
          window.setTimeout(function () {
            triggerCardAnimation($card);
          }, index * 180);
        });
        $(window).off('scroll.flAdvantages resize.flAdvantages');
      }
    }

    // Повторный запуск анимации только у наведённой карточки
    $cards.on('mouseenter', function () {
      triggerCardAnimation($(this));
    });

    $(window).on('scroll.flAdvantages resize.flAdvantages', checkVisibility);
    checkVisibility();
  }

  /**
   * Анимация 5 SVG-иконок в блоке «5 шагов сотрудничества» (строго на jQuery)
   * 1) Автоматический запуск для каждого шага при попадании его карточки в область видимости.
   * 2) Повторный запуск только для конкретной карточки при наведении (mouseenter).
   */
  function initStepsAnimation() {
    var $section = $('.js-steps');
    if (!$section.length) {
      return;
    }

    var $cards = $section.find('.js-step-card');
    if (!$cards.length) {
      return;
    }

    function triggerStepAnimation($card) {
      $card.removeClass('is-animating');
      $card.each(function () {
        void this.offsetWidth;
      });
      $card.addClass('is-animating');
    }

    function checkStepsVisibility() {
      var winTop = $(window).scrollTop();
      var winBottom = winTop + $(window).height() * 0.88;
      var allRevealed = true;

      $cards.each(function () {
        var $card = $(this);
        if ($card.data('stepRevealed')) {
          return;
        }

        if (winBottom >= $card.offset().top) {
          $card.data('stepRevealed', true);
          triggerStepAnimation($card);
        } else {
          allRevealed = false;
        }
      });

      if (allRevealed) {
        $(window).off('scroll.flSteps resize.flSteps');
      }
    }

    $cards.on('mouseenter', function () {
      triggerStepAnimation($(this));
    });

    $(window).on('scroll.flSteps resize.flSteps', checkStepsVisibility);
    checkStepsVisibility();
  }

  /**
   * Блок 11: Портфолио / Интерактивная карта проектов (Leaflet + MarkerCluster, строго на jQuery)
   *
   * Инструкция для WordPress-разработчика по переключению на Google Maps API:
   * 1. Подключите Google Maps JS API с вашим ключом и библиотеку @googlemaps/markerclusterer.
   * 2. Данные точек уже приходят в универсальном JSON (.js-portfolio-map-data) с полями:
   *    address, lat, lng, title, description, image (при необходимости адреса можно
   *    геокодировать при сохранении записи в WP и сохранять lat/lng в метаполях).
   * 3. Для тёмной темы Google Maps передайте массив styles (Dark / Night) в конструктор google.maps.Map.
   * 4. Для кастомного маркера используйте assets/img/fight-life-map-pin.svg, а для
   *    всплывающей плашки — готовую HTML-функцию buildPopupHtml(item) и стили .portfolio-popup.
   */
  function initPortfolioMap() {
    var $mapEl = $('.js-portfolio-map');
    if (!$mapEl.length || typeof window.L === 'undefined') {
      return;
    }

    var $dataScript = $mapEl.closest('.portfolio__map-wrap').find('.js-portfolio-map-data');
    if (!$dataScript.length) {
      return;
    }

    var locations = [];
    try {
      locations = $.parseJSON($.trim($dataScript.text())) || [];
    } catch (err) {
      return;
    }

    if (!$.isArray(locations) || !locations.length) {
      return;
    }

    var spritePath = window.location.protocol === 'file:' ? '' : 'assets/img/sprite.svg';
    var map = window.L.map($mapEl[0], {
      center: [51.35, 10.45],
      zoom: 6,
      minZoom: 3,
      maxZoom: 18,
      zoomControl: false,
      scrollWheelZoom: false
    });

    // Убираем иконку флага у префикса Leaflet, оставляя текстовую ссылку и копирайт OpenStreetMap
    if (map.attributionControl) {
      map.attributionControl.setPrefix('<a href="https://leafletjs.com" title="A JavaScript library for interactive maps">Leaflet</a>');
    }

    // Кнопки масштабирования в правом нижнем углу, чтобы не перекрывать открытый попап
    window.L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Открытые тайлы OpenStreetMap без API-ключа (тёмная цветокоррекция задана в portfolio.css)
    window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    function escapeHtml(str) {
      return $('<div/>').text(str || '').html();
    }

    // Размер кастомного маркера: 40px визуальной высоты капли на ПК / 30px на планшете и мобильном
    function createPinIcon() {
      var isDesktop = $(window).width() >= DESKTOP_BREAKPOINT;
      var iconW = isDesktop ? 28 : 21;
      var iconH = isDesktop ? 52 : 39;

      return window.L.divIcon({
        className: 'portfolio-marker',
        html: '<img src="assets/img/fight-life-map-pin.svg" alt="" class="portfolio-marker__img" width="' + iconW + '" height="' + iconH + '">',
        iconSize: [iconW, iconH],
        iconAnchor: [iconW / 2, Math.round(iconH * 0.88)],
        popupAnchor: [0, -Math.round(iconH * 0.92)]
      });
    }

    function buildPopupHtml(item) {
      var title = escapeHtml(item.title);
      var desc = escapeHtml(item.description);
      var imgSrc = escapeHtml(item.image);

      return (
        '<div class="portfolio-popup js-portfolio-popup">' +
          '<button type="button" class="portfolio-popup__close js-portfolio-popup-close" aria-label="Fenster schließen">' +
            '<svg class="portfolio-popup__close-icon" width="20" height="20" aria-hidden="true">' +
              '<use href="' + spritePath + '#icon-close"></use>' +
            '</svg>' +
          '</button>' +
          '<div class="portfolio-popup__card">' +
            '<div class="portfolio-popup__media chamfer-both">' +
              '<img src="' + imgSrc + '" alt="' + title + '" class="portfolio-popup__img" width="1440" height="1080" loading="lazy" decoding="async">' +
            '</div>' +
            '<div class="portfolio-popup__body">' +
              '<h4 class="portfolio-popup__title title-h4">' + title + '</h4>' +
              '<p class="portfolio-popup__desc text-p5">' + desc + '</p>' +
            '</div>' +
          '</div>' +
          '<svg class="portfolio-popup__pointer" width="35" height="15" aria-hidden="true">' +
            '<use href="' + spritePath + '#icon-map-pointer"></use>' +
          '</svg>' +
        '</div>'
      );
    }

    // Кластеризация маркеров с фирменным красным бейджем и количеством скрытых точек
    var clusterGroup = typeof window.L.markerClusterGroup === 'function'
      ? window.L.markerClusterGroup({
          showCoverageOnHover: false,
          spiderfyOnMaxZoom: true,
          maxClusterRadius: 55,
          iconCreateFunction: function (cluster) {
            var count = cluster.getChildCount();
            var isDesktop = $(window).width() >= DESKTOP_BREAKPOINT;
            var size = isDesktop ? 44 : 38;

            return window.L.divIcon({
              html: '<span class="portfolio-cluster__badge">' + count + '</span>',
              className: 'portfolio-cluster',
              iconSize: window.L.point(size, size)
            });
          }
        })
      : window.L.layerGroup();

    var markers = [];
    var activeMarker = null;

    function clearActiveMarker() {
      if (activeMarker && activeMarker._icon) {
        $(activeMarker._icon).removeClass('is-active');
      }
      activeMarker = null;
    }

    $.each(locations, function (_, item) {
      if (typeof item.lat !== 'number' || typeof item.lng !== 'number') {
        return;
      }

      var marker = window.L.marker([item.lat, item.lng], {
        icon: createPinIcon(),
        title: item.title || item.address || ''
      });

      marker.bindPopup(buildPopupHtml(item), {
        className: 'portfolio-leaflet-popup',
        closeButton: false,
        closeOnClick: true,
        maxWidth: 440,
        autoPan: true,
        autoPanPaddingTopLeft: window.L.point(16, 20),
        autoPanPaddingBottomRight: window.L.point(48, 20)
      });

      marker.on('popupopen', function (evt) {
        clearActiveMarker();
        activeMarker = marker;
        if (marker._icon) {
          $(marker._icon).addClass('is-active');
        }

        // Клик внутри самой белой плашки не должен всплывать на карту и закрывать попап
        var popupEl = evt.popup && evt.popup.getElement ? evt.popup.getElement() : null;
        if (popupEl) {
          window.L.DomEvent.disableClickPropagation(popupEl);
        }
      });

      marker.on('popupclose', function () {
        if (activeMarker === marker) {
          clearActiveMarker();
        }
      });

      markers.push(marker);
      clusterGroup.addLayer(marker);
    });

    map.addLayer(clusterGroup);

    // Закрытие плашки по клику на крестик (×)
    $mapEl.on('click', '.js-portfolio-popup-close', function (event) {
      event.preventDefault();
      event.stopPropagation();
      map.closePopup();
    });

    // Закрытие плашки по клавише Escape
    $(document).on('keydown.flPortfolioMap', function (event) {
      if (event.key === 'Escape') {
        map.closePopup();
      }
    });

    // Пересчёт размеров иконок маркеров при смене брейкпоинта ПК <-> Планшет/Мобильный
    var lastIsDesktop = $(window).width() >= DESKTOP_BREAKPOINT;
    $(window).on('resize.flPortfolioMap', function () {
      var nowIsDesktop = $(window).width() >= DESKTOP_BREAKPOINT;
      if (nowIsDesktop !== lastIsDesktop) {
        lastIsDesktop = nowIsDesktop;
        var updatedIcon = createPinIcon();
        $.each(markers, function (_, m) {
          m.setIcon(updatedIcon);
        });
        if (typeof clusterGroup.refreshClusters === 'function') {
          clusterGroup.refreshClusters();
        }
      }
      map.invalidateSize();
    });
  }

  /**
   * Блок 12: Аккордеон FAQ (строго на jQuery)
   * Система аккордеона: при открытии одного пункта остальные плавно закрываются.
   * Кликабельна вся плашка целиком (.js-faq-item).
   */
  function initFaqAccordion() {
    var $lists = $('.faq__list');
    if (!$lists.length) {
      return;
    }

    function openFaqItem($item) {
      var $body = $item.find('.js-faq-body');
      var $btn = $item.find('.js-faq-toggle');

      // Фиксируем display: none до добавления .is-open, чтобы slideDown плавно раскрыл блок
      $body.stop(true, true).css('display', 'none').slideDown(280);
      $item.addClass('is-open');
      $btn.attr('aria-expanded', 'true');
    }

    function closeFaqItem($item) {
      var $body = $item.find('.js-faq-body');
      var $btn = $item.find('.js-faq-toggle');

      // Фиксируем display: block до снятия .is-open, чтобы slideUp плавно свернул блок
      $body.stop(true, true).css('display', 'block').slideUp(280);
      $item.removeClass('is-open');
      $btn.attr('aria-expanded', 'false');
    }

    $lists.each(function () {
      var $list = $(this);
      var $items = $list.find('.js-faq-item');

      $items.on('click', function (event) {
        // Если пользователь кликает по ссылке внутри ответа или выделяет текст — не переключаем
        if ($(event.target).closest('a').length) {
          return;
        }
        if (window.getSelection && window.getSelection().toString().length > 0) {
          return;
        }

        var $current = $(this);
        var isOpen = $current.hasClass('is-open');

        if (isOpen) {
          closeFaqItem($current);
        } else {
          // Закрываем все остальные открытые пункты аккордеона
          $items.filter('.is-open').not($current).each(function () {
            closeFaqItem($(this));
          });
          openFaqItem($current);
        }
      });
    });
  }

  /**
   * Блок 13: Сворачиваемый SEO-блок (строго на jQuery)
   * По умолчанию 3 строки с многоточием; по клику раскрывает все абзацы и меняет текст кнопки.
   */
  function initSeoToggle() {
    var $blocks = $('.js-seo-block');
    if (!$blocks.length) {
      return;
    }

    $blocks.each(function () {
      var $block = $(this);
      var $text = $block.find('.js-seo-text');
      var $btn = $block.find('.js-seo-toggle');

      if (!$text.length || !$btn.length) {
        return;
      }

      var labelMore = $btn.data('label-more') || 'Lesen Sie mehr...';
      var labelLess = $btn.data('label-less') || 'Weniger anzeigen';

      $btn.on('click', function () {
        var isExpanded = $text.hasClass('is-expanded');
        if (isExpanded) {
          $text.removeClass('is-expanded');
          $btn.text(labelMore).attr('aria-expanded', 'false');
        } else {
          $text.addClass('is-expanded');
          $btn.text(labelLess).attr('aria-expanded', 'true');
        }
      });
    });
  }

  /**
   * Модальное окно обратной связи / заказа (YOUR ORDER) — строго на jQuery
   * - Открытие по клику на любой триггер .js-open-modal[data-modal="..."] (в т.ч. клоны Swiper).
   * - Блокировка скролла body без скачка ширины страницы (компенсация ширины скроллбара).
   * - Плавающие лейблы, маска телефона (плагин jquery.inputmask), валидация полей и чекбокса.
   * - Закрытие по крестику, клику на оверлей и клавише Escape со сбросом состояния формы.
   */
  function initOrderModal() {
    var $modals = $('.js-modal');
    if (!$modals.length) {
      return;
    }

    var $body = $('body');
    var $lastTrigger = null;

    function lockBodyScroll() {
      var scrollbarW = window.innerWidth - $(document.documentElement).prop('clientWidth');
      if (scrollbarW > 0) {
        $body.css('padding-right', scrollbarW + 'px');
      }
      $body.addClass('is-scroll-locked');
    }

    function unlockBodyScroll() {
      // Не разблокируем скролл, если открыто мобильное меню или активна скролл-сцена
      if (!$('.js-header').hasClass('is-menu-open') && !$body.hasClass('is-scene-locked')) {
        $body.removeClass('is-scroll-locked').css('padding-right', '');
      } else {
        $body.removeClass('is-scroll-locked');
      }
    }

    function syncFieldState($field) {
      var $input = $field.find('.js-modal-input');
      var hasValue = false;

      if ($input.hasClass('js-phone-mask') && $.fn.inputmask && $input.prop('inputmask')) {
        hasValue = $.trim(String($input.inputmask('unmaskedvalue') || '')).length > 0;
      } else {
        hasValue = $.trim(String($input.val() || '')).length > 0;
      }

      $field.toggleClass('is-filled', hasValue);
    }

    function resetModalForm($modal) {
      var $form = $modal.find('.js-modal-form');
      if (!$form.length) {
        return;
      }

      $form[0].reset();
      $form.find('.js-phone-mask').each(function () {
        var $phone = $(this);
        if ($phone.prop('inputmask')) {
          $phone.val('');
        }
      });
      $form.find('.js-modal-field').removeClass('is-focused is-filled is-error');
      $form.find('.js-modal-error').removeClass('is-visible').text('');
      $form.find('.js-modal-success').removeClass('is-visible').text('');
    }

    function closeModal($modal) {
      if (!$modal || !$modal.length || !$modal.hasClass('is-open')) {
        return;
      }

      $modal.removeClass('is-open').attr('aria-hidden', 'true').stop(true, true).fadeOut(200, function () {
        resetModalForm($modal);
        unlockBodyScroll();
        if ($lastTrigger && $lastTrigger.length) {
          $lastTrigger.trigger('focus');
          $lastTrigger = null;
        }
      });
    }

    // Ленивая инициализация маски телефона (один раз при первом открытии модального окна или фокусе),
    // чтобы до открытия модалки на #order-phone не висел обработчик paste с preventDefault() (PageSpeed Insights 100)
    function ensurePhoneMask($scope) {
      if (!$.fn.inputmask || !$scope || !$scope.length) {
        return;
      }

      var $targets = $scope.filter('.js-phone-mask').add($scope.find('.js-phone-mask'));
      $targets.each(function () {
        var $phone = $(this);
        if (!$phone.prop('inputmask')) {
          $phone.inputmask({
            mask: '+49 9999 999 999',
            placeholder: '_',
            inputmode: 'tel',
            showMaskOnHover: false,
            showMaskOnFocus: true,
            clearMaskOnLostFocus: true,
            clearIncomplete: false
          });
        }
      });
    }

    function openModal($modal, $trigger) {
      if (!$modal || !$modal.length) {
        return;
      }

      $lastTrigger = $trigger || null;
      ensurePhoneMask($modal);
      resetModalForm($modal);
      lockBodyScroll();

      $modal.addClass('is-open').attr('aria-hidden', 'false').stop(true, true).fadeIn(220, function () {
        $modal.find('.js-modal-input').first().trigger('focus');
      });
    }

    // Плавающие лейблы: клик по всей обёртке поля, фокус, ввод и потеря фокуса
    $modals.on('click', '.js-modal-field', function (event) {
      if (!$(event.target).is('.js-modal-input')) {
        $(this).find('.js-modal-input').trigger('focus');
      }
    });

    $modals.on('focus', '.js-modal-input', function () {
      var $input = $(this);
      if ($input.hasClass('js-phone-mask')) {
        ensurePhoneMask($input);
      }
      $input.closest('.js-modal-field').addClass('is-focused');
    });

    $modals.on('blur', '.js-modal-input', function () {
      var $field = $(this).closest('.js-modal-field');
      $field.removeClass('is-focused');
      syncFieldState($field);
    });

    $modals.on('input change', '.js-modal-input', function () {
      var $field = $(this).closest('.js-modal-field');
      $field.removeClass('is-error');
      syncFieldState($field);
      $field.closest('.js-modal-form').find('.js-modal-error').removeClass('is-visible').text('');
    });

    $modals.on('change', '.js-order-agree', function () {
      $(this).closest('.js-modal-form').find('.js-modal-error').removeClass('is-visible').text('');
    });

    // Валидация и отправка формы
    $modals.on('submit', '.js-modal-form', function (event) {
      event.preventDefault();

      var $form = $(this);
      var $name = $form.find('.js-order-name');
      var $phone = $form.find('.js-order-phone');
      var $email = $form.find('.js-order-email');
      var $agree = $form.find('.js-order-agree');
      var $error = $form.find('.js-modal-error');
      var $success = $form.find('.js-modal-success');

      $form.find('.js-modal-field').removeClass('is-error');
      $error.removeClass('is-visible').text('');
      $success.removeClass('is-visible').text('');

      function showError(message, $targetInput) {
        $error.text(message).addClass('is-visible');
        if ($targetInput && $targetInput.length) {
          $targetInput.closest('.js-modal-field').addClass('is-error');
          $targetInput.trigger('focus');
        }
      }

      // 1. Проверка имени
      if ($.trim(String($name.val() || '')).length < 2) {
        showError('Bitte geben Sie Ihren Namen ein!', $name);
        return;
      }

      // 2. Проверка полного ввода телефона по маске
      var phoneValid = false;
      if ($phone.hasClass('js-phone-mask') && $.fn.inputmask && $phone.prop('inputmask')) {
        phoneValid = Boolean($phone.inputmask('isComplete'));
      } else {
        phoneValid = /^\+?[0-9\s()-]{10,}$/.test($.trim(String($phone.val() || '')));
      }

      if (!phoneValid) {
        showError('Geben Sie die richtige Telefonnummer ein!', $phone);
        return;
      }

      // 3. Проверка формата E-Mail
      var emailVal = $.trim(String($email.val() || ''));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailVal)) {
        showError('Geben Sie eine gültige E-Mail-Adresse ein!', $email);
        return;
      }

      // 4. Проверка согласия с политикой
      if (!$agree.is(':checked')) {
        showError('Bitte stimmen Sie der Datenverarbeitung zu!', $agree);
        return;
      }

      // Для WordPress: здесь выполняется $.ajax() на admin-ajax.php (или интеграция с CF7 / WPForms)
      $form[0].reset();
      $form.find('.js-phone-mask').each(function () {
        var $phone = $(this);
        if ($phone.prop('inputmask')) {
          $phone.val('');
        }
      });
      $form.find('.js-modal-field').removeClass('is-focused is-filled is-error');
      $success.text('Vielen Dank! Ihre Anfrage wurde erfolgreich gesendet.').addClass('is-visible');
    });

    // Открытие модального окна по клику на любой триггер .js-open-modal (делегирование для клонов Swiper)
    $(document).on('click.flModalOpen', '.js-open-modal', function (event) {
      var $trigger = $(this);
      var modalName = String($trigger.data('modal') || '');
      var $targetModal = $modals.filter('[data-modal="' + modalName + '"]').first();

      if ($targetModal.length) {
        event.preventDefault();
        openModal($targetModal, $trigger);
      }
    });

    // Закрытие по клику на крестик
    $modals.on('click', '.js-modal-close', function () {
      closeModal($(this).closest('.js-modal'));
    });

    // Закрытие по клику на затемнённый фон (оверлей) за пределами окна
    $modals.on('click', function (event) {
      if (!$(event.target).closest('.modal__wrap').length) {
        closeModal($(this));
      }
    });

    // Закрытие по клавише Escape
    $(document).on('keydown.flModal', function (event) {
      if (event.key === 'Escape') {
        var $openModal = $modals.filter('.is-open').last();
        if ($openModal.length) {
          closeModal($openModal);
        }
      }
    });
  }

  // Запуск независимых модулей после готовности DOM
  $(function () {
    syncHeaderHeight();
    initMobileMenu();
    initLangSwitcher();
    initHeaderSearch();
    initHeaderCounters();
    initSwipers();
    initAboutVideoScene();
    initVideoPlayer();
    initAdvantagesAnimation();
    initStepsAnimation();
    initPortfolioMap();
    initFaqAccordion();
    initSeoToggle();
    initOrderModal();
  });

  // Повторный пересчёт высоты шапки после загрузки шрифтов
  $(window).on('load', syncHeaderHeight);
})(window.jQuery);
