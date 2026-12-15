# Estructura Modularizada - Finanzas Alan v30.1

## Cómo está organizado ahora

### 📁 Archivos principales

```
Finanzas/
├── Index.html          # HTML limpio (no tiene código)
├── main.js             # Orquestación e inicialización
├── data.js             # Datos y configuración
├── calculations.js     # Lógica de cálculos
├── storage.js          # Persistencia (localStorage)
├── ui.js               # Renderización y DOM
└── styles.css          # Estilos CSS
```

---

## Qué cambiar en cada caso

### 🎨 Cambiar estilos (colores, tamaños, diseño)
**Archivo:** `styles.css`

Acá van los estilos personalizados. Tailwind sigue en el HTML por CDN, pero los estilos propios van aquí.

**Ejemplo:**
```css
/* Cambiar color de scrollbar */
::-webkit-scrollbar-thumb {
    background: #000; /* era #1e293b */
}
```

---

### 🧮 Cambiar cálculos o lógica de finanzas
**Archivo:** `calculations.js`

Acá está toda la lógica de:
- `detectarSubcategoria()` - Cómo clasificar transacciones
- `calcularSaldosHistoricos()` - Cálculo de saldos por mes
- `agruparTransaccionesPorSubcategoria()` - Agrupar gastos
- `extraerDeudasContador()` - Procesar cuotas

**Ejemplo:**
```javascript
export function detectarSubcategoria(transaccion) {
    // Acá agregás nuevas categorías
    if (conceptoStr.includes('cine')) return '🎬 Cine';
    // ...
}
```

---

### 📊 Cambiar UI (botones, layout, paneles)
**Archivo:** `ui.js`

Acá están todas las funciones de renderización:
- `navegar()` - Cambiar entre pestañas
- `renderizarTransaccion()` - Mostrar una transacción
- `renderizarDesglose()` - Mostrar desglose por categoría
- `renderizarGrafico()` - Dibujar gráfico

**Ejemplo:**
```javascript
export function renderizarTransaccion(transaccion, listTransactions) {
    // Cambiar cómo se ve una transacción
    item.innerHTML = `... tu nuevo HTML ...`;
}
```

---

### 💾 Cambiar dónde se guardan los datos
**Archivo:** `storage.js`

Las keys de localStorage están aquí:
```javascript
const STORAGE_KEY_TRANSACCIONES = 'finanzas_alan_v30_final';
const STORAGE_KEY_PRESUPUESTOS = 'finanzas_alan_presupuestos_v30';
```

---

### 🛠️ Cambiar datos iniciales
**Archivo:** `data.js`

Los datos de backup y configuración están acá:
- `backupData` - Transacciones iniciales
- `opcionesMacro` - Categorías disponibles
- `defaultPresupuestos` - Límites por defecto

**Ejemplo:**
```javascript
export const defaultPresupuestos = {
    '🍕 Salidas / Amigos': 350000, // era 250000
    '👪 Familia': 200000,
    // ...
};
```

---

### 🎛️ Orquestación y flujo principal
**Archivo:** `main.js`

Acá se juntan todos los módulos. Es el "director de orquesta" que:
1. Carga los datos
2. Escucha eventos del usuario
3. Llama a cálculos y renderiza UI

---

## 🚀 Para hacer cambios ahora es simple

### Cambio en estilos
1. Editá `styles.css`
2. Guardá
3. Push a GitHub (Netlify redeploya automático)

### Cambio en lógica de cálculos
1. Editá `calculations.js`
2. Guardá
3. Push a GitHub

### Nueva función o feature
1. Agregá la lógica en el archivo que corresponda
2. Importá en `main.js` si es necesario
3. Guardá y push

---

## ✅ Todo sigue funcionando igual

- Los datos se sincronican en localStorage como antes
- El HTML es el mismo
- Los botones funcionan igual
- Los cálculos son idénticos

**La diferencia:** Ahora es **mucho más fácil de mantener y actualizar**.

---

## 📝 Notas

- Los módulos usan `import/export` (ES6)
- El navegador maneja los módulos automáticamente
- Si necesitás agregar una librería, se sigue cargando por CDN en el HTML
- Para hacer push a Netlify, solo necesitás estos 7 archivos
