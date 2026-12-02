/* CIPRODEC – barra de acceso arriba de todas las páginas:
   "Si sos cliente, ingresá acá" (cliente.html) y "Si sos constructor, ingresá acá" (constructor.html).
   La carga src/config.js, así no hay que tocar cada página. Oculta del menú los enlaces viejos
   "Constructores" e "Ingresar" (ahora están en la barra). */
(function () {
  if (window.__cipAccesos) return; window.__cipAccesos = true;
  var src = (document.currentScript && document.currentScript.src) || '';
  var base = src ? src.replace(/src\/accesos\.js.*$/, '') : './';
  function armar() {
    var h = document.querySelector('header.top');
    if (!h || document.querySelector('.acc-barra')) return;
    var st = document.createElement('style');
    st.textContent =
      '.acc-barra{background:#0e0e0e;border-bottom:1px solid rgba(255,255,255,.08)}' +
      '.acc-barra .wrap{display:flex;justify-content:flex-end;align-items:center;gap:8px;padding-top:6px;padding-bottom:6px}' +
      '.acc-barra a{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:7px;text-decoration:none;font:600 13px/1.2 Montserrat,"Segoe UI",Helvetica,Arial,sans-serif;white-space:nowrap;min-height:34px}' +
      '.acc-barra a b{font-weight:700}.acc-barra a.acc-cli{background:#E8262B;color:#fff}.acc-barra a.acc-con{color:#fff;border:1.5px solid rgba(255,255,255,.5)}' +
      '.acc-barra a:hover{filter:brightness(1.12)}.acc-barra a:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
      '.acc-barra a[aria-current]{box-shadow:inset 0 -3px 0 #fff}.acc-barra svg{width:15px;height:15px;flex:none}' +
      '.acc-barra .c{display:none}' +
      'nav.links a.ingresar,nav.links a[href$="constructor.html"]{display:none!important}' +
      '@media(max-width:600px){.acc-barra a{flex:1;justify-content:center;font-size:12px;padding:6px 8px}.acc-barra .l{display:none}.acc-barra .c{display:inline}}';
    document.head.appendChild(st);
    var pag = location.pathname.split('/').pop();
    var lock = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    var d = document.createElement('div'); d.className = 'acc-barra';
    d.innerHTML = '<div class="wrap" role="group" aria-label="Ingresar">' +
      '<a class="acc-cli" href="' + base + 'cliente.html"' + (pag === 'cliente.html' || pag === 'obra.html' ? ' aria-current="page"' : '') + '>' + lock +
        '<span class="l"><span class="es">Si sos cliente, <b>ingresá acá</b></span><span class="pt">Se você é cliente, <b>entre aqui</b></span></span>' +
        '<span class="c"><span class="es">Clientes: <b>ingresar</b></span><span class="pt">Clientes: <b>entrar</b></span></span></a>' +
      '<a class="acc-con" href="' + base + 'constructor.html"' + (pag === 'constructor.html' ? ' aria-current="page"' : '') + '>' + lock +
        '<span class="l"><span class="es">Si sos constructor, <b>ingresá acá</b></span><span class="pt">Se você é construtor, <b>entre aqui</b></span></span>' +
        '<span class="c"><span class="es">Constructores: <b>ingresar</b></span><span class="pt">Construtoras: <b>entrar</b></span></span></a>' +
      '</div>';
    h.parentNode.insertBefore(d, h);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', armar); else armar();
})();
