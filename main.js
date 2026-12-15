// main.js - Orquestación principal
// v30.2 - Refactorizado con estado centralizado + Firebase

import { backupData, opcionesMacro, defaultPresupuestos } from './data.js';
import {
    calcularSaldosHistoricos,
    agruparTransaccionesPorSubcategoria,
    extraerDeudasContador,
    calcularTotalesMes
} from './calculations.js';
import {
    cargarTransacciones,
    cargarPresupuestos,
    guardarDatos
} from './storage.js';
import {
    formatCurrency,
    navegar,
    actualizarOpcionesMacro,
    actualizarSelectorMeses,
    pintarValoresPresupuestosInputs,
    renderizarTransaccion,
    renderizarGrafico,
    renderizarDesglose,
    actualizarKPIs,
    actualizarSaldos,
    actualizarForecast
} from './ui.js';
import { inicializarFirebase, guardarEnFirebase } from './init-firebase.js';

// Registrar plugin de Chart
if (window.Chart) {
    Chart.register(window.ChartDataLabels);
}

// Estado centralizado de la aplicación
const appState = {
    transacciones: cargarTransacciones(backupData),
    presupuestosLimites: cargarPresupuestos(defaultPresupuestos),
    filtroDeudaEstadoActivo: 'activos',
    mesSeleccionado: '2026-07',
    dom: {
        form: null,
        filtroMes: null,
        inpTipo: null,
        inpCategoria: null,
        inpSubcategoria: null,
        inpFecha: null,
        lblSaldo: null,
        lblSaldoAnterior: null,
        lblIngresos: null,
        lblEgresos: null,
        listTransactions: null,
        containerCategorias: null,
        containerCuotas: null,
        lblDeudaRemanenteTotal: null,
        lblAhorroAcumuladoTotal: null
    }
};

// ============================================
// FUNCIONES DE LÓGICA DE NEGOCIO
// ============================================

function recolectarDatosMes(mesSeleccionado) {
    const pool = calcularSaldosHistoricos(appState.transacciones, mesSeleccionado);
    const { ingresosMes, egresosMes, ahorroEfectivoMes } = calcularTotalesMes(appState.transacciones, mesSeleccionado);
    const egresosPorSubcat = agruparTransaccionesPorSubcategoria(appState.transacciones, mesSeleccionado);
    const deudasContador = extraerDeudasContador(appState.transacciones, mesSeleccionado);

    let totalDeudaViva = 0;
    Object.values(deudasContador).forEach(d => {
        const rest = Math.max(d.totales - d.pagas, 0);
        totalDeudaViva += rest * d.costo;
    });

    return { pool, ingresosMes, egresosMes, ahorroEfectivoMes, egresosPorSubcat, deudasContador, totalDeudaViva };
}

function calcularValoresFinales(pool, ingresosMes, egresosMes, egresosPorSubcat, deudasContador) {
    const realMesAnterior = pool.anterior;
    const realIngresos = ingresosMes;
    const realEgresos = egresosMes;
    const realDisponible = realMesAnterior + realIngresos - realEgresos;

    const costosCuotasFijas = egresosPorSubcat['💳 Cuotas Fijas'] || 0;
    const costosServicios = egresosPorSubcat['📱 Suscripciones / Luz'] || 0;
    const sumaTopesPlanificados = Object.values(appState.presupuestosLimites).reduce((acc, v) => acc + (parseFloat(v) || 0), 0);
    const realCapacidadAhorro = realIngresos - costosCuotasFijas - costosServicios - sumaTopesPlanificados;

    let totalDeudaViva = 0;
    Object.values(deudasContador).forEach(d => {
        const rest = Math.max(d.totales - d.pagas, 0);
        totalDeudaViva += rest * d.costo;
    });

    return { realMesAnterior, realIngresos, realEgresos, realDisponible, realCapacidadAhorro, totalDeudaViva };
}

// ============================================
// FUNCIONES DE RENDERIZACIÓN
// ============================================

function renderizarTransacciones(mesSeleccionado) {
    if (appState.dom.listTransactions) appState.dom.listTransactions.innerHTML = '';
    appState.transacciones.forEach(t => {
        if (t.fecha.substring(0, 7) !== mesSeleccionado) return;
        if (appState.dom.listTransactions) renderizarTransaccion(t, appState.dom.listTransactions);
    });
}

function verificarAlertasPresupuesto(egresosPorSubcat, realEgresos) {
    const alertas = [];
    Object.entries(egresosPorSubcat).forEach(([subcategoria, monto]) => {
        const topeMax = appState.presupuestosLimites[subcategoria];
        if (topeMax) {
            const proporcion = monto / topeMax;
            if (proporcion >= 1.1) {
                alertas.push(`⚠️ "${subcategoria}" excedió su presupuesto en ${((proporcion - 1) * 100).toFixed(0)}%`);
            } else if (proporcion >= 0.9 && proporcion < 1.1) {
                alertas.push(`⏰ "${subcategoria}" está al ${(proporcion * 100).toFixed(0)}% de su presupuesto`);
            }
        }
    });

    if (alertas.length > 0) {
        mostrarAlertas(alertas);
    }
}

function mostrarAlertas(alertas) {
    const contenedor = document.getElementById('alertas-container');
    if (!contenedor) return;

    contenedor.innerHTML = '';
    alertas.forEach(alerta => {
        const div = document.createElement('div');
        div.className = 'p-3 mb-2 rounded-lg bg-amber-500/10 border border-amber-500/50 text-amber-400 text-xs';
        div.textContent = alerta;
        contenedor.appendChild(div);
    });
}

function renderizarDashboard(pool, realMesAnterior, realDisponible, realIngresos, realEgresos, realCapacidadAhorro, ahorroEfectivoMes, egresosPorSubcat, deudasContador) {
    if (appState.dom.lblAhorroAcumuladoTotal) appState.dom.lblAhorroAcumuladoTotal.textContent = formatCurrency(pool.ahorroTotalGlobal);

    actualizarSaldos(appState.dom.lblSaldoAnterior, appState.dom.lblSaldo, appState.dom.lblIngresos, appState.dom.lblEgresos, appState.dom.lblAhorroAcumuladoTotal, realMesAnterior, realDisponible, realIngresos, realEgresos, pool.ahorroTotalGlobal);
    actualizarForecast(document.getElementById('lbl-forecast-ahorro'), document.getElementById('lbl-forecast-cierre'), realCapacidadAhorro, realDisponible);
    renderizarDesglose(egresosPorSubcat, deudasContador, realEgresos, appState.presupuestosLimites, appState.filtroDeudaEstadoActivo, appState.transacciones, appState.mesSeleccionado);
    actualizarKPIs(ahorroEfectivoMes, realIngresos, Object.values(deudasContador).reduce((sum, d) => sum + Math.max(d.totales - d.pagas, 0) * d.costo, 0));

    // Verificar y mostrar alertas de presupuesto
    verificarAlertasPresupuesto(egresosPorSubcat, realEgresos);

    if (document.getElementById('wrapper-dashboard-view') && !document.getElementById('wrapper-dashboard-view').classList.contains('hidden') && Object.keys(egresosPorSubcat).length > 0) {
        renderizarGrafico(egresosPorSubcat);
    }
}

// ============================================
// ORQUESTACIÓN PRINCIPAL
// ============================================

function ejecutarCalculos() {
    appState.mesSeleccionado = appState.dom.filtroMes?.value || "2026-07";

    const { pool, ingresosMes, egresosMes, ahorroEfectivoMes, egresosPorSubcat, deudasContador } = recolectarDatosMes(appState.mesSeleccionado);
    renderizarTransacciones(appState.mesSeleccionado);

    const { realMesAnterior, realIngresos, realEgresos, realDisponible, realCapacidadAhorro, totalDeudaViva } = calcularValoresFinales(pool, ingresosMes, egresosMes, egresosPorSubcat, deudasContador);
    renderizarDashboard(pool, realMesAnterior, realDisponible, realIngresos, realEgresos, realCapacidadAhorro, ahorroEfectivoMes, egresosPorSubcat, deudasContador);
}

function guardarPresupuestosLimites() {
    appState.presupuestosLimites['🍕 Salidas / Amigos'] = parseFloat(document.getElementById('limit-salidas').value) || 0;
    appState.presupuestosLimites['👪 Familia'] = parseFloat(document.getElementById('limit-familia').value) || 0;
    appState.presupuestosLimites['🥩 Comida Luis'] = parseFloat(document.getElementById('limit-comidaluis').value) || 0;
    appState.presupuestosLimites['💰 Inversión / Ahorro'] = parseFloat(document.getElementById('limit-ahorro').value) || 0;

    guardarDatos(appState.transacciones, appState.presupuestosLimites);
    guardarEnFirebase(appState.transacciones, appState.presupuestosLimites);
    alert("¡Límites presupuestarios guardados con éxito!");
    ejecutarCalculos();
}

function cambiarFiltroDeudaEstado(estado) {
    appState.filtroDeudaEstadoActivo = estado;
    document.getElementById('btn-filtro-deuda-activos').className = (estado === 'activos') ? "px-2.5 py-1 text-[10px] font-bold uppercase rounded-md bg-blue-600 text-white shadow" : "px-2.5 py-1 text-[10px] font-bold uppercase rounded-md text-slate-500 hover:text-slate-300";
    document.getElementById('btn-filtro-deuda-cerrados').className = (estado === 'cerrados') ? "px-2.5 py-1 text-[10px] font-bold uppercase rounded-md bg-blue-600 text-white shadow" : "px-2.5 py-1 text-[10px] font-bold uppercase rounded-md text-slate-500 hover:text-slate-300";
    ejecutarCalculos();
}

function exportarCSV() {
    const mesSeleccionado = appState.mesSeleccionado;
    const transaccionesMes = appState.transacciones.filter(t => t.fecha.substring(0, 7) === mesSeleccionado);

    if (transaccionesMes.length === 0) {
        alert('No hay transacciones para exportar en este mes');
        return;
    }

    // Encabezados CSV
    const headers = ['Fecha', 'Tipo', 'Concepto', 'Categoría', 'Monto'];
    const rows = transaccionesMes.map(t => [
        t.fecha,
        t.tipo,
        t.concepto,
        t.categoria,
        t.monto
    ]);

    // Crear contenido CSV
    let csv = headers.join(',') + '\n';
    rows.forEach(row => {
        csv += row.map(cell => `"${cell}"`).join(',') + '\n';
    });

    // Descargar
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `finanzas-${mesSeleccionado}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function duplicarTransaccionRecurrente(transaccionId) {
    const original = appState.transacciones.find(t => t.id === transaccionId);
    if (!original) return;

    // Crear 3 duplicados para los próximos 3 meses
    const fecha = new Date(original.fecha);
    for (let i = 1; i <= 3; i++) {
        fecha.setMonth(fecha.getMonth() + 1);
        const mesProximo = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;

        appState.transacciones.push({
            id: `recurrente_${original.id}_${i}`,
            fecha: mesProximo,
            tipo: original.tipo,
            categoria: original.categoria,
            subcategoriaManual: original.subcategoriaManual,
            concepto: original.concepto,
            monto: original.monto,
            esRecurrente: true
        });
    }

    guardarDatos(appState.transacciones, appState.presupuestosLimites);
    guardarEnFirebase(appState.transacciones, appState.presupuestosLimites);
    actualizarSelectorMeses(appState.transacciones, appState.dom.filtroMes);
    ejecutarCalculos();
    alert(`✅ Duplicada "${original.concepto}" para los próximos 3 meses`);
}

function limpiarCacheYRecargar() {
    if (!confirm('¿Estás seguro? Esto borrará toda la caché y recargará los datos.')) return;

    // Limpiar localStorage
    localStorage.clear();
    sessionStorage.clear();

    // Limpiar IndexedDB (Firebase)
    if (window.indexedDB) {
        window.indexedDB.databases().then((dbs) => {
            dbs.forEach(db => window.indexedDB.deleteDatabase(db.name));
        }).catch(() => {});
    }

    console.log("🧹 Caché limpiado");
    alert("✅ Caché limpiado. Recargando...");
    location.reload();
}

// Exponer funciones globales para HTML
window.ejecutarCalculos = ejecutarCalculos;
window.navegar = navegar;
window.cambiarFiltroDeudaEstado = cambiarFiltroDeudaEstado;
window.guardarPresupuestosLimites = guardarPresupuestosLimites;
window.exportarCSV = exportarCSV;
window.duplicarTransaccionRecurrente = duplicarTransaccionRecurrente;
window.limpiarCacheYRecargar = limpiarCacheYRecargar;

window.onload = () => {
    // Inicializar referencias DOM
    appState.dom.form = document.getElementById('finance-form');
    appState.dom.filtroMes = document.getElementById('select-mes-filtro');
    appState.dom.inpTipo = document.getElementById('inp-tipo');
    appState.dom.inpCategoria = document.getElementById('inp-categoria');
    appState.dom.inpSubcategoria = document.getElementById('inp-subcategoria');
    appState.dom.inpFecha = document.getElementById('inp-fecha');
    appState.dom.lblSaldo = document.getElementById('lbl-saldo');
    appState.dom.lblSaldoAnterior = document.getElementById('lbl-saldo-anterior');
    appState.dom.lblIngresos = document.getElementById('lbl-ingresos');
    appState.dom.lblEgresos = document.getElementById('lbl-egresos');
    appState.dom.listTransactions = document.getElementById('transactions-list');
    appState.dom.containerCategorias = document.getElementById('categoria-porcentajes-container');
    appState.dom.containerCuotas = document.getElementById('cuotas-totales-container');
    appState.dom.lblDeudaRemanenteTotal = document.getElementById('lbl-deuda-remanente-total');
    appState.dom.lblAhorroAcumuladoTotal = document.getElementById('lbl-ahorro-acumulado-total');

    // Event listeners
    if (appState.dom.filtroMes) appState.dom.filtroMes.addEventListener('change', ejecutarCalculos);
    if (appState.dom.inpTipo) appState.dom.inpTipo.addEventListener('change', () => actualizarOpcionesMacro(appState.dom.inpTipo, appState.dom.inpCategoria));

    if (appState.dom.form) {
        appState.dom.form.addEventListener('submit', (e) => {
            e.preventDefault();

            const concepto = document.getElementById('inp-concepto').value.trim();
            const monto = parseFloat(document.getElementById('inp-monto').value);

            if (!concepto) {
                alert('⚠️ El concepto no puede estar vacío');
                return;
            }
            if (isNaN(monto) || monto <= 0) {
                alert('⚠️ El monto debe ser un número mayor a 0');
                return;
            }

            appState.transacciones.push({
                id: "id_" + Date.now(),
                fecha: appState.dom.inpFecha.value,
                tipo: appState.dom.inpTipo.value,
                categoria: appState.dom.inpCategoria.value,
                subcategoriaManual: appState.dom.inpSubcategoria.value || null,
                concepto: concepto,
                monto: monto
            });
            guardarDatos(appState.transacciones, appState.presupuestosLimites);
            guardarEnFirebase(appState.transacciones, appState.presupuestosLimites);
            actualizarSelectorMeses(appState.transacciones, appState.dom.filtroMes);
            ejecutarCalculos();
            appState.dom.form.reset();
            if (appState.dom.inpFecha) appState.dom.inpFecha.value = new Date().toISOString().split('T')[0];
            actualizarOpcionesMacro(appState.dom.inpTipo, appState.dom.inpCategoria);
        });
    }

    // Inicializar Firebase para sincronización en vivo
    inicializarFirebase((transaccionesNube, presupuestosNube) => {
        appState.transacciones = transaccionesNube;
        appState.presupuestosLimites = presupuestosNube;
        guardarDatos(appState.transacciones, appState.presupuestosLimites);
        actualizarSelectorMeses(appState.transacciones, appState.dom.filtroMes);
        ejecutarCalculos();
        console.log("🔄 UI actualizada con datos de Firestore");
    });

    // Inicializar UI
    actualizarOpcionesMacro(appState.dom.inpTipo, appState.dom.inpCategoria);
    actualizarSelectorMeses(appState.transacciones, appState.dom.filtroMes);
    pintarValoresPresupuestosInputs(appState.presupuestosLimites);

    if (appState.dom.filtroMes) {
        const hoy = new Date();
        const mesHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
        const opcionesDisponibles = Array.from(appState.dom.filtroMes.options).map(o => o.value);
        if (opcionesDisponibles.includes(mesHoy)) {
            appState.dom.filtroMes.value = mesHoy;
        } else if (opcionesDisponibles.length > 0) {
            appState.dom.filtroMes.value = opcionesDisponibles[0];
        }
    }

    if (appState.dom.inpFecha) appState.dom.inpFecha.value = new Date().toISOString().split('T')[0];

    ejecutarCalculos();
    navegar('registro');
};
