/* Lista DALA · la lista compartida (Firebase)
   Cada persona es un documento de «gente»; el nombre de la noche va en «meta/noche»;
   cada cuenta tiene su rol en «usuarios». Las reglas de acceso están en Firebase.
   Firestore guarda una copia en el equipo: sin señal se sigue marcando y todo se sube al volver. */
import { initializeApp, deleteApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence,
  signInWithEmailAndPassword, signOut, onAuthStateChanged, createUserWithEmailAndPassword
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache,
  collection, doc, onSnapshot, writeBatch, updateDoc, setDoc, getDoc, getDocs
} from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

/* el usuario se escribe sin correo; por dentro Firebase lo guarda como usuario@DOMINIO (nunca se envían correos) */
export const DOMINIO = 'lista.dala.example.com';
const correo = u => `${u}@${DOMINIO}`;
const usuarioDe = user => (user.email || '').split('@')[0];

export function crear(config) {
  const app = initializeApp(config);
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence] });
  let db;
  try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
  catch (e) { db = initializeFirestore(app, { localCache: memoryLocalCache() }); }
  const gente = collection(db, 'gente');

  /* escribe en tandas de 400 (Firestore acepta hasta 500 por tanda) */
  function enLotes(items, fn) {
    const tandas = [];
    for (let i = 0; i < items.length; i += 400) {
      const b = writeBatch(db);
      items.slice(i, i + 400).forEach(x => fn(b, x));
      tandas.push(b.commit());
    }
    return Promise.all(tandas);
  }

  /* qué puede hacer cada cuenta: usuarios/{uid}.rol = 'dueno' | 'admin' | 'seguridad' */
  async function rolDe(user) {
    try {
      const d = await getDoc(doc(db, 'usuarios', user.uid));
      return d.exists() ? (d.data().rol || '') : '';
    } catch (e) { return null; } /* null: no se pudo saber (sin señal) */
  }

  return {
    sesion(cb) {
      return onAuthStateChanged(auth, async user => {
        if (!user) { cb(null); return; }
        cb({ uid: user.uid, usuario: usuarioDe(user), rol: await rolDe(user) });
      });
    },
    entrar(usuario, clave) { return signInWithEmailAndPassword(auth, correo(usuario), clave); },
    salir() { return signOut(auth); },

    escuchar({ alGente, alNoche, alError }) {
      const a = onSnapshot(gente, { includeMetadataChanges: true },
        snap => alGente(snap.docs.map(d => Object.assign({}, d.data(), { id: d.id })), snap.metadata), alError);
      const b = onSnapshot(doc(db, 'meta', 'noche'), s => alNoche(s.exists() ? (s.data().nombre || '') : ''), alError);
      return () => { a(); b(); };
    },

    agregar(lista) {
      return enLotes(lista, (b, p) => { const datos = Object.assign({}, p); delete datos.id; b.set(doc(gente, p.id), datos); });
    },
    cambiar(id, cambios) { return updateDoc(doc(gente, id), cambios); },
    cambiarVarios(lista) { return enLotes(lista, (b, x) => b.update(doc(gente, x.id), x.cambios)); },
    borrar(ids) { return enLotes(ids, (b, id) => b.delete(doc(gente, id))); },
    ponerNoche(nombre) { return setDoc(doc(db, 'meta', 'noche'), { nombre }, { merge: true }); },

    async cuentas() {
      const s = await getDocs(collection(db, 'usuarios'));
      return s.docs.map(d => Object.assign({ uid: d.id }, d.data()));
    },
    /* crea la cuenta con una segunda conexión para no cerrar la sesión de quien la crea */
    async crearCuenta(usuario, clave, rol) {
      const otra = initializeApp(config, 'alta-' + Date.now());
      try {
        const a2 = initializeAuth(otra, { persistence: inMemoryPersistence });
        const cred = await createUserWithEmailAndPassword(a2, correo(usuario), clave);
        await setDoc(doc(db, 'usuarios', cred.user.uid), { usuario, rol, creado: Date.now() });
        await signOut(a2);
      } finally { await deleteApp(otra); }
    },
    quitarAcceso(uid, antes) { return setDoc(doc(db, 'usuarios', uid), { rol: '', antes: antes || '' }, { merge: true }); },
    darAcceso(uid, rol) { return setDoc(doc(db, 'usuarios', uid), { rol }, { merge: true }); }
  };
}
