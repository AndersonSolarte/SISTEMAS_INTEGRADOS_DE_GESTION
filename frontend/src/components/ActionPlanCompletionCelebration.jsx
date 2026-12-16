import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, Chip, Fade, IconButton, Portal, Typography } from '@mui/material';
import {
  Close as CloseIcon,
  VerifiedRounded as VerifiedRoundedIcon
} from '@mui/icons-material';
import logoCesmag from '../assets/logo-cesmag.png';
import { claimRecognitionDisplay } from '../utils/recognitionDisplayLimit';

// Colores oficiales Manual de Identidad Visual Universidad CESMAG + verde cumplimiento
const CESMAG_AZUL_1 = '#1F5BA3';
const CESMAG_AZUL_2 = '#2C3967';
const CESMAG_ROJO_1 = '#BA1828';
const CESMAG_ROJO_2 = '#E00F38';
const CESMAG_VERDE = '#008475';

const FIREWORK_PALETTES = [
  [CESMAG_ROJO_2, CESMAG_ROJO_1, '#FFFFFF'],
  [CESMAG_AZUL_1, '#60A5FA', '#FFFFFF'],
  ['#059669', '#34D399', '#FFFFFF'],
  [CESMAG_ROJO_2, CESMAG_AZUL_1, '#F3D37A'],
  [CESMAG_VERDE, '#FFFFFF', '#D4AF37']
];

const CONFETTI_COLORS = [
  CESMAG_ROJO_1,
  CESMAG_ROJO_2,
  CESMAG_AZUL_1,
  CESMAG_AZUL_2,
  CESMAG_VERDE,
  '#10B981',
  '#FFFFFF',
  '#D4AF37'
];

const OPENING_ROCKETS_MS = [
  { delay: 0, xRatio: 0.14, yRatio: 0.22 },
  { delay: 0, xRatio: 0.86, yRatio: 0.20 },
  { delay: 280, xRatio: 0.50, yRatio: 0.12 },
  { delay: 620, xRatio: 0.22, yRatio: 0.29 },
  { delay: 620, xRatio: 0.78, yRatio: 0.27 },
  { delay: 1050, xRatio: 0.42, yRatio: 0.15 }
];

const REPEATING_ROCKET_PAIRS = [
  [
    { xRatio: 0.12, yRatio: 0.24 },
    { xRatio: 0.88, yRatio: 0.22 }
  ],
  [
    { xRatio: 0.24, yRatio: 0.15 },
    { xRatio: 0.76, yRatio: 0.15 }
  ],
  [
    { xRatio: 0.16, yRatio: 0.30 },
    { xRatio: 0.50, yRatio: 0.11 }
  ],
  [
    { xRatio: 0.84, yRatio: 0.28 },
    { xRatio: 0.38, yRatio: 0.14 }
  ]
];

const MAX_FIREWORK_PARTICLES = 420;
const MAX_CONFETTI = 150;
const MAX_SERPENTINES = 42;

/**
 * Dispara la celebración cada vez que se ingresa o consulta una vista habilitada al 100%,
 * o cuando ocurre una transición en vivo de <100% a 100%.
 * Ignora actualizaciones en segundo plano mientras el usuario permanece dentro del mismo plan.
 */
export function usePlanCompletionCelebration({
  enabled = true,
  scopeKey = '',
  progressNumeric = 0,
  totalActivities = 0,
  displayLimit = null
}) {
  const [open, setOpen] = useState(false);
  const prevRef = useRef({ enabled: false, scopeKey: '', progressNumeric: null });
  const limitRef = useRef(displayLimit);
  limitRef.current = displayLimit;
  const closed = displayLimit?.plan?.status === 'closed';
  const limitUserId = displayLimit?.userId;

  useEffect(() => {
    const normalizedScope = String(scopeKey || '').trim();
    const numericProgress = Number(progressNumeric);
    const numericTotal = Number(totalActivities);

    if (!enabled || !normalizedScope || closed) {
      prevRef.current = { enabled: false, scopeKey: '', progressNumeric: null };
      setOpen(false);
      return;
    }

    if (!Number.isFinite(numericTotal) || numericTotal <= 0) {
      prevRef.current = { enabled: true, scopeKey: normalizedScope, progressNumeric: null };
      setOpen(false);
      return;
    }

    const safeProgress = Number.isFinite(numericProgress) ? numericProgress : 0;

    if (safeProgress < 100) {
      prevRef.current = {
        enabled: true,
        scopeKey: normalizedScope,
        progressNumeric: safeProgress
      };
      setOpen(false);
      return;
    }

    const prev = prevRef.current;
    const isNewEntry = !prev.enabled || prev.scopeKey !== normalizedScope;
    const isLiveTransition = prev.scopeKey === normalizedScope
      && prev.progressNumeric !== null
      && prev.progressNumeric < 100;

    if (isNewEntry || isLiveTransition) {
      setOpen(limitRef.current ? Boolean(claimRecognitionDisplay(limitRef.current)) : true);
    }

    prevRef.current = {
      enabled: true,
      scopeKey: normalizedScope,
      progressNumeric: safeProgress
    };
  }, [enabled, scopeKey, progressNumeric, totalActivities, closed, limitUserId]);

  const close = useCallback(() => setOpen(false), []);

  return { open, close };
}

function FireworksCanvas({ active }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return undefined;
    if (process.env.NODE_ENV === 'test') return undefined;

    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.getContext !== 'function') return undefined;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return undefined;
      }
    }

    let ctx = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return undefined;

    let width = window.innerWidth || 1280;
    let height = window.innerHeight || 720;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth || 1280;
      height = window.innerHeight || 720;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const rockets = [];
    const particles = [];
    const flashes = [];
    const confetti = [];
    const serpentines = [];
    const timeouts = [];
    let intervalId = null;
    let rafId = null;
    let paletteIndex = 0;
    let waveIndex = 0;

    const detonate = (x, y, palette) => {
      flashes.push({ x, y, radius: 10, maxRadius: 82, alpha: 0.88, color: palette[0] });

      const availableSlots = Math.max(0, MAX_FIREWORK_PARTICLES - particles.length);
      const outerCount = Math.min(availableSlots, 66 + Math.floor(Math.random() * 14));
      for (let i = 0; i < outerCount; i += 1) {
        const angle = (Math.PI * 2 * i) / Math.max(outerCount, 1) + (Math.random() - 0.5) * 0.14;
        const speed = 2.0 + Math.random() * 5.8;
        particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.009,
          gravity: 0.056,
          friction: 0.971,
          size: 1.7 + Math.random() * 2.0,
          color: palette[i % palette.length],
          twinkle: Math.random() > 0.52
        });
      }

      const innerSlots = Math.max(0, MAX_FIREWORK_PARTICLES - particles.length);
      const innerCount = Math.min(innerSlots, 22);
      const coreColor = palette[2] || '#FFFFFF';
      for (let i = 0; i < innerCount; i += 1) {
        const angle = (Math.PI * 2 * i) / Math.max(innerCount, 1) + (Math.random() - 0.5) * 0.2;
        const speed = 1.1 + Math.random() * 2.3;
        particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.95,
          decay: 0.014 + Math.random() * 0.01,
          gravity: 0.045,
          friction: 0.965,
          size: 1.4 + Math.random() * 1.4,
          color: coreColor,
          twinkle: true
        });
      }
    };

    const launchRocket = (xRatio, yRatio) => {
      const palette = FIREWORK_PALETTES[paletteIndex % FIREWORK_PALETTES.length];
      paletteIndex += 1;
      const startX = width * xRatio + (Math.random() - 0.5) * 36;
      const startY = height * 0.96;
      const targetY = height * yRatio;
      const travelFrames = 22 + Math.floor(Math.random() * 8);
      rockets.push({
        x: startX,
        y: startY,
        vx: (Math.random() - 0.5) * 0.9,
        vy: (targetY - startY) / travelFrames,
        targetY,
        palette,
        trail: []
      });
    };

    const spawnConfettiSalvo = (originX, originY, spreadDirX, count = 26) => {
      for (let i = 0; i < count; i += 1) {
        if (confetti.length >= MAX_CONFETTI) break;
        const baseAngle = spreadDirX === 0
          ? Math.PI * 0.5 + (Math.random() - 0.5) * 0.9
          : (-Math.PI * 0.5 + spreadDirX * (0.28 + Math.random() * 0.56));
        const speed = spreadDirX === 0 ? 1.8 + Math.random() * 3.6 : 6.5 + Math.random() * 7.2;
        confetti.push({
          x: originX + (Math.random() - 0.5) * (spreadDirX === 0 ? width * 0.72 : 24),
          y: originY,
          vx: Math.cos(baseAngle) * speed,
          vy: Math.sin(baseAngle) * speed,
          w: 7 + Math.random() * 6,
          h: 4.5 + Math.random() * 4.5,
          shape: Math.random() > 0.72 ? 'diamond' : 'rect',
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          tilt: Math.random() * Math.PI * 2,
          tiltSpeed: (Math.random() - 0.5) * 0.22,
          swayPhase: Math.random() * Math.PI * 2,
          swayFreq: 0.04 + Math.random() * 0.04,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.14,
          gravity: 0.145,
          drag: 0.986,
          alpha: 0.96,
          decay: 0.0036 + Math.random() * 0.0024
        });
      }
    };

    const spawnSerpentineSalvo = (originX, originY, spreadDirX, count = 7) => {
      for (let i = 0; i < count; i += 1) {
        if (serpentines.length >= MAX_SERPENTINES) break;
        const baseAngle = spreadDirX === 0
          ? Math.PI * 0.5 + (Math.random() - 0.5) * 0.6
          : (-Math.PI * 0.5 + spreadDirX * (0.25 + Math.random() * 0.5));
        const speed = spreadDirX === 0 ? 2.2 + Math.random() * 2.4 : 7.5 + Math.random() * 5.2;
        const startX = originX + (Math.random() - 0.5) * (spreadDirX === 0 ? width * 0.65 : 18);
        serpentines.push({
          x: startX,
          y: originY,
          vx: Math.cos(baseAngle) * speed,
          vy: Math.sin(baseAngle) * speed,
          points: [{ x: startX, y: originY }],
          maxPoints: 18,
          phase: Math.random() * Math.PI * 2,
          freq: 0.24 + Math.random() * 0.14,
          amp: 2.2 + Math.random() * 1.8,
          width: 2.6 + Math.random() * 1.4,
          color: CONFETTI_COLORS[(i + 1) % CONFETTI_COLORS.length],
          gravity: 0.11,
          drag: 0.985,
          alpha: 0.95,
          decay: 0.0042 + Math.random() * 0.0022
        });
      }
    };

    // Secuencia inicial: cohetes perimetrales + cañones de confeti y serpentinas
    OPENING_ROCKETS_MS.forEach(({ delay, xRatio, yRatio }) => {
      const timerId = window.setTimeout(() => {
        launchRocket(xRatio, yRatio);
      }, delay);
      timeouts.push(timerId);
    });

    spawnConfettiSalvo(width * 0.10, height * 0.96, 1, 28);
    spawnConfettiSalvo(width * 0.90, height * 0.96, -1, 28);
    spawnSerpentineSalvo(width * 0.10, height * 0.96, 1, 8);
    spawnSerpentineSalvo(width * 0.90, height * 0.96, -1, 8);

    const midConfettiTimer = window.setTimeout(() => {
      spawnConfettiSalvo(width * 0.50, -12, 0, 32);
      spawnSerpentineSalvo(width * 0.50, -10, 0, 8);
    }, 980);
    timeouts.push(midConfettiTimer);

    // Oleadas repetidas mientras el modal permanece abierto
    intervalId = window.setInterval(() => {
      const pair = REPEATING_ROCKET_PAIRS[waveIndex % REPEATING_ROCKET_PAIRS.length];
      pair.forEach(({ xRatio, yRatio }, idx) => {
        const subTimer = window.setTimeout(() => {
          launchRocket(xRatio, yRatio);
        }, idx * 240);
        timeouts.push(subTimer);
      });

      if (waveIndex % 2 === 1) {
        spawnConfettiSalvo(width * 0.50, -14, 0, 22);
        spawnSerpentineSalvo(width * 0.12, height * 0.96, 1, 4);
        spawnSerpentineSalvo(width * 0.88, height * 0.96, -1, 4);
      }

      waveIndex += 1;
    }, 1450);

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      // Pasada 1: pirotecnia aditiva
      ctx.globalCompositeOperation = 'lighter';

      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const rocket = rockets[i];
        rocket.trail.push({ x: rocket.x, y: rocket.y });
        if (rocket.trail.length > 9) rocket.trail.shift();

        rocket.x += rocket.vx;
        rocket.y += rocket.vy;

        for (let t = 0; t < rocket.trail.length; t += 1) {
          const point = rocket.trail[t];
          const ratio = (t + 1) / rocket.trail.length;
          ctx.beginPath();
          ctx.arc(point.x, point.y, 1.4 + ratio * 1.5, 0, Math.PI * 2);
          ctx.fillStyle = rocket.palette[0];
          ctx.globalAlpha = ratio * 0.68;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(rocket.x, rocket.y, 3.0, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = 0.95;
        ctx.fill();

        if (rocket.y <= rocket.targetY) {
          detonate(rocket.x, rocket.y, rocket.palette);
          rockets.splice(i, 1);
        }
      }

      for (let i = flashes.length - 1; i >= 0; i -= 1) {
        const flash = flashes[i];
        flash.radius += (flash.maxRadius - flash.radius) * 0.22;
        flash.alpha *= 0.84;
        const grad = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, flash.radius);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.42, flash.color);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.beginPath();
        ctx.arc(flash.x, flash.y, flash.radius, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.globalAlpha = flash.alpha;
        ctx.fill();
        if (flash.alpha < 0.04) flashes.splice(i, 1);
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        p.vx *= p.friction;
        p.vy = p.vy * p.friction + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        const flicker = p.twinkle && Math.random() > 0.72 ? 0.45 : 1;
        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = 'round';
        ctx.globalAlpha = Math.max(0, p.alpha * flicker);
        ctx.stroke();
      }

      // Pasada 2: confeti y serpentinas en colores institucionales sólidos
      ctx.globalCompositeOperation = 'source-over';

      for (let i = serpentines.length - 1; i >= 0; i -= 1) {
        const s = serpentines[i];
        s.phase += s.freq;
        s.vx *= s.drag;
        s.vy = s.vy * s.drag + s.gravity;
        s.x += s.vx + Math.sin(s.phase) * s.amp;
        s.y += s.vy + Math.cos(s.phase * 0.7) * 0.45;
        s.alpha -= s.decay;

        s.points.push({ x: s.x, y: s.y });
        if (s.points.length > s.maxPoints) s.points.shift();

        if (s.alpha <= 0.03 || s.y > height + 120) {
          serpentines.splice(i, 1);
          continue;
        }

        if (s.points.length >= 2) {
          ctx.beginPath();
          ctx.moveTo(s.points[0].x, s.points[0].y);
          for (let k = 1; k < s.points.length; k += 1) {
            ctx.lineTo(s.points[k].x, s.points[k].y);
          }
          ctx.strokeStyle = s.color;
          ctx.lineWidth = s.width;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.globalAlpha = Math.max(0, s.alpha);
          ctx.stroke();
        }
      }

      for (let i = confetti.length - 1; i >= 0; i -= 1) {
        const c = confetti[i];
        c.swayPhase += c.swayFreq;
        c.tilt += c.tiltSpeed;
        c.rotation += c.rotationSpeed;
        c.vx *= c.drag;
        c.vy = Math.min(4.2, c.vy * c.drag + c.gravity);
        c.x += c.vx + Math.sin(c.swayPhase) * 0.75;
        c.y += c.vy;
        c.alpha -= c.decay;

        if (c.alpha <= 0.02 || c.y > height + 40) {
          confetti.splice(i, 1);
          continue;
        }

        const scaleY = Math.max(0.22, Math.abs(Math.cos(c.tilt)));
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rotation);
        ctx.scale(1, scaleY);
        ctx.fillStyle = c.color;
        ctx.globalAlpha = Math.max(0, c.alpha);
        if (c.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -c.h);
          ctx.lineTo(c.w * 0.55, 0);
          ctx.lineTo(0, c.h);
          ctx.lineTo(-c.w * 0.55, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
        }
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      timeouts.forEach((timerId) => window.clearTimeout(timerId));
      if (intervalId !== null) window.clearInterval(intervalId);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 1
      }}
    />
  );
}

/**
 * Superposición celebratoria ejecutiva con identidad visual Universidad CESMAG
 * cuando un Plan de Acción alcanza el 100% de cumplimiento.
 */
export default function ActionPlanCompletionCelebration({
  open = false,
  onClose,
  planTitle = '',
  dependencyName = '',
  year = '',
  completedActivities = 0,
  totalActivities = 0,
  autoCloseMs = 9500
}) {
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    let autoTimer = null;
    if (autoCloseMs > 0) {
      autoTimer = window.setTimeout(() => {
        onClose?.();
      }, autoCloseMs);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (autoTimer !== null) window.clearTimeout(autoTimer);
    };
  }, [open, autoCloseMs, onClose]);

  const safeCompleted = Number(completedActivities || 0);
  const safeTotal = Number(totalActivities || 0);
  const cleanDependency = String(dependencyName || '').trim();
  const cleanPlanTitle = String(planTitle || '').trim();
  const primaryHeading = cleanDependency || cleanPlanTitle;
  const secondaryHeading = cleanDependency
    && cleanPlanTitle
    && !cleanPlanTitle.toLowerCase().includes(cleanDependency.toLowerCase())
    ? cleanPlanTitle
    : '';

  const trimmedYear = String(year || '').trim();
  const inferredYearMatch = cleanPlanTitle.match(/\b(20\d{2})\b/);
  const resolvedYear = trimmedYear || (inferredYearMatch ? inferredYearMatch[1] : '');

  const summaryPillLabel = safeTotal > 0
    ? `Cumplimiento total · ${safeCompleted}/${safeTotal} actividades`
    : 'Cumplimiento total';

  const executiveMessage = `La Dirección de Planeación y Aseguramiento de la Calidad reconoce el cumplimiento del 100 % de las metas registradas${resolvedYear ? ` en la vigencia ${resolvedYear}` : ''}. Agradecemos su liderazgo y dedicación al fortalecimiento de la gestión estratégica y táctica de la Universidad CESMAG.`;

  return (
    <Portal>
      <Fade in={open} timeout={360} unmountOnExit>
        <Box
          role="dialog"
          aria-modal="true"
          aria-labelledby="action-plan-celebration-title"
          aria-describedby="action-plan-celebration-desc"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose?.();
            }
          }}
          sx={{
            position: 'fixed',
            inset: 0,
            zIndex: 2400,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: { xs: 1.5, sm: 2 },
            background: 'radial-gradient(circle at 50% 45%, rgba(31, 91, 163, 0.24) 0%, rgba(15, 23, 42, 0.74) 72%, rgba(9, 15, 32, 0.84) 100%)',
            backdropFilter: 'blur(6px)'
          }}
        >
          <FireworksCanvas active={open} />

          <Box
            onClick={(event) => event.stopPropagation()}
            sx={{
              position: 'relative',
              zIndex: 2,
              width: '100%',
              maxWidth: 468,
              maxHeight: 'calc(100dvh - 32px)',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 4,
              bgcolor: '#FFFFFF',
              border: '1px solid rgba(44, 57, 103, 0.16)',
              boxShadow: '0 28px 72px rgba(10, 18, 38, 0.50)',
              overflow: 'hidden',
              '@keyframes celebrationCardPop': {
                '0%': { opacity: 0, transform: 'scale(0.90) translateY(16px)' },
                '70%': { opacity: 1, transform: 'scale(1.015) translateY(-2px)' },
                '100%': { opacity: 1, transform: 'scale(1) translateY(0)' }
              },
              '@keyframes celebrationPercentBurst': {
                '0%': { transform: 'scale(0.76)', opacity: 0.7 },
                '65%': { transform: 'scale(1.05)', opacity: 1 },
                '100%': { transform: 'scale(1)', opacity: 1 }
              },
              '@keyframes celebrationCountdown': {
                '0%': { width: '100%' },
                '100%': { width: '0%' }
              },
              animation: 'celebrationCardPop 0.48s cubic-bezier(0.22, 1, 0.36, 1) forwards',
              '@media (prefers-reduced-motion: reduce)': {
                animation: 'none'
              }
            }}
          >
            {/* Franja superior institucional (Manual de Identidad Visual: Azul 2 -> Azul 1 + acento Rojo 1 -> Rojo 2) */}
            <Box
              sx={{
                position: 'relative',
                px: 3,
                pt: 1.6,
                pb: 1.4,
                flexShrink: 0,
                textAlign: 'center',
                background: `linear-gradient(135deg, ${CESMAG_AZUL_2} 0%, ${CESMAG_AZUL_1} 100%)`,
                overflow: 'hidden'
              }}
            >
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  top: -36,
                  left: -28,
                  width: 150,
                  height: 150,
                  borderRadius: '50%',
                  background: `linear-gradient(135deg, ${CESMAG_ROJO_1} 0%, ${CESMAG_ROJO_2} 100%)`,
                  opacity: 0.24,
                  pointerEvents: 'none'
                }}
              />

              <IconButton
                aria-label="Cerrar celebración"
                onClick={onClose}
                size="small"
                sx={{
                  position: 'absolute',
                  top: 10,
                  right: 10,
                  zIndex: 3,
                  color: 'rgba(255,255,255,0.86)',
                  bgcolor: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(255,255,255,0.22)',
                  '&:hover': {
                    bgcolor: 'rgba(255,255,255,0.24)',
                    color: '#FFFFFF'
                  }
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>

              <Box
                sx={{
                  position: 'relative',
                  zIndex: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center'
                }}
              >
                <Box
                  sx={{
                    width: 'clamp(44px, 8vh, 60px)',
                    height: 'clamp(44px, 8vh, 60px)',
                    borderRadius: '50%',
                    bgcolor: '#FFFFFF',
                    p: 0.45,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 8px 22px rgba(15, 23, 42, 0.30)',
                    mb: 0.8
                  }}
                >
                  <Box
                    component="img"
                    src={logoCesmag}
                    alt="Escudo Universidad CESMAG"
                    sx={{
                      width: '100%',
                      height: '100%',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      display: 'block'
                    }}
                  />
                </Box>

                <Typography
                  sx={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    letterSpacing: 1.5,
                    color: 'rgba(255,255,255,0.92)',
                    textTransform: 'uppercase'
                  }}
                >
                  UNIVERSIDAD CESMAG · DESPLIEGUE ESTRATÉGICO
                </Typography>
              </Box>
            </Box>

            {/* Barra de precisión tricolor institucional + cumplimiento */}
            <Box
              sx={{
                height: 4,
                flexShrink: 0,
                background: `linear-gradient(90deg, ${CESMAG_ROJO_1} 0%, ${CESMAG_ROJO_2} 42%, ${CESMAG_VERDE} 64%, #10B981 100%)`
              }}
            />

            {/* Cuerpo blanco sobrio y ejecutivo */}
            <Box
              sx={{
                px: { xs: 2.5, sm: 3 },
                pt: 1.8,
                pb: 2,
                overflowY: 'auto',
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                bgcolor: '#FFFFFF'
              }}
            >
              <Typography
                id="action-plan-celebration-title"
                sx={{
                  fontSize: 'clamp(22px, 4vh, 27px)',
                  fontWeight: 800,
                  lineHeight: 1.15,
                  letterSpacing: -0.4,
                  color: CESMAG_AZUL_2,
                  mb: 0.5
                }}
              >
                ¡Enhorabuena!
              </Typography>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: CESMAG_AZUL_2, mt: 0.5 }}>Cordial saludo de paz y bien.</Typography>
              <Typography sx={{ fontSize: 12, color: '#475569', mt: 0.5, mb: 1 }}>Estimado(a) líder del Plan de Acción:</Typography>

              <Typography
                sx={{
                  fontSize: 'clamp(42px, 8vh, 58px)',
                  fontWeight: 900,
                  lineHeight: 1,
                  letterSpacing: -2,
                  fontVariantNumeric: 'tabular-nums',
                  background: `linear-gradient(135deg, ${CESMAG_VERDE} 0%, #059669 55%, #10B981 100%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  animation: 'celebrationPercentBurst 0.56s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                  '@media (prefers-reduced-motion: reduce)': { animation: 'none' }
                }}
              >
                100%
              </Typography>

              <Chip
                size="small"
                icon={<VerifiedRoundedIcon sx={{ fontSize: '15px !important', color: `${CESMAG_VERDE} !important` }} />}
                label={summaryPillLabel}
                sx={{
                  mt: 1.1,
                  mb: 1.2,
                  px: 0.6,
                  height: 26,
                  fontSize: 11.5,
                  fontWeight: 800,
                  bgcolor: '#ECFDF5',
                  color: '#047857',
                  border: '1px solid #A7F3D0'
                }}
              />

              {primaryHeading && (
                <Typography
                  sx={{
                    fontSize: 15.5,
                    fontWeight: 800,
                    color: CESMAG_AZUL_2,
                    lineHeight: 1.3
                  }}
                >
                  {primaryHeading}
                </Typography>
              )}

              {secondaryHeading && (
                <Typography
                  sx={{
                    mt: 0.35,
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: '#475569'
                  }}
                >
                  {secondaryHeading}
                </Typography>
              )}

              <Box
                sx={{
                  width: 44,
                  height: 3,
                  borderRadius: 99,
                  background: `linear-gradient(90deg, ${CESMAG_ROJO_1} 0%, ${CESMAG_ROJO_2} 100%)`,
                  my: 1.2
                }}
              />

              <Typography
                id="action-plan-celebration-desc"
                sx={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  lineHeight: 1.5,
                  color: '#334155',
                  maxWidth: 360,
                  mb: 1.5
                }}
              >
                {executiveMessage}
              </Typography>
              <Box sx={{ mb: 1.5, width: '100%', borderTop: '1px solid #e2e8f0', pt: 1.2 }}>
                <Typography sx={{ fontSize: 11, color: '#64748b' }}>Atentamente,</Typography>
                <Typography sx={{ fontSize: 11.5, fontWeight: 800, color: CESMAG_AZUL_2 }}>Dirección de Planeación y Aseguramiento de la Calidad</Typography>
                <Typography sx={{ fontSize: 11, color: '#64748b' }}>Universidad CESMAG</Typography>
              </Box>

              <Button
                variant="contained"
                onClick={onClose}
                sx={{
                  minWidth: 184,
                  py: 1.05,
                  px: 3.5,
                  borderRadius: 999,
                  textTransform: 'none',
                  fontWeight: 800,
                  fontSize: 14,
                  color: '#FFFFFF',
                  background: `linear-gradient(135deg, ${CESMAG_AZUL_2} 0%, ${CESMAG_AZUL_1} 100%)`,
                  boxShadow: '0 8px 22px rgba(44, 57, 103, 0.28)',
                  '&:hover': {
                    background: `linear-gradient(135deg, ${CESMAG_AZUL_1} 0%, ${CESMAG_AZUL_2} 100%)`,
                    boxShadow: '0 10px 26px rgba(44, 57, 103, 0.38)'
                  }
                }}
              >
                Continuar
              </Button>
            </Box>

            {autoCloseMs > 0 && (
              <Box
                sx={{
                  position: 'relative',
                  height: 3,
                  bgcolor: '#E2E8F0'
                }}
              >
                <Box
                  sx={{
                    height: '100%',
                    background: `linear-gradient(90deg, ${CESMAG_AZUL_2} 0%, ${CESMAG_VERDE} 55%, ${CESMAG_ROJO_2} 100%)`,
                    animation: `celebrationCountdown ${autoCloseMs}ms linear forwards`,
                    '@media (prefers-reduced-motion: reduce)': { animation: 'none', width: '100%' }
                  }}
                />
              </Box>
            )}
          </Box>
        </Box>
      </Fade>
    </Portal>
  );
}
