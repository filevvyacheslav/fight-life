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

      var prefersReducedMotion = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );

      return {
        loop: totalSlides > 1,
        speed: prefersReducedMotion ? 0 : 650,
        grabCursor: true,
        autoplay: prefersReducedMotion
          ? false
          : {
              delay: 6000,
              disableOnInteraction: false,
              pauseOnMouseEnter: true
            },
        navigation: {
          prevEl: $prevBtn.length ? $prevBtn[0] : null,
          nextEl: $nextBtn.length ? $nextBtn[0] : null
        },
        on: {
          init: function (swiper) {
            updateCounter(swiper);
            setProgress(0, 0);
            if (!prefersReducedMotion && swiper.autoplay) {
              $slider.on('focusin.flHeroA11y touchstart.flHeroA11y', function () {
                swiper.autoplay.stop();
              });
              $slider.on('focusout.flHeroA11y', function () {
                swiper.autoplay.start();
              });
            }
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

    var hasVideo = $videoLayer.length > 0;

    if (!$stage.length || !$aboutLayer.length) {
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
      var centered = Math.max(24, Math.round((winH - rectHeight) / 2));
      var rect = getSceneRect();
      if (rect) {
        // Если секция стоит в самом верху страницы (как на service.html),
        // точка фиксации не должна быть ниже её естественного положения при scrollY = 0
        var naturalTop = Math.round($(window).scrollTop() + rect.top);
        if (naturalTop < centered) {
          return Math.max(24, naturalTop);
        }
      }
      return centered;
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

      // Фаза 3 (только если есть Видеоблок): плавная смена на Видеоблок
      if (hasVideo) {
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
    }

    function recalcMetrics() {
      $stage.css('min-height', '');
      var aboutH = Math.ceil($aboutLayer.outerHeight() || 0);
      var videoCardH = hasVideo ? Math.ceil($videoLayer.find('.video-card').outerHeight() || 0) : 0;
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
      metrics.pause2Dist = (hasVideo && metrics.phase2Dist > 0) ? 70 : 0;
      metrics.phase3Dist = hasVideo ? 320 : 0;
      metrics.holdDist = hasVideo ? 220 : 0;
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
      var isPastSceneOnLoad = $(window).scrollTop() > 10 && initRect.top < initTargetTop - 40;
      renderProgress(isPastSceneOnLoad ? metrics.totalDist : 0);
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
        var src = $.trim(String($card.data('video-src') || '')) || 'https://www.youtube.com/embed/ib8puJp_0LQ';
        $mount.empty();

        if (/\.mp4(\?.*)?$/i.test(src)) {
          $('<video>', {
            src: src,
            controls: true,
            autoplay: true,
            playsinline: true,
            'class': 'video-card__embed'
          }).appendTo($mount);
        } else {
          var sep = src.indexOf('?') === -1 ? '?' : '&';
          $('<iframe>', {
            src: src + sep + 'autoplay=1&rel=0',
            title: 'FIGHT LIFE Video',
            allow: 'autoplay; fullscreen; picture-in-picture',
            allowfullscreen: true,
            'class': 'video-card__embed'
          }).appendTo($mount);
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
    if (!$mapEl.length) {
      return;
    }

    var $mapWrap = $mapEl.closest('.portfolio__map-wrap');
    var $preview = $mapWrap.find('.js-portfolio-map-preview');
    var isLazyLoadStarted = false;

    function injectStylesheetOnce(href) {
      if (!$('head link[href="' + href + '"]').length) {
        $('<link>', { rel: 'stylesheet', href: href }).appendTo('head');
      }
    }

    function hideMapPreview() {
      if ($preview.length) {
        $preview.stop(true, true).fadeOut(300, function () {
          $preview.remove();
        });
      }
    }

    function mountPortfolioMap() {
      if ($mapEl.data('mapInitialized') || typeof window.L === 'undefined') {
        return;
      }

      var $dataScript = $mapWrap.find('.js-portfolio-map-data');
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

      $mapEl.data('mapInitialized', true);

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
      var tileLayer = window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(map);

      if ($preview.length) {
        tileLayer.once('load', hideMapPreview);
        // Подстраховка после инициализации живой карты на случай задержки тайлов
        window.setTimeout(hideMapPreview, 1500);
      }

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

    // Если Leaflet уже подключён (например, на index.html) — инициализируем сразу
    if (typeof window.L !== 'undefined') {
      mountPortfolioMap();
      return;
    }

    // Паттерн «фасад» (portfolio.html): ленивая подгрузка Leaflet CSS + JS строго по первому
    // действию пользователя (без setTimeout при загрузке, чтобы не тормозить LCP в PageSpeed).
    // Для WordPress: эту же схему фасада можно оставить при замене Leaflet на Google Карты.
    function initPortfolioMapLazy() {
      if (isLazyLoadStarted) {
        return;
      }
      isLazyLoadStarted = true;
      $(window).off('.flPortfolioMapLazy');
      $mapWrap.off('.flPortfolioMapLazy');

      injectStylesheetOnce('assets/plugins/leaflet/leaflet.css');
      injectStylesheetOnce('assets/plugins/leaflet-markercluster/MarkerCluster.css');

      $.getScript('assets/plugins/leaflet/leaflet.js').done(function () {
        $.getScript('assets/plugins/leaflet-markercluster/leaflet.markercluster.js').always(function () {
          mountPortfolioMap();
        });
      });
    }

    $(window).one(
      'scroll.flPortfolioMapLazy mousemove.flPortfolioMapLazy touchstart.flPortfolioMapLazy pointerdown.flPortfolioMapLazy keydown.flPortfolioMapLazy',
      initPortfolioMapLazy
    );
    $mapWrap.one('click.flPortfolioMapLazy', initPortfolioMapLazy);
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

      // Динамический заголовок, текст кнопки отправки и скрытое поле form_type из data-* триггера
      var defaultTitle = 'Rückruf anfordern';
      var defaultSubmit = 'Rückruf anfordern';
      var defaultType = 'callback';

      var modalTitle = ($trigger && $trigger.attr('data-modal-title')) || defaultTitle;
      var modalSubmit = ($trigger && $trigger.attr('data-modal-submit')) || defaultSubmit;
      var formType = ($trigger && $trigger.attr('data-form-type')) || defaultType;

      $modal.find('.js-modal-title').text(modalTitle);
      $modal.find('.js-modal-submit').text(modalSubmit);
      $modal.find('.js-modal-form-type').val(formType);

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

  /**
   * Внутренняя страница категории товаров (строго на jQuery)
   * - Аккордеон категорий (в сайдбаре ПК и в мобильном всплывающем окне, без дублирования HTML).
   * - Фильтрация карточек товаров по data-subcategory + поддержка параметра ?sub=... в URL.
   * - Сброс фильтра по клику на кнопку-корзину (.js-filter-clear) с показом всех товаров.
   * - Переключение избранного (.js-wishlist-toggle) и счётчиков Merkliste / Warenkorb в шапке.
   */
  function initCategoryPage() {
    var $page = $('.js-category-page');
    if (!$page.length) {
      return;
    }

    var $body = $('body');
    var $sidebarAccordion = $page.find('.js-filter-accordion').first();
    var $filterModal = $('.js-filter-modal');
    var $modalBody = $filterModal.find('.js-filter-modal-body');
    var $toolbarLabel = $page.find('.js-filter-current-label');
    var $cards = $page.find('.js-product-card');
    var $emptyMsg = $page.find('.js-category-empty');
    var defaultLabel = $.trim($toolbarLabel.data('default-label') || $toolbarLabel.text());

    // Зеркалируем разметку аккордеона в мобильное окно фильтров без дублирования HTML в шаблоне
    if ($sidebarAccordion.length && $modalBody.length && !$modalBody.children().length) {
      $modalBody.append($sidebarAccordion.clone(false));
    }

    var $filterScopes = $page.add($filterModal);

    function lockFilterScroll() {
      var scrollbarW = window.innerWidth - $(document.documentElement).prop('clientWidth');
      if (scrollbarW > 0) {
        $body.css('padding-right', scrollbarW + 'px');
      }
      $body.addClass('is-scroll-locked');
    }

    function unlockFilterScroll() {
      if (!$('.js-header').hasClass('is-menu-open') && !$body.hasClass('is-scene-locked') && !$('.js-modal.is-open').length) {
        $body.removeClass('is-scroll-locked').css('padding-right', '');
      } else {
        $body.removeClass('is-scroll-locked');
      }
    }

    function openFilterModal() {
      if (!$filterModal.length) {
        return;
      }
      lockFilterScroll();
      $filterModal.addClass('is-open').attr('aria-hidden', 'false').stop(true, true).fadeIn(200);
    }

    function closeFilterModal() {
      if (!$filterModal.length || !$filterModal.hasClass('is-open')) {
        return;
      }
      $filterModal.removeClass('is-open').attr('aria-hidden', 'true').stop(true, true).fadeOut(180, function () {
        unlockFilterScroll();
      });
    }

    // Применение выбранной подкатегории (sub === 'all' показывает все товары категории)
    function applySubcategoryFilter(sub, labelText) {
      var targetSub = sub || 'all';
      var visibleCount = 0;

      $filterScopes.find('.js-filter-link[data-filter-sub]').each(function () {
        var $link = $(this);
        var isActive = String($link.data('filter-sub')) === targetSub;
        $link.toggleClass('is-active', isActive);
      });

      $cards.each(function () {
        var $card = $(this);
        var cardSub = String($card.data('subcategory') || '');
        var isMatch = targetSub === 'all' || cardSub === targetSub;
        $card.toggleClass('is-hidden', !isMatch);
        if (isMatch) {
          visibleCount += 1;
        }
      });

      if ($emptyMsg.length) {
        $emptyMsg.toggleClass('is-visible', visibleCount === 0);
      }

      if ($toolbarLabel.length) {
        $toolbarLabel.text(targetSub === 'all' ? defaultLabel : (labelText || defaultLabel));
      }
    }

    // Аккордеон категорий в сайдбаре и в мобильном окне фильтров
    $filterScopes.on('click', '.js-filter-toggle', function () {
      var $btn = $(this);
      var $group = $btn.closest('.js-filter-group');
      var $bodyEl = $group.find('.js-filter-body');
      var isOpen = $group.hasClass('is-open');

      if (isOpen) {
        $bodyEl.stop(true, true).css('display', 'block').slideUp(240);
        $group.removeClass('is-open');
        $btn.attr('aria-expanded', 'false');
      } else {
        $bodyEl.stop(true, true).css('display', 'none').slideDown(240);
        $group.addClass('is-open');
        $btn.attr('aria-expanded', 'true');
      }
    });

    // Клик по подкатегории текущей категории (AJAX-точка для WooCommerce)
    $filterScopes.on('click', '.js-filter-link[data-filter-sub]', function (event) {
      event.preventDefault();
      var $link = $(this);
      var sub = String($link.data('filter-sub') || 'all');
      var label = $.trim($link.text());

      activeSub = sub;
      applySubcategoryFilter(sub, label);
      closeFilterModal();
    });

    // Открытие и закрытие мобильного окна фильтров
    $page.on('click', '.js-filter-open', function () {
      openFilterModal();
    });

    $page.on('click', '.js-filter-clear', function () {
      activeSub = 'all';
      applySubcategoryFilter('all', defaultLabel);
    });

    $filterModal.on('click', '.js-filter-close', function () {
      closeFilterModal();
    });

    $filterModal.on('click', function (event) {
      if (!$(event.target).closest('.filter-modal__wrap').length) {
        closeFilterModal();
      }
    });

    $(document).on('keydown.flFilterModal', function (event) {
      if (event.key === 'Escape' && $filterModal.hasClass('is-open')) {
        closeFilterModal();
      }
    });

    // Обновление бейджа в шапке (Merkliste / Warenkorb)
    function adjustHeaderCounter(hrefSelector, delta) {
      var $badge = $('.header-action[href="' + hrefSelector + '"] .js-header-badge');
      if (!$badge.length) {
        return;
      }
      var current = parseInt($.trim($badge.text()), 10);
      if (isNaN(current)) {
        current = 0;
      }
      var next = Math.max(0, current + delta);
      $badge.text(next).toggleClass('is-empty', next <= 0);
    }

    function setHeaderCounter(hrefSelector, value) {
      var $badge = $('.header-action[href="' + hrefSelector + '"] .js-header-badge');
      if (!$badge.length) {
        return;
      }
      var safeVal = Math.max(0, value);
      $badge.text(safeVal).toggleClass('is-empty', safeVal <= 0);
    }

    var isWishlistPage = $page.hasClass('js-wishlist-page');
    var activeSub = 'all';

    // Синхронизация фильтра на странице «Избранное»: скрывает пустые подкатегории/категории
    function syncWishlistState() {
      if (!isWishlistPage) {
        return;
      }

      var $remaining = $page.find('.js-product-card');
      setHeaderCounter('wishlist.html', $remaining.length);

      if (!$remaining.length) {
        $page.find('.category-toolbar, .category__layout').hide();
        $page.find('.js-wishlist-empty').addClass('is-visible');
        return;
      }

      var activeSubs = {};
      $remaining.each(function () {
        var sub = String($(this).data('subcategory') || '');
        if (sub) {
          activeSubs[sub] = true;
        }
      });

      $filterScopes.find('.js-filter-group').each(function () {
        var $group = $(this);
        var visibleCount = 0;

        $group.find('.js-filter-link[data-filter-sub]').each(function () {
          var $link = $(this);
          var sub = String($link.data('filter-sub') || '');
          if (sub === 'all') {
            return;
          }
          var hasItems = !!activeSubs[sub];
          $link.closest('li').toggle(hasItems);
          if (hasItems) {
            visibleCount += 1;
          }
        });

        $group.toggle(visibleCount > 0);
      });

      if (activeSub !== 'all' && !activeSubs[activeSub]) {
        activeSub = 'all';
        applySubcategoryFilter('all', defaultLabel);
      }
    }

    if (isWishlistPage) {
      syncWishlistState();
    }

    // Избранное (сердечко):
    // - на странице категории: переключение контурного/залитого сердца + счётчик Merkliste;
    // - на странице wishlist.html: плавное удаление товара из избранного + синхронизация фильтра.
    $page.on('click', '.js-wishlist-toggle', function () {
      var $btn = $(this);

      if (isWishlistPage) {
        var $card = $btn.closest('.js-product-card');
        $card.stop(true, true).fadeOut(220, function () {
          $card.remove();
          syncWishlistState();
        });
        return;
      }

      var isNowActive = !$btn.hasClass('is-active');

      $btn
        .toggleClass('is-active', isNowActive)
        .attr('aria-pressed', isNowActive ? 'true' : 'false')
        .attr('aria-label', isNowActive ? 'Aus der Merkliste entfernen' : 'Auf die Merkliste');

      adjustHeaderCounter('wishlist.html', isNowActive ? 1 : -1);
    });

    // Кнопка «В корзину» (WP / WooCommerce: точка подключения AJAX add_to_cart)
    $page.on('click', '.js-add-to-cart', function () {
      var $btn = $(this);
      adjustHeaderCounter('cart.html', 1);

      var originalText = $btn.data('original-text') || $.trim($btn.text());
      $btn.data('original-text', originalText);
      $btn.text('IM WARENKORB');
      window.clearTimeout($btn.data('cartTimer'));
      $btn.data('cartTimer', window.setTimeout(function () {
        $btn.text(originalText);
      }, 1200));
    });

    // Поддержка начального фильтра через ?sub=... при переходе из другой категории
    var queryMatch = window.location.search.match(/[?&]sub=([^&]+)/);
    if (queryMatch && queryMatch[1]) {
      var initialSub = decodeURIComponent(queryMatch[1]);
      var $initialLink = $sidebarAccordion.find('.js-filter-link[data-filter-sub="' + initialSub + '"]').first();
      if ($initialLink.length) {
        applySubcategoryFilter(initialSub, $.trim($initialLink.text()));
      }
    }
  }

  /**
   * Внутренняя страница карточки товара (строго на jQuery + Swiper)
   * - Связанная галерея Swiper: основной слайдер + нижний ряд миниатюр (4 видимых).
   * - Выбор количества дополнительных опций (- / +), кнопки HINZUFÜGEN / ✓ HINZUGEFÜGT
   *   и динамический пересчёт итоговой цены (data-base-price + выбранные опции).
   * - Добавление в корзину (счётчик Warenkorb) и переключение избранного (счётчик Merkliste).
   */
  function initProductPage() {
    var $page = $('.js-product-page');
    if (!$page.length) {
      return;
    }

    // 1. Галерея товара на Swiper (thumbs + основной слайдер)
    var $gallery = $page.find('.js-product-gallery');
    if ($gallery.length && typeof window.Swiper !== 'undefined') {
      var $mainEl = $gallery.find('.js-product-main-swiper');
      var $thumbsEl = $gallery.find('.js-product-thumbs-swiper');
      var $prevBtn = $gallery.find('.js-product-prev');
      var $nextBtn = $gallery.find('.js-product-next');

      var thumbsSwiper = null;
      if ($thumbsEl.length) {
        thumbsSwiper = new window.Swiper($thumbsEl[0], {
          spaceBetween: 8,
          slidesPerView: 4,
          freeMode: true,
          watchSlidesProgress: true
        });
      }

      if ($mainEl.length) {
        // eslint-disable-next-line no-new
        new window.Swiper($mainEl[0], {
          loop: true,
          spaceBetween: 16,
          speed: 400,
          grabCursor: true,
          navigation: {
            prevEl: $prevBtn.length ? $prevBtn[0] : null,
            nextEl: $nextBtn.length ? $nextBtn[0] : null
          },
          thumbs: thumbsSwiper ? { swiper: thumbsSwiper } : undefined,
          on: {
            slideChange: function (swiper) {
              if (thumbsSwiper) {
                thumbsSwiper.slideTo(swiper.realIndex);
              }
            }
          }
        });
      }
    }

    // 2. Форматирование цены в едином немецком формате «11.815,00 €» и динамический пересчёт
    var basePrice = parseFloat($page.data('base-price')) || 0;
    var $totalEl = $page.find('.js-product-total');

    function formatEuroPrice(value) {
      var fixed = Number(value || 0).toFixed(2);
      var parts = fixed.split('.');
      var intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      return intPart + ',' + parts[1] + ' €';
    }

    function recalcProductTotal() {
      var total = basePrice;
      $page.find('.js-product-option.is-added').each(function () {
        var $opt = $(this);
        var unitPrice = parseFloat($opt.data('option-price')) || 0;
        var qty = parseInt($.trim($opt.find('.js-qty-value').text()), 10) || 0;
        total += unitPrice * qty;
      });

      if ($totalEl.length) {
        $totalEl.text(formatEuroPrice(total));
      }
    }

    function getOptionQty($opt) {
      var val = parseInt($.trim($opt.find('.js-qty-value').text()), 10);
      return isNaN(val) || val < 0 ? 0 : val;
    }

    function setOptionQty($opt, qty) {
      var safeQty = Math.max(0, qty);
      $opt.find('.js-qty-value').text(safeQty);
      return safeQty;
    }

    // Кнопка «+»: при 0 автоматически ставит 1 и включает статус ✓ HINZUGEFÜGT
    $page.on('click', '.js-qty-plus', function () {
      var $opt = $(this).closest('.js-product-option');
      var nextQty = setOptionQty($opt, getOptionQty($opt) + 1);
      if (nextQty > 0 && !$opt.hasClass('is-added')) {
        $opt.addClass('is-added');
      }
      recalcProductTotal();
    });

    // Кнопка «-»: при снижении до 0 опция автоматически снимается и возвращается HINZUFÜGEN
    $page.on('click', '.js-qty-minus', function () {
      var $opt = $(this).closest('.js-product-option');
      var nextQty = setOptionQty($opt, getOptionQty($opt) - 1);
      if (nextQty === 0 && $opt.hasClass('is-added')) {
        $opt.removeClass('is-added');
      }
      recalcProductTotal();
    });

    // Кнопка HINZUFÜGEN: ставит 1 (если было 0), включает статус ✓ HINZUGEFÜGT и пересчитывает цену
    $page.on('click', '.js-option-add', function () {
      var $opt = $(this).closest('.js-product-option');
      if (getOptionQty($opt) === 0) {
        setOptionQty($opt, 1);
      }
      $opt.addClass('is-added');
      recalcProductTotal();
    });

    // Клик по статусу ✓ HINZUGEFÜGT отменяет выбор опции, сбрасывает счётчик в 0 и пересчитывает цену
    $page.on('click', '.js-option-remove', function () {
      var $opt = $(this).closest('.js-product-option');
      setOptionQty($opt, 0);
      $opt.removeClass('is-added');
      recalcProductTotal();
    });

    // Вспомогательное обновление бейджей шапки (Warenkorb / Merkliste)
    function updateHeaderBadge(hrefSelector, delta) {
      var $badge = $('.header-action[href="' + hrefSelector + '"] .js-header-badge');
      if (!$badge.length) {
        return;
      }
      var current = parseInt($.trim($badge.text()), 10);
      if (isNaN(current)) {
        current = 0;
      }
      var next = Math.max(0, current + delta);
      $badge.text(next).toggleClass('is-empty', next <= 0);
    }

    // Главная кнопка «IN DEN WARENKORB LEGEN» -> активное состояние «✓ IN DEN WARENKORB GELEGT»
    $page.on('click', '.js-product-add-cart', function () {
      var $btn = $(this);
      var $textEl = $btn.find('.js-product-cart-text');
      var labelAdded = $btn.data('label-added') || 'IN DEN WARENKORB GELEGT';

      // Для WordPress / WooCommerce:
      // Здесь формируется payload (базовый товар + массив выбранных доп. услуг и их количество)
      // и отправляется через $.ajax() на wc-ajax=add_to_cart / admin-ajax.php:
      // var selectedOptions = [];
      // $page.find('.js-product-option.is-added').each(function () { ... });
      if (!$btn.hasClass('is-added')) {
        $btn.addClass('is-added').attr('aria-pressed', 'true');
        if ($textEl.length) {
          $textEl.text(labelAdded);
        }
        updateHeaderBadge('cart.html', 1);
      }
    });

    // Квадратная кнопка избранного (переключение контурного сердца на залитое белое)
    $page.on('click', '.js-product-wishlist', function () {
      var $btn = $(this);
      var isNowActive = !$btn.hasClass('is-active');

      $btn
        .toggleClass('is-active', isNowActive)
        .attr('aria-pressed', isNowActive ? 'true' : 'false')
        .attr('aria-label', isNowActive ? 'Aus der Merkliste entfernen' : 'Auf die Merkliste');

      updateHeaderBadge('wishlist.html', isNowActive ? 1 : -1);
    });

    recalcProductTotal();
  }

  /**
   * Внутренняя страница «Портфолио»: модальное окно со слайдером (строго jQuery + Swiper)
   * - При клике на любую карточку .js-portfolio-card берёт заголовок (data-title)
   *   и массив фото (data-images, в WordPress — ACF Gallery через wp_json_encode).
   * - Инициализирует зацикленный Swiper + Thumbs в стиле product.html.
   * - Блокирует скролл body и закрывается по крестику, фону и Esc.
   */
  function initPortfolioLightbox() {
    var $modal = $('.js-portfolio-lightbox');
    var $cards = $('.js-portfolio-card');
    if (!$modal.length || !$cards.length) {
      return;
    }

    var $body = $('body');
    var $titleEl = $modal.find('.js-portfolio-lightbox-title');
    var $mainEl = $modal.find('.js-portfolio-main-swiper');
    var $mainWrapper = $modal.find('.js-portfolio-main-wrapper');
    var $thumbsEl = $modal.find('.js-portfolio-thumbs-swiper');
    var $thumbsWrapper = $modal.find('.js-portfolio-thumbs-wrapper');
    var $prevBtn = $modal.find('.js-portfolio-prev');
    var $nextBtn = $modal.find('.js-portfolio-next');

    var mainSwiper = null;
    var thumbsSwiper = null;
    var swiperLoadPromise = null;
    var $lastTrigger = null;

    // Ленивая однократная подгрузка Swiper при первом открытии лайтбокса (строго через jQuery)
    function ensureSwiperLoaded(onReady) {
      if (typeof window.Swiper !== 'undefined') {
        onReady();
        return;
      }

      if (!swiperLoadPromise) {
        swiperLoadPromise = $.getScript('assets/plugins/swiper/swiper-bundle.min.js');
      }

      swiperLoadPromise.done(function () {
        if ($modal.hasClass('is-open')) {
          onReady();
        }
      });
    }

    function lockScroll() {
      var scrollbarW = window.innerWidth - $(document.documentElement).prop('clientWidth');
      if (scrollbarW > 0) {
        $body.css('padding-right', scrollbarW + 'px');
      }
      $body.addClass('is-scroll-locked');
    }

    function unlockScroll() {
      if (!$('.js-header').hasClass('is-menu-open') && !$body.hasClass('is-scene-locked') && !$('.js-modal.is-open').length) {
        $body.removeClass('is-scroll-locked').css('padding-right', '');
      } else {
        $body.removeClass('is-scroll-locked');
      }
    }

    function destroySwipers() {
      if (mainSwiper) {
        mainSwiper.destroy(true, true);
        mainSwiper = null;
      }
      if (thumbsSwiper) {
        thumbsSwiper.destroy(true, true);
        thumbsSwiper = null;
      }
    }

    function buildSlides(images, titleText) {
      $mainWrapper.empty();
      $thumbsWrapper.empty();

      $.each(images, function (idx, item) {
        var src = typeof item === 'string' ? item : (item && item.src ? item.src : '');
        var alt = (typeof item === 'object' && item && item.alt)
          ? item.alt
          : (titleText + ' — Foto ' + (idx + 1));
        if (!src) {
          return;
        }

        var $mainSlide = $('<div class="swiper-slide service-models__slide chamfer-both"></div>');
        $('<img>', {
          src: src,
          alt: alt,
          'class': 'service-models__img',
          decoding: 'async'
        }).appendTo($mainSlide);
        $mainWrapper.append($mainSlide);

        var $thumbSlide = $('<div class="swiper-slide service-models__thumb chamfer-both"></div>');
        var $thumbInner = $('<span class="service-models__thumb-inner chamfer-both"></span>');
        $('<img>', {
          src: src,
          alt: alt,
          'class': 'service-models__thumb-img',
          decoding: 'async'
        }).appendTo($thumbInner);
        $thumbSlide.append($thumbInner);
        $thumbsWrapper.append($thumbSlide);
      });
    }

    function initSwipers(slideCount) {
      if (typeof window.Swiper === 'undefined' || !$mainEl.length) {
        return;
      }

      var desktopThumbs = Math.min(6, Math.max(2, slideCount || 5));

      if ($thumbsEl.length) {
        thumbsSwiper = new window.Swiper($thumbsEl[0], {
          spaceBetween: 8,
          slidesPerView: 2,
          freeMode: true,
          watchSlidesProgress: true,
          breakpoints: {
            640: {
              slidesPerView: Math.min(4, Math.max(2, slideCount || 4))
            },
            1200: {
              slidesPerView: desktopThumbs
            }
          }
        });
      }

      mainSwiper = new window.Swiper($mainEl[0], {
        loop: true,
        spaceBetween: 12,
        speed: 400,
        keyboard: {
          enabled: true
        },
        navigation: {
          prevEl: $prevBtn.length ? $prevBtn[0] : null,
          nextEl: $nextBtn.length ? $nextBtn[0] : null
        },
        thumbs: thumbsSwiper ? { swiper: thumbsSwiper } : undefined
      });

      if (thumbsSwiper) {
        mainSwiper.on('slideChange', function () {
          thumbsSwiper.slideTo(mainSwiper.realIndex);
        });
      }
    }

    function openLightbox($card) {
      var titleText = $.trim(String($card.attr('data-title') || $card.find('.portfolio-card__title').text() || ''));
      var rawImages = $card.attr('data-images');
      var images = [];

      if (rawImages) {
        try {
          images = $.parseJSON(rawImages) || [];
        } catch (err) {
          images = [];
        }
      }

      if (!images.length) {
        var fallbackSrc = $card.find('img').attr('src');
        if (fallbackSrc) {
          images = [fallbackSrc];
        }
      }

      $lastTrigger = $card;
      destroySwipers();
      $titleEl.text(titleText);
      buildSlides(images, titleText);

      lockScroll();
      $modal.addClass('is-open').attr('aria-hidden', 'false').stop(true, true).fadeIn(200, function () {
        ensureSwiperLoaded(function () {
          destroySwipers();
          initSwipers(images.length);
        });
        $modal.find('.js-portfolio-lightbox-close').trigger('focus');
      });
    }

    function closeLightbox() {
      if (!$modal.hasClass('is-open')) {
        return;
      }

      $modal.removeClass('is-open').attr('aria-hidden', 'true').stop(true, true).fadeOut(200, function () {
        destroySwipers();
        $mainWrapper.empty();
        $thumbsWrapper.empty();
        unlockScroll();
        if ($lastTrigger && $lastTrigger.length) {
          $lastTrigger.trigger('focus');
          $lastTrigger = null;
        }
      });
    }

    $(document).on('click', '.js-portfolio-card', function () {
      openLightbox($(this));
    });

    $modal.on('click', '.js-portfolio-lightbox-close', function () {
      closeLightbox();
    });

    $modal.on('click', function (event) {
      if (!$(event.target).closest('.portfolio-lightbox__wrap').length) {
        closeLightbox();
      }
    });

    $(document).on('keydown.flPortfolioLightbox', function (event) {
      if (event.key === 'Escape' && $modal.hasClass('is-open')) {
        closeLightbox();
      }
    });
  }

  /**
   * Внутренняя страница «Услуги под ключ»: галерея 3D-моделей (строго jQuery + Swiper)
   * - Основной зацикленный слайдер + нижний ряд миниатюр (6 ПК / 4 планшет / 2 мобильный).
   * - Красные кнопки-стрелки по бокам от миниатюр, красная рамка 2px у активной миниатюры.
   */
  function initServiceModelsGallery() {
    var $gallery = $('.js-service-models');
    if (!$gallery.length || typeof window.Swiper === 'undefined') {
      return;
    }

    var $mainEl = $gallery.find('.js-service-models-main');
    var $thumbsEl = $gallery.find('.js-service-models-thumbs');
    var $prevBtn = $gallery.find('.js-service-models-prev');
    var $nextBtn = $gallery.find('.js-service-models-next');

    var thumbsSwiper = null;
    if ($thumbsEl.length) {
      thumbsSwiper = new window.Swiper($thumbsEl[0], {
        spaceBetween: 8,
        slidesPerView: 2,
        freeMode: true,
        watchSlidesProgress: true,
        breakpoints: {
          640: {
            slidesPerView: 4
          },
          1200: {
            slidesPerView: 6
          }
        }
      });
    }

    if ($mainEl.length) {
      var mainSwiper = new window.Swiper($mainEl[0], {
        loop: true,
        spaceBetween: 12,
        speed: 450,
        navigation: {
          prevEl: $prevBtn.length ? $prevBtn[0] : null,
          nextEl: $nextBtn.length ? $nextBtn[0] : null
        },
        thumbs: thumbsSwiper ? { swiper: thumbsSwiper } : undefined
      });

      if (thumbsSwiper) {
        mainSwiper.on('slideChange', function () {
          thumbsSwiper.slideTo(mainSwiper.realIndex);
        });
      }
    }
  }

  /**
   * Внутренняя страница «Корзина» (строго на jQuery)
   * - Пересчёт стоимости каждого товара при +/- с учётом доп. услуг.
   * - Синхронное обновление списка в правом блоке Ihre Bestellung, итоговой суммы
   *   Insgesamt и счётчика корзины (Warenkorb) в шапке.
   * - Плавное удаление позиции и переключение на состояние пустой корзины.
   * - Для WooCommerce: точки подключения AJAX wc_cart_update / remove_cart_item.
   */
  function initCartPage() {
    var $page = $('.js-cart-page');
    if (!$page.length) {
      return;
    }

    var $layout = $page.find('.js-cart-layout');
    var $empty = $page.find('.js-cart-empty');
    var $summaryList = $page.find('.js-cart-summary-list');
    var $grandTotalEl = $page.find('.js-cart-total');

    function formatEuro(amount) {
      var fixed = Number(amount || 0).toFixed(2);
      var parts = fixed.split('.');
      var intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      return intPart + ',' + parts[1] + ' €';
    }

    function updateHeaderCartBadge(totalCount) {
      var $badge = $('.header-action[href="cart.html"] .js-header-badge, .header-action[href="#warenkorb"] .js-header-badge').first();
      if (!$badge.length) {
        return;
      }
      $badge.text(totalCount).toggleClass('is-empty', totalCount <= 0);
    }

    function recalcCart() {
      var $items = $page.find('.js-cart-item');
      var grandTotal = 0;
      var totalCount = 0;

      if (!$items.length) {
        $layout.hide();
        $empty.addClass('is-visible');
        $grandTotalEl.text(formatEuro(0));
        updateHeaderCartBadge(0);
        return;
      }

      $items.each(function () {
        var $item = $(this);
        var id = String($item.attr('data-item-id') || '');
        var unitPrice = parseFloat($item.attr('data-unit-price')) || 0;
        var extrasTotal = parseFloat($item.attr('data-extras-total')) || 0;
        var qty = parseInt($.trim($item.find('.js-cart-qty').text()), 10);
        if (isNaN(qty) || qty < 1) {
          qty = 1;
          $item.find('.js-cart-qty').text(qty);
        }

        var lineTotal = unitPrice * qty + extrasTotal;
        $item.find('.js-cart-item-price').text(formatEuro(lineTotal));

        // Понятная расшифровка цены единицы, количества и доп. опций
        var $noteEl = $item.find('.js-cart-item-note');
        if ($noteEl.length) {
          var noteText = qty > 1
            ? (qty + ' × ' + formatEuro(unitPrice))
            : ('Einzelpreis: ' + formatEuro(unitPrice));
          if (extrasTotal > 0) {
            noteText += ' + Zusatzoptionen: ' + formatEuro(extrasTotal);
          }
          $noteEl.text(noteText);
        }

        if (id) {
          $summaryList
            .find('.js-cart-summary-row[data-item-id="' + id + '"] .js-cart-summary-qty')
            .text(qty + ' Stück');
        }

        grandTotal += lineTotal;
        totalCount += qty;
      });

      $grandTotalEl.text(formatEuro(grandTotal));
      updateHeaderCartBadge(totalCount);
    }

    // Увеличение количества товара (+)
    $page.on('click', '.js-cart-plus', function () {
      var $item = $(this).closest('.js-cart-item');
      var $qtyEl = $item.find('.js-cart-qty');
      var qty = parseInt($.trim($qtyEl.text()), 10) || 1;
      $qtyEl.text(qty + 1);
      recalcCart();
    });

    // Уменьшение количества товара (-), минимум 1 шт.
    $page.on('click', '.js-cart-minus', function () {
      var $item = $(this).closest('.js-cart-item');
      var $qtyEl = $item.find('.js-cart-qty');
      var qty = parseInt($.trim($qtyEl.text()), 10) || 1;
      if (qty > 1) {
        $qtyEl.text(qty - 1);
        recalcCart();
      }
    });

    // Удаление товара из корзины (вместе с его строкой и доп. услугами в Ihre Bestellung)
    $page.on('click', '.js-cart-remove', function () {
      var $item = $(this).closest('.js-cart-item');
      var id = String($item.attr('data-item-id') || '');

      $item.stop(true, true).slideUp(220, function () {
        $item.remove();
        if (id) {
          $summaryList.find('.js-cart-summary-row[data-item-id="' + id + '"]').remove();
        }
        recalcCart();
      });
    });

    recalcCart();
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
    initPortfolioLightbox();
    initServiceModelsGallery();
    initFaqAccordion();
    initSeoToggle();
    initOrderModal();
    initCategoryPage();
    initProductPage();
    initCartPage();
  });

  // Повторный пересчёт высоты шапки после загрузки шрифтов
  $(window).on('load', syncHeaderHeight);
})(window.jQuery);
