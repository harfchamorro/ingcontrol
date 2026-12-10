/* =====================================================================
   IngControl · código compartido por todas las páginas
   - IC.API: dirección base de los webhooks de N8N (cambiarla solo aquí)
   - IC.lista(): saca el arreglo de datos de cualquier respuesta de N8N
   - Menú principal: se dibuja igual en todas las páginas
   ===================================================================== */
(function () {
  var IC = window.IC = window.IC || {};

  IC.API = 'https://primary-production-420b7.up.railway.app/webhook/';

  /* Respuestas de N8N: arreglo directo, {data:[...]}, {data:{...}} o texto que empieza con "=" */
  IC.lista = function (d) {
    if (typeof d === 'string') {
      try { d = JSON.parse(d.replace(/^=/, '')); } catch (e) { return []; }
    }
    if (Array.isArray(d)) return d;
    if (d && d.data !== undefined) return [].concat(d.data);
    return [];
  };

  /* POST a un webhook: IC.post('proyectos', {accion:'listar'}) */
  IC.post = async function (webhook, cuerpo) {
    var res = await fetch(IC.API + webhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo || {})
    });
    if (!res.ok) throw new Error('Error ' + res.status + ' en ' + webhook);
    var txt = await res.text();
    try { return JSON.parse(txt.replace(/^=/, '')); } catch (e) { return txt; }
  };

  /* Gráficos (Chart.js) con la letra y colores de la marca */
  if (window.Chart && Chart.defaults) {
    Chart.defaults.font.family = "'Barlow', system-ui, sans-serif";
    Chart.defaults.color = '#55657A';
    Chart.defaults.borderColor = '#CDD5DF';
  }

  /* ===================== Búsqueda y paginación ===================== */
  /* Texto sin tildes ni mayúsculas, para comparar */
  IC.normalizar = function (t) {
    return String(t == null ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  };

  /* ¿El registro contiene TODAS las palabras buscadas en alguno de los campos? */
  IC.coincide = function (registro, texto, campos) {
    var palabras = IC.normalizar(texto).split(/\s+/).filter(Boolean);
    if (!palabras.length) return true;
    var bolsa = campos.map(function (c) {
      var v = typeof c === 'function' ? c(registro) : registro[c];
      if (/^\d{4}-\d{2}-\d{2}/.test(v || '')) { var p = String(v).slice(0, 10).split('-'); v = v + ' ' + p[2] + '/' + p[1] + '/' + p[0]; }
      return IC.normalizar(v);
    }).join(' | ');
    return palabras.every(function (w) { return bolsa.indexOf(w) !== -1; });
  };

  /* Paginador: ver habilidad paginacion-herrajes-andina */
  IC.Paginador = function (cfg) {
    var s = this;
    s.lista = []; s.pagina = 1; s.porPagina = cfg.porPagina || 10; s.textoBuscado = '';
    s.totalPaginas = function () { return Math.max(1, Math.ceil(s.lista.length / s.porPagina)); };
    s.actualizar = function (lista, conservar) { s.lista = lista || []; s.ir(conservar ? s.pagina : 1, false); };
    s.ir = function (n, subir) {
      s.pagina = Math.min(Math.max(1, n), s.totalPaginas());
      var ini = (s.pagina - 1) * s.porPagina;
      cfg.dibujar(s.lista.slice(ini, ini + s.porPagina));
      s.pintarControles();
      if (subir !== false && cfg.ancla) { var a = document.getElementById(cfg.ancla); if (a) a.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    };
    function visibles(actual, total) {
      var set = [1, total, actual - 1, actual, actual + 1].filter(function (p) { return p >= 1 && p <= total; });
      set = set.filter(function (p, i) { return set.indexOf(p) === i; }).sort(function (a, b) { return a - b; });
      var out = []; set.forEach(function (p, i) { if (i && p - set[i - 1] > 1) out.push('…'); out.push(p); }); return out;
    }
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    s.pintarControles = function () {
      var nav = document.getElementById(cfg.controles); if (!nav) return;
      var n = s.lista.length, tp = s.totalPaginas(), p = s.pagina;
      nav.hidden = false;
      var desde = n ? (p - 1) * s.porPagina + 1 : 0, hasta = Math.min(p * s.porPagina, n);
      var info = s.textoBuscado
        ? '<b>' + n + '</b> resultado' + (n === 1 ? '' : 's') + ' para «' + esc(s.textoBuscado) + '»' + (n > s.porPagina ? ' · mostrando ' + desde + '–' + hasta : '')
        : 'Mostrando <b>' + desde + '–' + hasta + '</b> de <b>' + n + '</b> ' + (cfg.nombre || 'registros');
      if (n === 0 && !s.textoBuscado) { nav.innerHTML = ''; nav.hidden = true; return; }
      if (n <= s.porPagina && !cfg.opciones) { nav.innerHTML = '<div class="pag-info">' + info + '</div>'; return; }
      var b = function (txt, dest, dis, extra) { return '<button type="button" class="pag-btn ' + (extra || '') + '" data-ir="' + dest + '"' + (dis ? ' disabled' : '') + '>' + txt + '</button>'; };
      var nums = visibles(p, tp).map(function (x) {
        return x === '…' ? '<span class="pag-puntos">…</span>'
          : '<button type="button" class="pag-btn pag-num" data-ir="' + x + '"' + (x === p ? ' aria-current="page"' : '') + ' aria-label="Página ' + x + '">' + x + '</button>';
      }).join('');
      var selector = cfg.opciones ? '<label class="pag-por">Ver <select data-por>' + cfg.opciones.map(function (o) { return '<option' + (o === s.porPagina ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></label>' : '';
      nav.innerHTML = '<div class="pag-info">' + info + '</div><div class="pag-botones">' +
        b('« Primera', 1, p === 1, 'pag-extremo') + b('‹ Anterior', p - 1, p === 1) +
        '<span class="pag-numeros">' + nums + '</span><span class="pag-movil">Página ' + p + ' de ' + tp + '</span>' +
        b('Siguiente ›', p + 1, p === tp) + b('Última »', tp, p === tp, 'pag-extremo') + '</div>' + selector;
      nav.querySelectorAll('[data-ir]').forEach(function (el) { el.onclick = function () { s.ir(parseInt(el.getAttribute('data-ir'), 10)); }; });
      var sel = nav.querySelector('[data-por]'); if (sel) sel.onchange = function () { s.porPagina = parseInt(sel.value, 10); s.ir(1); };
    };
  };

  /* Conecta un campo de búsqueda: espera 250 ms, Esc limpia, la ✕ limpia */
  IC.buscador = function (idCampo, alCambiar) {
    var campo = document.getElementById(idCampo); if (!campo) return;
    var t; campo.setAttribute('type', 'search'); campo.setAttribute('autocomplete', 'off');
    campo.removeAttribute('oninput'); campo.oninput = null;
    campo.addEventListener('input', function () { clearTimeout(t); t = setTimeout(alCambiar, 250); });
    campo.addEventListener('keydown', function (e) { if (e.key === 'Escape') { campo.value = ''; alCambiar(); } });
    campo.addEventListener('search', alCambiar);
  };

  /* Bloque "sin resultados" con botón para limpiar */
  IC.sinResultados = function (texto, idCampo, alLimpiar, colspan) {
    var esc = String(texto).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
    var html = texto
      ? 'No hay resultados para «' + esc + '».<br><button type="button" class="btn btn-ghost btn-sm" data-limpiar="' + idCampo + '">Limpiar búsqueda</button>'
      : 'No hay registros con estos filtros.';
    html = '<div class="sin-resultados">' + html + '</div>';
    if (colspan) html = '<tr><td colspan="' + colspan + '">' + html + '</td></tr>';
    setTimeout(function () {
      var b = document.querySelector('[data-limpiar="' + idCampo + '"]');
      if (b) b.onclick = function () { var c = document.getElementById(idCampo); if (c) c.value = ''; alLimpiar(); };
    });
    return html;
  };

  /* Menú: para agregar una página nueva, agrégala solo aquí */
  IC.MENU = [
    { href: 'dashboard.html',      texto: 'Dashboard' },
    { href: 'proyectos.html',      texto: 'Proyectos' },
    { href: 'cronograma.html',     texto: 'Cronograma' },
    { href: 'registro.html',       texto: 'Registro de tiempo' },
    { href: 'ingenieros.html',     texto: 'Ingenieros' },
    { href: 'tipos-proyecto.html', texto: 'Tipos de proyecto' },
    { href: 'actividades.html',    texto: 'Actividades' }
  ];

  function paginaActual() {
    var p = location.pathname.split('/').pop() || 'dashboard.html';
    if (p.indexOf('.') === -1) p += '.html';   // /proyectos -> proyectos.html
    return p;
  }

  function dibujarMenu() {
    var nav = document.getElementById('menu');
    if (!nav) return;
    var actual = paginaActual();
    nav.innerHTML = IC.MENU.map(function (m) {
      var activo = m.href === actual;
      return '<a href="' + m.href + '"' + (activo ? ' class="active" aria-current="page"' : '') + '>' + m.texto + '</a>';
    }).join('');
    var a = nav.querySelector('[aria-current]');
    if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dibujarMenu);
  else dibujarMenu();
})();
