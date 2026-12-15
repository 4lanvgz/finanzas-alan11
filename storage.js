// storage.js - Persistencia en localStorage

const STORAGE_KEY_TRANSACCIONES = 'finanzas_alan_v30_refactorizado';
const STORAGE_KEY_PRESUPUESTOS = 'finanzas_alan_presupuestos_v30';

export function cargarTransacciones(datosDefecto) {
    try {
        // Intentar leer de la key anterior primero (compatibilidad)
        let datos = JSON.parse(localStorage.getItem(STORAGE_KEY_TRANSACCIONES));

        // Si no hay datos, intentar leer de key antigua de respaldo
        if (!datos || datos.length === 0) {
            datos = JSON.parse(localStorage.getItem('finanzas_alan_v30_final')) || [];
        }

        return datos && datos.length > 0 ? datos : datosDefecto;
    } catch (error) {
        console.error('Error cargando transacciones de localStorage:', error);
        return datosDefecto;
    }
}

export function cargarPresupuestos(datosDefecto) {
    try {
        const datos = JSON.parse(localStorage.getItem(STORAGE_KEY_PRESUPUESTOS));
        return datos || datosDefecto;
    } catch (error) {
        console.error('Error cargando presupuestos de localStorage:', error);
        return datosDefecto;
    }
}

export function guardarTransacciones(transacciones) {
    try {
        localStorage.setItem(STORAGE_KEY_TRANSACCIONES, JSON.stringify(transacciones));
    } catch (error) {
        console.error('Error guardando transacciones en localStorage:', error);
        alert('⚠️ No se pudo guardar los datos. Verifica el espacio disponible.');
    }
}

export function guardarPresupuestos(presupuestos) {
    try {
        localStorage.setItem(STORAGE_KEY_PRESUPUESTOS, JSON.stringify(presupuestos));
    } catch (error) {
        console.error('Error guardando presupuestos en localStorage:', error);
        alert('⚠️ No se pudo guardar los presupuestos. Verifica el espacio disponible.');
    }
}

export function guardarDatos(transacciones, presupuestos) {
    guardarTransacciones(transacciones);
    guardarPresupuestos(presupuestos);
}
