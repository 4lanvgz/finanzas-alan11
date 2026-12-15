// calculations.js - Lógica de cálculos y análisis financiero

export function detectarSubcategoria(transaccion) {
    if (transaccion.subcategoriaManual) return transaccion.subcategoriaManual;
    if (transaccion.tipo === 'Ingreso') {
        if (transaccion.categoria === 'Sueldo') return '💼 Sueldo';
        if (transaccion.categoria === 'Prestamos') return '🤝 Cobro Préstamos';
        return '📈 Reintegros / Extras';
    }
    const conceptoStr = (transaccion.concepto || "").toLowerCase();
    const catStr = transaccion.categoria;

    if (catStr === 'Ahorro' || catStr === '💰 Inversión / Ahorro') return '💰 Inversión / Ahorro';
    if (catStr === 'Deudas' || catStr === '💳 Cuotas Fijas') return '💳 Cuotas Fijas';

    if (conceptoStr.includes('salida') || conceptoStr.includes('resto') || conceptoStr.includes('bar') || conceptoStr.includes('amigos') || conceptoStr.includes('cena') || conceptoStr.includes('cerveza') || conceptoStr.includes('pizza') || conceptoStr.includes('bachatera')) return '🍕 Salidas / Amigos';
    if (conceptoStr.includes('comidaluis') || conceptoStr.includes('luis')) return '🥩 Comida Luis';
    if (conceptoStr.includes('familia') || conceptoStr.includes('pierre') || conceptoStr.includes('carlos') || conceptoStr.includes('padre')) return '👪 Familia';
    if (conceptoStr.includes('uber') || conceptoStr.includes('sube') || conceptoStr.includes('didi') || conceptoStr.includes('fonobus') || conceptoStr.includes('transporte')) return '🚌 Transporte / Sube';
    if (conceptoStr.includes('netflix') || conceptoStr.includes('spotify') || conceptoStr.includes('meli+') || conceptoStr.includes('osde') || conceptoStr.includes('luz') || conceptoStr.includes('tv')) return '📱 Suscripciones / Luz';

    return '💸 Gastos Varios';
}

export function calcularSaldosHistoricos(transacciones, mesDestino) {
    const mesesOrdenados = Array.from(new Set(transacciones.map(t => t.fecha.substring(0, 7)))).sort();
    let saldoAcumulado = 0, saldoAnteriorAlDestino = 0;
    let pozoAhorro = 3000000;

    for (let m of mesesOrdenados) {
        if (m === "2026-07") {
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
                if (m > "2026-07") {
                    if (t.tipo === 'Egreso' && (t.categoria === 'Ahorro' || t.categoria === '💰 Inversión / Ahorro')) {
                        pozoAhorro += t.monto;
                    }
                    if (t.tipo === 'Ingreso' && t.categoria === 'Desahorro') {
                        pozoAhorro -= t.monto;
                    }
                }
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
