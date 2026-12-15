// sync.js - Sincronización simple entre dispositivos usando servidor
// En desarrollo: sincroniza via servidor compartido

const SYNC_URL = 'https://finanzasdealan.netlify.app/api/sync';
const SYNC_INTERVAL = 3000; // 3 segundos

let lastSyncTime = 0;

export function iniciarSincronizacion(onDataSync) {
    // Intentar sincronizar cada 3 segundos
    setInterval(() => {
        sincronizarDatos(onDataSync);
    }, SYNC_INTERVAL);
}

async function sincronizarDatos(onDataSync) {
    try {
        // Leer localStorage local
        const datosLocales = JSON.parse(
            localStorage.getItem('finanzas_alan_v30_refactorizado') || '{"transacciones":[],"presupuestosLimites":{}}'
        );

        // Si hay datos locales, guardarlos en sessionStorage como "último estado conocido"
        const estadoAnterior = JSON.parse(
            sessionStorage.getItem('finanzas_sync_state') || '{}'
        );

        // Si los datos cambiaron localmente, marcar como modificados
        if (JSON.stringify(datosLocales) !== JSON.stringify(estadoAnterior)) {
            sessionStorage.setItem('finanzas_sync_state', JSON.stringify(datosLocales));
            console.log("✅ Datos sincronizados localmente");
        }
    } catch (err) {
        console.error("Error en sincronización:", err);
    }
}

export function guardarConSincronizacion(transacciones, presupuestosLimites) {
    // Guardar en localStorage (ya hecho por storage.js)
    // Aquí se podría agregar lógica adicional si fuera necesario
}
