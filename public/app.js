const bookingForm = document.querySelector('#booking-form');
const bookingMessage = document.querySelector('#booking-message');
const specialtySelect = document.querySelector('#specialty');
const doctorSelect = document.querySelector('#doctor');
const dateInput = document.querySelector('#appointment-date');
const slotsContainer = document.querySelector('#time-slots');
const slotsHint = document.querySelector('#slots-hint');
const submitBooking = document.querySelector('#submit-booking');
const lookupForm = document.querySelector('#lookup-form');
const lookupCpf = document.querySelector('#lookup-cpf');
const lookupMessage = document.querySelector('#lookup-message');
const appointmentList = document.querySelector('#appointment-list');
const timeSlots = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
let selectedTime = '';
let lastLookupCpf = '';

function normalizeCpf(value) {
  return value.replace(/\D/g, '');
}

function showMessage(element, text, type) {
  element.textContent = text;
  element.className = `message ${type}`;
  element.hidden = false;
}

function clearMessage(element) {
  element.textContent = '';
  element.hidden = true;
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Não foi possível concluir a solicitação.');
  }
  return data;
}

function renderSlots(availableSlots) {
  slotsContainer.replaceChildren();
  for (const time of timeSlots) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `slot-button${selectedTime === time ? ' selected' : ''}`;
    button.textContent = time;
    button.disabled = !availableSlots.includes(time);
    button.setAttribute('aria-pressed', String(selectedTime === time));
    button.addEventListener('click', () => {
      selectedTime = time;
      renderSlots(availableSlots);
      updateSubmitState();
    });
    slotsContainer.append(button);
  }
  submitBooking.dataset.hasSlots = String(availableSlots.length > 0);
  slotsHint.textContent = availableSlots.length
    ? 'Selecione um horário disponível.'
    : 'Não há horários disponíveis nesta data.';
}

function updateSubmitState() {
  submitBooking.disabled = !bookingForm.checkValidity() ||
    !specialtySelect.value ||
    !doctorSelect.value ||
    !dateInput.value ||
    !selectedTime ||
    submitBooking.dataset.hasSlots !== 'true';
}

async function loadSpecialties() {
  const specialties = await apiRequest('/api/specialties');
  for (const specialty of specialties) {
    const option = document.createElement('option');
    option.value = specialty.id;
    option.textContent = specialty.name;
    specialtySelect.append(option);
  }
}

async function loadDoctors() {
  doctorSelect.replaceChildren(new Option('Carregando médicos...', ''));
  doctorSelect.disabled = true;
  dateInput.value = '';
  dateInput.disabled = true;
  selectedTime = '';
  submitBooking.dataset.hasSlots = 'false';
  renderSlots([]);
  if (!specialtySelect.value) {
    doctorSelect.replaceChildren(new Option('Selecione primeiro uma especialidade', ''));
    updateSubmitState();
    return;
  }

  try {
    const doctors = await apiRequest(`/api/doctors?specialtyId=${encodeURIComponent(specialtySelect.value)}`);
    doctorSelect.replaceChildren(new Option('Selecione', ''));
    for (const doctor of doctors) {
      doctorSelect.add(new Option(doctor.name, doctor.id));
    }
    doctorSelect.disabled = doctors.length === 0;
    if (doctors.length === 0) {
      doctorSelect.replaceChildren(new Option('Nenhum médico disponível', ''));
    }
  } catch (error) {
    doctorSelect.replaceChildren(new Option('Erro ao carregar médicos', ''));
    showMessage(bookingMessage, error.message, 'error');
  }
  updateSubmitState();
}

async function loadAvailableTimes() {
  selectedTime = '';
  submitBooking.dataset.hasSlots = 'false';
  renderSlots([]);
  if (!doctorSelect.value || !dateInput.value) {
    slotsHint.textContent = 'Escolha médico e data para ver os horários.';
    updateSubmitState();
    return;
  }

  slotsHint.textContent = 'Buscando horários...';
  try {
    const query = new URLSearchParams({
      doctorId: doctorSelect.value,
      date: dateInput.value,
    });
    const availableSlots = await apiRequest(`/api/appointments/availability?${query}`);
    renderSlots(availableSlots);
  } catch (error) {
    slotsHint.textContent = error.message;
  }
  updateSubmitState();
}

function appendText(parent, tagName, text, className) {
  const element = document.createElement(tagName);
  element.textContent = text;
  if (className) element.className = className;
  parent.append(element);
  return element;
}

function renderAppointments(appointments) {
  appointmentList.replaceChildren();
  if (appointments.length === 0) {
    appendText(appointmentList, 'p', 'Nenhum agendamento encontrado para este CPF.', 'muted');
    return;
  }

  for (const appointment of appointments) {
    const card = document.createElement('article');
    card.className = 'appointment-card';
    const details = document.createElement('div');
    appendText(details, 'h3', appointment.specialtyName);
    appendText(details, 'p', `Com ${appointment.doctorName}`);
    const formattedDate = new Date(`${appointment.date}T00:00:00`).toLocaleDateString('pt-BR');
    appendText(details, 'p', `${formattedDate} às ${appointment.time}`);
    appendText(
      details,
      'span',
      appointment.status === 'scheduled' ? 'Agendado' : 'Cancelado',
      `status${appointment.status === 'cancelled' ? ' cancelled' : ''}`
    );
    card.append(details);

    if (appointment.status === 'scheduled') {
      const cancelButton = document.createElement('button');
      cancelButton.type = 'button';
      cancelButton.className = 'cancel-button';
      cancelButton.textContent = 'Cancelar';
      cancelButton.addEventListener('click', () => cancelAppointment(appointment.id));
      card.append(cancelButton);
    }
    appointmentList.append(card);
  }
}

async function searchAppointments(cpf) {
  lastLookupCpf = normalizeCpf(cpf);
  const query = new URLSearchParams({ cpf: lastLookupCpf });
  const appointments = await apiRequest(`/api/appointments?${query}`);
  renderAppointments(appointments);
}

async function cancelAppointment(appointmentId) {
  if (!window.confirm('Deseja cancelar este agendamento?')) return;
  try {
    await apiRequest(`/api/appointments/${appointmentId}/cancel`, {
      method: 'PATCH',
      body: JSON.stringify({ patientCpf: lastLookupCpf }),
    });
    showMessage(lookupMessage, 'Agendamento cancelado.', 'success');
    await searchAppointments(lastLookupCpf);
  } catch (error) {
    showMessage(lookupMessage, error.message, 'error');
  }
}

specialtySelect.addEventListener('change', loadDoctors);
doctorSelect.addEventListener('change', () => {
  dateInput.disabled = !doctorSelect.value;
  dateInput.value = '';
  updateSubmitState();
});
dateInput.addEventListener('change', loadAvailableTimes);
bookingForm.addEventListener('input', updateSubmitState);

bookingForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(bookingMessage);

  const formData = new FormData(bookingForm);
  const data = {
    patientName: formData.get('patientName'),
    patientCpf: formData.get('patientCpf'),
    patientPhone: formData.get('patientPhone'),
    doctorId: doctorSelect.value,
    date: dateInput.value,
    time: selectedTime,
  };
  submitBooking.disabled = true;
  submitBooking.textContent = 'Confirmando...';
  try {
    await apiRequest('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    showMessage(bookingMessage, 'Consulta agendada. Você já pode consultar seus agendamentos pela aba acima.', 'success');
    bookingForm.reset();
    specialtySelect.value = '';
    doctorSelect.replaceChildren(new Option('Selecione primeiro uma especialidade', ''));
    doctorSelect.disabled = true;
    dateInput.value = '';
    dateInput.disabled = true;
    selectedTime = '';
    submitBooking.dataset.hasSlots = 'false';
    renderSlots([]);
    await loadAvailableTimes();
  } catch (error) {
    showMessage(bookingMessage, error.message, 'error');
    if (error.message.includes('horario') || error.message.includes('horário')) {
      await loadAvailableTimes();
    }
  } finally {
    submitBooking.textContent = 'Confirmar agendamento';
    updateSubmitState();
  }
});

lookupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(lookupMessage);
  try {
    await searchAppointments(lookupCpf.value);
  } catch (error) {
    showMessage(lookupMessage, error.message, 'error');
  }
});

document.querySelectorAll('[data-view]').forEach((button) => {
  button.addEventListener('click', () => {
    const showBooking = button.dataset.view === 'booking';
    document.querySelector('#booking-view').hidden = !showBooking;
    document.querySelector('#appointments-view').hidden = showBooking;
    document.querySelectorAll('[data-view]').forEach((navButton) => {
      navButton.classList.toggle('active', navButton === button);
    });
  });
});

dateInput.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 10);

loadSpecialties().catch((error) => {
  showMessage(bookingMessage, `Não foi possível carregar especialidades: ${error.message}`, 'error');
});
updateSubmitState();
