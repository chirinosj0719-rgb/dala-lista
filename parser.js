/* Lista DALA · lector de mensajes de WhatsApp
   Recibe el texto pegado y devuelve una persona por nombre, con su DNI si venía.
   Entiende: numeración (1. 1) 1-), viñetas, emojis, el encabezado de WhatsApp ([9/12/26, 21:03] Sofi:),
   DNI con puntos o espacios (72.345.678 / 7234 5678), "DNI:" antes o después del nombre,
   el DNI en la línea de abajo, varios nombres en una línea (comas, punto y coma, barras),
   encabezados de sección ("Lista de Sofi:", "Box 3", "Mesa 5 - Andrés") y +1.
   Las líneas que no parecen nombres (saludos, preguntas) se devuelven aparte, para revisarlas. */
(function (global) {
  'use strict';

  const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}️‍⃣]/gu;
  const WA = /^\s*\[?\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4},?\s+\d{1,2}:\d{2}(?::\d{2})?\s*(?:[ap]\.?\s?m\.?)?\]?\s*(?:-\s*)?(?:[^:\n]{1,40}:\s+)?/i;
  const CABECERA = /^(?:lista|box|boxes|mesa|mesas|embajador(?:a|as|es)?|comitiva|general|invitad[oa]s?|invitaci[oó]n|por\s+invitaci[oó]n|vip|staff)\b/i;
  const CHARLA = /^(?:hola|holi|buenas|buenos|gracias|porfa|por\s*fa|plis|pls|please|xfa|bro|amig[oa]|ahi|ahí|aqui|aquí|te\s+paso|te\s+mando|manda|confirm|listo|ok|oki|okey|dale|perfecto|cuant|cuánt|somos|total|entrada|hora|precio|cuanto|cuánto|saludos|bendiciones|bueno|ya|nos\s+vemos|chau|chao)\b/i;
  const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e', 'da', 'do', 'dos', 'van', 'von', 'di']);
  const RE_DOC = /\b(\d{7,12})\b/g;
  const RE_ETIQ = /\b(?:d\.?\s?n\.?\s?i\.?|c\.?\s?e\.?|carn[eé]t(?:\s+de\s+extranjer[ií]a)?|pasaporte|pas\.|doc(?:umento)?|n[°ºo]\.?|nombre(?:s)?(?:\s+y\s+apellidos?)?|apellidos?)\s*[:#.\-]*\s*/gi;

  /* quita tildes y deja minúsculas: sirve para comparar nombres y buscar */
  function clave(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-zñ0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* VALERIA TORRES / valeria torres → Valeria Torres (si ya viene con mayúsculas y minúsculas, se respeta) */
  function nombrePropio(s) {
    const tieneMay = /[A-ZÁÉÍÓÚÑÜ]/.test(s), tieneMin = /[a-záéíóúñü]/.test(s);
    if (tieneMay && tieneMin) return s;
    return s.toLowerCase().split(' ').map((w, i) => {
      if (i > 0 && PARTICULAS.has(w)) return w;
      return w.replace(/(^|[-'’])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
    }).join(' ');
  }

  /* une los DNI escritos con puntos, guiones o espacios, y quita el dígito verificador (72345678-5) */
  function normalizarNumeros(l) {
    return l
      .replace(/\b(\d{8})\s*-\s*\d\b(?!\d)/g, '$1')
      .replace(/(\d)[.\-](?=\d)/g, '$1')
      .replace(/\b(\d{2,4}) (\d{3,4})(?: (\d{1,3}))?\b/g, (m, a, b, c) => {
        const j = a + b + (c || '');
        return (j.length === 8 || j.length === 9) ? j : m;
      });
  }

  function limpiarLinea(l) {
    const s = l.replace(WA, '').replace(EMOJI, ' ').replace(/[*_~`\t]/g, ' ').replace(/ /g, ' ')
      .replace(/(\p{L})(\d{5,})/gu, '$1 $2').replace(/(\d{5,})(\p{L})/gu, '$1 $2');
    return normalizarNumeros(s).replace(/\s+/g, ' ').trim();
  }

  /* clasifica un número: 8 dígitos es DNI; 9 que empieza en 9 es un celular; el resto, otro documento */
  function tipoDoc(d) {
    if (d.length === 8) return 'dni';
    if (d.length === 9 && d[0] === '9') return 'cel';
    return 'doc';
  }

  /* de un trozo de texto saca nombre, documento y extras (+1, notas entre paréntesis) */
  function persona(trozo) {
    let t = ' ' + trozo + ' ', doc = '', cel = '', mas = 0, nota = '';
    t = t.replace(RE_DOC, (m, d) => {
      const k = tipoDoc(d);
      if (k === 'cel') { if (!cel) cel = d; return ' '; }
      if (!doc) doc = d;
      return ' ';
    });
    t = t.replace(/\+\s?(\d)\b/g, (m, n) => { mas += +n; return ' '; });
    t = t.replace(/\(([^)]*)\)/g, (m, x) => { x = x.trim(); if (x) nota = nota ? nota + ', ' + x : x; return ' '; });
    t = t.replace(RE_ETIQ, ' ');
    t = t.replace(/^\s*\d{1,3}\s*[.)\-–—:°º]+\s*/, ' ').replace(/^\s*\d{1,3}\s+(?=\D)/, ' ');
    t = t.replace(/[-–—•·▪►➤→✓✔☑○●◦>|:;,"“”=\[\]{}#]+/g, ' ');
    t = t.replace(/\s\d{1,3}\s/g, ' ');
    t = t.replace(/\s+/g, ' ').trim().replace(/^[.'’\s]+|[.'’\s]+$/g, '');
    if (cel) nota = nota ? nota + ', cel ' + cel : 'cel ' + cel;
    return { nombre: t, doc: doc, mas: mas, nota: nota };
  }

  function pareceNombre(n) {
    if (!n) return false;
    const letras = (n.match(/\p{L}/gu) || []).length;
    const palabras = n.split(' ').length;
    if (letras < 2 || palabras > 6) return false;
    if (/[\d!?¡¿@]/.test(n)) return false;
    if (CHARLA.test(clave(n))) return false;
    return letras / n.replace(/\s/g, '').length >= 0.8;
  }

  /* "Lista de Sofi:" → {cat:'', grupo:'Sofi'} · "Box 3 - Andrés" → {cat:'box', grupo:'Box 3 · Andrés'} */
  function leerCabecera(l) {
    const s = l.replace(/[:.\s]+$/, '').trim();
    const k = clave(s);
    let cat = '';
    if (/^box/.test(k)) cat = 'box';
    else if (/^mesa/.test(k)) cat = 'mesa';
    else if (/^embajador/.test(k)) cat = 'emb';
    else if (/^comitiva/.test(k)) cat = 'com';
    else if (/^(?:por )?invitad|^(?:por )?invitacion/.test(k)) cat = 'inv';
    else if (/^general/.test(k) || /^lista general/.test(k)) cat = 'gen';
    let g = s
      .replace(/^lista\s+(?:del?\b)?/i, '')
      .replace(/^(?:por\s+)?invitad[oa]s?\s*(?:del?\b)?/i, '')
      .replace(/^(?:por\s+)?invitaci[oó]n\s*(?:del?\b)?/i, '')
      .replace(/^(?:embajador(?:as|es|a)?|comitiva)\b\s*(?:del?\b)?/i, '')
      .replace(/^general$/i, '')
      .replace(/^[\s:.,·|–—-]+/, '')
      .replace(/\s+[-–—|]\s+/g, ' · ')
      .trim();
    if (cat === 'box' || cat === 'mesa') {
      g = g.replace(/^(box|boxes|mesa|mesas)\s*(\d+)/i, (m, a, n) => (a[0].toUpperCase() + a.slice(1).toLowerCase()).replace(/es$/, '') + ' ' + n);
      /* "Mesa 5 a nombre de Pedro" → "Mesa 5 · Pedro" */
      g = g.replace(/^((?:box|mesa)\b(?:\s*\d+\w?)?)\s*:\s*/i, '$1 · ');
      g = g.replace(/^((?:box|mesa)(?:\s+\S*\d\S*)?)\s+(?:a nombre de|a cargo de|reservad[oa] por|de|del)\s+/i, '$1 · ');
    }
    return { cat: cat, grupo: g };
  }

  function esCabecera(l) {
    if (RE_DOC.test(l)) { RE_DOC.lastIndex = 0; return false; }
    RE_DOC.lastIndex = 0;
    const palabras = l.split(' ').length;
    if (palabras > 7) return false;
    if (CABECERA.test(l)) return true;
    return /:\s*$/.test(l) && palabras <= 5;
  }

  /* parte una línea en varias personas cuando trae más de una */
  function partir(l) {
    const docs = [];
    let m;
    RE_DOC.lastIndex = 0;
    while ((m = RE_DOC.exec(l))) if (tipoDoc(m[1]) !== 'cel') docs.push({ i: m.index, f: m.index + m[0].length });
    RE_DOC.lastIndex = 0;
    if (docs.length >= 2) {
      const sinNumero = l.replace(/^\s*\d{1,3}\s*[.)\-–—:°º]+\s*/, '');
      const offset = l.length - sinNumero.length;
      const docPrimero = docs[0].i - offset <= 6 && !/\p{L}{2,}/u.test(l.slice(offset, docs[0].i));
      const trozos = [];
      if (docPrimero) {
        for (let k = 0; k < docs.length; k++) trozos.push(l.slice(docs[k].i, k + 1 < docs.length ? docs[k + 1].i : l.length));
      } else {
        let ini = 0;
        for (let k = 0; k < docs.length; k++) { trozos.push(l.slice(ini, docs[k].f)); ini = docs[k].f; }
        const resto = l.slice(ini);
        if (/\p{L}{2,}/u.test(resto)) trozos.push(resto);
      }
      return trozos;
    }
    if (/[,;\/]| y (?=[A-ZÁÉÍÓÚÑ])/.test(l)) {
      const partes = l.split(/\s*[,;\/]\s*| y (?=[A-ZÁÉÍÓÚÑ])/);
      const out = [];
      partes.forEach(p => {
        if (!p.trim()) return;
        if (!/\p{L}{2,}/u.test(p) && out.length) out[out.length - 1] += ' ' + p;
        else out.push(p);
      });
      const nombresOk = out.filter(p => /\p{L}{2,}/u.test(p)).length;
      if (nombresOk >= 2) return out;
    }
    return [l];
  }

  /* entrada principal */
  function leer(texto) {
    const lineas = String(texto || '').split(/\r?\n/);
    const personas = [], ignoradas = [], secciones = [];
    let seccion = null;
    for (const cruda of lineas) {
      const l = limpiarLinea(cruda);
      if (!l) continue;
      if (esCabecera(l)) {
        const c = leerCabecera(l);
        if (c.grupo || c.cat) { seccion = c; secciones.push(c); }
        continue;
      }
      /* solo un número (el DNI va en la línea de abajo del nombre) */
      const soloDoc = persona(l);
      if (!soloDoc.nombre && soloDoc.doc) {
        const ult = personas[personas.length - 1];
        if (ult && !ult.doc) { ult.doc = soloDoc.doc; continue; }
        ignoradas.push(cruda.trim());
        continue;
      }
      const trozos = partir(l);
      let alguna = false;
      for (const tz of trozos) {
        const p = persona(tz);
        p.nombre = nombrePropio(p.nombre);
        if (!pareceNombre(p.nombre)) continue;
        p.seccion = seccion ? seccion.grupo : '';
        p.catSeccion = seccion ? seccion.cat : '';
        personas.push(p);
        alguna = true;
      }
      if (!alguna) ignoradas.push(cruda.trim());
    }
    return { personas: personas, ignoradas: ignoradas, secciones: secciones };
  }

  const api = { leer: leer, clave: clave, nombrePropio: nombrePropio, pareceNombre: pareceNombre };
  global.DalaLector = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
