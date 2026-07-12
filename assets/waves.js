/* ============================================================
   HUE & ME — Water-waves backdrop (WebGL)
   Motion adapted pixel-for-pixel from the Claude Design handoff
   ("Water Waves Backdrop"); re-tinted to the Hue & Me palette.
   Drives any element with [data-waves]. Colors can be overridden
   per element via data-deep / data-mid / data-light / data-foam.
   ============================================================ */
(function () {
  'use strict';

  // Original handoff palette (dark teal water). Override on the element
  // with data-deep / data-mid / data-light / data-foam attrs.
  var BRAND = {
    deep:  '#050d0e', // near-black teal
    mid:   '#173330', // mid teal-green
    light: '#3f6b60', // muted green-grey
    foam:  '#9fc2b6'  // pale foam highlight
  };

  var VSRC =
    'attribute vec2 a_pos;' +
    'void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }';

  // Fragment shader — unchanged from the handoff (domain-warped fbm water
  // with drifting foam crests, depth darkening and a soft vignette).
  var FSRC = [
    'precision highp float;',
    'uniform vec2 u_res;',
    'uniform float u_time;',
    'uniform vec3 c_deep;',
    'uniform vec3 c_mid;',
    'uniform vec3 c_light;',
    'uniform vec3 c_foam;',
    'float hash(vec2 p){',
    '  p = fract(p * vec2(123.34, 345.45));',
    '  p += dot(p, p + 34.345);',
    '  return fract(p.x * p.y);',
    '}',
    'float noise(vec2 p){',
    '  vec2 i = floor(p); vec2 f = fract(p);',
    '  f = f * f * (3.0 - 2.0 * f);',
    '  float a = hash(i);',
    '  float b = hash(i + vec2(1.0, 0.0));',
    '  float c = hash(i + vec2(0.0, 1.0));',
    '  float d = hash(i + vec2(1.0, 1.0));',
    '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
    '}',
    'float fbm(vec2 p){',
    '  float v = 0.0; float amp = 0.5;',
    '  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);',
    '  for (int i = 0; i < 6; i++){',
    '    v += amp * noise(p);',
    '    p = rot * p * 2.0;',
    '    amp *= 0.5;',
    '  }',
    '  return v;',
    '}',
    'void main(){',
    '  vec2 uv = gl_FragCoord.xy / u_res.xy;',
    '  vec2 p = uv * vec2(u_res.x / u_res.y, 1.0) * 2.6;',
    '  float t = u_time * 0.022;',
    '  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3 - t)));',
    '  vec2 r = vec2(',
    '    fbm(p + 3.5 * q + vec2(1.7, 9.2) + 0.15 * t),',
    '    fbm(p + 3.5 * q + vec2(8.3, 2.8) - 0.12 * t)',
    '  );',
    '  float f = fbm(p + 3.2 * r);',
    '  vec3 col = mix(c_deep, c_mid, clamp(f * f * 2.1, 0.0, 1.0));',
    '  col = mix(col, c_light, clamp(length(q) * 0.85, 0.0, 1.0));',
    '  col = mix(col, c_foam, clamp(r.x * r.x * 1.4, 0.0, 1.0) * 0.65);',
    '  vec2 fp = p * 1.35 + vec2(u_time * 0.05, -u_time * 0.03);',
    '  float foamBase = fbm(fp + 2.0 * r);',
    '  float crest = smoothstep(0.62, 0.82, foamBase);',
    '  float streak = fbm(fp * 2.3 + vec2(-u_time * 0.04, u_time * 0.02));',
    '  crest *= smoothstep(0.35, 0.7, streak);',
    '  col = mix(col, c_foam, clamp(crest, 0.0, 1.0) * 0.7);',
    '  float depth = smoothstep(0.05, 0.72, uv.y);',
    '  col *= mix(0.32, 1.0, depth);',
    '  vec2 vd = uv - 0.5;',
    '  float vig = smoothstep(1.05, 0.35, length(vd) * 1.25);',
    '  col *= mix(0.78, 1.0, vig);',
    '  col = pow(col, vec3(0.92));',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function hexToVec(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }

  function initWaves(host) {
    var canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'display:block;width:100%;height:100%';
    host.insertBefore(canvas, host.firstChild);

    var gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: false }) ||
             canvas.getContext('experimental-webgl');
    if (!gl) { host.setAttribute('data-waves-fallback', ''); return; } // solid bg fallback stays

    var prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VSRC));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FSRC));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, 'u_res');
    var uTime = gl.getUniformLocation(prog, 'u_time');

    function col(attr, fallback) {
      var v = host.getAttribute(attr);
      return hexToVec(v && /^#([0-9a-f]{6})$/i.test(v) ? v : fallback);
    }
    gl.uniform3fv(gl.getUniformLocation(prog, 'c_deep'),  col('data-deep',  BRAND.deep));
    gl.uniform3fv(gl.getUniformLocation(prog, 'c_mid'),   col('data-mid',   BRAND.mid));
    gl.uniform3fv(gl.getUniformLocation(prog, 'c_light'), col('data-light', BRAND.light));
    gl.uniform3fv(gl.getUniformLocation(prog, 'c_foam'),  col('data-foam',  BRAND.foam));

    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    function resize() {
      var w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      var h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    }

    function draw(timeSec) {
      resize();
      gl.uniform1f(uTime, timeSec);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // Size from a ResizeObserver on the host so the first correct layout is
    // captured reliably (avoids a 0-width first frame), plus resize handling.
    resize();
    if ('ResizeObserver' in window) {
      new ResizeObserver(resize).observe(host);
    } else {
      window.addEventListener('resize', resize);
    }

    // Respect reduced motion — render a single static frame, no loop.
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { draw(12.0); return; }

    var raf = null, start = performance.now(), visible = true;
    function loop() {
      if (visible) {
        draw((performance.now() - start) / 1000);
        raf = requestAnimationFrame(loop);
      }
    }
    // Pause the render loop while the backdrop is scrolled out of view.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var wasVisible = visible;
        visible = entries[0].isIntersecting;
        if (visible && !wasVisible) { start = performance.now() - 0; raf = requestAnimationFrame(loop); }
        else if (!visible && raf) { cancelAnimationFrame(raf); raf = null; }
      }, { threshold: 0 }).observe(host);
    }
    loop();
  }

  function boot() {
    var hosts = document.querySelectorAll('[data-waves]');
    for (var i = 0; i < hosts.length; i++) initWaves(hosts[i]);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
