/* Lista DALA · la app
   Dueños: la lista por grupos, agregar (pegar la lista de WhatsApp) y la noche.
   Seguridad: solo la lista ("Lista" y "Boxes y mesas") y las casillas de ingreso.
   Marcar, desmarcar y borrar siempre piden confirmación.
   Con Firebase configurado la lista es compartida y en tiempo real; si no, se guarda en este equipo. */
(function () {
  'use strict';
  const L = window.DalaLector;
  const CFG = window.DALA || { firebase: null };
  const EN_PRUEBA = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const hora = ts => { const d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const soloDig = s => String(s || '').replace(/\D/g, '');
  const nuevoId = () => { const a = new Uint8Array(15); crypto.getRandomValues(a); return [...a].map(b => 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'[b % 62]).join(''); };

  /* ===== íconos que faltan en estilo.js ===== */
  const EXTRA = {
    ojo: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    ojo2: '<path d="M3 3l18 18M10.6 6.1c.5-.1.9-.1 1.4-.1 6 0 9.5 6 9.5 6a17 17 0 0 1-3.3 4M6.6 7.1C4 8.9 2.5 12 2.5 12S6 18 12 18c1.6 0 3-.4 4.3-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    clip: '<rect x="8" y="3.5" width="8" height="4" rx="1.5"/><path d="M8.5 5.5H6.5A1.5 1.5 0 0 0 5 7v12.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V7a1.5 1.5 0 0 0-1.5-1.5h-2"/>',
    lapiz: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
    bajar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    salir: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h10"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4.5h4.5"/>',
    enviar: '<path d="M4 12l16-8-6 16-2.5-6.5z"/><path d="M11.5 13.5L20 4"/>',
    mas: '<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>',
    llave: '<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3M16 7l3 3M14 9l2 2"/>',
    nube: '<path d="M7 18h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 9.6 4.2 4.2 0 0 0 7 18z"/><path d="M4 4l16 16"/>'
  };
  Object.assign(Estilo.IC, EXTRA);
  $$('[data-ic]').forEach(el => { if (EXTRA[el.dataset.ic]) el.innerHTML = ''; });
  Estilo.pintar();
  Estilo.tema('#D0251A');
  const ic = (n, cls) => `<span class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${Estilo.IC[n] || ''}</svg></span>`;

  /* ===== guardar en el equipo ===== */
  const memoria = {};
  const ls = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return k in memoria ? memoria[k] : null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { memoria[k] = v; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { delete memoria[k]; } }
  };
  const K_DATOS = 'dala-lista-v2', K_SESION = 'dala-sesion-v2', K_ROL = 'dala-rol-';
  ls.del('dala-lista-v1'); ls.del('dala-sesion'); /* la versión anterior traía nombres de ejemplo */

  /* ===== las listas ===== */
  const CATS = [
    { id: 'emb', nombre: 'Embajadoras', lbl: 'Embajadora', ph: 'Nombre de la embajadora', puerta: 'lista' },
    { id: 'com', nombre: 'Comitiva', lbl: 'Comitiva de', ph: 'Opcional', puerta: 'lista' },
    { id: 'inv', nombre: 'Invitados', lbl: 'Invitados de', ph: 'Opcional', puerta: 'lista' },
    { id: 'gen', nombre: 'Lista general', lbl: 'Enviada por', ph: 'Opcional', puerta: 'lista' },
    { id: 'box', nombre: 'Boxes', uno: 'Box', lbl: 'Box', ph: 'Box 3', puerta: 'bm' },
    { id: 'mesa', nombre: 'Mesas', uno: 'Mesa', lbl: 'Mesa', ph: 'Mesa 5', puerta: 'bm' }
  ];
  const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
  const ORDEN = Object.fromEntries(CATS.map((c, i) => [c.id, i]));
  function etiquetaDe(cat, grupo) {
    const c = CAT[cat];
    if (c.uno) return grupo ? (L.clave(grupo).startsWith(L.clave(c.uno)) ? grupo : c.uno + ' · ' + grupo) : c.uno + ' sin nombre';
    return grupo ? c.nombre + ' · ' + grupo : c.nombre;
  }
  const etiqueta = p => etiquetaDe(p.cat, p.grupo);

  /* quien está a cargo del grupo (la embajadora, quien invita, quien envió la lista,
     el dueño del box o de la mesa) también entra a la lista como una persona más */
  const ROL_ENC = { emb: 'Embajadora', com: 'A cargo', inv: 'Invita', gen: 'Envió la lista', box: 'A cargo', mesa: 'A cargo' };
  const NO_ES_NOMBRE = new Set(['vip', 'staff', 'general', 'lista', 'box', 'mesa', 'invitados', 'comitiva', 'promo', 'prensa', 'sin nombre']);
  function encargadoDe(grupo) {
    let s = String(grupo || '').replace(/\s+/g, ' ').trim();
    s = s.replace(/^(?:box(?:es)?|mesas?)\b\.?\s*(?:n[°ºo]\.?\s*|#\s*)?(?:vip\b\s*)?(?:\w*\d\w*\b)?/i, ' ');
    s = s.replace(/^\s*(?:lista|embajador(?:a|as|es)?|comitiva|invitad[oa]s?|invitaci[oó]n|enviad[oa]|general)\b/i, ' ');
    s = s.replace(/[·|:()\[\]–—-]+/g, ' ').replace(/\s+/g, ' ').trim();
    for (let i = 0; i < 3; i++) s = s.replace(/^(?:a nombre de|a cargo de|reservad[oa] por|reserva de|encargad[oa](?: de)?|responsable(?: de)?|de|del|por|para)\s+/i, '').trim();
    if (!s || NO_ES_NOMBRE.has(L.clave(s)) || s.split(' ').length > 5 || !L.pareceNombre(s)) return '';
    return L.nombrePropio(s);
  }
  const idEncargado = (cat, grupo) => 'enc-' + cat + '-' + L.clave(grupo).replace(/ /g, '-').slice(0, 90);
  const mismaPersona = (a, b) => a === b || a.startsWith(b + ' ') || b.startsWith(a + ' ');
  /* regs: las personas que se van a agregar ({nombre, cat, grupo}); las que traen id ya están en la lista */
  function planEncargados(regs) {
    const plan = { agregar: [], marcar: new Set(), viejos: [] };
    const hechos = new Set();
    regs.forEach(r => {
      if (!r.grupo) return;
      const kg = r.cat + '|' + L.clave(r.grupo);
      if (hechos.has(kg)) return;
      hechos.add(kg);
      const nom = encargadoDe(r.grupo); if (!nom) return;
      const kn = L.clave(nom);
      const delGrupo = p => p.cat === r.cat && L.clave(p.grupo) === L.clave(r.grupo) && mismaPersona(L.clave(p.nombre), kn);
      const i = regs.findIndex(x => !x.id && delGrupo(x));
      if (i >= 0) { plan.marcar.add(i); return; }
      const viejo = S.gente.find(delGrupo);
      if (viejo) { if (!viejo.enc) plan.viejos.push(viejo.id); return; }
      const id = idEncargado(r.cat, r.grupo);
      if (buscar(id)) return;
      plan.agregar.push({ id, nombre: nom, cat: r.cat, grupo: r.grupo, k: kg });
    });
    return plan;
  }

  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  function nocheDefault() {
    const d = new Date();
    d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));
    return `${DIAS[d.getDay()]} ${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
  }

  /* ===== estado ===== */
  /* nube: lista compartida · prueba: sin Firebase y en esta computadora · sin: falta conectar Firebase */
  const S = { modo: CFG.firebase ? 'nube' : EN_PRUEBA ? 'prueba' : 'sin', sesion: null, gente: [], noche: '', listo: false, pendiente: false };
  let nube = null, dejarDeEscuchar = null;
  const ROLES = ['dueno', 'admin', 'seguridad'];
  const esDueno = () => !!S.sesion && (S.sesion.rol === 'dueno' || S.sesion.rol === 'admin');
  const buscar = id => S.gente.find(p => p.id === id);
  const nocheNombre = () => S.noche || nocheDefault();

  function normal(p) {
    return {
      id: String(p.id), nombre: String(p.nombre || '').trim() || 'Sin nombre', dni: soloDig(p.dni), cat: CAT[p.cat] ? p.cat : 'gen',
      grupo: String(p.grupo || ''), enc: !!p.enc, mas: +p.mas || 0, nota: String(p.nota || ''), entro: +p.entro || 0,
      entroPor: String(p.entroPor || ''), creado: +p.creado || 0, creadoPor: String(p.creadoPor || '')
    };
  }

  /* ===== guardar: en la nube o en este equipo ===== */
  function guardarLocal() { ls.set(K_DATOS, JSON.stringify({ noche: S.noche, gente: S.gente })); }
  function cargarLocal() {
    try { const d = JSON.parse(ls.get(K_DATOS)); if (d && Array.isArray(d.gente)) return { noche: d.noche || '', gente: d.gente.map(normal) }; } catch (e) { /* dañado */ }
    return { noche: '', gente: [] };
  }
  function falla(e) {
    const c = e && e.code || '';
    console.warn('Lista DALA:', c, e && e.message);
    if (c === 'permission-denied') toast('Tu cuenta no puede hacer eso');
    else if (c === 'not-found') toast('Esa persona ya no está en la lista');
    else toast('No se pudo guardar. Revisa la conexión e inténtalo otra vez.');
  }
  const store = {
    agregar(ps) {
      if (nube) nube.agregar(ps).catch(falla);
      else { S.gente.push(...ps.map(normal)); guardarLocal(); cambio(); }
    },
    cambiar(id, c) {
      if (nube) nube.cambiar(id, c).catch(falla);
      else { const p = buscar(id); if (p) Object.assign(p, c); guardarLocal(); cambio(); }
    },
    cambiarVarios(xs) {
      if (!xs.length) return;
      if (nube) nube.cambiarVarios(xs).catch(falla);
      else { xs.forEach(x => { const p = buscar(x.id); if (p) Object.assign(p, x.cambios); }); guardarLocal(); cambio(); }
    },
    borrar(ids) {
      if (!ids.length) return;
      if (nube) nube.borrar(ids).catch(falla);
      else { const s = new Set(ids); S.gente = S.gente.filter(p => !s.has(p.id)); guardarLocal(); cambio(); }
    },
    ponerNoche(n) {
      if (nube) { S.noche = n; nube.ponerNoche(n).catch(falla); cambio(); }
      else { S.noche = n; guardarLocal(); cambio(); }
    }
  };

  /* cuando cambia la lista (aquí o en otro equipo) se vuelve a pintar lo que se está viendo */
  let cTimer = 0;
  function cambio() {
    if (cTimer) return;
    cTimer = requestAnimationFrame(() => {
      cTimer = 0;
      if (!S.sesion) return;
      const v = vistaActual();
      if (v === 'lista') pintarLista();
      else if (v === 'puerta') pintarPuerta();
      else if (v === 'noche') pintarNoche();
      if (hojaVista && hojaVista.tipo === 'detalle' && hojaEl.open) abrirDetalle(hojaVista.id, true);
      pintarRed();
    });
  }

  /* repetidos: mismo DNI, o mismo nombre cuando alguno no tiene DNI */
  function indice(lista) {
    const dni = new Map(), nom = new Map();
    for (const p of lista || S.gente) {
      if (p.dni) { if (!dni.has(p.dni)) dni.set(p.dni, []); dni.get(p.dni).push(p); }
      const k = L.clave(p.nombre); if (!nom.has(k)) nom.set(k, []); nom.get(k).push(p);
    }
    return { dni, nom };
  }
  function repetidosDe(p, idx, lista) {
    const s = new Set();
    if (p.dni) (idx.dni.get(p.dni) || []).forEach(o => { if (o !== p) s.add(o); });
    (idx.nom.get(L.clave(p.nombre)) || []).forEach(o => { if (o !== p && (!o.dni || !p.dni || o.dni === p.dni)) s.add(o); });
    return lista ? [...s] : s.size > 0;
  }

  /* =====================================================================
     ACCESO
     ===================================================================== */

  function mostrar() {
    const s = !!S.sesion;
    const b = document.body;
    b.classList.remove('cargando');
    b.classList.toggle('sin-sesion', !s);
    b.classList.toggle('rol-dueno', s && esDueno());
    b.classList.toggle('rol-seguridad', s && !esDueno());
    b.classList.toggle('con-pestanas', s && esDueno());
    $('#acceso').hidden = s;
    $('#app').hidden = !s;
    $('#aviso-local').hidden = !(s && S.modo === 'prueba');
    if (s) ruta();
    else setTimeout(() => dispatchEvent(new Event('resize')), 40);
  }

  function errorAcceso(msg) {
    const e = $('#acc-err'); e.textContent = msg; e.hidden = false;
    const f = $('#f-acceso'); f.classList.remove('sacude'); void f.offsetWidth; f.classList.add('sacude');
  }
  function entrarListo() {
    $('#clave').value = ''; $('#acc-err').hidden = true;
    location.hash = esDueno() ? '#lista' : '#puerta';
  }

  $('#f-acceso').addEventListener('submit', async e => {
    e.preventDefault();
    const u = $('#usuario').value.trim().toLowerCase().replace(/\s+/g, ''), c = $('#clave').value;
    if (!u || !c) { errorAcceso('Escribe tu usuario y tu clave.'); return; }
    if (S.modo === 'sin') { errorAcceso('La lista todavía no está conectada.'); return; }
    if (S.modo === 'prueba') { /* solo en esta computadora, para probar sin Firebase */
      const rol = /seg/.test(u) ? 'seguridad' : u === 'admin' ? 'admin' : 'dueno';
      ls.set(K_SESION, JSON.stringify({ u, rol }));
      S.sesion = { usuario: u, rol };
      entrarListo(); iniciarDatos(); mostrar();
      return;
    }
    if (!nube) { errorAcceso('Sin conexión. Conéctate a internet para entrar.'); return; }
    const b = $('#b-entrar'); b.disabled = true; b.textContent = 'Entrando…';
    try {
      await nube.entrar(u, c);
      /* sesion() se encarga del resto */
    } catch (err) {
      const code = err && err.code || '';
      if (code === 'auth/network-request-failed') errorAcceso('Sin conexión. Conéctate a internet para entrar.');
      else if (code === 'auth/too-many-requests') errorAcceso('Demasiados intentos. Espera un minuto y vuelve a intentar.');
      else errorAcceso('Usuario o clave incorrectos.');
      $('#clave').select();
    } finally { b.disabled = false; b.textContent = 'Entrar'; }
  });
  $('#ver-clave').addEventListener('click', e => {
    const b = e.currentTarget, inp = $('#clave'), ver = inp.type === 'password';
    inp.type = ver ? 'text' : 'password';
    b.setAttribute('aria-pressed', String(ver)); b.setAttribute('aria-label', ver ? 'Ocultar clave' : 'Mostrar clave');
    b.innerHTML = ic(ver ? 'ojo2' : 'ojo');
  });

  async function salir() {
    if (dejarDeEscuchar) { dejarDeEscuchar(); dejarDeEscuchar = null; }
    cerrarHoja();
    S.sesion = null; S.gente = []; S.listo = false;
    if (nube) { try { await nube.salir(); } catch (e) { /* igual se sale */ } }
    ls.del(K_SESION);
    location.hash = '';
    mostrar();
  }
  function pedirSalir() {
    confirmar({ titulo: '¿Cerrar sesión?', si: 'Sí, salir', tono: 'oscuro' }).then(ok => { if (ok) salir(); });
  }
  $('#b-salir-seg').addEventListener('click', pedirSalir);

  /* ===== los datos de la noche ===== */
  function iniciarDatos() {
    if (dejarDeEscuchar) { dejarDeEscuchar(); dejarDeEscuchar = null; }
    S.listo = false;
    if (S.modo !== 'nube') {
      const d = cargarLocal(); S.gente = d.gente; S.noche = d.noche; S.listo = true;
      completarEncargados();
      return;
    }
    dejarDeEscuchar = nube.escuchar({
      alGente(lista, meta) {
        S.gente = lista.map(normal);
        S.pendiente = !!meta.hasPendingWrites;
        S.listo = true;
        if (!meta.fromCache) completarEncargados();
        cambio();
      },
      alNoche(n) { S.noche = n; cambio(); },
      alError(e) {
        console.warn('Lista DALA:', e && e.code, e && e.message);
        if (e && e.code === 'permission-denied') { toast('Tu cuenta no tiene acceso a la lista'); setTimeout(salir, 1800); }
      }
    });
  }
  const registroEnc = (e, dni, t) => ({ id: e.id, nombre: e.nombre, dni: dni || '', cat: e.cat, grupo: e.grupo, enc: true, mas: 0, nota: '', entro: 0, entroPor: '', creado: t, creadoPor: S.sesion.usuario });
  /* una sola vez por equipo: los grupos que ya estaban en la lista reciben a su encargado */
  const K_ENC = 'dala-encargados-v1';
  function completarEncargados() {
    if (!esDueno() || ls.get(K_ENC)) return;
    ls.set(K_ENC, '1');
    const plan = planEncargados(S.gente), t = Date.now();
    if (plan.viejos.length) store.cambiarVarios(plan.viejos.map(id => ({ id, cambios: { enc: true } })));
    if (!plan.agregar.length) return;
    store.agregar(plan.agregar.map(e => registroEnc(e, '', t)));
    toast(plan.agregar.length === 1 ? `${plan.agregar[0].nombre} se agregó a la lista` : `Se agregaron ${plan.agregar.length} encargados a la lista`);
  }
  /* aviso de conexión */
  function pintarRed() {
    const r = $('#red');
    if (S.modo !== 'nube' || !S.sesion) { r.hidden = true; return; }
    const sinRed = navigator.onLine === false;
    r.hidden = !sinRed;
    if (sinRed) r.innerHTML = `${ic('nube')}<span>${S.pendiente ? 'Sin señal · se sube al volver' : 'Sin señal'}</span>`;
  }
  addEventListener('online', pintarRed);
  addEventListener('offline', pintarRed);

  /* =====================================================================
     NAVEGACIÓN
     ===================================================================== */
  const VISTAS = ['lista', 'agregar', 'noche'];
  function vistaActual() {
    if (!S.sesion) return '';
    if (!esDueno()) return 'puerta';
    const v = location.hash.slice(1);
    return VISTAS.includes(v) ? v : 'lista';
  }
  function ruta() {
    const v = vistaActual();
    $$('[data-vista]').forEach(s => { s.hidden = s.dataset.vista !== v; });
    $$('[data-p]').forEach(a => { if (a.dataset.p === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (v === 'lista') pintarLista();
    if (v === 'puerta') pintarPuerta();
    if (v === 'agregar') pintarAgregar();
    if (v === 'noche') pintarNoche();
    pintarRed();
    scrollTo(0, 0);
  }
  addEventListener('hashchange', () => { if (S.sesion) ruta(); });

  /* ===== aviso breve ===== */
  let tTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(tTimer); tTimer = setTimeout(() => t.classList.remove('on'), 2800);
  }

  /* ===== hoja que sube desde abajo ===== */
  const hojaEl = $('#hoja');
  let hojaVista = null, alCerrar = null;
  function hoja(html, vista) {
    const antes = alCerrar; alCerrar = null;
    if (antes) antes();
    hojaVista = vista || null;
    hojaEl.innerHTML = html;
    if (hojaEl.open) return;
    if (hojaEl.showModal) hojaEl.showModal(); else hojaEl.setAttribute('open', '');
  }
  function cerrarHoja() {
    if (!hojaEl.open && !hojaEl.hasAttribute('open')) return;
    if (hojaEl.close) hojaEl.close(); else { hojaEl.removeAttribute('open'); alTerminar(); }
  }
  function alTerminar() { hojaVista = null; const f = alCerrar; alCerrar = null; if (f) f(); }
  hojaEl.addEventListener('close', alTerminar);
  hojaEl.addEventListener('click', e => { if (e.target === hojaEl || e.target.closest('[data-cerrar]')) cerrarHoja(); });
  const cabHoja = (pill, cat) => `<div class="sh-h">${pill ? `<span class="sh-pill k-${cat}"><span class="pt"></span><span>${esc(pill)}</span></span>` : ''}<span style="flex:1"></span><button class="ibtn" type="button" data-cerrar aria-label="Cerrar">${ic('x')}</button></div>`;

  /* confirmación: nada importante se hace con un solo toque */
  function confirmar({ p, titulo, texto, si, tono }) {
    return new Promise(res => {
      let hecho = false;
      const fin = v => { if (hecho) return; hecho = true; res(v); };
      hoja(`${cabHoja(p ? etiqueta(p) : '', p ? p.cat : 'gen')}
<div class="sh-b cf">
  <h2 class="cf-t" id="hoja-t">${esc(titulo)}</h2>
  ${p ? bloqueDoc(p, false) : ''}
  ${p && (p.enc || p.mas || p.nota) ? extras(p) : ''}
  ${texto ? `<p class="cf-x">${texto}</p>` : ''}
</div>
<div class="sh-f"><button class="btn btn-l" type="button" data-no>Cancelar</button><button class="btn ${tono === 'ok' ? 'btn-ok' : tono === 'peligro' ? 'btn-rojo' : 'btn-t'}" type="button" data-si>${tono === 'ok' ? ic('check') : ''}${esc(si)}</button></div>`, { tipo: 'confirmar' });
      alCerrar = () => fin(false);
      hojaEl.querySelector('[data-no]').onclick = () => { fin(false); cerrarHoja(); };
      hojaEl.querySelector('[data-si]').onclick = () => { fin(true); cerrarHoja(); };
      setTimeout(() => { const b = hojaEl.querySelector('[data-si]'); if (b) b.focus({ preventScroll: true }); }, 60);
    });
  }

  const tipoDoc = p => !p.dni || p.dni.length === 8 ? 'DNI' : 'Documento';
  function bloqueDoc(p, editable) {
    return `<div class="det-doc"><small>${ic('id')}${tipoDoc(p)}</small>${p.dni
      ? `<span class="det-num">${esc(p.dni)}</span>`
      : `<span class="det-sin">Sin DNI</span>${editable ? `<div class="det-add"><input class="in" id="det-dni" inputmode="numeric" autocomplete="off" placeholder="Escribe el DNI" aria-label="DNI"><button class="btn btn-t" type="button" data-guardar-dni>Guardar</button></div>` : ''}`}</div>`;
  }
  const extras = p => `<div class="det-extra">${p.enc ? `<span class="b-enc">${ROL_ENC[p.cat]}</span>` : ''}${p.mas ? `<span class="b-mas">+${p.mas}</span>` : ''}${p.nota ? `<span class="pill">${esc(p.nota)}</span>` : ''}</div>`;

  /* marcar o quitar el ingreso, siempre con confirmación */
  function pedirMarcar(id) {
    const p = buscar(id); if (!p) return;
    if (!p.entro) {
      confirmar({ p, titulo: `¿Entra ${p.nombre}?`, si: 'Sí, entra', tono: 'ok' }).then(ok => {
        if (!ok) return;
        const q = buscar(id);
        if (!q) { toast('Esa persona ya no está en la lista'); return; }
        if (q.entro) { toast(`${q.nombre} ya entró a las ${hora(q.entro)}`); return; }
        store.cambiar(id, { entro: Date.now(), entroPor: S.sesion.usuario });
        toast(`Entró ${q.nombre}`);
      });
    } else {
      confirmar({ p, titulo: `¿Quitar la entrada de ${p.nombre}?`, texto: `Entró a las ${hora(p.entro)}${p.entroPor ? ' · ' + esc(p.entroPor) : ''}`, si: 'Sí, quitar', tono: 'peligro' }).then(ok => {
        if (!ok) return;
        const q = buscar(id); if (!q) return;
        store.cambiar(id, { entro: 0, entroPor: '' });
        toast(`Se quitó la entrada de ${q.nombre}`);
      });
    }
  }

  /* =====================================================================
     FILAS (dueños y seguridad)
     ===================================================================== */
  function resaltar(nombre, palabras) {
    if (!palabras.length) return esc(nombre);
    const chars = [...nombre];
    const norm = chars.map(ch => ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().slice(0, 1) || ' ').join('');
    const marca = new Array(chars.length).fill(false);
    for (const w of palabras) {
      let i = norm.indexOf(w);
      while (i >= 0) { for (let j = i; j < i + w.length; j++) marca[j] = true; i = norm.indexOf(w, i + w.length); }
    }
    let out = '', abierto = false;
    chars.forEach((ch, i) => {
      if (marca[i] && !abierto) { out += '<mark>'; abierto = true; }
      if (!marca[i] && abierto) { out += '</mark>'; abierto = false; }
      out += esc(ch);
    });
    return out + (abierto ? '</mark>' : '');
  }

  function fila(p, idx, o) {
    o = o || {};
    const sub = [];
    if (o.dig && p.dni && p.dni.includes(o.dig)) { const i = p.dni.indexOf(o.dig); sub.push(`<span class="dni-m">${esc(p.dni.slice(0, i))}<mark>${esc(o.dig)}</mark>${esc(p.dni.slice(i + o.dig.length))}</span>`); }
    if (p.enc) sub.push(`<span class="b-enc">${ROL_ENC[p.cat]}</span>`);
    if (o.conGrupo) sub.push(`<span class="g k-${p.cat}"><span class="pt"></span>${esc(etiqueta(p))}</span>`);
    if (!p.dni) sub.push('<span class="b-sin">Sin DNI</span>');
    if (p.mas) sub.push(`<span class="b-mas">+${p.mas}</span>`);
    if (o.dueno && repetidosDe(p, idx)) sub.push('<span class="b-rep">Repetido</span>');
    return `<li class="fila${p.entro ? ' ok' : ''}" data-id="${esc(p.id)}">
<button class="chk" type="button" aria-pressed="${!!p.entro}" aria-label="${p.entro ? 'Quitar la entrada de ' : 'Marcar que entra '}${esc(p.nombre)}"><span class="caja">${ic('check')}</span></button>
<button class="f-tx" type="button" data-abrir><span class="f-q"><b>${resaltar(p.nombre, o.palabras || [])}</b>${sub.length ? `<span class="f-sub">${sub.join('')}</span>` : ''}</span>${p.entro ? `<span class="hora">${ic('check')}${hora(p.entro)}</span>` : ''}${ic('chev', 'chev')}</button></li>`;
  }

  const cmpNombre = (a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' });
  const cmpGrupo = (a, b) => (a || '').localeCompare(b || '', 'es', { numeric: true, sensitivity: 'base' });

  /* búsqueda por nombre (también por embajadora, box o mesa) o por DNI */
  function preparar(q) {
    const dig = soloDig(q);
    const porDni = dig.length >= 1 && !/\p{L}/u.test(q);
    const k = L.clave(q);
    return { activo: !!k || porDni, porDni, dig: porDni ? dig : '', k, palabras: porDni ? [] : k.split(' ').filter(Boolean) };
  }
  function coincide(p, b) {
    if (b.porDni) return p.dni.includes(b.dig);
    const t = L.clave(p.nombre + ' ' + p.grupo);
    return b.palabras.every(w => t.includes(w));
  }
  function peso(p, b) {
    if (b.porDni) return p.dni.startsWith(b.dig) ? 0 : 1;
    const k = L.clave(p.nombre);
    if (k.startsWith(b.k)) return 0;
    if (b.palabras.every(w => k.includes(w))) return (' ' + k).includes(' ' + b.palabras[0]) ? 1 : 2;
    return 3; /* coincide por el grupo */
  }
  const cargandoHtml = '<div class="vacio"><p class="cargando-t">Cargando la lista…</p></div>';

  /* =====================================================================
     LISTA (dueños)
     ===================================================================== */
  const ui = { estado: 'todos', cat: 'todas', q: '', agCat: 'emb', agCatElegida: false, grupoAuto: '', encDni: {}, encFirma: '' };
  const pasaEstado = p => ui.estado === 'todos' || (ui.estado === 'faltan' ? !p.entro : !!p.entro);

  function cuentas() {
    const total = S.gente.length, entraron = S.gente.filter(p => p.entro).length;
    $('#n-entraron').textContent = entraron;
    $('#n-total').textContent = total;
    $('#barra-total').style.width = total ? (entraron / total * 100) + '%' : '0';
    $('#s-todos').textContent = total; $('#s-faltan').textContent = total - entraron; $('#s-entraron').textContent = entraron;
    const n = {}; CATS.forEach(c => { n[c.id] = 0; }); S.gente.forEach(p => { n[p.cat]++; });
    const chips = [`<button class="chip" type="button" data-cat="todas" aria-pressed="${ui.cat === 'todas'}">Todas <em>${total}</em></button>`]
      .concat(CATS.map(c => `<button class="chip k-${c.id}" type="button" data-cat="${c.id}" aria-pressed="${ui.cat === c.id}"><span class="pt"></span>${c.nombre} <em>${n[c.id]}</em></button>`));
    const fc = $('#fchips');
    const scroll = fc.scrollLeft;
    fc.innerHTML = chips.join('');
    fc.scrollLeft = scroll;
    fc.classList.toggle('apagado', !!ui.q);
  }

  function pintarLista() {
    cuentas();
    const box = $('#lista');
    if (!S.listo) { box.innerHTML = cargandoHtml; return; }
    const idx = indice();
    const b = preparar(ui.q);

    if (!S.gente.length) {
      box.innerHTML = `<div class="vacio"><h2>La lista está vacía</h2><a class="btn btn-a" href="#agregar">${ic('plus')}Agregar personas</a></div>`;
      return;
    }

    if (b.activo) {
      const res = S.gente.filter(p => pasaEstado(p) && coincide(p, b));
      res.sort((x, y) => peso(x, b) - peso(y, b) || cmpNombre(x, y));
      if (!res.length) {
        const txt = ui.q.trim();
        box.innerHTML = `<div class="vacio"><h2>No está en la lista</h2><div class="chips">${!b.porDni ? `<button class="btn btn-a" type="button" data-accion="agregar-q">${ic('plus')}Agregar «${esc(txt)}»</button>` : ''}<button class="btn btn-l" type="button" data-accion="borrar-q">Borrar búsqueda</button>${ui.estado !== 'todos' ? '<button class="btn btn-l" type="button" data-accion="ver-todos">Ver todos</button>' : ''}</div></div>`;
        return;
      }
      box.innerHTML = `<ul class="filas plano">${res.map(p => fila(p, idx, { conGrupo: true, palabras: b.palabras, dig: b.dig, dueno: true })).join('')}</ul>`;
      return;
    }

    const grupos = new Map();
    for (const p of S.gente) {
      if (ui.cat !== 'todas' && p.cat !== ui.cat) continue;
      const k = p.cat + '\u0001' + (p.grupo || '');
      if (!grupos.has(k)) grupos.set(k, { cat: p.cat, grupo: p.grupo || '', gente: [] });
      grupos.get(k).gente.push(p);
    }
    const lista = [...grupos.values()].sort((a, c) => ORDEN[a.cat] - ORDEN[c.cat] || (a.grupo ? 0 : 1) - (c.grupo ? 0 : 1) || cmpGrupo(a.grupo, c.grupo));
    let html = '';
    for (const g of lista) {
      const vis = g.gente.filter(pasaEstado).sort((a, b) => (b.enc ? 1 : 0) - (a.enc ? 1 : 0) || cmpNombre(a, b));
      if (!vis.length) continue;
      const entr = g.gente.filter(p => p.entro).length;
      html += `<div class="grupo k-${g.cat}" data-cat="${g.cat}" data-grupo="${esc(g.grupo)}"><button class="g-cab" type="button" data-grupo-abrir aria-label="Opciones de ${esc(etiquetaDe(g.cat, g.grupo))}"><span class="pt"></span><b>${esc(etiquetaDe(g.cat, g.grupo))}</b><span class="g-n"><i>${entr}</i>/${g.gente.length}</span>${ic('mas', 'g-mas')}</button><ul class="filas">${vis.map(p => fila(p, idx, { dueno: true })).join('')}</ul></div>`;
    }
    if (!html) {
      html = `<div class="vacio"><h2>${ui.estado === 'faltan' ? 'Ya entraron todos' : ui.estado === 'entraron' ? 'Todavía no entra nadie' : (ui.cat !== 'todas' ? CAT[ui.cat].nombre + ' está vacía' : 'Nada por aquí')}</h2>${ui.estado === 'todos' ? `<a class="btn btn-a" href="#agregar" data-accion="agregar-cat">${ic('plus')}Agregar personas</a>` : ''}</div>`;
    }
    box.innerHTML = html;
  }

  $('#lista').addEventListener('click', e => {
    const a = e.target.closest('[data-accion]');
    if (a) {
      const acc = a.dataset.accion;
      if (acc === 'borrar-q') { limpiarBusqueda(); pintarLista(); }
      if (acc === 'ver-todos') { ui.estado = 'todos'; marcarSeg(); pintarLista(); }
      if (acc === 'agregar-q') { const t = ui.q.trim(); limpiarBusqueda(); pendienteTexto = t; location.hash = '#agregar'; }
      if (acc === 'agregar-cat' && ui.cat !== 'todas') { ui.agCat = ui.cat; ui.agCatElegida = true; }
      return;
    }
    const gb = e.target.closest('[data-grupo-abrir]');
    if (gb) { const g = gb.closest('.grupo'); abrirGrupo(g.dataset.cat, g.dataset.grupo); return; }
    const li = e.target.closest('.fila'); if (!li) return;
    if (e.target.closest('.chk')) pedirMarcar(li.dataset.id);
    else if (e.target.closest('[data-abrir]')) abrirDetalle(li.dataset.id);
  });
  function limpiarBusqueda() { ui.q = ''; $('#q').value = ''; $('#q-borrar').hidden = true; }
  let qTimer;
  $('#q').addEventListener('input', e => {
    ui.q = e.target.value;
    $('#q-borrar').hidden = !ui.q;
    clearTimeout(qTimer); qTimer = setTimeout(pintarLista, 60);
  });
  $('#q').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('#q-borrar').addEventListener('click', () => { limpiarBusqueda(); pintarLista(); $('#q').focus(); });
  $('#fchips').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    ui.cat = b.dataset.cat;
    if (ui.q) limpiarBusqueda();
    pintarLista();
  });
  function marcarSeg() { $$('[data-estado]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.estado === ui.estado))); }
  $$('[data-estado]').forEach(b => b.addEventListener('click', () => { ui.estado = b.dataset.estado; marcarSeg(); pintarLista(); }));

  /* =====================================================================
     PUERTA (seguridad): "Lista" y "Boxes y mesas", todos en orden alfabético
     ===================================================================== */
  const pu = { lista: 'lista', q: '' };
  const NOMBRE_PL = { lista: 'Lista', bm: 'Boxes y mesas' };

  function pintarPuerta() {
    const box = $('#puerta');
    $$('[data-pl]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.pl === pu.lista));
      const n = S.gente.filter(p => CAT[p.cat].puerta === b.dataset.pl).length;
      b.innerHTML = `${NOMBRE_PL[b.dataset.pl]} <em>${n}</em>`;
    });
    if (!S.listo) { box.innerHTML = cargandoHtml; return; }
    const idx = indice();
    const b = preparar(pu.q);
    const de = S.gente.filter(p => CAT[p.cat].puerta === pu.lista);
    let res = b.activo ? de.filter(p => coincide(p, b)) : de.slice();
    res.sort(b.activo ? (x, y) => peso(x, b) - peso(y, b) || cmpNombre(x, y) : cmpNombre);
    const otra = pu.lista === 'lista' ? 'bm' : 'lista';
    const enOtra = b.activo ? S.gente.filter(p => CAT[p.cat].puerta === otra && coincide(p, b)).length : 0;
    const irOtra = enOtra ? `<button class="btn btn-l otra" type="button" data-ir="${otra}">${enOtra === 1 ? '1 en' : enOtra + ' en'} ${NOMBRE_PL[otra]}</button>` : '';
    if (!de.length && !b.activo) { box.innerHTML = `<div class="vacio"><h2>Todavía no hay nadie</h2></div>`; return; }
    if (!res.length) {
      box.innerHTML = `<div class="vacio"><h2>No está en ${pu.lista === 'lista' ? 'la lista' : 'boxes ni mesas'}</h2><div class="chips">${irOtra}<button class="btn btn-l" type="button" data-pq-borrar>Borrar búsqueda</button></div></div>`;
      return;
    }
    box.innerHTML = `<ul class="filas plano">${res.map(p => fila(p, idx, { conGrupo: true, palabras: b.palabras, dig: b.dig })).join('')}</ul>${irOtra ? `<div class="otra-w">${irOtra}</div>` : ''}`;
  }
  $('#puerta').addEventListener('click', e => {
    const ir = e.target.closest('[data-ir]');
    if (ir) { pu.lista = ir.dataset.ir; pintarPuerta(); scrollTo(0, 0); return; }
    if (e.target.closest('[data-pq-borrar]')) { pu.q = ''; $('#pq').value = ''; $('#pq-borrar').hidden = true; pintarPuerta(); return; }
    const li = e.target.closest('.fila'); if (!li) return;
    if (e.target.closest('.chk')) pedirMarcar(li.dataset.id);
    else if (e.target.closest('[data-abrir]')) abrirDetalle(li.dataset.id);
  });
  $$('[data-pl]').forEach(b => b.addEventListener('click', () => { pu.lista = b.dataset.pl; pintarPuerta(); scrollTo(0, 0); }));
  let pqTimer;
  $('#pq').addEventListener('input', e => {
    pu.q = e.target.value;
    $('#pq-borrar').hidden = !pu.q;
    clearTimeout(pqTimer); pqTimer = setTimeout(pintarPuerta, 60);
  });
  $('#pq').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('#pq-borrar').addEventListener('click', () => { pu.q = ''; $('#pq').value = ''; $('#pq-borrar').hidden = true; pintarPuerta(); $('#pq').focus(); });

  /* =====================================================================
     DETALLE: el DNI a un toque
     ===================================================================== */
  function abrirDetalle(id, refresco) {
    const p = buscar(id);
    if (!p) { if (refresco) cerrarHoja(); return; }
    const dueno = esDueno();
    const reps = dueno ? repetidosDe(p, indice(), true) : [];
    const html = `${cabHoja(etiqueta(p), p.cat)}
<div class="sh-b">
  <h2 class="det-nombre" id="hoja-t">${esc(p.nombre)}</h2>
  ${bloqueDoc(p, dueno)}
  ${p.enc || p.mas || p.nota ? extras(p) : ''}
  <div class="det-estado ${p.entro ? 'si' : 'no'}">${p.entro ? ic('check') + 'Entró a las ' + hora(p.entro) + (p.entroPor ? ' · ' + esc(p.entroPor) : '') : ic('clock') + 'Todavía no entra'}</div>
  ${reps.length ? `<div class="det-rep"><b>También está en:</b> ${reps.map(r => esc(etiqueta(r)) + (r.entro ? ' (entró ' + hora(r.entro) + ')' : '')).join(' · ')}</div>` : ''}
</div>
<div class="sh-f">
  <button class="btn ${p.entro ? 'btn-l' : 'btn-ok'} btn-full" type="button" data-marcar>${p.entro ? 'Quitar la entrada' : ic('check') + 'Marcar que entra'}</button>
  ${dueno ? `<button class="btn btn-l" type="button" data-editar>${ic('lapiz')}Editar</button><button class="btn btn-peligro" type="button" data-eliminar>${ic('trash')}Borrar</button>` : ''}
</div>`;
    if (refresco && document.activeElement && document.activeElement.id === 'det-dni') return; /* no interrumpir mientras escribe */
    hoja(html, { tipo: 'detalle', id: p.id });
    const h = hojaEl;
    h.querySelector('[data-marcar]').onclick = () => pedirMarcar(p.id);
    if (!dueno) return;
    h.querySelector('[data-editar]').onclick = () => editar(p.id);
    h.querySelector('[data-eliminar]').onclick = () => {
      confirmar({ p, titulo: `¿Borrar a ${p.nombre} de la lista?`, si: 'Sí, borrar', tono: 'peligro' }).then(ok => {
        if (!ok) return;
        store.borrar([p.id]); toast(`Se borró a ${p.nombre}`);
      });
    };
    const gd = h.querySelector('[data-guardar-dni]');
    if (gd) {
      const inp = h.querySelector('#det-dni');
      const ok = () => { const d = soloDig(inp.value); if (d.length < 7) { inp.focus(); toast('El DNI tiene 8 números'); return; } inp.blur(); store.cambiar(p.id, { dni: d }); };
      gd.onclick = ok; inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    }
  }

  /* ===== acciones de un grupo entero (dueños) ===== */
  function abrirGrupo(cat, grupo) {
    const del = () => S.gente.filter(p => p.cat === cat && (p.grupo || '') === grupo);
    const gente = del(); if (!gente.length) return;
    const faltan = gente.filter(p => !p.entro).length;
    const nombre = etiquetaDe(cat, grupo);
    hoja(`${cabHoja(CAT[cat].nombre, cat)}
<div class="sh-b">
  <h2 class="det-nombre" id="hoja-t">${esc(nombre)}</h2>
  <p class="g-cuenta">${gente.length - faltan} de ${gente.length} entraron</p>
  ${faltan ? `<button class="op" type="button" data-g="todos"><b>${ic('check')}Marcar que entraron todos</b></button>` : ''}
  <form id="f-grupo" novalidate>
    <label class="field"><span>Nombre</span><input class="in" name="g" value="${esc(grupo)}" autocomplete="off" autocapitalize="words" placeholder="${esc(CAT[cat].ph)}"></label>
    <label class="field"><span>Lista</span><select class="in" name="c">${opcionesCat(cat)}</select></label>
    <button class="btn btn-t btn-full" type="submit">Guardar cambios</button>
  </form>
  <button class="op peligro" type="button" data-g="borrar"><b>${ic('trash')}Borrar este grupo</b></button>
</div>`, { tipo: 'grupo' });
    const h = hojaEl;
    const todos = h.querySelector('[data-g="todos"]');
    if (todos) todos.onclick = () => {
      const n = del().filter(p => !p.entro).length;
      confirmar({ titulo: `¿Entraron las ${n} personas de ${nombre}?`, si: 'Sí, entraron', tono: 'ok' }).then(ok => {
        if (!ok) return;
        const t = Date.now(), cambios = del().filter(p => !p.entro).map(p => ({ id: p.id, cambios: { entro: t, entroPor: S.sesion.usuario } }));
        store.cambiarVarios(cambios); toast(`Entraron ${cambios.length} de ${nombre}`);
      });
    };
    $('#f-grupo').onsubmit = e => {
      e.preventDefault();
      const f = e.target, ng = f.g.value.replace(/\s+/g, ' ').trim(), nc = f.c.value;
      store.cambiarVarios(del().map(p => ({ id: p.id, cambios: { grupo: ng, cat: nc } })));
      cerrarHoja(); toast('Grupo actualizado');
    };
    h.querySelector('[data-g="borrar"]').onclick = () => {
      const n = del().length;
      confirmar({ titulo: `¿Borrar ${nombre}?`, texto: `Se borran ${n === 1 ? 'la persona' : 'las ' + n + ' personas'} de este grupo.`, si: 'Sí, borrar', tono: 'peligro' }).then(ok => {
        if (!ok) return;
        store.borrar(del().map(p => p.id)); toast(`Se borró ${nombre}`);
      });
    };
  }

  function opcionesCat(sel) { return CATS.map(c => `<option value="${c.id}"${c.id === sel ? ' selected' : ''}>${c.nombre}</option>`).join(''); }
  function gruposDe(cat) { return [...new Set(S.gente.filter(p => p.cat === cat && p.grupo).map(p => p.grupo))].sort(cmpGrupo); }

  function editar(id) {
    const p = buscar(id); if (!p) return;
    hoja(`${cabHoja('Editar', p.cat)}
<form class="form-h" id="f-editar" novalidate>
<div class="sh-b">
  <h2 class="sr" id="hoja-t">Editar a ${esc(p.nombre)}</h2>
  <label class="field"><span>Nombre</span><input class="in" name="nombre" value="${esc(p.nombre)}" autocomplete="off" autocapitalize="words" required></label>
  <label class="field"><span>DNI</span><input class="in" name="dni" value="${esc(p.dni)}" inputmode="numeric" autocomplete="off"></label>
  <label class="field"><span>Lista</span><select class="in" name="cat">${opcionesCat(p.cat)}</select></label>
  <label class="field"><span id="ed-glbl">${esc(CAT[p.cat].lbl)}</span><input class="in" name="grupo" value="${esc(p.grupo)}" list="ed-dl" autocomplete="off" autocapitalize="words" placeholder="${esc(CAT[p.cat].ph)}"></label>
  <datalist id="ed-dl">${gruposDe(p.cat).map(g => `<option value="${esc(g)}">`).join('')}</datalist>
  <label class="field"><span>Viene con</span><select class="in" name="mas">${[0, 1, 2, 3, 4, 5, 6].map(n => `<option value="${n}"${n === (p.mas || 0) ? ' selected' : ''}>${n === 0 ? 'Solo' : '+' + n}</option>`).join('')}</select></label>
  <label class="field"><span>Nota</span><input class="in" name="nota" value="${esc(p.nota)}" autocomplete="off"></label>
</div>
<div class="sh-f"><button class="btn btn-l" type="button" data-volver>Cancelar</button><button class="btn btn-a" type="submit">Guardar</button></div>
</form>`, { tipo: 'editar' });
    const f = $('#f-editar');
    f.cat.onchange = () => {
      const c = CAT[f.cat.value];
      $('#ed-glbl').textContent = c.lbl; f.grupo.placeholder = c.ph;
      $('#ed-dl').innerHTML = gruposDe(c.id).map(g => `<option value="${esc(g)}">`).join('');
    };
    f.querySelector('[data-volver]').onclick = () => abrirDetalle(p.id);
    f.onsubmit = e => {
      e.preventDefault();
      const nombre = f.nombre.value.replace(/\s+/g, ' ').trim();
      if (!nombre) { f.nombre.focus(); return; }
      store.cambiar(p.id, { nombre, dni: soloDig(f.dni.value), cat: f.cat.value, grupo: f.grupo.value.replace(/\s+/g, ' ').trim(), mas: +f.mas.value || 0, nota: f.nota.value.trim() });
      toast('Cambios guardados');
      setTimeout(() => abrirDetalle(p.id), 0);
    };
  }

  /* =====================================================================
     AGREGAR: pegar la lista de WhatsApp (dueños)
     ===================================================================== */
  let lectura = { personas: [], ignoradas: [], secciones: [] };
  let filasAg = [];
  let pendienteTexto = '';

  function pintarAgregar() {
    $('#ag-cats').innerHTML = CATS.map(c => `<label class="k-${c.id}"><input type="radio" name="agcat" value="${c.id}"${c.id === ui.agCat ? ' checked' : ''}><span class="mk">${ic('check')}</span><b>${c.nombre}</b></label>`).join('');
    ponerCat();
    $('#b-pegar').hidden = !(navigator.clipboard && navigator.clipboard.readText);
    if (pendienteTexto) { $('#texto').value = pendienteTexto; pendienteTexto = ''; }
    analizar();
  }
  function ponerCat() {
    const c = CAT[ui.agCat];
    $('#grupo-lbl').textContent = c.lbl;
    $('#grupo').placeholder = c.ph;
    $('#grupos-dl').innerHTML = gruposDe(c.id).map(g => `<option value="${esc(g)}">`).join('');
  }
  $('#ag-cats').addEventListener('change', e => {
    if (e.target.name !== 'agcat') return;
    ui.agCat = e.target.value; ui.agCatElegida = true;
    if (ui.grupoAuto && $('#grupo').value === ui.grupoAuto && !lectura.secciones.length) { $('#grupo').value = ''; ui.grupoAuto = ''; }
    ponerCat(); sugerirGrupo(); analizar();
  });
  let aTimer;
  $('#texto').addEventListener('input', () => { clearTimeout(aTimer); aTimer = setTimeout(analizar, 120); });
  $('#grupo').addEventListener('input', () => { ui.grupoAuto = ''; sugerirGrupo(); actualizarBoton(); });
  /* "Sofi" y "Sofía" son la misma: se ofrece el nombre que ya existe */
  function sugerirGrupo() {
    const c = CAT[ui.agCat], v = $('#grupo').value.trim(), k = L.clave(v), s = $('#grupo-sug');
    const parecido = k.length >= 3 ? gruposDe(c.id).find(g => { const kg = L.clave(g); return kg !== k && (kg.startsWith(k) || k.startsWith(kg)); }) : null;
    s.hidden = !parecido;
    if (parecido) {
      s.innerHTML = `<button class="btn btn-l btn-xs" type="button">Usar «${esc(parecido)}»</button>`;
      s.querySelector('button').onclick = () => { $('#grupo').value = parecido; ui.grupoAuto = ''; sugerirGrupo(); actualizarBoton(); };
    }
  }
  $('#b-limpiar').addEventListener('click', () => { $('#texto').value = ''; if (ui.grupoAuto && $('#grupo').value === ui.grupoAuto) { $('#grupo').value = ''; ui.grupoAuto = ''; } analizar(); $('#texto').focus(); });
  $('#b-pegar').addEventListener('click', async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (!t) { toast('No hay nada copiado'); return; }
      $('#texto').value = t; analizar();
    } catch (e) { toast('Mantén presionado el cuadro y elige Pegar'); $('#texto').focus(); }
  });

  const varias = () => new Set(lectura.secciones.map(s => s.cat + '|' + s.grupo)).size > 1;
  function destino(f) {
    const d = varias() && (f.seccion || f.catSeccion) ? { cat: f.catSeccion || ui.agCat, grupo: f.seccion } : { cat: ui.agCat, grupo: $('#grupo').value.replace(/\s+/g, ' ').trim() };
    d.grupo = grupoComoEsta(d.cat, d.grupo);
    return d;
  }
  /* "maría lópez" y "María López" son el mismo grupo: se usa como ya está escrito en la lista */
  function grupoComoEsta(cat, g) {
    if (!g) return '';
    const k = L.clave(g), ya = S.gente.find(p => p.cat === cat && p.grupo && L.clave(p.grupo) === k);
    return ya ? ya.grupo : L.nombrePropio(g);
  }

  function analizar() {
    const texto = $('#texto').value;
    $('#b-limpiar').hidden = !texto;
    lectura = L.leer(texto);
    if (lectura.secciones.length === 1) {
      const s = lectura.secciones[0];
      if (s.cat && !ui.agCatElegida && s.cat !== ui.agCat) { ui.agCat = s.cat; const r = $(`#ag-cats input[value="${s.cat}"]`); if (r) r.checked = true; ponerCat(); }
      if (s.grupo && (!$('#grupo').value || $('#grupo').value === ui.grupoAuto)) { $('#grupo').value = s.grupo; ui.grupoAuto = s.grupo; }
      sugerirGrupo();
    } else if (!lectura.secciones.length && ui.grupoAuto && $('#grupo').value === ui.grupoAuto) { $('#grupo').value = ''; ui.grupoAuto = ''; }
    const idx = indice();
    const vistos = new Map();
    filasAg = lectura.personas.map(p => {
      const k = L.clave(p.nombre);
      const enLista = [...new Set([...(p.doc ? idx.dni.get(p.doc) || [] : []), ...(idx.nom.get(k) || []).filter(o => !o.dni || !p.doc || o.dni === p.doc)])];
      const clv = p.doc || k;
      const enMensaje = vistos.has(clv); vistos.set(clv, true);
      return { nombre: p.nombre, dni: p.doc, mas: p.mas, nota: p.nota, seccion: p.seccion, catSeccion: p.catSeccion, enLista, enMensaje, incluir: !enLista.length && !enMensaje };
    });
    pintarPrev();
  }

  function pintarPrev() {
    const box = $('#prev');
    if (!filasAg.length && !lectura.ignoradas.length) { box.innerHTML = ''; actualizarBoton(); return; }
    const secs = varias();
    let html = `<h2 class="prev-t">Revisa</h2><div id="prev-enc"></div>`;
    ui.encFirma = '';
    html += filasAg.map((f, i) => {
      const notas = [];
      if (f.enLista.length) {
        const o = f.enLista[0], mismoNombre = L.clave(o.nombre) === L.clave(f.nombre);
        notas.push(`<span class="b-rep">${mismoNombre ? 'Ya está en ' + esc(etiqueta(o)) : 'Mismo DNI que ' + esc(o.nombre)}</span>`);
      } else if (f.enMensaje) notas.push('<span class="b-rep">Repetido</span>');
      if (f.mas) notas.push(`<span class="b-mas">+${f.mas}</span>`);
      if (f.nota) notas.push(`<span class="pill">${esc(f.nota)}</span>`);
      if (secs && (f.seccion || f.catSeccion)) { const d = destino(f); notas.push(`<span class="pill o">${esc(etiquetaDe(d.cat, d.grupo))}</span>`); }
      return `<div class="pv${f.incluir ? '' : ' fuera'}" data-i="${i}"><button class="chk" type="button" aria-pressed="${f.incluir}" aria-label="Incluir a ${esc(f.nombre)}"><span class="caja">${ic('check')}</span></button>
<div class="pv-in"><input class="in nom" value="${esc(f.nombre)}" aria-label="Nombre" autocomplete="off" autocapitalize="words"><input class="in dni" value="${esc(f.dni)}" placeholder="Sin DNI" inputmode="numeric" aria-label="DNI de ${esc(f.nombre)}" autocomplete="off"></div>
<div class="pv-notas">${notas.join('')}</div></div>`;
    }).join('');
    if (lectura.ignoradas.length) {
      html += `<details class="ign"${filasAg.length ? '' : ' open'}><summary>No son nombres (${lectura.ignoradas.length})</summary><ul>${lectura.ignoradas.map((l, i) => `<li><span>${esc(l)}</span><button class="btn btn-l btn-xs" type="button" data-forzar="${i}">Sí es un nombre</button></li>`).join('')}</ul></details>`;
    }
    box.innerHTML = html;
    actualizarBoton();
  }

  $('#prev').addEventListener('click', e => {
    const fz = e.target.closest('[data-forzar]');
    if (fz) {
      const i = +fz.dataset.forzar, l = lectura.ignoradas[i];
      const limpio = l.replace(/^\s*\[?[\d\/.,:\s-]+\]?\s*[^:]{0,40}:\s+/, '').replace(/[\p{Extended_Pictographic}️]/gu, '').replace(/[!?¡¿]/g, '').replace(/\s+/g, ' ').trim();
      lectura.ignoradas.splice(i, 1);
      filasAg.push({ nombre: L.nombrePropio(limpio), dni: '', mas: 0, nota: '', seccion: '', catSeccion: '', enLista: [], enMensaje: false, incluir: true });
      pintarPrev(); return;
    }
    const chk = e.target.closest('.pv[data-i] .chk');
    if (chk) {
      const f = filasAg[+chk.closest('.pv').dataset.i];
      f.incluir = !f.incluir;
      chk.setAttribute('aria-pressed', String(f.incluir));
      chk.closest('.pv').classList.toggle('fuera', !f.incluir);
      actualizarBoton();
    }
  });
  $('#prev').addEventListener('input', e => {
    const pv = e.target.closest('.pv'); if (!pv) return;
    if (pv.classList.contains('enc')) { if (e.target.classList.contains('dni')) ui.encDni[pv.dataset.k] = soloDig(e.target.value); return; }
    const f = filasAg[+pv.dataset.i];
    if (e.target.classList.contains('nom')) f.nombre = e.target.value;
    if (e.target.classList.contains('dni')) f.dni = soloDig(e.target.value);
    actualizarBoton();
  });

  function destinoTexto() {
    if (varias()) return 'sus listas';
    const d = destino({}); return etiquetaDe(d.cat, d.grupo);
  }
  /* quien está a cargo de cada grupo se muestra arriba y se agrega con el resto */
  const regsPrev = () => filasAg.filter(f => f.incluir && f.nombre.trim()).map(f => Object.assign({ f, nombre: f.nombre.trim() }, destino(f)));
  function pintarEnc() {
    const regs = regsPrev(), plan = planEncargados(regs), secs = varias();
    const caja = $('#prev-enc');
    const firma = plan.agregar.map(e => e.k + '=' + e.nombre).join('|') + (secs ? '#' : '');
    if (caja && firma !== ui.encFirma) {
      ui.encFirma = firma;
      caja.innerHTML = plan.agregar.map(e => `<div class="pv enc" data-k="${esc(e.k)}"><span class="chk" aria-hidden="true" aria-pressed="true"><span class="caja">${ic('check')}</span></span>
<div class="pv-in"><input class="in nom" value="${esc(e.nombre)}" readonly aria-label="Nombre"><input class="in dni" value="${esc(ui.encDni[e.k] || '')}" placeholder="Sin DNI" inputmode="numeric" aria-label="DNI de ${esc(e.nombre)}" autocomplete="off"></div>
<div class="pv-notas"><span class="b-enc">${ROL_ENC[e.cat]}</span>${secs ? `<span class="pill o">${esc(etiquetaDe(e.cat, e.grupo))}</span>` : ''}</div></div>`).join('');
    }
    const marcados = new Map([...plan.marcar].map(i => [regs[i].f, regs[i].cat]));
    $$('#prev .pv[data-i]').forEach(pv => {
      const f = filasAg[+pv.dataset.i], sp = pv.querySelector('.b-enc');
      if (marcados.has(f) && !sp) pv.querySelector('.pv-notas').insertAdjacentHTML('afterbegin', `<span class="b-enc">${ROL_ENC[marcados.get(f)]}</span>`);
      else if (!marcados.has(f) && sp) sp.remove();
    });
    return plan;
  }
  function actualizarBoton() {
    const b = $('#b-agregar');
    $('#ag-fija').hidden = !filasAg.length;
    const n = filasAg.filter(f => f.incluir && f.nombre.trim()).length + pintarEnc().agregar.length;
    b.disabled = !n;
    b.textContent = n ? `Agregar ${n} a ${destinoTexto()}` : 'Marca al menos un nombre';
  }

  $('#f-agregar').addEventListener('submit', e => {
    e.preventDefault();
    const elegidos = filasAg.filter(f => f.incluir && f.nombre.trim());
    if (!elegidos.length) return;
    const t = Date.now(), cats = new Set(), dest = destinoTexto();
    const plan = planEncargados(elegidos.map(f => Object.assign({ nombre: f.nombre.replace(/\s+/g, ' ').trim() }, destino(f))));
    const nuevos = elegidos.map((f, i) => {
      const d = destino(f); cats.add(d.cat);
      return { id: nuevoId(), nombre: f.nombre.replace(/\s+/g, ' ').trim(), dni: soloDig(f.dni), cat: d.cat, grupo: d.grupo, enc: plan.marcar.has(i), mas: f.mas || 0, nota: f.nota || '', entro: 0, entroPor: '', creado: t, creadoPor: S.sesion.usuario };
    });
    plan.agregar.forEach(e => nuevos.push(registroEnc(e, soloDig(ui.encDni[e.k] || ''), t)));
    store.agregar(nuevos);
    if (plan.viejos.length) store.cambiarVarios(plan.viejos.map(id => ({ id, cambios: { enc: true } })));
    ui.encDni = {};
    $('#texto').value = ''; $('#grupo').value = ''; ui.grupoAuto = ''; ui.agCatElegida = false; $('#grupo-sug').hidden = true;
    lectura = { personas: [], ignoradas: [], secciones: [] }; filasAg = [];
    ui.cat = cats.size === 1 ? [...cats][0] : 'todas'; ui.estado = 'todos'; limpiarBusqueda(); marcarSeg();
    location.hash = '#lista';
    toast(`Se ${nuevos.length === 1 ? 'agregó 1 persona' : 'agregaron ' + nuevos.length + ' personas'} a ${dest}`);
  });

  /* =====================================================================
     NOCHE (dueños): resumen, Excel, cuentas y empezar de nuevo
     ===================================================================== */
  function resumen() {
    const tot = S.gente.length, ent = S.gente.filter(p => p.entro).length;
    let t = `DALA · ${nocheNombre()}\nEntraron ${ent} de ${tot}\n`;
    for (const c of CATS) {
      const de = S.gente.filter(p => p.cat === c.id); if (!de.length) continue;
      t += `\n${c.nombre}: ${de.filter(p => p.entro).length} de ${de.length}\n`;
      gruposDe(c.id).forEach(g => { const x = de.filter(p => p.grupo === g); t += `  · ${g}: ${x.filter(p => p.entro).length} de ${x.length}\n`; });
    }
    return t.trim();
  }
  const barra = (a, b) => `<div class="barra" aria-hidden="true"><i style="width:${b ? a / b * 100 : 0}%"></i></div>`;

  function pintarNoche() {
    $$('.js-noche').forEach(el => { el.textContent = nocheNombre(); });
    const tot = S.gente.length, ent = S.gente.filter(p => p.entro).length;
    let html = `<section class="nb-sec"><div class="est total"><b>Entraron</b><span class="v"><i>${ent}</i> de ${tot}</span>${barra(ent, tot)}</div>${CATS.map(c => {
      const de = S.gente.filter(p => p.cat === c.id), e = de.filter(p => p.entro).length;
      return `<div class="est k-${c.id}"><span class="cuad"><span class="pt"></span></span><b>${c.nombre}</b><span class="v"><i>${e}</i> de ${de.length}</span>${barra(e, de.length)}</div>`;
    }).join('')}</section>`;
    for (const c of CATS) {
      const gs = gruposDe(c.id); if (!gs.length) continue;
      const filas = gs.map(g => { const x = S.gente.filter(p => p.cat === c.id && p.grupo === g); return { g, n: x.length, e: x.filter(p => p.entro).length }; });
      if (c.id === 'emb') filas.sort((a, b) => b.e - a.e || cmpGrupo(a.g, b.g));
      html += `<section class="nb-sec"><h2>${c.nombre}</h2>${filas.map(f => `<button class="est sin-cuad" type="button" data-gcat="${c.id}" data-gnom="${esc(f.g)}"><b>${esc(f.g)}</b><span class="v"><i>${f.e}</i> de ${f.n}</span>${barra(f.e, f.n)}</button>`).join('')}</section>`;
    }
    const wa = 'https://wa.me/?text=' + encodeURIComponent(resumen());
    html += `<section class="nb-sec acciones">
<a class="row" href="${wa}" target="_blank" rel="noopener"><span class="cuad">${ic('enviar')}</span><span class="tx"><b>Enviar resumen por WhatsApp</b></span>${ic('chev', 'chev')}</a>
<button class="row" type="button" data-n="excel"><span class="cuad">${ic('bajar')}</span><span class="tx"><b>Descargar Excel</b></span>${ic('chev', 'chev')}</button>
${S.modo === 'nube' ? `<button class="row" type="button" data-n="cuentas"><span class="cuad">${ic('llave')}</span><span class="tx"><b>Cuentas</b></span>${ic('chev', 'chev')}</button>` : ''}
<button class="row" type="button" data-n="nueva"><span class="cuad">${ic('reset')}</span><span class="tx"><b>Nueva noche</b></span>${ic('chev', 'chev')}</button>
<button class="row peligro" type="button" data-n="salir"><span class="cuad">${ic('salir')}</span><span class="tx"><b>Cerrar sesión</b><span>${esc(S.sesion.usuario)}</span></span>${ic('chev', 'chev')}</button>
</section>`;
    $('#noche-cuerpo').innerHTML = html;
  }

  $('#noche-cuerpo').addEventListener('click', e => {
    const gb = e.target.closest('[data-gcat]');
    if (gb) { abrirGrupo(gb.dataset.gcat, gb.dataset.gnom); return; }
    const b = e.target.closest('[data-n]'); if (!b) return;
    const n = b.dataset.n;
    if (n === 'excel') descargarExcel();
    if (n === 'cuentas') abrirCuentas();
    if (n === 'nueva') nuevaNoche();
    if (n === 'salir') pedirSalir();
  });

  function descargarExcel() {
    const c = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const filas = [['Lista', 'Grupo', 'Nombre', 'A cargo', 'DNI', 'Acompañantes', 'Nota', 'Entró', 'Hora', 'Marcó', 'Agregó']];
    [...S.gente].sort((a, b) => ORDEN[a.cat] - ORDEN[b.cat] || cmpGrupo(a.grupo, b.grupo) || cmpNombre(a, b))
      .forEach(p => filas.push([CAT[p.cat].nombre, p.grupo, p.nombre, p.enc ? ROL_ENC[p.cat] : '', p.dni, p.mas || '', p.nota, p.entro ? 'Sí' : 'No', p.entro ? hora(p.entro) : '', p.entroPor, p.creadoPor]));
    const csv = '﻿' + filas.map(f => f.map(c).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'Lista DALA ' + nocheNombre().replace(/[^\p{L}\d .-]/gu, '') + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function nuevaNoche() {
    hoja(`${cabHoja('Nueva noche', 'gen')}
<div class="sh-b"><h2 id="hoja-t" class="cf-t">Nueva noche</h2>
<label class="field" style="margin-top:14px"><span>Nombre</span><input class="in" id="nn-nombre" value="${esc(nocheDefault())}" autocomplete="off"></label>
<button class="op" type="button" data-op="ingresos"><b>${ic('reset')}Vaciar las casillas</b><span>Los nombres se quedan</span></button>
<button class="op peligro" type="button" data-op="todo"><b>${ic('trash')}Borrar toda la lista</b></button></div>`, { tipo: 'nueva' });
    $$('[data-op]', hojaEl).forEach(b => b.onclick = () => {
      const nombre = $('#nn-nombre').value.trim() || nocheDefault();
      const todo = b.dataset.op === 'todo';
      confirmar({ titulo: todo ? `¿Borrar las ${S.gente.length} personas de la lista?` : '¿Vaciar todas las casillas?', texto: todo ? 'Descarga el Excel antes si lo necesitas.' : '', si: todo ? 'Sí, borrar todo' : 'Sí, vaciar', tono: 'peligro' }).then(ok => {
        if (!ok) return;
        if (todo) store.borrar(S.gente.map(p => p.id));
        else store.cambiarVarios(S.gente.filter(p => p.entro).map(p => ({ id: p.id, cambios: { entro: 0, entroPor: '' } })));
        store.ponerNoche(nombre);
        ui.cat = 'todas'; ui.estado = 'todos'; marcarSeg(); location.hash = '#lista';
        toast(todo ? 'Lista vacía' : 'Casillas vacías');
      });
    });
  }

  $('#b-renombrar').addEventListener('click', () => {
    hoja(`${cabHoja('', 'gen')}
<form id="f-noche" novalidate><div class="sh-b"><label class="field"><span id="hoja-t">Nombre de la noche</span><input class="in" name="n" value="${esc(nocheNombre())}" autocomplete="off"></label></div>
<div class="sh-f"><button class="btn btn-l" type="button" data-cerrar>Cancelar</button><button class="btn btn-a" type="submit">Guardar</button></div></form>`, { tipo: 'noche' });
    const f = $('#f-noche'); f.n.select();
    f.onsubmit = e => { e.preventDefault(); store.ponerNoche(f.n.value.trim() || nocheNombre()); cerrarHoja(); };
  });

  /* ===== cuentas (solo con la nube) =====
     Dueños y admin crean cuentas. Las protegidas (los dueños principales)
     solo se cambian desde la consola de Firebase. */
  const NOMBRE_ROL = { dueno: 'Dueño', admin: 'Admin', seguridad: 'Seguridad' };
  async function abrirCuentas() {
    const pintar = extra => {
      const yo = S.sesion.usuario;
      const orden = { dueno: 0, admin: 1, seguridad: 2, '': 3 };
      const filas = (extra || []).sort((a, b) => (orden[a.rol || ''] - orden[b.rol || '']) || (a.usuario || '').localeCompare(b.usuario || '')).map(x => {
        const fijo = x.protegido || x.usuario === yo;
        const pill = x.rol ? `<span class="pill${x.rol === 'seguridad' ? '' : ' a'}">${NOMBRE_ROL[x.rol] || x.rol}</span>` : '<span class="pill o">Sin acceso</span>';
        const btn = fijo ? '' : x.rol
          ? `<button class="btn btn-l btn-xs" type="button" data-quitar="${esc(x.uid)}" data-u="${esc(x.usuario)}" data-r="${esc(x.rol)}">Quitar acceso</button>`
          : `<button class="btn btn-l btn-xs" type="button" data-dar="${esc(x.uid)}" data-u="${esc(x.usuario)}" data-r="${esc(x.antes || 'seguridad')}">Dar acceso</button>`;
        return `<li><b>${esc(x.usuario)}</b>${pill}${btn}</li>`;
      });
      hoja(`${cabHoja('Cuentas', 'gen')}
<div class="sh-b"><h2 id="hoja-t" class="cf-t">Cuentas</h2>
${filas.length ? `<ul class="cuentas">${filas.join('')}</ul>` : ''}
<form id="f-cuenta" class="form-h" novalidate>
  <h3 class="cu-t">Nueva cuenta</h3>
  <label class="field"><span>Usuario</span><input class="in" name="u" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="nombre123"></label>
  <label class="field"><span>Clave</span><span class="pass"><input class="in" name="c" type="password" autocomplete="new-password" autocapitalize="none" autocorrect="off" spellcheck="false"><button class="ver" type="button" id="cu-ver" aria-label="Mostrar clave" aria-pressed="false">${ic('ojo')}</button></span></label>
  <div class="seg" role="radiogroup" aria-label="Tipo de cuenta" style="margin-bottom:14px">
    <button type="button" data-rol="seguridad" aria-pressed="true">Seguridad</button><button type="button" data-rol="dueno" aria-pressed="false">Dueño</button><button type="button" data-rol="admin" aria-pressed="false">Admin</button>
  </div>
  <p class="err" id="cu-err" hidden></p>
  <button class="btn btn-t btn-full" type="submit">Crear cuenta</button>
</form></div>`, { tipo: 'cuentas' });
      let rol = 'seguridad';
      $$('[data-rol]', hojaEl).forEach(b => b.onclick = () => { rol = b.dataset.rol; $$('[data-rol]', hojaEl).forEach(o => o.setAttribute('aria-pressed', String(o === b))); });
      $('#cu-ver').onclick = e => {
        const b = e.currentTarget, inp = $('#f-cuenta').c, ver = inp.type === 'password';
        inp.type = ver ? 'text' : 'password';
        b.setAttribute('aria-pressed', String(ver)); b.setAttribute('aria-label', ver ? 'Ocultar clave' : 'Mostrar clave');
        b.innerHTML = ic(ver ? 'ojo2' : 'ojo');
      };
      $$('[data-quitar]', hojaEl).forEach(b => b.onclick = () => {
        const u = b.dataset.u, id = b.dataset.quitar, r = b.dataset.r;
        confirmar({ titulo: `¿Quitarle el acceso a ${u}?`, si: 'Sí, quitar', tono: 'peligro' }).then(ok => {
          if (ok) nube.quitarAcceso(id, r).then(() => { toast(`${u} ya no puede entrar`); abrirCuentas(); }).catch(falla);
          else abrirCuentas();
        });
      });
      $$('[data-dar]', hojaEl).forEach(b => b.onclick = () => {
        const u = b.dataset.u, id = b.dataset.dar, r = b.dataset.r;
        confirmar({ titulo: `¿Darle acceso a ${u}?`, texto: NOMBRE_ROL[r] || '', si: 'Sí, dar acceso' }).then(ok => {
          if (ok) nube.darAcceso(id, r).then(() => { toast(`${u} ya puede entrar`); abrirCuentas(); }).catch(falla);
          else abrirCuentas();
        });
      });
      $('#f-cuenta').onsubmit = async e => {
        e.preventDefault();
        const f = e.target, u = f.u.value.trim().toLowerCase().replace(/\s+/g, ''), c = f.c.value, err = $('#cu-err');
        const mal = m => { err.textContent = m; err.hidden = false; };
        if (!/^[a-z0-9._-]{3,30}$/.test(u)) return mal('El usuario va sin espacios: letras y números (mínimo 3).');
        if (c.length < 8) return mal('La clave necesita al menos 8 caracteres.');
        const btn = f.querySelector('[type="submit"]'); btn.disabled = true; btn.textContent = 'Creando…';
        try {
          await nube.crearCuenta(u, c, rol);
          toast(`Cuenta ${u} lista (${NOMBRE_ROL[rol]})`); abrirCuentas();
        } catch (x) {
          const code = x && x.code || '';
          mal(code === 'auth/email-already-in-use' ? 'Ese usuario ya existe.' : code === 'auth/network-request-failed' ? 'Sin conexión.' : code === 'auth/weak-password' ? 'Esa clave es muy débil.' : code === 'permission-denied' ? 'Tu cuenta no puede crear cuentas.' : 'No se pudo crear la cuenta.');
          btn.disabled = false; btn.textContent = 'Crear cuenta';
        }
      };
    };
    pintar([]);
    try { pintar(await nube.cuentas()); } catch (e) { /* sin señal: solo el formulario */ }
  }

  /* =====================================================================
     ARRANQUE
     ===================================================================== */
  async function arrancar() {
    if (S.modo !== 'nube') {
      try {
        const s = JSON.parse(ls.get(K_SESION));
        if (S.modo === 'prueba' && s && s.u && ROLES.includes(s.rol)) { S.sesion = { usuario: s.u, rol: s.rol }; iniciarDatos(); }
      } catch (e) { /* sin sesión */ }
      mostrar();
      if (S.sesion && !location.hash) location.hash = esDueno() ? '#lista' : '#puerta';
      return;
    }
    try {
      const m = await import('./nube.js');
      nube = m.crear(CFG.firebase);
    } catch (e) {
      console.warn('Lista DALA: no cargó la nube', e);
      mostrar(); errorAcceso('Sin conexión. Conéctate a internet y vuelve a abrir la app.');
      return;
    }
    nube.sesion(u => {
      if (!u) { if (S.sesion) { if (dejarDeEscuchar) { dejarDeEscuchar(); dejarDeEscuchar = null; } S.sesion = null; } mostrar(); return; }
      let rol = u.rol;
      if (rol === null) rol = ls.get(K_ROL + u.uid) || ''; /* sin señal: el último que tuvo */
      else ls.set(K_ROL + u.uid, rol);
      if (!ROLES.includes(rol)) {
        nube.salir(); S.sesion = null; mostrar(); errorAcceso('Esta cuenta no tiene acceso a la lista.');
        return;
      }
      const nueva = !S.sesion || S.sesion.usuario !== u.usuario;
      S.sesion = { uid: u.uid, usuario: u.usuario, rol };
      if (nueva) {
        if (!document.body.classList.contains('cargando')) entrarListo();
        iniciarDatos();
      }
      mostrar();
    });
  }
  arrancar();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
