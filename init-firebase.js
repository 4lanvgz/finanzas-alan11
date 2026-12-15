// init-firebase.js - Sincronización en la nube con Firestore

const firebaseConfig = {
    apiKey: "AIzaSyDJnh80H5v5bk4UL2MFtBbwB6rs4mJ1NG8",
    authDomain: "finanzas-b6f1b.firebaseapp.com",
    projectId: "finanzas-b6f1b",
    storageBucket: "finanzas-b6f1b.firebasestorage.app",
    messagingSenderId: "133952268876",
    appId: "1:133952268876:web:52b2e22127955d651522e9",
    measurementId: "G-515KJ7612G"
};

const DOC_ID = "alan-fin-8k2j9x";

let db = null;
let docRef = null;
let firebaseListo = false;
let cargaInicialRecibida = false;

export function setEstadoSync(estado) {
    const dot = document.getElementById('sync-indicator');
    const label = document.getElementById('sync-label');
    if (!dot) return;

    const estilos = {
        ok: 'w-3.5 h-3.5 rounded-full bg-emerald-400 shadow-sm',
        sincronizando: 'w-3.5 h-3.5 rounded-full bg-amber-400 shadow-sm animate-pulse',
        error: 'w-3.5 h-3.5 rounded-full bg-rose-400 shadow-sm',
        offline: 'w-3.5 h-3.5 rounded-full bg-slate-500 shadow-sm'
    };

    const textos = {
        ok: '✓ Sync',
        sincronizando: '⟳ Sync',
        error: '✗ Error',
        offline: 'Offline'
    };

    dot.className = estilos[estado] || estilos.offline;
    dot.title = {
        ok: 'Sincronizado con la nube',
        sincronizando: 'Sincronizando...',
        error: 'Error de sincronización',
        offline: 'Modo offline (localStorage)'
    }[estado] || '';

    if (label) {
        label.textContent = textos[estado] || 'Offline';
    }
}

export function inicializarFirebase(onDataSync) {
    // Esperar a que Firebase esté disponible globalmente
    let intentos = 0;
    const maxIntentos = 300; // 150 segundos máximo

    const iniciar = () => {
        if (window.firebase && window.firebase.firestore) {
            try {
                // Verificar si Firebase ya está inicializado
                if (!firebase.apps.length) {
                    firebase.initializeApp(firebaseConfig);
                    console.log("✅ Firebase SDK detectado, inicializando...");
                } else {
                    console.log("Firebase ya estaba inicializado");
                }

                db = firebase.firestore();

                // Intentar habilitar persistencia (opcional, no es crítico)
                try {
                    if (db.enablePersistence) {
                        db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
                            console.warn('Persistencia offline no disponible');
                        });
                    }
                } catch (e) {
                    console.warn('Persistencia offline: ' + e.message);
                }

                docRef = db.collection('finanzas_alan').doc(DOC_ID);
                firebaseListo = true;
                setEstadoSync('sincronizando');
                console.log("✅ Firebase inicializado. Escuchando cambios...");
                escucharCambiosEnNube(onDataSync);
            } catch (err) {
                console.error("❌ Error inicializando Firebase:", err);
                setEstadoSync('error');
            }
        } else if (intentos < maxIntentos) {
            intentos++;
            console.log(`⏳ Esperando Firebase SDK... (${intentos}/${maxIntentos})`);
            setTimeout(iniciar, 500);
        } else {
            console.warn("⚠️ Firebase timeout. Modo offline (localStorage).");
            setEstadoSync('offline');
        }
    };

    iniciar();
}

function escucharCambiosEnNube(onDataSync) {
    if (!docRef) return;

    // Cargar datos inmediatamente
    docRef.get().then((snap) => {
        if (snap.exists) {
            const data = snap.data();
            const transacciones = Array.isArray(data.transacciones) ? data.transacciones : [];
            const presupuestosLimites = data.presupuestosLimites || {};

            console.log(`📥 Datos cargados de Firestore: ${transacciones.length} transacciones`);
            if (onDataSync) {
                onDataSync(transacciones, presupuestosLimites);
            }
        }
        cargaInicialRecibida = true;
    }).catch((err) => {
        console.error("❌ Error en carga inicial de Firestore:", err);
        cargaInicialRecibida = true;
    });

    // Escuchar cambios en tiempo real
    docRef.onSnapshot((snap) => {
        if (snap.exists) {
            const data = snap.data();
            const transacciones = Array.isArray(data.transacciones) ? data.transacciones : [];
            const presupuestosLimites = data.presupuestosLimites || {};

            if (onDataSync) {
                console.log(`🔄 Datos sincronizados en vivo: ${transacciones.length} transacciones`);
                onDataSync(transacciones, presupuestosLimites);
            }
            setEstadoSync('ok');
        }
    }, (error) => {
        console.error("❌ Error en listener de Firestore:", error);
        setEstadoSync('error');
    });
}

export function guardarEnFirebase(transacciones, presupuestosLimites) {
    if (!firebaseListo || !docRef) {
        console.log("💾 Firebase no listo, solo localStorage");
        return;
    }

    setEstadoSync('sincronizando');

    docRef.set({
        transacciones: transacciones,
        presupuestosLimites: presupuestosLimites,
        actualizadoEn: firebase.firestore.FieldValue.serverTimestamp()
    }).then(() => {
        console.log("☁️ Datos guardados en Firestore");
        setEstadoSync('ok');
    }).catch((err) => {
        console.error("❌ Error guardando en Firestore:", err);
        setEstadoSync('error');
    });
}
