// storage.js - Persistencia en localStorage

const STORAGE_KEY_TRANSACCIONES = 'finanzas_alan_v30_final';
const STORAGE_KEY_PRESUPUESTOS = 'finanzas_alan_presupuestos_v30';

export function cargarTransacciones(datosDefecto) {
    const datos = JSON.parse(localStorage.getItem(STORAGE_KEY_TRANSACCIONES)) || [];
    return datos.length > 0 ? datos : datosDefecto;
}

export function cargarPresupuestos(datosDefecto) {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_PRESUPUESTOS)) || datosDefecto;
}

export function guardarTransacciones(transacciones) {
    localStorage.setItem(STORAGE_KEY_TRANSACCIONES, JSON.stringify(transacciones));
}

export function guardarPresupuestos(presupuestos) {
    localStorage.setItem(STORAGE_KEY_PRESUPUESTOS, JSON.stringify(presupuestos));
}

export function guardarDatos(transacciones, presupuestos) {
    guardarTransacciones(transacciones);
    guardarPresupuestos(presupuestos);
}
