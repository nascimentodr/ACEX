const authView = document.querySelector('#auth-view');
const authMessage = document.querySelector('#auth-message');
const authTitle = document.querySelector('#auth-title');
const loginForm = document.querySelector('#login-form');
const registerForm = document.querySelector('#register-form');
const appNavigation = document.querySelector('#app-navigation');
const adminNavigation = document.querySelector('#admin-navigation');
const accountBar = document.querySelector('#account-bar');
const accountName = document.querySelector('#account-name');
const logoutButton = document.querySelector('#logout-button');
const bookingView = document.querySelector('#booking-view');
const bookingForm = document.querySelector('#booking-form');
const bookingMessage = document.querySelector('#booking-message');
const bookingUserDetails = document.querySelector('#booking-user-details');
const specialtySelect = document.querySelector('#specialty');
const doctorSelect = document.querySelector('#doctor');
const dateInput = document.querySelector('#appointment-date');
const slotsContainer = document.querySelector('#time-slots');
const slotsHint = document.querySelector('#slots-hint');
const submitBooking = document.querySelector('#submit-booking');
const appointmentsView = document.querySelector('#appointments-view');
const appointmentsMessage = document.querySelector('#lookup-message');
const appointmentList = document.querySelector('#appointment-list');
const adminView = document.querySelector('#admin-view');
const adminMessage = document.querySelector('#admin-message');
const adminAppointmentList = document.querySelector('#admin-appointment-list');
const timeSlots = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];

let csrfToken = '';
let currentUser = null;
let selectedTime = '';
let specialtiesLoaded = false;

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
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...options.headers };
  if (options.body) headers['Content-Type'] = 'application/json';
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  const response = await fetch(url, {
    ...options,
    method,
    headers,
    credentials: 'same-origin',
  });
  if (response.status === 204) return null;

  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || 'Não foi possível concluir a solicitação.');
    error.status = response.status;
    throw error;
  }
  return data;
}



function setAuthMode(mode) {
  const isLogin = mode === 'login';
  authTitle.textContent = isLogin ? 'Entre na sua conta' : 'Crie sua conta de paciente';
  loginForm.hidden = !isLogin;
  registerForm.hidden = isLogin;
  clearMessage(authMessage);
  document.querySelectorAll('[data-auth-mode]').forEach((button) => {
    button.classList.toggle('active', button.dataset.authMode === mode);
  });
}

function setCurrentUser(user) {
  currentUser = user;
  const isAuthenticated = Boolean(user);
  authView.hidden = isAuthenticated;
  appNavigation.hidden = !isAuthenticated;
  accountBar.hidden = !isAuthenticated;
  bookingView.hidden = !isAuthenticated;
  appointmentsView.hidden = true;
  adminView.hidden = true;
  if (!user) return;

  accountName.textContent = `${user.fullName} · ${user.role === 'admin' ? 'Administrador' : 'Paciente'}`;
  adminNavigation.hidden = user.role !== 'admin';
  bookingUserDetails.textContent = `Agendando como ${user.fullName} (${user.cpf}).`;
  selectedTime = '';
  updateSubmitState();
}

function updateSubmitState() {
  submitBooking.disabled = !currentUser ||
    !bookingForm.checkValidity() ||
    !specialtySelect.value ||
    !doctorSelect.value ||
    !dateInput.value ||
    !selectedTime ||
    submitBooking.dataset.hasSlots !== 'true';
}

function setView(viewName) {
  bookingView.hidden = viewName !== 'booking';
  appointmentsView.hidden = viewName !== 'appointments';
  adminView.hidden = viewName !== 'admin';
  document.querySelectorAll('[data-view]').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === viewName);
  });
  if (viewName === 'appointments') loadMyAppointments();
  if (viewName === 'admin') loadAdminAppointments();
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

async function loadSpecialties() {
  if (specialtiesLoaded) return;
  const specialties = await apiRequest('/api/specialties');
  for (const specialty of specialties) {
    const option = document.createElement('option');
    option.value = specialty.id;
    option.textContent = specialty.name;
    specialtySelect.append(option);
  }
  specialtiesLoaded = true;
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
    const availableSlots = await apiRequest(`/api/availability?${query}`);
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

function renderAppointments(appointments, isAdmin = false) {
  const container = isAdmin ? adminAppointmentList : appointmentList;
  container.replaceChildren();
  if (appointments.length === 0) {
    appendText(container, 'p', 'Nenhum agendamento encontrado.', 'muted');
    return;
  }

  for (const appointment of appointments) {
    const card = document.createElement('article');
    card.className = 'appointment-card';
    const details = document.createElement('div');
    if (isAdmin) {
      appendText(details, 'h3', appointment.patientName);
      appendText(details, 'p', `CPF ${appointment.patientCpf} · ${appointment.patientPhone}`);
    }
    appendText(details, isAdmin ? 'p' : 'h3', appointment.specialtyName);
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
      cancelButton.addEventListener('click', () => cancelAppointment(appointment.id, isAdmin));
      card.append(cancelButton);
    }
    container.append(card);
  }
}

async function loadMyAppointments() {
  clearMessage(appointmentsMessage);
  try {
    const appointments = await apiRequest('/api/appointments/mine');
    renderAppointments(appointments);
  } catch (error) {
    showMessage(appointmentsMessage, error.message, 'error');
  }
}

async function loadAdminAppointments() {
  clearMessage(adminMessage);
  try {
    const appointments = await apiRequest('/api/appointments/admin');
    renderAppointments(appointments, true);
  } catch (error) {
    showMessage(adminMessage, error.message, 'error');
  }
}

async function cancelAppointment(appointmentId, isAdmin) {
  if (!window.confirm('Deseja cancelar este agendamento?')) return;
  try {
    await apiRequest(`/api/appointments/${appointmentId}/cancel`, {
      method: 'PATCH',
    });
    if (isAdmin) await loadAdminAppointments();
    else await loadMyAppointments();
  } catch (error) {
    showMessage(isAdmin ? adminMessage : appointmentsMessage, error.message, 'error');
  }
}

async function enterAccount(user) {
  await refreshCsrfToken();
  setCurrentUser(user);
  clearMessage(authMessage);
  setView('booking');
  try {
    await loadSpecialties();
  } catch (error) {
    showMessage(bookingMessage, `Não foi possível carregar especialidades: ${error.message}`, 'error');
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
  submitBooking.disabled = true;
  submitBooking.textContent = 'Confirmando...';
  try {
    await apiRequest('/api/appointments', {
      method: 'POST',
      body: JSON.stringify({
        doctorId: doctorSelect.value,
        date: dateInput.value,
        time: selectedTime,
      }),
    });
    showMessage(bookingMessage, 'Consulta agendada com sucesso.', 'success');
    specialtySelect.value = '';
    doctorSelect.replaceChildren(new Option('Selecione primeiro uma especialidade', ''));
    doctorSelect.disabled = true;
    dateInput.value = '';
    dateInput.disabled = true;
    selectedTime = '';
    submitBooking.dataset.hasSlots = 'false';
    renderSlots([]);
  } catch (error) {
    showMessage(bookingMessage, error.message, 'error');
    if (error.status === 409) await loadAvailableTimes();
    if (error.status === 401) setCurrentUser(null);
  } finally {
    submitBooking.textContent = 'Confirmar agendamento';
    updateSubmitState();
  }
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(authMessage);
  const formData = new FormData(loginForm);

  
  try {
    const result = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        patientCpf: normalizeCpf(formData.get('patientCpf')),
        password: formData.get('password'),
      }),
    });
    await enterAccount(result.user);
    loginForm.reset();
  } catch (error) {
    showMessage(authMessage, error.message, 'error');
  }
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage(authMessage);
  const formData = new FormData(registerForm);
  try {
    const result = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: formData.get('fullName'),
        patientCpf: normalizeCpf(formData.get('patientCpf')),
        phone: formData.get('phone'),
        password: formData.get('password'),
      }),
    });
    await enterAccount(result.user);
    registerForm.reset();
  } catch (error) {
    showMessage(authMessage, error.message, 'error');
  }
});

logoutButton.addEventListener('click', async () => {
  try {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    await refreshCsrfToken();
    setCurrentUser(null);
    setAuthMode('login');
  } catch (error) {
    showMessage(authMessage, error.message, 'error');
  }
});

document.querySelectorAll('[data-auth-mode]').forEach((button) => {
  button.addEventListener('click', () => setAuthMode(button.dataset.authMode));
});

document.querySelectorAll('[data-view]').forEach((button) => {
  button.addEventListener('click', () => setView(button.dataset.view));
});

document.querySelector('#refresh-admin').addEventListener('click', loadAdminAppointments);

dateInput.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 10);



//solicitação GET e guarda o token na variável csrfToken
  async function refreshCsrfToken() {
  const result = await apiRequest('/api/auth/csrf');
  csrfToken = result.csrfToken;
}


// /api/auth/me vai checar se já está logado
async function initialize() {
  try {
    await refreshCsrfToken();     // pede o token
    const result = await apiRequest('/api/auth/me');  // "verifica se já está logado?
    await enterAccount(result.user);

  } catch (error) {
    setCurrentUser(null);     // 401 → mostra o login

    if (error.status !== 401) {
      showMessage(authMessage, error.message, 'error');
    }
  }
  updateSubmitState();
}

initialize();
