// ui.js - Renderización y manipulación de UI

import { opcionesMacro, defaultPresupuestos } from './data.js';
import { detectarSubcategoria } from './calculations.js';

export const formatCurrency = (v) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(v);

export function navegar(tab) {
    document.getElementById('wrapper-dashboard-view').classList.add('hidden');
    document.getElementById('wrapper-deudas-view').classList.add('hidden');
    document.getElementById('wrapper-inputs-diarios-view').classList.add('hidden');

    if (tab === 'registro') {
        document.getElementById('wrapper-inputs-diarios-view').classList.remove('hidden');
    } else if (tab === 'dashboard') {
        document.getElementById('wrapper-dashboard-view').classList.remove('hidden');
        pintarValoresPresupuestosInputs();
    } else if (tab === 'cuotas') {
        document.getElementById('wrapper-deudas-view').classList.remove('hidden');
    }

    ['registro', 'dashboard', 'cuotas'].forEach(t => {
        const btn = document.getElementById('btn-' + t);
        if (t === tab) {
            btn.className = "flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all bg-blue-600 text-white shadow-lg";
        } else {
            btn.className = "flex-1 bg-slate-900 text-slate-400 py-2 rounded-xl border border-slate-800 text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1";
        }
    });
}

export function actualizarOpcionesMacro(inpTipo, inpCategoria) {
    inpCategoria.innerHTML = '';
    opcionesMacro[inpTipo.value].forEach(opt => {
        const el = document.createElement('option');
        el.value = opt.value;
        el.textContent = opt.label;
        inpCategoria.appendChild(el);
    });
}

export function actualizarSelectorMeses(transacciones, filtroMes) {
    const mesesSet = new Set();
    transacciones.forEach(t => mesesSet.add(t.fecha.substring(0, 7)));
    const actual = filtroMes.value || "2026-07";
    filtroMes.innerHTML = '';

    Array.from(mesesSet).sort().reverse().forEach(m => {
        const opt = document.createElement('option');
        opt.value = m;
        const partes = m.split('-');
        const nombres = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
        opt.textContent = `${nombres[parseInt(partes[1]) - 1]} ${partes[0]}`;
        if (m === actual) opt.selected = true;
        filtroMes.appendChild(opt);
    });
}

export function pintarValoresPresupuestosInputs(presupuestosLimites) {
    if (document.getElementById('limit-salidas')) {
        document.getElementById('limit-salidas').value = presupuestosLimites['🍕 Salidas / Amigos'] || "";
        document.getElementById('limit-familia').value = presupuestosLimites['👪 Familia'] || "";
        document.getElementById('limit-comidaluis').value = presupuestosLimites['🥩 Comida Luis'] || "";
        document.getElementById('limit-ahorro').value = presupuestosLimites['💰 Inversión / Ahorro'] || "";
    }
}

export function renderizarTransaccion(transaccion, listTransactions) {
    const subCat = detectarSubcategoria(transaccion);
    const item = document.createElement('div');
    item.className = "flex justify-between items-center py-2.5 border-b border-slate-800/60 last:border-0";
    item.innerHTML = `<div><p class="font-bold text-white text-xs">${transaccion.concepto}</p><p class="text-[9px] text-slate-500">${subCat}</p></div>
                     <div class="flex items-center gap-2"><span class="font-bold text-xs ${transaccion.tipo === 'Ingreso' ? 'text-emerald-400' : 'text-white'}">${formatCurrency(transaccion.monto)}</span>
                     </div>`;
    listTransactions.insertBefore(item, listTransactions.firstChild);
}

export function renderizarGrafico(egresosPorSubcat) {
    const chartEl = document.getElementById('chartEgresos');
    if (!chartEl || !window.Chart) return;

    if (window.miGrafico) window.miGrafico.destroy();

    const ctx = chartEl.getContext('2d');
    window.miGrafico = new window.Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(egresosPorSubcat),
            datasets: [{
                data: Object.values(egresosPorSubcat),
                backgroundColor: ['#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#a855f7', '#ec4899', '#64748b'],
                borderWidth: 2,
                borderColor: '#020617'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                datalabels: {
                    color: '#ffffff',
                    font: { weight: 'bold', size: 9 },
                    formatter: (value, context) => {
                        let sum = 0;
                        context.chart.data.datasets[0].data.forEach(d => sum += d);
                        if ((value / sum) < 0.05) return null;
                        let lbl = context.chart.data.labels[context.dataIndex];
                        return (value * 100 / sum).toFixed(1) + "%\n" + lbl.substring(lbl.indexOf(' ') + 1);
                    },
                    textAlign: 'center'
                }
            },
            cutout: '55%'
        }
    });
}

export function renderizarDesglose(egresosPorSubcat, deudasContador, egresosMes, presupuestosLimites, filtroDeudaEstadoActivo, transacciones, mesSeleccionado) {
    const containerCategorias = document.getElementById('categoria-porcentajes-container');
    const containerCuotas = document.getElementById('cuotas-totales-container');

    if (containerCategorias) containerCategorias.innerHTML = '';

    const colores = ['bg-amber-500', 'bg-rose-500', 'bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-pink-500', 'bg-slate-500'];
    let idx = 0;

    Object.keys(egresosPorSubcat).forEach(sub => {
        const monto = egresosPorSubcat[sub];
        const pct = egresosMes > 0 ? ((monto / egresosMes) * 100).toFixed(0) : 0;
        const color = colores[idx % colores.length];
        idx++;

        let badgePresupuestoTexto = "";
        let colorBordeSemaforo = "border-slate-800/40 bg-slate-950/20";
        let colorTextoAlerta = "text-slate-400";

        if (presupuestosLimites[sub]) {
            const topeMax = presupuestosLimites[sub];
            const proporcion = monto / topeMax;
            badgePresupuestoTexto = ` / Tope: ${formatCurrency(topeMax)}`;

            if (sub === '💰 Inversión / Ahorro') {
                if (proporcion >= 1.0) {
                    colorBordeSemaforo = "border-emerald-500/80 bg-emerald-950/20";
                    colorTextoAlerta = "text-emerald-400";
                    badgePresupuestoTexto += " ✓ META CUMPLIDA";
                }
            } else {
                if (proporcion >= 1.0) {
                    colorBordeSemaforo = "border-rose-500/80 bg-rose-950/20";
                    colorTextoAlerta = "text-rose-400";
                    badgePresupuestoTexto += " 🚨 EXCEDIDO";
                } else if (proporcion >= 0.8) {
                    colorBordeSemaforo = "border-amber-500/80 bg-amber-950/20";
                    colorTextoAlerta = "text-amber-400";
                    badgePresupuestoTexto += " ⚠️ LIMITE";
                }
            }
        }

        if (containerCategorias) {
            const row = document.createElement('div');
            row.className = `p-2.5 rounded-xl border transition-all cursor-pointer ${colorBordeSemaforo}`;
            row.innerHTML = `<div class="flex justify-between text-[10px] font-bold items-center">
                                <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full ${color}"></span>${sub}</span>
                                <span class="${colorTextoAlerta}">${formatCurrency(monto)} (${pct}%)${badgePresupuestoTexto}</span>
                             </div>`;
            containerCategorias.appendChild(row);
        }
    });

    if (containerCuotas) {
        containerCuotas.innerHTML = '';
        let totalDeudaViva = 0;

        Object.keys(deudasContador).forEach(k => {
            const d = deudasContador[k];
            const rest = Math.max(d.totales - d.pagas, 0);
            const rem = rest * d.costo;

            if (filtroDeudaEstadoActivo === 'activos' && rest === 0) return;
            if (filtroDeudaEstadoActivo === 'cerrados' && rest > 0) return;

            totalDeudaViva += rem;

            const card = document.createElement('div');
            card.className = "bg-slate-950/60 p-3 rounded-xl border border-slate-800";
            card.innerHTML = `<div class="flex justify-between items-center"><p class="text-xs font-bold text-slate-200">${d.nombre} (${d.pagas}/${d.totales})</p><span class="text-[10px] px-1.5 py-0.5 rounded ${rest === 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-blue-500/10 text-blue-400'}">${rest === 0 ? 'Cerrado' : 'Activo'}</span></div>
                         <p class="text-[10px] text-slate-500 mt-1">Resta: ${formatCurrency(rem)} (Valor cuota: ${formatCurrency(d.costo)})</p>`;
            containerCuotas.appendChild(card);
        });

        if (document.getElementById('lbl-deuda-remanente-total')) {
            document.getElementById('lbl-deuda-remanente-total').textContent = `Deuda Viva: ${formatCurrency(totalDeudaViva)}`;
        }
    }
}

export function actualizarKPIs(ahorroEfectivoMes, ingresosMes, totalDeudaViva) {
    const elBadgeAhorro = document.getElementById('badge-salud-ahorro');
    const elBadgeDeuda = document.getElementById('badge-salud-deuda');

    if (elBadgeAhorro && ingresosMes > 0) {
        const ratioAhorro = (ahorroEfectivoMes / ingresosMes) * 100;
        if (ratioAhorro >= 20) {
            elBadgeAhorro.className = "mt-1.5 inline-block text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
            elBadgeAhorro.innerHTML = "<i class='fa-solid fa-circle-check'></i> AHORRO ÓPTIMO (" + ratioAhorro.toFixed(1) + "%)";
        }
    }

    if (elBadgeDeuda && ingresosMes > 0) {
        const ratioApalancamiento = totalDeudaViva / ingresosMes;
        if (ratioApalancamiento <= 0.50) {
            elBadgeDeuda.className = "mt-1.5 inline-block text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
            elBadgeDeuda.innerHTML = "<i class='fa-solid fa-shield-halved'></i> DEUDA EXCELENTE (" + ratioApalancamiento.toFixed(2) + "x)";
        }
    }
}

export function actualizarSaldos(lblSaldoAnterior, lblSaldo, lblIngresos, lblEgresos, lblAhorroAcumuladoTotal, realMesAnterior, realDisponible, realIngresos, realEgresos, ahorroTotalGlobal) {
    if (lblSaldoAnterior) lblSaldoAnterior.textContent = formatCurrency(realMesAnterior);
    if (lblSaldo) lblSaldo.textContent = formatCurrency(realDisponible);
    if (lblIngresos) lblIngresos.textContent = formatCurrency(realIngresos);
    if (lblEgresos) lblEgresos.textContent = formatCurrency(realEgresos);
    if (lblAhorroAcumuladoTotal) lblAhorroAcumuladoTotal.textContent = formatCurrency(ahorroTotalGlobal);
}

export function actualizarForecast(lblForecastAhorro, lblForecastCierre, realCapacidadAhorro, realDisponible) {
    if (lblForecastAhorro) lblForecastAhorro.textContent = formatCurrency(realCapacidadAhorro);
    if (lblForecastCierre) lblForecastCierre.textContent = formatCurrency(realDisponible);
}
