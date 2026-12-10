const rateLimit = require('express-rate-limit');

const splitCsv = (value = '') => String(value || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

const unique = (items = []) => Array.from(new Set(items.filter(Boolean)));

const normalizeOrigin = (origin = '') => String(origin || '').replace(/\/+$/, '');

const getAllowedOrigins = () => {
  const configured = [
    process.env.FRONTEND_URL,
    process.env.PUBLIC_APP_URL,
    process.env.BACKEND_PUBLIC_URL,
    process.env.API_PUBLIC_URL,
    ...splitCsv(process.env.CORS_ORIGINS)
  ].map(normalizeOrigin);

  const developmentOrigins = process.env.NODE_ENV === 'production'
    ? []
    : ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5000', 'http://127.0.0.1:5000'];

  return unique([...configured, ...developmentOrigins]);
};

const allowedOrigins = getAllowedOrigins();

const deniedCorsOrigin = () => Object.assign(new Error('Origen no permitido por CORS'), {
  status: 403, code: 'CORS_ORIGIN_DENIED'
});

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    if (origin === 'null') return callback(deniedCorsOrigin());
    const normalized = normalizeOrigin(origin);
    if (allowedOrigins.includes(normalized)) return callback(null, true);
    
    // En desarrollo se admiten puertos locales variables; produccion usa la lista explicita.
    if (process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(normalized)) {
      return callback(null, true);
    }
    
    console.warn(`[CORS] Origen rechazado: ${origin}. Origenes permitidos:`, allowedOrigins);
    return callback(deniedCorsOrigin());
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type'],
  credentials: false,
  maxAge: 600
};

// Una navegación HTML desde un visor de correo puede tener Origin: null.
// Estas páginas públicas se autorizan con su token AES-GCM, no con cookies.
// La excepción no permite peticiones fetch/XHR ni se aplica a las API privadas.
const corsOptionsForRequest = (req, callback) => {
  const pathname = String(req.originalUrl || req.url || '').split('?')[0];
  const route = pathname.length <= 4300 && pathname.match(/^\/api\/(?:reporte-salida|reportes-salida)\/(aprobar(?:-grupo)?|rechazar(?:-grupo)?|documento(?:-grupo)?|soporte(?:-grupo)?)\/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\/?$/);
  const headers = req.headers || {};
  const navigation = headers['sec-fetch-mode'] === 'navigate'
    && ['document', 'iframe'].includes(headers['sec-fetch-dest']);
  const formPost = req.method === 'POST' && route && /^(aprobar|rechazar)/.test(route[1])
    && String(headers['content-type'] || '').split(';')[0].trim().toLowerCase() === 'application/x-www-form-urlencoded';
  if (route && navigation && (req.method === 'GET' || formPost)) {
    return callback(null, { ...corsOptions, origin: true });
  }
  // Igual que los reportes de salida, los enlaces cifrados de viáticos pueden
  // enviarse con Origin: null (correo, redirección o política de referencia).
  // Solo navegación HTML con token: nunca API privada, preflight, fetch ni JSON.
  const viaticosRoute = pathname.length <= 4300
    && /^\/api\/desplazamientos-viaticos\/(?:accion|prueba\/(?:liquidacion|tesoreria|financiera))\/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\/?$/.test(pathname);
  const viaticosFormPost = req.method === 'POST'
    && String(headers['content-type'] || '').split(';')[0].trim().toLowerCase() === 'application/x-www-form-urlencoded';
  if (viaticosRoute && navigation && headers.origin === 'null' && (req.method === 'GET' || viaticosFormPost)) {
    // La navegación no necesita permisos CORS. No reflejar ACAO: null ni
    // habilitar lectura de respuestas desde otros orígenes.
    return callback(null, { ...corsOptions, origin: false });
  }
  return callback(null, corsOptions);
};

const apiLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 5 * 60 * 1000),
  limit: Number(process.env.RATE_LIMIT_MAX || 900),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === 'OPTIONS',
  skipSuccessfulRequests: false,
  message: {
    success: false,
    message: 'Demasiadas solicitudes. Intenta nuevamente mas tarde.'
  }
});

const publicLimiter = rateLimit({
  windowMs: Number(process.env.PUBLIC_RATE_LIMIT_WINDOW_MS || 5 * 60 * 1000),
  limit: Number(process.env.PUBLIC_RATE_LIMIT_MAX || 80),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === 'OPTIONS',
  message: {
    success: false,
    message: 'Demasiadas solicitudes. Intenta nuevamente mas tarde.'
  }
});

const authLimiter = rateLimit({
  windowMs: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS || 5 * 60 * 1000),
  limit: Number(process.env.AUTH_RATE_LIMIT_MAX || 40),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.method === 'GET' || req.method === 'OPTIONS',
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Se alcanzaron muchos intentos seguidos. Espera unos minutos e intenta nuevamente.'
  }
});

const methodGuard = (req, res, next) => {
  const allowedMethods = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
  if (allowedMethods.has(req.method)) return next();
  return res.status(405).json({
    success: false,
    status: 405,
    code: 'METHOD_NOT_ALLOWED',
    message: 'Metodo no permitido'
  });
};

const payloadShapeGuard = (req, res, next) => {
  const blockedKeys = new Set(['__proto__', 'prototype', 'constructor']);
  const maxDepth = Number(process.env.REQUEST_MAX_DEPTH || 12);
  const stack = [
    { value: req.body, depth: 0 },
    { value: req.query, depth: 0 },
    { value: req.params, depth: 0 }
  ];

  while (stack.length) {
    const { value, depth } = stack.pop();
    if (!value || typeof value !== 'object') continue;

    if (depth > maxDepth) {
      return res.status(400).json({
        success: false,
        message: 'La solicitud tiene una estructura demasiado profunda'
      });
    }

    for (const key of Object.keys(value)) {
      if (blockedKeys.has(key)) {
        return res.status(400).json({
          success: false,
          message: 'La solicitud contiene parametros no permitidos'
        });
      }
      stack.push({ value: value[key], depth: depth + 1 });
    }
  }

  return next();
};

const sqlInjectionGuard = (req, res, next) => {
  const suspiciousPatterns = [
    /(?:^|[\s'"])or\s+1\s*=\s*1(?:[\s'"]|$)/i,
    /(?:^|[\s'"])and\s+1\s*=\s*1(?:[\s'"]|$)/i,
    /\bunion\s+(?:all\s+)?select\b/i,
    /\b(?:drop|truncate|alter)\s+(?:table|database|schema|user|role)\b/i,
    /\b(?:insert|update|delete)\s+(?:into|from)?\s+[a-z0-9_".]+\s*(?:set|where|values)?/i,
    /\bexec(?:ute)?\s*\(/i,
    /\binformation_schema\b/i,
    /\bpg_catalog\b/i,
    // Un # aislado es habitual en direcciones y referencias institucionales.
    // Solo es sospechoso como comentario cuando sigue a una expresion SQL.
    /(?:--|\/\*)\s*(?:$|\w)/,
    /(?:['";]|\b\d+\s*=\s*\d+)\s*#\s*(?:$|\w)/,
    /;\s*(?:select|insert|update|delete|drop|alter|truncate|create)\b/i,
    /\b(?:sleep|pg_sleep|benchmark)\s*\(/i
  ];

  const containers = [
    { source: 'query', value: req.query },
    { source: 'params', value: req.params },
    { source: 'body', value: req.body }
  ];
  const maxFieldLength = Number(process.env.REQUEST_MAX_FIELD_LENGTH || 8000);
  // Generated action-plan minutes contain HTML paragraphs for every activity.
  // Keep the ordinary field limit; allow bounded document text only on the
  // specific write routes and fields used by these minutes.
  const requestUrl = String(req.originalUrl || '');
  const isStrategicMeetingWrite = (req.method === 'POST' && /^\/api\/strategic-planning\/action-plans\/[^/?]+\/meetings\/?(?:\?|$)/i.test(requestUrl))
    || (req.method === 'PUT' && /^\/api\/strategic-planning\/meetings\/[^/?]+\/?(?:\?|$)/i.test(requestUrl));
  const isStrategicMinuteWrite = req.method === 'POST'
    && /^\/api\/strategic-planning\/meetings\/[^/?]+\/minutes\/?(?:\?|$)/i.test(requestUrl);
  const isSharedStrategicDraftWrite = req.method === 'PATCH'
    && /^\/api\/meeting-minutes\/action-plan-drafts\/[^/?]+\/?(?:\?|$)/i.test(requestUrl);
  const strategicDocumentField = (fieldPath) =>
    (isStrategicMeetingWrite && /^body\.(?:objective|development|conclusions|participants_text|commitments\[\d+\](?:\.description)?)$/.test(fieldPath))
    || (isStrategicMinuteWrite && /^body\.content\.(?:objetivo|desarrollo|conclusiones)(?:\[\d+\])?$/.test(fieldPath))
    || (isSharedStrategicDraftWrite && /^body\.changes\.(?:objective|development|commitments\[\d+\](?:\.description)?)$/.test(fieldPath));
  const strategicDocumentLimit = 512 * 1024;
  const authTokenLimits = new Map([
    ['body.credential', 8192],
    ['body.turnstileToken', 4096]
  ]);
  const isGoogleAuthRequest = /^(?:\/api\/auth\/google(?:\/redirect)?|\/api\/meeting-minutes\/public\/[^/]+\/google-access)(?:\?|$)/i.test(String(req.originalUrl || ''));
  const isGoogleCalendarCallbackRequest = /^\/api\/meeting-minutes\/calendar-connection\/callback(?:\?|$)/i.test(String(req.originalUrl || ''));
  const isSignatureRequest = /^\/api\/(?:public\/strategic-planning\/minutes\/[^/]+\/sign|strategic-planning\/(?:minutes\/[^/]+\/sign-internal|my-signature)|meeting-minutes\/public\/[^/]+\/sign)(?:\?|$)/i
    .test(String(req.originalUrl || ''));
  const isMeetingMinuteDraftRequest = req.method === 'POST'
    && /^\/api\/meeting-minutes\/?(?:\?|$)/i.test(String(req.originalUrl || ''));
  const unrestrictedMeetingMinuteFields = new Set([
    'body.objetivo', 'body.desarrollo', 'body.conclusiones'
  ]);
  const maxSignatureDataLength = Number(process.env.SIGNATURE_MAX_DATA_URL_LENGTH || 2.8 * 1024 * 1024);
  const stack = containers.map((item) => ({ ...item, path: item.source, depth: 0 }));

  while (stack.length) {
    const { source, value, path: currentPath, depth } = stack.pop();
    if (value === null || value === undefined) continue;

    if (typeof value === 'string') {
      if (isGoogleCalendarCallbackRequest && source === 'query') {
        if (value.length > 8192) {
          return res.status(413).json({
            success: false,
            message: 'Parametro de autorizacion demasiado grande'
          });
        }
        // Son parametros de respuesta OAuth de Google (code, state cifrado con AES-GCM, scope, etc.)
        // que son validados criptográficamente y con la API de Google, no contra SQL.
        continue;
      }
      if (currentPath === 'params.token' && value.length <= 4096) {
        // Tokens de ruta firmados/cifrados o identificadores opacos (AES-GCM, UUID, hex).
        continue;
      }
      if (isMeetingMinuteDraftRequest && unrestrictedMeetingMinuteFields.has(currentPath)) {
        // Estos campos son documentos enriquecidos de extensión libre. Se limpian
        // mediante una lista blanca de etiquetas en meetingMinuteController y se
        // guardan con consultas parametrizadas; no deben recortarse aquí.
        continue;
      }
      if (isSignatureRequest && currentPath === 'body.signature_data') {
        if (value.length > maxSignatureDataLength) {
          return res.status(413).json({
            success: false,
            message: 'La imagen de la firma no puede superar 2 MB'
          });
        }
        // Es una imagen opaca que será validada, decodificada y limitada de nuevo
        // por el controlador. No debe analizarse como si fuera texto SQL.
        continue;
      }
      const authTokenLimit = isGoogleAuthRequest ? authTokenLimits.get(currentPath) : undefined;
      if (authTokenLimit) {
        if (value.length > authTokenLimit) {
          return res.status(413).json({
            success: false,
            message: 'Credencial de autenticacion demasiado grande'
          });
        }
        // Son tokens opacos firmados y se verifican posteriormente con Google y
        // Cloudflare. Analizarlos como texto SQL produce falsos positivos aleatorios.
        continue;
      }

      const decoded = (() => {
        try {
          return decodeURIComponent(value.replace(/\+/g, '%20'));
        } catch (_) {
          return value;
        }
      })();
      const compact = decoded.replace(/\s+/g, ' ').trim();

      const isStrategicDocument = source === 'body' && strategicDocumentField(currentPath);
      if (isStrategicDocument ? Buffer.byteLength(value, 'utf8') > strategicDocumentLimit : compact.length > maxFieldLength) {
        return res.status(413).json({
          success: false,
          message: isStrategicDocument ? 'El contenido de este campo del acta supera el límite de 512 KB. Divida el contenido en secciones más breves.' : 'Campo de solicitud demasiado grande'
        });
      }

      if (suspiciousPatterns.some((pattern) => pattern.test(compact))) {
        console.warn('[security] Solicitud bloqueada por patron SQL sospechoso:', {
          source,
          path: currentPath,
          ip: req.ip,
          method: req.method
        });
        return res.status(400).json({
          success: false,
          message: 'La solicitud contiene parametros no permitidos'
        });
      }
      continue;
    }

    if (Array.isArray(value)) {
      value.forEach((item, index) => stack.push({
        source,
        value: item,
        path: `${currentPath}[${index}]`,
        depth: depth + 1
      }));
      continue;
    }

    if (typeof value === 'object' && depth < 12) {
      Object.entries(value).forEach(([key, item]) => stack.push({
        source,
        value: item,
        path: `${currentPath}.${key}`,
        depth: depth + 1
      }));
    }
  }

  return next();
};

const noStore = (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
};

const sensitivePathGuard = (req, res, next) => {
  let decodedPath = String(req.path || '').toLowerCase();
  try {
    decodedPath = decodeURIComponent(decodedPath);
  } catch (_) {
    return res.status(400).json({
      success: false,
      status: 400,
      code: 'BAD_REQUEST',
      message: 'Solicitud invalida'
    });
  }
  if (
    decodedPath.includes('..') ||
    /(^|\/)\.(?!well-known\/)/.test(decodedPath) ||
    /\.(env|ini|log|bak|backup|siacbackup|enc|sha256|old|orig|sql|sqlite|db|dump|pem|key|crt|p12|pfx|config|yml|yaml|zip|tar|gz|map)$/i.test(decodedPath)
  ) {
    return res.status(404).json({
      success: false,
      status: 404,
      code: 'RESOURCE_NOT_FOUND',
      message: 'Recurso no encontrado'
    });
  }
  return next();
};

// Se aplica antes de express.static tanto a /uploads como a /api/uploads.
// Los temporales de importacion/restauracion nunca son documentos publicables.
const uploadsPathGuard = (req, res, next) => {
  let decoded;
  try { decoded = decodeURIComponent(String(req.path || '')).toLowerCase(); }
  catch (_) { return res.status(400).json({ success: false, message: 'Solicitud invalida' }); }
  if (decoded.includes('\\') || decoded.split('/').some((part) => part === 'temp' || part === 'tmp' || part.startsWith('.'))) {
    return res.status(404).json({ success: false, message: 'Recurso no encontrado' });
  }
  return sensitivePathGuard(req, res, next);
};

const uploadsStaticOptions = {
  dotfiles: 'deny',
  fallthrough: false,
  index: false,
  maxAge: 0,
  setHeaders(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    // Un documento cargado no debe ejecutar scripts bajo el origen del aplicativo.
    res.setHeader('Content-Security-Policy', "sandbox; default-src 'none'");
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  }
};

module.exports = {
  corsOptions,
  corsOptionsForRequest,
  apiLimiter,
  publicLimiter,
  authLimiter,
  methodGuard,
  payloadShapeGuard,
  sqlInjectionGuard,
  sensitivePathGuard,
  noStore,
  uploadsPathGuard,
  uploadsStaticOptions
};
