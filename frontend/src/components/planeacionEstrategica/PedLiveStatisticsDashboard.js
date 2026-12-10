import ResponsiveMetricGrid from '../ResponsiveMetricGrid';
import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Fade,
  IconButton,
  InputAdornment,
  LinearProgress,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import {
  AccountTree as AccountTreeIcon,
  ArrowBack as ArrowBackIcon,
  AssignmentTurnedIn as AssignmentTurnedInIcon,
  CalendarMonth as CalendarMonthIcon,
  Cancel as CancelIcon,
  CheckCircle as CheckCircleIcon,
  CorporateFare as CorporateFareIcon,
  Dashboard as DashboardIcon,
  Download as DownloadIcon,
  EventNote as EventNoteIcon,
  FilterAltOff as FilterAltOffIcon,
  Flag as FlagIcon,
  HourglassBottom as HourglassBottomIcon,
  Insights as InsightsIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
  ListAlt as ListAltIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
  ShowChart as ShowChartIcon,
  Storage as StorageIcon,
  TrendingUp as TrendingUpIcon,
  UnfoldLess as UnfoldLessIcon,
  UnfoldMore as UnfoldMoreIcon,
  WarningAmber as WarningAmberIcon
} from '@mui/icons-material';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis
} from 'recharts';
import XLSXStyle from 'xlsx-js-style';
import { useSnackbar } from 'notistack';
import strategicPlanningService from '../../services/strategicPlanningService';
import PedDataReferenceTables from './PedDataReferenceTables';
import { getActionPlanProgressTone } from '../../utils/actionPlanTrafficLight';
import ActionPlanCompletionCelebration, { usePlanCompletionCelebration } from '../ActionPlanCompletionCelebration';

const PED_YEAR_WEIGHT = 14.28;

const STRUCTURE_CARDS = [
  { key: 'totalObjetivos', label: 'Objetivos Estratégicos', color: '#1e40af', gradient: 'linear-gradient(135deg,#1e40af,#3b82f6)', shadow: 'rgba(30,64,175,.24)', icon: <FlagIcon sx={{ color: 'white', fontSize: 28 }} /> },
  { key: 'totalLineamientos', label: 'Lineamientos Estratégicos', color: '#0891b2', gradient: 'linear-gradient(135deg,#0891b2,#06b6d4)', shadow: 'rgba(8,145,178,.24)', icon: <AccountTreeIcon sx={{ color: 'white', fontSize: 28 }} /> },
  { key: 'totalActividades', label: 'Actividades PED', color: '#ef4444', gradient: 'linear-gradient(135deg,#dc2626,#ef4444)', shadow: 'rgba(220,38,38,.24)', icon: <ListAltIcon sx={{ color: 'white', fontSize: 28 }} /> },
  { key: 'totalIndicadores', label: 'Indicadores de Gestión', color: '#7c3aed', gradient: 'linear-gradient(135deg,#7c3aed,#8b5cf6)', shadow: 'rgba(124,58,237,.24)', icon: <InsightsIcon sx={{ color: 'white', fontSize: 28 }} /> }
];

const STATUS_CARDS = [
  { key: 'pendientes', label: 'Sin Iniciar', color: '#ef4444', gradient: 'linear-gradient(135deg,#ef4444,#f87171)', shadow: 'rgba(239,68,68,.24)', icon: <CancelIcon sx={{ color: 'white', fontSize: 28 }} /> },
  { key: 'enProceso', label: 'En Ejecución', color: '#f59e0b', gradient: 'linear-gradient(135deg,#f59e0b,#fbbf24)', shadow: 'rgba(245,158,11,.24)', icon: <HourglassBottomIcon sx={{ color: 'white', fontSize: 28 }} /> },
  { key: 'finalizadasConNovedad', label: 'Finalizada con novedad', color: '#ea580c', gradient: 'linear-gradient(135deg,#ea580c,#f97316)', shadow: 'rgba(234,88,12,.24)', icon: <WarningAmberIcon sx={{ color: 'white', fontSize: 28 }} /> },
  { key: 'cumplidos', label: 'Completados', color: '#10b981', gradient: 'linear-gradient(135deg,#10b981,#34d399)', shadow: 'rgba(16,185,129,.24)', icon: <CheckCircleIcon sx={{ color: 'white', fontSize: 28 }} /> },
  { key: 'ejecucionGeneral', label: 'Ejecución General PED', color: '#ec4899', gradient: 'linear-gradient(135deg,#ec4899,#f97316)', shadow: 'rgba(236,72,153,.24)', suffix: '%', icon: <TrendingUpIcon sx={{ color: 'white', fontSize: 28 }} /> }
];

const percent = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return Number(numeric.toFixed(2));
};

const capStatPercent = (value) => {
  const numeric = percent(value);
  if (numeric === null) return null;
  return Math.min(100, Math.max(0, numeric));
};

const resolveCappedRowProgress = (row) => {
  const rawTotal = percent(row?.avance_total);
  const statTotal = rawTotal !== null ? Math.min(100, Math.max(0, rawTotal)) : null;
  const rawIp = percent(row?.avance_ip);
  const statIp = rawIp !== null ? Math.min(100, Math.max(0, rawIp)) : null;
  const maxRemainingForIip = Math.max(0, Number((100 - (statIp || 0)).toFixed(2)));
  const rawIip = percent(row?.avance_iip);
  const statIip = rawIip !== null ? Math.min(maxRemainingForIip, Math.max(0, rawIip)) : null;
  return { statIp, statIip, statTotal };
};

const formatNumber = (value) => Number(value || 0).toLocaleString('es-CO');
const formatPercent = (value) => `${Number(value || 0).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

const SHORT_MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const formatShortDate = (value) => {
  if (!value) return '';
  const match = String(value).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const monthLabel = SHORT_MONTHS[Number(match[2]) - 1] || match[2];
    return `${Number(match[3])} ${monthLabel} ${match[1]}`;
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return `${parsed.getUTCDate()} ${SHORT_MONTHS[parsed.getUTCMonth()] || ''} ${parsed.getUTCFullYear()}`;
};

const formatShortDateRange = (startsOn, endsOn) => {
  const start = formatShortDate(startsOn);
  const end = formatShortDate(endsOn);
  if (start && end) return `${start} – ${end}`;
  if (start) return `Desde ${start}`;
  if (end) return `Hasta ${end}`;
  return 'Sin plazo definido';
};

const macroactivityCodeNumber = (value) => {
  const match = String(value || '').match(/\bA\s*-?\s*0*(\d+)\b/i);
  return match ? Number(match[1]) : null;
};

const compareMacroactivities = (left, right) => {
  const leftNumber = macroactivityCodeNumber(left);
  const rightNumber = macroactivityCodeNumber(right);
  if (leftNumber !== null && rightNumber !== null && leftNumber !== rightNumber) {
    return leftNumber - rightNumber;
  }
  if (leftNumber !== null && rightNumber === null) return -1;
  if (leftNumber === null && rightNumber !== null) return 1;
  return String(left).localeCompare(String(right), 'es', { numeric: true, sensitivity: 'base' });
};

const normalizeCatalogKey = (value) => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

const resolveEstado = (value) => {
  const amount = percent(value);
  if (amount === null) return 'Sin dato';
  if (amount <= 0) return 'Sin iniciar';
  if (amount >= 100) return 'Completado';
  return 'En ejecución';
};

const resolveRowEstado = (row) => {
  if (!row) return 'Sin iniciar';
  const total = percent(row.avance_total);
  if (total !== null && total >= 100) return 'Completado';

  const cierreRegistrado = row.s2_registrado === true;
  const ambosRegistradosPorCerteza = row.seguimientos_completos === true
    || (row.s1_registrado === true && row.s2_registrado === true);
  const ambosRegistradosSinBandera = row.seguimientos_completos === undefined
    && row.s1_registrado === undefined
    && row.s2_registrado === undefined
    && (percent(row.avance_iip) || 0) > 0;

  if (row.estado === 'Finalizado con novedad' || cierreRegistrado || ambosRegistradosPorCerteza || ambosRegistradosSinBandera) {
    return 'Finalizado con novedad';
  }
  if (row.estado === 'Completado' || row.estado === 'En ejecución' || row.estado === 'Sin iniciar') {
    return row.estado;
  }
  return resolveEstado(row.avance_total);
};

const buildMetrics = (rows = []) => {
  const objetivos = new Set();
  const lineamientos = new Set();
  const actividadesPorAnio = new Map();
  const linYearAgg = new Map();
  let pendientes = 0;
  let enProceso = 0;
  let finalizadasConNovedad = 0;
  let cumplidos = 0;

  rows.forEach((row) => {
    if (row.objetivo_estrategico) objetivos.add(row.objetivo_estrategico);
    if (row.lineamiento_estrategico) lineamientos.add(row.lineamiento_estrategico);
    const activityKey = row.id || row.code || row.actividad;
    if (row.anio && activityKey) {
      let bucket = actividadesPorAnio.get(row.anio);
      if (!bucket) {
        bucket = new Set();
        actividadesPorAnio.set(row.anio, bucket);
      }
      bucket.add(activityKey);
    }

    const p = capStatPercent(row.avance_total);
    if (row.lineamiento_estrategico && row.anio) {
      const key = `${row.lineamiento_estrategico}||${row.anio}`;
      const agg = linYearAgg.get(key) || { sum: 0, count: 0 };
      agg.sum += (p || 0) / 100;
      agg.count += 1;
      linYearAgg.set(key, agg);
    }

    const estado = resolveRowEstado(row);
    if (estado === 'Sin iniciar') pendientes += 1;
    else if (estado === 'En ejecución') enProceso += 1;
    else if (estado === 'Finalizado con novedad') finalizadasConNovedad += 1;
    else if (estado === 'Completado') cumplidos += 1;
  });

  let totalGeneral = 0;
  linYearAgg.forEach((agg) => {
    if (agg.count > 0) {
      totalGeneral += (agg.sum / agg.count) * PED_YEAR_WEIGHT;
    }
  });

  const ejecucionGeneral = lineamientos.size ? Number((totalGeneral / lineamientos.size).toFixed(2)) : 0;

  return {
    totalObjetivos: objetivos.size,
    totalLineamientos: lineamientos.size,
    totalActividades: Array.from(actividadesPorAnio.values()).reduce((acc, set) => acc + set.size, 0),
    totalIndicadores: rows.length,
    pendientes,
    enProceso,
    finalizadasConNovedad,
    cumplidos,
    ejecucionGeneral
  };
};

const buildLineamientosStats = (rows = []) => {
  const weightPerYear = PED_YEAR_WEIGHT;
  const yearsSet = new Set();
  const lineamientosSet = new Set();
  const linYearAgg = new Map();
  const actividadesPorAnio = new Map();

  rows.forEach((row) => {
    const anio = Number(row.anio);
    if (!Number.isFinite(anio)) return;
    yearsSet.add(anio);
    const activityKey = row.id || row.code || row.actividad;
    if (activityKey) {
      let actSet = actividadesPorAnio.get(anio);
      if (!actSet) {
        actSet = new Set();
        actividadesPorAnio.set(anio, actSet);
      }
      actSet.add(activityKey);
    }
    const lineamiento = row.lineamiento_estrategico;
    if (lineamiento) {
      lineamientosSet.add(lineamiento);
      const key = `${lineamiento}||${anio}`;
      const agg = linYearAgg.get(key) || { sum: 0, count: 0 };
      agg.sum += capStatPercent(row.avance_total) || 0;
      agg.count += 1;
      linYearAgg.set(key, agg);
    }
  });

  const years = Array.from(yearsSet).sort((a, b) => a - b);
  const lineamientos = Array.from(lineamientosSet).sort((a, b) => String(a).localeCompare(String(b), 'es'));

  const avgByLineamientoYear = new Map();
  linYearAgg.forEach((agg, key) => {
    if (agg.count > 0) {
      avgByLineamientoYear.set(key, Number((agg.sum / agg.count).toFixed(2)));
    }
  });

  const totalActividades = Array.from(actividadesPorAnio.values()).reduce((acc, set) => acc + set.size, 0);

  const comboValues = Array.from(avgByLineamientoYear.values());
  const promLineamientos = comboValues.length
    ? Number((comboValues.reduce((acc, value) => acc + value, 0) / comboValues.length).toFixed(2))
    : 0;

  let totalGeneral = 0;
  avgByLineamientoYear.forEach((value) => {
    totalGeneral += (value / 100) * weightPerYear;
  });

  const ejecucionGeneral = lineamientos.length ? Number((totalGeneral / lineamientos.length).toFixed(2)) : 0;

  const cumplimientoRows = lineamientos.map((lineamiento) => {
    const byYear = {};
    years.forEach((anio) => {
      const value = avgByLineamientoYear.get(`${lineamiento}||${anio}`);
      byYear[anio] = value ?? null;
    });
    const values = Object.values(byYear).filter((value) => value !== null);
    const total = values.length ? Number((values.reduce((acc, value) => acc + value, 0) / values.length).toFixed(2)) : null;
    return { lineamiento, byYear, total };
  });

  const cumplimientoTotalsByYear = Object.fromEntries(
    years.map((anio) => {
      const values = cumplimientoRows.map((row) => row.byYear[anio]).filter((value) => value !== null);
      const avg = values.length ? Number((values.reduce((acc, value) => acc + value, 0) / values.length).toFixed(2)) : null;
      return [anio, avg];
    })
  );
  const cumplimientoGeneral = comboValues.length
    ? Number((comboValues.reduce((acc, value) => acc + value, 0) / comboValues.length).toFixed(2))
    : 0;

  const ejecucionRows = lineamientos.map((lineamiento) => {
    const byYear = {};
    years.forEach((anio) => {
      const avg = avgByLineamientoYear.get(`${lineamiento}||${anio}`);
      byYear[anio] = avg === undefined ? null : Number((((avg / 100) * weightPerYear)).toFixed(2));
    });
    const values = Object.values(byYear).filter((value) => value !== null);
    const total = values.length ? Number(values.reduce((acc, value) => acc + value, 0).toFixed(2)) : null;
    return { lineamiento, byYear, total };
  });

  const ejecucionTotalsByYear = Object.fromEntries(
    years.map((anio) => {
      const values = ejecucionRows.map((row) => row.byYear[anio]).filter((value) => value !== null);
      const total = values.length ? Number((values.reduce((acc, value) => acc + value, 0) / Math.max(lineamientos.length, 1)).toFixed(2)) : null;
      return [anio, total];
    })
  );
  const ejecucionGeneralProm = lineamientos.length ? Number((totalGeneral / lineamientos.length).toFixed(2)) : 0;

  return {
    years,
    lineamientos,
    totalActividades,
    totalLineamientos: lineamientos.length,
    promLineamientos,
    ejecucionGeneral,
    cumplimientoRows,
    cumplimientoTotalsByYear,
    cumplimientoGeneral,
    ejecucionRows,
    ejecucionTotalsByYear,
    ejecucionGeneralProm,
    weightPerYear
  };
};

const buildActividadesStats = (rows = []) => {
  const weightPerYear = PED_YEAR_WEIGHT;
  const yearsSet = new Set();
  const macroactividadesSet = new Set();
  const lineamientosSet = new Set();
  const macroactividadYearAgg = new Map();
  const lineamientoYearAgg = new Map();
  const yearAgg = new Map();

  rows.forEach((row) => {
    const anio = Number(row.anio);
    if (!Number.isFinite(anio)) return;

    yearsSet.add(anio);

    const macroactividad = row.macroactividad || '';
    const lineamiento = row.lineamiento_estrategico || '';
    const avance = capStatPercent(row.avance_total) || 0;

    if (macroactividad) {
      macroactividadesSet.add(macroactividad);
      const macroactividadYearKey = `${macroactividad}||${anio}`;
      const macroactividadYearCurrent = macroactividadYearAgg.get(macroactividadYearKey) || { total: 0, count: 0 };
      macroactividadYearCurrent.total += avance;
      macroactividadYearCurrent.count += 1;
      macroactividadYearAgg.set(macroactividadYearKey, macroactividadYearCurrent);
    }

    if (lineamiento) {
      lineamientosSet.add(lineamiento);
      const lineamientoYearKey = `${lineamiento}||${anio}`;
      const lineamientoYearCurrent = lineamientoYearAgg.get(lineamientoYearKey) || { totalFraction: 0, count: 0 };
      lineamientoYearCurrent.totalFraction += (avance / 100);
      lineamientoYearCurrent.count += 1;
      lineamientoYearAgg.set(lineamientoYearKey, lineamientoYearCurrent);
    }

    const yearCurrent = yearAgg.get(anio) || { total: 0, count: 0 };
    yearCurrent.total += avance;
    yearCurrent.count += 1;
    yearAgg.set(anio, yearCurrent);
  });

  const years = Array.from(yearsSet).sort((a, b) => a - b);
  const macroactividades = Array.from(macroactividadesSet).sort(compareMacroactivities);
  const lineamientos = Array.from(lineamientosSet);

  const avgByMacroactividadYear = new Map();
  macroactividadYearAgg.forEach((agg, key) => {
    if (!agg.count) return;
    avgByMacroactividadYear.set(key, Number((agg.total / agg.count).toFixed(2)));
  });

  const totalMacroactividades = macroactividades.length;
  const yearlyAvgs = years
    .map((anio) => {
      const agg = yearAgg.get(anio);
      if (!agg?.count) return null;
      return Number((agg.total / agg.count).toFixed(2));
    })
    .filter((value) => value !== null && value > 0);
  const promActividadesPed = yearlyAvgs.length
    ? Number((yearlyAvgs.reduce((acc, value) => acc + value, 0) / yearlyAvgs.length).toFixed(2))
    : 0;

  let totalGeneral = 0;
  lineamientos.forEach((lineamiento) => {
    years.forEach((anio) => {
      const agg = lineamientoYearAgg.get(`${lineamiento}||${anio}`);
      if (!agg?.count) return;
      const avgFraction = agg.totalFraction / agg.count;
      totalGeneral += avgFraction * weightPerYear;
    });
  });
  const ejecucionGeneral = lineamientos.length ? Number((totalGeneral / lineamientos.length).toFixed(2)) : 0;

  const cumplimientoRows = macroactividades.map((macroactividad) => {
    const byYear = {};
    years.forEach((anio) => {
      byYear[anio] = avgByMacroactividadYear.get(`${macroactividad}||${anio}`) ?? null;
    });
    const values = Object.values(byYear).filter((value) => value !== null && value > 0);
    const total = values.length ? Number((values.reduce((acc, value) => acc + value, 0) / values.length).toFixed(2)) : 0;
    return { macroactividad, byYear, total };
  });

  const cumplimientoTotalsByYear = Object.fromEntries(
    years.map((anio) => {
      const agg = yearAgg.get(anio);
      if (!agg?.count) return [anio, null];
      const avg = agg.total / agg.count;
      return [anio, Number(avg.toFixed(2))];
    })
  );

  const ejecucionRows = macroactividades.map((macroactividad) => {
    const byYear = {};
    years.forEach((anio) => {
      const avg = avgByMacroactividadYear.get(`${macroactividad}||${anio}`);
      byYear[anio] = avg === undefined ? null : Number((((avg / 100) * weightPerYear)).toFixed(2));
    });
    const values = Object.values(byYear).filter((value) => value !== null);
    const total = values.length ? Number(values.reduce((acc, value) => acc + value, 0).toFixed(2)) : 0;
    return { macroactividad, byYear, total };
  });

  const ejecucionTotalsByYear = Object.fromEntries(
    years.map((anio) => {
      const divisor = (Array.from(lineamientosSet).filter((lineamiento) => {
        const agg = lineamientoYearAgg.get(`${lineamiento}||${anio}`);
        return Boolean(agg?.count);
      }).length) || Math.max(lineamientos.length, 1);
      const totalAnio = lineamientos.reduce((acc, lineamiento) => {
        const agg = lineamientoYearAgg.get(`${lineamiento}||${anio}`);
        if (!agg?.count) return acc;
        const avgFraction = agg.totalFraction / agg.count;
        return acc + (avgFraction * weightPerYear);
      }, 0);
      return [anio, Number((totalAnio / divisor).toFixed(2))];
    })
  );

  return {
    years,
    macroactividades,
    totalMacroactividades,
    promActividadesPed,
    ejecucionGeneral,
    cumplimientoRows,
    cumplimientoTotalsByYear,
    cumplimientoGeneral: promActividadesPed,
    ejecucionRows,
    ejecucionTotalsByYear,
    ejecucionGeneralProm: ejecucionGeneral,
    weightPerYear,
    numLineamientos: lineamientos.length || 1
  };
};

const buildObjetivosStats = (rows = []) => {
  const weightPerYear = PED_YEAR_WEIGHT;
  const yearsSet = new Set();
  const objetivosSet = new Set();
  const lineamientosSet = new Set();
  const objYearAgg = new Map();
  const objTotalAgg = new Map();
  const linYearAgg = new Map();
  const actividadesPorAnio = new Map();

  rows.forEach((row) => {
    const anio = Number(row.anio);
    const p = capStatPercent(row.avance_total) || 0;
    const obj = row.objetivo_estrategico;
    const lin = row.lineamiento_estrategico;

    if (obj) {
      objetivosSet.add(obj);
      const oTot = objTotalAgg.get(obj) || { sum: 0, count: 0 };
      oTot.sum += p / 100;
      oTot.count += 1;
      objTotalAgg.set(obj, oTot);
    }
    if (lin) lineamientosSet.add(lin);

    if (Number.isFinite(anio)) {
      yearsSet.add(anio);
      const activityKey = row.id || row.code || row.actividad;
      if (activityKey) {
        let actSet = actividadesPorAnio.get(anio);
        if (!actSet) {
          actSet = new Set();
          actividadesPorAnio.set(anio, actSet);
        }
        actSet.add(activityKey);
      }
      if (obj) {
        const key = `${obj}||${anio}`;
        const agg = objYearAgg.get(key) || { sum: 0, count: 0 };
        agg.sum += p;
        agg.count += 1;
        objYearAgg.set(key, agg);
      }
      if (lin) {
        const key = `${lin}||${anio}`;
        const agg = linYearAgg.get(key) || { sum: 0, count: 0 };
        agg.sum += p / 100;
        agg.count += 1;
        linYearAgg.set(key, agg);
      }
    }
  });

  const years = Array.from(yearsSet).sort((a, b) => a - b);
  const objetivos = Array.from(objetivosSet).sort((a, b) => String(a).localeCompare(String(b), 'es'));

  const avgByObjetivoYear = new Map();
  objYearAgg.forEach((agg, key) => {
    if (agg.count > 0) {
      avgByObjetivoYear.set(key, Number((agg.sum / agg.count).toFixed(2)));
    }
  });

  const totalActividades = Array.from(actividadesPorAnio.values()).reduce((acc, set) => acc + set.size, 0);

  const promObjetivos = objetivos.length
    ? Number((
      objetivos.reduce((acc, objetivo) => {
        const agg = objTotalAgg.get(objetivo);
        if (!agg || !agg.count) return acc;
        return acc + ((agg.sum / agg.count) * 100);
      }, 0) / objetivos.length
    ).toFixed(2))
    : 0;

  let totalGeneral = 0;
  linYearAgg.forEach((agg) => {
    if (agg.count > 0) {
      totalGeneral += (agg.sum / agg.count) * weightPerYear;
    }
  });
  const ejecucionGeneral = lineamientosSet.size ? Number((totalGeneral / lineamientosSet.size).toFixed(2)) : 0;

  const cumplimientoRows = objetivos.map((objetivo) => {
    const byYear = {};
    years.forEach((anio) => {
      const value = avgByObjetivoYear.get(`${objetivo}||${anio}`);
      byYear[anio] = value ?? null;
    });
    const values = Object.values(byYear).filter((value) => value !== null);
    const total = values.length ? Number((values.reduce((acc, value) => acc + value, 0) / values.length).toFixed(2)) : null;
    return { objetivo, byYear, total };
  });

  const cumplimientoTotalsByYear = Object.fromEntries(
    years.map((anio) => {
      const values = cumplimientoRows.map((row) => row.byYear[anio]).filter((value) => value !== null);
      const avg = values.length ? Number((values.reduce((acc, value) => acc + value, 0) / values.length).toFixed(2)) : null;
      return [anio, avg];
    })
  );
  const cumplimientoGeneral = promObjetivos;

  const ejecucionRows = objetivos.map((objetivo) => {
    const byYear = {};
    years.forEach((anio) => {
      const avg = avgByObjetivoYear.get(`${objetivo}||${anio}`);
      byYear[anio] = avg === undefined ? null : Number((((avg / 100) * weightPerYear)).toFixed(2));
    });
    const values = Object.values(byYear).filter((value) => value !== null);
    const total = values.length ? Number(values.reduce((acc, value) => acc + value, 0).toFixed(2)) : null;
    return { objetivo, byYear, total };
  });

  const ejecucionTotalsByYear = Object.fromEntries(
    years.map((anio) => {
      const values = ejecucionRows.map((row) => row.byYear[anio]).filter((value) => value !== null);
      const total = values.length ? Number((values.reduce((acc, value) => acc + value, 0) / Math.max(objetivos.length, 1)).toFixed(2)) : null;
      return [anio, total];
    })
  );
  const ejecucionGeneralProm = ejecucionGeneral;

  return {
    years,
    objetivos,
    totalActividades,
    totalObjetivos: objetivos.length,
    promObjetivos,
    ejecucionGeneral,
    cumplimientoRows,
    cumplimientoTotalsByYear,
    cumplimientoGeneral,
    ejecucionRows,
    ejecucionTotalsByYear,
    ejecucionGeneralProm,
    weightPerYear
  };
};

function SectionTitle({ title }) {
  return (
    <Box sx={{ mb: 1.5 }}>
      <Stack direction="row" spacing={1.1} alignItems="center">
        <Box sx={{ width: 5, height: 22, borderRadius: 99, bgcolor: '#3b82f6' }} />
        <Typography sx={{ fontSize: 15, fontWeight: 900, color: '#0f172a', letterSpacing: 0.4, textTransform: 'uppercase' }}>
          {title}
        </Typography>
      </Stack>
    </Box>
  );
}

const kpiProgressShimmerSx = {
  position: 'relative',
  overflow: 'hidden',
  transition: 'width 0.65s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s ease',
  '@keyframes pedKpiBarShimmer': {
    '0%': { transform: 'translateX(-120%)' },
    '100%': { transform: 'translateX(240%)' }
  },
  '&::after': {
    content: '""',
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '45%',
    background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.55) 50%, rgba(255,255,255,0) 100%)',
    animation: 'pedKpiBarShimmer 3.2s linear infinite'
  },
  '@media (prefers-reduced-motion: reduce)': {
    transition: 'none',
    '&::after': {
      animation: 'none',
      display: 'none'
    }
  }
};

const buildInteractiveKpiCardSx = ({
  borderColor,
  hoverBorderColor,
  background,
  baseShadow,
  hoverShadow,
  ambientGlow,
  iconHoverShadow,
  isDark = false
}) => ({
  position: 'relative',
  overflow: 'hidden',
  borderRadius: 3.5,
  border: `1.5px solid ${borderColor}`,
  background,
  boxShadow: baseShadow,
  transition: 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.32s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.28s ease',
  '&::before': {
    content: '""',
    position: 'absolute',
    right: -48,
    top: -48,
    width: 170,
    height: 170,
    borderRadius: '50%',
    background: ambientGlow,
    opacity: isDark ? 0.55 : 0.35,
    pointerEvents: 'none',
    transition: 'opacity 0.35s ease, transform 0.35s ease'
  },
  '&::after': {
    content: '""',
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '48%',
    background: isDark
      ? 'linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0) 100%)'
      : 'linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.75) 50%, rgba(255,255,255,0) 100%)',
    transform: 'translateX(-145%) skewX(-22deg)',
    pointerEvents: 'none',
    transition: 'transform 0.72s cubic-bezier(0.22, 1, 0.36, 1)'
  },
  '& .kpi-icon': {
    transition: 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.32s ease'
  },
  '& .kpi-value': {
    transition: 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)'
  },
  '& .kpi-top-bar': {
    transition: 'opacity 0.28s ease, box-shadow 0.28s ease'
  },
  '&:hover': {
    transform: 'translateY(-7px)',
    borderColor: hoverBorderColor,
    boxShadow: hoverShadow,
    '&::before': {
      opacity: 1,
      transform: 'scale(1.12)'
    },
    '&::after': {
      transform: 'translateX(265%) skewX(-22deg)'
    },
    '& .kpi-top-bar': {
      opacity: 1
    },
    '& .kpi-icon': {
      transform: 'scale(1.1) rotate(-3deg)',
      ...(iconHoverShadow ? { boxShadow: iconHoverShadow } : {})
    },
    '& .kpi-value': {
      transform: 'translateX(2px)'
    }
  },
  '@media (prefers-reduced-motion: reduce)': {
    transition: 'none',
    '&::after': {
      display: 'none'
    },
    '&:hover': {
      transform: 'none',
      '& .kpi-icon': {
        transform: 'none'
      },
      '& .kpi-value': {
        transform: 'none'
      }
    }
  }
});

function MetricCard({ label, value, icon, color, gradient, shadow, suffix = '' }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, md: 2.8 },
        minWidth: 0,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        ...buildInteractiveKpiCardSx({
          borderColor: `${color}28`,
          hoverBorderColor: `${color}88`,
          background: 'linear-gradient(180deg, #ffffff 0%, #f9fbff 100%)',
          baseShadow: '0 12px 30px rgba(15, 23, 42, 0.06)',
          hoverShadow: `0 22px 44px ${shadow}`,
          ambientGlow: `radial-gradient(circle, ${color}24 0%, ${color}05 58%, transparent 75%)`,
          iconHoverShadow: `0 16px 32px ${shadow}`
        })
      }}
    >
      <Box
        className="kpi-top-bar"
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 3.5,
          background: gradient,
          opacity: 0.72
        }}
      />
      <Box
        className="kpi-icon"
        sx={{
          position: 'relative',
          zIndex: 1,
          width: 58,
          height: 58,
          borderRadius: 2.5,
          display: 'grid',
          placeItems: 'center',
          background: gradient,
          boxShadow: `0 12px 25px ${shadow}`,
          mb: 1.8
        }}
      >
        {icon}
      </Box>
      <Typography sx={{ position: 'relative', zIndex: 1, fontSize: 11, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1, mb: 1, minHeight: '2.8em', lineHeight: 1.4, overflowWrap: 'anywhere' }}>
        {label}
      </Typography>
      <Typography className="kpi-value" sx={{ position: 'relative', zIndex: 1, mt: 'auto', fontSize: 'clamp(28px, 2.4vw, 40px)', lineHeight: 1, fontWeight: 900, color, letterSpacing: -1.5, fontVariantNumeric: 'tabular-nums' }}>
        {suffix ? formatPercent(value) : formatNumber(value)}
      </Typography>
    </Paper>
  );
}

function MatrixTable({
  title,
  subtitle,
  rows,
  years,
  rowKey,
  totalsByYear,
  generalTotal,
  totalLabel = 'TOTAL',
  footerNote = '',
  initialVisibleRows = null,
  loadMoreStep = 30,
  annualScaleMax = 100,
  totalScaleMax = 100
}) {
  const [visibleCount, setVisibleCount] = useState(initialVisibleRows || rows.length);

  useEffect(() => {
    setVisibleCount(initialVisibleRows || rows.length);
  }, [rows, initialVisibleRows]);

  const visibleRows = initialVisibleRows ? rows.slice(0, visibleCount) : rows;

  const normalizeToScale = useCallback((value, scaleMax = 100) => {
    const numericValue = Number(value || 0);
    const numericMax = Number(scaleMax || 100);
    if (!Number.isFinite(numericValue) || !Number.isFinite(numericMax) || numericMax <= 0) return 0;
    return Math.min(Math.max((numericValue / numericMax) * 100, 0), 100);
  }, []);

  const getMatrixTone = useCallback((value, scaleMax = 100) => {
    const normalized = normalizeToScale(value, scaleMax);
    if (normalized >= 80) return { color: '#10b981', bg: '#d1fae5', normalized };
    if (normalized >= 60) return { color: '#f59e0b', bg: '#fef3c7', normalized };
    return { color: '#ef4444', bg: '#fee2e2', normalized };
  }, [normalizeToScale]);

  const usesWeightedScale = annualScaleMax !== 100;
  const annualGreenThreshold = annualScaleMax * 0.8;
  const annualYellowThreshold = annualScaleMax * 0.6;

  const handleExport = useCallback(() => {
    if (!rows.length) return;

    const generatedAt = new Date();
    const headers = [rowKey, ...years.map(String), totalLabel];
    const exportRows = rows.map((row) => [
      row[rowKey] || '',
      ...years.map((year) => {
        const value = row.byYear?.[year];
        return value === null || value === undefined ? 0 : Number(value) / 100;
      }),
      row.total === null || row.total === undefined ? 0 : Number(row.total) / 100
    ]);
    const totalRow = [
      'PROMEDIO GENERAL',
      ...years.map((year) => {
        const value = totalsByYear?.[year];
        return value === null || value === undefined ? 0 : Number(value) / 100;
      }),
      Number(generalTotal || 0) / 100
    ];
    const aoa = [
      [title],
      [subtitle],
      [`Generado: ${generatedAt.toLocaleString('es-CO')}`],
      [],
      headers,
      ...exportRows,
      totalRow
    ];
    const worksheet = XLSXStyle.utils.aoa_to_sheet(aoa);
    const lastColumn = Math.max(0, headers.length - 1);
    const lastColumnLetter = XLSXStyle.utils.encode_col(lastColumn);
    const totalRowIndex = aoa.length - 1;

    worksheet['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: lastColumn } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: lastColumn } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: lastColumn } }
    ];

    const titleStyle = {
      font: { name: 'Calibri', sz: 16, bold: true, color: { rgb: '1E3A8A' } },
      alignment: { vertical: 'center', horizontal: 'left' }
    };
    const headerStyle = {
      font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'FFFFFF' } },
      fill: { fgColor: { rgb: '1E3A8A' } },
      alignment: { vertical: 'center', horizontal: 'center', wrapText: true },
      border: {
        top: { style: 'thin', color: { rgb: 'CBD5E1' } },
        bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
        left: { style: 'thin', color: { rgb: 'CBD5E1' } },
        right: { style: 'thin', color: { rgb: 'CBD5E1' } }
      }
    };
    const totalStyle = {
      font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: '1E3A8A' } },
      fill: { fgColor: { rgb: 'DBEAFE' } },
      alignment: { vertical: 'center', horizontal: 'center' },
      border: {
        top: { style: 'medium', color: { rgb: '1D4ED8' } },
        bottom: { style: 'medium', color: { rgb: '1D4ED8' } },
        left: { style: 'thin', color: { rgb: 'BFDBFE' } },
        right: { style: 'thin', color: { rgb: 'BFDBFE' } }
      }
    };

    if (worksheet.A1) worksheet.A1.s = titleStyle;
    for (let c = 0; c <= lastColumn; c += 1) {
      const cellRef = XLSXStyle.utils.encode_cell({ r: 4, c });
      if (worksheet[cellRef]) worksheet[cellRef].s = headerStyle;
      const totalCellRef = XLSXStyle.utils.encode_cell({ r: totalRowIndex, c });
      if (worksheet[totalCellRef]) {
        worksheet[totalCellRef].s = {
          ...totalStyle,
          alignment: c === 0 ? { vertical: 'center', horizontal: 'left' } : { vertical: 'center', horizontal: 'center' }
        };
        if (c > 0) worksheet[totalCellRef].z = '0.00%';
      }
    }

    for (let r = 5; r < totalRowIndex; r += 1) {
      for (let c = 1; c <= lastColumn; c += 1) {
        const cellRef = XLSXStyle.utils.encode_cell({ r, c });
        if (worksheet[cellRef]) {
          worksheet[cellRef].z = '0.00%';
          worksheet[cellRef].s = {
            alignment: { vertical: 'center', horizontal: 'center' },
            font: { name: 'Calibri', sz: 10 }
          };
        }
      }
    }

    worksheet['!cols'] = [{ wch: 42 }, ...years.map(() => ({ wch: 14 })), { wch: 16 }];
    const workbook = XLSXStyle.utils.book_new();
    XLSXStyle.utils.book_append_sheet(workbook, worksheet, 'Consolidado');
    const safeTitle = title.replace(/[^\w\d-_]+/g, '_').slice(0, 24);
    XLSXStyle.writeFile(workbook, `${safeTitle}_${years[0] || 'PED'}-${years[years.length - 1] || ''}.xlsx`);
  }, [rows, years, rowKey, totalLabel, totalsByYear, generalTotal, title, subtitle]);

  return (
    <Paper elevation={0} sx={{ borderRadius: 3.5, border: '1px solid #dbeafe', overflow: 'hidden', boxShadow: '0 12px 28px rgba(15,23,42,.05)' }}>
      <Box sx={{ p: { xs: 1.8, md: 2.2 }, bgcolor: 'linear-gradient(180deg,#ffffff 0%,#f8fbff 100%)', borderBottom: '1px solid #dbeafe' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
          <Typography sx={{ fontSize: 16, fontWeight: 900, color: '#1e3a8a', letterSpacing: 0.3 }}>{title}</Typography>
          <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ width: 16, height: 16, bgcolor: '#10b981', borderRadius: 1 }} />
              <Typography sx={{ fontSize: 12, color: '#047857', fontWeight: 700 }}>
                {usesWeightedScale ? `Alto >= ${formatPercent(annualGreenThreshold)}` : '>=80%'}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ width: 16, height: 16, bgcolor: '#f59e0b', borderRadius: 1 }} />
              <Typography sx={{ fontSize: 12, color: '#b45309', fontWeight: 700 }}>
                {usesWeightedScale ? `Avance ${formatPercent(annualYellowThreshold)}–${formatPercent(annualGreenThreshold)}` : '60-79%'}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Box sx={{ width: 16, height: 16, bgcolor: '#ef4444', borderRadius: 1 }} />
              <Typography sx={{ fontSize: 12, color: '#b91c1c', fontWeight: 700 }}>
                {usesWeightedScale ? `Bajo < ${formatPercent(annualYellowThreshold)}` : '<60%'}
              </Typography>
            </Stack>
            <Button
              variant="outlined"
              size="small"
              startIcon={<DownloadIcon />}
              onClick={handleExport}
              disabled={!rows.length}
              sx={{ alignSelf: { xs: 'stretch', sm: 'center' }, borderRadius: 2, px: 1.8, py: 0.75, textTransform: 'none', fontWeight: 900, whiteSpace: 'nowrap', bgcolor: 'white' }}
            >
              Exportar datos
            </Button>
          </Stack>
        </Stack>
      </Box>

      <TableContainer sx={{ maxHeight: 520 }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ minWidth: 280, fontWeight: 900, bgcolor: '#1e40af', color: 'white' }}>{rowKey}</TableCell>
              {years.map((year) => (
                <TableCell key={year} align="center" sx={{ fontWeight: 900, bgcolor: '#1e40af', color: 'white' }}>
                  <Typography sx={{ fontSize: 14, fontWeight: 900 }}>{year}</Typography>
                  <Typography sx={{ fontSize: 10, opacity: 0.85 }}>Año</Typography>
                </TableCell>
              ))}
              <TableCell align="center" sx={{ fontWeight: 900, bgcolor: '#1e40af', color: 'white' }}>{totalLabel}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visibleRows.map((row) => (
              <TableRow key={row[rowKey]} hover>
                <TableCell sx={{ fontWeight: 700, color: '#1e40af' }}>{row[rowKey]}</TableCell>
                {years.map((year) => {
                  const value = row.byYear?.[year] ?? 0;
                  const tone = getMatrixTone(value, annualScaleMax);
                  return (
                    <TableCell key={`${row[rowKey]}-${year}`} align="center" sx={{ bgcolor: tone.bg }}>
                      <Typography sx={{ fontSize: 20, fontWeight: 900, color: tone.color }}>{formatPercent(value)}</Typography>
                      <Box sx={{ mt: 0.6, height: 5, bgcolor: '#e0f2fe', borderRadius: 99, overflow: 'hidden' }}>
                        <Box sx={{ width: `${tone.normalized}%`, height: '100%', bgcolor: tone.color }} />
                      </Box>
                    </TableCell>
                  );
                })}
                <TableCell align="center" sx={{ bgcolor: getMatrixTone(row.total, totalScaleMax).bg }}>
                  <Typography sx={{ fontSize: 22, fontWeight: 900, color: getMatrixTone(row.total, totalScaleMax).color }}>
                    {formatPercent(row.total)}
                  </Typography>
                  <Box sx={{ mt: 0.6, height: 7, bgcolor: '#e0f2fe', borderRadius: 99, overflow: 'hidden' }}>
                    <Box sx={{ width: `${getMatrixTone(row.total, totalScaleMax).normalized}%`, height: '100%', bgcolor: getMatrixTone(row.total, totalScaleMax).color }} />
                  </Box>
                </TableCell>
              </TableRow>
            ))}
            <TableRow sx={{ bgcolor: '#dbeafe' }}>
              <TableCell sx={{ fontWeight: 900, color: '#1e40af' }}>PROMEDIO GENERAL</TableCell>
              {years.map((year) => {
                const value = totalsByYear[year];
                const tone = getMatrixTone(value, annualScaleMax);
                return (
                  <TableCell key={`total-${year}`} align="center" sx={{ bgcolor: tone.bg }}>
                    <Typography sx={{ fontSize: 22, fontWeight: 900, color: tone.color }}>{formatPercent(value)}</Typography>
                    <Box sx={{ mt: 0.6, height: 6, bgcolor: '#e0f2fe', borderRadius: 99, overflow: 'hidden' }}>
                      <Box sx={{ width: `${tone.normalized}%`, height: '100%', bgcolor: tone.color }} />
                    </Box>
                  </TableCell>
                );
              })}
              <TableCell align="center" sx={{ bgcolor: getMatrixTone(generalTotal, totalScaleMax).bg }}>
                <Typography sx={{ fontSize: 26, fontWeight: 900, color: getMatrixTone(generalTotal, totalScaleMax).color }}>
                  {formatPercent(generalTotal)}
                </Typography>
                <Box sx={{ mt: 0.6, height: 8, bgcolor: '#e0f2fe', borderRadius: 99, overflow: 'hidden' }}>
                  <Box sx={{ width: `${getMatrixTone(generalTotal, totalScaleMax).normalized}%`, height: '100%', bgcolor: getMatrixTone(generalTotal, totalScaleMax).color }} />
                </Box>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      {initialVisibleRows && rows.length > visibleCount && (
        <Box sx={{ px: 2, py: 1.4, borderTop: '1px solid #dbeafe', bgcolor: '#f8fbff' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }}>
            <Typography sx={{ fontSize: 12, color: '#64748b', fontWeight: 700 }}>
              Mostrando {visibleRows.length} de {rows.length} filas
            </Typography>
            <Button
              variant="outlined"
              onClick={() => setVisibleCount((prev) => Math.min(prev + loadMoreStep, rows.length))}
              sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 999 }}
            >
              {`Mostrar ${Math.min(loadMoreStep, rows.length - visibleCount)} filas más`}
            </Button>
          </Stack>
        </Box>
      )}

      {footerNote && (
        <Box sx={{ p: 1.5, bgcolor: '#f0f9ff', borderTop: '1px solid #bfdbfe' }}>
          <Typography sx={{ fontSize: 11, color: '#64748b', fontWeight: 700 }}>{footerNote}</Typography>
        </Box>
      )}
    </Paper>
  );
}

function KpiStrip({ cards }) {
  return (
    <Box sx={{ display: 'grid', gap: 1.6, gridTemplateColumns: { xs: '1fr', lg: 'repeat(3, 1fr)' } }}>
      {cards.map((card) => (
        <Paper key={card.label} elevation={0} sx={{ p: 2.2, borderRadius: 3, border: '2px solid #f1f5f9', boxShadow: '0 10px 20px rgba(0,0,0,.05)' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.3 }}>
            <Box sx={{ width: 56, height: 56, borderRadius: 2, display: 'grid', placeItems: 'center', background: card.gradient, boxShadow: `0 8px 20px ${card.shadow}` }}>
              {card.icon}
            </Box>
            <Chip label={card.badge} sx={{ bgcolor: card.badgeBg, color: card.badgeColor, fontWeight: 900, fontSize: 10 }} />
          </Stack>
          <Typography sx={{ fontSize: 11, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.6 }}>{card.label}</Typography>
          <Typography sx={{ fontSize: 40, fontWeight: 900, color: card.color, lineHeight: 1, mt: 0.7 }}>{card.value}</Typography>
          <Box sx={{ mt: 1.1, height: 9, borderRadius: 99, bgcolor: '#f1f5f9', overflow: 'hidden' }}>
            <Box sx={{ width: `${Math.min(card.progress, 100)}%`, height: '100%', background: card.gradient }} />
          </Box>
          <Typography sx={{ mt: 1, fontSize: 11, color: '#94a3b8', fontWeight: 700 }}>{card.footer}</Typography>
        </Paper>
      ))}
    </Box>
  );
}

function ObjetivosDashboard({ rows }) {
  const stats = useMemo(() => buildObjetivosStats(rows), [rows]);
  const cards = [
    {
      label: 'Total Actividades',
      value: formatNumber(stats.totalActividades),
      footer: `${stats.totalObjetivos} objetivos estratégicos`,
      progress: 100,
      color: '#1e40af',
      gradient: 'linear-gradient(135deg,#1e40af,#3b82f6)',
      shadow: 'rgba(30,64,175,.24)',
      icon: <FlagIcon sx={{ color: 'white', fontSize: 26 }} />,
      badge: 'COBERTURA PED',
      badgeBg: '#eff6ff',
      badgeColor: '#1d4ed8'
    },
    {
      label: 'Promedio Objetivos',
      value: formatPercent(stats.promObjetivos),
      footer: 'Promedio simple',
      progress: stats.promObjetivos,
      color: '#059669',
      gradient: 'linear-gradient(135deg,#059669,#10b981)',
      shadow: 'rgba(5,150,105,.24)',
      icon: <TrendingUpIcon sx={{ color: 'white', fontSize: 26 }} />,
      badge: 'CUMPLIMIENTO',
      badgeBg: '#ecfdf5',
      badgeColor: '#047857'
    },
    {
      label: 'Ejecución General',
      value: formatPercent(stats.ejecucionGeneral),
      footer: `Ponderado institucional (${stats.weightPerYear}% año)`,
      progress: stats.ejecucionGeneral,
      color: '#0891b2',
      gradient: 'linear-gradient(135deg,#0891b2,#06b6d4)',
      shadow: 'rgba(8,145,178,.24)',
      icon: <AccountTreeIcon sx={{ color: 'white', fontSize: 26 }} />,
      badge: 'AVANCE PED',
      badgeBg: '#ecfeff',
      badgeColor: '#0e7490'
    }
  ];

  return (
    <Stack spacing={2.2}>
      <KpiStrip cards={cards} />
      <MatrixTable
        title="Cumplimiento por Objetivo Estratégico"
        subtitle="Porcentaje de avance reportado por cada objetivo según el año del PED."
        rows={stats.cumplimientoRows}
        years={stats.years}
        rowKey="objetivo"
        totalsByYear={stats.cumplimientoTotalsByYear}
        generalTotal={stats.cumplimientoGeneral}
        totalLabel="PROMEDIO"
      />
      <MatrixTable
        title="Ejecución por Objetivo Estratégico"
        subtitle={`Contribución anual al Plan Estratégico de Desarrollo (${stats.weightPerYear}% por vigencia).`}
        rows={stats.ejecucionRows}
        years={stats.years}
        rowKey="objetivo"
        totalsByYear={stats.ejecucionTotalsByYear}
        generalTotal={stats.ejecucionGeneralProm}
        totalLabel="EJECUCIÓN"
        annualScaleMax={stats.weightPerYear}
      />
    </Stack>
  );
}

function LineamientosDashboard({ rows }) {
  const stats = useMemo(() => buildLineamientosStats(rows), [rows]);
  const cards = [
    {
      label: 'Total Actividades',
      value: formatNumber(stats.totalActividades),
      footer: `${stats.totalLineamientos} lineamientos estratégicos`,
      progress: 100,
      color: '#1e40af',
      gradient: 'linear-gradient(135deg,#1e40af,#3b82f6)',
      shadow: 'rgba(30,64,175,.24)',
      icon: <AccountTreeIcon sx={{ color: 'white', fontSize: 26 }} />,
      badge: 'ESTRUCTURA PED',
      badgeBg: '#eff6ff',
      badgeColor: '#1d4ed8'
    },
    {
      label: 'Promedio Lineamientos',
      value: formatPercent(stats.promLineamientos),
      footer: 'Promedio simple',
      progress: stats.promLineamientos,
      color: '#059669',
      gradient: 'linear-gradient(135deg,#059669,#10b981)',
      shadow: 'rgba(5,150,105,.24)',
      icon: <TrendingUpIcon sx={{ color: 'white', fontSize: 26 }} />,
      badge: 'CUMPLIMIENTO',
      badgeBg: '#ecfdf5',
      badgeColor: '#047857'
    },
    {
      label: 'Ejecución General',
      value: formatPercent(stats.ejecucionGeneral),
      footer: `Ponderado institucional (${stats.weightPerYear}% año)`,
      progress: stats.ejecucionGeneral,
      color: '#0891b2',
      gradient: 'linear-gradient(135deg,#0891b2,#06b6d4)',
      shadow: 'rgba(8,145,178,.24)',
      icon: <InsightsIcon sx={{ color: 'white', fontSize: 26 }} />,
      badge: 'AVANCE PED',
      badgeBg: '#ecfeff',
      badgeColor: '#0e7490'
    }
  ];

  return (
    <Stack spacing={2.2}>
      <KpiStrip cards={cards} />
      <MatrixTable
        title="Cumplimiento por Lineamiento Estratégico"
        subtitle="Porcentaje de avance promedio por lineamiento en cada vigencia del PED."
        rows={stats.cumplimientoRows}
        years={stats.years}
        rowKey="lineamiento"
        totalsByYear={stats.cumplimientoTotalsByYear}
        generalTotal={stats.cumplimientoGeneral}
        totalLabel="PROMEDIO"
      />
      <MatrixTable
        title="Ejecución por Lineamiento Estratégico"
        subtitle={`Contribución anual ponderada (${stats.weightPerYear}% por vigencia).`}
        rows={stats.ejecucionRows}
        years={stats.years}
        rowKey="lineamiento"
        totalsByYear={stats.ejecucionTotalsByYear}
        generalTotal={stats.ejecucionGeneralProm}
        totalLabel="EJECUCIÓN"
        annualScaleMax={stats.weightPerYear}
      />
    </Stack>
  );
}

function ActividadesDashboard({ rows }) {
  const stats = useMemo(() => buildActividadesStats(rows), [rows]);
  const cards = [
    {
      label: 'Total Macroactividades',
      value: formatNumber(stats.totalMacroactividades),
      footer: 'Macroactividades identificadas',
      progress: 100,
      color: '#1e40af',
      gradient: 'linear-gradient(135deg,#1e40af,#3b82f6)',
      shadow: 'rgba(30,64,175,.24)',
      icon: <ListAltIcon sx={{ color: 'white', fontSize: 26 }} />,
      badge: 'TOTAL PED',
      badgeBg: '#eff6ff',
      badgeColor: '#1d4ed8'
    },
    {
      label: 'Promedio Actividades PED',
      value: formatPercent(stats.promActividadesPed),
      footer: 'Promedio simple',
      progress: stats.promActividadesPed,
      color: '#059669',
      gradient: 'linear-gradient(135deg,#059669,#10b981)',
      shadow: 'rgba(5,150,105,.24)',
      icon: <TrendingUpIcon sx={{ color: 'white', fontSize: 26 }} />,
      badge: 'CUMPLIMIENTO',
      badgeBg: '#ecfdf5',
      badgeColor: '#047857'
    },
    {
      label: 'Ejecución General',
      value: formatPercent(stats.ejecucionGeneral),
      footer: `Ponderado institucional (${stats.weightPerYear}% año)`,
      progress: stats.ejecucionGeneral,
      color: '#0891b2',
      gradient: 'linear-gradient(135deg,#0891b2,#06b6d4)',
      shadow: 'rgba(8,145,178,.24)',
      icon: <InsightsIcon sx={{ color: 'white', fontSize: 26 }} />,
      badge: 'AVANCE PED',
      badgeBg: '#ecfeff',
      badgeColor: '#0e7490'
    }
  ];

  return (
    <Stack spacing={2.2}>
      <KpiStrip cards={cards} />
      <MatrixTable
        title="Cumplimiento por Macroactividad"
        subtitle="Porcentaje de avance por macroactividad en cada vigencia del PED."
        rows={stats.cumplimientoRows}
        years={stats.years}
        rowKey="macroactividad"
        totalsByYear={stats.cumplimientoTotalsByYear}
        generalTotal={stats.cumplimientoGeneral}
        totalLabel="PROMEDIO"
        initialVisibleRows={30}
      />
      <MatrixTable
        title="Ejecución por Macroactividad"
        subtitle={`Contribución anual calculada con ponderación de ${stats.weightPerYear}% por vigencia.`}
        rows={stats.ejecucionRows}
        years={stats.years}
        rowKey="macroactividad"
        totalsByYear={stats.ejecucionTotalsByYear}
        generalTotal={stats.ejecucionGeneralProm}
        totalLabel="EJECUCIÓN"
        initialVisibleRows={30}
        annualScaleMax={stats.weightPerYear}
      />
    </Stack>
  );
}

function EstadisticaTab({ rows, metrics }) {
  const estadoChart = useMemo(() => ([
    { label: 'Sin iniciar', total: metrics.pendientes, color: '#ef4444' },
    { label: 'En ejecución', total: metrics.enProceso, color: '#f59e0b' },
    { label: 'Finalizada con novedad', total: metrics.finalizadasConNovedad, color: '#ea580c' },
    { label: 'Completados', total: metrics.cumplidos, color: '#10b981' }
  ]), [metrics]);

  const anioChart = useMemo(() => {
    const map = new Map();
    rows.forEach((row) => {
      const key = row.anio || 'Sin año';
      const current = map.get(key) || { anio: String(key), avance: 0, total: 0 };
      current.avance += capStatPercent(row.avance_total) || 0;
      current.total += 1;
      map.set(key, current);
    });
    return Array.from(map.values())
      .map((item) => ({ anio: item.anio, avance: Number((item.avance / Math.max(item.total, 1)).toFixed(2)) }))
      .sort((a, b) => Number(a.anio) - Number(b.anio));
  }, [rows]);

  return (
    <Stack spacing={3}>
      <Box>
        <SectionTitle title="Estadística Planes de Acción" subtitle="Resumen ejecutivo de estructura, avance y ejecución general del Plan Estratégico de Desarrollo." />
        <ResponsiveMetricGrid columns={4}>
          {STRUCTURE_CARDS.map((card) => <MetricCard key={card.key} {...card} value={metrics[card.key]} />)}
        </ResponsiveMetricGrid>
      </Box>

      <Box>
        <SectionTitle title="Estado de Avance" subtitle="Semáforo general de actividades e indicadores del Plan de Acción." />
        <ResponsiveMetricGrid columns={5}>
          {STATUS_CARDS.map((card) => <MetricCard key={card.key} {...card} value={metrics[card.key]} />)}
        </ResponsiveMetricGrid>
      </Box>

      <ResponsiveMetricGrid columns={2} minCardWidth={380}>
        <Paper elevation={0} sx={{ p: { xs: 1.5, md: 1.8 }, borderRadius: 3, border: '1px solid #e2e8f0' }}>
          <SectionTitle title="Distribución por Estado" subtitle="Cantidad de registros según el avance total reportado." />
          <Box sx={{ width: '100%', height: { xs: 250, md: 280 } }}>
            <ResponsiveContainer>
              <BarChart data={estadoChart} margin={{ top: 24, right: 8, left: -8, bottom: 0 }} barCategoryGap="24%">
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                <YAxis allowDecimals={false} width={44} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} domain={[0, (dataMax) => Math.ceil(Math.max(dataMax * 1.15, 1))]} />
                <RechartsTooltip formatter={(value) => [formatNumber(value), 'Registros']} />
                <Bar dataKey="total" radius={[8, 8, 0, 0]} maxBarSize={140}>
                  {estadoChart.map((entry) => <Cell key={entry.label} fill={entry.color} />)}
                  <LabelList dataKey="total" position="top" offset={8} style={{ fontSize: 12, fontWeight: 800, fill: '#1e293b' }} formatter={(v) => formatNumber(v)} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Box>
        </Paper>

        <Paper elevation={0} sx={{ p: { xs: 1.5, md: 1.8 }, borderRadius: 3, border: '1px solid #e2e8f0' }}>
          <SectionTitle title="Avance Promedio por Año" subtitle="Promedio del avance total según el año de planeación." />
          <Box sx={{ width: '100%', height: { xs: 250, md: 280 } }}>
            <ResponsiveContainer>
              <BarChart data={anioChart} margin={{ top: 24, right: 8, left: -4, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="anio" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: '#cbd5e1' }} tickLine={false} />
                <YAxis domain={[0, 100]} width={48} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(value) => `${value}%`} />
                <RechartsTooltip formatter={(value) => [formatPercent(value), 'Avance promedio']} />
                <Bar dataKey="avance" fill="#2563eb" radius={[8, 8, 0, 0]} maxBarSize={140}>
                  <LabelList dataKey="avance" position="top" offset={8} style={{ fontSize: 12, fontWeight: 800, fill: '#1e293b' }} formatter={(v) => formatPercent(v)} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Box>
        </Paper>
      </ResponsiveMetricGrid>
    </Stack>
  );
}

function PlanesAccionTab({
  rows,
  filterKey = '',
  hasActiveFilter = true,
  availableYears = [],
  onSelectYear = null
}) {
  const [detailLimit, setDetailLimit] = useState(100);
  const [activityQuery, setActivityQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedIds, setExpandedIds] = useState(() => new Set());

  const sortedQuickYears = useMemo(
    () => [...availableYears].sort((a, b) => Number(b) - Number(a)),
    [availableYears]
  );

  const rowsSorted = useMemo(
    () => [...rows].sort((a, b) => (
      (Number(b.anio || 0) - Number(a.anio || 0))
      || String(a.dependencia || '').localeCompare(String(b.dependencia || ''), 'es')
      || String(a.code || '').localeCompare(String(b.code || ''), 'es', { numeric: true, sensitivity: 'base' })
      || String(a.actividad || a.indicador || '').localeCompare(String(b.actividad || b.indicador || ''), 'es')
    )),
    [rows]
  );

  useEffect(() => {
    setDetailLimit(100);
    setExpandedIds(new Set());
  }, [filterKey]);

  const selectedDependencia = rows.length === 1 || (rows.length > 1 && rows.every((row) => (row.dependencia || '') === (rows[0]?.dependencia || '')))
    ? (rows[0]?.dependencia || '')
    : '';
  const selectedResponsable = rows.length === 1 || (rows.length > 1 && rows.every((row) => (row.responsable || '') === (rows[0]?.responsable || '')))
    ? (rows[0]?.responsable || '')
    : '';
  const selectedAnio = rows.length === 1 || (rows.length > 1 && rows.every((row) => String(row.anio || '') === String(rows[0]?.anio || '')))
    ? (rows[0]?.anio || '')
    : '';

  const textoResponsable = selectedDependencia && selectedResponsable && selectedDependencia !== selectedResponsable
    ? `${selectedDependencia} · ${selectedResponsable}`
    : (selectedDependencia || selectedResponsable || 'Todas las Dependencias / Responsables');
  const textoAnio = selectedAnio || 'Todas las Vigencias';

  const totalPlanesAccion = new Set(rows.map((row) => row.dependencia || row.responsable).filter(Boolean)).size;
  const totalIndicadores = rows.length;
  const cumplidos = rows.filter((row) => resolveRowEstado(row) === 'Completado').length;
  const finalizadasConNovedad = rows.filter((row) => resolveRowEstado(row) === 'Finalizado con novedad').length;
  const enProceso = rows.filter((row) => resolveRowEstado(row) === 'En ejecución').length;
  const pendientes = rows.filter((row) => resolveRowEstado(row) === 'Sin iniciar').length;

  const cappedProgressRows = rows.map((row) => resolveCappedRowProgress(row));
  const valoresIP = cappedProgressRows.map((item) => item.statIp).filter((value) => value !== null);
  const valoresIIP = cappedProgressRows.map((item) => item.statIip).filter((value) => value !== null);
  const valoresTotales = cappedProgressRows.map((item) => item.statTotal).filter((value) => value !== null);

  const monitoreoIP = valoresIP.length
    ? Number((valoresIP.reduce((acc, value) => acc + value, 0) / Math.max(totalIndicadores, 1)).toFixed(2))
    : 0;
  const monitoreoIIP = valoresIIP.length
    ? Number((valoresIIP.reduce((acc, value) => acc + value, 0) / Math.max(totalIndicadores, 1)).toFixed(2))
    : 0;
  const avanceGeneral = valoresTotales.length
    ? Number((valoresTotales.reduce((acc, value) => acc + value, 0) / valoresTotales.length).toFixed(2))
    : 0;

  const pctCumplidos = totalIndicadores ? Number(((cumplidos * 100) / totalIndicadores).toFixed(1)) : 0;
  const pctFinalizadas = totalIndicadores ? Number(((finalizadasConNovedad * 100) / totalIndicadores).toFixed(1)) : 0;
  const pctEnProceso = totalIndicadores ? Number(((enProceso * 100) / totalIndicadores).toFixed(1)) : 0;
  const pctPendientes = totalIndicadores ? Number(((pendientes * 100) / totalIndicadores).toFixed(1)) : 0;

  const filteredAccordionRows = useMemo(() => {
    const q = activityQuery.trim().toLowerCase();
    return rowsSorted.filter((row) => {
      if (statusFilter !== 'all' && resolveRowEstado(row) !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        row.code,
        row.actividad,
        row.indicador,
        row.meta,
        row.macroactividad,
        row.dependencia,
        row.responsable
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rowsSorted, statusFilter, activityQuery]);

  const visibleRows = useMemo(
    () => filteredAccordionRows.slice(0, detailLimit),
    [filteredAccordionRows, detailLimit]
  );

  const allVisibleExpanded = visibleRows.length > 0 && visibleRows.every((row) => expandedIds.has(row.id));

  const toggleRowExpanded = (rowId) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  };

  const handleToggleAllExpanded = () => {
    if (allVisibleExpanded) {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        visibleRows.forEach((row) => next.delete(row.id));
        return next;
      });
      return;
    }
    setExpandedIds((prev) => {
      const next = new Set(prev);
      visibleRows.forEach((row) => next.add(row.id));
      return next;
    });
  };

  const completionCelebration = usePlanCompletionCelebration({
    enabled: Boolean(hasActiveFilter && totalIndicadores > 0),
    scopeKey: hasActiveFilter ? `tablero:${selectedDependencia || 'all'}:${selectedAnio || 'all'}` : '',
    progressNumeric: avanceGeneral,
    totalActivities: totalIndicadores
  });

  const ipTone = getActionPlanProgressTone(monitoreoIP, valoresIP.length > 0);
  const iipTone = getActionPlanProgressTone(monitoreoIIP, valoresIIP.length > 0);

  if (!hasActiveFilter) {
    return (
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, md: 5 },
          borderRadius: 4,
          border: '1px solid #dbeafe',
          background: 'linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)',
          textAlign: 'center',
          boxShadow: '0 14px 34px rgba(15, 23, 42, 0.05)'
        }}
      >
        <Box
          sx={{
            width: 56,
            height: 56,
            mx: 'auto',
            mb: 1.8,
            borderRadius: 3,
            display: 'grid',
            placeItems: 'center',
            background: 'linear-gradient(135deg, #1d4ed8, #1e3a8a)',
            boxShadow: '0 10px 22px rgba(30, 58, 138, 0.24)'
          }}
        >
          <AssignmentTurnedInIcon sx={{ color: 'white', fontSize: 28 }} />
        </Box>
        <Typography sx={{ fontSize: { xs: 19, md: 22 }, fontWeight: 900, color: '#0f172a', mb: 0.8 }}>
          Selecciona un filtro para consultar los Planes de Acción
        </Typography>
        <Typography sx={{ fontSize: 13.5, color: '#64748b', maxWidth: 640, mx: 'auto', lineHeight: 1.5 }}>
          En esta pestaña debes seleccionar al menos una Dependencia o una Vigencia / Año en los filtros superiores para visualizar estadísticas y actividades.
        </Typography>

        <Stack
          direction="row"
          spacing={1}
          justifyContent="center"
          flexWrap="wrap"
          useFlexGap
          sx={{ mt: 2.2 }}
        >
          <Chip
            size="small"
            icon={<CorporateFareIcon sx={{ fontSize: '15px !important', color: '#1d4ed8 !important' }} />}
            label="Solo Dependencia → todas las vigencias de esa dependencia"
            sx={{ bgcolor: '#eff6ff', color: '#1e3a8a', border: '1px solid #bfdbfe', fontWeight: 700, px: 0.5 }}
          />
          <Chip
            size="small"
            icon={<CalendarMonthIcon sx={{ fontSize: '15px !important', color: '#0369a1 !important' }} />}
            label="Solo Vigencia / Año → consolidado del año seleccionado"
            sx={{ bgcolor: '#f0f9ff', color: '#0369a1', border: '1px solid #bae6fd', fontWeight: 700, px: 0.5 }}
          />
          <Chip
            size="small"
            icon={<InsightsIcon sx={{ fontSize: '15px !important', color: '#059669 !important' }} />}
            label="Dependencia + Año → plan específico de la vigencia"
            sx={{ bgcolor: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0', fontWeight: 700, px: 0.5 }}
          />
        </Stack>

        {sortedQuickYears.length > 0 && typeof onSelectYear === 'function' && (
          <Stack
            direction="row"
            spacing={1}
            justifyContent="center"
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
            sx={{ mt: 2.5 }}
          >
            <Typography sx={{ fontSize: 11.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Acceso rápido por vigencia:
            </Typography>
            {sortedQuickYears.map((year) => (
              <Button
                key={year}
                size="small"
                variant="outlined"
                startIcon={<CalendarMonthIcon sx={{ fontSize: 15 }} />}
                onClick={() => onSelectYear(String(year))}
                sx={{
                  textTransform: 'none',
                  fontWeight: 800,
                  borderRadius: 999,
                  borderColor: '#93c5fd',
                  color: '#1d4ed8',
                  bgcolor: '#ffffff',
                  '&:hover': { bgcolor: '#eff6ff', borderColor: '#2563eb' }
                }}
              >
                {`Vigencia ${year}`}
              </Button>
            ))}
          </Stack>
        )}
      </Paper>
    );
  }

  if (!totalIndicadores) {
    return (
      <Paper elevation={0} sx={{ p: 5, borderRadius: 4, border: '1px solid #e2e8f0', textAlign: 'center' }}>
        <Typography sx={{ fontSize: 22, fontWeight: 900, color: '#1e3a8a', mb: 1 }}>Sin indicadores</Typography>
        <Typography sx={{ color: '#64748b' }}>
          No hay datos para los filtros seleccionados en el dashboard de plan de acción.
        </Typography>
      </Paper>
    );
  }

  return (
    <Stack spacing={2}>
      <Paper elevation={0} sx={{ borderRadius: 4, overflow: 'hidden', border: '1px solid #bfdbfe', boxShadow: '0 18px 40px rgba(30, 58, 138, 0.08)' }}>
        <Box sx={{ position: 'relative', overflow: 'hidden', p: { xs: 2.2, md: 2.6 }, background: 'linear-gradient(90deg, #1d4ed8 0%, #1e3a8a 52%, #0284c7 100%)', color: 'white' }}>
          <Box
            sx={{
              position: 'absolute',
              right: -48,
              top: -64,
              width: 220,
              height: 220,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0) 72%)',
              pointerEvents: 'none'
            }}
          />
          <Box sx={{ position: 'relative', zIndex: 1 }}>
            <Typography sx={{ fontSize: { xs: 25, md: 29 }, fontWeight: 900, lineHeight: 1.08 }}>
              Plan de Acción {textoAnio}
            </Typography>
            <Stack direction="row" spacing={0.8} alignItems="center" sx={{ mt: 0.9 }}>
              <AssignmentTurnedInIcon sx={{ color: '#fbbf24', fontSize: 20 }} />
              <Typography sx={{ fontSize: 15, fontWeight: 800, color: '#fde68a' }}>
                {textoResponsable}
              </Typography>
            </Stack>
          </Box>
        </Box>

        <Box sx={{ p: { xs: 1.5, md: 2.2 }, display: 'grid', gap: 1.6, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))', xl: 'repeat(5, minmax(0, 1fr))' }, alignItems: 'stretch', bgcolor: '#f8fafc' }}>
          <Paper
            elevation={0}
            sx={{
              p: 1.8,
              minHeight: 184,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              ...buildInteractiveKpiCardSx({
                borderColor: '#bfdbfe',
                hoverBorderColor: '#1e40af',
                background: 'linear-gradient(180deg, #ffffff 0%, #f3f8ff 100%)',
                baseShadow: '0 8px 22px rgba(30, 58, 138, 0.06)',
                hoverShadow: '0 20px 42px rgba(30, 58, 138, 0.22)',
                ambientGlow: 'radial-gradient(circle, rgba(29, 78, 216, 0.16) 0%, rgba(30, 58, 138, 0.04) 58%, transparent 76%)',
                iconHoverShadow: '0 14px 28px rgba(30, 58, 138, 0.34)'
              })
            }}
          >
            <Box
              className="kpi-top-bar"
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 3.5,
                background: 'linear-gradient(90deg, #1d4ed8 0%, #1e3a8a 52%, #0284c7 100%)',
                opacity: 0.72
              }}
            />
            <Stack direction="row" spacing={1.2} alignItems="center" sx={{ position: 'relative', zIndex: 1, mb: 0.8 }}>
              <Box
                className="kpi-icon"
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 2.5,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'linear-gradient(135deg, #1d4ed8, #1e3a8a)',
                  boxShadow: '0 10px 22px rgba(30, 58, 138, 0.28)'
                }}
              >
                <InsightsIcon sx={{ color: 'white', fontSize: 22 }} />
              </Box>
              <Typography sx={{ fontSize: 10.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: 0.7 }}>
                Total Indicadores
              </Typography>
            </Stack>
            <Stack spacing={0.9} sx={{ position: 'relative', zIndex: 1 }}>
              <Typography className="kpi-value" sx={{ fontSize: 34, lineHeight: 1, fontWeight: 900, color: '#1e3a8a', fontVariantNumeric: 'tabular-nums' }}>
                {formatNumber(totalIndicadores)}
              </Typography>
              <Stack spacing={0.55}>
                {[
                  ['Cumplidos', pctCumplidos, cumplidos, '#10b981', 'linear-gradient(90deg, #10b981, #34d399)'],
                  ['Finalizada c/ nov.', pctFinalizadas, finalizadasConNovedad, '#ea580c', 'linear-gradient(90deg, #ea580c, #fb923c)'],
                  ['En Proceso', pctEnProceso, enProceso, '#f59e0b', 'linear-gradient(90deg, #d97706, #fbbf24)'],
                  ['Pendientes', pctPendientes, pendientes, '#ef4444', 'linear-gradient(90deg, #dc2626, #f87171)']
                ].map(([label, pct, total, color, barBg]) => (
                  <Stack key={label} direction="row" spacing={1} alignItems="center">
                    <Typography sx={{ width: 84, fontSize: 9.5, color: '#64748b', fontWeight: 800, whiteSpace: 'nowrap' }}>{label}</Typography>
                    <Box sx={{ flex: 1, height: 7, borderRadius: 99, bgcolor: 'rgba(148,163,184,.18)', overflow: 'hidden' }}>
                      <Box sx={{ width: `${pct}%`, height: '100%', background: barBg, borderRadius: 99, transition: 'width 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }} />
                    </Box>
                    <Typography sx={{ minWidth: 26, textAlign: 'right', color, fontWeight: 900, fontSize: 10.5, fontVariantNumeric: 'tabular-nums' }}>{total}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Stack>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: 1.8,
              minHeight: 184,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              ...buildInteractiveKpiCardSx({
                borderColor: '#ddd6fe',
                hoverBorderColor: '#7c3aed',
                background: 'linear-gradient(180deg, #ffffff 0%, #f8f6ff 100%)',
                baseShadow: '0 8px 22px rgba(109, 40, 217, 0.06)',
                hoverShadow: '0 20px 42px rgba(124, 58, 237, 0.22)',
                ambientGlow: 'radial-gradient(circle, rgba(124, 58, 237, 0.16) 0%, rgba(124, 58, 237, 0.03) 58%, transparent 76%)',
                iconHoverShadow: '0 14px 28px rgba(124, 58, 237, 0.38)'
              })
            }}
          >
            <Box
              className="kpi-top-bar"
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 3.5,
                background: 'linear-gradient(90deg, #4f46e5 0%, #7c3aed 100%)',
                opacity: 0.72
              }}
            />
            <Stack direction="row" spacing={1.2} alignItems="center" sx={{ position: 'relative', zIndex: 1 }}>
              <Box
                className="kpi-icon"
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 2.5,
                  display: 'grid',
                  placeItems: 'center',
                  background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                  boxShadow: '0 10px 22px rgba(124, 58, 237, 0.28)'
                }}
              >
                <AssignmentTurnedInIcon sx={{ color: 'white', fontSize: 22 }} />
              </Box>
              <Typography sx={{ fontSize: 10.5, fontWeight: 900, color: '#475569', textTransform: 'uppercase', letterSpacing: 0.7 }}>
                Planes de Acción
              </Typography>
            </Stack>

            <Box sx={{ position: 'relative', zIndex: 1 }}>
              <Typography className="kpi-value" sx={{ fontSize: 36, lineHeight: 1, fontWeight: 900, color: '#6d28d9', fontVariantNumeric: 'tabular-nums' }}>
                {formatNumber(totalPlanesAccion)}
              </Typography>
              <Typography sx={{ mt: 0.65, fontSize: 11, fontWeight: 600, color: '#64748b' }}>
                Dependencias / Responsables
              </Typography>
            </Box>

            <Stack spacing={0.9} sx={{ position: 'relative', zIndex: 1 }}>
              <Chip
                size="small"
                icon={
                  <Box
                    sx={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      bgcolor: '#6366f1',
                      boxShadow: '0 0 8px #6366f1',
                      ml: '6px !important'
                    }}
                  />
                }
                label={totalPlanesAccion === 1 ? 'Plan focalizado' : 'Planes consolidados'}
                sx={{
                  alignSelf: 'flex-start',
                  height: 24,
                  fontSize: 10.5,
                  fontWeight: 800,
                  bgcolor: '#eef2ff',
                  color: '#4338ca',
                  border: '1px solid #c7d2fe'
                }}
              />
              <Box sx={{ height: 6, borderRadius: 99, bgcolor: '#ede9fe', overflow: 'hidden' }}>
                <Box
                  sx={{
                    width: '100%',
                    height: '100%',
                    borderRadius: 99,
                    background: 'linear-gradient(90deg, #6366f1 0%, #8b5cf6 100%)',
                    ...kpiProgressShimmerSx
                  }}
                />
              </Box>
            </Stack>
          </Paper>

          {[
            ['Monitoreo IP', monitoreoIP, ipTone, 'Primer Período'],
            ['Monitoreo IIP', monitoreoIIP, iipTone, 'Segundo Período']
          ].map(([label, value, tone, subtitle]) => (
            <Paper
              key={label}
              elevation={0}
              sx={{
                p: 1.8,
                minHeight: 184,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                ...buildInteractiveKpiCardSx({
                  borderColor: `${tone.color}42`,
                  hoverBorderColor: tone.color,
                  background: 'linear-gradient(180deg, #ffffff 0%, #f9fbfe 100%)',
                  baseShadow: '0 8px 22px rgba(15, 23, 42, 0.06)',
                  hoverShadow: `0 20px 42px ${tone.color}38`,
                  ambientGlow: `radial-gradient(circle, ${tone.color}24 0%, ${tone.color}04 58%, transparent 76%)`,
                  iconHoverShadow: `0 14px 28px ${tone.color}48`
                }),
                '&:hover .kpi-bar-fill': {
                  boxShadow: `0 0 12px ${tone.color}66`
                }
              }}
            >
              <Box
                className="kpi-top-bar"
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 4,
                  background: `linear-gradient(90deg, ${tone.color}, ${tone.color}cc)`,
                  opacity: 0.9
                }}
              />
              <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="flex-start" sx={{ position: 'relative', zIndex: 1, mb: 0.7 }}>
                <Box
                  className="kpi-icon"
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2.5,
                    display: 'grid',
                    placeItems: 'center',
                    background: `linear-gradient(135deg, ${tone.color}, ${tone.color}bb)`,
                    boxShadow: `0 10px 22px ${tone.color}36`
                  }}
                >
                  <CheckCircleIcon sx={{ color: 'white', fontSize: 22 }} />
                </Box>
                <Chip
                  size="small"
                  icon={
                    <Box
                      sx={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        bgcolor: tone.color,
                        ml: '6px !important'
                      }}
                    />
                  }
                  label={tone.status}
                  sx={{
                    bgcolor: tone.bg,
                    color: tone.color,
                    border: `1px solid ${tone.color}33`,
                    fontSize: 9.5,
                    fontWeight: 900,
                    height: 24
                  }}
                />
              </Stack>

              <Box sx={{ position: 'relative', zIndex: 1 }}>
                <Typography sx={{ fontSize: 10.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.7 }}>
                  {label}
                </Typography>
                <Typography className="kpi-value" sx={{ fontSize: 32, lineHeight: 1.05, fontWeight: 900, color: tone.color, mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
                  {formatPercent(value)}
                </Typography>
              </Box>

              <Box sx={{ position: 'relative', zIndex: 1 }}>
                <Typography sx={{ fontSize: 11, fontWeight: 600, color: '#64748b', mb: 0.75 }}>{subtitle}</Typography>
                <Box sx={{ height: 8, borderRadius: 99, bgcolor: '#e9eff7', overflow: 'hidden' }}>
                  <Box
                    className="kpi-bar-fill"
                    sx={{
                      width: `${Math.min(Math.max(value, 0), 100)}%`,
                      height: '100%',
                      borderRadius: 99,
                      background: `linear-gradient(90deg, ${tone.color}dd 0%, ${tone.color} 100%)`,
                      ...kpiProgressShimmerSx
                    }}
                  />
                </Box>
              </Box>
            </Paper>
          ))}

          <Paper
            elevation={0}
            sx={{
              p: 1.8,
              minHeight: 184,
              color: 'white',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              ...buildInteractiveKpiCardSx({
                borderColor: 'rgba(191, 219, 254, 0.45)',
                hoverBorderColor: '#60a5fa',
                background: 'linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 52%, #0284c7 100%)',
                baseShadow: '0 14px 30px rgba(30, 58, 138, 0.24)',
                hoverShadow: '0 24px 48px rgba(30, 58, 138, 0.34), 0 0 28px rgba(37, 99, 235, 0.24)',
                ambientGlow: 'radial-gradient(circle, rgba(96, 165, 250, 0.24) 0%, rgba(96, 165, 250, 0.04) 55%, transparent 74%)',
                iconHoverShadow: '0 10px 24px rgba(96, 165, 250, 0.32)',
                isDark: true
              })
            }}
          >
            <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="center" sx={{ position: 'relative', zIndex: 1 }}>
              <Stack direction="row" spacing={1.1} alignItems="center">
                <Box
                  className="kpi-icon"
                  sx={{
                    width: 42,
                    height: 42,
                    borderRadius: 2.5,
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: 'rgba(255,255,255,0.14)',
                    border: '1px solid rgba(255,255,255,0.28)',
                    backdropFilter: 'blur(8px)',
                    boxShadow: '0 8px 18px rgba(0,0,0,0.18)'
                  }}
                >
                  <TrendingUpIcon sx={{ color: 'white', fontSize: 22 }} />
                </Box>
                <Typography sx={{ fontSize: 10.5, fontWeight: 800, color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase', letterSpacing: 0.7 }}>
                  Avance General
                </Typography>
              </Stack>
              <Chip
                size="small"
                icon={
                  <Box
                    sx={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      bgcolor: '#38bdf8',
                      boxShadow: '0 0 8px #38bdf8',
                      ml: '6px !important'
                    }}
                  />
                }
                label="PROMEDIO"
                sx={{
                  height: 22,
                  fontSize: 9,
                  fontWeight: 900,
                  letterSpacing: 0.5,
                  bgcolor: 'rgba(255,255,255,0.14)',
                  color: '#e0f2fe',
                  border: '1px solid rgba(186,230,253,0.3)'
                }}
              />
            </Stack>

            <Typography
              className="kpi-value"
              sx={{
                position: 'relative',
                zIndex: 1,
                fontSize: 34,
                lineHeight: 1,
                fontWeight: 900,
                fontVariantNumeric: 'tabular-nums',
                textShadow: '0 4px 16px rgba(0,0,0,0.22)'
              }}
            >
              {formatPercent(avanceGeneral)}
            </Typography>

            <Box sx={{ position: 'relative', zIndex: 1 }}>
              <Box sx={{ height: 8, borderRadius: 99, bgcolor: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}>
                <Box
                  className="kpi-bar-fill"
                  sx={{
                    width: `${Math.min(avanceGeneral, 100)}%`,
                    height: '100%',
                    borderRadius: 99,
                    background: 'linear-gradient(90deg, #bae6fd 0%, #ffffff 55%, #7dd3fc 100%)',
                    boxShadow: '0 0 14px rgba(125, 211, 252, 0.55)',
                    ...kpiProgressShimmerSx
                  }}
                />
              </Box>
              <Typography sx={{ mt: 0.75, fontSize: 11, fontWeight: 600, color: 'rgba(224,242,254,0.82)' }}>
                Promedio Total
              </Typography>
            </Box>
          </Paper>
        </Box>

        <Box sx={{ px: { xs: 1.5, md: 2.2 }, py: 1.6, bgcolor: '#ffffff', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0' }}>
          <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} justifyContent="space-between" alignItems={{ xs: 'stretch', lg: 'center' }}>
            <Stack direction="row" spacing={1.2} alignItems="center" flexWrap="wrap" useFlexGap>
              <Box sx={{ width: 5, height: 24, borderRadius: 99, background: 'linear-gradient(180deg, #fbbf24, #f59e0b)' }} />
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Typography sx={{ fontSize: 15.5, fontWeight: 900, color: '#0f172a' }}>
                  Actividades del Plan de Acción
                </Typography>
                <Chip
                  size="small"
                  label={
                    filteredAccordionRows.length !== totalIndicadores
                      ? `${formatNumber(filteredAccordionRows.length)} de ${formatNumber(totalIndicadores)}`
                      : `${formatNumber(totalIndicadores)} actividades`
                  }
                  sx={{ height: 22, fontSize: 11, fontWeight: 800, bgcolor: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe' }}
                />
              </Stack>
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'stretch', sm: 'center' }}>
              <TextField
                size="small"
                placeholder="Buscar código, actividad o indicador..."
                value={activityQuery}
                onChange={(e) => setActivityQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#94a3b8', fontSize: 18 }} />
                    </InputAdornment>
                  ),
                  sx: { borderRadius: 2, fontSize: 12.5, bgcolor: '#f8fafc', minWidth: { xs: '100%', sm: 250 } }
                }}
              />
              <Button
                size="small"
                variant="outlined"
                startIcon={allVisibleExpanded ? <UnfoldLessIcon fontSize="small" /> : <UnfoldMoreIcon fontSize="small" />}
                onClick={handleToggleAllExpanded}
                disabled={visibleRows.length === 0}
                sx={{
                  textTransform: 'none',
                  fontWeight: 800,
                  borderRadius: 2,
                  whiteSpace: 'nowrap',
                  borderColor: '#93c5fd',
                  color: '#1e40af',
                  bgcolor: '#f8fafc',
                  '&:hover': { bgcolor: '#eff6ff', borderColor: '#1e40af' }
                }}
              >
                {allVisibleExpanded ? 'Contraer todo' : 'Expandir todo'}
              </Button>
            </Stack>
          </Stack>

          <Stack direction="row" spacing={0.8} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 1.4 }}>
            {[
              { key: 'all', label: `Todas (${totalIndicadores})`, activeBg: '#1e40af', activeColor: '#ffffff' },
              { key: 'Completado', label: `Cumplidos (${cumplidos})`, activeBg: '#059669', activeColor: '#ffffff' },
              { key: 'Finalizado con novedad', label: `Finalizada con novedad (${finalizadasConNovedad})`, activeBg: '#d97706', activeColor: '#ffffff' },
              { key: 'En ejecución', label: `En Proceso (${enProceso})`, activeBg: '#d97706', activeColor: '#ffffff' },
              { key: 'Sin iniciar', label: `Pendientes (${pendientes})`, activeBg: '#dc2626', activeColor: '#ffffff' }
            ].map((pill) => {
              const active = statusFilter === pill.key;
              return (
                <Chip
                  key={pill.key}
                  size="small"
                  label={pill.label}
                  onClick={() => setStatusFilter(pill.key)}
                  sx={{
                    height: 25,
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                    bgcolor: active ? pill.activeBg : '#f1f5f9',
                    color: active ? pill.activeColor : '#475569',
                    border: active ? 'none' : '1px solid #e2e8f0',
                    '&:hover': {
                      bgcolor: active ? pill.activeBg : '#e2e8f0'
                    }
                  }}
                />
              );
            })}
          </Stack>
        </Box>

        <Box sx={{ p: { xs: 1.2, md: 1.8 }, bgcolor: '#f8fafc' }}>
          <Box
            sx={{
              display: { xs: 'none', md: 'grid' },
              gridTemplateColumns: '112px minmax(0, 1fr) 96px 96px 110px 176px 34px',
              gap: 1.5,
              px: 1.75,
              py: 1.25,
              mb: 1.1,
              borderRadius: 2.5,
              background: 'linear-gradient(90deg, #1d4ed8 0%, #1e3a8a 52%, #0284c7 100%)',
              border: '1px solid #1e40af',
              boxShadow: '0 6px 16px rgba(30, 58, 138, 0.20)'
            }}
          >
            <Typography sx={{ fontSize: 11, fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: 0.6 }}>Código</Typography>
            <Typography sx={{ fontSize: 11, fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: 0.6 }}>Actividad</Typography>
            <Typography align="center" sx={{ fontSize: 11, fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: 0.6 }}>Seg. 1 (IP)</Typography>
            <Typography align="center" sx={{ fontSize: 11, fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: 0.6 }}>Seg. 2 (IIP)</Typography>
            <Typography align="center" sx={{ fontSize: 11, fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: 0.6 }}>Avance Total</Typography>
            <Typography align="center" sx={{ fontSize: 11, fontWeight: 800, color: '#ffffff', textTransform: 'uppercase', letterSpacing: 0.6 }}>Estado</Typography>
            <Box />
          </Box>

          {visibleRows.length === 0 ? (
            <Paper elevation={0} sx={{ p: 4, borderRadius: 3, border: '1px dashed #cbd5e1', textAlign: 'center', bgcolor: '#ffffff' }}>
              <Typography sx={{ fontSize: 15, fontWeight: 900, color: '#1e3a8a', mb: 0.5 }}>
                Sin coincidencias en las actividades
              </Typography>
              <Typography sx={{ fontSize: 12.5, color: '#64748b', mb: 1.5 }}>
                Ajusta el texto de búsqueda o el filtro de estado para visualizar las actividades del plan.
              </Typography>
              <Button
                size="small"
                variant="outlined"
                onClick={() => { setActivityQuery(''); setStatusFilter('all'); }}
                sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2 }}
              >
                Limpiar filtros de actividades
              </Button>
            </Paper>
          ) : (
            <Stack spacing={0.9}>
              {visibleRows.map((row) => {
                const ip = percent(row.avance_ip) || 0;
                const iipReal = percent(row.avance_iip) || 0;
                const esAutoIip = ip >= 100 && !row.s2_registrado && iipReal <= 0;
                const iip = esAutoIip ? 100 : iipReal;
                const total = percent(row.avance_total) || 0;
                const isOverachieved = total > 100;
                const totalTone = getActionPlanProgressTone(total);
                const ipTone = getActionPlanProgressTone(ip);
                const iipTone = esAutoIip ? getActionPlanProgressTone(100) : getActionPlanProgressTone(iip);
                const rowEstado = resolveRowEstado(row);
                const isFinalizadaConNovedad = rowEstado === 'Finalizado con novedad';
                const rowEstadoLabel = rowEstado === 'Completado'
                  ? 'Cumplido'
                  : isFinalizadaConNovedad
                    ? 'Finalizada con novedad'
                    : rowEstado === 'En ejecución'
                      ? 'En Proceso'
                      : 'Pendiente';
                const rowEstadoChipSx = rowEstado === 'Completado'
                  ? { bgcolor: '#d1fae5', color: '#059669', border: '1px solid #6ee7b7' }
                  : isFinalizadaConNovedad
                    ? { bgcolor: '#fffbeb', color: '#b45309', border: '1px solid #fcd34d' }
                    : rowEstado === 'En ejecución'
                      ? { bgcolor: '#fef3c7', color: '#b45309', border: '1px solid #fcd34d' }
                      : { bgcolor: '#f1f5f9', color: '#64748b', border: '1px solid #cbd5e1' };
                const isExpanded = expandedIds.has(row.id);
                const gapRemaining = Number(Math.max(0, 100 - total).toFixed(2));
                const novedadTooltip = row.novedad_detalle || `Segundo seguimiento registrado con avance general del ${formatPercent(total)} (faltante ${formatPercent(gapRemaining)}). Planeación y Efectividad puede ajustar o subsanar desde su perfil.`;
                const showContextChip = !selectedDependencia || !selectedAnio;

                return (
                  <Paper
                    key={row.id}
                    elevation={0}
                    sx={{
                      borderRadius: 2.5,
                      border: isExpanded ? '1px solid #93c5fd' : '1px solid #e2e8f0',
                      borderLeft: `4px solid ${totalTone.color}`,
                      bgcolor: '#ffffff',
                      boxShadow: isExpanded ? '0 8px 24px rgba(37,99,235,0.08)' : '0 1px 4px rgba(15,23,42,0.03)',
                      overflow: 'hidden',
                      transition: 'border-color 0.2s ease, box-shadow 0.2s ease'
                    }}
                  >
                    <Box
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      onClick={() => toggleRowExpanded(row.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleRowExpanded(row.id);
                        }
                      }}
                      sx={{
                        px: { xs: 1.4, md: 1.75 },
                        py: { xs: 1.2, md: 1.1 },
                        cursor: 'pointer',
                        display: 'grid',
                        gap: { xs: 1, md: 1.5 },
                        alignItems: 'center',
                        gridTemplateColumns: { xs: '1fr', md: '112px minmax(0, 1fr) 96px 96px 110px 176px 34px' },
                        bgcolor: isExpanded ? '#f8fbff' : '#ffffff',
                        '&:hover': { bgcolor: '#f8fbff' },
                        '&:focus-visible': { outline: '2px solid #2563eb', outlineOffset: -2 }
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ display: { xs: 'flex', md: 'block' } }}>
                        <Chip
                          size="small"
                          label={row.code || '#'}
                          sx={{
                            height: 24,
                            fontFamily: 'monospace',
                            fontWeight: 800,
                            fontSize: 11,
                            bgcolor: '#eff6ff',
                            color: '#1e3a8a',
                            border: '1px solid #dbeafe'
                          }}
                        />
                        <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 0.6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <Chip
                            label={rowEstadoLabel}
                            icon={isFinalizadaConNovedad ? <WarningAmberIcon sx={{ fontSize: '13px !important', color: '#b45309 !important' }} /> : undefined}
                            size="small"
                            sx={{ height: 22, fontWeight: 800, fontSize: 10, ...rowEstadoChipSx }}
                          />
                          <KeyboardArrowDownIcon
                            fontSize="small"
                            sx={{
                              color: '#64748b',
                              transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                              transition: 'transform 0.2s ease'
                            }}
                          />
                        </Box>
                      </Stack>

                      <Box sx={{ minWidth: 0 }}>
                        {showContextChip && (
                          <Typography sx={{ fontSize: 10.5, fontWeight: 800, color: '#2563eb', mb: 0.2 }}>
                            {`${row.dependencia || row.responsable || 'Sin asignar'} · ${row.anio || 'Año'}`}
                          </Typography>
                        )}
                        <Typography
                          sx={{
                            fontSize: 13,
                            fontWeight: 400,
                            color: '#1e293b',
                            lineHeight: 1.45,
                            whiteSpace: 'normal',
                            overflowWrap: 'anywhere'
                          }}
                        >
                          {row.actividad || row.indicador || '—'}
                        </Typography>
                      </Box>

                      <Box sx={{ display: { xs: 'grid', md: 'contents' }, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 1 }}>
                        <Box sx={{ textAlign: { xs: 'left', md: 'center' } }}>
                          <Typography sx={{ display: { xs: 'block', md: 'none' }, fontSize: 9.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                            Seg. 1 (IP)
                          </Typography>
                          <Typography sx={{ fontSize: 12.5, fontWeight: 900, color: ipTone.color, lineHeight: 1.15 }}>
                            {formatPercent(ip)}
                          </Typography>
                          <Box sx={{ mt: 0.45, height: 4, borderRadius: 99, bgcolor: '#e2e8f0', overflow: 'hidden' }}>
                            <Box sx={{ width: `${Math.min(Math.max(ip, 0), 100)}%`, height: '100%', bgcolor: ip > 0 ? ipTone.color : '#e2e8f0' }} />
                          </Box>
                        </Box>

                        <Box sx={{ textAlign: { xs: 'left', md: 'center' } }}>
                          <Typography sx={{ display: { xs: 'block', md: 'none' }, fontSize: 9.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                            Seg. 2 (IIP)
                          </Typography>
                          <Stack direction="row" spacing={0.4} justifyContent={{ xs: 'flex-start', md: 'center' }} alignItems="center">
                            <Typography sx={{ fontSize: 12.5, fontWeight: 900, color: iipTone.color, lineHeight: 1.15 }}>
                              {formatPercent(iip)}
                            </Typography>
                            {esAutoIip && (
                              <Box component="span" sx={{ px: 0.45, py: 0.1, borderRadius: 0.8, bgcolor: '#3b82f6', color: '#ffffff', fontSize: 8.5, fontWeight: 900 }}>
                                AUTO
                              </Box>
                            )}
                          </Stack>
                          <Box sx={{ mt: 0.45, height: 4, borderRadius: 99, bgcolor: '#e2e8f0', overflow: 'hidden' }}>
                            <Box sx={{ width: `${Math.min(Math.max(iip, 0), 100)}%`, height: '100%', bgcolor: iip > 0 ? iipTone.color : '#e2e8f0' }} />
                          </Box>
                        </Box>

                        <Tooltip
                          title={isOverachieved ? 'Sobrecumplimiento (>100%): Verificar y aumentar línea base de meta para próximas actividades' : ''}
                          arrow
                        >
                          <Box
                            sx={{
                              px: 1,
                              py: 0.45,
                              borderRadius: 1.8,
                              bgcolor: isOverachieved ? '#ecfdf5' : totalTone.bg,
                              border: isOverachieved ? '1.5px dashed #f59e0b' : `1px solid ${totalTone.color}38`,
                              textAlign: { xs: 'left', md: 'center' }
                            }}
                          >
                            <Typography sx={{ display: { xs: 'block', md: 'none' }, fontSize: 9.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase' }}>
                              Avance Total
                            </Typography>
                            <Stack direction="row" spacing={0.35} alignItems="center" justifyContent={{ xs: 'flex-start', md: 'center' }}>
                              {isOverachieved && <WarningAmberIcon sx={{ fontSize: 14, color: '#b45309' }} />}
                              <Typography sx={{ fontSize: 13, fontWeight: 900, color: isOverachieved ? '#065f46' : totalTone.color, lineHeight: 1.15 }}>
                                {formatPercent(total)}
                              </Typography>
                            </Stack>
                            <Box sx={{ mt: 0.4, height: 4, borderRadius: 99, bgcolor: 'rgba(148,163,184,.25)', overflow: 'hidden' }}>
                              <Box sx={{ width: `${Math.min(Math.max(total, 0), 100)}%`, height: '100%', bgcolor: total > 0 ? totalTone.color : '#cbd5e1' }} />
                            </Box>
                          </Box>
                        </Tooltip>
                      </Box>

                      <Box sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'center' }}>
                        <Tooltip title={isFinalizadaConNovedad ? novedadTooltip : ''} arrow>
                          <Chip
                            label={rowEstadoLabel}
                            icon={isFinalizadaConNovedad ? <WarningAmberIcon sx={{ fontSize: '13px !important', color: '#b45309 !important' }} /> : undefined}
                            size="small"
                            sx={{ height: 24, fontWeight: 800, fontSize: 10.5, ...rowEstadoChipSx }}
                          />
                        </Tooltip>
                      </Box>

                      <Box sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'center', color: isExpanded ? '#1d4ed8' : '#64748b' }}>
                        <KeyboardArrowDownIcon
                          sx={{
                            fontSize: 22,
                            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.2s ease'
                          }}
                        />
                      </Box>
                    </Box>

                    <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                      <Box sx={{ px: { xs: 1.5, md: 2.2 }, py: { xs: 1.5, md: 2 }, bgcolor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
                        {isFinalizadaConNovedad && (
                          <Alert
                            severity="warning"
                            icon={<WarningAmberIcon fontSize="small" />}
                            sx={{
                              mb: 1.35,
                              borderRadius: 2,
                              py: 0.4,
                              border: '1px solid #fcd34d',
                              bgcolor: '#fffbeb',
                              '& .MuiAlert-message': { fontSize: 12, color: '#78350f' }
                            }}
                          >
                            <strong>Finalizada con novedad:</strong> Se registró el segundo seguimiento con un avance general de{' '}
                            <strong>{formatPercent(total)}</strong> (faltante <strong>{formatPercent(gapRemaining)}</strong>). Planeación y Efectividad puede ajustar o subsanar la valoración en cualquier momento desde su perfil.
                          </Alert>
                        )}
                        {isOverachieved && (
                          <Alert
                            severity="info"
                            icon={<TrendingUpIcon fontSize="small" />}
                            sx={{
                              mb: 1.35,
                              borderRadius: 2,
                              py: 0.4,
                              border: '1px solid #6ee7b7',
                              bgcolor: '#ecfdf5',
                              '& .MuiAlert-icon': { color: '#059669' },
                              '& .MuiAlert-message': { fontSize: 12, color: '#065f46' }
                            }}
                          >
                            <strong>Sobrecumplimiento de meta ({formatPercent(total)}):</strong> Verificar y aumentar línea base de meta para próximas actividades.
                          </Alert>
                        )}
                        <Stack direction="row" spacing={0.8} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                          <Chip
                            size="small"
                            icon={<EventNoteIcon sx={{ fontSize: '14px !important', color: '#1e40af !important' }} />}
                            label={`Plazo: ${formatShortDateRange(row.starts_on, row.ends_on)}`}
                            sx={{ height: 24, fontSize: 11, fontWeight: 800, bgcolor: '#eff6ff', color: '#1e3a8a', border: '1px solid #bfdbfe' }}
                          />
                          {row.macroactividad && row.macroactividad !== row.code && (
                            <Chip
                              size="small"
                              label={`Macroactividad: ${row.macroactividad}`}
                              sx={{ height: 24, fontSize: 11, fontWeight: 700, bgcolor: '#ffffff', color: '#334155', border: '1px solid #cbd5e1' }}
                            />
                          )}
                          {row.tipo_indicador && row.tipo_indicador !== '—' && (
                            <Chip
                              size="small"
                              label={`Tipo: ${row.tipo_indicador}`}
                              sx={{ height: 24, fontSize: 11, fontWeight: 700, bgcolor: '#ffffff', color: '#475569', border: '1px solid #cbd5e1' }}
                            />
                          )}
                          <Chip
                            size="small"
                            label={`${row.dependencia || 'Dependencia'} · ${row.responsable || 'Responsable'}`}
                            sx={{ height: 24, fontSize: 11, fontWeight: 700, bgcolor: '#ffffff', color: '#475569', border: '1px solid #cbd5e1' }}
                          />
                        </Stack>

                        <Box sx={{ display: 'grid', gap: 1.25, gridTemplateColumns: { xs: '1fr', lg: 'minmax(260px, 0.9fr) minmax(0, 1.5fr)' }, alignItems: 'stretch' }}>
                          <Paper elevation={0} sx={{ p: 1.5, borderRadius: 2.5, bgcolor: '#ffffff', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 1.1 }}>
                            <Typography sx={{ fontSize: 10, fontWeight: 900, color: '#1e40af', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                              Alineación Estratégica PED
                            </Typography>
                            <Box>
                              <Typography sx={{ fontSize: 10, fontWeight: 900, color: '#64748b', textTransform: 'uppercase' }}>
                                Objetivo Estratégico
                              </Typography>
                              <Typography sx={{ mt: 0.25, fontSize: 12, lineHeight: 1.4, color: '#334155' }}>
                                {row.objetivo_estrategico || '—'}
                              </Typography>
                            </Box>
                            <Box>
                              <Typography sx={{ fontSize: 10, fontWeight: 900, color: '#64748b', textTransform: 'uppercase' }}>
                                Lineamiento Estratégico
                              </Typography>
                              <Typography sx={{ mt: 0.25, fontSize: 12, lineHeight: 1.4, color: '#334155' }}>
                                {row.lineamiento_estrategico || '—'}
                              </Typography>
                            </Box>
                          </Paper>

                          <Stack spacing={1.1}>
                            <Paper elevation={0} sx={{ p: 1.4, borderRadius: 2.5, bgcolor: '#eff6ff', border: '1px solid #bfdbfe' }}>
                              <Box sx={{ display: 'grid', gap: 1.2, gridTemplateColumns: { xs: '1fr', sm: '1.35fr 1fr' } }}>
                                <Box>
                                  <Typography sx={{ fontSize: 10, fontWeight: 900, color: '#475569', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                    Indicador
                                  </Typography>
                                  <Typography sx={{ mt: 0.25, fontSize: 12.5, fontWeight: 800, color: '#0f172a', lineHeight: 1.35, overflowWrap: 'anywhere' }}>
                                    {row.indicador || '—'}
                                  </Typography>
                                </Box>
                                <Box>
                                  <Typography sx={{ fontSize: 10, fontWeight: 900, color: '#475569', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                    Meta
                                  </Typography>
                                  <Typography sx={{ mt: 0.25, fontSize: 12.5, fontWeight: 900, color: '#1e40af', lineHeight: 1.35, overflowWrap: 'anywhere' }}>
                                    {row.meta || '—'}
                                  </Typography>
                                </Box>
                              </Box>
                            </Paper>

                            <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' } }}>
                              {[
                                {
                                  title: 'Seguimiento 1 (1 Ene - 31 Jul)',
                                  value: ip,
                                  tone: ipTone,
                                  auto: false,
                                  observation: row.observaciones_ip
                                },
                                {
                                  title: 'Seguimiento 2 (1 Ago - 31 Dic)',
                                  value: iip,
                                  tone: iipTone,
                                  auto: esAutoIip,
                                  observation: row.observaciones_iip
                                }
                              ].map((cut) => (
                                <Paper key={cut.title} elevation={0} sx={{ p: 1.25, borderRadius: 2.5, bgcolor: '#ffffff', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 0.6 }}>
                                  <Typography sx={{ fontSize: 9.5, fontWeight: 900, color: '#64748b', textTransform: 'uppercase' }}>
                                    {cut.title}{' '}
                                    {cut.auto ? (
                                      <Box component="span" sx={{ px: 0.5, py: 0.1, borderRadius: 1, bgcolor: '#3b82f6', color: '#ffffff', fontSize: 9 }}>
                                        AUTO
                                      </Box>
                                    ) : null}
                                  </Typography>
                                  <Typography sx={{ fontSize: 20, fontWeight: 900, color: cut.tone.color, lineHeight: 1.1 }}>
                                    {formatPercent(cut.value)}
                                  </Typography>
                                  <Box sx={{ height: 4, borderRadius: 99, bgcolor: '#e2e8f0', overflow: 'hidden' }}>
                                    <Box sx={{ width: `${Math.min(Math.max(cut.value, 0), 100)}%`, height: '100%', bgcolor: cut.value > 0 ? cut.tone.color : '#e2e8f0' }} />
                                  </Box>
                                  <Typography
                                    sx={{
                                      mt: 0.3,
                                      fontSize: 11.5,
                                      lineHeight: 1.35,
                                      color: cut.observation ? '#334155' : '#94a3b8',
                                      fontStyle: cut.observation ? 'normal' : 'italic',
                                      overflowWrap: 'anywhere'
                                    }}
                                  >
                                    {cut.observation || 'Sin observaciones registradas'}
                                  </Typography>
                                </Paper>
                              ))}

                              <Paper elevation={0} sx={{ p: 1.25, borderRadius: 2.5, bgcolor: totalTone.bg, border: `1px solid ${totalTone.color}40`, display: 'flex', flexDirection: 'column', gap: 0.6 }}>
                                <Typography sx={{ fontSize: 9.5, fontWeight: 900, color: '#475569', textTransform: 'uppercase' }}>
                                  Avance Total
                                </Typography>
                                <Typography sx={{ fontSize: 21, fontWeight: 900, color: totalTone.color, lineHeight: 1.1 }}>
                                  {formatPercent(total)}
                                </Typography>
                                <Box sx={{ height: 4, borderRadius: 99, bgcolor: 'rgba(148,163,184,.25)', overflow: 'hidden' }}>
                                  <Box sx={{ width: `${Math.min(Math.max(total, 0), 100)}%`, height: '100%', bgcolor: total > 0 ? totalTone.color : '#cbd5e1' }} />
                                </Box>
                                <Typography sx={{ mt: 0.3, fontSize: 11.5, fontWeight: 800, color: totalTone.color }}>
                                  {total > 100
                                    ? 'Verificar y aumentar línea base de meta para próximas actividades'
                                    : total >= 100
                                      ? 'Meta cumplida al 100%'
                                      : isFinalizadaConNovedad
                                        ? `Finalizada con novedad · Falta ${formatPercent(gapRemaining)}`
                                        : `Falta ${formatPercent(gapRemaining)} para completar`}
                                </Typography>
                              </Paper>
                            </Box>
                          </Stack>
                        </Box>
                      </Box>
                    </Collapse>
                  </Paper>
                );
              })}
            </Stack>
          )}

          {filteredAccordionRows.length > detailLimit && (
            <Stack direction="row" spacing={1.2} justifyContent="center" flexWrap="wrap" sx={{ mt: 2 }}>
              <Button
                variant="outlined"
                onClick={() => setDetailLimit((prev) => prev + 100)}
                sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 999 }}
              >
                {`Mostrar 100 más (${filteredAccordionRows.length - detailLimit} restantes)`}
              </Button>
              <Button
                variant="text"
                onClick={() => setDetailLimit(filteredAccordionRows.length)}
                sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 999 }}
              >
                {`Mostrar todas (${formatNumber(filteredAccordionRows.length)})`}
              </Button>
            </Stack>
          )}
        </Box>
      </Paper>

      <ActionPlanCompletionCelebration
        open={completionCelebration.open}
        onClose={completionCelebration.close}
        planTitle={`Plan de Acción ${textoAnio}`}
        dependencyName={textoResponsable}
        year={selectedAnio || ''}
        completedActivities={cumplidos}
        totalActivities={totalIndicadores}
      />
    </Stack>
  );
}

function SeguimientoTabV2({ rows, filtersNode }) {
  const [subTab, setSubTab] = useState('objetivos');

  return (
    <Stack spacing={2.2}>
      <Paper elevation={0} sx={{ p: { xs: 1.5, md: 2 }, borderRadius: 3.5, border: '1px solid #dbeafe', bgcolor: '#ffffff', boxShadow: '0 8px 24px rgba(15,23,42,.03)' }}>
        <SectionTitle
          title="Seguimiento Planes de Acción"
          subtitle={
            subTab === 'objetivos'
              ? 'Monitoreo estratégico del PED por objetivos.'
              : subTab === 'lineamientos'
                ? 'Monitoreo estratégico del PED por lineamientos.'
                : 'Monitoreo estratégico del PED por macroactividades.'
          }
        />
        <Paper elevation={0} sx={{ p: 0.8, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#f8fafc', mt: 1 }}>
          <Tabs
            value={subTab}
            onChange={(_, next) => setSubTab(next)}
            variant="fullWidth"
            sx={{
              minHeight: 46,
              '& .MuiTabs-indicator': { height: 0 },
              '& .MuiTab-root': {
                textTransform: 'none',
                fontWeight: 800,
                minHeight: 42,
                borderRadius: 2,
                color: '#64748b'
              },
              '& .MuiTab-root.Mui-selected': {
                color: '#1d4ed8',
                bgcolor: '#ffffff',
                boxShadow: '0 4px 12px rgba(15,23,42,.06)'
              }
            }}
          >
            <Tab value="objetivos" icon={<FlagIcon fontSize="small" />} iconPosition="start" label="PED por Objetivos" />
            <Tab value="lineamientos" icon={<AccountTreeIcon fontSize="small" />} iconPosition="start" label="PED por Lineamientos" />
            <Tab value="actividades" icon={<ListAltIcon fontSize="small" />} iconPosition="start" label="PED por Macroactividades" />
          </Tabs>
        </Paper>
      </Paper>

      {filtersNode}

      {subTab === 'objetivos' && <ObjetivosDashboard rows={rows} />}
      {subTab === 'lineamientos' && <LineamientosDashboard rows={rows} />}
      {subTab === 'actividades' && <ActividadesDashboard rows={rows} />}
    </Stack>
  );
}

function DependenciesTab({ dependencies = [], search = '', onSearchChange }) {
  const filtered = useMemo(() => {
    if (!search.trim()) return dependencies;
    const q = search.toLowerCase().trim();
    return dependencies.filter(
      (dep) =>
        dep.name?.toLowerCase().includes(q) ||
        (dep.responsible && dep.responsible.toLowerCase().includes(q)) ||
        (dep.code && dep.code.toLowerCase().includes(q))
    );
  }, [dependencies, search]);

  return (
    <Stack spacing={2.2}>
      <Paper elevation={0} sx={{ p: 2, borderRadius: 3, border: '1px solid #dbeafe', bgcolor: '#ffffff' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ md: 'center' }}>
          <Typography variant="h6" sx={{ fontWeight: 900, color: '#1e3a8a', fontSize: 17 }}>
            Planes de Acción por Dependencia ({dependencies.length})
          </Typography>
          <TextField
            size="small"
            placeholder="Buscar por dependencia o responsable..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ color: '#94a3b8', fontSize: 20 }} />
                </InputAdornment>
              )
            }}
            sx={{ minWidth: { xs: '100%', md: 320 } }}
          />
        </Stack>
      </Paper>

      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 600 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 900, bgcolor: '#1e40af', color: 'white' }}>Código</TableCell>
                <TableCell sx={{ fontWeight: 900, bgcolor: '#1e40af', color: 'white' }}>Dependencia</TableCell>
                <TableCell sx={{ fontWeight: 900, bgcolor: '#1e40af', color: 'white' }}>Responsable</TableCell>
                <TableCell align="center" sx={{ fontWeight: 900, bgcolor: '#1e40af', color: 'white' }}>Planes</TableCell>
                <TableCell align="center" sx={{ fontWeight: 900, bgcolor: '#1e40af', color: 'white' }}>Actividades</TableCell>
                <TableCell align="center" sx={{ fontWeight: 900, bgcolor: '#1e40af', color: 'white', minWidth: 160 }}>Avance Promedio</TableCell>
                <TableCell align="center" sx={{ fontWeight: 900, bgcolor: '#1e40af', color: 'white' }}>Estado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((dep) => {
                const avg = dep.avgProgress || 0;
                const statusColor = avg >= 80 ? '#10b981' : avg >= 50 ? '#f59e0b' : '#ef4444';
                return (
                  <TableRow key={dep.id || dep.name} hover>
                    <TableCell sx={{ fontWeight: 800, color: '#64748b', fontSize: 12 }}>
                      {dep.code || dep.planCodes?.[0] || '—'}
                    </TableCell>
                    <TableCell sx={{ fontWeight: 800, color: '#1e3a8a' }}>
                      {dep.name}
                    </TableCell>
                    <TableCell sx={{ color: '#475569', fontSize: 13 }}>
                      {dep.responsible || '—'}
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: 800 }}>
                      {dep.plansCount || 0}
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: 800 }}>
                      {dep.activitiesCount || 0}
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Box sx={{ flex: 1, height: 7, bgcolor: '#e2e8f0', borderRadius: 99, overflow: 'hidden' }}>
                          <Box sx={{ width: `${Math.min(avg, 100)}%`, height: '100%', bgcolor: statusColor }} />
                        </Box>
                        <Typography sx={{ minWidth: 46, fontSize: 12.5, fontWeight: 900, color: statusColor }}>
                          {formatPercent(avg)}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={avg >= 80 ? 'Óptimo' : avg >= 50 ? 'En Proceso' : avg > 0 ? 'Iniciando' : 'Sin Iniciar'}
                        size="small"
                        sx={{
                          fontWeight: 800,
                          fontSize: 10.5,
                          bgcolor: `${statusColor}18`,
                          color: statusColor
                        }}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Stack>
  );
}

const CLIENT_PREFETCH_TTL_MS = 10000;
const LIVE_REFRESH_INTERVAL_MS = 15000;
const PED_STATS_UPDATED_EVENT = 'siac:ped-statistics-updated';
const PED_STATS_STORAGE_KEY = 'siac:ped-statistics-updated-at';

const clientStatsCache = new Map();
let inflightDefaultPromise = null;

const getCachedEntry = (cacheKey) => {
  const entry = clientStatsCache.get(cacheKey);
  if (!entry) return null;
  if (entry.data && typeof entry.fetchedAt === 'number') return entry;
  return { data: entry, fetchedAt: 0 };
};

const setCachedEntry = (cacheKey, data) => {
  clientStatsCache.set(cacheKey, { data, fetchedAt: Date.now() });
};

export const invalidatePedLiveStatisticsCache = () => {
  clientStatsCache.clear();
  inflightDefaultPromise = null;
};

if (typeof window !== 'undefined' && !window.__siacPedStatsListenerAttached) {
  window.__siacPedStatsListenerAttached = true;
  window.addEventListener(PED_STATS_UPDATED_EVENT, invalidatePedLiveStatisticsCache);
  window.addEventListener('storage', (event) => {
    if (event.key === PED_STATS_STORAGE_KEY) {
      invalidatePedLiveStatisticsCache();
    }
  });
}

export const prefetchPedLiveStatistics = async () => {
  const cached = getCachedEntry('default');
  if (cached && Date.now() - cached.fetchedAt < CLIENT_PREFETCH_TTL_MS) {
    return cached.data;
  }
  if (inflightDefaultPromise) return inflightDefaultPromise;
  inflightDefaultPromise = strategicPlanningService
    .getLiveStatistics({})
    .then((response) => {
      const data = response?.data || response;
      if (data?.plan?.id) {
        setCachedEntry('default', data);
        setCachedEntry(String(data.plan.id), data);
      }
      return data;
    })
    .catch(() => null)
    .finally(() => {
      inflightDefaultPromise = null;
    });
  return inflightDefaultPromise;
};

export default function PedLiveStatisticsDashboard({ onBack }) {
  const { enqueueSnackbar } = useSnackbar();
  const initialCached = getCachedEntry('default')?.data || null;

  const [loading, setLoading] = useState(!initialCached);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(() => (
    initialCached?.generated_at ? new Date(initialCached.generated_at) : new Date()
  ));

  const [availablePlans, setAvailablePlans] = useState(initialCached?.availablePlans || []);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [segment, setSegment] = useState('estadistico');
  const [tab, setTab] = useState('estadistica');

  const [statsData, setStatsData] = useState(initialCached);
  const [dependencySearch, setDependencySearch] = useState('');

  // Filtros aplicables a las pestañas
  const [filters, setFilters] = useState({
    anio: '',
    dependencia: '',
    responsable: ''
  });

  const pendingRef = useRef(false);
  const requestSeqRef = useRef(0);
  const mountedRef = useRef(true);
  const prevNavRef = useRef({ tab: 'estadistica', segment: 'estadistico' });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadStatistics = useCallback(async (options = false) => {
    const normalized = typeof options === 'boolean'
      ? { isRefresh: options, silent: false, forceRefresh: options }
      : { isRefresh: false, silent: false, forceRefresh: false, ...options };
    const { isRefresh, silent, forceRefresh } = normalized;

    if (pendingRef.current && !isRefresh && !forceRefresh) {
      return;
    }

    const cacheKey = selectedPlanId ? String(selectedPlanId) : 'default';
    const cached = !isRefresh && !forceRefresh ? getCachedEntry(cacheKey)?.data : null;
    if (cached && !silent) {
      setStatsData(cached);
      if (cached?.availablePlans?.length) setAvailablePlans(cached.availablePlans);
      if (cached?.generated_at) setLastUpdated(new Date(cached.generated_at));
      setLoading(false);
    }

    if (isRefresh) setRefreshing(true);
    else if (!cached && !silent) setLoading(true);

    pendingRef.current = true;
    const requestSeq = ++requestSeqRef.current;
    try {
      const params = {};
      if (selectedPlanId) params.planId = selectedPlanId;
      if (forceRefresh) params.forceRefresh = 'true';

      const response = await strategicPlanningService.getLiveStatistics(params);
      const data = response?.data || response;
      if (!mountedRef.current || requestSeq !== requestSeqRef.current) return;

      if (data) {
        setCachedEntry(cacheKey, data);
        if (data.plan?.id) setCachedEntry(String(data.plan.id), data);
      }

      setStatsData(data);
      if (data?.availablePlans?.length) {
        setAvailablePlans(data.availablePlans);
      }
      setLastUpdated(data?.generated_at ? new Date(data.generated_at) : new Date());

      if (isRefresh) {
        enqueueSnackbar('Datos de monitoreo estadístico actualizados.', { variant: 'success' });
      }
    } catch (err) {
      if (!mountedRef.current || requestSeq !== requestSeqRef.current) return;
      console.error('Error loading PED live statistics:', err);
      if (!silent) {
        enqueueSnackbar('No se pudo cargar el Tablero de Control Estratégico.', { variant: 'error' });
      }
    } finally {
      if (requestSeq === requestSeqRef.current) {
        pendingRef.current = false;
      }
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [selectedPlanId, enqueueSnackbar]);

  useEffect(() => {
    loadStatistics();
  }, [loadStatistics]);

  useEffect(() => {
    const refreshSilent = (forceRefresh = false) => {
      if (!forceRefresh && (document.hidden || document.visibilityState === 'hidden')) return;
      loadStatistics({ silent: true, forceRefresh });
    };
    const onFocus = () => refreshSilent(true);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refreshSilent(true);
    };
    const onStatsUpdated = () => refreshSilent(true);
    const onStorage = (event) => {
      if (event.key === PED_STATS_STORAGE_KEY) refreshSilent(true);
    };

    const timer = window.setInterval(() => refreshSilent(false), LIVE_REFRESH_INTERVAL_MS);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener(PED_STATS_UPDATED_EVENT, onStatsUpdated);
    window.addEventListener('storage', onStorage);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener(PED_STATS_UPDATED_EVENT, onStatsUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, [loadStatistics]);

  useEffect(() => {
    const prev = prevNavRef.current;
    const segmentChanged = prev.segment !== segment;
    const returnedToGeneralStats = prev.tab !== tab && tab === 'estadistica';
    prevNavRef.current = { tab, segment };
    if (segmentChanged || returnedToGeneralStats) {
      loadStatistics({ silent: true, forceRefresh: true });
    }
  }, [tab, segment, loadStatistics]);

  useEffect(() => {
    const rawRows = statsData?.rows;
    if (!Array.isArray(rawRows)) return;
    setFilters((prev) => {
      let changed = false;
      const next = { ...prev };
      if (next.anio) {
        const yearExists = rawRows.some((r) => String(r.anio || '') === String(next.anio));
        if (!yearExists) {
          next.anio = '';
          changed = true;
        }
      }
      const curDep = next.dependencia || next.responsable;
      if (curDep) {
        const depExists = rawRows.some(
          (r) => r.dependencia === curDep || r.plan_title === curDep || r.responsable === curDep
        );
        if (!depExists) {
          next.dependencia = '';
          next.responsable = '';
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [statsData?.rows]);

  // Filtro de filas instantáneo en memoria
  const filteredRows = useMemo(() => {
    const rawRows = statsData?.rows || [];
    return rawRows.filter((row) => {
      if (filters.anio && String(row.anio || '') !== String(filters.anio)) return false;
      if (filters.responsable && row.responsable !== filters.responsable && row.dependencia !== filters.responsable) {
        return false;
      }
      return true;
    });
  }, [statsData?.rows, filters]);

  const deferredRows = useDeferredValue(filteredRows);
  const hasActiveFilter = Boolean(filters.anio || filters.dependencia || filters.responsable);
  const metrics = useMemo(() => {
    const computed = buildMetrics(deferredRows);
    if (!deferredRows.length && statsData?.kpis && !hasActiveFilter) {
      return {
        ...computed,
        totalObjetivos: statsData.kpis.totalObjetivos || 0,
        totalLineamientos: statsData.kpis.totalLineamientos || 0,
        totalActividades: statsData.kpis.totalActividades || 0,
        totalIndicadores: statsData.kpis.totalIndicadores || 0
      };
    }
    return computed;
  }, [deferredRows, statsData?.kpis, hasActiveFilter]);

  // Opciones bidireccionales para el filtro de Vigencia / Año
  const availableYears = useMemo(() => {
    const rawRows = statsData?.rows || [];
    const targetDep = filters.dependencia || filters.responsable;
    // Si hay una dependencia o plan seleccionado, solo mostrar los años donde esa dependencia tiene registros
    const sourceRows = targetDep
      ? rawRows.filter((r) => r.dependencia === targetDep || r.plan_title === targetDep)
      : rawRows;
    const set = new Set(sourceRows.map((r) => r.anio).filter(Boolean));
    return Array.from(set).sort((a, b) => a - b).map(String);
  }, [statsData?.rows, filters.dependencia, filters.responsable]);

  // Opciones bidireccionales para el filtro de Plan de Acción / Dependencia (SIN nombres de personas responsables)
  const availableDependencias = useMemo(() => {
    const rawRows = statsData?.rows || [];
    // Si hay un año seleccionado, solo mostrar las dependencias con registros en ese año
    const sourceRows = filters.anio
      ? rawRows.filter((r) => String(r.anio || '') === String(filters.anio))
      : rawRows;
    const set = new Set();
    sourceRows.forEach((r) => {
      // SOLO dependencias (Planes de Acción institucionales), nunca personas responsables
      if (r.dependencia) set.add(r.dependencia);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [statsData?.rows, filters.anio]);

  // Manejo bidireccional inteligente de filtros
  const handleFilterChange = (key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      const rawRows = statsData?.rows || [];

      // Si se cambia el año: verificar si la dependencia actual existe en el nuevo año
      if (key === 'anio') {
        const curDep = next.dependencia || next.responsable;
        if (value && curDep) {
          const existsInYear = rawRows.some(
            (r) => String(r.anio || '') === String(value) && (r.dependencia === curDep || r.plan_title === curDep)
          );
          if (!existsInYear) {
            next.dependencia = '';
            next.responsable = '';
          }
        }
      }

      // Si se cambia la dependencia: verificar si el año actual contiene esa dependencia
      if (key === 'dependencia' || key === 'responsable') {
        next.dependencia = value;
        next.responsable = value;
        if (value && next.anio) {
          const existsInDep = rawRows.some(
            (r) => (r.dependencia === value || r.plan_title === value) && String(r.anio || '') === String(next.anio)
          );
          if (!existsInDep) {
            next.anio = '';
          }
        }
      }

      return next;
    });
  };

  const handleResetFilters = () => {
    setFilters({ anio: '', dependencia: '', responsable: '' });
  };

  // Exportar consolidado global a Excel
  const exportFullConsolidateExcel = () => {
    if (!statsData || !deferredRows.length) return;
    try {
      const wb = XLSXStyle.utils.book_new();

      // Hoja 1: Resumen de Indicadores
      const indRows = [
        ['PLAN ESTRATÉGICO DE DESARROLLO', statsData.plan?.name || 'PED'],
        ['Fecha de exportación', new Date().toLocaleString('es-CO')],
        ['Filtro Año', filters.anio || 'Todos los años'],
        ['Filtro Plan de Acción / Dependencia', filters.dependencia || filters.responsable || 'Todas las dependencias'],
        ['Ejecución General', formatPercent(metrics.ejecucionGeneral || 0)],
        [],
        ['AÑO', 'DEPENDENCIA', 'RESPONSABLE', 'OBJETIVO', 'LINEAMIENTO', 'MACROACTIVIDAD', 'ACTIVIDAD / INDICADOR', 'META', 'AVANCE IP (%)', 'AVANCE IIP (%)', 'AVANCE TOTAL (%)', 'ESTADO']
      ];

      deferredRows.forEach((row) => {
        indRows.push([
          row.anio || '',
          row.dependencia || '',
          row.responsable || '',
          row.objetivo_estrategico || '',
          row.lineamiento_estrategico || '',
          row.macroactividad || '',
          row.indicador || row.actividad || '',
          row.meta || '',
          row.avance_ip !== null && row.avance_ip !== undefined ? `${row.avance_ip}%` : '—',
          row.avance_iip !== null && row.avance_iip !== undefined ? `${row.avance_iip}%` : '—',
          `${row.avance_total || 0}%`,
          row.estado || ''
        ]);
      });

      const wsInd = XLSXStyle.utils.aoa_to_sheet(indRows);
      wsInd['!cols'] = [{ wch: 8 }, { wch: 32 }, { wch: 28 }, { wch: 30 }, { wch: 30 }, { wch: 20 }, { wch: 36 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 16 }];
      XLSXStyle.utils.book_append_sheet(wb, wsInd, 'INDICADORES_PED');

      // Hoja 2: Dependencias
      const depRows = [
        ['DEPENDENCIA', 'CÓDIGO PLAN', 'RESPONSABLE', 'ACTIVIDADES', 'AVANCE PROMEDIO (%)']
      ];
      (statsData.dependenciesProgress || []).forEach((dep) => {
        depRows.push([
          dep.name,
          dep.planCodes?.join(', ') || '—',
          dep.responsible || '—',
          dep.activitiesCount,
          formatPercent(dep.avgProgress || 0)
        ]);
      });
      const wsDep = XLSXStyle.utils.aoa_to_sheet(depRows);
      wsDep['!cols'] = [{ wch: 36 }, { wch: 18 }, { wch: 28 }, { wch: 14 }, { wch: 20 }];
      XLSXStyle.utils.book_append_sheet(wb, wsDep, 'POR_DEPENDENCIA');

      const fileName = `CONSOLIDADO_PED_EN_VIVO_${statsData.plan?.code || '2022-2029'}.xlsx`;
      XLSXStyle.writeFile(wb, fileName);
      enqueueSnackbar(`Reporte exportado exitosamente (${fileName})`, { variant: 'success' });
    } catch (e) {
      console.error(e);
      enqueueSnackbar('No se pudo generar el archivo Excel.', { variant: 'error' });
    }
  };

  const filterBarNode = (
    <Paper elevation={0} sx={{ p: 2.2, borderRadius: 3, border: '1px solid #dbeafe', bgcolor: '#f8fbff' }}>
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
        <Autocomplete
          fullWidth
          autoHighlight
          clearOnEscape
          options={availableDependencias}
          value={filters.dependencia || filters.responsable || null}
          onChange={(_, value) => handleFilterChange('dependencia', value || '')}
          noOptionsText="No se encontraron planes ni dependencias"
          isOptionEqualToValue={(option, value) => option === value}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Plan de Acción / Dependencia"
              placeholder="Selecciona una dependencia o plan"
              helperText={
                filters.dependencia || filters.responsable
                  ? 'Filtro aplicado'
                  : tab === 'planes' && !hasActiveFilter
                    ? 'Selecciona una dependencia o un año'
                    : 'Todas las dependencias'
              }
            />
          )}
        />

        <Autocomplete
          fullWidth
          autoHighlight
          clearOnEscape
          options={availableYears}
          value={filters.anio ? String(filters.anio) : null}
          onChange={(_, value) => handleFilterChange('anio', value || '')}
          noOptionsText="No se encontró el año"
          isOptionEqualToValue={(option, value) => option === value}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Vigencia / Año"
              placeholder="Selecciona el año"
              helperText={
                filters.anio
                  ? 'Filtro aplicado'
                  : tab === 'planes' && !hasActiveFilter
                    ? 'Requerido si no seleccionas dependencia'
                    : 'Todos los años del PED'
              }
            />
          )}
        />
      </Box>

      <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mt: 1.5, flexWrap: 'wrap' }}>
        <Chip icon={<CalendarMonthIcon />} label={`Años disponibles: ${availableYears.length}`} sx={{ bgcolor: '#eff6ff', color: '#1d4ed8', fontWeight: 800 }} />
        <Chip label={`Planes / Dependencias: ${availableDependencias.length}`} sx={{ bgcolor: '#eff6ff', color: '#1d4ed8', fontWeight: 800 }} />
        {tab === 'planes' && !hasActiveFilter ? (
          <Chip
            icon={<WarningAmberIcon sx={{ fontSize: '16px !important', color: '#b45309 !important' }} />}
            label="Selecciona al menos un filtro"
            sx={{ bgcolor: '#fffbeb', color: '#b45309', border: '1px solid #fcd34d', fontWeight: 800 }}
          />
        ) : (
          <Chip label={`Registros filtrados: ${formatNumber(filteredRows.length)}`} sx={{ bgcolor: '#f0fdf4', color: '#15803d', fontWeight: 800 }} />
        )}
        {hasActiveFilter && (
          <Button startIcon={<FilterAltOffIcon />} onClick={handleResetFilters} sx={{ textTransform: 'none', fontWeight: 800 }}>
            Limpiar filtros
          </Button>
        )}
      </Stack>
    </Paper>
  );

  return (
    <Fade in timeout={300}>
      <Box sx={{ width: '100%', minWidth: 0, pb: 6 }}>
        {/* BANNER INSTITUCIONAL PED EN VIVO */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.2, md: 3 },
            mb: 3,
            borderRadius: 3.5,
            background: 'linear-gradient(90deg, #1d4ed8 0%, #1e3a8a 52%, #0284c7 100%)',
            color: 'white',
            position: 'relative',
            overflow: 'hidden',
            border: '1px solid rgba(191,219,254,.55)',
            boxShadow: '0 18px 42px rgba(37,99,235,.18)'
          }}
        >
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ md: 'center' }}>
            <Box sx={{ maxWidth: 840 }}>
              {onBack && (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<ArrowBackIcon sx={{ fontSize: 14 }} />}
                  onClick={onBack}
                  sx={{
                    color: 'white',
                    borderColor: 'rgba(255,255,255,.3)',
                    background: 'rgba(255,255,255,.08)',
                    textTransform: 'none',
                    fontWeight: 700,
                    fontSize: 11.5,
                    borderRadius: 2,
                    mb: 1.2,
                    px: 1.5,
                    py: 0.4,
                    backdropFilter: 'blur(4px)',
                    '&:hover': {
                      background: 'rgba(255,255,255,.2)',
                      borderColor: 'rgba(255,255,255,.5)'
                    }
                  }}
                >
                  Volver a Submódulos
                </Button>
              )}

              <Stack direction="row" spacing={1.2} alignItems="center" flexWrap="wrap">
                <Typography sx={{ fontSize: { xs: 22, md: 28 }, fontWeight: 900, letterSpacing: -0.5, lineHeight: 1.1 }}>
                  {statsData?.plan?.name || 'PLAN ESTRATÉGICO DE DESARROLLO'}
                </Typography>
                <Chip
                  icon={<InsightsIcon sx={{ fontSize: '14px !important', color: '#7dd3fc !important' }} />}
                  label="MONITOREO ESTADÍSTICO"
                  size="small"
                  sx={{
                    bgcolor: 'rgba(186, 230, 253, 0.16)',
                    color: '#e0f2fe',
                    border: '1px solid rgba(186, 230, 253, 0.42)',
                    fontWeight: 900,
                    fontSize: 11,
                    letterSpacing: 0.4,
                    height: 25
                  }}
                />
              </Stack>
            </Box>

            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ alignSelf: { xs: 'flex-start', md: 'center' } }}>
              <Tooltip title="Actualizar datos estadísticos desde el Plan Estratégico">
                <span>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={refreshing ? <CircularProgress size={16} color="inherit" /> : <RefreshIcon />}
                    onClick={() => loadStatistics(true)}
                    disabled={refreshing || loading}
                    sx={{
                      bgcolor: 'rgba(255,255,255,0.18)',
                      color: '#ffffff',
                      textTransform: 'none',
                      fontWeight: 800,
                      borderRadius: 2,
                      px: 2,
                      height: 40,
                      backdropFilter: 'blur(6px)',
                      border: '1px solid rgba(255,255,255,0.25)',
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.28)' }
                    }}
                  >
                    Actualizar
                  </Button>
                </span>
              </Tooltip>

              <Button
                variant="contained"
                size="small"
                startIcon={<DownloadIcon />}
                onClick={exportFullConsolidateExcel}
                disabled={!statsData || loading}
                sx={{
                  bgcolor: '#ffffff',
                  color: '#1e3a8a',
                  textTransform: 'none',
                  fontWeight: 800,
                  borderRadius: 2,
                  px: 2.2,
                  height: 40,
                  boxShadow: '0 6px 16px rgba(15, 23, 42, 0.22)',
                  '&:hover': { bgcolor: '#eff6ff' }
                }}
              >
                Exportar Excel
              </Button>
            </Stack>
          </Stack>

          <Stack direction="row" spacing={1.5} alignItems="center" mt={2} pt={1.5} sx={{ borderTop: '1px solid rgba(255,255,255,0.16)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.85)', fontSize: 11.5 }}>
              Última actualización estadística: {lastUpdated.toLocaleTimeString('es-CO')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>•</Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.95)', fontWeight: 800, fontSize: 11.5 }}>
              Total registros activos: {formatNumber(statsData?.rows?.length || 0)}
            </Typography>
          </Stack>
        </Paper>

        {/* DOS SEGMENTOS INTERACTIVOS PRINCIPALES (DISEÑO LIMPIO SIN SUBTÍTULOS LARGOS) */}
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
            mb: 2.5
          }}
        >
          {[
            {
              key: 'estadistico',
              badge: 'TABLERO INTERACTIVO',
              title: 'Monitoreo Estadístico del PED',
              chips: [
                `${formatNumber(statsData?.rows?.length || 0)} registros`,
                `${formatPercent(metrics.ejecucionGeneral || 0)} ejecución`
              ],
              icon: <InsightsIcon sx={{ fontSize: 26 }} />,
              accent: '#1d4ed8',
              gradient: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
              activeBg: 'linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)',
              badgeBg: '#dbeafe',
              badgeColor: '#1e40af'
            },
            {
              key: 'tablas_referencia',
              badge: 'EXPORTACIÓN DE DATOS',
              title: 'Tablas de Datos y Referencia',
              chips: [
                `${(statsData?.fieldDefinitions || []).length} campos`,
                `${(statsData?.termDependencies || []).length} dependencias`,
                `${(statsData?.actionPlansList || []).length} planes`
              ],
              icon: <StorageIcon sx={{ fontSize: 26 }} />,
              accent: '#0284c7',
              gradient: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #0284c7 100%)',
              activeBg: 'linear-gradient(135deg, #ffffff 0%, #f0f9ff 100%)',
              badgeBg: '#e0f2fe',
              badgeColor: '#0369a1'
            }
          ].map((item) => {
            const active = segment === item.key;
            return (
              <Paper
                key={item.key}
                elevation={0}
                onClick={() => setSegment(item.key)}
                sx={{
                  px: { xs: 2, md: 2.4 },
                  py: { xs: 1.8, md: 2 },
                  borderRadius: 3.5,
                  cursor: 'pointer',
                  position: 'relative',
                  overflow: 'hidden',
                  border: active ? `2px solid ${item.accent}` : '1.5px solid #dbeafe',
                  background: active ? item.activeBg : '#ffffff',
                  boxShadow: active
                    ? '0 14px 28px rgba(30, 58, 138, 0.12)'
                    : '0 4px 14px rgba(15, 23, 42, 0.04)',
                  transform: active ? 'translateY(-2px)' : 'none',
                  transition: 'all 0.22s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&:hover': {
                    transform: 'translateY(-3px)',
                    borderColor: item.accent,
                    boxShadow: '0 16px 32px rgba(30, 58, 138, 0.13)',
                    '& .seg-icon': {
                      transform: 'scale(1.06) rotate(-3deg)'
                    }
                  }
                }}
              >
                <Box
                  sx={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 4,
                    background: active ? item.gradient : 'transparent',
                    transition: 'all 0.22s ease'
                  }}
                />
                <Stack direction="row" spacing={1.8} alignItems="center">
                  <Box
                    className="seg-icon"
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: 2.8,
                      background: active ? item.gradient : '#f1f5f9',
                      color: active ? '#ffffff' : item.accent,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      boxShadow: active ? '0 8px 18px rgba(30, 64, 175, 0.22)' : 'none',
                      transition: 'all 0.22s cubic-bezier(0.4, 0, 0.2, 1)'
                    }}
                  >
                    {item.icon}
                  </Box>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                      <Chip
                        label={item.badge}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: 9.5,
                          fontWeight: 900,
                          letterSpacing: 0.4,
                          bgcolor: item.badgeBg,
                          color: item.badgeColor
                        }}
                      />
                      <Chip
                        label={active ? 'Activo' : 'Abrir'}
                        size="small"
                        sx={{
                          height: 21,
                          fontSize: 10,
                          fontWeight: 800,
                          bgcolor: active ? item.accent : '#f8fafc',
                          color: active ? '#ffffff' : '#64748b',
                          border: active ? 'none' : '1px solid #e2e8f0'
                        }}
                      />
                    </Stack>

                    <Typography sx={{ fontSize: { xs: 16.5, md: 18.5 }, fontWeight: 900, color: '#0f172a', mt: 0.6, lineHeight: 1.2 }}>
                      {item.title}
                    </Typography>

                    <Stack direction="row" spacing={0.8} alignItems="center" flexWrap="wrap" sx={{ mt: 0.8 }}>
                      {item.chips.map((chipText) => (
                        <Chip
                          key={chipText}
                          label={chipText}
                          size="small"
                          sx={{
                            height: 21,
                            fontSize: 10.5,
                            fontWeight: 800,
                            bgcolor: active ? 'rgba(255,255,255,0.85)' : '#f8fafc',
                            color: item.accent,
                            border: '1px solid #dbeafe'
                          }}
                        />
                      ))}
                    </Stack>
                  </Box>
                </Stack>
              </Paper>
            );
          })}
        </Box>

        {/* SELECTOR DE PED SI HAY VARIOS DISPONIBLES */}
        {availablePlans.length > 1 && (
          <Paper elevation={0} sx={{ p: 1.5, mb: 2.5, borderRadius: 2.5, border: '1px solid #dbeafe', bgcolor: '#ffffff' }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
              <Typography sx={{ fontSize: 12, fontWeight: 900, color: '#1e3a8a', textTransform: 'uppercase', minWidth: 160 }}>
                Seleccionar Plan:
              </Typography>
              <TextField
                select
                fullWidth
                size="small"
                value={selectedPlanId || statsData?.plan?.id || ''}
                onChange={(e) => setSelectedPlanId(e.target.value)}
                SelectProps={{ native: true }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.8,
                    fontSize: 13.5,
                    fontWeight: 700,
                    bgcolor: '#f8fafc'
                  }
                }}
              >
                {availablePlans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.period}) {p.status === 'active' ? '— Activo' : ''}
                  </option>
                ))}
              </TextField>
            </Stack>
          </Paper>
        )}

        {loading ? (
          <Paper elevation={0} sx={{ py: 10, mt: 3, borderRadius: 3, border: '1px solid #e2e8f0' }}>
            <Stack spacing={1.5} alignItems="center">
              <CircularProgress />
              <Typography sx={{ color: '#64748b', fontWeight: 700 }}>
                Cargando Tablero de Control Estratégico...
              </Typography>
            </Stack>
          </Paper>
        ) : segment === 'tablas_referencia' ? (
          <PedDataReferenceTables statsData={statsData} />
        ) : (
          <>
            {/* NAVEGACIÓN PRINCIPAL: TABS EXACTOS AL TABLERO CLÁSICO */}
            <Paper
              elevation={0}
              sx={{
                p: 0.8,
                mb: 2.8,
                borderRadius: 3.5,
                border: '1px solid #dbeafe',
                background: 'linear-gradient(180deg,#ffffff 0%,#f8fbff 100%)',
                boxShadow: '0 10px 24px rgba(15,23,42,.04)'
              }}
            >
              <Tabs
                value={tab}
                onChange={(_, next) => setTab(next)}
                variant="fullWidth"
                sx={{
                  minHeight: 58,
                  '& .MuiTabs-indicator': {
                    height: 0
                  },
                  '& .MuiTabs-flexContainer': { gap: { xs: 0.5, md: 1 } },
                  '& .MuiTab-root': {
                    textTransform: 'none',
                    fontWeight: 800,
                    minHeight: 52,
                    minWidth: 0,
                    py: 1.4,
                    px: { xs: 1, md: 2 },
                    borderRadius: 2.5,
                    color: '#64748b',
                    transition: 'all .2s ease'
                  },
                  '& .MuiTab-root.Mui-selected': {
                    color: '#1d4ed8',
                    background: 'linear-gradient(135deg,#eff6ff 0%,#dbeafe 100%)',
                    boxShadow: 'inset 0 0 0 1px rgba(59,130,246,.22), 0 8px 18px rgba(37,99,235,.08)'
                  },
                  '& .MuiTab-root:hover': {
                    backgroundColor: '#f8fafc'
                  },
                  '& .MuiTab-iconWrapper': {
                    mr: 1
                  }
                }}
              >
                <Tab value="estadistica" icon={<DashboardIcon fontSize="small" />} iconPosition="start" label="Estadística Planes de Acción" />
                <Tab value="planes" icon={<AssignmentTurnedInIcon fontSize="small" />} iconPosition="start" label="Planes de Acción" />
                <Tab value="seguimiento" icon={<ShowChartIcon fontSize="small" />} iconPosition="start" label="Seguimiento Planes de Acción" />
                <Tab value="dependencias" icon={<CorporateFareIcon fontSize="small" />} iconPosition="start" label="Planes por Dependencia" />
              </Tabs>
            </Paper>

            {/* FILTROS SUPERIORES (cuando no estamos en seguimiento, donde se renderiza adentro) */}
            {tab !== 'seguimiento' && tab !== 'dependencias' && filterBarNode}

            <Box sx={{ mt: tab !== 'seguimiento' && tab !== 'dependencias' ? 3 : 0 }}>
              {tab === 'estadistica' && (
                <EstadisticaTab rows={deferredRows} metrics={metrics} />
              )}
              {tab === 'planes' && (
                <PlanesAccionTab
                  rows={deferredRows}
                  filterKey={`${filters.anio}|${filters.dependencia}|${filters.responsable}`}
                  hasActiveFilter={hasActiveFilter}
                  availableYears={availableYears}
                  onSelectYear={(year) => handleFilterChange('anio', year)}
                />
              )}
              {tab === 'seguimiento' && (
                <SeguimientoTabV2
                  rows={deferredRows}
                  filtersNode={filterBarNode}
                />
              )}
              {tab === 'dependencias' && (
                <DependenciesTab
                  dependencies={statsData?.dependenciesProgress || []}
                  search={dependencySearch}
                  onSearchChange={setDependencySearch}
                />
              )}
            </Box>
          </>
        )}
      </Box>
    </Fade>
  );
}
