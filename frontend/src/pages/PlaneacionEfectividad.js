import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  Fade,
  Paper,
  Stack,
  Typography
} from '@mui/material';
import {
  ArrowForwardRounded as ArrowForwardRoundedIcon,
  Insights as InsightsIcon,
  ShowChart as ShowChartIcon
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../constants/roles';
import escudoCesmagSello from '../assets/escudo-cesmag-sello.png';
import StrategicPlanningPlatform from './StrategicPlanningPlatform';
import PedLiveStatisticsDashboard, { prefetchPedLiveStatistics } from '../components/planeacionEstrategica/PedLiveStatisticsDashboard';

function PremiumStatisticsEmblem() {
  return (
    <Box
      component="svg"
      viewBox="0 0 120 120"
      aria-hidden="true"
      className="card-emblem"
      sx={{
        width: 116,
        height: 116,
        display: 'block',
        mb: 2.8,
        filter: 'drop-shadow(0 10px 20px rgba(37, 99, 235, 0.28))',
        transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), filter 0.35s ease'
      }}
    >
      <defs>
        <linearGradient id="pedStatsBgGrad" x1="12%" y1="8%" x2="88%" y2="92%">
          <stop offset="0%" stopColor="#0f2c73" />
          <stop offset="38%" stopColor="#1d4ed8" />
          <stop offset="75%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
        <radialGradient id="pedStatsGlassGrad" cx="35%" cy="22%" r="65%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pedStatsAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="pedStatsBarSoft" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id="pedStatsBarBright" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
          <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.56" />
        </linearGradient>
        <clipPath id="pedStatsCircleClip">
          <circle cx="60" cy="60" r="56" />
        </clipPath>
      </defs>

      <circle cx="60" cy="60" r="58" fill="url(#pedStatsBgGrad)" />
      <circle cx="60" cy="60" r="58" fill="url(#pedStatsGlassGrad)" />
      <circle
        cx="60"
        cy="60"
        r="54.5"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.2"
      />

      <g clipPath="url(#pedStatsCircleClip)">
        <line x1="20" y1="42" x2="100" y2="42" stroke="rgba(255,255,255,0.14)" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="20" y1="60" x2="100" y2="60" stroke="rgba(255,255,255,0.14)" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="20" y1="78" x2="100" y2="78" stroke="rgba(255,255,255,0.14)" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="22" y1="90" x2="98" y2="90" stroke="rgba(255,255,255,0.34)" strokeWidth="1.5" strokeLinecap="round" />

        <path
          d="M 28 73 C 39 68, 44 55, 53 56 C 63 57, 66 64, 74 53 C 81 44, 86 35, 92 29 L 92 90 L 28 90 Z"
          fill="url(#pedStatsAreaGrad)"
        />

        <rect x="27" y="72" width="11" height="18" rx="3.2" fill="url(#pedStatsBarSoft)" />
        <rect x="44" y="59" width="11" height="31" rx="3.2" fill="url(#pedStatsBarSoft)" />
        <rect x="61" y="50" width="11" height="40" rx="3.2" fill="url(#pedStatsBarBright)" />
        <rect x="78" y="36" width="11" height="54" rx="3.2" fill="url(#pedStatsBarBright)" />

        <path
          d="M 29 66 L 48 48 L 65 53 L 89 27"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 81.5 26.5 L 89.5 26.5 L 89.5 34.5"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <circle cx="29" cy="66" r="3.2" fill="#e0f2fe" stroke="#1d4ed8" strokeWidth="1.5" />
        <circle cx="48" cy="48" r="3.4" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.5" />
        <circle cx="65" cy="53" r="3.2" fill="#e0f2fe" stroke="#1d4ed8" strokeWidth="1.5" />
        <circle cx="89" cy="27" r="7.2" fill="rgba(255,255,255,0.28)" />
        <circle cx="89" cy="27" r="3.8" fill="#ffffff" />
      </g>
    </Box>
  );
}

const buildVerticalExecutiveCardSx = ({
  borderColor,
  hoverBorderColor,
  background,
  shadow,
  hoverShadow,
  ambientGlow,
  emblemHoverFilter,
  topBarHoverShadow,
  buttonHoverBg,
  buttonHoverShadow
}) => ({
  minHeight: { xs: 360, sm: 410 },
  px: { xs: 3.2, sm: 4 },
  py: { xs: 4, sm: 4.8 },
  borderRadius: 4,
  border: `2px solid ${borderColor}`,
  background,
  boxShadow: shadow,
  cursor: 'pointer',
  position: 'relative',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'space-between',
  textAlign: 'center',
  outline: 'none',
  transition: 'all 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
  '&::before': {
    content: '""',
    position: 'absolute',
    left: '50%',
    top: -18,
    transform: 'translateX(-50%)',
    width: 250,
    height: 250,
    borderRadius: '50%',
    background: ambientGlow,
    opacity: 0,
    pointerEvents: 'none',
    transition: 'opacity 0.38s ease'
  },
  '&::after': {
    content: '""',
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '48%',
    background: 'linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.72) 50%, rgba(255,255,255,0) 100%)',
    transform: 'translateX(-140%) skewX(-22deg)',
    pointerEvents: 'none',
    transition: 'transform 0.78s cubic-bezier(0.22, 1, 0.36, 1)'
  },
  '&:hover, &:focus-visible': {
    transform: 'translateY(-7px)',
    borderColor: hoverBorderColor,
    boxShadow: hoverShadow,
    '&::before': {
      opacity: 1
    },
    '&::after': {
      transform: 'translateX(260%) skewX(-22deg)'
    },
    '& .card-top-bar': {
      opacity: 1,
      boxShadow: topBarHoverShadow
    },
    '& .card-emblem': {
      transform: 'scale(1.06)',
      filter: emblemHoverFilter
    },
    '& .card-cta': {
      background: buttonHoverBg,
      boxShadow: buttonHoverShadow
    },
    '& .cta-arrow': {
      transform: 'translateX(5px)'
    }
  }
});

function HeroBanner() {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.6, md: 3.2 },
        borderRadius: 4,
        background: 'linear-gradient(90deg,#1d4ed8 0%,#4f7df0 52%,#f05261 100%)',
        color: 'white',
        position: 'relative',
        overflow: 'hidden',
        border: '1px solid rgba(191,219,254,.55)',
        boxShadow: '0 18px 42px rgba(37,99,235,.18)'
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          right: { xs: -80, md: -40 },
          top: { xs: -60, md: -90 },
          width: { xs: 220, md: 320 },
          height: { xs: 220, md: 320 },
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,255,255,.18) 0%, rgba(255,255,255,.06) 48%, rgba(255,255,255,0) 72%)'
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          left: '24%',
          bottom: -80,
          width: 220,
          height: 220,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,255,255,.12) 0%, rgba(255,255,255,0) 68%)'
        }}
      />

      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        spacing={2.4}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', lg: 'center' }}
        sx={{ position: 'relative', zIndex: 1 }}
      >
        <Box sx={{ maxWidth: 840 }}>
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.9,
              px: 1.2,
              py: 0.65,
              borderRadius: 999,
              mb: 1.5,
              bgcolor: 'rgba(15,23,42,.18)',
              border: '1px solid rgba(255,255,255,.18)'
            }}
          >
            <ShowChartIcon sx={{ fontSize: 16 }} />
            <Typography sx={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.6, textTransform: 'uppercase' }}>
              Planeación y Efectividad
            </Typography>
          </Box>

          <Typography sx={{ fontSize: { xs: 24, md: 36 }, lineHeight: 1.02, fontWeight: 800, letterSpacing: -0.5 }}>
            PLAN ESTRATÉGICO DE DESARROLLO
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,.92)', mt: 1, fontSize: { xs: 14, md: 16 }, maxWidth: 760 }}>
            Monitoreo estratégico, control y resultados basados en evidencia, bajo un marco metodológico de mejora continua.
          </Typography>
        </Box>

        <Paper
          elevation={0}
          sx={{
            px: 2.8,
            py: 1.5,
            borderRadius: 999,
            bgcolor: 'rgba(255,255,255,.97)',
            minWidth: { xs: '100%', sm: 220 }
          }}
        >
          <Typography sx={{ fontSize: 11, color: '#64748b', fontWeight: 900, letterSpacing: 1.4, textTransform: 'uppercase' }}>
            La meta es
          </Typography>
          <Typography sx={{ fontSize: 24, color: '#ef4444', fontWeight: 900, letterSpacing: 1 }}>
            INNOVAR
          </Typography>
        </Paper>
      </Stack>
    </Paper>
  );
}

function PlaneacionEfectividad() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const isAdmin = Boolean(
    user && [ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA, ROLES.PLANEACION_EFECTIVIDAD].includes(user.role)
  );
  const dashboards = (user && user.allowedPlanAccionDashboards) || [];
  const canAccion = isAdmin || dashboards.includes('plan_accion_gestion') || dashboards.includes('plan_accion_nuevo');
  const canTablero = isAdmin || dashboards.includes('plan_accion_estadistica') || canAccion;
  const canReturnToHub = Boolean(canAccion && canTablero);

  const urlPlanId = searchParams.get('planId');
  const [section, setSection] = useState(urlPlanId ? 'accion' : null);

  useEffect(() => {
    if (urlPlanId) {
      setSection('accion');
    }
  }, [urlPlanId]);

  useEffect(() => {
    if (section === null) {
      if (canTablero && !canAccion) {
        setSection('estadistica_ped');
      } else if (!canTablero && canAccion) {
        setSection('accion');
      }
    }
  }, [canTablero, canAccion, section]);

  useEffect(() => {
    if (canTablero) {
      prefetchPedLiveStatistics();
    }
  }, [canTablero]);

  const handleCardKeyDown = (targetSection) => (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSection(targetSection);
    }
  };

  return (
    <Fade in={true}>
      <Box>
        <Stack spacing={3.2}>
          {section === null ? (
            <>
              <HeroBanner />
              <Box>
                {!canAccion && !canTablero ? (
                  <Alert severity="warning" sx={{ borderRadius: 3.5, border: '1px solid #fed7aa', bgcolor: '#fff7ed', color: '#9a3412', fontWeight: 600 }}>
                    No tienes permisos asignados para ingresar a los submódulos de Plan de Acción. Por favor, solicita acceso al administrador.
                  </Alert>
                ) : (
                  <Box>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: '#0f172a', mb: 3.5, textAlign: 'center', letterSpacing: -0.5 }}>
                      Seleccione un submódulo para ingresar
                    </Typography>

                    <Box
                      sx={{
                        display: 'grid',
                        gap: { xs: 3, md: 4.5 },
                        gridTemplateColumns: {
                          xs: '1fr',
                          sm: 'repeat(2, minmax(0, 1fr))'
                        },
                        maxWidth: 760,
                        margin: '0 auto',
                        px: 1,
                        width: '100%'
                      }}
                    >
                      {canAccion && (
                        <Paper
                          elevation={0}
                          role="button"
                          tabIndex={0}
                          aria-label="Ingresar a Gestión de Planes de Acción"
                          onClick={() => setSection('accion')}
                          onKeyDown={handleCardKeyDown('accion')}
                          sx={buildVerticalExecutiveCardSx({
                            borderColor: '#8ea7c7',
                            hoverBorderColor: '#0f1f3a',
                            background: 'linear-gradient(180deg, #ffffff 0%, #f4f7fb 100%)',
                            shadow: '0 12px 30px rgba(11, 23, 48, 0.08)',
                            hoverShadow: '0 26px 54px rgba(11, 23, 48, 0.24), 0 0 0 3px rgba(15, 31, 58, 0.16), 0 0 34px rgba(24, 58, 110, 0.22)',
                            ambientGlow: 'radial-gradient(circle, rgba(15, 31, 58, 0.16) 0%, rgba(24, 58, 110, 0.05) 48%, transparent 72%)',
                            emblemHoverFilter: 'drop-shadow(0 14px 28px rgba(11, 23, 48, 0.34))',
                            topBarHoverShadow: '0 3px 16px rgba(15, 31, 58, 0.45)',
                            buttonHoverBg: 'linear-gradient(135deg, #071022 0%, #0b1730 50%, #132e58 100%)',
                            buttonHoverShadow: '0 12px 26px rgba(11, 23, 48, 0.36)'
                          })}
                        >
                          <Box
                            className="card-top-bar"
                            sx={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              right: 0,
                              height: 5,
                              background: 'linear-gradient(90deg, #0b1730 0%, #0f1f3a 52%, #1c3d72 100%)',
                              opacity: 0.72,
                              transition: 'opacity 0.3s ease, box-shadow 0.3s ease'
                            }}
                          />

                          <Box
                            sx={{
                              position: 'relative',
                              zIndex: 1,
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              width: '100%'
                            }}
                          >
                            <Box
                              component="img"
                              src={escudoCesmagSello}
                              alt="Escudo Universidad CESMAG"
                              className="card-emblem"
                              sx={{
                                width: 116,
                                height: 116,
                                borderRadius: '50%',
                                objectFit: 'cover',
                                display: 'block',
                                mb: 2.8,
                                filter: 'drop-shadow(0 10px 20px rgba(11, 23, 48, 0.22))',
                                transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), filter 0.35s ease'
                              }}
                            />

                            <Chip
                              label="PLATAFORMA PED"
                              size="small"
                              sx={{
                                mb: 1.4,
                                fontWeight: 900,
                                fontSize: 10.5,
                                letterSpacing: 0.5,
                                bgcolor: '#e4ecf7',
                                color: '#0f1f3a',
                                border: '1px solid #b5c7e0'
                              }}
                            />

                            <Typography
                              variant="h6"
                              sx={{
                                fontWeight: 900,
                                color: '#0b1730',
                                fontSize: 21,
                                lineHeight: 1.25,
                                mb: 1.2
                              }}
                            >
                              Gestión de Planes de Acción
                            </Typography>

                            <Typography
                              sx={{
                                color: '#475569',
                                fontSize: 13.5,
                                lineHeight: 1.5,
                                mb: 3,
                                maxWidth: 280
                              }}
                            >
                              Formulación, seguimiento operativo, evidencias y gestión integral de planes de acción por vigencia.
                            </Typography>
                          </Box>

                          <Button
                            component="span"
                            variant="contained"
                            className="card-cta"
                            endIcon={
                              <ArrowForwardRoundedIcon
                                className="cta-arrow"
                                sx={{ transition: 'transform 0.25s ease' }}
                              />
                            }
                            sx={{
                              position: 'relative',
                              zIndex: 1,
                              width: '100%',
                              maxWidth: 280,
                              minHeight: 48,
                              py: 1.3,
                              px: 3,
                              borderRadius: 999,
                              textTransform: 'none',
                              fontWeight: 800,
                              fontSize: 14.5,
                              whiteSpace: 'nowrap',
                              background: 'linear-gradient(135deg, #0b1730 0%, #0f1f3a 52%, #183a6e 100%)',
                              boxShadow: '0 10px 22px rgba(11, 23, 48, 0.28)',
                              transition: 'all 0.3s ease'
                            }}
                          >
                            Ingresar a Planes de Acción
                          </Button>
                        </Paper>
                      )}

                      {canTablero && (
                        <Paper
                          elevation={0}
                          role="button"
                          tabIndex={0}
                          aria-label="Ingresar al Tablero de Control Estratégico"
                          onClick={() => setSection('estadistica_ped')}
                          onKeyDown={handleCardKeyDown('estadistica_ped')}
                          sx={buildVerticalExecutiveCardSx({
                            borderColor: '#93c5fd',
                            hoverBorderColor: '#2563eb',
                            background: 'linear-gradient(180deg, #ffffff 0%, #f1f7ff 100%)',
                            shadow: '0 12px 30px rgba(30, 58, 138, 0.08)',
                            hoverShadow: '0 26px 54px rgba(37, 99, 235, 0.24), 0 0 0 3px rgba(59, 130, 246, 0.18), 0 0 36px rgba(59, 130, 246, 0.26)',
                            ambientGlow: 'radial-gradient(circle, rgba(59, 130, 246, 0.22) 0%, rgba(37, 99, 235, 0.06) 48%, transparent 72%)',
                            emblemHoverFilter: 'drop-shadow(0 14px 30px rgba(37, 99, 235, 0.44))',
                            topBarHoverShadow: '0 3px 16px rgba(59, 130, 246, 0.55)',
                            buttonHoverBg: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 100%)',
                            buttonHoverShadow: '0 12px 26px rgba(37, 99, 235, 0.38)'
                          })}
                        >
                          <Box
                            className="card-top-bar"
                            sx={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              right: 0,
                              height: 5,
                              background: 'linear-gradient(90deg, #1d4ed8 0%, #2563eb 55%, #38bdf8 100%)',
                              opacity: 0.72,
                              transition: 'opacity 0.3s ease, box-shadow 0.3s ease'
                            }}
                          />

                          <Box
                            sx={{
                              position: 'relative',
                              zIndex: 1,
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              width: '100%'
                            }}
                          >
                            <PremiumStatisticsEmblem />

                            <Chip
                              icon={<InsightsIcon sx={{ fontSize: '14px !important', color: '#1d4ed8 !important' }} />}
                              label="MONITOREO ESTADÍSTICO"
                              size="small"
                              sx={{
                                mb: 1.4,
                                fontWeight: 900,
                                fontSize: 10.5,
                                letterSpacing: 0.5,
                                bgcolor: '#dbeafe',
                                color: '#1d4ed8',
                                border: '1px solid #93c5fd'
                              }}
                            />

                            <Typography
                              variant="h6"
                              sx={{
                                fontWeight: 900,
                                color: '#1e3a8a',
                                fontSize: 21,
                                lineHeight: 1.25,
                                mb: 1.2
                              }}
                            >
                              Tablero de Control Estratégico
                            </Typography>

                            <Typography
                              sx={{
                                color: '#475569',
                                fontSize: 13.5,
                                lineHeight: 1.5,
                                mb: 3,
                                maxWidth: 280
                              }}
                            >
                              Indicadores en tiempo real, semáforos de cumplimiento y analítica consolidada del PED.
                            </Typography>
                          </Box>

                          <Button
                            component="span"
                            variant="contained"
                            className="card-cta"
                            endIcon={
                              <ArrowForwardRoundedIcon
                                className="cta-arrow"
                                sx={{ transition: 'transform 0.25s ease' }}
                              />
                            }
                            sx={{
                              position: 'relative',
                              zIndex: 1,
                              width: '100%',
                              maxWidth: 280,
                              minHeight: 48,
                              py: 1.3,
                              px: 3,
                              borderRadius: 999,
                              textTransform: 'none',
                              fontWeight: 800,
                              fontSize: 14.5,
                              whiteSpace: 'nowrap',
                              background: 'linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)',
                              boxShadow: '0 10px 22px rgba(37, 99, 235, 0.28)',
                              transition: 'all 0.3s ease'
                            }}
                          >
                            Estadística de Control
                          </Button>
                        </Paper>
                      )}
                    </Box>
                  </Box>
                )}
              </Box>
            </>
          ) : section === 'estadistica_ped' ? (
            <PedLiveStatisticsDashboard onBack={canReturnToHub ? () => setSection(null) : undefined} />
          ) : (
            <StrategicPlanningPlatform onBack={canReturnToHub ? () => setSection(null) : undefined} />
          )}
        </Stack>
      </Box>
    </Fade>
  );
}

export default PlaneacionEfectividad;
