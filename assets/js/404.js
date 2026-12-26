/**
 * FIGHT LIFE — Интерактив страницы 404 (assets/js/404.js)
 * Псевдо-3D физика боксёрской груши (маятник + кручение + деформация)
 * и эффекты частиц удара на canvas. Реализовано строго на jQuery.
 * Подключается только на странице 404.html (WP: шаблон 404.php).
 */
(function ($) {
  'use strict';

  if (!$) {
    return;
  }

  function initPunchingBag404() {
    var $hero = $('.js-hero-404');
    var $bagStage = $hero.find('.js-bag-stage');
    var $bagPivot = $hero.find('.js-bag-pivot');
    var $bagDeform = $hero.find('.js-bag-deform');
    var $bagShadow = $hero.find('.js-bag-shadow');
    var $bagSheen = $hero.find('.js-bag-sheen');
    var $bagRim = $hero.find('.js-bag-rim');
    var $impactCanvas = $hero.find('.js-impact-canvas');

    if (!$hero.length || !$bagStage.length || !$bagPivot.length || !$bagDeform.length || !$bagShadow.length || !$impactCanvas.length) {
      return;
    }

    var heroEl = $hero[0];
    var stageEl = $bagStage[0];
    var pivotEl = $bagPivot[0];
    var deformEl = $bagDeform[0];
    var shadowEl = $bagShadow[0];
    var sheenEl = $bagSheen.length ? $bagSheen[0] : null;
    var rimEl = $bagRim.length ? $bagRim[0] : null;
    var canvasEl = $impactCanvas[0];
    var ctx = canvasEl.getContext('2d');
    if (!ctx) {
      return;
    }

    var DEG2RAD = Math.PI / 180;
    var GRAVITY_Z = 13.5;
    var STIFFNESS_X = 25.0;
    var TORSION_Y = 18.0;
    var DAMPING_Z_60 = 0.962;
    var DAMPING_X_60 = 0.935;
    var DAMPING_Y_60 = 0.942;

    var MAX_ANGLE_Z = 40.0;
    var MIN_ANGLE_X = -28.0;
    var MAX_ANGLE_X = 10.0;
    var MAX_ANGLE_Y = 14.0;

    var state = {
      angleZ: 0,
      velZ: 0,
      angleX: 0,
      velX: 0,
      angleY: 0,
      velY: 0,
      deformAmp: 0,
      deformDirX: 0,
      deformPhase: 0,
      deformDepth: 0,
      lastHitTime: 0,
      comboCount: 0
    };

    var particles = [];
    var flashes = [];

    function clamp(val, min, max) {
      return Math.max(min, Math.min(max, val));
    }

    function getBagMetrics() {
      var width = pivotEl.offsetWidth || 210;
      var height = pivotEl.offsetHeight || width * (1186 / 420);
      return {
        width: width,
        height: height,
        halfWidth: width * 0.435,
        hitTop: height * 0.04,
        hitBottom: height * 0.985,
        shadowLever: height * 0.74
      };
    }

    function resizeCanvas() {
      var rect = heroEl.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasEl.width = Math.round(rect.width * dpr);
      canvasEl.height = Math.round(rect.height * dpr);
      $impactCanvas.css({
        width: rect.width + 'px',
        height: rect.height + 'px'
      });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeCanvas();
    $(window).on('resize.fl404', resizeCanvas);

    function getBagLocalPoint(clientX, clientY) {
      var stageRect = stageEl.getBoundingClientRect();
      var pivotX = stageRect.left + stageRect.width * 0.5;
      var pivotY = stageRect.top;
      var metrics = getBagMetrics();

      var dx = clientX - pivotX;
      var dy = clientY - pivotY;
      var rad = -state.angleZ * DEG2RAD;
      var cos = Math.cos(rad);
      var sin = Math.sin(rad);

      var localX = dx * cos - dy * sin;
      var localY = dx * sin + dy * cos;

      var inside =
        Math.abs(localX) <= metrics.halfWidth &&
        localY >= metrics.hitTop &&
        localY <= metrics.hitBottom;

      return {
        localX: localX,
        localY: localY,
        hitX: clamp(localX / metrics.halfWidth, -1, 1),
        hitY: clamp(localY / metrics.hitBottom, 0, 1),
        inside: inside
      };
    }

    function spawnImpactFX(clientX, clientY, strength, pushDirX) {
      var heroRect = heroEl.getBoundingClientRect();
      var x = clientX - heroRect.left;
      var y = clientY - heroRect.top;
      var s = clamp(strength, 0.1, 1.0);

      flashes.push({
        x: x,
        y: y,
        radius: 14 + s * 34,
        alpha: 0.14 + s * 0.42,
        life: 0,
        maxLife: 0.12 + s * 0.08
      });

      var count = Math.round(3 + s * 12);
      for (var i = 0; i < count; i += 1) {
        var spreadAngle = (Math.random() - 0.5) * 1.6;
        var baseAngle = pushDirX !== 0
          ? (pushDirX > 0 ? 0 : Math.PI) + spreadAngle * 0.75
          : Math.random() * Math.PI * 2;
        var speed = (45 + Math.random() * 140) * (0.45 + s * 0.95);

        particles.push({
          x: x + (Math.random() - 0.5) * 10,
          y: y + (Math.random() - 0.5) * 14,
          vx: Math.cos(baseAngle) * speed,
          vy: Math.sin(baseAngle) * speed - (18 + Math.random() * 35),
          size: 1.2 + Math.random() * (1.5 + s * 2.2),
          alpha: 0.25 + s * 0.55,
          life: 0,
          maxLife: 0.28 + Math.random() * (0.22 + s * 0.28),
          isRedTint: Math.random() < 0.25
        });
      }
    }

    function applyStrike(opts) {
      var now = window.performance.now();
      if (now - state.lastHitTime < 420) {
        state.comboCount = Math.min(state.comboCount + 1, 5);
      } else {
        state.comboCount = 1;
      }
      state.lastHitTime = now;

      var comboBoost = 1 + (state.comboCount - 1) * 0.08;
      var lever = 0.22 + 0.78 * Math.pow(clamp(opts.hitY, 0.05, 1), 1.12);
      var impulseZ = 0;
      var impulseX = 0;
      var impulseY = 0;
      var strength = 0;
      var pushDirX = 0;

      if (Math.abs(opts.hitX) < 0.25) {
        impulseX = -(58 + 105 * lever) * comboBoost;
        var sideSign = opts.hitX === 0 ? (Math.random() < 0.5 ? -1 : 1) : (opts.hitX > 0 ? 1 : -1);
        var sideNudge = sideSign * (10 + Math.abs(opts.hitX) * 42 + Math.random() * 12);
        impulseZ = -sideNudge * lever;
        impulseY = -opts.hitX * 52 * lever;
        strength = clamp(0.28 + 0.48 * lever, 0.2, 0.88);
        pushDirX = 0;
      } else {
        var sideFactor = 0.55 + 0.45 * Math.abs(opts.hitX);
        var dirSign = opts.hitX < 0 ? -1 : 1;
        impulseZ = dirSign * (46 + 98 * lever) * sideFactor * comboBoost;
        impulseX = -(14 + 26 * lever) * (1 - Math.abs(opts.hitX) * 0.4);
        impulseY = -dirSign * (32 + 40 * Math.abs(opts.hitX)) * lever;
        strength = clamp(0.24 + 0.58 * lever * sideFactor, 0.18, 0.92);
        pushDirX = -dirSign;
      }

      state.velZ = clamp(state.velZ + impulseZ, -320, 320);
      state.velX = clamp(state.velX + impulseX, -240, 180);
      state.velY = clamp(state.velY + impulseY, -220, 220);

      state.deformAmp = Math.min(state.deformAmp + strength * 0.075, 0.09);
      state.deformDirX = pushDirX !== 0 ? pushDirX : (opts.hitX >= 0 ? -1 : 1);
      state.deformPhase = 0;
      state.deformDepth = Math.min(state.deformDepth + strength * 0.045, 0.06);

      spawnImpactFX(opts.clientX, opts.clientY, strength, pushDirX);
    }

    // Удар по груше только при нажатии мышью или касании пальцем
    $bagPivot.on('pointerdown.fl404', function (jqEvent) {
      var ev = jqEvent.originalEvent;
      if (!ev || (ev.button !== 0 && ev.pointerType === 'mouse')) {
        return;
      }
      jqEvent.preventDefault();

      var hit = getBagLocalPoint(ev.clientX, ev.clientY);
      if (hit.inside) {
        applyStrike({
          clientX: ev.clientX,
          clientY: ev.clientY,
          hitX: hit.hitX,
          hitY: hit.hitY
        });
      }
    });

    var lastTime = window.performance.now();
    var startTime = lastTime;

    function tick(now) {
      var dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      var elapsed = (now - startTime) / 1000;

      // 1. Маятник и кручение
      var accZ = -GRAVITY_Z * (Math.sin(state.angleZ * DEG2RAD) / DEG2RAD);
      state.velZ += accZ * dt;
      state.velZ *= Math.pow(DAMPING_Z_60, dt * 60);
      state.angleZ += state.velZ * dt;

      if (state.angleZ > MAX_ANGLE_Z) {
        state.angleZ = MAX_ANGLE_Z;
        if (state.velZ > 0) {
          state.velZ *= -0.32;
        }
      } else if (state.angleZ < -MAX_ANGLE_Z) {
        state.angleZ = -MAX_ANGLE_Z;
        if (state.velZ < 0) {
          state.velZ *= -0.32;
        }
      }

      var accX = -STIFFNESS_X * state.angleX;
      state.velX += accX * dt;
      state.velX *= Math.pow(DAMPING_X_60, dt * 60);
      state.angleX += state.velX * dt;

      if (state.angleX < MIN_ANGLE_X) {
        state.angleX = MIN_ANGLE_X;
        if (state.velX < 0) {
          state.velX *= -0.35;
        }
      } else if (state.angleX > MAX_ANGLE_X) {
        state.angleX = MAX_ANGLE_X;
        if (state.velX > 0) {
          state.velX *= -0.3;
        }
      }

      var accY = -TORSION_Y * state.angleY - state.velZ * 0.04;
      state.velY += accY * dt;
      state.velY *= Math.pow(DAMPING_Y_60, dt * 60);
      state.angleY = clamp(state.angleY + state.velY * dt, -MAX_ANGLE_Y, MAX_ANGLE_Y);

      // 2. Лёгкое «живое» покачивание в покое
      var motionEnergy = clamp((Math.abs(state.angleZ) + Math.abs(state.velZ) * 0.15) / 15, 0, 1);
      var idleWeight = 1 - motionEnergy * 0.65;
      var idleZ = (Math.sin(elapsed * 0.85) * 0.44 + Math.sin(elapsed * 1.48) * 0.16) * idleWeight;
      var idleX = Math.cos(elapsed * 0.72) * 0.22 * idleWeight;
      var idleY = Math.sin(elapsed * 0.62) * 1.3 * idleWeight;

      var totalZ = state.angleZ + idleZ;
      var totalX = state.angleX + idleX;
      var totalY = state.angleY + idleY;
      var depthScale = clamp(1 + totalX * 0.003, 0.9, 1.03);

      pivotEl.style.transform =
        'rotateX(' + totalX.toFixed(3) + 'deg) rotateY(' + totalY.toFixed(3) + 'deg) rotateZ(' + totalZ.toFixed(3) + 'deg) scale(' + depthScale.toFixed(4) + ')';

      // 3. Цилиндрический блик и красный рефлекс
      if (sheenEl) {
        var sheenShift = clamp(totalZ * 0.65 + totalY * 1.1, -24, 24);
        var sheenOpacity = clamp(
          0.78 + Math.abs(totalZ) * 0.005 + Math.abs(totalY) * 0.01 - Math.max(0, -totalX) * 0.014,
          0.42,
          1.0
        );
        sheenEl.style.transform = 'translateX(' + sheenShift.toFixed(2) + '%)';
        sheenEl.style.opacity = sheenOpacity.toFixed(3);
      }

      if (rimEl) {
        var rimLeft = clamp(0.22 + (-totalZ * 0.0045) + (totalY * 0.007), 0.08, 0.4);
        var rimRight = clamp(0.17 + (totalZ * 0.0045) + (-totalY * 0.007), 0.06, 0.36);
        rimEl.style.setProperty('--rim-left', rimLeft.toFixed(3));
        rimEl.style.setProperty('--rim-right', rimRight.toFixed(3));
      }

      // 4. Упругая микродеформация при ударе
      if (state.deformAmp > 0.0005 || state.deformDepth > 0.0005) {
        state.deformPhase += dt * 42;
        var decay = Math.pow(0.84, dt * 60);
        state.deformAmp *= decay;
        state.deformDepth *= decay;

        var osc = Math.cos(state.deformPhase);
        var scaleX = 1 - state.deformAmp * osc * 0.65 - state.deformDepth * 0.3;
        var scaleY = 1 + state.deformAmp * osc * 0.35;
        var shiftX = state.deformDirX * state.deformAmp * 70 * osc;

        deformEl.style.transform =
          'translateX(' + shiftX.toFixed(2) + 'px) scaleX(' + scaleX.toFixed(4) + ') scaleY(' + scaleY.toFixed(4) + ')';
      } else if (deformEl.style.transform !== '') {
        state.deformAmp = 0;
        state.deformDepth = 0;
        deformEl.style.transform = '';
      }

      // 5. Синхронизированная тень на полу
      var metrics = getBagMetrics();
      var shadowOffsetX = -Math.sin(totalZ * DEG2RAD) * metrics.shadowLever;
      var shadowScaleX = clamp(1 - Math.abs(totalZ) * 0.004 + totalX * 0.006, 0.75, 1.08);
      var shadowOpacity = clamp(0.9 - Math.abs(totalZ) * 0.011 + totalX * 0.008, 0.32, 0.95);

      shadowEl.style.transform =
        'translateX(calc(-50% + ' + shadowOffsetX.toFixed(1) + 'px)) scaleX(' + shadowScaleX.toFixed(3) + ')';
      shadowEl.style.opacity = shadowOpacity.toFixed(3);

      // 6. Вспышка и частицы пыли
      if (flashes.length > 0 || particles.length > 0) {
        ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

        for (var i = flashes.length - 1; i >= 0; i -= 1) {
          var f = flashes[i];
          f.life += dt;
          if (f.life >= f.maxLife) {
            flashes.splice(i, 1);
            continue;
          }
          var t = f.life / f.maxLife;
          var alpha = f.alpha * (1 - t);
          var r = f.radius * (0.55 + 0.65 * t);

          var grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
          grad.addColorStop(0, 'rgba(255, 240, 235, ' + alpha.toFixed(3) + ')');
          grad.addColorStop(0.45, 'rgba(255, 60, 40, ' + (alpha * 0.45).toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(255, 0, 0, 0)');

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
          ctx.fill();
        }

        for (var j = particles.length - 1; j >= 0; j -= 1) {
          var p = particles[j];
          p.life += dt;
          if (p.life >= p.maxLife) {
            particles.splice(j, 1);
            continue;
          }
          var drag = Math.pow(0.92, dt * 60);
          p.vx *= drag;
          p.vy = p.vy * drag + 55 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          var pt = p.life / p.maxLife;
          var pAlpha = p.alpha * (1 - pt * pt);
          ctx.fillStyle = p.isRedTint
            ? 'rgba(255, 110, 95, ' + pAlpha.toFixed(3) + ')'
            : 'rgba(235, 235, 235, ' + pAlpha.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
      }

      window.requestAnimationFrame(tick);
    }

    window.requestAnimationFrame(tick);
  }

  $(initPunchingBag404);
})(window.jQuery);
