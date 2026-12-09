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
