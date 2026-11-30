
// Cambia esta URL si tu API está desplegada en otro servidor.
const API_BASE_URL = 'https://parcial-3-bases-de-datos-kevin-rico-s8c.onrender.com/api/v1/videojuego';

const form = document.getElementById('game-form');
const idInput = document.getElementById('game-id');
const titleInput = document.getElementById('title-input');
const descriptionInput = document.getElementById('description-input');
const genreInput = document.getElementById('genre-input');
const availableInput = document.getElementById('available-input');
const list = document.getElementById('game-list');
const statusEl = document.getElementById('status');
const emptyMessage = document.getElementById('empty-message');
const countEl = document.getElementById('game-count');
const searchInput = document.getElementById('search-input');
const filterInput = document.getElementById('filter-input');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-edit');
const formHeading = document.getElementById('form-heading');

let games = [];

function showStatus(message, type = 'info') {
  statusEl.textContent = message;
  statusEl.className = `status status--${type}`;
  statusEl.hidden = false;
}

function hideStatus() {
  statusEl.hidden = true;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

// Convierte los datos de la API a los nombres utilizados por la interfaz.
function normalizeGame(game) {
  return {
    ...game,
    titulo: game.title ?? game.titulo ?? '',
    descripcion: game.description ?? game.descripcion ?? '',
    genero: game.genre ?? game.genero ?? '',
    disponible: game.available ?? game.disponible ?? true,
    id: game._id ?? game.id
  };
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    let message = `Error ${response.status}`;

    try {
      const body = await response.json();
      message = body.message || message;
    } catch (_) {}

    throw new Error(message);
  }

  if (response.status === 204) return null;

  const body = await response.text();
  return body ? JSON.parse(body) : null;
}

function renderGames() {
  const query = searchInput.value.trim().toLocaleLowerCase('es');
  const filter = filterInput.value;

  const visible = games.filter(game => {
    const matchesText = game.titulo.toLocaleLowerCase('es').includes(query);
    const isAvailable = game.disponible === true || game.disponible === 'true';

    return matchesText &&
      (filter === 'all' ||
       (filter === 'available' && isAvailable) ||
       (filter === 'unavailable' && !isAvailable));
  });

  countEl.textContent = games.length;

  list.innerHTML = visible.map(game => {
    const available = game.disponible === true || game.disponible === 'true';

    return `<article class="game-card" data-id="${escapeHtml(game.id)}">
      <div class="game-card-top">
        <div>
          <h3>${escapeHtml(game.titulo)}</h3>
          <span class="genre-tag">${escapeHtml(game.genero)}</span>
        </div>
        <span class="availability ${available ? 'yes' : 'no'}">
          ${available ? '● Disponible' : '● No disponible'}
        </span>
      </div>
      <p class="game-description">${escapeHtml(game.descripcion)}</p>
      <div class="card-actions">
        <button type="button" data-action="edit">✎ Editar</button>
        <button type="button" class="delete-btn" data-action="delete">✕ Eliminar</button>
      </div>
    </article>`;
  }).join('');

  emptyMessage.hidden = visible.length !== 0;

  if (visible.length === 0 && games.length > 0) {
    emptyMessage.querySelector('h3').textContent = 'No se encontraron videojuegos';
    emptyMessage.querySelector('p').textContent = 'Prueba con otro título o cambia el filtro.';
  } else {
    emptyMessage.querySelector('h3').textContent = 'Tu biblioteca está vacía';
    emptyMessage.querySelector('p').textContent = 'Agrega tu primer videojuego usando el formulario.';
  }
}

async function loadGames() {
  try {
    hideStatus();

    const result = await apiRequest(API_BASE_URL);

    games = (Array.isArray(result) ? result : result?.data || [])
      .map(normalizeGame);

    renderGames();

  } catch (error) {
    showStatus(
      `No se pudieron cargar los videojuegos: ${error.message}. Verifica que la API esté activa y permita solicitudes desde este origen.`,
      'error'
    );

    games = [];
    renderGames();
  }
}

function resetForm() {
  form.reset();
  idInput.value = '';
  availableInput.value = 'true';

  formHeading.textContent = 'Añadir videojuego';
  submitBtn.innerHTML = 'Guardar videojuego <span>↗</span>';
  cancelBtn.hidden = true;
}

// CREAR Y ACTUALIZAR VIDEOJUEGOS
form.addEventListener('submit', async event => {
  event.preventDefault();

  // Los nombres deben coincidir con el DTO del backend.
  const payload = {
    title: titleInput.value.trim(),
    description: descriptionInput.value.trim(),
    genre: genreInput.value,
    available: availableInput.value === 'true'
  };

  if (!payload.title || !payload.description || !payload.genre) {
    return;
  }

  const editingId = idInput.value;

  submitBtn.disabled = true;

  try {
    if (editingId) {
      await apiRequest(
        `${API_BASE_URL}/${encodeURIComponent(editingId)}`,
        {
          method: 'PUT',
          body: JSON.stringify(payload)
        }
      );

      showStatus('Videojuego actualizado correctamente.', 'success');

    } else {
      await apiRequest(API_BASE_URL, {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      showStatus('Videojuego agregado correctamente.', 'success');
    }

    resetForm();
    await loadGames();

  } catch (error) {
    showStatus(`No se pudo guardar el videojuego: ${error.message}`, 'error');

  } finally {
    submitBtn.disabled = false;
  }
});

cancelBtn.addEventListener('click', resetForm);

// EDITAR Y ELIMINAR VIDEOJUEGOS
list.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');

  if (!button) return;

  const card = button.closest('.game-card');

  const game = games.find(
    item => String(item.id) === card.dataset.id
  );

  if (!game) return;

  if (button.dataset.action === 'edit') {
    idInput.value = game.id;
    titleInput.value = game.titulo;
    descriptionInput.value = game.descripcion;
    genreInput.value = game.genero;

    availableInput.value = String(
      game.disponible === true || game.disponible === 'true'
    );

    formHeading.textContent = 'Editar videojuego';
    submitBtn.innerHTML = 'Guardar cambios <span>↗</span>';
    cancelBtn.hidden = false;

    titleInput.focus();

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });

    return;
  }

  if (
    button.dataset.action === 'delete' &&
    confirm(`¿Seguro que deseas eliminar "${game.titulo}"?`)
  ) {
    try {
      await apiRequest(
        `${API_BASE_URL}/${encodeURIComponent(game.id)}`,
        { method: 'DELETE' }
      );

      showStatus('Videojuego eliminado correctamente.', 'success');

      if (String(idInput.value) === String(game.id)) {
        resetForm();
      }

      await loadGames();

    } catch (error) {
      showStatus(
        `No se pudo eliminar el videojuego: ${error.message}`,
        'error'
      );
    }
  }
});

searchInput.addEventListener('input', renderGames);
filterInput.addEventListener('change', renderGames);

// Cargar videojuegos al iniciar.
loadGames();
