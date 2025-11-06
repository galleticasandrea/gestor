// --- CONSTANTES DE LOCALSTORAGE ---
const LS_VENTAS_KEY = 'galletas_ventas'; 
const LS_PAGOS_KEY = 'galletas_pagos';
const LS_TAB_KEY = 'galletas_tab_activa';

// --- ELEMENTOS DEL DOM ---
const tabs = document.querySelectorAll('.tab-button');
const tabContents = document.querySelectorAll('.tab-content');

// Gestor de Ventas DOM
const ventaForm = document.getElementById('venta-form');
const ventasTablaBody = document.querySelector('#ventas-tabla tbody');
const montoBsInput = document.getElementById('monto-bs');
const tasaCambioInput = document.getElementById('tasa-cambio');
const montoUsdDisplay = document.getElementById('monto-usd-display');
const submitVentaBtn = document.getElementById('submit-venta-btn');
const cancelarVentaBtn = document.getElementById('cancelar-venta-btn');
const ventaIdInput = document.getElementById('venta-id');

// Pagos Recibidos DOM
const pagoForm = document.getElementById('pago-form');
const pagosContainer = document.getElementById('pagos-container');

// -------------------------------------------------------------------
// --- FUNCIONES DE PERSISTENCIA (LocalStorage) ---
// -------------------------------------------------------------------

/**
 * Obtiene datos del LocalStorage.
 */
function obtenerDatos(key) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
}

/**
 * Guarda datos en el LocalStorage.
 */
function guardarDatos(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// -------------------------------------------------------------------
// --- GESTOR DE VENTAS: LÓGICA ---
// -------------------------------------------------------------------

/**
 * Calcula el monto en USD y actualiza la UI.
 */
function calcularMontoUSD() {
    const montoBs = parseFloat(montoBsInput.value) || 0;
    const tasaCambio = parseFloat(tasaCambioInput.value) || 0;

    let montoUsd = 0;
    if (montoBs > 0 && tasaCambio > 0) {
        montoUsd = montoBs / tasaCambio;
    }

    montoUsdDisplay.textContent = `${montoUsd.toFixed(2)} $`;
}

/**
 * Renderiza todas las ventas en la tabla (SIN ID y con ORDEN CORREGIDO).
 */
function renderizarVentas() {
    const ventas = obtenerDatos(LS_VENTAS_KEY);
    ventasTablaBody.innerHTML = ''; // Limpiar la tabla

    ventas.forEach(venta => {
        const row = ventasTablaBody.insertRow();
        row.dataset.id = venta.id; 

        if (venta.estado === 'PAGADO') {
            row.classList.add('estado-pagado');
        }

        const estadoHTML = `<span class="estado-${venta.estado.toLowerCase()}">${venta.estado}</span>`;

        // Llenar celdas: Cliente, Paquetes, Bs, $, Tipo, Estado, Acciones (7 columnas)
        // Se ha quitado el ID para que los datos se alineen correctamente.
        row.innerHTML = `
            <td>${venta.cliente}</td>                   <td>${venta.cantidad}</td>                 <td>${Math.trunc(venta.montoBs)} Bs</td>   <td>${venta.montoUsd.toFixed(2)} $</td>     <td>${venta.tipoPaquete} Galletas</td>     <td>${estadoHTML}</td>                     <td>                                       <button class="action-btn btn-modificar" onclick="cargarVentaParaModificar('${venta.id}', this.closest('tr'))">
                    <i class="fas fa-edit"></i> Modificar
                </button>
                <button class="action-btn btn-pagar" ${venta.estado === 'PAGADO' ? 'disabled' : ''} onclick="marcarComoPagado('${venta.id}', this.closest('tr'))">
                    <i class="fas fa-check"></i> Pagado
                </button>
                <button class="action-btn btn-eliminar" onclick="eliminarVenta('${venta.id}', this.closest('tr'))">
                    <i class="fas fa-trash-alt"></i> Eliminar
                </button>
            </td>
        `;
    });
}

/**
 * Maneja el envío del formulario de venta (registro o modificación).
 */
ventaForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const id = ventaIdInput.value;
    const cliente = document.getElementById('cliente').value;
    const cantidad = parseInt(document.getElementById('cantidad').value);
    const tipoPaquete = document.getElementById('tipo-paquete').value;
    const montoBs = parseFloat(montoBsInput.value);
    const tasaCambio = parseFloat(tasaCambioInput.value);
    const montoUsd = parseFloat(montoUsdDisplay.textContent.replace(' $', ''));

    const nuevaVenta = {
        id: id || Date.now().toString(),
        cliente,
        cantidad,
        montoBs,
        tasaCambio,
        montoUsd,
        tipoPaquete,
        estado: 'PENDIENTE',
        fecha: new Date().toLocaleDateString()
    };

    let ventas = obtenerDatos(LS_VENTAS_KEY);

    if (id) {
        // --- LÓGICA DE MODIFICACIÓN ---
        const index = ventas.findIndex(v => v.id === id);
        if (index > -1) {
            nuevaVenta.estado = ventas[index].estado; 
            ventas[index] = nuevaVenta;
        }
        submitVentaBtn.innerHTML = '<i class="fas fa-plus-circle"></i> Registrar Venta';
        cancelarVentaBtn.style.display = 'none';
        ventaIdInput.value = '';
        document.querySelector(`tr[data-id='${id}']`).classList.remove('feedback-edit');

    } else {
        // --- LÓGICA DE REGISTRO ---
        ventas.push(nuevaVenta);
    }

    guardarDatos(LS_VENTAS_KEY, ventas);
    ventaForm.reset();
    calcularMontoUSD();
    renderizarVentas();
});

// Listener para el cálculo en tiempo real
[montoBsInput, tasaCambioInput].forEach(input => {
    input.addEventListener('input', calcularMontoUSD);
});

/**
 * Carga los datos de una venta al formulario para modificarla.
 */
function cargarVentaParaModificar(id, row) {
    const ventas = obtenerDatos(LS_VENTAS_KEY);
    const venta = ventas.find(v => v.id === id);

    if (venta) {
        // 1. Cargar datos al formulario
        document.getElementById('cliente').value = venta.cliente;
        document.getElementById('cantidad').value = venta.cantidad;
        document.getElementById('tipo-paquete').value = venta.tipoPaquete;
        montoBsInput.value = venta.montoBs;
        tasaCambioInput.value = venta.tasaCambio;
        ventaIdInput.value = venta.id;
        calcularMontoUSD(); 

        // 2. Feedback Visual
        document.querySelectorAll('#ventas-tabla tbody tr').forEach(r => r.classList.remove('feedback-edit'));
        row.classList.add('feedback-edit');

        // 3. Cambiar botones
        submitVentaBtn.innerHTML = '<i class="fas fa-save"></i> Guardar Cambios';
        cancelarVentaBtn.style.display = 'inline-block';
        window.scrollTo(0, 0); 
    }
}

/**
 * Cancela la edición y limpia el formulario.
 */
cancelarVentaBtn.addEventListener('click', () => {
    const id = ventaIdInput.value;
    if (id) {
        document.querySelector(`tr[data-id='${id}']`).classList.remove('feedback-edit');
    }
    ventaForm.reset();
    ventaIdInput.value = '';
    calcularMontoUSD();
    submitVentaBtn.innerHTML = '<i class="fas fa-plus-circle"></i> Registrar Venta';
    cancelarVentaBtn.style.display = 'none';
});

/**
 * Marca una venta como pagada.
 */
function marcarComoPagado(id, row) {
    let ventas = obtenerDatos(LS_VENTAS_KEY);
    const index = ventas.findIndex(v => v.id === id);

    if (index > -1) {
        ventas[index].estado = 'PAGADO';
        guardarDatos(LS_VENTAS_KEY, ventas);
        
        row.classList.remove('estado-pendiente');
        row.classList.add('estado-pagado');
        row.querySelector('.estado-pendiente')?.classList.replace('estado-pendiente', 'estado-pagado');
        row.querySelector('.estado-pagado').textContent = 'PAGADO';
        row.querySelector('.btn-pagar').disabled = true; 
    }
}

/**
 * Elimina una venta tras confirmación.
 */
function eliminarVenta(id, row) {
    if (confirm('🚨 ¿Estás segura de eliminar esta venta? Esta acción no se puede deshacer.')) {
        row.classList.add('feedback-delete');

        setTimeout(() => {
            let ventas = obtenerDatos(LS_VENTAS_KEY).filter(v => v.id !== id);
            guardarDatos(LS_VENTAS_KEY, ventas);
            row.remove();
        }, 500); 
    }
}

// -------------------------------------------------------------------
// --- PAGOS RECIBIDOS: LÓGICA ---
// -------------------------------------------------------------------

/**
 * Renderiza todos los pagos en tarjetas.
 */
function renderizarPagos() {
    const pagos = obtenerDatos(LS_PAGOS_KEY);
    pagosContainer.innerHTML = ''; 

    pagos.forEach(pago => {
        const card = document.createElement('div');
        card.className = 'pago-card';
        card.dataset.id = pago.id;
        
        // CORRECCIÓN: Usamos Math.trunc() para mostrar solo el número entero y quitar los decimales
        const montoDisplay = Math.trunc(pago.montoBs);

        card.innerHTML = `
            <h3>${pago.referencia}</h3>
            <p>Fecha: ${pago.fecha}</p>
            <p class="monto">Bs ${montoDisplay}</p>
            <button class="action-btn btn-eliminar" onclick="eliminarPago('${pago.id}', this.closest('.pago-card'))">
                <i class="fas fa-times"></i>
            </button>
        `;
        pagosContainer.appendChild(card);
    });
}

/**
 * Maneja el envío del formulario de pago.
 */
pagoForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const montoBs = parseFloat(document.getElementById('pago-monto-bs').value);
    const referencia = document.getElementById('pago-referencia').value;

    const nuevoPago = {
        id: Date.now().toString(),
        montoBs,
        referencia,
        fecha: new Date().toLocaleDateString()
    };

    let pagos = obtenerDatos(LS_PAGOS_KEY);
    pagos.push(nuevoPago);
    guardarDatos(LS_PAGOS_KEY, pagos);

    pagoForm.reset();
    renderizarPagos();
});

/**
 * Elimina un pago tras confirmación.
 */
function eliminarPago(id, card) {
    if (confirm('🚨 ¿Estás segura de eliminar este registro de pago?')) {
        card.classList.add('feedback-delete');

        setTimeout(() => {
            let pagos = obtenerDatos(LS_PAGOS_KEY).filter(p => p.id !== id);
            guardarDatos(LS_PAGOS_KEY, pagos);
            card.remove();
        }, 500); 
    }
}

// -------------------------------------------------------------------
// --- INICIALIZACIÓN Y MANEJO DE PESTAÑAS ---
// -------------------------------------------------------------------

/**
 * Maneja el cambio de pestañas y guarda el estado en LocalStorage.
 */
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const targetTab = tab.dataset.tab;

        // Guardar el estado de la pestaña
        localStorage.setItem(LS_TAB_KEY, targetTab);
        
        // Desactivar todas las pestañas y contenidos
        tabs.forEach(t => t.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));

        // Activar la pestaña y contenido seleccionados
        tab.classList.add('active');
        document.getElementById(targetTab).classList.add('active');
    });
});

/**
 * Inicializa la aplicación al cargar la página (carga la última pestaña activa).
 */
function inicializarApp() {
    renderizarVentas();
    renderizarPagos();
    calcularMontoUSD(); // Inicializa el display de USD

    const tabActivaGuardada = localStorage.getItem(LS_TAB_KEY);
    
    // Si hay una pestaña guardada, la activamos
    if (tabActivaGuardada) {
        // Desactivar la pestaña 'ventas' por defecto si no es la guardada
        if (tabActivaGuardada !== 'ventas') {
            document.getElementById('ventas').classList.remove('active');
            document.querySelector('.tab-button[data-tab="ventas"]').classList.remove('active');
        }

        // Activar la pestaña guardada
        const targetTabContent = document.getElementById(tabActivaGuardada);
        const targetTabButton = document.querySelector(`.tab-button[data-tab="${tabActivaGuardada}"]`);

        if (targetTabContent && targetTabButton) {
            targetTabContent.classList.add('active');
            targetTabButton.classList.add('active');
        }
    }
}

window.addEventListener('load', inicializarApp);