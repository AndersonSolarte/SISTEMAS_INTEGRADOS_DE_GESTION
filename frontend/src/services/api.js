import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: Number(process.env.REACT_APP_API_TIMEOUT_MS || 60000),
  paramsSerializer: (params = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return;
      if (Array.isArray(value)) {
        value
          .map((item) => String(item ?? '').trim())
          .filter(Boolean)
          .forEach((item) => searchParams.append(key, item));
        return;
      }
      searchParams.append(key, String(value));
    });
    return searchParams.toString();
  }
});

const HTTP_STATUS_MESSAGES = {
  400: 'Solicitud inválida',
  401: 'Sesión expirada o no autenticada',
  403: 'No tienes permisos para esta acción',
  404: 'Recurso no encontrado',
  405: 'Método no permitido',
  409: 'Conflicto de datos',
  413: 'Archivo o carga demasiado grande',
  415: 'Tipo de archivo no soportado',
  422: 'Datos invalidos para procesar',
  429: 'Demasiadas solicitudes, intenta mas tarde',
  500: 'Error interno del servidor',
  502: 'Error de comunicacion con el servidor',
  503: 'Servicio temporalmente no disponible',
  504: 'Tiempo de espera agotado en el servidor'
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const simId = localStorage.getItem('juridica_simulated_user_id');
  if (simId) {
    config.headers['x-simulated-user-id'] = simId;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Downloads use responseType 'blob', including JSON error responses.
    // Decode those responses so callers can show the server's actual reason.
    const responseIsBlob = typeof Blob !== 'undefined' && error?.response?.data instanceof Blob;
    if (responseIsBlob) {
      try {
        const data = JSON.parse(await error.response.data.text());
        if (data && typeof data === 'object' && !Array.isArray(data)) error.response.data = data;
      } catch (_) {
        // A proxy may return HTML or an empty body instead of JSON.
      }
    }
    if (error.response?.status === 401 && !error.config?.skipAuthRedirect) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('session_login_at');
      localStorage.removeItem('session_last_activity_at');
      if (window.google?.accounts?.id?.disableAutoSelect) {
        window.google.accounts.id.disableAutoSelect();
      }
      window.location.href = '/login';
    }

    if (error?.response && !error.response.data?.message) {
      const status = Number(error.response.status) || 500;
      const fallbackMessage = HTTP_STATUS_MESSAGES[status] || 'Error de comunicacion con la API';
      const data = error.response.data;
      error.response.data = { ...(data && typeof data === 'object' && !(typeof Blob !== 'undefined' && data instanceof Blob) ? data : {}), message: fallbackMessage };
    }

    return Promise.reject(error);
  }
);

export default api;
