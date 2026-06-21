const STORAGE_KEY = 'agendaEventos';
const eventForm = document.getElementById('event-form');
const titleInput = document.getElementById('title');
const dateInput = document.getElementById('date');
const descriptionInput = document.getElementById('description');
const eventIdInput = document.getElementById('event-id');
const saveButton = document.getElementById('save-button');
const formMessage = document.getElementById('form-message');
const filterFromInput = document.getElementById('filter-from');
const filterToInput = document.getElementById('filter-to');
const filterButton = document.getElementById('filter-button');
const clearFilterButton = document.getElementById('clear-filter-button');
const exportPdfButton = document.getElementById('export-pdf-button');
const filterMessage = document.getElementById('filter-message');
const eventsList = document.getElementById('events-list');
const eventsCount = document.getElementById('events-count');

let eventos = [];
let eventosFiltrados = [];

function cargarEventos() {
  const datosGuardados = localStorage.getItem(STORAGE_KEY);
  eventos = datosGuardados ? JSON.parse(datosGuardados) : [];
  eventosFiltrados = [...eventos];
}

function generarId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function guardarEventos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(eventos));
}

function formatoFecha(fecha) {
  const opciones = { year: 'numeric', month: 'long', day: 'numeric' };
  return new Date(fecha).toLocaleDateString('es-ES', opciones);
}

function mostrarEventos(lista) {
  eventsList.innerHTML = '';
  if (lista.length === 0) {
    eventsList.innerHTML = '<p>No hay eventos para mostrar.</p>';
    eventsCount.textContent = '0 eventos encontrados.';
    return;
  }

  eventsCount.textContent = `${lista.length} evento${lista.length !== 1 ? 's' : ''} encontrados.`;
  const listaOrdenada = [...lista].sort((a, b) => new Date(a.date) - new Date(b.date));

  listaOrdenada.forEach((evento) => {
    const card = document.createElement('article');
    card.className = 'event-card';
    card.innerHTML = `
      <div class="event-info">
        <div class="event-header">
          <strong>${evento.title}</strong>
          <span>${formatoFecha(evento.date)}</span>
        </div>
        <p>${evento.description ? evento.description : '<em>Sin descripción</em>'}</p>
      </div>
      <div class="event-actions">
        <button type="button" data-action="edit" data-id="${evento.id}">Editar</button>
        <button type="button" class="delete" data-action="delete" data-id="${evento.id}">Eliminar</button>
      </div>
    `;

    eventsList.appendChild(card);
  });
}

function resetForm() {
  eventForm.reset();
  eventIdInput.value = '';
  saveButton.textContent = 'Agregar evento';
  formMessage.textContent = '';
}

function validarFormulario() {
  formMessage.textContent = '';
  if (!titleInput.value.trim()) {
    formMessage.textContent = 'El título es obligatorio.';
    return false;
  }

  if (!dateInput.value) {
    formMessage.textContent = 'La fecha es obligatoria.';
    return false;
  }

  return true;
}

function agregarEvento(event) {
  event.preventDefault();
  if (!validarFormulario()) {
    return;
  }

  const nuevoEvento = {
    id: eventIdInput.value || generarId(),
    title: titleInput.value.trim(),
    date: dateInput.value,
    description: descriptionInput.value.trim(),
  };

  if (eventIdInput.value) {
    eventos = eventos.map((item) => (item.id === nuevoEvento.id ? nuevoEvento : item));
    formMessage.textContent = 'Evento actualizado con éxito.';
  } else {
    eventos.push(nuevoEvento);
    formMessage.textContent = 'Evento agregado con éxito.';
  }

  guardarEventos();
  aplicarFiltros();
  resetForm();
}

function eliminarEvento(id) {
  eventos = eventos.filter((evento) => evento.id !== id);
  guardarEventos();
  aplicarFiltros();
}

function editarEvento(id) {
  const evento = eventos.find((item) => item.id === id);
  if (!evento) {
    return;
  }

  titleInput.value = evento.title;
  dateInput.value = evento.date;
  descriptionInput.value = evento.description;
  eventIdInput.value = evento.id;
  saveButton.textContent = 'Guardar cambios';
  formMessage.textContent = 'Edita el evento y presiona Guardar cambios.';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function aplicarFiltros() {
  filterMessage.textContent = '';
  const desde = filterFromInput.value;
  const hasta = filterToInput.value;

  if (desde && hasta && new Date(desde) > new Date(hasta)) {
    filterMessage.textContent = 'La fecha Desde no puede ser posterior a la fecha Hasta.';
    return;
  }

  eventosFiltrados = eventos.filter((evento) => {
    const fechaEvento = new Date(evento.date);
    const cumpleDesde = desde ? fechaEvento >= new Date(desde) : true;
    const cumpleHasta = hasta ? fechaEvento <= new Date(hasta) : true;
    return cumpleDesde && cumpleHasta;
  });

  mostrarEventos(eventosFiltrados);
}

function limpiarFiltros() {
  filterFromInput.value = '';
  filterToInput.value = '';
  filterMessage.textContent = '';
  eventosFiltrados = [...eventos];
  mostrarEventos(eventosFiltrados);
}

function exportarPDF() {
  const jsPDF = window.jspdf?.jsPDF || window.jsPDF;
  if (typeof jsPDF !== 'function') {
    filterMessage.textContent = 'No se pudo cargar la librería jsPDF. Actualiza la página e inténtalo de nuevo.';
    return;
  }

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const eventosAExportar = eventosFiltrados.length ? eventosFiltrados : eventos;

  if (eventosAExportar.length === 0) {
    filterMessage.textContent = 'No hay eventos para exportar.';
    return;
  }

  const fechaExport = new Date().toLocaleDateString('es-ES');
  doc.setFontSize(18);
  doc.text('Agenda de eventos', 40, 50);
  doc.setFontSize(12);
  doc.text(`Fecha de exportación: ${fechaExport}`, 40, 72);
  doc.setFontSize(14);
  doc.text('Eventos incluidos:', 40, 100);

  let y = 120;
  eventosAExportar.forEach((evento, index) => {
    doc.setFontSize(12);
    doc.text(`${index + 1}. ${evento.title}`, 40, y);
    y += 18;
    doc.setFontSize(11);
    doc.text(`Fecha: ${formatoFecha(evento.date)}`, 55, y);
    y += 16;
    const descripcion = evento.description || 'Sin descripción';
    const lines = doc.splitTextToSize(`Descripción: ${descripcion}`, 480);
    doc.text(lines, 55, y);
    y += lines.length * 14 + 16;
    if (y > 720) {
      doc.addPage();
      y = 40;
    }
  });

  doc.save('agenda-eventos.pdf');
}

function manejarAcciones(event) {
  const action = event.target.dataset.action;
  const id = event.target.dataset.id;
  if (!action || !id) {
    return;
  }

  if (action === 'delete') {
    eliminarEvento(id);
  }

  if (action === 'edit') {
    editarEvento(id);
  }
}

eventForm.addEventListener('submit', agregarEvento);
filterButton.addEventListener('click', aplicarFiltros);
clearFilterButton.addEventListener('click', limpiarFiltros);
exportPdfButton.addEventListener('click', exportarPDF);
eventsList.addEventListener('click', manejarAcciones);

localStorage.removeItem(STORAGE_KEY);
cargarEventos();
mostrarEventos(eventos);
