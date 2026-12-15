// calculations.js - Lógica de cálculos y análisis financiero

import { SALDO_AHORRO_INICIAL, MES_LIMPIEZA_BILLETERA, MES_VACIADO_AHORRO, subcategoriasDisponibles } from './data.js';

export function detectarSubcategoria(transaccion) {
    if (transaccion.subcategoriaManual) return transaccion.subcategoriaManual;

    const { salidas, familia, comida, ahorro, suscripciones, transporte, cuotas, gastos, sueldo, cobros, extras } = subcategoriasDisponibles;
    const conceptoStr = (transaccion.concepto || "").toLowerCase();
    const catStr = transaccion.categoria;

    // Ingresos
    if (transaccion.tipo === 'Ingreso') {
        if (catStr === 'Sueldo') return sueldo;
        if (catStr === 'Prestamos') return cobros;
        return extras;
    }

    // Egresos - por categoría general
    if (catStr === 'Ahorro' || catStr === ahorro) return ahorro;
    if (catStr === 'Deudas' || catStr === cuotas) return cuotas;

    // Egresos - por concepto
    const palabrasclaveSalidas = ['salida', 'resto', 'bar', 'amigos', 'cena', 'cerveza', 'pizza', 'bachatera'];
    if (palabrasclaveSalidas.some(p => conceptoStr.includes(p))) return salidas;

    if (conceptoStr.includes('comidaluis') || conceptoStr.includes('luis')) return comida;
    if (['familia', 'pierre', 'carlos', 'padre'].some(p => conceptoStr.includes(p))) return familia;
    if (['uber', 'sube', 'didi', 'fonobus', 'transporte'].some(p => conceptoStr.includes(p))) return transporte;
    if (['netflix', 'spotify', 'meli+', 'osde', 'luz', 'tv'].some(p => conceptoStr.includes(p))) return suscripciones;

    return gastos;
}

export function calcularSaldosHistoricos(transacciones, mesDestino) {
    const mesesOrdenados = Array.from(new Set(transacciones.map(t => t.fecha.substring(0, 7)))).sort();
    let saldoAcumulado = 0, saldoAnteriorAlDestino = 0;
    let pozoAhorro = SALDO_AHORRO_INICIAL;

    for (let m of mesesOrdenados) {
        if (m === MES_LIMPIEZA_BILLETERA) {
            saldoAcumulado = 0;
        }
        if (m === mesDestino) {
            saldoAnteriorAlDestino = saldoAcumulado;
        }

        transacciones.forEach(t => {
            if (t.fecha.substring(0, 7) === m) {
                if (t.tipo === 'Ingreso') {
                    saldoAcumulado += t.monto;
                } else {
                    saldoAcumulado -= t.monto;
                }
                if (m > MES_LIMPIEZA_BILLETERA) {
                    if (t.tipo === 'Egreso' && (t.categoria === 'Ahorro' || t.categoria === '💰 Inversión / Ahorro')) {
                        pozoAhorro += t.monto;
                    }
                    if (t.tipo === 'Ingreso' && t.categoria === 'Desahorro') {
                        pozoAhorro -= t.monto;
                    }
                }
                if (m === MES_VACIADO_AHORRO) pozoAhorro = 0;
            }
        });
    }
    return { anterior: saldoAnteriorAlDestino, ahorroTotalGlobal: pozoAhorro };
}

export function agruparTransaccionesPorSubcategoria(transacciones, mesSeleccionado) {
    const egresosPorSubcat = {};
    transacciones.forEach(t => {
        if (t.fecha.substring(0, 7) !== mesSeleccionado || t.tipo !== 'Egreso') return;
        const subCat = detectarSubcategoria(t);
        egresosPorSubcat[subCat] = (egresosPorSubcat[subCat] || 0) + t.monto;
    });
    return egresosPorSubcat;
}

export function extraerDeudasContador(transacciones, mesSeleccionado) {
    const deudasContador = {};
    const regexCuota = /^(.*?)\s+(\d+)\s*[\/|-]\s*(\d+)/i;

    transacciones.forEach(t => {
        const tMes = t.fecha.substring(0, 7);
        const match = t.concepto.match(regexCuota);

        if (t.tipo === 'Egreso' && (t.categoria === 'Deudas' || t.categoria === '💳 Cuotas Fijas' || match)) {
            if (match) {
                const nombreLimpio = match[1].trim();
                const cuotaActual = parseInt(match[2]);
                const cuotaTotal = parseInt(match[3]);
                const key = nombreLimpio.toLowerCase().replace(/\s+/g, '');

                if (!deudasContador[key]) {
                    deudasContador[key] = { nombre: nombreLimpio, pagas: 0, totales: cuotaTotal, costo: t.monto };
                }
                if (tMes <= mesSeleccionado) {
                    deudasContador[key].pagas = Math.max(deudasContador[key].pagas, cuotaActual);
                }
            }
        }
    });

    return deudasContador;
}

export function calcularTotalesMes(transacciones, mesSeleccionado) {
    let ingresosMes = 0, egresosMes = 0, ahorroEfectivoMes = 0;

    transacciones.forEach(t => {
        if (t.fecha.substring(0, 7) !== mesSeleccionado) return;

        if (t.tipo === 'Ingreso') {
            ingresosMes += t.monto;
        } else {
            egresosMes += t.monto;
            if (t.categoria === 'Ahorro' || t.categoria === '💰 Inversión / Ahorro' || detectarSubcategoria(t) === '💰 Inversión / Ahorro') {
                ahorroEfectivoMes += t.monto;
            }
        }
    });

    return { ingresosMes, egresosMes, ahorroEfectivoMes };
}
