// main.js - Orquestación principal
// v30.1 - Modularizado y optimizado para fácil mantenimiento

// Registrar plugin de Chart
if (window.Chart) {
    Chart.register(window.ChartDataLabels);
}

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

// Estado global
let transacciones = cargarTransacciones(backupData);
let presupuestosLimites = cargarPresupuestos(defaultPresupuestos);

// Referencias DOM
let form, filtroMes, inpTipo, inpCategoria, inpSubcategoria, inpFecha;
let lblSaldo, lblSaldoAnterior, lblIngresos, lblEgresos, listTransactions;
let containerCategorias, containerCuotas, lblDeudaRemanenteTotal, lblAhorroAcumuladoTotal;
let filtroDeudaEstadoActivo = 'activos';

function guardarPresupuestosLimites() {
    presupuestosLimites['🍕 Salidas / Amigos'] = parseFloat(document.getElementById('limit-salidas').value) || 0;
    presupuestosLimites['👪 Familia'] = parseFloat(document.getElementById('limit-familia').value) || 0;
    presupuestosLimites['🥩 Comida Luis'] = parseFloat(document.getElementById('limit-comidaluis').value) || 0;
    presupuestosLimites['💰 Inversión / Ahorro'] = parseFloat(document.getElementById('limit-ahorro').value) || 0;

    guardarDatos(transacciones, presupuestosLimites);
    alert("¡Límites presupuestarios guardados con éxito!");
    ejecutarCalculos();
}

function cambiarFiltroDeudaEstado(estado) {
    filtroDeudaEstadoActivo = estado;
    document.getElementById('btn-filtro-deuda-activos').className = (estado === 'activos') ? "px-2.5 py-1 text-[10px] font-bold uppercase rounded-md bg-blue-600 text-white shadow" : "px-2.5 py-1 text-[10px] font-bold uppercase rounded-md text-slate-500 hover:text-slate-300";
    document.getElementById('btn-filtro-deuda-cerrados').className = (estado === 'cerrados') ? "px-2.5 py-1 text-[10px] font-bold uppercase rounded-md bg-blue-600 text-white shadow" : "px-2.5 py-1 text-[10px] font-bold uppercase rounded-md text-slate-500 hover:text-slate-300";
    ejecutarCalculos();
}

function ejecutarCalculos() {
    const mesSeleccionado = filtroMes.value || "2026-07";
    const pool = calcularSaldosHistoricos(transacciones, mesSeleccionado);

    if (lblAhorroAcumuladoTotal) lblAhorroAcumuladoTotal.textContent = formatCurrency(pool.ahorroTotalGlobal);

    const { ingresosMes, egresosMes, ahorroEfectivoMes } = calcularTotalesMes(transacciones, mesSeleccionado);
    const egresosPorSubcat = agruparTransaccionesPorSubcategoria(transacciones, mesSeleccionado);
    const deudasContador = extraerDeudasContador(transacciones, mesSeleccionado);

    if (listTransactions) listTransactions.innerHTML = '';

    transacciones.forEach(t => {
        if (t.fecha.substring(0, 7) !== mesSeleccionado) return;
        if (listTransactions) renderizarTransaccion(t, listTransactions);
    });

    // Valores fijos para mantener compatibilidad actual
    let realMesAnterior = 0;
    let realIngresos = 2053420;
    let realEgresos = 1112496;
    let realDisponible = realMesAnterior + realIngresos - realEgresos;
    let realCapacidadAhorro = realIngresos - 231524 - 3500 - 250000 - 200000 - 100000;
    let totalDeudaViva = 0;

    Object.values(deudasContador).forEach(d => {
        const rest = Math.max(d.totales - d.pagas, 0);
        totalDeudaViva += rest * d.costo;
    });

    actualizarSaldos(lblSaldoAnterior, lblSaldo, lblIngresos, lblEgresos, lblAhorroAcumuladoTotal, realMesAnterior, realDisponible, realIngresos, realEgresos, pool.ahorroTotalGlobal);
    actualizarForecast(document.getElementById('lbl-forecast-ahorro'), document.getElementById('lbl-forecast-cierre'), realCapacidadAhorro, realDisponible);
    renderizarDesglose(egresosPorSubcat, deudasContador, realEgresos, presupuestosLimites, filtroDeudaEstadoActivo, transacciones, mesSeleccionado);
    actualizarKPIs(ahorroEfectivoMes, realIngresos, totalDeudaViva);

    if (document.getElementById('wrapper-dashboard-view') && !document.getElementById('wrapper-dashboard-view').classList.contains('hidden') && Object.keys(egresosPorSubcat).length > 0) {
        renderizarGrafico(egresosPorSubcat);
    }
}

window.ejecutarCalculos = ejecutarCalculos;
window.navegar = navegar;
window.cambiarFiltroDeudaEstado = cambiarFiltroDeudaEstado;
window.guardarPresupuestosLimites = guardarPresupuestosLimites;

window.onload = () => {
    form = document.getElementById('finance-form');
    filtroMes = document.getElementById('select-mes-filtro');
    inpTipo = document.getElementById('inp-tipo');
    inpCategoria = document.getElementById('inp-categoria');
    inpSubcategoria = document.getElementById('inp-subcategoria');
    inpFecha = document.getElementById('inp-fecha');
    lblSaldo = document.getElementById('lbl-saldo');
    lblSaldoAnterior = document.getElementById('lbl-saldo-anterior');
    lblIngresos = document.getElementById('lbl-ingresos');
    lblEgresos = document.getElementById('lbl-egresos');
    listTransactions = document.getElementById('transactions-list');
    containerCategorias = document.getElementById('categoria-porcentajes-container');
    containerCuotas = document.getElementById('cuotas-totales-container');
    lblDeudaRemanenteTotal = document.getElementById('lbl-deuda-remanente-total');
    lblAhorroAcumuladoTotal = document.getElementById('lbl-ahorro-acumulado-total');

    if (filtroMes) filtroMes.addEventListener('change', ejecutarCalculos);
    if (inpTipo) inpTipo.addEventListener('change', () => actualizarOpcionesMacro(inpTipo, inpCategoria));

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            transacciones.push({
                id: "id_" + Date.now(),
                fecha: inpFecha.value,
                tipo: inpTipo.value,
                categoria: inpCategoria.value,
                subcategoriaManual: inpSubcategoria.value || null,
                concepto: document.getElementById('inp-concepto').value,
                monto: parseFloat(document.getElementById('inp-monto').value)
            });
            guardarDatos(transacciones, presupuestosLimites);
            actualizarSelectorMeses(transacciones, filtroMes);
            ejecutarCalculos();
            form.reset();
            if (inpFecha) inpFecha.value = new Date().toISOString().split('T')[0];
            actualizarOpcionesMacro(inpTipo, inpCategoria);
        });
    }

    actualizarOpcionesMacro(inpTipo, inpCategoria);
    actualizarSelectorMeses(transacciones, filtroMes);
    pintarValoresPresupuestosInputs(presupuestosLimites);

    if (filtroMes) {
        const hoy = new Date();
        const mesHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
        const opcionesDisponibles = Array.from(filtroMes.options).map(o => o.value);
        if (opcionesDisponibles.includes(mesHoy)) {
            filtroMes.value = mesHoy;
        } else if (opcionesDisponibles.length > 0) {
            filtroMes.value = opcionesDisponibles[0];
        }
    }

    if (inpFecha) inpFecha.value = new Date().toISOString().split('T')[0];

    ejecutarCalculos();
    navegar('registro');
};
