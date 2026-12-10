/* Estilo Agéndalo · estilo.js
   Dibuja las ilustraciones planas (data-ilu), los íconos de línea (data-ic) y los retratos (data-nombre),
   aplica el color de acento con contraste correcto, rota la palabra de la portada y cambia la barra al bajar.
   Colores: <html data-tema="naranja|azul|verde|violeta|rosa|turquesa|rojo|ambar|grafito" data-modo="variado|tono">,
   o un color propio con Estilo.tema('#1E88E5') o ?acento=1E88E5 en la dirección. */
(function(){
  /* ===== 9. Ilustraciones planas (viewBox 150×136): m = color de la banda, d = su oscuro, a = acento ===== */
  const P = '<ellipse class="piso" cx="75" cy="129" rx="44" ry="6"/>';
  const S = (rot, body) => `<svg viewBox="0 0 150 136" aria-hidden="true">${P}<g transform="rotate(${rot} 75 68)">${body}</g></svg>`;
  const dots = [68, 86, 104].map((y, r) => [44, 62, 80, 98].map((x, c) => (r === 1 && c === 2) ? '' : `<circle class="b" cx="${x + 4}" cy="${y}" r="4.5"/>`).join('')).join('');
  const ILU = {
    calendario: S(0, `<rect class="w" x="22" y="22" width="106" height="98" rx="20"/><path class="m" d="M22 42a20 20 0 0 1 20-20h66a20 20 0 0 1 20 20v10H22z"/><rect class="d" x="46" y="11" width="9" height="24" rx="4.5"/><rect class="d" x="95" y="11" width="9" height="24" rx="4.5"/>${dots}<circle class="a" cx="84" cy="86" r="13"/><path class="ws" d="M78 86l4 4 8-8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`),
    rayo: S(0, `<circle class="m" cx="80" cy="64" r="50"/><path class="w" d="M88 24L60 70h19l-7 40 30-50H82z"/><path class="ms" d="M10 46h18M4 64h20M10 82h16" stroke-width="5" stroke-linecap="round" opacity=".45"/>`),
    pieza: S(4, `<path class="m" d="M36 44h22a13 13 0 1 1 26 0h22v22a13 13 0 1 1 0 26v22H36V92a13 13 0 1 0 0-26z"/><circle class="a" cx="71" cy="80" r="18"/><path class="ws" d="M63 80l6 6 11-12" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
    birrete: S(-5, `<path class="d" d="M38 64v26c0 11 17 19 37 19s37-8 37-19V64L75 80z"/><path class="m" d="M70 21a12 12 0 0 1 10 0l55 25c5 2.4 5 7.6 0 10L80 81a12 12 0 0 1-10 0L15 56c-5-2.4-5-7.6 0-10z"/><path class="as" d="M75 48l40 9v30" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><circle class="a" cx="75" cy="48" r="6"/><path class="a" d="M109 86h12l3 20a4 4 0 0 1-4 4.5h-10a4 4 0 0 1-4-4.5z"/>`),
    casa: S(-3, `<rect class="d" x="96" y="26" width="14" height="28" rx="4"/><rect class="w" x="32" y="62" width="86" height="58" rx="12"/><path class="m" d="M68 22a10 10 0 0 1 14 0l46 40c5 5 2 12-5 12H27c-7 0-10-7-5-12z"/><rect class="b" x="62" y="88" width="26" height="32" rx="8"/><rect class="b" x="42" y="84" width="14" height="14" rx="4"/><rect class="b" x="94" y="84" width="14" height="14" rx="4"/>`),
    maletin: S(-4, `<path class="ds" d="M54 40V30a10 10 0 0 1 10-10h22a10 10 0 0 1 10 10v10" stroke-width="9" stroke-linecap="round"/><rect class="m" x="18" y="38" width="114" height="80" rx="18"/><rect class="d" x="18" y="68" width="114" height="7"/><rect class="w" x="61" y="58" width="28" height="26" rx="8"/><rect class="a" x="70" y="67" width="10" height="8" rx="2.5"/>`),
    corazon: S(-4, `<path class="m" d="M75 116C40 94 24 74 24 53c0-17 13-30 29-30 10 0 17 5 22 13 5-8 12-13 22-13 16 0 29 13 29 30 0 21-16 41-51 63z"/><path class="w" d="M67 44h16v15h15v16H83v15H67V75H52V59h15z"/>`),
    grafico: S(-3, `<rect class="w" x="18" y="22" width="114" height="96" rx="18"/><rect class="b" x="32" y="100" width="86" height="5" rx="2.5"/><rect class="m" x="38" y="74" width="18" height="24" rx="5"/><rect class="m" x="64" y="58" width="18" height="40" rx="5"/><rect class="m" x="90" y="40" width="18" height="58" rx="5"/><path class="as" d="M34 62l26-16 20 9 32-25" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path class="a" d="M103 22h18v18z"/>`),
    personas: S(0, `<circle class="sk" cx="40" cy="54" r="14"/><path class="d" d="M14 110c2-20 12-32 26-32s24 12 26 32z"/><circle class="sk" cx="110" cy="54" r="14"/><path class="d" d="M84 110c2-20 12-32 26-32s24 12 26 32z"/><circle class="sk" cx="75" cy="48" r="18"/><path class="m" d="M40 118c2-24 16-38 35-38s33 14 35 38z"/><circle class="a" cx="112" cy="26" r="13"/><path class="ws" d="M106 26l4 4 8-8" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`),
    escudo: S(3, `<path class="m" d="M75 14l46 16v34c0 28-20 48-46 58-26-10-46-30-46-58V30z"/><path class="d" d="M75 14l46 16v34c0 28-20 48-46 58z" opacity=".25"/><path class="ws" d="M56 66l13 13 26-28" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`),
    foco: S(-4, `<path class="as" d="M75 6v12M30 22l9 9M120 22l-9 9M14 64h12M124 64h12" stroke-width="6" stroke-linecap="round"/><path class="m" d="M75 26c-21 0-37 16-37 36 0 13 7 22 14 29 4 4 6 9 6 14h34c0-5 2-10 6-14 7-7 14-16 14-29 0-20-16-36-37-36z"/><path class="ws" d="M66 74l9 9 9-9" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/><rect class="k2" x="56" y="108" width="38" height="10" rx="5"/><rect class="b" x="62" y="120" width="26" height="8" rx="4"/>`),
    pin: S(-3, `<path class="b" d="M14 58l38-14 46 14 38-14v66l-38 14-46-14-38 14z"/><path class="ws" d="M52 44v66M98 58v66" stroke-width="3" opacity=".8"/><path class="m" d="M75 104S48 76 48 54a27 27 0 0 1 54 0c0 22-27 50-27 50z"/><circle class="w" cx="75" cy="54" r="10"/>`),
    chat: S(-3, `<path class="m" d="M30 22h70a20 20 0 0 1 20 20v26a20 20 0 0 1-20 20H62l-22 18v-18h-10a20 20 0 0 1-20-20V42a20 20 0 0 1 20-20z"/><circle class="w" cx="46" cy="56" r="6"/><circle class="w" cx="66" cy="56" r="6"/><circle class="w" cx="86" cy="56" r="6"/><path class="w" d="M96 70h28a16 16 0 0 1 16 16v14a16 16 0 0 1-16 16h-4v14l-16-14h-8a16 16 0 0 1-16-16V86a16 16 0 0 1 16-16z"/><path class="as" d="M100 88h20M100 99h12" stroke-width="5" stroke-linecap="round"/>`),
    objetivo: S(0, `<circle class="m" cx="72" cy="68" r="50"/><circle class="w" cx="72" cy="68" r="36"/><circle class="m" cx="72" cy="68" r="22"/><circle class="w" cx="72" cy="68" r="8"/><path class="k2" d="M72 68l52-46 4 2-52 46z"/><path class="a" d="M116 12l16 2-12 14-10-2z"/>`),
    reloj: S(-4, `<circle class="m" cx="75" cy="66" r="52"/><circle class="w" cx="75" cy="66" r="40"/><path class="ds" d="M75 66V42M75 66l17 11" stroke-width="7" stroke-linecap="round"/><circle class="a" cx="75" cy="66" r="7"/><rect class="d" x="66" y="6" width="18" height="10" rx="4"/>`),
    check: S(0, `<circle class="m" cx="75" cy="66" r="52"/><path class="ws" d="M50 68l17 17 34-36" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`)
  };
  /* íconos de línea para etiquetas y listas */
  const IC = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M7 7l10 10M17 7L7 17"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/>', grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    type: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .6 3 2.8 3 6"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    chev: '<path d="M9 6l6 6-6 6"/>', back: '<path d="M15 6l-6 6 6 6"/>', bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', chat: '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>', shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    heart: '<path d="M12 20s-8-4.6-8-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.8C20 15.4 12 20 12 20z"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', id: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2.2"/><path d="M5.5 16c.8-1.6 2-2.4 3.5-2.4s2.7.8 3.5 2.4M14.5 10h4M14.5 13.5h3"/>',
    quote: '<g fill="currentColor" stroke="none"><path d="M10 6C6.5 7 4 9.8 4 14v4h6v-6H7.2c.2-2.2 1.3-3.6 2.8-4.3zM20 6c-3.5 1-6 3.8-6 8v4h6v-6h-2.8c.2-2.2 1.3-3.6 2.8-4.3z"/></g>'
  };
  /* retratos planos: cada nombre da siempre la misma cara */
  const FEM = new Set(['rosa','milagros','yesenia','karina','maribel','fiorella','sonia','lucia','patricia','carmen','gladys','elena','ana','maria','julia','flor','diana','claudia','vanessa','katherine','roxana','silvia','jessica','andrea','pamela','monica','liliana','norma','teresa','giuliana','pilar','susana','lourdes','nancy','erika','mariela','cinthia','gabriela','paola','rocio','valeria','camila','sofia','daniela','mariana','luz']);
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const hash = s => { let h = 2166136261; for (const c of norm(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  function cara(name){
    const h = hash(name), r = k => (h >>> (k * 3)) % 997, fem = FEM.has(norm(name).split(/\s+/)[0]);
    const BG = ['#FFE7DA','#E0F3EA','#E6ECFF','#ECE8FF','#FFF1CF','#FFE4EE','#DDF3EF','#F2ECE3'], SKIN = [['#F6D3B8','#E9B996'],['#EDBF98','#DCA57C'],['#D9A177','#C4875D'],['#C08458','#A86E45'],['#9C6640','#83532F']];
    const HAIR = ['#2B211B','#3B2618','#1B130E','#5A3A24','#2B211B','#7A5236'], SHIRT = ['#3A55C4','#18A058','#FF5A1F','#6E57E0','#E0457B','#14A08F','#E3A008','#2B211B','#C2410C','#0E7A52'];
    const bg = BG[r(1) % 8], [sk, sk2] = SKIN[r(2) % 5], hc = HAIR[r(3) % 6]; let shirt = SHIRT[r(4) % 10];
    const st = fem ? ['long','bob','bun','pony','curly','long'][r(5) % 6] : ['short','side','buzz','curly','short','side'][r(5) % 6];
    const glasses = r(6) % 5 === 0, beard = !fem && r(7) % 4 === 0, ear = fem && r(8) % 3 === 0;
    let back = '', top = '';
    if (st === 'long') { back = `<path d="M27 46c0-17 9-28 21-28s21 11 21 28v24c0 3-3 5-6 5H33c-3 0-6-2-6-5z" fill="${hc}"/>`; top = `<path d="M30 42c0-14 8-23 18-23 11 0 18 8 18 21-7-1-13-5-17-12-3 7-10 12-19 14z" fill="${hc}"/>`; }
    else if (st === 'bob') { back = `<path d="M28 44c0-16 9-26 20-26s20 10 20 26v14c0 3-2 4-4 4H32c-2 0-4-1-4-4z" fill="${hc}"/>`; top = `<path d="M30 41c0-13 8-22 18-22s18 9 18 22c-10 0-20-4-26-11-2 5-5 9-10 11z" fill="${hc}"/>`; }
    else if (st === 'bun') { back = `<circle cx="48" cy="17" r="8" fill="${hc}"/>`; top = `<path d="M31 40c0-12 7-20 17-20s17 8 17 20c-4-5-10-8-17-8s-13 3-17 8z" fill="${hc}"/>`; }
    else if (st === 'pony') { back = `<path d="M62 28c8 4 10 14 8 26-1 6-5 9-8 8 2-9 1-20 0-34z" fill="${hc}"/>`; top = `<path d="M31 40c0-12 7-20 17-20s17 8 17 20c-5-6-12-9-19-9-6 0-11 3-15 9z" fill="${hc}"/>`; }
    else if (st === 'curly') { const c = [[34,30,7],[42,23,8],[53,22,8],[62,29,7],[31,39,5.5],[65,39,5.5]].concat(fem ? [[29,50,6],[67,50,6],[31,60,5],[65,60,5]] : []); top = c.map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}" fill="${hc}"/>`).join(''); }
    else if (st === 'short') top = `<path d="M31 39c-1-13 7-21 17-21 11 0 18 7 17 20-3-4-7-7-11-8-6 3-14 5-23 9z" fill="${hc}"/>`;
    else if (st === 'side') top = `<path d="M31 40c-1-14 7-22 18-22 10 0 17 7 16 19-1-2-3-4-5-5-9 0-18-3-23-8-1 6-3 12-6 16z" fill="${hc}"/>`;
    else top = `<path d="M31 37c1-11 8-17 17-17s16 6 17 17c-5-3-11-5-17-5s-12 2-17 5z" fill="${hc}" opacity=".85"/>`;
    return `<svg viewBox="9 6 78 78" aria-hidden="true"><rect width="96" height="96" fill="${bg}"/>${back}<path d="M14 98c2-17 15-27 34-27s32 10 34 27z" fill="${shirt}"/><path d="M41 58h14v14c-2 4-5 6-7 6s-5-2-7-6z" fill="${sk2}"/><circle cx="30.5" cy="45" r="4.5" fill="${sk2}"/><circle cx="65.5" cy="45" r="4.5" fill="${sk2}"/><ellipse cx="48" cy="43" rx="17" ry="20" fill="${sk}"/>${beard ? `<path d="M31 45c0 13 7 21 17 21s17-8 17-21c-3 5-6 8-10 9-2-2-4-3-7-3s-5 1-7 3c-4-1-7-4-10-9z" fill="${hc}"/>` : ''}${top}<path d="M38 39.5h6M52 39.5h6" stroke="${hc}" stroke-width="${fem ? 1.8 : 2.4}" stroke-linecap="round"/><ellipse cx="41" cy="45.5" rx="2.1" ry="2.5" fill="#2B211B"/><ellipse cx="55" cy="45.5" rx="2.1" ry="2.5" fill="#2B211B"/><circle cx="37" cy="52" r="3" fill="#FF7A6B" opacity=".18"/><circle cx="59" cy="52" r="3" fill="#FF7A6B" opacity=".18"/><path d="M44 55.5q4 3.2 8 0" fill="none" stroke="${beard ? sk : '#2B211B'}" stroke-width="2" stroke-linecap="round"/>${glasses ? '<rect x="35" y="41" width="12" height="9" rx="3.5" fill="none" stroke="#2B211B" stroke-width="1.6"/><rect x="49" y="41" width="12" height="9" rx="3.5" fill="none" stroke="#2B211B" stroke-width="1.6"/><path d="M47 45h2" stroke="#2B211B" stroke-width="1.6"/>' : ''}${ear ? '<circle cx="30.5" cy="51" r="1.8" fill="#FF5A1F"/><circle cx="65.5" cy="51" r="1.8" fill="#FF5A1F"/>' : ''}</svg>`;
  }

  window.Estilo = window.Estilo || {};
  Estilo.ILU = ILU; Estilo.IC = IC; Estilo.cara = cara;
  /* pinta lo que haya dentro de un contenedor (sirve también para lo que se agrega después) */
  Estilo.pintar = (root = document) => {
    root.querySelectorAll('[data-ilu]').forEach(el => { if (!el.firstChild) el.innerHTML = ILU[el.dataset.ilu] || ''; el.classList.add('ilu'); });
    root.querySelectorAll('[data-ic]').forEach(el => { if (!el.firstChild) el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[el.dataset.ic] || ''}</svg>`; el.classList.add('ic'); });
    root.querySelectorAll('[data-nombre]').forEach(el => { if (!el.firstChild) el.innerHTML = cara(el.dataset.nombre); });
  };

  /* ===== color ===== */
  const root = document.documentElement;
  const TEMAS = {naranja: '#FF5A1F', azul: '#3A55C4', verde: '#18A058', violeta: '#6E57E0', rosa: '#E0457B', turquesa: '#14A08F', rojo: '#E5342A', ambar: '#F2A20C', grafito: '#2B211B'};
  const rgb = hex => { const n = parseInt(hex.replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v * t + b[i] * (1 - t)));
  const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  /* tinta del acento: lo más clara posible que aún se lea sobre papel (contraste 4.5) */
  function tinta(acc){ const a = rgb(acc), ink = [27, 19, 14], paper = [248, 244, 238]; for (let t = 1; t >= 0; t -= .02) { const c = mix(a, ink, t); if (contrast(c, paper) >= 4.5) return hex(c); } return '#1B130E'; }

  Estilo.tema = (acc, modo) => {
    acc = TEMAS[acc] || (acc.startsWith('#') ? acc : '#' + acc);
    root.style.setProperty('--acc', acc);
    root.style.setProperty('--acc-ink', tinta(acc));
    root.style.setProperty('--acc-h', hex(mix(rgb(acc), [27, 19, 14], .88)));
    root.style.setProperty('--on-acc', contrast(rgb(acc), [255, 255, 255]) >= 3 ? '#fff' : '#1B130E');
    const nombre = Object.keys(TEMAS).find(k => TEMAS[k].toLowerCase() === acc.toLowerCase());
    if (nombre) { root.dataset.tema = nombre; root.style.removeProperty('--acc-2'); root.style.removeProperty('--acc-3'); }
    else { root.dataset.tema = 'propio'; root.style.setProperty('--acc-2', hex(mix(rgb(acc), [255, 255, 255], .2))); root.style.setProperty('--acc-3', hex(mix(rgb(acc), [255, 255, 255], .09))); }
    if (modo) root.dataset.modo = modo;
  };

  /* ===== arranque ===== */
  const q = new URLSearchParams(location.search);
  Estilo.tema(q.get('acento') || q.get('tema') || root.dataset.tema || 'naranja', q.get('modo') || root.dataset.modo || 'variado');
  Estilo.pintar();
  /* la barra superior se vuelve sólida al bajar (sobre la portada oscura empieza transparente) */
  const bajar = () => document.body.classList.toggle('bajo', scrollY > 40);
  addEventListener('scroll', bajar, {passive: true}); bajar();
  /* palabras que rotan dentro del recuadro de selección: el recuadro crece o se achica sin mover la línea */
  document.querySelectorAll('.sel.rot').forEach((box, n) => {
    const ws = [...box.querySelectorAll('.rot-w')]; if (ws.length < 2) return;
    let k = ws.findIndex(w => w.classList.contains('on')); if (k < 0) { k = 0; ws[0].classList.add('on'); }
    const pad = () => { const cs = getComputedStyle(box); return parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight); };
    const fit = () => { box.style.width = ws[k].offsetWidth + pad() + 'px'; };
    fit(); if (document.fonts) document.fonts.ready.then(fit); addEventListener('resize', fit);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setTimeout(() => setInterval(() => {
      const prev = box.getBoundingClientRect().width; ws[k].classList.remove('on'); k = (k + 1) % ws.length;
      const next = ws[k].offsetWidth + pad(), show = () => { ws[k].classList.add('on'); box.setAttribute('aria-label', ws[k].textContent); };
      if (next > prev) { box.style.width = next + 'px'; setTimeout(show, 380); } else setTimeout(() => { box.style.width = next + 'px'; show(); }, 300);
    }, 2600), n * 1300);
  });
})();
