import institutionalPolicyService from '../services/institutionalPolicyService';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import InfraestructuraFisicaDashboard from '../components/infraestructura/InfraestructuraFisicaDashboard';
import ViaticosGestionDashboard from '../components/viaticos/ViaticosGestionDashboard';
import ContextoExternoDashboardPanel, { PopulationChartSwitcher } from '../components/contextoExterno/ContextoExternoDashboardPanel';
import CronogramaMovilidadModule from '../components/cronogramaMovilidad/CronogramaMovilidadModule';
import FlightTakeoffIcon from '@mui/icons-material/FlightTakeoff';
import {
  Box,
  Paper,
  Typography,
  Grid,
  Stack,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Fade,
  Chip,
  Checkbox,
  ListItemText,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
  Divider,
  LinearProgress,
  CircularProgress,
  IconButton,
  Alert,
  ToggleButton,
  ToggleButtonGroup,
  Collapse,
  Autocomplete,
  Popover,
  Tabs,
  Tab
} from '@mui/material';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import {
  Insights as InsightsIcon,
  UploadFile as UploadFileIcon,
  Download as DownloadIcon,
  DeleteSweep as DeleteSweepIcon,
  Folder as FolderIcon,
  GavelRounded as GavelRoundedIcon,
  ArrowForwardRounded as ArrowForwardRoundedIcon,
  ArrowBackRounded as ArrowBackRoundedIcon,
  Security as SecurityIcon,
  Diversity3 as Diversity3Icon,
  Groups as GroupsIcon,
  HomeWork as HomeWorkIcon,
  People as PeopleIcon,
  Male as MaleIcon,
  Female as FemaleIcon,
  Transgender as TransgenderIcon,
  Place as PlaceIcon,
  School as SchoolIcon,
  Public as PublicIcon,
  LocationCity as LocationCityIcon,
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  AutoGraph as AutoGraphIcon,
  Refresh as RefreshIcon,
  FilterAltOff as FilterAltOffIcon,
  Engineering as EngineeringIcon,
  School as SchoolGradIcon,
  MenuBook as MenuBookIcon,
  Science as ScienceIcon,
  AccountBalance as AccountBalanceIcon,
  BarChart as BarChartIcon,
  MonitorHeart as MonitorHeartIcon,
  ExpandMore as ExpandMoreIcon,
  ShowChart as ShowChartIcon,
  OpenInNew as OpenInNewIcon,
  PictureAsPdf as PictureAsPdfIcon
} from '@mui/icons-material';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import CloseIcon from '@mui/icons-material/Close';
import LightbulbIcon from '@mui/icons-material/Lightbulb';
import ArchitectureIcon from '@mui/icons-material/Architecture';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import DownloadIconSmall from '@mui/icons-material/Download';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import GridViewIcon from '@mui/icons-material/GridView';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import BackupRoundedIcon from '@mui/icons-material/BackupRounded';
import DatasetRoundedIcon from '@mui/icons-material/DatasetRounded';
import TableChartRoundedIcon from '@mui/icons-material/TableChartRounded';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import AssessmentIcon from '@mui/icons-material/Assessment';
import DraftsIcon from '@mui/icons-material/Drafts';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import InputAdornment from '@mui/material/InputAdornment';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  Brush,
  Cell,
  LabelList,
  PieChart,
  Pie,
  AreaChart,
  Area,
  ReferenceLine
} from 'recharts';
import { useSnackbar } from 'notistack';
import { useLocation, useNavigate } from 'react-router-dom';
import XLSXStyle from 'xlsx-js-style';
import { useAuth } from '../context/AuthContext';
import gestionInformacionService from '../services/gestionInformacionService';
import SaberProDashboard from '../components/saberPro/SaberProDashboard';
import SaberProAgregadosDashboard from '../components/saberPro/SaberProAgregadosDashboard';
import SaberProLandingPage from '../components/saberPro/SaberProLandingPage';
import RecursoHumanoLandingPage from '../components/recursoHumano/RecursoHumanoLandingPage';
import InternacionalizacionLandingPage from '../components/internacionalizacion/InternacionalizacionLandingPage';
import RiesgoAmbienteLandingPage from '../components/riesgoAmbiente/RiesgoAmbienteLandingPage';
import OficinaJuridicaLandingPage from '../components/oficinaJuridica/OficinaJuridicaLandingPage';
import ContextoExternoGestionPanel from '../components/contextoExterno/ContextoExternoGestionPanel';
import { ROLES } from '../constants/roles';
import { ACADEMIC_PROGRAMS, ACADEMIC_PROGRAM_LEVELS, getAcademicProgramPermissionKey } from '../constants/academicPrograms';
import { EstadisticaDocumentalPanel } from './EstadisticaDocumentalImpact';
import EstadisticasFormatosHub from '../components/estadisticasFormatos/EstadisticasFormatosHub';
import ActivityDashboard from './ActivityDashboard';
import SecurityApplicationDashboard from './SecurityApplicationDashboard';
import PlaneacionEfectividad from './PlaneacionEfectividad';
import { DatabaseBackupPanel, DatabaseCatalogPanel } from '../components/database-center/DatabaseCenterPanels';
import { exportMatriculadosTableExcel } from '../utils/matriculadosTableExcelExport';
import { exportFlujoIngresoExcel } from '../utils/flujoIngresoExcelExport';

function DocFilterPanel({
  label,
  options = [],
  value = [],
  onChange,
  disabled = false,
  placeholder = 'Buscar...',
  accentColor = '#2563eb',
  single = false
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [portalStyle, setPortalStyle] = useState({});
  const triggerRef = useRef(null);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  const normalizedOptions = useMemo(() => {
    return (options || []).map((item) => {
      if (typeof item === 'object' && item !== null) {
        return {
          id: String(item.value ?? item.id ?? item.nombre ?? item.label),
          nombre: String(item.label ?? item.nombre ?? item.value ?? item.id)
        };
      }
      return { id: String(item), nombre: String(item) };
    });
  }, [options]);

  const allOptionIds = useMemo(() => normalizedOptions.map((o) => o.id), [normalizedOptions]);
  const totalCount = normalizedOptions.length;

  const rawValues = useMemo(() => (Array.isArray(value) ? value.map((v) => String(v)) : []), [value]);
  const isExplicitNone = rawValues.length === 1 && rawValues[0] === '__NONE__';
  const isImplicitAll = !rawValues.length;
  const isExplicitAll = !isImplicitAll && !isExplicitNone && totalCount > 0 && rawValues.length >= totalCount;
  const isAllSelected = !single && (isImplicitAll || isExplicitAll);

  const valueSet = useMemo(() => {
    if (isImplicitAll || isExplicitAll) return new Set(allOptionIds);
    if (isExplicitNone) return new Set();
    return new Set(rawValues);
  }, [isImplicitAll, isExplicitAll, isExplicitNone, rawValues, allOptionIds]);

  const computePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setPortalStyle({
      position: 'fixed',
      top: rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 240),
      maxWidth: '90vw',
      zIndex: 99999
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    computePosition();
    const onScroll = (event) => {
      if (dropdownRef.current?.contains(event.target)) return;
      computePosition();
    };
    const onResize = () => computePosition();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open, computePosition]);

  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e) => {
      if (triggerRef.current?.contains(e.target) || dropdownRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      if (searchInputRef.current) {
        searchInputRef.current.focus({ preventScroll: true });
      }
    } else {
      setSearch('');
    }
  }, [open]);

  const filtered = useMemo(() => {
    if (!search.trim()) return normalizedOptions;
    const q = search.toLowerCase();
    return normalizedOptions.filter((o) => o.nombre.toLowerCase().includes(q));
  }, [normalizedOptions, search]);

  const visibleFiltered = useMemo(() => filtered.slice(0, 100), [filtered]);

  const selectedCount = isExplicitNone ? 0 : (isAllSelected ? totalCount : valueSet.size);

  const toggle = (id) => {
    const key = String(id);
    if (single) {
      onChange([key]);
      setOpen(false);
      return;
    }

    if (isAllSelected) {
      const next = allOptionIds.filter((v) => v !== key);
      onChange(next);
      return;
    }

    if (isExplicitNone) {
      onChange([key]);
      return;
    }

    const currentValues = Array.from(valueSet);
    const currentlySelected = valueSet.has(key);
    let next = currentlySelected
      ? currentValues.filter((v) => v !== key)
      : [...currentValues, key];

    if (totalCount > 0 && next.length >= totalCount) {
      next = [];
    } else if (next.length === 0) {
      next = ['__NONE__'];
    }

    onChange(next);
  };

  const toggleAll = () => {
    if (isAllSelected) {
      onChange(['__NONE__']);
    } else {
      onChange([]);
    }
  };

  const displayText = useMemo(() => {
    if (single) {
      if (rawValues.length > 0 && rawValues[0] !== '__NONE__') {
        const sel = normalizedOptions.find((o) => o.id === String(rawValues[0]));
        return sel ? sel.nombre : String(rawValues[0]);
      }
      return 'SELECCIONAR';
    }

    if (isAllSelected) return 'TODOS';
    if (isExplicitNone) return 'SELECCIONAR';
    if (valueSet.size === 1) {
      const singleOption = normalizedOptions.find((o) => valueSet.has(o.id));
      return singleOption ? singleOption.nombre : '1 SELECCIONADO';
    }
    return `${valueSet.size} SELECCIONADOS`;
  }, [single, rawValues, isAllSelected, isExplicitNone, normalizedOptions, valueSet]);

  const C = accentColor;

  const dropdownPortal = open ? ReactDOM.createPortal(
    <div
      ref={dropdownRef}
      style={{
        ...portalStyle,
        background: '#ffffff',
        borderRadius: 12,
        boxShadow: '0 12px 36px rgba(0,0,0,0.18)',
        border: '1px solid #cbd5e1',
        overflow: 'hidden'
      }}
    >
      <style>{`.doc-filter-row:hover { background-color: #eff6ff !important; }`}</style>
      <div style={{ padding: '8px 10px', borderBottom: '1px solid #f1f5f9' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f8fafc', borderRadius: 8, padding: '6px 10px', border: '1px solid #cbd5e1' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            ref={searchInputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={placeholder}
            style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 12, flex: 1, color: '#1e293b', minWidth: 0, fontWeight: 500 }}
          />
        </div>
      </div>
      {!single && (
        <div
          onClick={toggleAll}
          className="doc-filter-row"
          style={{ padding: '8px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid #f1f5f9', background: 'transparent' }}
        >
          <div style={{ width: 16, height: 16, flexShrink: 0, borderRadius: 4, border: `2px solid ${isAllSelected ? C : '#cbd5e1'}`, background: isAllSelected ? C : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {isAllSelected && <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.2"><polyline points="20 6 9 17 4 12"/></svg>}
          </div>
          <span style={{ fontSize: 11, fontWeight: 800, color: C, letterSpacing: '0.5px' }}>
            SELECCIONAR TODOS ({totalCount})
          </span>
        </div>
      )}
      <div
        onWheel={(event) => event.stopPropagation()}
        style={{ maxHeight: 240, overflowY: 'auto', overscrollBehavior: 'contain', scrollbarWidth: 'auto' }}
      >
        {filtered.length === 0 ? (
          <div style={{ padding: '14px 16px', textAlign: 'center', fontSize: 12, color: '#94a3b8', fontWeight: 500 }}>
            Sin resultados
          </div>
        ) : (
          visibleFiltered.map((opt) => {
            const selected = valueSet.has(opt.id);
            return (
              <div
                key={opt.id}
                onClick={() => toggle(opt.id)}
                className="doc-filter-row"
                style={{
                  padding: '7px 14px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  background: selected ? '#f0f9ff' : 'transparent'
                }}
              >
                <div style={{ width: 16, height: 16, flexShrink: 0, borderRadius: single ? '50%' : 4, border: `2px solid ${selected ? C : '#cbd5e1'}`, background: selected ? C : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {selected && <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.2"><polyline points="20 6 9 17 4 12"/></svg>}
                </div>
                <span style={{ fontSize: 12.5, color: '#1e293b', fontWeight: 500 }}>
                  {opt.nombre}
                </span>
              </div>
            );
          })
        )}
        {filtered.length > 100 && (
          <div style={{ padding: '8px 14px', fontSize: 11, color: '#64748b', fontStyle: 'italic', textAlign: 'center', background: '#f8fafc' }}>
            Mostrando 100 de {filtered.length} opciones. Usa el buscador para filtrar.
          </div>
        )}
      </div>
      <div style={{ padding: '6px 14px', borderTop: '1px solid #f1f5f9', background: '#f8fafc' }}>
        <span style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>
          {single ? 'Selecciona una opción' : (selectedCount > 0 && selectedCount < totalCount ? `${selectedCount} de ${totalCount} seleccionados` : `${totalCount} opciones`)}
        </span>
      </div>
    </div>,
    document.body
  ) : null;

  const hasFilterSubset = !single && !isAllSelected && !isExplicitNone;

  return (
    <Box ref={triggerRef} sx={{ position: 'relative', width: '100%', opacity: disabled ? 0.5 : 1, pointerEvents: disabled ? 'none' : 'auto' }}>
      <Box
        onClick={() => !disabled && setOpen((o) => !o)}
        sx={{
          cursor: 'pointer',
          borderRadius: '10px',
          p: '8px 14px',
          minHeight: 52,
          width: '100%',
          bgcolor: hasFilterSubset ? '#eff6ff' : '#ffffff',
          border: `1.5px solid ${hasFilterSubset ? C : '#cbd5e1'}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1,
          transition: 'all 0.15s ease-in-out',
          userSelect: 'none',
          boxSizing: 'border-box',
          boxShadow: hasFilterSubset ? '0 2px 8px rgba(37, 99, 235, 0.12)' : 'none',
          '&:hover': { borderColor: C, bgcolor: hasFilterSubset ? '#dbeafe' : '#f8fafc' }
        }}
      >
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography sx={{ fontSize: '10px', fontWeight: 800, color: C, letterSpacing: '0.8px', textTransform: 'uppercase', mb: 0.2 }}>
            {label}
          </Typography>
          <Typography sx={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {displayText}
          </Typography>
        </Box>
        <Stack direction="row" alignItems="center" spacing={0.6} sx={{ flexShrink: 0 }}>
          {hasFilterSubset && (
            <Box
              onClick={(e) => {
                e.stopPropagation();
                onChange([]);
              }}
              sx={{
                width: 18,
                height: 18,
                borderRadius: '50%',
                bgcolor: C,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'background-color 0.15s',
                '&:hover': { bgcolor: '#1d4ed8' }
              }}
            >
              <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </Box>
          )}
          <Box sx={{ transition: 'transform 0.15s', transform: open ? 'rotate(180deg)' : 'none' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C} strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </Box>
        </Stack>
      </Box>
      {dropdownPortal}
    </Box>
  );
}

function CaracterizacionExportMenu({ onExportSummary, onExportRecords, disabled = false, loading = false }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const closeMenu = () => setAnchorEl(null);
  const runAction = (action) => {
    closeMenu();
    if (typeof action === 'function') action();
  };

  return (
    <>
      <Tooltip title="Exportar evidencia">
        <span>
          <IconButton
            size="small"
            disabled={disabled || loading}
            onClick={(event) => setAnchorEl(event.currentTarget)}
            sx={{
              width: 30,
              height: 30,
              color: '#1e40af',
              bgcolor: 'rgba(255,255,255,.92)',
              border: '1px solid rgba(191,219,254,.9)',
              boxShadow: '0 4px 10px rgba(15,23,42,.08)',
              '&:hover': { bgcolor: '#fff', transform: 'translateY(-1px)' }
            }}
          >
            {loading ? <CircularProgress size={16} /> : <MoreVertIcon fontSize="small" />}
          </IconButton>
        </span>
      </Tooltip>
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={closeMenu}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 0.7, minWidth: 235, borderRadius: 2.2, border: '1px solid #dbe6f5', boxShadow: '0 16px 36px rgba(15,23,42,.14)' } } }}
      >
        <MenuItem onClick={() => runAction(onExportSummary)} sx={{ gap: 1.2, py: 1.1, fontWeight: 800, fontSize: 13 }}>
          <TableChartRoundedIcon sx={{ color: '#2563eb', fontSize: 20 }} />
          Exportar resumen del grafico
        </MenuItem>
        <MenuItem onClick={() => runAction(onExportRecords)} sx={{ gap: 1.2, py: 1.1, fontWeight: 800, fontSize: 13 }}>
          <FileDownloadIcon sx={{ color: '#059669', fontSize: 20 }} />
          Exportar registros completos
        </MenuItem>
      </Popover>
    </>
  );
}

const BASES = [
  { key: 'politicas_institucionales', label: 'Políticas institucionales', description: 'Catálogo institucional compartido de políticas y líneas de acción.' },
  { key: 'poblacional', label: 'Poblacional', description: 'Históricos de inscritos, admitidos, matriculados y graduados.' },
  { key: 'gestion_riesgo_ambiente', label: 'Gestión del Riesgo y Ambiente', description: 'Seguridad y salud en el trabajo, gestión ambiental y seguridad vial.' },
  { key: 'georreferencia', label: 'Georreferencia', description: 'Catálogo oficial DIVIPOLA para departamentos y municipios.' },
  { key: 'biblioteca', label: 'Biblioteca', description: 'Indicadores de uso, colecciones y servicios bibliográficos.' },
  { key: 'medios_educativos', label: 'Medios Educativos', description: 'Seguimiento de recursos y apoyos para docencia.' },
  { key: 'internacionalizacion', label: 'Internacionalización', description: 'Movilidad, convenios y actividades de cooperación.' },
  { key: 'investigacion', label: 'Investigación', description: 'Producción investigativa, grupos y semilleros.' },
  { key: 'proyectos_convenios', label: 'Proyectos y Convenios', description: 'Gestión de iniciativas y acuerdos institucionales.' },
  { key: 'recurso_humano', label: 'Gestión del Talento Humano', description: 'Históricos de personal y trazabilidad por dependencia.' },
  { key: 'saber_pro', label: 'Saber Pro', description: 'Resultados históricos de pruebas y desempeño académico.' },
  { key: 'gestion_procesos', label: 'Gestión por Procesos', description: 'Monitoreo estadístico documental para operación por procesos.' },
  { key: 'plan_accion', label: 'Plan de Acción', description: 'Seguimiento anual del Plan de Acción institucional: metas, avances IP/IIP y ejecución total.' },
  { key: 'autoevaluacion', label: 'Autoevaluación', description: 'Estructura base de factores, características, aspectos, indicadores y evidencias.' },
  { key: 'registros_calificados_acreditacion', label: 'Registros Calificados y Acreditación', description: 'Histórico de registros calificados, resoluciones, planes de estudio y evidencias de Drive.' },
  { key: 'infraestructura_fisica', label: 'Infraestructura Física', description: 'Inventario físico unificado de áreas, aforos, tenencias y accesos de los campus.' },
  { key: 'vicerrectoria_academica', label: 'Vicerrectoría Académica', description: 'Oferta académica institucional organizada por programas de pregrado y posgrado.' },
  { key: 'vicerrectoria_financiera', label: 'Vicerrectoría Financiera y de Desarrollo Institucional', description: 'Gestión, legalización y análisis institucional de viáticos y gastos de viaje.' },
  { key: 'oficina_juridica', label: 'Oficina Jurídica', description: 'Gestión jurídica institucional, normatividad, convenios y procesos legales.' }
];

const SUBBASES_POBLACIONAL = ['Inscritos', 'Admitidos', 'Primer Curso', 'Matriculados', 'Graduados', 'Cantidad Total Egresados', 'Caracterizacion', 'Desercion', 'Empleabilidad', 'Contexto Externo'];
const GEOREFERENCIA_CANONICAL_SUBBASE = 'DIVIPOLA Departamento';
const SUBBASES_GEOREFERENCIA = [GEOREFERENCIA_CANONICAL_SUBBASE];
const CONTEXTO_EXTERNO_LISTAS = [
  'PROGRAMAS CONTEXTO EXTERNO',
  'INSCRITOS CONTEXTO EXTERNO',
  'ADMITIDOS CONTEXTO EXTERNO',
  'PRIMER CURSO CONTEXTO EXTERNO',
  'MATRICULADOS CONTEXTO EXTERNO',
  'GRADUADOS CONTEXTO EXTERNO',
  'CONTEXTO EXTERNO GENERAL'
];
const SUBBASES_SABER_PRO = ['Resultados individuales', 'Resultados agregados', 'Resultados Saber 11'];
const SUBBASES_RECURSO_HUMANO = ['Docentes', 'Administrativos', 'Outsourcing', 'Ondas'];
const SUBBASES_GESTION_RIESGO_AMBIENTE = ['Parqueaderos PESV'];
const SUBBASES_AUTOEVALUACION = ['Autoevaluación', 'Participantes', 'informacion_programas'];
const SUBBASES_REGISTROS_CALIFICADOS = ['Historico_RC', 'Resoluciones'];
const SUBBASE_ORDER = SUBBASES_POBLACIONAL.reduce((acc, item, index) => ({ ...acc, [item]: index + 1 }), {});

const BASE_LABEL = BASES.reduce((acc, item) => ({ ...acc, [item.key]: item.label }), {});

const normalizeModulePermissionList = (raw) => {
  if (!raw) return [];

  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          return item.module_key || item.moduleKey || item.key || item.base_key || item.baseKey || '';
        }
        return '';
      })
      .filter(Boolean);
  }

  if (typeof raw === 'string') return [raw];

  if (typeof raw === 'object') {
    return Object.entries(raw)
      .filter(([, value]) => {
        if (value === true) return true;
        if (value && typeof value === 'object') return value.can_view !== false && value.enabled !== false;
        return false;
      })
      .map(([key]) => key);
  }

  return [];
};

const canViewOficinaJuridica = (user) => {
  if (!user) return false;

  // Permisos explícitos asignados en Gestión de Usuarios (allowedModules, modulePermissions, etc.)
  const permissions = [
    ...(Array.isArray(user?.allowedModules) ? user.allowedModules : []),
    ...(Array.isArray(user?.modulePermissions) ? user.modulePermissions : []),
    ...(Array.isArray(user?.permissions?.modules) ? user.permissions.modules : []),
    ...(Array.isArray(user?.modules) ? user.modules : []),
    ...(Array.isArray(user?.permisosModulos) ? user.permisosModulos : [])
  ]
    .flatMap((entry) => normalizeModulePermissionList(entry))
    .map((k) => String(k).trim());

  return permissions.some((k) =>
    k === 'oficina_juridica' || k.startsWith('oficina_juridica.')
  );
};

const getVisibleBaseKeysForUser = (user) => {
  let resolvedKeys = [];

  if (user?.role === ROLES.ADMINISTRADOR) {
    const keys = BASES.map((b) => b.key);
    return canViewOficinaJuridica(user) ? keys : keys.filter((k) => k !== 'oficina_juridica');
  }

  if (user?.role === ROLES.PLANEACION_ESTRATEGICA) {
    const keys = BASES.map((b) => b.key);
    return canViewOficinaJuridica(user) ? keys : keys.filter((k) => k !== 'oficina_juridica');
  } else {
    const explicitPermissions = [
      user?.modulePermissions,
      user?.modules,
      user?.allowedModules,
      user?.permisosModulos,
      user?.permissions?.modules
    ]
      .flatMap((entry) => normalizeModulePermissionList(entry))
      .map((key) => String(key).trim());

    const validKeys = new Set(BASES.map((b) => b.key));
    const explicitValid = Array.from(new Set(explicitPermissions.filter((key) => validKeys.has(key))));
    if (explicitPermissions.includes('infraestructura_fisica.ver') || explicitPermissions.includes('infraestructura_fisica.gestionar')) {
      explicitValid.push('infraestructura_fisica');
    }
    if (explicitPermissions.some((k) => k === 'oficina_juridica' || k.startsWith('oficina_juridica.'))) {
      explicitValid.push('oficina_juridica');
    }
    
    // Si el usuario tiene permisos explícitos asignados, devolvemos estrictamente esos
    // (evitando caer en los roles por defecto), incluso si la lista resultante está vacía.
    if (explicitPermissions.length > 0) {
      resolvedKeys = Array.from(new Set(explicitValid));
    } else {
      const specializedBaseKeys = [];
      const explicitPoblacional = normalizeModulePermissionList(user?.allowedPoblacionalDashboards);
      const explicitGestionProcesos = normalizeModulePermissionList(user?.allowedGestionProcesosDashboards);
      const explicitSaberPro = normalizeModulePermissionList(user?.allowedSaberProDashboards);

      if (explicitPoblacional.length > 0) specializedBaseKeys.push('poblacional');
      if (explicitGestionProcesos.length > 0) specializedBaseKeys.push('gestion_procesos');
      if (explicitSaberPro.length > 0) specializedBaseKeys.push('saber_pro');
      if (specializedBaseKeys.length > 0) return Array.from(new Set(specializedBaseKeys));

      if (user?.role === ROLES.AUTOEVALUACION) {
        resolvedKeys = ['autoevaluacion', 'registros_calificados_acreditacion'];
      } else if ([ROLES.PLANEACION_EFECTIVIDAD, ROLES.GESTION_INFORMACION].includes(user?.role)) {
        resolvedKeys = ['poblacional', 'saber_pro'];
      } else if (user?.role === ROLES.GESTION_PROCESOS) {
        resolvedKeys = ['gestion_procesos'];
      } else if (user?.role === ROLES.CONSULTA) {
        resolvedKeys = ['poblacional'];
      } else {
        resolvedKeys = [];
      }
    }
  }

  // Candado de seguridad para Oficina Jurídica:
  // Si el usuario no tiene permiso explícito 'oficina_juridica', NUNCA incluir la tarjeta
  if (!canViewOficinaJuridica(user)) {
    resolvedKeys = resolvedKeys.filter((key) => key !== 'oficina_juridica');
  }

  return resolvedKeys;
};

const getVisibleAcademicProgramsForUser = (user) => {
  if ([ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role)) {
    return ACADEMIC_PROGRAMS;
  }

  const permissionKeys = [
    user?.allowedModules,
    user?.modulePermissions,
    user?.modules,
    user?.permissions?.modules
  ]
    .flatMap((entry) => normalizeModulePermissionList(entry))
    .map((key) => String(key || '').trim());
  const allowedPrograms = new Set(permissionKeys);

  return ACADEMIC_PROGRAMS.filter((program) => allowedPrograms.has(getAcademicProgramPermissionKey(program.name)));
};

const SECURITY_PERMISSION_KEYS = [
  'seguridad_aplicativa',
  'seguridad_aplicativa.ver',
  'seguridad_aplicativa.escanear',
  'seguridad_aplicativa.ver_hallazgos',
  'seguridad_aplicativa.gestionar_hallazgos',
  'seguridad_aplicativa.analizar_remediacion',
  'seguridad_aplicativa.exportar',
  'seguridad_aplicativa.configurar'
];

const canViewSecurityApplication = (user) => {
  if ([ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role)) return true;
  const permissions = normalizeModulePermissionList(user?.allowedModules)
    .concat(normalizeModulePermissionList(user?.modulePermissions))
    .concat(normalizeModulePermissionList(user?.permissions?.modules));
  return permissions.some((key) => SECURITY_PERMISSION_KEYS.includes(key));
};

const getVisiblePoblacionalDashboardKeysForUser = (user) => {
  // Para administradores mostramos todas las tarjetas siempre, incluso si
  // existen permisos guardados antes de agregar nuevas tarjetas (compatibilidad).
  if ([ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role)) {
    return POBLACIONAL_DASHBOARD_CARDS.map((item) => `poblacional_${item.key}`);
  }

  const explicit = [
    user?.allowedPoblacionalDashboards,
    user?.permissions?.poblacionalDashboards,
    user?.permisosPoblacional
  ]
    .flatMap((entry) => normalizeModulePermissionList(entry))
    .map((key) => String(key).trim());

  const valid = new Set(POBLACIONAL_DASHBOARD_CARDS.map((item) => `poblacional_${item.key}`));
  const explicitValid = Array.from(new Set(explicit.filter((key) => valid.has(key))));
  return explicitValid;
};

const REPORT_SECTIONS = [
  {
    key: 'resumen_poblacional',
    title: 'Resumen Poblacional UNICESMAG',
    description: 'Flujo completo de estudiantes por todas las etapas.',
    subcategorias: ['Inscritos', 'Admitidos', 'Primer Curso', 'Matriculados', 'Graduados']
  },
  {
    key: 'flujo',
    title: 'Inscritos, Admitidos y Primer Curso',
    description: 'Comportamiento historico del embudo poblacional por periodo.',
    subcategorias: ['Inscritos', 'Admitidos', 'Primer Curso']
  },
  {
    key: 'matriculados',
    title: 'Matriculados',
    description: 'Serie historica de matriculados por periodo.',
    subcategorias: ['Matriculados']
  },
  {
    key: 'graduados',
    title: 'Graduados',
    description: 'Serie historica de graduados por periodo y tablero complementario de cantidad total de egresados.',
    subcategorias: ['Graduados']
  },
  {
    key: 'caracterizacion',
    title: 'Caracterizacion',
    description: 'Serie historica de registros de caracterizacion por periodo.',
    subcategorias: ['Caracterizacion']
  }
];

const POBLACIONAL_DASHBOARD_CARDS = [
  { key: 'resumen_poblacional', title: 'Resumen Poblacional UNICESMAG', description: 'Flujo completo de estudiantes, etapas de embudo, desglose por género y ranking por programa.', color: '#4f46e5', type: 'analytics' },
  { key: 'flujo', title: 'Inscritos / Admitidos / Primer Curso', description: 'Embudo poblacional histórico por periodo.', color: '#2563eb', type: 'analytics' },
  { key: 'matriculados', title: 'Matriculados', description: 'Serie histórica y análisis por filtros.', color: '#4338ca', type: 'analytics' },
  { key: 'graduados', title: 'Graduados + Egresados Totales', description: 'Graduados con tarjetas complementarias de egresados.', color: '#153e69', type: 'analytics' },
  { key: 'caracterizacion', title: 'Caracterización', description: 'Dashboard poblacional de caracterización y distribución.', color: '#d97706', type: 'analytics' },
  { key: 'resumen_estadistico', title: 'Cuadros Maestros', description: 'Tablas consolidadas de estudiantes por año y periodo académico.', color: '#0f766e', type: 'summary' },
  { key: 'desercion', title: 'Deserción', description: 'Tablero de deserción por periodo y cohorte (estructura base).', color: '#dc2626', type: 'placeholder' },
  { key: 'empleabilidad', title: 'Empleabilidad', description: 'Tablero de empleabilidad comparativo (estructura base).', color: '#0891b2', type: 'placeholder' },
  { key: 'contexto_externo', title: 'Contexto Externo', description: 'Oferta nacional/regional y series históricas externas para análisis comparativo.', color: '#0ea5a4', type: 'placeholder' },
  { key: 'saber_pro', title: 'Saber Pro (integrado)', description: 'Acceso interno desde Poblacional al dashboard de Saber Pro.', color: '#7c3aed', type: 'embedded_saber_pro' }
];

const CUADROS_MAESTROS_MODULES = [
  {
    key: 'informacion_general',
    label: 'Información General',
    shortLabel: 'General',
    description: 'Portada ejecutiva de los cuadros maestros y mapa de módulos del libro base.',
    sheets: ['General'],
    tone: '#153e69'
  },
  {
    key: 'estudiantes',
    label: 'Estudiantes',
    shortLabel: 'Estudiantes',
    description: 'Cuadro maestro institucional de estudiantes por año y período académico.',
    sheets: ['Estudiantes'],
    tone: '#2563eb'
  },
  {
    key: 'profesores',
    label: 'Profesores',
    shortLabel: 'Profesores',
    description: 'Estructura consolidada para información detallada y resumen contractual/formativo de profesores.',
    sheets: ['Profesores Listado_Detallad ', 'Profesores- Resume Contra Form'],
    tone: '#7c3aed'
  },
  {
    key: 'movilidad',
    label: 'Movilidad',
    shortLabel: 'Movilidad',
    description: 'Integración base para movilidad de profesores y estudiantes.',
    sheets: ['Profesores Movilidad', 'Estudiante Movilidad '],
    tone: '#0891b2'
  },
  {
    key: 'investigacion',
    label: 'Investigación',
    shortLabel: 'Investigación',
    description: 'Estructura de investigación con grupos y profesores.',
    sheets: ['Investigacion - grupos y profe'],
    tone: '#d97706'
  },
  {
    key: 'bienestar',
    label: 'Bienestar',
    shortLabel: 'Bienestar',
    description: 'Cuadro maestro base para estadísticas de bienestar.',
    sheets: ['Estadísticas Bienestar'],
    tone: '#16a34a'
  },
  {
    key: 'proyeccion_social',
    label: 'Proyección social y extensión',
    shortLabel: 'Proyección social',
    description: 'Módulo base para proyección social o extensión.',
    sheets: ['Proyección social o extensi '],
    tone: '#dc2626'
  },
  {
    key: 'convenios',
    label: 'Convenios',
    shortLabel: 'Convenios',
    description: 'Consolidado base de convenios institucionales.',
    sheets: ['Convenios '],
    tone: '#1d4ed8'
  }
];

const POBLACIONAL_SUBBASE_TO_SECTION = {
  Inscritos: 'flujo',
  Admitidos: 'flujo',
  'Primer Curso': 'flujo',
  Matriculados: 'matriculados',
  Graduados: 'graduados',
  'Cantidad Total Egresados': 'graduados',
  Caracterizacion: 'caracterizacion',
  Desercion: 'desercion',
  Empleabilidad: 'empleabilidad',
  'Contexto Externo': 'contexto_externo'
};

const SABER_PRO_REPORT_SECTIONS = [
  {
    key: 'individuales_anio',
    title: 'Resultados individuales',
    description: 'Carga institucional y analisis de resultados individuales con libro unico en hojas SABER PRO y TYT.'
  },
  {
    key: 'agregados',
    title: 'Resultados agregados',
    description: 'Resumenes agregados institucionales por periodo, programa y competencias.'
  },
  {
    key: 'valor_agregado',
    title: 'Resultados Saber 11',
    description: 'Base histórica de ingreso para cruces posteriores con Saber Pro y cálculo de valor agregado.'
  }
];

const PERIOD_LABEL_TO_SORT = { IP: 1, I: 1, '1': 1, IIP: 2, II: 2, '2': 2 };
const INSCRITOS_BAR_BLUE = '#2f6df6';
const initialStatsFilters = { programas: [], facultades: [], anios: [], periodos: [] };
const getRowFacultyValue = (row = {}) => row.facultad || row.dependencia || row.FACULTAD || '';
const SUMMARY_ESTADISTICO_YEAR_WINDOW = 6;
const getMaxClosedAcademicYear = () => new Date().getFullYear() - 1;
const isValidPoblacionalAnalysisYear = (value) => {
  const year = Number(value);
  return Number.isFinite(year) && year >= 1900 && year <= 2200;
};
const STATS_FILTER_SECTION_KEYS = REPORT_SECTIONS.map((section) => section.key);
const buildInitialStatsFiltersBySection = () =>
  STATS_FILTER_SECTION_KEYS.reduce((acc, key) => {
    acc[key] = { ...initialStatsFilters };
    return acc;
  }, {});

const escapeHtml = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const escapeXml = (value = '') =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

const parsePeriodo = (row) => {
  // Check row.periodo first — most reliable direct field
  const rawPeriodo = String(row?.periodo || '').trim().toUpperCase();
  if (rawPeriodo && PERIOD_LABEL_TO_SORT[rawPeriodo] !== undefined) {
    return { token: rawPeriodo, sort: PERIOD_LABEL_TO_SORT[rawPeriodo] };
  }

  const sources = [row?.observaciones, row?.unidad, row?.dependencia, row?.indicador]
    .map((value) => String(value || '').toUpperCase());

  for (const source of sources) {
    const explicitMatch = source.match(/(?:PERIODO|PER[Ii]ODO|P)\s*[:= -]?\s*(IP|IIP|II|I|1|2)\b/);
    if (explicitMatch?.[1]) {
      const token = explicitMatch[1].toUpperCase();
      return { token, sort: PERIOD_LABEL_TO_SORT[token] || 9 };
    }
    const compactMatch = source.match(/\b(\d{4})\s*[-_ ]\s*(1|2|IP|IIP|II|I)\b/);
    if (compactMatch?.[2]) {
      const token = compactMatch[2].toUpperCase();
      return { token, sort: PERIOD_LABEL_TO_SORT[token] || 9 };
    }
  }

  return { token: '1', sort: 1 };
};

const getSemesterSlotFromValue = (value = '') => {
  const token = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
  if (!token) return '1';
  if (
    /\b(IIP|II|SEMESTRE 2|SEM 2|PERIODO 2|P2|S2|BIMESTRE 2)\b/.test(token)
    || /(^|[^0-9])2($|[^0-9])/.test(String(value || ''))
    || /-\s*2\b/.test(String(value || ''))
  ) return '2';
  if (/\b(IP|I|SEMESTRE 1|SEM 1|PERIODO 1|P1|S1)\b/.test(token)) return '1';
  const parsed = parsePeriodo({
    observaciones: token,
    unidad: token,
    dependencia: token,
    indicador: token
  });
  return parsed.sort === 2 ? '2' : '1';
};

const getSemesterSlotFromGeoRow = (row = {}) => {
  const rawPeriod = String(row?.periodo || '').trim();
  if (rawPeriod) return getSemesterSlotFromValue(rawPeriod);
  const parsed = parsePeriodo(row);
  return parsed.sort === 2 ? '2' : '1';
};

const normalizeNumber = (value) => {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  let text = String(value).trim().replace(/\s+/g, '');
  if (!text) return 0;

  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)) {
    text = text.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) {
    text = text.replace(/,/g, '');
  } else if (text.includes(',') && !text.includes('.')) {
    text = text.replace(',', '.');
  }

  const next = Number(text);
  return Number.isFinite(next) ? next : 0;
};

const normalizeRawProgramKey = (value = '') =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();

const normalizeProgramMatchText = (value = '') =>
  normalizeRawProgramKey(value)
    .replace(/[^A-Z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const PROGRAM_ALIAS_RULES = [
  { pattern: /^ABOGADO \(A\)$/, canonical: 'DERECHO', label: 'DERECHO' },
  { pattern: /^ARQUITECTO \(A\)$/, canonical: 'ARQUITECTURA', label: 'ARQUITECTURA' },
  { pattern: /^ADMINISTRADOR \(A\) DE EMPRESAS$/, canonical: 'ADMINISTRACION DE EMPRESAS', label: 'ADMINISTRACIÁ"N DE EMPRESAS' },
  { pattern: /^CONTADOR \(A\) PUBLICO \(A\)$/, canonical: 'CONTADURIA PUBLICA', label: 'CONTADURÁA PÁÅ¡BLICA' },
  { pattern: /^DISENADOR \(A\) GRAFICO \(A\)$/, canonical: 'DISENO GRAFICO', label: 'DISEÁâ€˜O GRÁFICO' },
  { pattern: /^INGENIERO \(A\) DE SISTEMAS$/, canonical: 'INGENIERIA DE SISTEMAS', label: 'INGENIERÁA DE SISTEMAS' },
  { pattern: /^INGENIERO \(A\) ELECTRONICO \(A\)$/, canonical: 'INGENIERIA ELECTRONICA', label: 'INGENIERÁA ELECTRÁ"NICA' },
  { pattern: /^PSICOLOGO \(A\)$/, canonical: 'PSICOLOGIA', label: 'PSICOLOGÁA' },
  { pattern: /^TECNOLOGO \(A\) EN CONTABILIDAD Y FINANZAS$/, canonical: 'TECNOLOGIA EN CONTABILIDAD Y FINANZAS', label: 'TECNOLOGÁA EN CONTABILIDAD Y FINANZAS' },
  { pattern: /^TECNOLOGO \(A\) EN GESTION FINANCIERA$/, canonical: 'TECNOLOGIA EN GESTION FINANCIERA', label: 'TECNOLOGÁA EN GESTIÁ"N FINANCIERA' },
  { pattern: /^LIC\. EN EDUCACION FISICA$/, canonical: 'LICENCIATURA EN EDUCACION FISICA', label: 'LICENCIATURA EN EDUCACIÁ"N FÁSICA' },
  { pattern: /^LIC\. EN EDUCACION INFANTIL$/, canonical: 'LICENCIATURA EN EDUCACION INFANTIL', label: 'LICENCIATURA EN EDUCACIÁ"N INFANTIL' },
  { pattern: /^LIC\. EN QUIMICA$/, canonical: 'LICENCIATURA EN QUIMICA', label: 'LICENCIATURA EN QUÁ MICA' },
  { pattern: /^ESP\.? EN ARQUITECTURA Y URBANISMO BIOCLIMATICO$/, canonical: 'ESPECIALIZACION EN ARQUITECTURA Y URBANISMO BIOCLIMATICO', label: 'ESPECIALIZACIÁ"N EN ARQUITECTURA Y URBANISMO BIOCLIMÁ TICO' },
  { pattern: /^ESP\.? EN DERECHO EMPRESARIAL$/, canonical: 'ESPECIALIZACION EN DERECHO EMPRESARIAL', label: 'ESPECIALIZACIÁ"N EN DERECHO EMPRESARIAL' },
  { pattern: /^ESP\.? EN GERENCIA DE PROYECTOS$/, canonical: 'ESPECIALIZACION EN GERENCIA DE PROYECTOS', label: 'ESPECIALIZACIÁ"N EN GERENCIA DE PROYECTOS' },
  { pattern: /^ESP\.? EN INFANCIA, CULTURA Y DESARROLLO$/, canonical: 'ESPECIALIZACION EN INFANCIA, CULTURA Y DESARROLLO', label: 'ESPECIALIZACIÁ"N EN INFANCIA, CULTURA Y DESARROLLO' },
  { pattern: /^ESP\.? EN PEDAGOGIA DEL ENTRENAMIENTO DEPORTIVO$/, canonical: 'ESPECIALIZACION EN PEDAGOGIA DEL ENTRENAMIENTO DEPORTIVO', label: 'ESPECIALIZACIÁ"N EN PEDAGOGÁ A DEL ENTRENAMIENTO DEPORTIVO' },
  { pattern: /^ESPECIALIZACION EN PEDAGOGIA DEL ENTRENAMIENTO$/, canonical: 'ESPECIALIZACION EN PEDAGOGIA DEL ENTRENAMIENTO DEPORTIVO', label: 'ESPECIALIZACIÁ"N EN PEDAGOGÁ A DEL ENTRENAMIENTO DEPORTIVO' },
  { pattern: /^FISIOTERAPEUTA$/, canonical: 'FISIOTERAPIA', label: 'FISIOTERAPIA' },
  { pattern: /^FISIOTERAPIA$/, canonical: 'FISIOTERAPIA', label: 'FISIOTERAPIA' }
];

const getCanonicalProgramMeta = (value = '') => {
  const rawNormalized = normalizeRawProgramKey(value);
  if (!rawNormalized) return { key: '', label: '' };
  const matchText = normalizeProgramMatchText(value);

  const looseProgramAliases = [
    // Posgrado FIRST — must be before generic rules that match partial words like ARQUITECT or DERECHO
    { test: (text) => /ESPECIALIZACION.*ARQUITECTURA.*URBANISMO|ESP.*ARQUITECTURA.*URBANISMO/.test(text), canonical: 'ESPECIALIZACION EN ARQUITECTURA Y URBANISMO BIOCLIMATICO' },
    { test: (text) => /ESPECIALIZACION.*DERECHO EMPRESARIAL|ESP.*DERECHO EMPRESARIAL/.test(text), canonical: 'ESPECIALIZACION EN DERECHO EMPRESARIAL' },
    { test: (text) => /ESPECIALIZACION.*GERENCIA DE PROYECTOS|ESP.*GERENCIA DE PROYECTOS/.test(text), canonical: 'ESPECIALIZACION EN GERENCIA DE PROYECTOS' },
    { test: (text) => /ESPECIALIZACION.*INFANCIA.*CULTURA.*DESARROLLO|ESP.*INFANCIA.*CULTURA.*DESARROLLO/.test(text), canonical: 'ESPECIALIZACION EN INFANCIA, CULTURA Y DESARROLLO' },
    { test: (text) => /ESPECIALIZACION.*PEDAGOGIA.*ENTRENAMIENTO|ESP.*PEDAGOGIA.*ENTRENAMIENTO/.test(text), canonical: 'ESPECIALIZACION EN PEDAGOGIA DEL ENTRENAMIENTO DEPORTIVO' },
    { test: (text) => /ESPECIALIZACION.*GERENCIA.*SEGURIDAD|ESP.*GERENCIA.*SEGURIDAD|ESPECIALIZACION.*SEGURIDAD.*SALUD|ESP.*SEGURIDAD.*SALUD/.test(text), canonical: 'ESPECIALIZACION EN GERENCIA DE LA SEGURIDAD Y SALUD EN EL TRABAJO' },
    { test: (text) => /ESPECIALIZACION.*BIG DATA|ESP.*BIG DATA/.test(text), canonical: 'ESPECIALIZACION EN BIG DATA' },
    { test: (text) => /ESPECIALIZACION.*SEGURIDAD INFORMATICA|ESP.*SEGURIDAD INFORMATICA/.test(text), canonical: 'ESPECIALIZACION EN SEGURIDAD INFORMATICA' },
    { test: (text) => /MAESTRIA.*GERENCIA DE PROYECTOS/.test(text), canonical: 'MAESTRIA EN GERENCIA DE PROYECTOS' },
    // Generic professional programs
    { test: (text) => /FISIOTERAP/.test(text), canonical: 'FISIOTERAPIA' },
    { test: (text) => /CONTADUR.*BLICA|CONTADOR.*PUBLICO/.test(text), canonical: 'CONTADURIA PUBLICA' },
    { test: (text) => /DISE.*GRAFICO|DISENADOR.*GRAFICO/.test(text), canonical: 'DISENO GRAFICO' },
    { test: (text) => /PSICOLOG/.test(text), canonical: 'PSICOLOGIA' },
    { test: (text) => /ADMINISTR.*EMPRESAS|ADMINISTRADOR.*EMPRESAS/.test(text), canonical: 'ADMINISTRACION DE EMPRESAS' },
    { test: (text) => /DERECHO|ABOGADO/.test(text), canonical: 'DERECHO' },
    { test: (text) => /ARQUITECT/.test(text), canonical: 'ARQUITECTURA' },
    { test: (text) => /LIC.*EDUCACION FISICA/.test(text), canonical: 'LICENCIATURA EN EDUCACION FISICA' },
    { test: (text) => /LIC.*EDUCACION INFANTIL/.test(text), canonical: 'LICENCIATURA EN EDUCACION INFANTIL' },
    { test: (text) => /LIC.*QUIMICA/.test(text), canonical: 'LICENCIATURA EN QUIMICA' },
    { test: (text) => /INGENIER.*SISTEMAS/.test(text), canonical: 'INGENIERIA DE SISTEMAS' },
    { test: (text) => /INGENIER.*ELECTRONIC/.test(text), canonical: 'INGENIERIA ELECTRONICA' },
    { test: (text) => /^INGENIER.*FINANCIER/.test(text), canonical: 'INGENIERIA FINANCIERA' },
    { test: (text) => /^INGENIER.*INDUSTRIAL/.test(text), canonical: 'INGENIERIA INDUSTRIAL' },
    { test: (text) => /TECNOLOG.*CONTABILIDAD.*FINANZAS/.test(text), canonical: 'TECNOLOGIA EN CONTABILIDAD Y FINANZAS' },
    { test: (text) => /TECNOLOG.*GESTION FINANCIERA/.test(text), canonical: 'TECNOLOGIA EN GESTION FINANCIERA' }
  ];

  const looseMatch = looseProgramAliases.find((rule) => rule.test(matchText));
  if (looseMatch) {
    return { key: looseMatch.canonical, label: looseMatch.canonical };
  }

  // Check alias rules on the raw normalized form FIRST so patterns like /^PSICOLOGO \(A\)$/ match
  const matchedRule = PROGRAM_ALIAS_RULES.find((rule) => rule.pattern.test(rawNormalized));
  if (matchedRule) {
    return { key: matchedRule.canonical, label: matchedRule.canonical };
  }

  // Apply inline normalization to handle abbreviations and title-style variants
  const normalized = rawNormalized
    .replace(/\bLIC\.?\s+EN\b/g, 'LICENCIATURA EN')
    .replace(/\bESP\.?\s+EN\b/g, 'ESPECIALIZACION EN')
    .replace(/\bTECNOLOGO \(A\)\s+EN\b/g, 'TECNOLOGIA EN')
    .replace(/\bINGENIERO \(A\)\s+DE\b/g, 'INGENIERIA DE')
    .replace(/\bINGENIERO \(A\)\s+ELECTRONICO \(A\)\b/g, 'INGENIERIA ELECTRONICA')
    .replace(/\bPSICOLOGO \(A\)\b/g, 'PSICOLOGIA')
    .replace(/\bABOGADO \(A\)\b/g, 'DERECHO')
    .replace(/\bARQUITECTO \(A\)\b/g, 'ARQUITECTURA')
    .replace(/\bADMINISTRADOR \(A\) DE\b/g, 'ADMINISTRACION DE')
    .replace(/\bCONTADOR \(A\) PUBLICO \(A\)\b/g, 'CONTADURIA PUBLICA')
    .replace(/\bDISENADOR \(A\) GRAFICO \(A\)\b/g, 'DISENO GRAFICO')
    .replace(/\bFISIOTERAPEUTA\b/g, 'FISIOTERAPIA')
    .replace(/\bTECNOLOGIA EN CONTADURIA Y FINANZAS\b/g, 'TECNOLOGIA EN CONTABILIDAD Y FINANZAS');

  // After inline replacements, check rules again (covers "LIC. EN EDUCACION FISICA" → canonical)
  const matchedRule2 = PROGRAM_ALIAS_RULES.find((rule) => rule.pattern.test(normalized));
  if (matchedRule2) {
    return { key: matchedRule2.canonical, label: matchedRule2.canonical };
  }

  return { key: normalized, label: normalized };
};

const normalizeProgramKey = (value = '') => getCanonicalProgramMeta(value).key;

const normalizeGeoNameKey = (value = '') =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const normalizeUiUpper = (value = '') =>
  String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleUpperCase('es-CO');

const buildCanonicalLabelMap = (items = []) => {
  const map = new Map();
  items.forEach((value) => {
    const raw = String(value || '').replace(/\s+/g, ' ').trim();
    if (!raw) return;
    const key = normalizeRawProgramKey(raw);
    if (!key) return;
    const existing = map.get(key) || '';
    const candidate = normalizeUiUpper(raw);
    if (!existing || candidate.length >= existing.length) map.set(key, candidate);
  });
  return map;
};

const geometryToRings = (geometry) => {
  if (!geometry || !geometry.type || !Array.isArray(geometry.coordinates)) return [];
  if (geometry.type === 'Polygon') return geometry.coordinates.filter((ring) => Array.isArray(ring) && ring.length > 2);
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates
      .flatMap((polygon) => (Array.isArray(polygon) ? polygon : []))
      .filter((ring) => Array.isArray(ring) && ring.length > 2);
  }
  return [];
};

const computeRingsBBox = (rings = []) => {
  const points = rings.flatMap((ring) => ring);
  if (!points.length) return { minLon: -81.8, maxLon: -66.8, minLat: -4.8, maxLat: 13.7 };
  const lons = points.map((pt) => Number(pt?.[0])).filter(Number.isFinite);
  const lats = points.map((pt) => Number(pt?.[1])).filter(Number.isFinite);
  if (!lons.length || !lats.length) return { minLon: -81.8, maxLon: -66.8, minLat: -4.8, maxLat: 13.7 };
  return {
    minLon: Math.min(...lons),
    maxLon: Math.max(...lons),
    minLat: Math.min(...lats),
    maxLat: Math.max(...lats)
  };
};

const isPointInRing = (pointLon, pointLat, ring = []) => {
  if (!Array.isArray(ring) || ring.length < 3) return false;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const xi = Number(ring[i]?.[0]);
    const yi = Number(ring[i]?.[1]);
    const xj = Number(ring[j]?.[0]);
    const yj = Number(ring[j]?.[1]);
    if (![xi, yi, xj, yj].every(Number.isFinite)) continue;
    const intersect = ((yi > pointLat) !== (yj > pointLat))
      && (pointLon < ((xj - xi) * (pointLat - yi)) / ((yj - yi) || 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
};

const isPointInAnyRing = (pointLon, pointLat, rings = []) =>
  Array.isArray(rings) && rings.some((ring) => isPointInRing(pointLon, pointLat, ring));

const projectLonLatToSvg = ({ lon, lat, bbox, width = 1000, height = 700, padding = 18 }) => {
  const safe = {
    minLon: Number.isFinite(bbox?.minLon) ? bbox.minLon : (Number.isFinite(bbox?.lonMin) ? bbox.lonMin : -81.8),
    maxLon: Number.isFinite(bbox?.maxLon) ? bbox.maxLon : (Number.isFinite(bbox?.lonMax) ? bbox.lonMax : -66.8),
    minLat: Number.isFinite(bbox?.minLat) ? bbox.minLat : (Number.isFinite(bbox?.latMin) ? bbox.latMin : -4.8),
    maxLat: Number.isFinite(bbox?.maxLat) ? bbox.maxLat : (Number.isFinite(bbox?.latMax) ? bbox.latMax : 13.7)
  };
  const spanLon = Math.max(0.0001, safe.maxLon - safe.minLon);
  const spanLat = Math.max(0.0001, safe.maxLat - safe.minLat);
  const x = padding + (((lon - safe.minLon) / spanLon) * (width - (padding * 2)));
  const y = height - padding - (((lat - safe.minLat) / spanLat) * (height - (padding * 2)));
  return { x, y };
};

const buildSvgPathFromRings = (rings = [], bbox, width = 1000, height = 700, padding = 18) =>
  rings.map((ring) => {
    const commands = ring
      .map((pt, idx) => {
        const { x, y } = projectLonLatToSvg({
          lon: Number(pt?.[0]),
          lat: Number(pt?.[1]),
          bbox,
          width,
          height,
          padding
        });
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(' ');
    return `${commands} Z`;
  }).join(' ');
const COLOMBIA_MAP_CANVAS_WIDTH = 980;
const COLOMBIA_MAP_CANVAS_HEIGHT = 980;
const COLOMBIA_MAP_CANVAS_PADDING = 18;
const DEPARTMENT_MAP_CANVAS_WIDTH = 980;
const DEPARTMENT_MAP_CANVAS_HEIGHT = 980;
const DEPARTMENT_MAP_CANVAS_PADDING = 20;

const arraysEqualStrict = (a = [], b = []) =>
  Array.isArray(a)
  && Array.isArray(b)
  && a.length === b.length
  && a.every((item, idx) => item === b[idx]);

const chunkArray = (items = [], size = 10) => {
  const safeSize = Math.max(1, Number(size) || 1);
  const chunks = [];
  for (let i = 0; i < items.length; i += safeSize) {
    chunks.push(items.slice(i, i + safeSize));
  }
  return chunks;
};

const hashString = (value = '') => {
  let h = 0;
  const text = String(value || '');
  for (let i = 0; i < text.length; i += 1) {
    h = ((h << 5) - h) + text.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
};

const rectsOverlap = (a, b, gap = 6) => !(
  (a.x + a.width + gap) <= b.x
  || (b.x + b.width + gap) <= a.x
  || (a.y + a.height + gap) <= b.y
  || (b.y + b.height + gap) <= a.y
);

const clampValue = (value, min, max) => Math.max(min, Math.min(max, value));

const buildGeoLabelLayout = ({
  items = [],
  width = 980,
  height = 980,
  padding = 12,
  labelGap = 8,
  maxLabels = 24,
  nameFormatter = (value) => String(value || '').trim(),
  valueFormatter = (value) => formatNumber(value),
  estimateWidth = null
} = {}) => {
  const placed = [];
  const visibleItems = [...items]
    .filter((item) => Number.isFinite(item?.x) && Number.isFinite(item?.y) && normalizeNumber(item?.total || 0) > 0)
    .sort((a, b) => normalizeNumber(b.total || 0) - normalizeNumber(a.total || 0))
    .slice(0, maxLabels);

  visibleItems.forEach((item, index) => {
    const name = nameFormatter(item.name || '');
    const value = valueFormatter(item.total || 0);
    const boxWidth = clampValue(
      estimateWidth ? estimateWidth({ name, value, item }) : Math.max((name.length * 7.2) + 20, (value.length * 7) + 20, 88),
      88,
      180
    );
    const boxHeight = 40;
    const preferAbove = item.y > height * 0.24;
    let chosen = null;
    const candidateOffsets = [];
    const baseYOffset = preferAbove ? -58 : 18;
    for (let ring = 0; ring <= 10; ring += 1) {
      const ringRadius = ring * 18;
      const angles = ring === 0
        ? [preferAbove ? -90 : 90]
        : [-90, -60, -30, 0, 30, 60, 90, 120, 150, 180, -120, -150];
      angles.forEach((angleDeg) => {
        const angle = (angleDeg * Math.PI) / 180;
        candidateOffsets.push({
          xOffset: Math.cos(angle) * ringRadius,
          yOffset: baseYOffset + (Math.sin(angle) * ringRadius)
        });
      });
    }

    for (const offset of candidateOffsets) {
      const rawX = item.x - (boxWidth / 2) + offset.xOffset;
      const rawY = item.y + offset.yOffset;
      const candidate = {
        x: clampValue(rawX, padding, width - boxWidth - padding),
        y: clampValue(rawY, padding, height - boxHeight - padding),
        width: boxWidth,
        height: boxHeight,
        anchorX: item.x,
        anchorY: item.y,
        name,
        value,
        key: item.key || `${name}-${index}`,
        total: normalizeNumber(item.total || 0),
        percent: Number(item.percent || 0)
      };
      if (!placed.some((other) => rectsOverlap(candidate, other, labelGap))) {
        chosen = candidate;
        break;
      }
    }

    if (!chosen) {
      chosen = {
        x: clampValue(item.x - (boxWidth / 2), padding, width - boxWidth - padding),
        y: clampValue(item.y - 56, padding, height - boxHeight - padding),
        width: boxWidth,
        height: boxHeight,
        anchorX: item.x,
        anchorY: item.y,
        name,
        value,
        key: item.key || `${name}-${index}`,
        total: normalizeNumber(item.total || 0),
        percent: Number(item.percent || 0)
      };
    }

    placed.push(chosen);
  });

  return placed;
};

const buildGeoMarkerClusters = ({
  items = [],
  radius = 36,
  minItems = 2
} = {}) => {
  const safeItems = [...items]
    .filter((item) => Number.isFinite(item?.x) && Number.isFinite(item?.y) && normalizeNumber(item?.total || 0) > 0)
    .sort((a, b) => normalizeNumber(b.total || 0) - normalizeNumber(a.total || 0));

  const clusters = [];
  safeItems.forEach((item) => {
    const match = clusters.find((cluster) => {
      const dx = Number(item.x) - Number(cluster.x);
      const dy = Number(item.y) - Number(cluster.y);
      return Math.sqrt((dx * dx) + (dy * dy)) <= radius;
    });
    if (!match) {
      clusters.push({
        key: item.key || `${item.name}-${clusters.length}`,
        x: Number(item.x),
        y: Number(item.y),
        total: normalizeNumber(item.total || 0),
        percent: Number(item.percent || 0),
        items: [item]
      });
      return;
    }

    match.items.push(item);
    match.total += normalizeNumber(item.total || 0);
    match.percent += Number(item.percent || 0);
    const count = match.items.length;
    match.x = match.items.reduce((acc, entry) => acc + Number(entry.x || 0), 0) / count;
    match.y = match.items.reduce((acc, entry) => acc + Number(entry.y || 0), 0) / count;
  });

  return clusters.map((cluster, index) => {
    const lead = [...cluster.items].sort((a, b) => normalizeNumber(b.total || 0) - normalizeNumber(a.total || 0))[0] || {};
    const isCluster = cluster.items.length >= minItems;
    const value = formatNumber(cluster.total);
    const width = clampValue(Math.max((String(lead.name || '').length * 7.1) + 28, (String(value).length * 8) + 26, isCluster ? 132 : 116), isCluster ? 132 : 116, isCluster ? 220 : 180);
    const height = isCluster ? 54 : 40;
    return {
      key: `cluster-${index}-${lead.key || lead.name || 'geo'}`,
      name: lead.name || `Cluster ${index + 1}`,
      x: cluster.x,
      y: cluster.y,
      total: cluster.total,
      percent: cluster.percent,
      value,
      width,
      height,
      muniKey: lead.muniKey || '',
      clusterCount: cluster.items.length,
      isCluster,
      items: cluster.items
    };
  });
};

const isPostgradoProgram = (programa = '') => {
  const normalized = getCanonicalProgramMeta(programa).key;
  return (
    normalized.startsWith('ESPECIALIZACION') ||
    normalized.startsWith('MAESTRIA')
  );
};

const PROGRAMAS_PLAN_CONTINGENCIA = new Set([
  'TECNOLOGIA EN GESTION FINANCIERA',
  'TECNOLOGIA EN CONTABILIDAD Y FINANZAS'
]);
const esInactivoContingencia = (label) =>
  PROGRAMAS_PLAN_CONTINGENCIA.has(normalizeProgramKey(String(label || '')));

const CANONICAL_DISPLAY_LABELS = {
  'PSICOLOGIA': 'PSICOLOGÍA',
  'CONTADURIA PUBLICA': 'CONTADURÍA PÚBLICA',
  'ADMINISTRACION DE EMPRESAS': 'ADMINISTRACIÓN DE EMPRESAS',
  'INGENIERIA DE SISTEMAS': 'INGENIERÍA DE SISTEMAS',
  'DISENO GRAFICO': 'DISEÑO GRÁFICO',
  'INGENIERIA ELECTRONICA': 'INGENIERÍA ELECTRÓNICA',
  'INGENIERIA INDUSTRIAL': 'INGENIERÍA INDUSTRIAL',
  'INGENIERIA FINANCIERA': 'INGENIERÍA FINANCIERA',
  'LICENCIATURA EN EDUCACION INFANTIL': 'LICENCIATURA EN EDUCACIÓN INFANTIL',
  'LICENCIATURA EN EDUCACION PREESCOLAR': 'LICENCIATURA EN EDUCACIÓN PREESCOLAR',
  'LICENCIATURA EN EDUCACION FISICA': 'LICENCIATURA EN EDUCACIÓN FÍSICA',
  'LICENCIATURA EN QUIMICA': 'LICENCIATURA EN QUÍMICA',
  'TECNOLOGIA EN CONTABILIDAD Y FINANZAS': 'TECNOLOGÍA EN CONTABILIDAD Y FINANZAS',
  'TECNOLOGIA EN GESTION FINANCIERA': 'TECNOLOGÍA EN GESTIÓN FINANCIERA',
  'TECNOLOGIA EN MARKETING DIGITAL': 'TECNOLOGÍA EN MARKETING DIGITAL',
  'TECNOLOGIA EN ADMINISTRACION FINANCIERA': 'TECNOLOGÍA EN ADMINISTRACIÓN FINANCIERA',
  'ESPECIALIZACION EN GERENCIA DE PROYECTOS': 'ESPECIALIZACIÓN EN GERENCIA DE PROYECTOS',
  'ESPECIALIZACION EN INFANCIA, CULTURA Y DESARROLLO': 'ESPECIALIZACIÓN EN INFANCIA, CULTURA Y DESARROLLO',
  'ESPECIALIZACION EN ARQUITECTURA Y URBANISMO BIOCLIMATICO': 'ESPECIALIZACIÓN EN ARQUITECTURA Y URBANISMO BIOCLIMÁTICO',
  'ESPECIALIZACION EN DERECHO EMPRESARIAL': 'ESPECIALIZACIÓN EN DERECHO EMPRESARIAL',
  'ESPECIALIZACION EN PEDAGOGIA DEL ENTRENAMIENTO DEPORTIVO': 'ESPECIALIZACIÓN EN PEDAGOGÍA DEL ENTRENAMIENTO DEPORTIVO',
  'ESPECIALIZACION EN GERENCIA DE LA SEGURIDAD Y SALUD EN EL TRABAJO': 'ESPECIALIZACIÓN EN GERENCIA DE LA SEGURIDAD Y SALUD EN EL TRABAJO',
  'ESPECIALIZACION EN BIG DATA': 'ESPECIALIZACIÓN EN BIG DATA',
  'ESPECIALIZACION EN SEGURIDAD INFORMATICA': 'ESPECIALIZACIÓN EN SEGURIDAD INFORMÁTICA',
  'MAESTRIA EN GERENCIA DE PROYECTOS': 'MAESTRÍA EN GERENCIA DE PROYECTOS',
};
const getDisplayProgramLabel = (label) => {
  const key = normalizeProgramKey(String(label || ''));
  return CANONICAL_DISPLAY_LABELS[key] || label;
};
const hasAccents = (value = '') => /[ÁÃ‰ÁÁ“ÁÅ¡áéíóúÁâ€˜ñÁÅ“Á¼]/.test(String(value || ''));

const selectPreferredProgramLabel = (current = '', incoming = '') => {
  const currentCanonical = getCanonicalProgramMeta(current);
  const incomingCanonical = getCanonicalProgramMeta(incoming);
  const currentClean = String(currentCanonical.label || current || '').replace(/\s+/g, ' ').trim();
  const incomingClean = String(incomingCanonical.label || incoming || '').replace(/\s+/g, ' ').trim();
  if (!currentClean) return incomingClean;
  if (!incomingClean) return currentClean;
  if (hasAccents(incomingClean) && !hasAccents(currentClean)) return incomingClean;
  if (!hasAccents(incomingClean) && hasAccents(currentClean)) return currentClean;
  return incomingClean.length > currentClean.length ? incomingClean : currentClean;
};

const formatNumber = (value) => normalizeNumber(value).toLocaleString('es-CO');
const uniqueMatriculadosPrograms = (programs = []) => Array.from(new Map(
  programs.filter(Boolean).map((program) => {
    const key = normalizeProgramKey(program);
    return [key, { value: key, label: getDisplayProgramLabel(key) }];
  })
).values()).sort((a, b) => a.label.localeCompare(b.label, 'es'));

const expandMatriculadosPrograms = (selected = [], catalog = []) => {
  if (!selected.length || selected.includes('__NONE__')) return selected;
  const keys = new Set(selected.map(normalizeProgramKey));
  return Array.from(new Set([
    ...selected,
    ...catalog.filter((program) => keys.has(normalizeProgramKey(program)))
  ]));
};

const formatCompactNumber = (value) => {
  const normalized = normalizeNumber(value);
  if (Math.abs(normalized) >= 1000000) return `${(normalized / 1000000).toFixed(normalized % 1000000 === 0 ? 0 : 1)}M`;
  if (Math.abs(normalized) >= 1000) return `${(normalized / 1000).toFixed(normalized % 1000 === 0 ? 0 : 1)}K`;
  return `${normalized}`;
};
const shortenGeoLabel = (value = '') => String(value || '')
  .replace(/^DEPARTAMENTO\s+DE\s+/i, '')
  .replace(/^DISTRITO\s+DE\s+/i, '')
  .replace(/\s+/g, ' ')
  .trim();

const COUNTRY_FLAG_ALIASES = {
  COLOMBIA: 'CO',
  ECUADOR: 'EC',
  VENEZUELA: 'VE',
  VENEZUELA_REPUBLICA_BOLIVARIANA_DE: 'VE',
  'VENEZUELA (REPUBLICA BOLIVARIANA DE)': 'VE',
  'VENEZUELA (REPÚBLICA BOLIVARIANA DE)': 'VE',
  'VENEZUELA REPUBLICA BOLIVARIANA DE': 'VE',
  MEXICO: 'MX',
  MEXICO_ESTADOS_UNIDOS_MEXICANOS: 'MX',
  ESPANA: 'ES',
  ESPANA_REINO_DE: 'ES',
  PERU: 'PE',
  ARGENTINA: 'AR',
  BRASIL: 'BR',
  BRAZIL: 'BR',
  CHILE: 'CL',
  BOLIVIA: 'BO',
  PANAMA: 'PA',
  PARAGUAY: 'PY',
  URUGUAY: 'UY',
  ESTADOS_UNIDOS: 'US',
  'ESTADOS UNIDOS': 'US',
  'ESTADOS UNIDOS DE AMERICA': 'US',
  'ESTADOS UNIDOS DE AMÃ‰RICA': 'US',
  ESTADOS_UNIDOS_DE_AMERICA: 'US',
  ESTADOS_UNIDOS_DE_AMERICA_EUA: 'US',
  USA: 'US',
  NORUEGA: 'NO',
  SUECIA: 'SE',
  DINAMARCA: 'DK',
  FINLANDIA: 'FI',
  ISLANDIA: 'IS',
  IRLANDA: 'IE',
  AUSTRIA: 'AT',
  BELGICA: 'BE',
  SUIZA: 'CH',
  HOLANDA: 'NL',
  'PAISES BAJOS': 'NL',
  'PAÍSES BAJOS': 'NL',
  PAISES_BAJOS: 'NL',
  'REINO UNIDO': 'GB',
  REINO_UNIDO: 'GB',
  GRECIA: 'GR',
  CANADA: 'CA',
  FRANCIA: 'FR',
  ITALIA: 'IT',
  ALEMANIA: 'DE',
  PORTUGAL: 'PT',
  CUBA: 'CU',
  'COSTA RICA': 'CR',
  COSTA_RICA: 'CR',
  GUATEMALA: 'GT',
  HONDURAS: 'HN',
  'EL SALVADOR': 'SV',
  EL_SALVADOR: 'SV',
  NICARAGUA: 'NI',
  'REPUBLICA DOMINICANA': 'DO',
  'REPÚBLICA DOMINICANA': 'DO',
  REPUBLICA_DOMINICANA: 'DO',
  HAITI: 'HT',
  JAMAICA: 'JM',
  GUYANA: 'GY',
  'TRINIDAD Y TOBAGO': 'TT',
  TRINIDAD_Y_TOBAGO: 'TT',
  JAPON: 'JP',
  CHINA: 'CN',
  'COREA DEL SUR': 'KR',
  COREA_DEL_SUR: 'KR',
  AUSTRALIA: 'AU',
  'NUEVA ZELANDA': 'NZ',
  NUEVA_ZELANDA: 'NZ',
  RUSIA: 'RU',
  TURQUIA: 'TR',
  ISRAEL: 'IL',
  INDIA: 'IN',
};

const getCountryFlagEmoji = (countryName = '') => {
  const normalized = normalizeGeoNameKey(countryName).replace(/\s+/g, '_');
  const isoCode = COUNTRY_FLAG_ALIASES[normalized] || COUNTRY_FLAG_ALIASES[String(countryName || '').trim().toUpperCase()] || '';
  if (!/^[A-Z]{2}$/.test(isoCode)) return 'ðŸŒ';
  return String.fromCodePoint(...isoCode.split('').map((char) => 127397 + char.charCodeAt(0)));
};
const COUNTRY_ISO_CANDIDATES = [
  'AR', 'AT', 'AU', 'BE', 'BO', 'BR', 'CA', 'CH', 'CL', 'CN', 'CO', 'CR', 'CU', 'DE', 'DK', 'DO',
  'EC', 'ES', 'FI', 'FR', 'GB', 'GR', 'GT', 'GY', 'HN', 'HT', 'IE', 'IL', 'IN', 'IS', 'IT',
  'JM', 'JP', 'KR', 'MX', 'NI', 'NL', 'NO', 'NZ', 'PA', 'PE', 'PT', 'PY', 'RU', 'SE', 'SV',
  'TR', 'TT', 'US', 'UY', 'VE'
];

const COUNTRY_DISPLAY_NAME_TO_ISO = (() => {
  const map = new Map();
  ['es', 'en'].forEach((locale) => {
    try {
      const displayNames = new Intl.DisplayNames([locale], { type: 'region' });
      COUNTRY_ISO_CANDIDATES.forEach((isoCode) => {
        const label = displayNames.of(isoCode);
        const key = normalizeGeoNameKey(label || '').replace(/\s+/g, '_');
        if (key && !map.has(key)) map.set(key, isoCode);
      });
    } catch (_) {
      // noop
    }
  });
  return map;
})();

const getCountryIsoCode = (countryName = '') => {
  const normalized = normalizeGeoNameKey(countryName).replace(/\s+/g, '_');
  return (
    COUNTRY_FLAG_ALIASES[normalized]
    || COUNTRY_FLAG_ALIASES[String(countryName || '').trim().toUpperCase()]
    || COUNTRY_DISPLAY_NAME_TO_ISO.get(normalized)
    || ''
  );
};

const CountryFlagIcon = ({ countryName = '', alt = '', sx = {} }) => {
  const [hasError, setHasError] = useState(false);
  const isoCode = getCountryIsoCode(countryName);
  const flagUrl = isoCode ? `https://flagcdn.com/${String(isoCode).toLowerCase()}.svg` : '';
  const legacyFlag = typeof getCountryFlagEmoji === 'function' ? getCountryFlagEmoji(countryName) : '';

  if (!flagUrl || hasError) {
    return (
      <Box
        component="span"
        title={legacyFlag ? `${countryName} ${legacyFlag}` : `Sin bandera para ${countryName}`}
        sx={{
          width: 18,
          height: 13,
          borderRadius: 0.6,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: '#e2e8f0',
          border: '1px solid #cbd5e1',
          color: '#64748b',
          fontSize: 9,
          fontWeight: 800,
          flexShrink: 0,
          overflow: 'hidden',
          ...sx
        }}
      >
        ?
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={flagUrl}
      alt={alt || `Bandera de ${countryName}`}
      loading="lazy"
      onError={() => setHasError(true)}
      sx={{
        width: 18,
        height: 13,
        objectFit: 'cover',
        borderRadius: 0.6,
        border: '1px solid rgba(148,163,184,0.45)',
        boxShadow: '0 1px 2px rgba(15,23,42,0.08)',
        flexShrink: 0,
        display: 'block',
        ...sx
      }}
    />
  );
};
const classifyProgramLevel = (programa = '') => {
  const norm = String(programa || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  if (!norm) return 'PROFESIONAL';
  if (/\b(DOC|DOCTOR|DOCTORADO)\b/.test(norm)) return 'DOCTORADO';
  if (/\b(MAE|MAESTR|MASTER)\b/.test(norm) || norm.startsWith('MAES')) return 'MAESTRIA';
  if (/\b(SP|ESPEC)\b/.test(norm) || norm.startsWith('ESPE')) return 'ESPECIALIZACION';
  if (/\bTECNOL/.test(norm) || /^TEC\b/.test(norm)) return 'TECNOLOGICO';
  return 'PROFESIONAL';
};
const FACULTY_ORDER = [
  'Arquitectura y Bellas Artes',
  'Ciencias Administrativas y Contables',
  'Ciencias Sociales y Humanas',
  'Educación',
  'Ingeniería',
  'Ciencias de la Salud',
  'Otras'
];
const getProgramFacultyOverride = (programa = '') => {
  const key = normalizeProgramMatchText(programa);
  return /^TECNOLOG.*(?:GESTION|ADMINISTRACION) FINANCIERA$/.test(key)
    ? 'Ciencias Administrativas y Contables'
    : '';
};
const classifyProgramFaculty = (programa = '') => {
  const override = getProgramFacultyOverride(programa);
  if (override) return override;
  const u = String(programa).toUpperCase();
  if (u.includes('INGENIER') || u.includes('BIG DATA') || u.includes('SEGURIDAD INFORM') ||
      u.includes('ELECTRONI') || u.includes('SISTEMAS') || u.includes('FINANCIER') ||
      u.includes('INDUSTRIAL') || u.includes('MECATRON') || u.includes('CIVIL'))
    return 'Ingeniería';
  if (u.includes('ARQUITECTURA') || u.includes('DISEÑO') || u.includes('DISENO') ||
      u.includes('GRAFICO') || u.includes('GRÁFICO') || u.includes('URBANISMO') ||
      u.includes('BELLAS ARTES') || u.includes('ARTES PLASTICAS') || u.includes('PLASTICAS'))
    return 'Arquitectura y Bellas Artes';
  if (u.includes('LICENCIATURA') || u.includes('PREESCOLAR') || u.includes('INFANCIA') ||
      u.includes('ENTRENAMIENTO') || u.includes('PEDAGOGIA') || u.includes('PEDAGOGÍA') ||
      u.includes('DEPORTIVO') || (u.includes('EDUCACI') && !u.includes('EDUCACION FISICA Y DEPORTE')))
    return 'Educación';
  if (u.includes('FISIOTERAPIA') || u.includes('FISIOTERAPEUTA') || u.includes('PSICOLOG') || u.includes('CIENCIAS DE LA SALUD') ||
      (u.includes('SALUD') && !u.includes('SEGURIDAD Y SALUD') && !u.includes('SALUD EN EL TRABAJO')) ||
      u.includes('ENFERMER') || u.includes('MEDICIN') || u.includes('NUTRICI') ||
      u.includes('ODONTOLOG') || u.includes('FONOAUDIOLOG') || u.includes('TERAPIA'))
    return 'Ciencias de la Salud';
  if (u.includes('DERECHO') || u.includes('COMUNICACI') ||
      u.includes('TRABAJO SOCIAL') || u.includes('SOCIOLOG') || u.includes('FILOSOF'))
    return 'Ciencias Sociales y Humanas';
  if (u.includes('ADMINISTRACION') || u.includes('ADMINISTRACIÓN') || u.includes('CONTADURIA') ||
      u.includes('CONTADURÍA') || u.includes('GERENCIA') || u.includes('MARKETING') ||
      u.includes('NEGOCIOS') || u.includes('EMPRESARIAL') || u.includes('ECONOMIA') ||
      u.includes('ECONOMIA') || u.includes('FINANZAS') || u.includes('SALUD EN EL TRABAJO') ||
      u.includes('SEGURIDAD Y SALUD') || u.includes('AUDITORIA'))
    return 'Ciencias Administrativas y Contables';
  return 'Otras';
};
const formatSummaryRate = (value) => `${(normalizeNumber(value) * 100).toFixed(2)}%`;
const buildAcademicYearRows = (years = []) => {
  const visible = years.length ? years : [getMaxClosedAcademicYear()];
  return visible.flatMap((year) => ([
    { anio: year, periodo: 'I' },
    { anio: year, periodo: 'II' }
  ]));
};
const buildAnnualRows = (years = []) => {
  const visible = years.length ? years : [getMaxClosedAcademicYear()];
  return visible.map((year) => ({ anio: year }));
};
const toRomanPeriod = (value) => {
  const n = Number(value);
  if (n === 1) return 'I';
  if (n === 2) return 'II';
  return String(value || '');
};
const splitPeriodLabel = (label = '') => {
  const [year, part] = String(label).split('-');
  return { year: year || '-', part: toRomanPeriod(part) };
};

const getYearGroups = (series = []) => {
  const groups = [];
  let start = 0;
  while (start < series.length) {
    const year = splitPeriodLabel(series[start].periodLabel).year;
    let end = start;
    while (end + 1 < series.length && splitPeriodLabel(series[end + 1].periodLabel).year === year) {
      end += 1;
    }
    groups.push({ year, start, end });
    start = end + 1;
  }
  return groups;
};

const buildYAxisTicks = (maxValue, steps = 4) => {
  const safeMax = Math.max(0, Number(maxValue) || 0);
  const baseMax = safeMax > 0 ? safeMax : 1;
  return Array.from({ length: steps + 1 }, (_, index) => {
    const ratio = index / steps;
    const value = Math.round(baseMax * (1 - ratio));
    return { value, top: `${ratio * 100}%` };
  });
};

const getDeltaPct = (from, to) => {
  if (!Number.isFinite(from) || from === 0) return null;
  if (!Number.isFinite(to)) return null;
  return ((to - from) / from) * 100;
};

const summarizeFilters = (statsFilters) => ({
  programas: statsFilters.programas.length || 'Todos',
  anios: statsFilters.anios.length || 'Todos',
  periodos: statsFilters.periodos.length || 'Todos'
});

const getAutoStatsFilters = ({ programasDisponibles = [], facultadesDisponibles = [], aniosDisponibles = [], periodosDisponibles = [] }) => {
  return {
    programas: [...programasDisponibles],
    facultades: [...facultadesDisponibles],
    anios: [...aniosDisponibles.map((x) => String(x))],
    periodos: [...periodosDisponibles.map((x) => x.label)]
  };
};

const applyStatsFiltersToRows = ({ rows = [], filters = initialStatsFilters, programasDisponibles = [], facultadesDisponibles = [], aniosDisponibles = [], periodosDisponibles = [] }) => {
  const selectedProgs = filters?.programas || [];
  const selectedFacs = filters?.facultades || [];
  const selectedAnios = filters?.anios || [];
  const selectedPeriodos = filters?.periodos || [];

  const isImplicitAllProgs = !selectedProgs.length;
  const isExplicitNoneProgs = selectedProgs.length === 1 && selectedProgs[0] === '__NONE__';
  const allProgramasSelected = isImplicitAllProgs || (programasDisponibles.length > 0 && selectedProgs.length >= programasDisponibles.length);
  const programasSet = new Set(selectedProgs.map((item) => normalizeProgramKey(item)));

  const isImplicitAllFacs = !selectedFacs.length;
  const isExplicitNoneFacs = selectedFacs.length === 1 && selectedFacs[0] === '__NONE__';
  const allFacultadesSelected = isImplicitAllFacs || (facultadesDisponibles.length > 0 && selectedFacs.length >= facultadesDisponibles.length);
  const facultadesSet = new Set(selectedFacs.map((item) => normalizeRawProgramKey(item)));

  const isImplicitAllAnios = !selectedAnios.length;
  const isExplicitNoneAnios = selectedAnios.length === 1 && selectedAnios[0] === '__NONE__';
  const allAniosSelected = isImplicitAllAnios || (aniosDisponibles.length > 0 && selectedAnios.length >= aniosDisponibles.length);
  const aniosSet = new Set(selectedAnios.map((x) => String(x)));

  const isImplicitAllPeriodos = !selectedPeriodos.length;
  const isExplicitNonePeriodos = selectedPeriodos.length === 1 && selectedPeriodos[0] === '__NONE__';
  const allPeriodosSelected = isImplicitAllPeriodos || (periodosDisponibles.length > 0 && selectedPeriodos.length >= periodosDisponibles.length);

  const normalizedPeriodosSet = new Set(selectedPeriodos.map((p) => String(p).trim().toUpperCase()));
  const yearsWithPeriodFilter = new Set();
  selectedPeriodos.forEach((p) => {
    const yr = String(p).split('-')[0];
    if (yr && /^\d{4}$/.test(yr)) yearsWithPeriodFilter.add(yr);
  });

  return rows.filter((row) => {
    const { periodLabel } = getRowPeriodMeta(row);
    const programa = normalizeProgramKey(row.programa);
    const facultad = normalizeRawProgramKey(getRowFacultyValue(row));
    const anio = String(Number(row.anio) || '');
    const normPeriodLabel = String(periodLabel || '').toUpperCase();
    const altPeriodLabel = normPeriodLabel.replace('-1', '-I').replace('-2', '-II');
    const slotToken = String(periodLabel || '').split('-')[1] || '';
    const romanSlotToken = slotToken === '1' ? 'I' : slotToken === '2' ? 'II' : slotToken;

    if (isExplicitNoneProgs || (!allProgramasSelected && programasSet.size > 0 && !programasSet.has(programa))) return false;
    if (isExplicitNoneFacs || (!allFacultadesSelected && facultadesSet.size > 0 && !facultadesSet.has(facultad))) return false;
    if (isExplicitNoneAnios || (!allAniosSelected && aniosSet.size > 0 && !aniosSet.has(anio))) return false;

    if (isExplicitNonePeriodos) return false;
    if (!allPeriodosSelected && normalizedPeriodosSet.size > 0) {
      if (yearsWithPeriodFilter.has(anio)) {
        const matchesPeriod = normalizedPeriodosSet.has(normPeriodLabel) ||
                              normalizedPeriodosSet.has(altPeriodLabel) ||
                              normalizedPeriodosSet.has(slotToken) ||
                              normalizedPeriodosSet.has(romanSlotToken);
        if (!matchesPeriod) return false;
      } else if (!yearsWithPeriodFilter.size) {
        const matchesSlot = normalizedPeriodosSet.has(slotToken) || normalizedPeriodosSet.has(romanSlotToken);
        if (!matchesSlot) return false;
      }
    }

    return true;
  });
};

const getFacetFilteredRows = ({
  rows = [],
  filters = initialStatsFilters,
  excludeKey = '',
  programasDisponibles = [],
  facultadesDisponibles = [],
  aniosDisponibles = [],
  periodosDisponibles = []
}) => {
  const facetFilters = {
    programas: excludeKey === 'programas' ? [] : (filters?.programas || []),
    facultades: excludeKey === 'facultades' ? [] : (filters?.facultades || []),
    anios: excludeKey === 'anios' ? [] : (filters?.anios || []),
    periodos: excludeKey === 'periodos' ? [] : (filters?.periodos || [])
  };
  return applyStatsFiltersToRows({
    rows,
    filters: facetFilters,
    programasDisponibles,
    facultadesDisponibles,
    aniosDisponibles,
    periodosDisponibles
  });
};

const formatObservationWindow = (series = []) => {
  if (!series.length) return 'sin datos';
  const first = series[0]?.periodLabel || '';
  const last = series[series.length - 1]?.periodLabel || '';
  const firstYear = String(first).split('-')[0] || '';
  const lastYear = String(last).split('-')[0] || '';
  if (firstYear && lastYear) return `${firstYear} a ${lastYear}`;
  return `${first} a ${last}`;
};

const formatAcademicPeriodLabel = (value = '') => {
  const text = String(value || '').trim();
  if (!text) return '-';
  const [year, slot] = text.split('-');
  if (!year) return text;
  if (slot === '1') return `${year}-I`;
  if (slot === '2') return `${year}-II`;
  return text;
};

const formatTitleCase = (str = '') => {
  if (!str) return '';
  const clean = String(str).trim();
  if (!clean) return '';
  return clean
    .toLowerCase()
    .split(/\s+/)
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (idx > 0 && ['de', 'del', 'y', 'la', 'los', 'las', 'en', 'e', 'o', 'por', 'para', 'con', 'al'].includes(lower)) {
        return lower;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
};

const describeVariation = (values = []) => {
  if (values.length < 3) return 'comportamiento puntual con pocos periodos para inferencia';
  const max = Math.max(...values);
  const min = Math.min(...values);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  if (avg <= 0) return 'sin volumen suficiente para evaluar variabilidad';
  const spread = ((max - min) / avg) * 100;
  if (spread >= 40) return 'variabilidad alta entre periodos';
  if (spread >= 20) return 'variabilidad moderada entre periodos';
  return 'comportamiento relativamente estable entre periodos';
};

const buildAutomaticChartAnalysis = ({ section, series, statsFilters }) => {
  if (!series?.length) {
    return 'No hay datos suficientes para generar analisis automatico con los filtros actuales.';
  }

  const latest = series[series.length - 1];
  const previous = series.length > 1 ? series[series.length - 2] : null;
  const filterSummary = summarizeFilters(statsFilters);
  const windowText = `${series.length} periodos analizados`;
  const latestPeriod = latest.periodLabel || '-';
  const observationWindow = formatObservationWindow(series);
  const selectedProgramLabel =
    statsFilters.programas.length === 1
      ? statsFilters.programas[0]
      : statsFilters.programas.length > 1
        ? `${statsFilters.programas.length} programas`
        : 'todos los programas';

  if (section.key === 'flujo') {
    const totals = series.map((row) => normalizeNumber(row.inscritos) + normalizeNumber(row.admitidos) + normalizeNumber(row.primerCurso));
    const variationText = describeVariation(totals);
    const periodStart = formatAcademicPeriodLabel(series[0]?.periodLabel || '-');
    const periodEnd = formatAcademicPeriodLabel(latestPeriod);

    const peakInscritosRow = series.reduce((best, row) => (normalizeNumber(row.inscritos) > normalizeNumber(best?.inscritos) ? row : best), series[0]);
    const peakAdmitidosRow = series.reduce((best, row) => (normalizeNumber(row.admitidos) > normalizeNumber(best?.admitidos) ? row : best), series[0]);
    const peakPrimerCursoRow = series.reduce((best, row) => (normalizeNumber(row.primerCurso) > normalizeNumber(best?.primerCurso) ? row : best), series[0]);

    const getVariableRange = (key) => {
      const maxRow = series.reduce((best, row) => (normalizeNumber(row[key]) > normalizeNumber(best?.[key]) ? row : best), series[0]);
      const minRow = series.reduce((best, row) => (normalizeNumber(row[key]) < normalizeNumber(best?.[key]) ? row : best), series[0]);
      return {
        min: normalizeNumber(minRow?.[key]),
        max: normalizeNumber(maxRow?.[key]),
        minPeriod: minRow?.periodLabel || '-',
        maxPeriod: maxRow?.periodLabel || '-'
      };
    };

    const inscritosRange = getVariableRange('inscritos');
    const admitidosRange = getVariableRange('admitidos');
    const primerCursoRange = getVariableRange('primerCurso');
    const peakUnifiedPeriod = peakInscritosRow?.periodLabel === peakAdmitidosRow?.periodLabel
      && peakAdmitidosRow?.periodLabel === peakPrimerCursoRow?.periodLabel
      ? formatAcademicPeriodLabel(peakInscritosRow?.periodLabel)
      : null;

    const p2Institutional = peakUnifiedPeriod
      ? `En terminos generales, el volumen de inscritos se ubica en un rango aproximado entre ${formatNumber(inscritosRange.min)} y ${formatNumber(inscritosRange.max)} aspirantes por periodo academico, mientras que los admitidos registran valores entre ${formatNumber(admitidosRange.min)} y ${formatNumber(admitidosRange.max)} estudiantes, y los matriculados a primer curso alcanzan cifras entre ${formatNumber(primerCursoRange.min)} y ${formatNumber(primerCursoRange.max)} estudiantes por periodo. Dentro de la serie analizada se destaca el periodo ${peakUnifiedPeriod} como el momento de mayor volumen poblacional, evidenciando un punto de mayor demanda institucional y posicionamiento de la oferta academica de la Universidad.`
      : `En terminos generales, el volumen de inscritos se ubica en un rango aproximado entre ${formatNumber(inscritosRange.min)} y ${formatNumber(inscritosRange.max)} aspirantes por periodo academico, mientras que los admitidos registran valores entre ${formatNumber(admitidosRange.min)} y ${formatNumber(admitidosRange.max)} estudiantes, y los matriculados a primer curso alcanzan cifras entre ${formatNumber(primerCursoRange.min)} y ${formatNumber(primerCursoRange.max)} estudiantes por periodo. En la serie se identifican hitos de mayor volumen en ${formatAcademicPeriodLabel(peakInscritosRow?.periodLabel)} para inscritos, ${formatAcademicPeriodLabel(peakAdmitidosRow?.periodLabel)} para admitidos y ${formatAcademicPeriodLabel(peakPrimerCursoRow?.periodLabel)} para primer curso, consolidando momentos de alta demanda institucional.`;

    const p2Program = peakUnifiedPeriod
      ? `Durante los periodos analizados se observa una dinamica ${variationText} en la demanda del programa, con rangos aproximados entre ${formatNumber(inscritosRange.min)} y ${formatNumber(inscritosRange.max)} inscritos, ${formatNumber(admitidosRange.min)} y ${formatNumber(admitidosRange.max)} admitidos, y ${formatNumber(primerCursoRange.min)} y ${formatNumber(primerCursoRange.max)} estudiantes en primer curso. En este comportamiento se destaca el periodo ${peakUnifiedPeriod} como uno de los momentos de mayor volumen poblacional, lo cual refleja el interes de los aspirantes por la formacion profesional del programa.`
      : `Durante los periodos analizados se observa una dinamica ${variationText} en la demanda del programa, con rangos aproximados entre ${formatNumber(inscritosRange.min)} y ${formatNumber(inscritosRange.max)} inscritos, ${formatNumber(admitidosRange.min)} y ${formatNumber(admitidosRange.max)} admitidos, y ${formatNumber(primerCursoRange.min)} y ${formatNumber(primerCursoRange.max)} estudiantes en primer curso. Como hitos de mayor volumen, se identifican ${formatAcademicPeriodLabel(peakInscritosRow?.periodLabel)} en inscritos, ${formatAcademicPeriodLabel(peakAdmitidosRow?.periodLabel)} en admitidos y ${formatAcademicPeriodLabel(peakPrimerCursoRow?.periodLabel)} en primer curso, evidenciando momentos relevantes de demanda para el programa.`;

    if (statsFilters.programas.length === 1) {
      const paragraph1 = `El programa academico de ${selectedProgramLabel} de la Universidad CESMAG, analizado en la ventana de observacion comprendida entre los periodos academicos ${periodStart} y ${periodEnd}, permite identificar el comportamiento del proceso de ingreso estudiantil a partir de las variables inscritos, admitidos y estudiantes matriculados a primer curso, indicadores que reflejan la dinamica de acceso al programa y su posicionamiento dentro de la oferta academica institucional.`;
      const paragraph2 = p2Program;
      const paragraph3 = `En conjunto, el comportamiento observado en las variables analizadas permite evidenciar la dinamica de acceso al programa y la capacidad institucional para consolidar procesos de admision que se traducen en el ingreso efectivo de estudiantes al primer curso. Estos resultados constituyen un referente para comprender el comportamiento historico del ingreso estudiantil al programa y aportan elementos para el fortalecimiento de las estrategias institucionales orientadas a promover el acceso y la consolidacion de la matricula en el programa academico.`;
      return `${paragraph1}\n\n${paragraph2}\n\n${paragraph3}`;
    }

    const paragraph1 = `El comportamiento del proceso de ingreso estudiantil de la Universidad CESMAG, analizado en la ventana de observacion comprendida entre los periodos academicos ${periodStart} y ${periodEnd}, permite identificar la dinamica institucional en las etapas de inscripcion, admision y consolidacion de estudiantes matriculados a primer curso, las cuales representan momentos centrales del acceso a la educacion superior en la Institucion. Durante los periodos analizados se evidencia una dinamica variable en la demanda institucional, asociada a las fluctuaciones propias del comportamiento del ingreso estudiantil en el contexto regional.`;
    const paragraph2 = p2Institutional;
    const paragraph3 = `En conjunto, el comportamiento observado en las variables analizadas permite evidenciar la dinamica institucional del ingreso estudiantil y la capacidad de la Universidad CESMAG para consolidar procesos de admision que se traducen en el ingreso efectivo de estudiantes al primer curso. Estos resultados constituyen un referente para la planeacion academica, la autoevaluacion y el fortalecimiento de estrategias orientadas a promover el acceso y la consolidacion de la matricula, en coherencia con el compromiso institucional de formacion integral y desarrollo regional.`;
    return `${paragraph1}\n\n${paragraph2}\n\n${paragraph3}`;
  }

  const accessor = section.key === 'matriculados'
    ? 'matriculados'
    : section.key === 'graduados'
      ? 'graduados'
      : 'caracterizacion';
  const label = section.key === 'matriculados'
    ? 'Matriculados'
    : section.key === 'graduados'
      ? 'Graduados'
      : 'Caracterizacion';
  const latestValue = normalizeNumber(latest[accessor]);
  const previousValue = previous ? normalizeNumber(previous[accessor]) : null;
  const delta = getDeltaPct(previousValue, latestValue);

  const maxRow = series.reduce((best, row) => (normalizeNumber(row[accessor]) > normalizeNumber(best?.[accessor]) ? row : best), series[0]);
  const minRow = series.reduce((best, row) => (normalizeNumber(row[accessor]) < normalizeNumber(best?.[accessor]) ? row : best), series[0]);

  if (section.key === 'graduados') {
    return [
      `Analisis automatico de graduados para ${selectedProgramLabel} en la ventana de observacion ${observationWindow} (${windowText}).`,
      `La serie representa estudiantes que culminan el proceso formativo y obtienen grado, por lo que su comportamiento permite evaluar resultados de salida y consolidacion academica del programa.`,
      `Ultimo periodo (${latestPeriod}): ${formatNumber(latestValue)} graduados.`,
      delta === null ? 'No hay periodo anterior comparable para variacion porcentual.' : `Variacion frente al periodo anterior: ${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%.`,
      `Rango observado: minimo ${formatNumber(normalizeNumber(minRow?.[accessor]))} en ${minRow?.periodLabel || '-'} y maximo ${formatNumber(normalizeNumber(maxRow?.[accessor]))} en ${maxRow?.periodLabel || '-'}.`,
      `Filtros activos: Programas=${filterSummary.programas}, Años=${filterSummary.anios}, Periodos=${filterSummary.periodos}.`
    ].join(' ');
  }

  return [
    `Analisis automatico de ${label.toLowerCase()} para ${selectedProgramLabel} en la ventana de observacion ${observationWindow} (${windowText}).`,
    `Ultimo periodo (${latestPeriod}): ${formatNumber(latestValue)} ${label.toLowerCase()}.`,
    delta === null ? 'No hay periodo anterior comparable para variacion porcentual.' : `Variacion frente al periodo anterior: ${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%.`,
    `Rango observado: minimo ${formatNumber(normalizeNumber(minRow?.[accessor]))} en ${minRow?.periodLabel || '-'} y maximo ${formatNumber(normalizeNumber(maxRow?.[accessor]))} en ${maxRow?.periodLabel || '-'}.`,
    `Filtros activos: Programas=${filterSummary.programas}, Años=${filterSummary.anios}, Periodos=${filterSummary.periodos}.`
  ].join(' ');
};

const getRowPeriodMeta = (row) => {
  const periodo = parsePeriodo(row);
  const anio = Number(row.anio) || 0;
  const periodOrder = anio * 10 + periodo.sort;
  const periodLabel = `${anio}-${periodo.sort}`;
  return { anio, periodOrder, periodLabel };
};

const buildSectionSeries = (rows, section) => {
  const bucket = new Map();
  rows
    .filter((row) => section.subcategorias.includes(row.subcategoria))
    .forEach((row) => {
      const { anio, periodOrder, periodLabel } = getRowPeriodMeta(row);
      if (!bucket.has(periodLabel)) {
        bucket.set(periodLabel, {
          periodLabel,
          periodOrder,
          anio,
          inscritos: 0,
          admitidos: 0,
          primerCurso: 0,
          matriculados: 0,
          graduados: 0,
          caracterizacion: 0
        });
      }
      const target = bucket.get(periodLabel);
      const value = normalizeNumber(row.valor);
      if (row.subcategoria === 'Inscritos') target.inscritos += value;
      if (row.subcategoria === 'Admitidos') target.admitidos += value;
      if (row.subcategoria === 'Primer Curso') target.primerCurso += value;
      if (row.subcategoria === 'Matriculados') target.matriculados += value;
      if (row.subcategoria === 'Graduados') target.graduados += value;
      if (row.subcategoria === 'Caracterizacion') target.caracterizacion += value;
    });

  return Array.from(bucket.values()).sort((a, b) => a.periodOrder - b.periodOrder);
};

const buildCantidadTotalEgresadosDashboard = (rows = []) => {
  const byKey = (getter) => {
    const map = new Map();
    rows.forEach((row) => {
      const key = String(getter(row) || '').trim() || 'Sin informacion';
      map.set(key, (map.get(key) || 0) + normalizeNumber(row.valor));
    });
    return Array.from(map.entries())
      .map(([label, total]) => ({ label, total }))
      .sort((a, b) => b.total - a.total);
  };

  const detalleFromRow = (row) => {
    const indicador = String(row?.indicador || '').trim();
    if (indicador && indicador !== 'Cantidad Total Egresados') return indicador;
    const match = String(row?.observaciones || '').match(/detalle:\s*([^|]+)/i);
    return String(match?.[1] || '').trim() || 'Sin detalle';
  };

  const total = rows.reduce((acc, row) => acc + normalizeNumber(row.valor), 0);
  const porDetalle = byKey(detalleFromRow);
  const porPrograma = byKey((row) => row.programa);
  const porAnio = byKey((row) => Number(row.anio) || 'Sin año')
    .map((item) => ({ ...item, anio: Number(item.label) || 0 }))
    .sort((a, b) => a.anio - b.anio);

  return {
    total,
    totalRegistros: rows.length,
    porDetalle,
    porPrograma,
    porAnio
  };
};

const parseObservacionesToMap = (text = '') =>
  String(text || '')
    .split('|')
    .map((part) => String(part || '').trim())
    .filter(Boolean)
    .reduce((acc, item) => {
      const idx = item.indexOf(':');
      if (idx <= 0) return acc;
      const key = item.slice(0, idx).trim().toLowerCase();
      const value = item.slice(idx + 1).trim();
      if (key) acc[key] = value;
      return acc;
    }, {});

const normalizeMetricKey = (value = '') => {
  const text = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
  if (text.includes('programa')) return 'programa';
  if (text.includes('institucional')) return 'institucional';
  if (text.includes('nacional')) return 'nacional';
  if (text.includes('departamental')) return 'departamental';
  return text || 'otro';
};

const parseDesercionPeriodReference = (rawValue, fallbackAnio = null) => {
  const raw = String(rawValue ?? '').trim();
  const upper = raw.toUpperCase();
  const normalized = upper
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const fallbackYear = Number(fallbackAnio) || 0;

  const withSlotFromMonth = (year, month, sourceType) => {
    const cleanYear = Number(year) || fallbackYear || 0;
    const cleanMonth = Number(month);
    if (!cleanYear || !Number.isFinite(cleanMonth) || cleanMonth < 1 || cleanMonth > 12) return null;
    return {
      year: cleanYear,
      month: cleanMonth,
      slot: cleanMonth >= 7 ? 2 : 1,
      sourceType
    };
  };

  const excelSerial = Number(raw);
  if (/^\d{5}(\.\d+)?$/.test(raw) && Number.isFinite(excelSerial)) {
    const base = new Date(Date.UTC(1899, 11, 30));
    const date = new Date(base.getTime() + Math.round(excelSerial) * 86400000);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    if (year >= 1900 && year <= 2100) {
      return {
        year,
        month,
        slot: month >= 7 ? 2 : 1,
        sourceType: 'excel_serial'
      };
    }
  }

  const compactDate = raw.match(/^((?:19|20)\d{2})(0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])?$/);
  if (compactDate) {
    const parsed = withSlotFromMonth(Number(compactDate[1]), Number(compactDate[2]), 'date_compact');
    if (parsed) return parsed;
  }

  const ddmmyyyy = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-]((?:19|20)\d{2})$/);
  if (ddmmyyyy) {
    const parsed = withSlotFromMonth(Number(ddmmyyyy[3]), Number(ddmmyyyy[2]), 'date_ddmmyyyy');
    if (parsed) return parsed;
  }

  const yyyymmdd = raw.match(/^((?:19|20)\d{2})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (yyyymmdd) {
    const parsed = withSlotFromMonth(Number(yyyymmdd[1]), Number(yyyymmdd[2]), 'date_yyyymmdd');
    if (parsed) return parsed;
  }

  const yyyymm = raw.match(/^((?:19|20)\d{2})[/-](\d{1,2})$/);
  if (yyyymm) {
    const parsed = withSlotFromMonth(Number(yyyymm[1]), Number(yyyymm[2]), 'date_yyyymm');
    if (parsed) return parsed;
  }

  const mmyyyy = raw.match(/^(\d{1,2})[/-]((?:19|20)\d{2})$/);
  if (mmyyyy) {
    const parsed = withSlotFromMonth(Number(mmyyyy[2]), Number(mmyyyy[1]), 'date_mmyyyy');
    if (parsed) return parsed;
  }

  const explicitYear = Number((normalized.match(/(19|20)\d{2}/) || [])[0]) || fallbackYear;
  const monthByNameMap = {
    ENE: 1, ENERO: 1,
    FEB: 2, FEBRERO: 2,
    MAR: 3, MARZO: 3,
    ABR: 4, ABRIL: 4,
    MAY: 5, MAYO: 5,
    JUN: 6, JUNIO: 6,
    JUL: 7, JULIO: 7,
    AGO: 8, AGOSTO: 8,
    SEP: 9, SEPT: 9, SEPTIEMBRE: 9,
    OCT: 10, OCTUBRE: 10,
    NOV: 11, NOVIEMBRE: 11,
    DIC: 12, DICIEMBRE: 12
  };
  const monthName = Object.keys(monthByNameMap).find((token) => new RegExp(`\\b${token}\\b`).test(normalized));
  if (monthName && explicitYear) {
    const parsed = withSlotFromMonth(explicitYear, monthByNameMap[monthName], 'month_name');
    if (parsed) return parsed;
  }

  const monthToken = normalized.match(/(?:^|[^\d])(1[0-2]|0?[1-9])(?:[^\d]|$)/);
  if (monthToken && explicitYear) {
    const parsed = withSlotFromMonth(explicitYear, Number(monthToken[1]), 'month_token');
    if (parsed) return parsed;
  }

  if (/\b(IIP|II)\b/.test(normalized) || /\bJULIO\b/.test(normalized) || /\/0?7\//.test(normalized) || /-0?7-/.test(normalized)) {
    return { year: explicitYear, month: 7, slot: 2, sourceType: 'explicit_sem2' };
  }
  if (/\b(IP|I)\b/.test(normalized) || /\bENERO\b/.test(normalized) || /\/0?1\//.test(normalized) || /-0?1-/.test(normalized)) {
    return { year: explicitYear, month: 1, slot: 1, sourceType: 'explicit_sem1' };
  }

  if (explicitYear) {
    return { year: explicitYear, month: null, slot: 1, sourceType: 'year_only' };
  }

  return { year: 0, month: null, slot: 1, sourceType: 'unknown' };
};

const formatDesercionPeriodDisplay = (rawValue, fallbackAnio = null) => {
  const meta = parseDesercionPeriodReference(rawValue, fallbackAnio);
  if (!meta.year) return String(rawValue || 'Sin periodo').trim() || 'Sin periodo';
  return `${meta.year}-${meta.slot === 2 ? 'II' : 'I'}`;
};

const parsePeriodoLabelToSort = (value = '') => {
  const text = String(value || '').trim().toUpperCase();
  const year = Number((text.match(/(19|20)\d{2}/) || [])[0]) || 0;
  const slot = /\b(II|2)\b/.test(text) ? 2 : 1;
  return year * 10 + slot;
};

function GestionInformacion() {
  const { enqueueSnackbar } = useSnackbar();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuView, setMenuView] = useState('estadistica');
  const [baseSeleccionada, setBaseSeleccionada] = useState('');
  const [subBaseSeleccionada, setSubBaseSeleccionada] = useState('');
  const [subSubBaseSeleccionada, setSubSubBaseSeleccionada] = useState('');
  const [estadisticas, setEstadisticas] = useState([]);
  const [resumen, setResumen] = useState({ topCategorias: [], totales: {} });
  const [loading, setLoading] = useState(false);
  const [exportingContextoRowId, setExportingContextoRowId] = useState(null);
  const [exportingErroresRowId, setExportingErroresRowId] = useState(null);
  const [exportingBaseRowId, setExportingBaseRowId] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);
  const [total, setTotal] = useState(0);
  const [importFile, setImportFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importElapsedSeconds, setImportElapsedSeconds] = useState(0);
  const [clearing, setClearing] = useState(false);
  const [clearDialogOpen, setClearDialogOpen] = useState(false);
  const [clearCredentials, setClearCredentials] = useState({ identifier: '', password: '' });
  const [databaseCenterTab, setDatabaseCenterTab] = useState('backup');
  const [databaseDataView, setDatabaseDataView] = useState('import');

  useEffect(() => {
    if (!importing) {
      setImportElapsedSeconds(0);
      return undefined;
    }
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setImportElapsedSeconds(Math.max(1, Math.floor((Date.now() - startedAt) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [importing]);

  const [selectedCard, setSelectedCard] = useState(null);
  const [financialPanel, setFinancialPanel] = useState('hub');
  const [showAcademicMovilidadModule, setShowAcademicMovilidadModule] = useState(false);
  const [academicMovilidadPrograma, setAcademicMovilidadPrograma] = useState(null);
  const [selectedProgramHub, setSelectedProgramHub] = useState(null);
  const [gestionProcesosPanel, setGestionProcesosPanel] = useState('hub');
  const [planAccionTab, setPlanAccionTab] = useState('estadistica');
  const [poblacionalPanel, setPoblacionalPanel] = useState('hub');
  const [flujoChartSelection, setFlujoChartSelection] = useState({ chartType: 'stacked', scope: 'nacional' });
  const [statSection, setStatSection] = useState('flujo');
  const [saberProStatSection, setSaberProStatSection] = useState('hub');
  const [statsFiltersBySection, setStatsFiltersBySection] = useState(() => buildInitialStatsFiltersBySection());
  const [flujoTableLevelFilter, setFlujoTableLevelFilter] = useState('todos');
  const [flujoTableYearsFilter, setFlujoTableYearsFilter] = useState([]);
  const [flujoTableAcademicPeriodsFilter, setFlujoTableAcademicPeriodsFilter] = useState([]);
  const [flujoChartProgramsFilter, setFlujoChartProgramsFilter] = useState([]);
  const [flujoChartYearsFilter, setFlujoChartYearsFilter] = useState([]);
  const [seriesRows, setSeriesRows] = useState([]);
  const [seriesLoading, setSeriesLoading] = useState(false);
  const [, setLastSeriesSyncAt] = useState(null);
  const [caracterizacionPanel, setCaracterizacionPanel] = useState(null);
  const [caracterizacionPanelLoading, setCaracterizacionPanelLoading] = useState(false);
  const [caracterizacionCatalogs, setCaracterizacionCatalogs] = useState({ anios: [], periodos: [], programas: [] });
  const [caracterizacionCatalogsLoading, setCaracterizacionCatalogsLoading] = useState(false);
  const [caracterizacionUi, setCaracterizacionUi] = useState({ estrato: '', grupoEtnico: '' });
  const [caracterizacionExporting, setCaracterizacionExporting] = useState('');
  const [egresadosDetalleActivo, setEgresadosDetalleActivo] = useState('');
  const [graduadosDashboardView, setGraduadosDashboardView] = useState('estadistica');
  const [graduadosGeneralData, setGraduadosGeneralData] = useState(null);
  const [graduadosGeneralLoading, setGraduadosGeneralLoading] = useState(false);
  const [graduadosGeneralProgramsFilter, setGraduadosGeneralProgramsFilter] = useState([]);
  const [graduadosGeneralAnioFilter, setGraduadosGeneralAnioFilter] = useState('todos');
  const [graduadosGeneralSearch, setGraduadosGeneralSearch] = useState('');
  const [desercionUi, setDesercionUi] = useState({
    programa: '',
    tipo: 'Todos',
    periodos: [],
    corteCohorte: 'Todos',
    rankingLimit: 7
  });
  const [desercionZoom, setDesercionZoom] = useState({ open: false, chartKey: '' });
  const [contextoExternoUi, setContextoExternoUi] = useState({
    programaObjetivo: '',
    alcance: 'Todos',
    base: 'Todos',
    periodos: []
  });
  const [empleabilidadUi, setEmpleabilidadUi] = useState({ programa: '', anios: [] });
  const [resumenEstadisticoUi, setResumenEstadisticoUi] = useState({ programa: '', module: 'informacion_general' });
  const [selectedIntegralProgram, setSelectedIntegralProgram] = useState('');
  const [selectedIntegralYears, setSelectedIntegralYears] = useState([]);
  const [generatingIntegralPdf, setGeneratingIntegralPdf] = useState(false);
  const [registrosCalificadosData, setRegistrosCalificadosData] = useState(null);
  const [registrosCalificadosLoading, setRegistrosCalificadosLoading] = useState(false);
  const [registrosCalificadosUi, setRegistrosCalificadosUi] = useState({ programa: '', estado: 'activos' });
  const [registrosCalificadosEvidence, setRegistrosCalificadosEvidence] = useState({
    open: false,
    loading: false,
    row: null,
    expected: [],
    files: []
  });
  const [matriculadosPanelData, setMatriculadosPanelData] = useState(null);
  const [matriculadosPanelLoading, setMatriculadosPanelLoading] = useState(false);
  const [matriculadosRefreshToken, setMatriculadosRefreshToken] = useState(0);
  const [matriculadosGeoSelection, setMatriculadosGeoSelection] = useState('');
  const [matriculadosMunicipioSelection, setMatriculadosMunicipioSelection] = useState('');
  const [geoHoverCard, setGeoHoverCard] = useState(null);
  const [matChartHidden, setMatChartHidden] = useState({});
  const [intlExpandedCountry, setIntlExpandedCountry] = useState(null);
  const [intlExpandedProgram, setIntlExpandedProgram] = useState(null);
  const [matriculadosIncidencias, setMatriculadosIncidencias] = useState([]);
  const [matriculadosIncidenciasLoading, setMatriculadosIncidenciasLoading] = useState(false);
  const [matriculadosIncidenciasPage, setMatriculadosIncidenciasPage] = useState(0);
  const [matriculadosIncidenciasTotal, setMatriculadosIncidenciasTotal] = useState(0);
  const [matriculadosIncidenciasSearch, setMatriculadosIncidenciasSearch] = useState('');
  const [matriculadosIncidenciasEstado, setMatriculadosIncidenciasEstado] = useState('pendiente');
  const [geoFilters, setGeoFilters] = useState({ programas: [], anios: [], periodos: ['1', '2'] });
  const [geoAppliedFilters, setGeoAppliedFilters] = useState({ programas: [], anios: [], periodos: ['1', '2'] });
  const [graduadosNivelFilter, setGraduadosNivelFilter] = useState('todos');
  const [graduadosChartPeriodFilter, setGraduadosChartPeriodFilter] = useState('');
  const [nivelExpandedKey, setNivelExpandedKey] = useState(null);
  const [sexoExpandedKey, setSexoExpandedKey] = useState(null);
  const [geoTerritorialFilters, setGeoTerritorialFilters] = useState({ sexos: [], niveles: [] });
  const [geoTerritorialAppliedFilters, setGeoTerritorialAppliedFilters] = useState({ sexos: [], niveles: [] });
  const [deptCentroids, setDeptCentroids] = useState({});
  const [municipalityGeoIndex, setMunicipalityGeoIndex] = useState({});
  const [deptGeoFeatures, setDeptGeoFeatures] = useState([]);
  const [adm2GeoFeatures, setAdm2GeoFeatures] = useState([]);
  const [deptGeoFeaturesReady, setDeptGeoFeaturesReady] = useState(false);
  const [matriculadosBundleReady, setMatriculadosBundleReady] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const cronId = params.get('cronogramaId') || params.get('id');
    const isCronTab = params.get('tab') === 'cronograma_movilidad';
    if (cronId || isCronTab) {
      navigate(`/dashboard/practica-integral-movilidad${location.search}`, { replace: true });
    }
  }, [location.search, navigate]);
  const geoFiltersInitializedRef = useRef(false);
  const geoTerritorialFiltersInitializedRef = useRef(false);
  const deptGeoLoadedRef = useRef(false);
  const adm2GeoLoadedRef = useRef(false);
  const seriesRowsReqRef = useRef(0);
  const matriculadosPanelReqRef = useRef(0);
  const matLoadedKeyRef = useRef(null);
  const matriculadosPanelDataRef = useRef(null);
  const graduadosGeneralCacheRef = useRef(new Map());
  const geoFiltersRef = useRef({ sexos: [], niveles: [] });
  const [matFilters, setMatFilters] = useState({ anios: [], periodos: [], programas: [] });
  const [matMasterCatalog, setMatMasterCatalog] = useState({ anios: [], periodos: [], programas: [] });
  useEffect(() => {
    if (!matriculadosPanelData) return;
    const newAnios = (matriculadosPanelData.aniosDisponibles || []).map(String).filter(Boolean);
    const newProgramas = (matriculadosPanelData.programasDisponibles || []).filter(Boolean);
    let newPeriodos = (matriculadosPanelData.periodosDisponibles || []).map((p) => String(p.label || p)).filter(Boolean);
    if (!newPeriodos.length && (matriculadosPanelData.semestres || []).length) {
      const periodos = [];
      (matriculadosPanelData.semestres || []).forEach((s) => {
        const yr = String(s.anio);
        if (s.semestre1 > 0) periodos.push(`${yr}-1`);
        if (s.semestre2 > 0) periodos.push(`${yr}-2`);
      });
      newPeriodos = periodos;
    }
    setMatMasterCatalog((prev) => {
      const mergedAnios = Array.from(new Set([...prev.anios, ...newAnios])).sort((a, b) => Number(a) - Number(b));
      const mergedPeriodos = Array.from(new Set([...prev.periodos, ...newPeriodos])).sort();
      const mergedProgramas = Array.from(new Set([...prev.programas, ...newProgramas])).sort();
      if (
        mergedAnios.length === prev.anios.length &&
        mergedPeriodos.length === prev.periodos.length &&
        mergedProgramas.length === prev.programas.length
      ) {
        return prev;
      }
      return {
        anios: mergedAnios,
        periodos: mergedPeriodos,
        programas: mergedProgramas
      };
    });
  }, [matriculadosPanelData]);

  useEffect(() => {
    if (menuView !== 'estadistica' || selectedCard !== 'poblacional') return;
    if (matMasterCatalog.programas.length > 0) return;

    let isMounted = true;
    gestionInformacionService
      .getEstadisticas({
        categoria: 'Poblacional',
        aggregate: 'matriculados_geo_dashboard'
      })
      .then((res) => {
        if (!isMounted || !res?.data) return;
        const payload = res.data;
        const anios = (payload.aniosDisponibles || []).map(String).filter(Boolean);
        const programas = (payload.programasDisponibles || []).filter(Boolean);
        let periodos = (payload.periodosDisponibles || []).map((p) => String(p.label || p)).filter(Boolean);
        if (!periodos.length && (payload.semestres || []).length) {
          (payload.semestres || []).forEach((s) => {
            const yr = String(s.anio);
            if (s.semestre1 > 0) periodos.push(`${yr}-1`);
            if (s.semestre2 > 0) periodos.push(`${yr}-2`);
          });
        }
        setMatMasterCatalog((prev) => ({
          anios: Array.from(new Set([...prev.anios, ...anios])).sort((a, b) => Number(a) - Number(b)),
          periodos: Array.from(new Set([...prev.periodos, ...periodos])).sort(),
          programas: Array.from(new Set([...prev.programas, ...programas])).sort((a, b) => a.localeCompare(b, 'es'))
        }));
      })
      .catch((err) => console.error('[MatriculadosMasterCatalog] Error fetching master options:', err));

    return () => {
      isMounted = false;
    };
  }, [menuView, selectedCard, matMasterCatalog.programas.length]);
  const [matHistoricoCache, setMatHistoricoCache] = useState(null);
  const [matProgramaCache, setMatProgramaCache] = useState({});
  const [matriculadosTab, setMatriculadosTab] = useState('general');
  const [resumenPoblacionalStage, setResumenPoblacionalStage] = useState('inscritos');
  const [matComparativoSemType, setMatComparativoSemType] = useState('IP');
  const [matAcordeonYears, setMatAcordeonYears] = useState(new Set());
  const [matAcordeonPeriods, setMatAcordeonPeriods] = useState(new Set());
  const [matNivelFilter, setMatNivelFilter] = useState('todos');
  const municipalSectionRef = useRef(null);
  const flujoStackedChartRef = useRef(null);
  const flujoRateChartRef = useRef(null);
  const graduadosBarChartRef = useRef(null);
  const graduadosLineChartRef = useRef(null);
  const graduadosGeneralCompositionRef = useRef(null);
  const resumenFlowStepperRef = useRef(null);
  const resumenStageDetailsRef = useRef(null);
  const resumenTotalCardRef = useRef(null);
  const resumenGenderCardRef = useRef(null);
  const resumenProgramTableRef = useRef(null);
  const matRechartsChartRef = useRef(null);
  const compactMatTableDataRef = useRef({ facList: [], activePeriods: [] });
  const GI_FILTER_LABEL_SX = { mb: 0.6, color: '#475569', fontWeight: 700, fontSize: 12.5 };
  const GI_FILTER_SELECT_SX = {
    width: '100%',
    height: 46,
    borderRadius: 1.6,
    bgcolor: '#ffffff',
    border: '1px solid #93c5fd',
    '& .MuiSelect-select': {
      minHeight: '46px !important',
      display: 'flex',
      alignItems: 'center',
      fontWeight: 700,
      fontSize: 13.5
    },
    '& .MuiOutlinedInput-notchedOutline': { borderColor: '#93c5fd' },
    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#60a5fa' },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#2563eb' }
  };
  const GI_SEGMENTED_SX = {
    height: 46,
    width: '100%',
    '& .MuiToggleButton-root': {
      flex: 1,
      textTransform: 'uppercase',
      fontWeight: 800,
      fontSize: 13.5,
      borderColor: '#93c5fd',
      color: '#1d4ed8',
      bgcolor: '#eff6ff'
    },
    '& .Mui-selected': {
      color: '#fff !important',
      bgcolor: '#3b82f6 !important'
    }
  };
  const GI_PRIMARY_ACTION_BTN_SX = {
    height: 46,
    borderRadius: 1.6,
    px: 3,
    fontWeight: 800,
    textTransform: 'none',
    color: '#ffffff',
    background: 'linear-gradient(90deg,#3155dd 0%, #7c3aed 55%, #db2777 100%)',
    boxShadow: '0 12px 26px -18px rgba(49,85,221,.85)',
    '&:hover': {
      background: 'linear-gradient(90deg,#2643b8 0%, #6d28d9 55%, #be185d 100%)'
    }
  };
  const GI_OUTLINE_ACTION_BTN_SX = {
    height: 46,
    borderRadius: 1.6,
    fontWeight: 800,
    borderColor: '#93c5fd',
    bgcolor: '#eef4ff',
    color: '#1e3a8a',
    textTransform: 'none',
    letterSpacing: 0
  };
  const GI_DASHBOARD_AUTO_GRID_SX = {
    display: 'grid',
    gap: 1.6,
    width: '100%',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(350px, 100%), 1fr))'
  };
  const GI_MATRICULADOS_LAYOUT_GRID_SX = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(380px, 100%), 1fr))',
    gap: '20px',
    width: '100%'
  };
  const poblacionalChartRef = useRef(null);
  const [matChartViewMode, setMatChartViewMode] = useState('bar');
  const [expandedCompactFacs, setExpandedCompactFacs] = useState(() => new Set());
  const flujoVariableChartRefs = useRef({});
  const autoFilterCatalogSignatureRef = useRef({});
  const statsFiltersModeRef = useRef({});
  const caracterizacionProgramsTouchedRef = useRef(false);
  const getSectionFilterMode = useCallback((sectionKey) => statsFiltersModeRef.current?.[sectionKey] || 'auto', []);
  const setSectionFilterMode = useCallback((sectionKey, mode) => {
    statsFiltersModeRef.current = {
      ...statsFiltersModeRef.current,
      [sectionKey]: mode
    };
  }, []);
  const activeStatsFilters = useMemo(
    () => statsFiltersBySection[statSection] || initialStatsFilters,
    [statsFiltersBySection, statSection]
  );
  const resetPoblacionalStatsFilters = useCallback(() => {
    setStatsFiltersBySection(buildInitialStatsFiltersBySection());
    statsFiltersModeRef.current = {};
    autoFilterCatalogSignatureRef.current = {};
  }, []);

  const handleMultiFilterChange = (key, value) => {
    const currentSection = statSection;
    setSectionFilterMode(currentSection, 'manual');
    const list = typeof value === 'string' ? value.split(',') : (Array.isArray(value) ? value : []);
    const clean = list.filter((item) => item !== '__ALL__');

    setStatsFiltersBySection((prev) => {
      const currentFilters = prev[currentSection] || initialStatsFilters;
      return {
        ...prev,
        [currentSection]: {
          ...currentFilters,
          [key]: clean
        }
      };
    });
  };

  const handleFlujoTableYearsChange = useCallback((value, options = []) => {
    const list = typeof value === 'string' ? value.split(',') : value;
    if (list.includes('__ALL__')) {
      const allSelected = options.length > 0 && flujoTableYearsFilter.length === options.length;
      setFlujoTableYearsFilter(allSelected ? [] : [...options]);
      return;
    }
    const clean = list.filter((item) => item !== '__ALL__' && options.includes(item));
    setFlujoTableYearsFilter(clean);
  }, [flujoTableYearsFilter.length]);

  const handleFlujoTableAcademicPeriodsChange = useCallback((value, options = []) => {
    const list = typeof value === 'string' ? value.split(',') : value;
    if (list.includes('__ALL__')) {
      const allSelected = options.length > 0 && flujoTableAcademicPeriodsFilter.length === options.length;
      setFlujoTableAcademicPeriodsFilter(allSelected ? [] : [...options]);
      return;
    }
    const clean = list.filter((item) => item !== '__ALL__' && options.includes(item));
    setFlujoTableAcademicPeriodsFilter(clean);
  }, [flujoTableAcademicPeriodsFilter.length]);

  const explicitGiModules = useMemo(
    () => normalizeModulePermissionList(user?.allowedModules),
    [user?.allowedModules]
  );
  const isPlaneacionGpInfoContext = useMemo(() => {
    const params = new URLSearchParams(location.search || '');
    return params.get('source') === 'planeacion_gpinfo';
  }, [location.search]);
  const isDirectDocumentalView = useMemo(() => {
    const params = new URLSearchParams(location.search || '');
    return isPlaneacionGpInfoContext
      && params.get('tab') === 'estadistica'
      && params.get('module') === 'gestion_procesos'
      && params.get('panel') === 'estadistica_documental';
  }, [isPlaneacionGpInfoContext, location.search]);
  const isGestionProcesosStatsRoute = useMemo(() => {
    const params = new URLSearchParams(location.search || '');
    return params.get('tab') === 'estadistica' && params.get('module') === 'gestion_procesos';
  }, [location.search]);

  const canDownloadDatabaseBackup = user?.role === ROLES.ADMINISTRADOR
    || explicitGiModules.includes('gestion_bases_datos.respaldo_descargar');
  const canRestoreDatabaseBackup = user?.role === ROLES.ADMINISTRADOR
    || explicitGiModules.includes('gestion_bases_datos.restaurar');
  const canExportDatabaseTables = user?.role === ROLES.ADMINISTRADOR
    || explicitGiModules.includes('gestion_bases_datos.datos_exportar');
  const canImportDatabaseData = user?.role === ROLES.ADMINISTRADOR
    || explicitGiModules.includes('gestion_bases_datos.importar');
  const canViewDatabaseBackup = canDownloadDatabaseBackup || canRestoreDatabaseBackup;
  const canViewDatabaseData = canExportDatabaseTables || canImportDatabaseData;
  const canManageBases = useMemo(
    () => user?.role === ROLES.ADMINISTRADOR
      || explicitGiModules.includes('gestion_bases_datos')
      || explicitGiModules.some((key) => key.startsWith('gestion_bases_datos.')),
    [user?.role, explicitGiModules]
  );
  const canManageBasesInView = canManageBases && !isPlaneacionGpInfoContext;
  useEffect(() => {
    if (!canViewDatabaseBackup && canViewDatabaseData && databaseCenterTab !== 'data') {
      setDatabaseCenterTab('data');
    } else if (!canViewDatabaseData && canViewDatabaseBackup && databaseCenterTab !== 'backup') {
      setDatabaseCenterTab('backup');
    }
  }, [canViewDatabaseBackup, canViewDatabaseData, databaseCenterTab]);
  useEffect(() => {
    if (!canImportDatabaseData && canExportDatabaseTables && databaseDataView !== 'catalog') {
      setDatabaseDataView('catalog');
    } else if (!canExportDatabaseTables && canImportDatabaseData && databaseDataView !== 'import') {
      setDatabaseDataView('import');
    }
  }, [canExportDatabaseTables, canImportDatabaseData, databaseDataView]);
  const canManageInfraestructura = useMemo(() => {
    return [ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role)
      || explicitGiModules.includes('infraestructura_fisica.gestionar');
  }, [user?.role, explicitGiModules]);

  const canViewInfraestructuraStats = useMemo(() => {
    return [ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role)
      || explicitGiModules.includes('infraestructura_fisica.ver')
      || explicitGiModules.includes('infraestructura_fisica.gestionar');
  }, [user?.role, explicitGiModules]);
  const visibleBaseKeys = useMemo(() => {
    const keys = [...getVisibleBaseKeysForUser(user)];
    if (canViewDatabaseData) keys.push('politicas_institucionales');
    if (user?.role === ROLES.PLANEACION_ESTRATEGICA && isPlaneacionGpInfoContext) {
      return keys.filter((key) => key !== 'gestion_procesos');
    }
    return keys;
  }, [isPlaneacionGpInfoContext, user, canViewDatabaseData]);
  const visiblePoblacionalDashboardKeys = useMemo(() => getVisiblePoblacionalDashboardKeysForUser(user), [user]);
  const canAccessSecurityApplication = useMemo(() => canViewSecurityApplication(user), [user]);
  const canAccessOficinaJuridica = useMemo(() => canViewOficinaJuridica(user), [user]);
  const visibleAcademicPrograms = useMemo(() => getVisibleAcademicProgramsForUser(user), [user]);
  const visibleBases = useMemo(() => BASES.filter((base) => {
    if (base.key === 'georreferencia') return false;
    if (base.key === 'oficina_juridica' && !canAccessOficinaJuridica) return false;
    return visibleBaseKeys.includes(base.key);
  }), [visibleBaseKeys, canAccessOficinaJuridica]);
  const visiblePoblacionalDashboardCards = useMemo(
    () => POBLACIONAL_DASHBOARD_CARDS.filter((card) => visiblePoblacionalDashboardKeys.includes(`poblacional_${card.key}`)),
    [visiblePoblacionalDashboardKeys]
  );
  const visibleGestionProcesosDashboards = useMemo(() => {
    if (user?.role === ROLES.ADMINISTRADOR) return ['estadistica_documental', 'estadisticas_formatos'];
    if (user?.role === ROLES.PLANEACION_ESTRATEGICA) return ['estadistica_documental', 'estadisticas_formatos'];
    const explicit = normalizeModulePermissionList(user?.allowedGestionProcesosDashboards);
    const legacy = normalizeModulePermissionList(user?.allowedModules).filter((x) => ['estadistica_documental', 'estadisticas_formatos'].includes(x));
    const merged = Array.from(new Set([...explicit, ...legacy]));
    if (merged.length > 0) return merged;
    if (user?.role === ROLES.GESTION_PROCESOS) return ['estadistica_documental', 'estadisticas_formatos'];
    return [];
  }, [user]);
  const visibleSaberProDashboards = useMemo(() => {
    if ([ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role)) {
      return [
        'saber_pro_consulta_individual',
        'saber_pro_validacion_masiva',
        'saber_pro_consulta_documentos_masiva',
        'saber_pro_individuales_general',
        'saber_pro_individuales_saber_pro',
        'saber_pro_individuales_tyt',
        'saber_pro_individuales_destacados',
        'saber_pro_individuales_competencias',
        'saber_pro_individuales_becas',
        'saber_pro_agregados_general',
        'saber_pro_agregados_competencias_especificas',
        'saber_pro_agregados_competencias_genericas',
        'saber_pro_agregados_comparativo_general',
        'saber_pro_agregados_comparativo_especificas',
        'saber_pro_valor_agregado_individual',
        'saber_pro_valor_agregado_resultado_general',
        'saber_pro_valor_agregado_estadistica_general',
        'saber_pro_valor_agregado_nbc',
        'saber_pro_valor_agregado_programas',
        'saber_pro_valor_agregado_institucional'
      ];
    }
    return normalizeModulePermissionList(user?.allowedSaberProDashboards);
  }, [user]);

  const categoria = BASE_LABEL[baseSeleccionada];
  const subbasesByBase = {
    poblacional: SUBBASES_POBLACIONAL,
    georreferencia: SUBBASES_GEOREFERENCIA,
    gestion_riesgo_ambiente: SUBBASES_GESTION_RIESGO_AMBIENTE,
    saber_pro: SUBBASES_SABER_PRO,
    recurso_humano: SUBBASES_RECURSO_HUMANO,
    autoevaluacion: SUBBASES_AUTOEVALUACION,
    registros_calificados_acreditacion: SUBBASES_REGISTROS_CALIFICADOS
  };
  const availableSubbases = subbasesByBase[baseSeleccionada] || [];
  const aplicaSubbase = availableSubbases.length > 0;
  const subcategoria = aplicaSubbase ? subBaseSeleccionada : '';
  const backendCategoria = baseSeleccionada === 'georreferencia'
    ? 'Georreferencia'
    : baseSeleccionada === 'registros_calificados_acreditacion'
      ? 'Registros Calificados y Acreditacion'
      : baseSeleccionada;
  const requiresSubSubBase = baseSeleccionada === 'poblacional' && subcategoria === 'Contexto Externo';
  const isPesvParkingSelection = baseSeleccionada === 'gestion_riesgo_ambiente' && subcategoria === 'Parqueaderos PESV';
  const isSelectionValid = Boolean(baseSeleccionada)
    && (!aplicaSubbase || Boolean(subBaseSeleccionada))
    && (!requiresSubSubBase || Boolean(subSubBaseSeleccionada));

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      if (canImportDatabaseData && menuView === 'gestion_bases') {
        const [listRes, resumenRes] = await Promise.all([
          gestionInformacionService.getCargues({
            page: page + 1,
            limit: rowsPerPage
          }),
          gestionInformacionService.getResumen({})
        ]);
        setEstadisticas(listRes.data.cargues || []);
        setTotal(listRes.data.pagination.total || 0);
        setResumen(resumenRes.data || { topCategorias: [], totales: {} });
      } else {
        const resumenRes = await gestionInformacionService.getResumen({});
        setEstadisticas([]);
        setTotal(0);
        setResumen(resumenRes.data || { topCategorias: [], totales: {} });
      }
    } catch (error) {
      enqueueSnackbar(error.response?.data?.message || 'Error al cargar datos', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [canImportDatabaseData, enqueueSnackbar, menuView, page, rowsPerPage]);

  const fetchRegistrosCalificadosDashboard = useCallback(async () => {
    setRegistrosCalificadosLoading(true);
    try {
      const response = await gestionInformacionService.getRegistrosCalificadosDashboard({
        programa: registrosCalificadosUi.programa || '',
        estado: registrosCalificadosUi.estado || 'activos',
        _ts: Date.now()
      });
      setRegistrosCalificadosData(response.data || null);
    } catch (error) {
      enqueueSnackbar(error.response?.data?.message || 'Error al cargar Registros Calificados y Acreditacion', { variant: 'error' });
    } finally {
      setRegistrosCalificadosLoading(false);
    }
  }, [enqueueSnackbar, registrosCalificadosUi]);

  const openRegistrosCalificadosEvidence = async (row) => {
    setRegistrosCalificadosEvidence({ open: true, loading: true, row, expected: [], files: [] });
    try {
      const response = await gestionInformacionService.getRegistrosCalificadosEvidencias(row.id);
      setRegistrosCalificadosEvidence({
        open: true,
        loading: false,
        row,
        expected: response?.data?.expected || [],
        files: response?.data?.files || []
      });
    } catch (error) {
      enqueueSnackbar(error.response?.data?.message || 'No se pudieron consultar las evidencias de Drive', { variant: 'error' });
      setRegistrosCalificadosEvidence((prev) => ({ ...prev, loading: false }));
    }
  };

  const fetchSeriesRows = useCallback(async (options = {}) => {
    const effectivePanel = options.panel || poblacionalPanel;
    const effectiveSection = options.section || statSection;
    const requestId = Date.now() + Math.random();
    seriesRowsReqRef.current = requestId;
    setSeriesLoading(true);
    try {
      let requestedSubcategorias = ['Inscritos', 'Admitidos', 'Primer Curso', 'Matriculados', 'Graduados'];
      if (effectivePanel === 'analytics') {
        const section = REPORT_SECTIONS.find((item) => item.key === effectiveSection);
        requestedSubcategorias = section?.subcategorias?.length ? [...section.subcategorias] : requestedSubcategorias;
        if (effectiveSection === 'graduados') {
          requestedSubcategorias.push('Cantidad Total Egresados');
        }
      } else if (effectivePanel === 'desercion') {
        requestedSubcategorias = ['Desercion'];
      } else if (effectivePanel === 'empleabilidad') {
        requestedSubcategorias = ['Empleabilidad'];
      } else if (effectivePanel === 'contexto_externo') {
        requestedSubcategorias = ['Contexto Externo'];
      } else if (effectivePanel === 'resumen_estadistico') {
        requestedSubcategorias = ['Inscritos', 'Admitidos', 'Primer Curso', 'Matriculados', 'Graduados', 'Desercion'];
      }

      const uniqueSubcategorias = Array.from(new Set(requestedSubcategorias));
      const response = await gestionInformacionService.getEstadisticas({
        categoria: 'Poblacional',
        aggregate: 'poblacional_series',
        subcategorias: uniqueSubcategorias.join(',')
      });
      if (seriesRowsReqRef.current !== requestId) return;
      const nextRows = response?.data?.estadisticas;
      setSeriesRows(Array.isArray(nextRows) ? nextRows : []);
      setLastSeriesSyncAt(new Date());
    } catch (error) {
      if (seriesRowsReqRef.current !== requestId) return;
      enqueueSnackbar(error.response?.data?.message || 'Error al cargar estadisticas historicas', { variant: 'error' });
    } finally {
      if (seriesRowsReqRef.current === requestId) {
        setSeriesLoading(false);
      }
    }
  }, [enqueueSnackbar, poblacionalPanel, statSection]);

  const fetchGraduadosGeneralDashboard = useCallback(async (options = {}) => {
    const anioStr = Array.isArray(graduadosGeneralAnioFilter)
      ? graduadosGeneralAnioFilter.join(',')
      : String(graduadosGeneralAnioFilter || 'todos');
    const cacheKey = graduadosGeneralAnioFilter && graduadosGeneralAnioFilter !== 'todos' && anioStr
      ? `anio:${anioStr}`
      : 'todos';
    if (!options.force && graduadosGeneralCacheRef.current.has(cacheKey)) {
      const cachedPayload = graduadosGeneralCacheRef.current.get(cacheKey);
      setGraduadosGeneralData(cachedPayload);
      const programOptions = (cachedPayload?.programas || []).map((row) => row.programa).filter(Boolean);
      setGraduadosGeneralProgramsFilter(programOptions);
      return;
    }
    setGraduadosGeneralLoading(true);
    try {
      const params = {
        categoria: 'Poblacional',
        aggregate: 'graduados_general_dashboard'
      };
      if (options.force) params._ts = Date.now();
      if (graduadosGeneralAnioFilter && graduadosGeneralAnioFilter !== 'todos' && anioStr) {
        params.anio = anioStr;
      }
      const response = await gestionInformacionService.getEstadisticas(params);
      const payload = response?.data || null;
      graduadosGeneralCacheRef.current.set(cacheKey, payload);
      setGraduadosGeneralData(payload);
      const programOptions = (payload?.programas || []).map((row) => row.programa).filter(Boolean);
      setGraduadosGeneralProgramsFilter(programOptions);
    } catch (error) {
      enqueueSnackbar(error.response?.data?.message || 'Error al cargar General de Graduados', { variant: 'error' });
      setGraduadosGeneralData(null);
    } finally {
      setGraduadosGeneralLoading(false);
    }
  }, [enqueueSnackbar, graduadosGeneralAnioFilter]);

  const fetchMatriculadosPanel = useCallback(async () => {
    if (menuView !== 'estadistica' || selectedCard !== 'poblacional' || poblacionalPanel !== 'analytics' || (statSection !== 'matriculados' && statSection !== 'resumen_poblacional')) return;
    const requestId = Date.now() + Math.random();
    matriculadosPanelReqRef.current = requestId;
    setMatriculadosPanelLoading(true);
    try {
      const _selPeriodos = matFilters.periodos || [];
      const isExplicitNonePeriod = _selPeriodos.length === 1 && _selPeriodos[0] === '__NONE__';
      const isExplicitNoneAnio = (matFilters.anios || []).length === 1 && (matFilters.anios || [])[0] === '__NONE__';
      const isExplicitNoneProg = (matFilters.programas || []).length === 1 && (matFilters.programas || [])[0] === '__NONE__';

      const requestParams = {
        categoria: 'Poblacional',
        aggregate: 'matriculados_geo_dashboard',
        programas: isExplicitNoneProg ? ['__NONE__'] : expandMatriculadosPrograms(matFilters.programas || [], matMasterCatalog.programas),
        anios: isExplicitNoneAnio ? ['__NONE__'] : (matFilters.anios || []),
        periodos: isExplicitNonePeriod ? ['__NONE__'] : _selPeriodos,
        sexos: [...(geoFiltersRef.current.sexos || [])],
        niveles: [...(geoFiltersRef.current.niveles || [])],
        force: 'true',
        _bust: Date.now()
      };
      const response = await gestionInformacionService.getEstadisticas(requestParams);
      if (matriculadosPanelReqRef.current !== requestId) return;
      const payload = response?.data || null;
      setMatriculadosPanelData(payload);
      if ((matFilters.periodos || []).length === 0 && (payload?.historico || []).length > 0) {
        setMatHistoricoCache(payload.historico);
      }
      setMatriculadosGeoSelection((prev) => {
        if (!prev) return '';
        const exists = (payload?.geography?.departments || []).some((item) => item.name === prev);
        return exists ? prev : '';
      });
    } catch (error) {
      if (matriculadosPanelReqRef.current !== requestId) return;
      console.error('[MatriculadosPanel] Error al cargar:', error?.response?.status, error?.response?.data || error?.message);
      enqueueSnackbar(error.response?.data?.message || 'Error al cargar panel de matriculados', { variant: 'error' });
    } finally {
      if (matriculadosPanelReqRef.current === requestId) {
        setMatriculadosPanelLoading(false);
      }
    }
  }, [
    matFilters,
    matMasterCatalog.programas,
    enqueueSnackbar,
    menuView,
    poblacionalPanel,
    selectedCard,
    statSection
  ]);
  useEffect(() => {
    geoFiltersRef.current = geoTerritorialAppliedFilters;
  }, [geoTerritorialAppliedFilters]);
  useEffect(() => {
    matriculadosPanelDataRef.current = matriculadosPanelData;
  }, [matriculadosPanelData]);
  const requestMatriculadosRefresh = useCallback(() => {
    matLoadedKeyRef.current = null;
    matriculadosPanelDataRef.current = null;
    setMatHistoricoCache(null);
    setMatProgramaCache({});
    setMatriculadosRefreshToken((prev) => prev + 1);
  }, []);

  const fetchMatriculadosProgramaComparison = useCallback(async (periods) => {
    if (!periods || periods.length === 0) return;
    try {
      const results = await Promise.all(
        periods.map(async (period) => {
          const parts = String(period).split('-');
          const anio = parts[0];
          const sem = parts[1];
          try {
            const response = await gestionInformacionService.getEstadisticas({
              categoria: 'Poblacional',
              aggregate: 'matriculados_geo_dashboard',
              programas: [],
              anios: [anio],
              periodos: [sem],
              sexos: [],
              niveles: []
            });
            const payload = response?.data || null;
            const progData = {};
            Object.values(payload?.programasPorSexo || {}).forEach((progList) => {
              (progList || []).forEach((p) => {
                const label = String(p.programa || '').trim();
                if (!label) return;
                if (!progData[label]) progData[label] = 0;
                progData[label] += normalizeNumber(p.total || 0);
              });
            });
            return { period, progData };
          } catch (_) {
            return { period, progData: {} };
          }
        })
      );
      const newCache = {};
      results.forEach(({ period, progData }) => {
        if (period) newCache[period] = progData;
      });
      setMatProgramaCache((prev) => ({ ...prev, ...newCache }));
    } catch (_) {}
  }, []);

  const matProgCacheFetchedRef = useRef(false);
  useEffect(() => {
    if (!matHistoricoCache || matHistoricoCache.length === 0) return;
    if (matProgCacheFetchedRef.current) return;
    matProgCacheFetchedRef.current = true;
    const periods = matHistoricoCache.map((h) => h.periodLabel).filter(Boolean);
    fetchMatriculadosProgramaComparison(periods);
  }, [matHistoricoCache]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMatriculadosIncidencias = useCallback(async () => {
    if (menuView !== 'estadistica' || selectedCard !== 'poblacional' || poblacionalPanel !== 'analytics' || statSection !== 'matriculados') return;
    setMatriculadosIncidenciasLoading(true);
    try {
      const response = await gestionInformacionService.getMatriculadosIncidencias({
        page: matriculadosIncidenciasPage + 1,
        limit: 10,
        estado: matriculadosIncidenciasEstado,
        search: matriculadosIncidenciasSearch
      });
      const payload = response?.data || {};
      setMatriculadosIncidencias(payload.rows || []);
      setMatriculadosIncidenciasTotal(Number(payload?.pagination?.total || 0));
    } catch (error) {
      enqueueSnackbar(error.response?.data?.message || 'Error al consultar incidencias de ubicacion', { variant: 'error' });
    } finally {
      setMatriculadosIncidenciasLoading(false);
    }
  }, [
    enqueueSnackbar,
    matriculadosIncidenciasEstado,
    matriculadosIncidenciasPage,
    matriculadosIncidenciasSearch,
    menuView,
    poblacionalPanel,
    selectedCard,
    statSection
  ]);

  const handleResolveMatriculadosIncidencia = useCallback(async (item, action) => {
    const accion = action === 'apply_suggested' ? 'aplicar la sugerencia' : 'marcar como ignorada';
    enqueueSnackbar(`La acción para ${accion} aún no está disponible en esta versión.`, { variant: 'info' });
    if (item?.id) {
      fetchMatriculadosIncidencias();
    }
  }, [enqueueSnackbar, fetchMatriculadosIncidencias]);

  useEffect(() => {
    const params = new URLSearchParams(location.search || '');
    const tab = params.get('tab');
    const module = params.get('module');
    const panel = params.get('panel');
    const base = params.get('base');
    const subbase = params.get('subbase');
    if (base && BASES.some((item) => item.key === base)) {
      setBaseSeleccionada(base);
      setSubBaseSeleccionada(subbase || '');
      setSubSubBaseSeleccionada('');
      setSelectedCard(null);
      setMenuView(canManageBasesInView ? 'gestion_bases' : 'estadistica');
      return;
    }
    if (tab === 'gestion_bases') {
      setSelectedCard(null);
      setMenuView(canManageBasesInView ? 'gestion_bases' : 'estadistica');
      return;
    }
    if (tab === 'estadistica') {
      setMenuView('estadistica');
      if (module === 'gestion_procesos') {
        setSelectedCard('gestion_procesos');
        setGestionProcesosPanel(['estadistica_documental', 'estadisticas_formatos'].includes(panel) ? panel : 'hub');
      } else if (module === 'vicerrectoria_financiera' && panel === 'viaticos') {
        setSelectedCard('vicerrectoria_financiera');
        setFinancialPanel('viaticos');
      } else {
        setSelectedCard(null);
      }
      return;
    }
    if (!tab && !base && !module) {
      setMenuView('estadistica');
      setSelectedCard(null);
      setGestionProcesosPanel('hub');
      return;
    }
    if (!canManageBasesInView) setMenuView('estadistica');
  }, [canManageBasesInView, location.search, location.state?.menuClickToken]);

  useEffect(() => {
    if (menuView !== 'estadistica') return;
    if (isGestionProcesosStatsRoute) return;
    if (!Array.isArray(visibleBaseKeys) || visibleBaseKeys.length === 0) {
      if (selectedCard && !['activity_monitor', 'security_application'].includes(selectedCard)) {
        setSelectedCard(null);
      }
      return;
    }
  }, [isGestionProcesosStatsRoute, menuView, visibleBaseKeys, selectedCard, resetPoblacionalStatsFilters]);

  useEffect(() => {
    if (isGestionProcesosStatsRoute) return;
    
    if (selectedCard && !['activity_monitor', 'security_application'].includes(selectedCard)) {
      if (!visibleBaseKeys.includes(selectedCard)) {
        setSelectedCard(null);
      }
    }
    
    if (baseSeleccionada && !visibleBaseKeys.includes(baseSeleccionada)) {
      setBaseSeleccionada('');
      setSubBaseSeleccionada('');
    }
  }, [isGestionProcesosStatsRoute, selectedCard, baseSeleccionada, visibleBaseKeys]);

  useEffect(() => {
    // Los tableros consultan sus propios datos; el historial solo se usa en bases.
    if (menuView === 'estadistica' && selectedCard) return;
    fetchData();
  }, [fetchData, menuView, selectedCard]);

  useEffect(() => {
    if (menuView === 'estadistica' && selectedCard === 'poblacional') {
      if (poblacionalPanel === 'analytics' && statSection === 'caracterizacion') return;
      fetchSeriesRows();
    }
  }, [fetchSeriesRows, menuView, selectedCard, statSection, poblacionalPanel]);

  useEffect(() => {
    if (menuView !== 'estadistica' || selectedCard !== 'poblacional' || poblacionalPanel !== 'analytics' || statSection !== 'caracterizacion') return;
    let cancelled = false;
    const loadCaracterizacionCatalogs = async () => {
      setCaracterizacionCatalogsLoading(true);
      try {
        const response = await gestionInformacionService.getEstadisticas({
          categoria: 'Poblacional',
          aggregate: 'caracterizacion_catalogos'
        });
        if (!cancelled) {
          setCaracterizacionCatalogs({
            anios: response?.data?.anios || [],
            periodos: response?.data?.periodos || [],
            programas: response?.data?.programas || []
          });
        }
      } catch (error) {
        if (!cancelled) {
          setCaracterizacionCatalogs({ anios: [], periodos: [], programas: [] });
          enqueueSnackbar(error.response?.data?.message || 'Error al cargar filtros de caracterización', { variant: 'error' });
        }
      } finally {
        if (!cancelled) setCaracterizacionCatalogsLoading(false);
      }
    };
    loadCaracterizacionCatalogs();
    return () => { cancelled = true; };
  }, [enqueueSnackbar, menuView, poblacionalPanel, selectedCard, statSection]);

  useEffect(() => {
    const isAutoMode = getSectionFilterMode('caracterizacion') === 'auto';
    const years = (caracterizacionCatalogs.anios || []).map(String).sort((a, b) => Number(b) - Number(a));
    const latestYear = years[0] || '';
    const latestPeriod = (caracterizacionCatalogs.periodos || [])
      .map((item) => String(item?.label || item || ''))
      .filter((label) => latestYear && label.startsWith(`${latestYear}-`))
      .sort((a, b) => Number(b.split('-')[1] || 0) - Number(a.split('-')[1] || 0))[0] || '';
    const programs = caracterizacionCatalogs.programas || [];
    if (!latestYear || !latestPeriod) return;

    setStatsFiltersBySection((prev) => {
      const current = prev.caracterizacion || initialStatsFilters;
      const next = {
        ...current,
        programas: caracterizacionProgramsTouchedRef.current ? current.programas : [...programs],
        anios: isAutoMode ? [latestYear] : current.anios,
        periodos: isAutoMode ? [latestPeriod] : current.periodos
      };
      if (JSON.stringify(current) === JSON.stringify(next)) return prev;
      return { ...prev, caracterizacion: next };
    });
  }, [caracterizacionCatalogs, getSectionFilterMode]);

  useEffect(() => {
    if (menuView === 'estadistica' && selectedCard === 'registros_calificados_acreditacion') {
      fetchRegistrosCalificadosDashboard();
    }
  }, [fetchRegistrosCalificadosDashboard, menuView, selectedCard]);

  useEffect(() => {
    if (menuView !== 'estadistica' || selectedCard !== 'poblacional' || poblacionalPanel !== 'analytics' || statSection !== 'graduados') return;
    fetchGraduadosGeneralDashboard();
  }, [fetchGraduadosGeneralDashboard, menuView, poblacionalPanel, selectedCard, statSection]);

  useEffect(() => {
    if (menuView !== 'estadistica' || selectedCard !== 'poblacional' || poblacionalPanel !== 'analytics' || (statSection !== 'matriculados' && statSection !== 'resumen_poblacional')) return;
    const currentKey = JSON.stringify([matFilters, matriculadosRefreshToken, matMasterCatalog.programas]);
    if (matriculadosPanelDataRef.current && matLoadedKeyRef.current === currentKey) return;
    matLoadedKeyRef.current = currentKey;
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (!cancelled) await fetchMatriculadosPanel();
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fetchMatriculadosPanel, matriculadosRefreshToken, matFilters, matMasterCatalog.programas, menuView, selectedCard, poblacionalPanel, statSection]);

  useEffect(() => {
    if (menuView !== 'estadistica' || selectedCard !== 'poblacional' || poblacionalPanel !== 'analytics' || statSection !== 'matriculados') return;
    let cancelled = false;
    const loadIncidencias = async () => {
      await Promise.allSettled([fetchMatriculadosIncidencias()]);
      if (cancelled) return;
    };
    loadIncidencias();
    return () => { cancelled = true; };
  }, [
    fetchMatriculadosIncidencias,
    matriculadosRefreshToken,
    menuView,
    selectedCard,
    poblacionalPanel,
    statSection,
    matriculadosIncidenciasPage,
    matriculadosIncidenciasEstado,
    matriculadosIncidenciasSearch
  ]);

  useEffect(() => {
    if (statSection !== 'matriculados') setMatriculadosGeoSelection('');
  }, [statSection]);

  useEffect(() => {
    if (menuView !== 'estadistica' || selectedCard !== 'poblacional' || statSection !== 'caracterizacion') return;
    const hasSingleYear = (activeStatsFilters.anios || []).length === 1;
    const hasSinglePeriod = (activeStatsFilters.periodos || []).length === 1;
    if (!hasSingleYear || !hasSinglePeriod) {
      setCaracterizacionPanel(null);
      setCaracterizacionPanelLoading(false);
      return;
    }
    let cancelled = false;
    const loadCaracterizacionPanel = async () => {
      setCaracterizacionPanelLoading(true);
      try {
        const programasCatalog = caracterizacionCatalogs.programas || [];
        const allProgramasSelected = activeStatsFilters.programas.length === 0
          || (programasCatalog.length > 0 && activeStatsFilters.programas.length === programasCatalog.length);
        const requestParams = {
          categoria: 'Poblacional',
          aggregate: 'caracterizacion_dashboard',
          programas: allProgramasSelected ? '' : activeStatsFilters.programas.join(','),
          anios: activeStatsFilters.anios.join(','),
          periodos: activeStatsFilters.periodos.join(',')
        };
        let response;
        try {
          response = await gestionInformacionService.getEstadisticas(requestParams);
        } catch (firstError) {
          const status = Number(firstError?.response?.status || 0);
          const isTransientError = status === 0 || status >= 500;
          if (!isTransientError || cancelled) throw firstError;
          await new Promise((resolve) => setTimeout(resolve, 650));
          if (cancelled) return;
          response = await gestionInformacionService.getEstadisticas(requestParams);
        }
        if (!cancelled) setCaracterizacionPanel(response?.data || null);
      } catch (error) {
        if (!cancelled) {
          setCaracterizacionPanel(null);
          enqueueSnackbar(error.response?.data?.message || 'Error al cargar dashboard de caracterizacion', { variant: 'error' });
        }
      } finally {
        if (!cancelled) setCaracterizacionPanelLoading(false);
      }
    };
    loadCaracterizacionPanel();
    return () => { cancelled = true; };
  }, [enqueueSnackbar, menuView, selectedCard, statSection, activeStatsFilters, caracterizacionCatalogs.programas]);

  const countMap = useMemo(() => {
    const map = {};
    (resumen.topCategorias || []).forEach((x) => {
      map[x.categoria] = Number(x.total || 0);
    });
    return map;
  }, [resumen.topCategorias]);

  const activePoblacionalSection = useMemo(
    () => REPORT_SECTIONS.find((section) => section.key === statSection) || REPORT_SECTIONS[0],
    [statSection]
  );

  const sectionCatalogs = useMemo(() => {
    return REPORT_SECTIONS.reduce((acc, section) => {
      const sectionRows = seriesRows.filter((row) =>
        section.subcategorias.includes(row.subcategoria) && isValidPoblacionalAnalysisYear(row.anio)
      );
      const programLabelByKey = new Map();
      sectionRows.forEach((row) => {
        const rawProgram = String(row.programa || '').replace(/\s+/g, ' ').trim();
        const key = normalizeProgramKey(rawProgram);
        if (!key) return;
        const existing = programLabelByKey.get(key);
        programLabelByKey.set(key, selectPreferredProgramLabel(existing, rawProgram));
      });
      const programas = Array.from(programLabelByKey.values()).sort((a, b) => a.localeCompare(b, 'es'));
      const facultadLabelByKey = new Map();
      sectionRows.forEach((row) => {
        const rawFacultad = String(getRowFacultyValue(row)).replace(/\s+/g, ' ').trim();
        const key = normalizeRawProgramKey(rawFacultad);
        if (!key) return;
        if (!facultadLabelByKey.has(key)) facultadLabelByKey.set(key, rawFacultad);
      });
      const facultades = Array.from(facultadLabelByKey.values()).sort((a, b) => a.localeCompare(b, 'es'));
      const anios = Array.from(new Set(sectionRows.map((row) => Number(row.anio)).filter((year) => Number.isFinite(year) && year > 0))).sort((a, b) => a - b);
      const periodMap = new Map();
      sectionRows.forEach((row) => {
        const { periodOrder, periodLabel } = getRowPeriodMeta(row);
        if (!periodMap.has(periodLabel)) periodMap.set(periodLabel, periodOrder);
      });
      const periodos = Array.from(periodMap.entries())
        .map(([label, order]) => ({ label, order }))
        .sort((a, b) => a.order - b.order);

      acc[section.key] = { rows: sectionRows, programas, facultades, anios, periodos };
      return acc;
    }, {});
  }, [seriesRows]);

  const activeSectionCatalog = sectionCatalogs[statSection] || { rows: [], programas: [], facultades: [], anios: [], periodos: [] };
  const programasDisponibles = activeSectionCatalog.programas;
  const facultadesDisponibles = useMemo(
    () => activeSectionCatalog.facultades || [],
    [activeSectionCatalog.facultades]
  );
  const aniosDisponibles = activeSectionCatalog.anios;
  const periodosDisponibles = activeSectionCatalog.periodos;

  const resetActiveStatsFilters = useCallback(() => {
    const currentSection = statSection;
    setSectionFilterMode(currentSection, 'auto');
    if (currentSection === 'caracterizacion') {
      caracterizacionProgramsTouchedRef.current = false;
      const years = (caracterizacionCatalogs.anios || []).map(String).sort((a, b) => Number(b) - Number(a));
      const latestYear = years[0] || '';
      const latestPeriod = (caracterizacionCatalogs.periodos || [])
        .map((item) => String(item?.label || item || ''))
        .filter((label) => latestYear && label.startsWith(`${latestYear}-`))
        .sort((a, b) => Number(b.split('-')[1] || 0) - Number(a.split('-')[1] || 0))[0] || '';
      setStatsFiltersBySection((prev) => ({
        ...prev,
        caracterizacion: {
          ...initialStatsFilters,
          programas: [...(caracterizacionCatalogs.programas || [])],
          anios: latestYear ? [latestYear] : [],
          periodos: latestPeriod ? [latestPeriod] : []
        }
      }));
      return;
    }
    setStatsFiltersBySection((prev) => ({
      ...prev,
      [currentSection]: currentSection === 'caracterizacion'
        ? {
          ...initialStatsFilters,
          programas: [...programasDisponibles],
          facultades: [...facultadesDisponibles]
        }
        : getAutoStatsFilters({
          programasDisponibles,
          facultadesDisponibles,
          aniosDisponibles,
          periodosDisponibles
        })
    }));
  }, [aniosDisponibles, caracterizacionCatalogs, facultadesDisponibles, periodosDisponibles, programasDisponibles, setSectionFilterMode, statSection]);

  const normalizeStatsFiltersWithCatalog = useCallback((filters, catalog) => {
    const safeCatalog = catalog || { programas: [], facultades: [], anios: [], periodos: [] };
    const programKeys = new Set(safeCatalog.programas.map((item) => normalizeProgramKey(item)));
    const facultadKeys = new Set((safeCatalog.facultades || []).map((item) => normalizeRawProgramKey(item)));
    return {
      programas: (filters?.programas || []).filter((item) => programKeys.has(normalizeProgramKey(item))),
      facultades: (filters?.facultades || []).filter((item) => facultadKeys.has(normalizeRawProgramKey(item))),
      anios: (filters?.anios || []).filter((item) => safeCatalog.anios.map((x) => String(x)).includes(item)),
      periodos: (filters?.periodos || []).filter((item) => safeCatalog.periodos.some((x) => x.label === item))
    };
  }, []);

  useEffect(() => {
    if (!seriesRows.length) return;
    const sectionKey = activePoblacionalSection?.key;
    if (sectionKey === 'caracterizacion') return;
    const activeCatalog = sectionCatalogs[sectionKey] || { programas: [], anios: [], periodos: [] };
    const nextSignature = JSON.stringify({
      section: sectionKey,
      programas: activeCatalog.programas,
      facultades: activeCatalog.facultades || [],
      anios: activeCatalog.anios,
      periodos: activeCatalog.periodos.map((x) => x.label)
    });
    if (autoFilterCatalogSignatureRef.current?.[sectionKey] === nextSignature) return;
    autoFilterCatalogSignatureRef.current = {
      ...autoFilterCatalogSignatureRef.current,
      [sectionKey]: nextSignature
    };
    setStatsFiltersBySection((prev) => {
      const currentSectionFilters = prev[sectionKey] || initialStatsFilters;
      if (getSectionFilterMode(sectionKey) === 'auto') {
        return {
          ...prev,
          [sectionKey]: sectionKey === 'caracterizacion'
            ? {
              ...initialStatsFilters,
              programas: [...activeCatalog.programas],
              facultades: [...(activeCatalog.facultades || [])]
            }
            : getAutoStatsFilters({
              programasDisponibles: activeCatalog.programas,
              facultadesDisponibles: activeCatalog.facultades || [],
              aniosDisponibles: activeCatalog.anios,
              periodosDisponibles: activeCatalog.periodos
            })
        };
      }
      return {
        ...prev,
        [sectionKey]: normalizeStatsFiltersWithCatalog(currentSectionFilters, activeCatalog)
      };
    });
  }, [seriesRows, sectionCatalogs, normalizeStatsFiltersWithCatalog, activePoblacionalSection, getSectionFilterMode]);

  const filteredSeriesRows = useMemo(() => {
    return applyStatsFiltersToRows({
      rows: activeSectionCatalog.rows,
      filters: activeStatsFilters,
      programasDisponibles,
      facultadesDisponibles,
      aniosDisponibles,
      periodosDisponibles
    });
  }, [activeSectionCatalog.rows, activeStatsFilters, programasDisponibles, facultadesDisponibles, aniosDisponibles, periodosDisponibles]);

  const sectionSeriesMap = useMemo(() => {
    return REPORT_SECTIONS.reduce((acc, section) => {
      const catalog = sectionCatalogs[section.key] || { programas: [], anios: [], periodos: [] };
      const sectionFilters = statsFiltersBySection[section.key] || initialStatsFilters;
      const sectionFilteredRows = applyStatsFiltersToRows({
        rows: catalog.rows || [],
        filters: sectionFilters,
        programasDisponibles: catalog.programas,
        facultadesDisponibles: catalog.facultades || [],
        aniosDisponibles: catalog.anios,
        periodosDisponibles: catalog.periodos
      });
      acc[section.key] = buildSectionSeries(sectionFilteredRows, section);
      return acc;
    }, {});
  }, [sectionCatalogs, statsFiltersBySection]);

  const activeSection = activePoblacionalSection;
  const activeSeries = useMemo(
    () => sectionSeriesMap[activeSection.key] || [],
    [sectionSeriesMap, activeSection.key]
  );
  const isSeriesInitialLoad = seriesLoading && seriesRows.length === 0;
  const isSeriesBackgroundRefresh = seriesLoading && seriesRows.length > 0;
  const cantidadTotalEgresadosRows = useMemo(
    () => applyStatsFiltersToRows({
      rows: activeSectionCatalog.rows.filter((row) => row.subcategoria === 'Cantidad Total Egresados'),
      filters: { ...activeStatsFilters, periodos: [] },
      programasDisponibles,
      facultadesDisponibles,
      aniosDisponibles,
      periodosDisponibles: []
    }),
    [activeSectionCatalog.rows, activeStatsFilters, programasDisponibles, facultadesDisponibles, aniosDisponibles]
  );
  const cantidadTotalEgresadosDashboard = useMemo(
    () => buildCantidadTotalEgresadosDashboard(cantidadTotalEgresadosRows),
    [cantidadTotalEgresadosRows]
  );
  const desercionRows = useMemo(
    () => seriesRows.filter((row) => row.subcategoria === 'Desercion'),
    [seriesRows]
  );
  const empleabilidadRows = useMemo(
    () => seriesRows.filter((row) => row.subcategoria === 'Empleabilidad'),
    [seriesRows]
  );
  const contextoExternoRows = useMemo(
    () => seriesRows.filter((row) => row.subcategoria === 'Contexto Externo'),
    [seriesRows]
  );
  const automaticChartAnalysis = useMemo(
    () => buildAutomaticChartAnalysis({ section: activeSection, series: activeSeries, statsFilters: activeStatsFilters }),
    [activeSection, activeSeries, activeStatsFilters]
  );
  const matriculadosDepartments = useMemo(
    () => matriculadosPanelData?.geography?.departments || [],
    [matriculadosPanelData]
  );
  const matriculadosRowsBase = useMemo(
    () => seriesRows.filter((row) => String(row?.subcategoria || '').toLowerCase() === 'matriculados'),
    [seriesRows]
  );
  const geoProgramMapBase = useMemo(
    () => buildCanonicalLabelMap(matriculadosRowsBase.map((row) => row?.programa)),
    [matriculadosRowsBase]
  );
  const geoProgramOptions = useMemo(
    () => Array.from(geoProgramMapBase.values()).sort((a, b) => a.localeCompare(b, 'es')),
    [geoProgramMapBase]
  );
  const geoYearOptions = useMemo(
    () => Array.from(new Set(matriculadosRowsBase.map((row) => String(Number(row?.anio || 0))).filter((year) => Number(year) > 0)))
      .sort((a, b) => Number(a) - Number(b)),
    [matriculadosRowsBase]
  );
  const geoPeriodOptions = useMemo(
    () => [
      { value: '1', label: 'Semestre 1' },
      { value: '2', label: 'Semestre 2' }
    ],
    []
  );
  const geoRowsByYear = useMemo(() => {
    if (!geoFilters.anios?.length) return matriculadosRowsBase;
    const selectedYears = new Set(geoFilters.anios.map((item) => String(item)));
    return matriculadosRowsBase.filter((row) => selectedYears.has(String(Number(row?.anio || 0))));
  }, [geoFilters.anios, matriculadosRowsBase]);
  const geoPeriodOptionsFiltered = useMemo(() => {
    const slots = new Set(geoRowsByYear.map((row) => getSemesterSlotFromGeoRow(row)));
    return geoPeriodOptions.filter((item) => slots.has(item.value));
  }, [geoPeriodOptions, geoRowsByYear]);
  const geoRowsByYearAndPeriod = useMemo(() => {
    if (!geoFilters.periodos?.length) return geoRowsByYear;
    const selectedSlots = new Set(geoFilters.periodos);
    return geoRowsByYear.filter((row) => selectedSlots.has(getSemesterSlotFromGeoRow(row)));
  }, [geoFilters.periodos, geoRowsByYear]);
  const geoProgramMapFiltered = useMemo(
    () => buildCanonicalLabelMap(geoRowsByYearAndPeriod.map((row) => row?.programa)),
    [geoRowsByYearAndPeriod]
  );
  const geoProgramOptionsFiltered = useMemo(
    () => Array.from(geoProgramMapFiltered.values()).sort((a, b) => a.localeCompare(b, 'es')),
    [geoProgramMapFiltered]
  );
  const selectedMatriculadosDepartment = useMemo(
    () => matriculadosDepartments.find((item) => item.name === matriculadosGeoSelection) || null,
    [matriculadosDepartments, matriculadosGeoSelection]
  );
  const selectedMatriculadosMunicipality = useMemo(
    () => (selectedMatriculadosDepartment?.municipios || []).find(
      (item) => normalizeGeoNameKey(item?.municipio || '') === normalizeGeoNameKey(matriculadosMunicipioSelection || '')
    ) || null,
    [matriculadosMunicipioSelection, selectedMatriculadosDepartment]
  );
  const handleSelectMatriculadosDepartment = useCallback((departmentName = '') => {
    const nextName = String(departmentName || '').trim();
    setMatriculadosMunicipioSelection('');
    setMatriculadosGeoSelection((prev) => prev === nextName ? '' : nextName);
    if (nextName) {
      window.requestAnimationFrame(() => {
        municipalSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, []);
  const activeTerritorialScope = useMemo(() => {
    if (selectedMatriculadosMunicipality) {
      return {
        total: normalizeNumber(selectedMatriculadosMunicipality.total || 0),
        sexo: selectedMatriculadosMunicipality.sexo || [],
        historico: selectedMatriculadosMunicipality.historico || []
      };
    }
    if (selectedMatriculadosDepartment) {
      return {
        total: normalizeNumber(selectedMatriculadosDepartment.total || 0),
        sexo: selectedMatriculadosDepartment.sexo || [],
        historico: selectedMatriculadosDepartment.historico || []
      };
    }
    return {
      total: normalizeNumber(matriculadosPanelData?.totalRegistros || 0),
      sexo: matriculadosPanelData?.sexo || [],
      historico: matriculadosPanelData?.historico || []
    };
  }, [matriculadosPanelData, selectedMatriculadosDepartment, selectedMatriculadosMunicipality]);
  const matriculadosCountries = useMemo(
    () => (matriculadosPanelData?.geography?.countries || []).filter((item) => item.name !== 'COLOMBIA'),
    [matriculadosPanelData]
  );
  const geoSexoOptions = useMemo(
    () => (matriculadosPanelData?.sexosDisponibles || []).filter(Boolean),
    [matriculadosPanelData]
  );
  const geoNivelOptions = useMemo(
    () => (matriculadosPanelData?.nivelesDisponibles || []).filter(Boolean),
    [matriculadosPanelData]
  );
  const matriculadosAniosDisponibles = useMemo(
    () => Array.from(new Set((matriculadosPanelData?.aniosDisponibles || []).map((yr) => String(yr)).filter(Boolean))).sort(),
    [matriculadosPanelData]
  );
  const matriculadosProgramasDisponibles = useMemo(
    () => (matriculadosPanelData?.programasDisponibles || []).filter(Boolean),
    [matriculadosPanelData]
  );
  const matriculadosPeriodosDisponibles = useMemo(() => {
    const semestres = matriculadosPanelData?.semestres || [];
    const periodos = [];
    semestres.forEach((s) => {
      const yr = String(s.anio);
      if (s.semestre1 > 0) periodos.push({ label: `${yr}-1`, order: Number(yr) * 10 + 1 });
      if (s.semestre2 > 0) periodos.push({ label: `${yr}-2`, order: Number(yr) * 10 + 2 });
    });
    return periodos.sort((a, b) => a.order - b.order);
  }, [matriculadosPanelData]);
  const matriculadosDepartmentsMapData = useMemo(
    () => (matriculadosDepartments || []).map((item) => ({
      name: String(item?.name || ''),
      total: normalizeNumber(item?.total || 0)
    })).filter((item) => item.name),
    [matriculadosDepartments]
  );
  const matriculadosMunicipiosMapData = useMemo(
    () => ((selectedMatriculadosDepartment?.municipios || []).map((item) => ({
      municipio: String(item?.municipio || ''),
      total: normalizeNumber(item?.total || 0)
    })).filter((item) => item.municipio)),
    [selectedMatriculadosDepartment]
  );
  useEffect(() => {
    if (!matriculadosMunicipioSelection) return;
    const exists = matriculadosMunicipiosMapData.some(
      (item) => normalizeGeoNameKey(item.municipio) === normalizeGeoNameKey(matriculadosMunicipioSelection)
    );
    if (!exists) setMatriculadosMunicipioSelection('');
  }, [matriculadosMunicipioSelection, matriculadosMunicipiosMapData]);
  useEffect(() => {
    setGeoHoverCard(null);
  }, [matriculadosGeoSelection, matriculadosMunicipioSelection]);
  useEffect(() => {
    setMatriculadosMunicipioSelection('');
  }, [matriculadosGeoSelection]);
  useEffect(() => {
    if ((matFilters.anios || []).length > 0) {
      const selectedYears = matFilters.anios || [];
      const yearSet = new Set(selectedYears.map((y) => String(y)));
      setMatFilters((prev) => {
        const valid = (prev.periodos || []).filter((p) => {
          const pYear = String(p).split('-')[0];
          return yearSet.has(pYear);
        });
        if (valid.length !== (prev.periodos || []).length) {
          return { ...prev, periodos: valid };
        }
        return prev;
      });
    }
  }, [matFilters.anios]);
  useEffect(() => {
    if ((activeStatsFilters.anios || []).length > 0 && activeSectionCatalog.rows?.length > 0) {
      const selectedYears = activeStatsFilters.anios || [];
      const yearSet = new Set(selectedYears.map((y) => String(y)));
      const validPeriods = new Set();
      (activeSectionCatalog.rows || []).forEach((r) => {
        if (yearSet.has(String(r.anio))) {
          const periodStr = r.periodo_normalizado || r.periodo || getRowPeriodMeta(r)?.periodLabel || '';
          if (periodStr) validPeriods.add(periodStr);
        }
      });
      const allOptions = (periodosDisponibles || []).map((p) => p.label || p);
      const filtered = allOptions.filter((p) => validPeriods.has(p));
      if (filtered.length === 1) {
        const singleP = filtered[0];
        if ((activeStatsFilters.periodos || [])[0] !== singleP || (activeStatsFilters.periodos || []).length !== 1) {
          handleMultiFilterChange('periodos', [singleP], allOptions);
        }
      }
    }
  }, [activeStatsFilters.anios, activeSectionCatalog.rows, periodosDisponibles, activeStatsFilters.periodos, handleMultiFilterChange]);
  const matriculadosMunicipiosGeoPoints = useMemo(() => {
    const selectedDeptKey = normalizeGeoNameKey(selectedMatriculadosDepartment?.name || '');
    if (!selectedDeptKey) return [];
    const deptCentroid = deptCentroids[selectedDeptKey] || null;
    const points = matriculadosMunicipiosMapData.map((item, index) => {
      const muniKey = normalizeGeoNameKey(item.municipio);
      const geo = municipalityGeoIndex[`${selectedDeptKey}|${muniKey}`] || null;
      if (geo && Number.isFinite(geo.lat) && Number.isFinite(geo.lon)) {
        return { ...item, lat: geo.lat, lon: geo.lon, source: 'geo' };
      }
      const fallbackHash = hashString(`${selectedDeptKey}|${item.municipio}|${index}`);
      const baseLon = Number.isFinite(deptCentroid?.lon) ? deptCentroid.lon : -74;
      const baseLat = Number.isFinite(deptCentroid?.lat) ? deptCentroid.lat : 4.5;
      return {
        ...item,
        lon: baseLon + (((fallbackHash % 1000) / 1000) - 0.5) * 1.6,
        lat: baseLat + ((((Math.floor(fallbackHash / 31) % 1000) / 1000) - 0.5) * 1.6),
        source: 'fallback'
      };
    }).filter((item) => Number.isFinite(item.lon) && Number.isFinite(item.lat));
    const maxTotal = Math.max(...points.map((p) => normalizeNumber(p.total || 0)), 1);
    return points.map((item) => ({
      ...item,
      radius: 35 + Math.round((normalizeNumber(item.total || 0) / maxTotal) * 180)
    }));
  }, [deptCentroids, matriculadosMunicipiosMapData, municipalityGeoIndex, selectedMatriculadosDepartment?.name]);
  const departmentTotalsByKey = useMemo(() => {
    const map = new Map();
    (matriculadosDepartmentsMapData || []).forEach((item) => {
      const key = normalizeGeoNameKey(item.name);
      if (!key) return;
      map.set(key, { total: normalizeNumber(item.total || 0), label: item.name });
    });
    return map;
  }, [matriculadosDepartmentsMapData]);
  const deptGeoPolygons = useMemo(() => {
    const features = Array.isArray(deptGeoFeatures) ? deptGeoFeatures : [];
    const rows = features.map((feature) => {
      const shapeName = String(feature?.properties?.shapeName || '').trim();
      const key = normalizeGeoNameKey(shapeName);
      const rings = geometryToRings(feature?.geometry);
      const info = departmentTotalsByKey.get(key) || { total: 0, label: shapeName };
      const rowBBox = computeRingsBBox(rings);
      const centroid = (deptCentroids[key] && Number.isFinite(deptCentroids[key].lat) && Number.isFinite(deptCentroids[key].lon))
        ? { lat: deptCentroids[key].lat, lon: deptCentroids[key].lon }
        : {
          lat: (rowBBox.minLat + rowBBox.maxLat) / 2,
          lon: (rowBBox.minLon + rowBBox.maxLon) / 2
        };
      return {
        key,
        name: info.label || shapeName,
        shapeName,
        total: normalizeNumber(info.total || 0),
        rings,
        centroid
      };
    }).filter((item) => item.rings.length > 0);
    const bbox = computeRingsBBox(rows.flatMap((r) => r.rings));
    const maxTotal = Math.max(...rows.map((r) => r.total), 1);
    return rows.map((row) => ({
      ...row,
      path: buildSvgPathFromRings(
        row.rings,
        bbox,
        COLOMBIA_MAP_CANVAS_WIDTH,
        COLOMBIA_MAP_CANVAS_HEIGHT,
        COLOMBIA_MAP_CANVAS_PADDING
      ),
      intensity: Math.max(0.12, row.total > 0 ? (row.total / maxTotal) : 0.06)
    }));
  }, [departmentTotalsByKey, deptCentroids, deptGeoFeatures]);
  const deptMapBbox = useMemo(
    () => computeRingsBBox(deptGeoPolygons.flatMap((r) => r.rings)),
    [deptGeoPolygons]
  );
  const selectedDeptGeoPolygon = useMemo(() => {
    const key = normalizeGeoNameKey(selectedMatriculadosDepartment?.name || matriculadosGeoSelection || '');
    return deptGeoPolygons.find((item) => item.key === key) || null;
  }, [deptGeoPolygons, matriculadosGeoSelection, selectedMatriculadosDepartment?.name]);
  const muniMapBounds = useMemo(() => {
    if (selectedDeptGeoPolygon?.rings?.length) {
      const b = computeRingsBBox(selectedDeptGeoPolygon.rings);
      return { lonMin: b.minLon, lonMax: b.maxLon, latMin: b.minLat, latMax: b.maxLat };
    }
    if (!matriculadosMunicipiosGeoPoints.length) {
      const selectedDeptKey = normalizeGeoNameKey(selectedMatriculadosDepartment?.name || '');
      const c = deptCentroids[selectedDeptKey];
      if (c && Number.isFinite(c.lat) && Number.isFinite(c.lon)) {
        return { lonMin: c.lon - 1.4, lonMax: c.lon + 1.4, latMin: c.lat - 1.4, latMax: c.lat + 1.4 };
      }
      return { lonMin: -78, lonMax: -71, latMin: 0.5, latMax: 8.5 };
    }
    const lons = matriculadosMunicipiosGeoPoints.map((p) => p.lon);
    const lats = matriculadosMunicipiosGeoPoints.map((p) => p.lat);
    return {
      lonMin: Math.min(...lons) - 0.45,
      lonMax: Math.max(...lons) + 0.45,
      latMin: Math.min(...lats) - 0.45,
      latMax: Math.max(...lats) + 0.45
    };
  }, [deptCentroids, matriculadosMunicipiosGeoPoints, selectedDeptGeoPolygon, selectedMatriculadosDepartment?.name]);
  const deptMunicipalityPolygons = useMemo(() => {
    if (!selectedDeptGeoPolygon?.rings?.length || !Array.isArray(adm2GeoFeatures) || adm2GeoFeatures.length === 0) return [];

    const deptBbox = computeRingsBBox(selectedDeptGeoPolygon.rings);
    const nameToTotal = new Map(
      (selectedMatriculadosDepartment?.municipios || []).map((item) => [
        normalizeGeoNameKey(item?.municipio || ''),
        normalizeNumber(item?.total || 0)
      ])
    );
    const rows = adm2GeoFeatures
      .map((feature) => {
        const shapeName = String(feature?.properties?.shapeName || '').trim();
        const muniKey = normalizeGeoNameKey(shapeName);
        if (!muniKey) return null;
        const rings = geometryToRings(feature?.geometry);
        if (!rings.length) return null;
        const rowBbox = computeRingsBBox(rings);
        const centroidLon = (rowBbox.minLon + rowBbox.maxLon) / 2;
        const centroidLat = (rowBbox.minLat + rowBbox.maxLat) / 2;

        const inDeptBbox = centroidLon >= deptBbox.minLon
          && centroidLon <= deptBbox.maxLon
          && centroidLat >= deptBbox.minLat
          && centroidLat <= deptBbox.maxLat;
        if (!inDeptBbox) return null;
        if (!isPointInAnyRing(centroidLon, centroidLat, selectedDeptGeoPolygon.rings)) return null;

        const total = nameToTotal.get(muniKey) || 0;
        return {
          key: `${selectedDeptGeoPolygon.key}|${muniKey}`,
          name: shapeName,
          muniKey,
          total,
          centroidLon,
          centroidLat,
          path: buildSvgPathFromRings(rings, {
            minLon: muniMapBounds.lonMin,
            maxLon: muniMapBounds.lonMax,
            minLat: muniMapBounds.latMin,
            maxLat: muniMapBounds.latMax
          }, DEPARTMENT_MAP_CANVAS_WIDTH, DEPARTMENT_MAP_CANVAS_HEIGHT, DEPARTMENT_MAP_CANVAS_PADDING)
        };
      })
      .filter(Boolean);

    const maxTotal = Math.max(...rows.map((item) => normalizeNumber(item.total || 0)), 1);
    return rows.map((item) => ({
      ...item,
      intensity: item.total > 0 ? Math.max(0.16, item.total / maxTotal) : 0
    }));
  }, [adm2GeoFeatures, muniMapBounds, selectedDeptGeoPolygon, selectedMatriculadosDepartment?.municipios]);
  const departmentMapPins = useMemo(() => (
    deptGeoPolygons
      .filter((shape) => normalizeNumber(shape.total || 0) > 0)
      .map((shape) => {
        const point = projectLonLatToSvg({
          lon: shape.centroid?.lon,
          lat: shape.centroid?.lat,
          bbox: deptMapBbox,
          width: COLOMBIA_MAP_CANVAS_WIDTH,
          height: COLOMBIA_MAP_CANVAS_HEIGHT,
          padding: Math.max(COLOMBIA_MAP_CANVAS_PADDING, 20)
        });
        return {
          key: shape.key,
          name: normalizeUiUpper(shape.name || ''),
          total: normalizeNumber(shape.total || 0),
          percent: total > 0 ? (normalizeNumber(shape.total || 0) / total) * 100 : 0,
          x: point.x,
          y: point.y
        };
      })
      .filter((item) => Number.isFinite(item.x) && Number.isFinite(item.y))
      .sort((a, b) => normalizeNumber(b.total || 0) - normalizeNumber(a.total || 0))
  ), [deptGeoPolygons, deptMapBbox, total]);
  const municipalityPins = useMemo(
    () => deptMunicipalityPolygons
      .filter((item) => normalizeNumber(item.total || 0) > 0)
      .map((item) => {
        const point = projectLonLatToSvg({
          lon: Number(item.centroidLon),
          lat: Number(item.centroidLat),
          bbox: {
            minLon: muniMapBounds.lonMin,
            maxLon: muniMapBounds.lonMax,
            minLat: muniMapBounds.latMin,
            maxLat: muniMapBounds.latMax
          },
          width: DEPARTMENT_MAP_CANVAS_WIDTH,
          height: DEPARTMENT_MAP_CANVAS_HEIGHT,
          padding: DEPARTMENT_MAP_CANVAS_PADDING
        });
        return {
          key: item.key,
          muniKey: item.muniKey,
          name: normalizeUiUpper(item.name || ''),
          total: normalizeNumber(item.total || 0),
          x: point.x,
          y: point.y
        };
      })
      .filter((item) => Number.isFinite(item.x) && Number.isFinite(item.y))
      .sort((a, b) => normalizeNumber(b.total || 0) - normalizeNumber(a.total || 0)),
    [deptMunicipalityPolygons, muniMapBounds]
  );
  const sexoPalette = useMemo(() => ({
    Femenino: '#EC4899',
    Masculino: '#3B82F6',
    'No binario': '#8b5cf6',
    'Sin informacion': '#94a3b8'
  }), []);
  const sexPieData = useMemo(() => {
    const total = normalizeNumber(activeTerritorialScope?.total || 0);
    return (activeTerritorialScope?.sexo || [])
      .map((item) => ({
        ...item,
        total: normalizeNumber(item.total || 0),
        color: sexoPalette[item.name] || '#64748b',
        percent: total > 0 ? (normalizeNumber(item.total || 0) / total) * 100 : 0
      }))
      .sort((a, b) => normalizeNumber(b.total || 0) - normalizeNumber(a.total || 0));
  }, [activeTerritorialScope, sexoPalette]);
  const matriculadosHistorico = useMemo(() => activeTerritorialScope?.historico || [], [activeTerritorialScope]);
  const matriculadosAnalysisText = useMemo(() => {
    const total = normalizeNumber(matriculadosPanelData?.totalRegistros || 0);
    const deptoTop = matriculadosDepartments[0];
    const countryTop = matriculadosCountries[0];
    const sexTop = sexPieData[0];
    const lastPoint = matriculadosHistorico[matriculadosHistorico.length - 1];
    const firstPoint = matriculadosHistorico[0];
    const growth = firstPoint && lastPoint && normalizeNumber(firstPoint.total || 0) > 0
      ? ((normalizeNumber(lastPoint.total || 0) - normalizeNumber(firstPoint.total || 0)) / normalizeNumber(firstPoint.total || 1)) * 100
      : null;

    return [
      `Con los filtros activos se registran ${formatNumber(total)} estudiantes matriculados.`,
      deptoTop ? `El mayor origen nacional es ${deptoTop.name} con ${formatNumber(deptoTop.total)} estudiantes.` : 'No hay departamentos reportados en la muestra actual.',
      sexTop ? `La mayor participacion por sexo biologico es ${sexTop.name.toLowerCase()} (${sexTop.percent.toFixed(1)}%).` : 'No hay informacion de sexo biologico en la muestra.',
      lastPoint ? `El ultimo semestre visible es ${lastPoint.periodLabel} con ${formatNumber(lastPoint.total)} matriculados.` : 'No hay serie historica disponible para los filtros.',
      growth === null ? 'No se pudo calcular variacion por falta de puntos comparables.' : `Variacion del primer al ultimo semestre visible: ${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%.`,
      countryTop ? `En origen internacional predomina ${countryTop.name} con ${formatNumber(countryTop.total)} estudiantes.` : 'No se reportan estudiantes internacionales para los filtros aplicados.'
    ].join('\n');
  }, [matriculadosPanelData, matriculadosDepartments, matriculadosCountries, sexPieData, matriculadosHistorico]);

  useEffect(() => {
    const departments = matriculadosPanelData?.geography?.departments || [];
    const deptMap = {};
    const muniMap = {};
    departments.forEach((item) => {
      const deptKey = normalizeGeoNameKey(item?.name || '');
      const lat = normalizeNumber(item?.lat);
      const lon = normalizeNumber(item?.lon);
      if (deptKey && Number.isFinite(lat) && Number.isFinite(lon)) {
        deptMap[deptKey] = { lat, lon };
      }
      (item?.municipios || []).forEach((muni) => {
        const muniKey = normalizeGeoNameKey(muni?.municipio || '');
        const muniLat = normalizeNumber(muni?.lat);
        const muniLon = normalizeNumber(muni?.lon);
        if (deptKey && muniKey && Number.isFinite(muniLat) && Number.isFinite(muniLon)) {
          muniMap[`${deptKey}|${muniKey}`] = { lat: muniLat, lon: muniLon };
        }
      });
    });
    setDeptCentroids(deptMap);
    setMunicipalityGeoIndex(muniMap);
  }, [matriculadosPanelData]);

  useEffect(() => {
    if (deptGeoLoadedRef.current) return;
    deptGeoLoadedRef.current = true;
    setDeptGeoFeaturesReady(false);
    const loadGeoJson = async () => {
      const publicUrl = String(process.env.PUBLIC_URL || '').trim();
      const baseCandidates = [
        '/geodata/colombia_adm1.geojson',
        'geodata/colombia_adm1.geojson'
      ];
      if (publicUrl) {
        const normalized = publicUrl.endsWith('/') ? publicUrl.slice(0, -1) : publicUrl;
        baseCandidates.unshift(`${normalized}/geodata/colombia_adm1.geojson`);
      }
      const candidates = Array.from(new Set(baseCandidates));

      for (const pathCandidate of candidates) {
        try {
          const url = new URL(pathCandidate, window.location.origin).toString();
          const response = await fetch(url, { cache: 'no-store' });
          if (!response.ok) continue;
          const geojson = await response.json();
          const features = (geojson?.features || []).map((f) => ({
            ...f,
            properties: {
              ...f.properties,
              shapeName: f.properties?.NOMBRE_DPT || f.properties?.NAME_1 || f.properties?.shapeName || ''
            }
          }));
          if (features.length > 0) {
            setDeptGeoFeatures(features);
            setDeptGeoFeaturesReady(true);
            return;
          }
        } catch (_) {
          // continue with next candidate
        }
      }

      setDeptGeoFeatures([]);
      setDeptGeoFeaturesReady(true);
    };

    loadGeoJson();
  }, []);

  useEffect(() => {
    if (adm2GeoLoadedRef.current) return;
    adm2GeoLoadedRef.current = true;

    const loadAdm2GeoJson = async () => {
      const publicUrl = String(process.env.PUBLIC_URL || '').trim();
      const baseCandidates = [
        '/geodata/colombia_adm2.geojson',
        'geodata/colombia_adm2.geojson'
      ];
      if (publicUrl) {
        const normalized = publicUrl.endsWith('/') ? publicUrl.slice(0, -1) : publicUrl;
        baseCandidates.unshift(`${normalized}/geodata/colombia_adm2.geojson`);
      }
      const candidates = Array.from(new Set(baseCandidates));

      for (const pathCandidate of candidates) {
        try {
          const url = new URL(pathCandidate, window.location.origin).toString();
          const response = await fetch(url, { cache: 'no-store' });
          if (!response.ok) continue;
          const geojson = await response.json();
          const features = (geojson?.features || []).map((f) => ({
            ...f,
            properties: {
              ...f.properties,
              shapeName: f.properties?.shapeName || f.properties?.NOMBRE_MPI || f.properties?.name || ''
            }
          }));
          if (features.length > 0) {
            setAdm2GeoFeatures(features);
            return;
          }
        } catch (_) {
          // continue with next candidate
        }
      }

      setAdm2GeoFeatures([]);
    };

    loadAdm2GeoJson();
  }, []);

  useEffect(() => {
    if (menuView !== 'estadistica' || selectedCard !== 'poblacional' || poblacionalPanel !== 'analytics' || statSection !== 'matriculados') {
      setMatriculadosBundleReady(false);
      return;
    }
    if (!matriculadosPanelLoading && !matriculadosIncidenciasLoading && deptGeoFeaturesReady && matriculadosPanelData) {
      setMatriculadosBundleReady(true);
    }
  }, [
    deptGeoFeaturesReady,
    matriculadosIncidenciasLoading,
    matriculadosPanelData,
    matriculadosPanelLoading,
    menuView,
    poblacionalPanel,
    selectedCard,
    statSection
  ]);
  useEffect(() => {
    setGeoFilters((prev) => {
      if (!geoFiltersInitializedRef.current) {
        geoFiltersInitializedRef.current = true;
        const initial = {
          programas: [...geoProgramOptions],
          anios: [...geoYearOptions],
          periodos: ['1', '2']
        };
        setGeoAppliedFilters(initial);
        return initial;
      }
      const filteredProgramas = prev.programas.filter((item) => geoProgramOptionsFiltered.includes(item));
      const filteredAnios = prev.anios
        .map((item) => String(item))
        .filter((item) => geoYearOptions.includes(item));
      const filteredPeriodos = prev.periodos.filter((item) => geoPeriodOptionsFiltered.some((x) => x.value === item));
      const next = {
        // Permite deseleccionar todos; solo removemos valores inválidos.
        programas: filteredProgramas,
        anios: filteredAnios,
        periodos: filteredPeriodos
      };
      if (
        arraysEqualStrict(prev.programas, next.programas)
        && arraysEqualStrict(prev.anios, next.anios)
        && arraysEqualStrict(prev.periodos, next.periodos)
      ) {
        return prev;
      }
      return next;
    });
  }, [geoPeriodOptionsFiltered, geoProgramOptions, geoProgramOptionsFiltered, geoYearOptions]);
  useEffect(() => {
    setGeoTerritorialFilters((prev) => {
      if (!geoTerritorialFiltersInitializedRef.current) {
        geoTerritorialFiltersInitializedRef.current = true;
        const initial = {
          sexos: [...geoSexoOptions],
          niveles: [...geoNivelOptions]
        };
        setGeoTerritorialAppliedFilters(initial);
        return initial;
      }
      const next = {
        sexos: (prev.sexos || []).filter((item) => geoSexoOptions.includes(item)),
        niveles: (prev.niveles || []).filter((item) => geoNivelOptions.includes(item))
      };
      if (arraysEqualStrict(prev.sexos || [], next.sexos) && arraysEqualStrict(prev.niveles || [], next.niveles)) {
        return prev;
      }
      return next;
    });
  }, [geoNivelOptions, geoSexoOptions]);

  const resumenEstadisticoEstudiantesRows = useMemo(() => {
    const candidateYears = Array.from(
      new Set(
        seriesRows
          .filter((row) => ['Inscritos', 'Admitidos', 'Primer Curso', 'Matriculados', 'Graduados'].includes(row.subcategoria))
          .map((row) => Number(row.anio) || 0)
          .filter((year) => year > 0)
      )
    ).sort((a, b) => b - a);
    const years = (candidateYears.length
      ? candidateYears.slice(0, SUMMARY_ESTADISTICO_YEAR_WINDOW)
      : [getMaxClosedAcademicYear()]
    );
    const periodSlots = ['1', '2'];
    const byPeriod = new Map();
    const selectedProgramKey = normalizeProgramKey(resumenEstadisticoUi.programa);
    const useProgramFilter = Boolean(selectedProgramKey);
    const desercionAnnualMap = new Map();

    desercionRows
      .map((row) => {
        const meta = parseObservacionesToMap(row.observaciones);
        return {
          anio: Number(row.anio) || 0,
          programaKey: normalizeProgramKey(row.programa),
          tipo: String(meta.tipo || '').trim().toUpperCase(),
          metric: normalizeMetricKey(row.indicador),
          valorNum: normalizeNumber(row.valor)
        };
      })
      .filter((row) => row.anio > 0 && row.tipo === 'ANUAL' && row.metric === 'programa')
      .forEach((row) => {
        if (useProgramFilter && row.programaKey !== selectedProgramKey) return;
        const current = desercionAnnualMap.get(row.anio) || { total: 0, count: 0 };
        current.total += row.valorNum;
        current.count += 1;
        desercionAnnualMap.set(row.anio, current);
      });

    seriesRows
      .filter((row) => ['Inscritos', 'Admitidos', 'Primer Curso', 'Matriculados', 'Graduados'].includes(row.subcategoria))
      .forEach((row) => {
        const year = Number(row.anio) || 0;
        if (!years.includes(year)) return;
        const rowProgramKey = normalizeProgramKey(row.programa);
        if (useProgramFilter && rowProgramKey !== selectedProgramKey) return;
        const { periodLabel } = getRowPeriodMeta(row);
        const slot = String(periodLabel || '').endsWith('-2') ? '2' : '1';
        const key = `${year}-${slot}`;
        const current = byPeriod.get(key) || {
          anio: year,
          periodo: slot,
          inscritos: 0,
          admitidos: 0,
          matriculados: 0,
          primerCurso: 0,
          graduados: 0,
          desercionSpadies: 0,
          promedioSaberPro: 0,
          movilidadSalienteNacional: 0,
          movilidadSalienteInternacional: 0,
          movilidadEntranteNacional: 0,
          movilidadEntranteInternacional: 0
        };
        const value = normalizeNumber(row.valor);
        if (row.subcategoria === 'Inscritos') current.inscritos += value;
        if (row.subcategoria === 'Admitidos') current.admitidos += value;
        if (row.subcategoria === 'Matriculados') current.matriculados += value;
        if (row.subcategoria === 'Primer Curso') current.primerCurso += value;
        if (row.subcategoria === 'Graduados') current.graduados += value;
        byPeriod.set(key, current);
      });

    const rows = years.flatMap((year) => periodSlots.map((slot, slotIndex) => {
      const current = byPeriod.get(`${year}-${slot}`) || {
        anio: year,
        periodo: slot,
        inscritos: 0,
        admitidos: 0,
        matriculados: 0,
        primerCurso: 0,
        graduados: 0,
        desercionSpadies: 0,
        promedioSaberPro: 0,
        movilidadSalienteNacional: 0,
        movilidadSalienteInternacional: 0,
        movilidadEntranteNacional: 0,
        movilidadEntranteInternacional: 0
      };
      const annualDesercion = desercionAnnualMap.get(year);

      return {
        ...current,
        desercionSpadies: annualDesercion?.count ? (annualDesercion.total / annualDesercion.count) : 0,
        isYearGroupStart: slotIndex === 0,
        yearRowSpan: slotIndex === 0 ? periodSlots.length : 0,
        tasaSelectividad: current.inscritos > 0 ? (current.admitidos / current.inscritos) : 0,
        tasaAbsorcion: current.admitidos > 0 ? (current.primerCurso / current.admitidos) : 0
      };
    }));

    const avg = (getter) => rows.length ? rows.reduce((acc, row) => acc + getter(row), 0) / rows.length : 0;
    const averageRow = {
      label: 'Promedio',
      inscritos: avg((row) => row.inscritos),
      admitidos: avg((row) => row.admitidos),
      tasaSelectividad: avg((row) => row.tasaSelectividad),
      matriculados: avg((row) => row.matriculados),
      primerCurso: avg((row) => row.primerCurso),
      tasaAbsorcion: avg((row) => row.tasaAbsorcion),
      graduados: avg((row) => row.graduados),
      desercionSpadies: avg((row) => row.desercionSpadies),
      promedioSaberPro: avg((row) => row.promedioSaberPro),
      movilidadSalienteNacional: avg((row) => row.movilidadSalienteNacional),
      movilidadSalienteInternacional: avg((row) => row.movilidadSalienteInternacional),
      movilidadEntranteNacional: avg((row) => row.movilidadEntranteNacional),
      movilidadEntranteInternacional: avg((row) => row.movilidadEntranteInternacional)
    };

    return { rows, averageRow, visibleYears: years };
  }, [desercionRows, seriesRows, resumenEstadisticoUi.programa]);
  const resumenEstadisticoProgramOptions = useMemo(() => {
    const labelMap = new Map();
    seriesRows
      .filter((row) => ['Inscritos', 'Admitidos', 'Primer Curso', 'Matriculados', 'Graduados'].includes(row.subcategoria))
      .forEach((row) => {
        const rawProgram = String(row.programa || '').replace(/\s+/g, ' ').trim();
        if (!rawProgram) return;
        const key = normalizeProgramKey(rawProgram);
        labelMap.set(key, selectPreferredProgramLabel(labelMap.get(key), rawProgram));
    });
    return Array.from(labelMap.values()).sort((a, b) => a.localeCompare(b, 'es'));
  }, [seriesRows]);
  useEffect(() => {
    if (!resumenEstadisticoUi.programa) return;
    if (resumenEstadisticoProgramOptions.some((item) => normalizeProgramKey(item) === normalizeProgramKey(resumenEstadisticoUi.programa))) return;
    setResumenEstadisticoUi((prev) => ({ ...prev, programa: '' }));
  }, [resumenEstadisticoProgramOptions, resumenEstadisticoUi.programa]);
  const resumenEstadisticoWorkbookSheets = useMemo(() => {
    const { rows, averageRow, visibleYears } = resumenEstadisticoEstudiantesRows;
    const academicRows = buildAcademicYearRows(visibleYears);
    const annualRows = buildAnnualRows(visibleYears);
    return [
      {
        key: 'informacion_general',
        title: 'Informacion General',
        columns: ['Módulo', 'Hojas base', 'Estado', 'Observación'],
        rows: CUADROS_MAESTROS_MODULES.filter((module) => module.key !== 'informacion_general').map((module) => ([
          module.label,
          module.sheets.map((sheet) => sheet.trim()).join(', '),
          module.key === 'estudiantes' ? 'Integrado' : 'Diseñado',
          module.key === 'estudiantes' ? 'Con datos visibles y exportación activa.' : 'Tabla estructurada y lista para llenado estadístico.'
        ]))
      },
      {
        key: 'estudiantes',
        title: 'Estudiantes',
        columns: ['Año', 'Período', 'Inscritos', 'Admitidos', 'Tasa de selectividad', 'Matriculados', 'Primer curso', 'Tasa de absorción', 'Graduados', 'Deserción SPADIES', 'Saber Pro', 'Saliente nacional', 'Saliente internacional', 'Entrante nacional', 'Entrante internacional'],
        rows: rows.map((row) => ([
          row.anio,
          row.periodo === '1' ? 'I' : 'II',
          normalizeNumber(row.inscritos),
          normalizeNumber(row.admitidos),
          formatSummaryRate(row.tasaSelectividad),
          normalizeNumber(row.matriculados),
          normalizeNumber(row.primerCurso),
          formatSummaryRate(row.tasaAbsorcion),
          normalizeNumber(row.graduados),
          formatSummaryRate(row.desercionSpadies),
          0,
          0,
          0,
          0,
          0
        ])),
        footer: ['Promedio', '', formatNumber(averageRow.inscritos), formatNumber(averageRow.admitidos), formatSummaryRate(averageRow.tasaSelectividad), formatNumber(averageRow.matriculados), formatNumber(averageRow.primerCurso), formatSummaryRate(averageRow.tasaAbsorcion), formatNumber(averageRow.graduados), formatSummaryRate(averageRow.desercionSpadies), 0, 0, 0, 0, 0]
      },
      {
        key: 'profesores_detallado',
        title: 'Profesores Listado Detallado',
        columns: ['Año', 'Período', 'Planta', 'Tiempo completo', 'Medio tiempo', 'Cátedra', 'Doctores', 'Magíster'],
        rows: academicRows.map((row) => ([row.anio, row.periodo, 0, 0, 0, 0, 0, 0]))
      },
      {
        key: 'profesores_resumen',
        title: 'Profesores Resumen',
        columns: ['Año', 'Tipo de vinculación', 'Cantidad', 'Participación %'],
        rows: annualRows.flatMap((row) => ([['Planta', 0, '0.00%'], ['Tiempo completo', 0, '0.00%'], ['Cátedra', 0, '0.00%']].map((item) => [row.anio, item[0], item[1], item[2]])))
      },
      {
        key: 'movilidad_profesores',
        title: 'Profesores Movilidad',
        columns: ['Año', 'Período', 'Saliente nacional', 'Saliente internacional', 'Entrante nacional', 'Entrante internacional'],
        rows: academicRows.map((row) => ([row.anio, row.periodo, 0, 0, 0, 0]))
      },
      {
        key: 'movilidad_estudiantes',
        title: 'Estudiante Movilidad',
        columns: ['Año', 'Período', 'Saliente nacional', 'Saliente internacional', 'Entrante nacional', 'Entrante internacional'],
        rows: academicRows.map((row) => ([row.anio, row.periodo, 0, 0, 0, 0]))
      },
      {
        key: 'investigacion',
        title: 'Investigación',
        columns: ['Año', 'Grupos', 'Profesores investigadores', 'Semilleros', 'Proyectos', 'Productos'],
        rows: annualRows.map((row) => ([row.anio, 0, 0, 0, 0, 0]))
      },
      {
        key: 'bienestar',
        title: 'Bienestar',
        columns: ['Año', 'Período', 'Estudiantes atendidos', 'Docentes atendidos', 'Administrativos atendidos', 'Actividades'],
        rows: academicRows.map((row) => ([row.anio, row.periodo, 0, 0, 0, 0]))
      },
      {
        key: 'proyeccion_social',
        title: 'Proyección Social',
        columns: ['Año', 'Proyectos', 'Beneficiarios internos', 'Beneficiarios externos', 'Eventos', 'Alianzas'],
        rows: annualRows.map((row) => ([row.anio, 0, 0, 0, 0, 0]))
      },
      {
        key: 'convenios',
        title: 'Convenios',
        columns: ['Año', 'Convenios activos', 'Nacionales', 'Internacionales', 'Nuevos', 'Finalizados'],
        rows: annualRows.map((row) => ([row.anio, 0, 0, 0, 0, 0]))
      }
    ];
  }, [resumenEstadisticoEstudiantesRows]);
  const flujoProgramMetrics = useMemo(() => {
    if (activeSection.key !== 'flujo') return [];
    const map = new Map();
    (filteredSeriesRows || [])
      .filter((row) => ['Inscritos', 'Admitidos', 'Primer Curso'].includes(row.subcategoria))
      .forEach((row) => {
        const rawProgram = String(row.programa || '').replace(/\s+/g, ' ').trim();
        const isPostgrado = isPostgradoProgram(rawProgram);
        if (flujoTableLevelFilter === 'pregrado' && isPostgrado) return;
        if (flujoTableLevelFilter === 'postgrado' && !isPostgrado) return;
        const key = normalizeProgramKey(rawProgram) || 'SIN_PROGRAMA';
        const current = map.get(key) || {
          programa: rawProgram || 'Sin programa',
          inscritos: 0,
          admitidos: 0,
          primerCurso: 0
        };
        current.programa = selectPreferredProgramLabel(current.programa, rawProgram || 'Sin programa');
        const value = normalizeNumber(row.valor);
        if (row.subcategoria === 'Inscritos') current.inscritos += value;
        if (row.subcategoria === 'Admitidos') current.admitidos += value;
        if (row.subcategoria === 'Primer Curso') current.primerCurso += value;
        map.set(key, current);
      });

    return Array.from(map.values())
      .map((item) => ({
        ...item,
        tasaSelectividad: item.inscritos > 0 ? (item.admitidos / item.inscritos) : null,
        tasaAbsorcion: item.admitidos > 0 ? (item.primerCurso / item.admitidos) : null
      }))
      .sort((a, b) => (b.inscritos + b.admitidos + b.primerCurso) - (a.inscritos + a.admitidos + a.primerCurso));
  }, [activeSection.key, filteredSeriesRows, flujoTableLevelFilter]);
  const flujoRowsForAnnualIndependentCharts = useMemo(() => {
    const rows = activeSection.key === 'flujo' ? filteredSeriesRows : (sectionCatalogs.flujo?.rows || []);
    return rows.filter((row) => ['Inscritos', 'Admitidos', 'Primer Curso'].includes(row.subcategoria));
  }, [activeSection.key, filteredSeriesRows, sectionCatalogs]);
  const flujoChartProgramOptions = useMemo(() => {
    const labelMap = new Map();
    flujoRowsForAnnualIndependentCharts.forEach((row) => {
      const rawProgram = String(row.programa || '').replace(/\s+/g, ' ').trim();
      if (!rawProgram) return;
      const key = normalizeProgramKey(rawProgram);
      const existing = labelMap.get(key);
      labelMap.set(key, selectPreferredProgramLabel(existing, rawProgram));
    });
    return Array.from(labelMap.values()).sort((a, b) => a.localeCompare(b, 'es'));
  }, [flujoRowsForAnnualIndependentCharts]);
  const flujoChartYearOptions = useMemo(() => {
    return Array.from(new Set(
      flujoRowsForAnnualIndependentCharts
        .map((row) => String(Number(row.anio) || ''))
    ))
      .filter(Boolean)
      .sort((a, b) => Number(a) - Number(b));
  }, [flujoRowsForAnnualIndependentCharts]);
  const flujoRowsForChartsFiltered = useMemo(() => {
    const selectedPrograms = new Set((flujoChartProgramsFilter || []).map((item) => normalizeProgramKey(item)));
    const useProgramFilter = selectedPrograms.size > 0;
    const selectedYears = new Set(flujoChartYearsFilter || []);
    const useYearFilter = selectedYears.size > 0;
    return flujoRowsForAnnualIndependentCharts.filter((row) => {
      const rawProgram = String(row.programa || '').replace(/\s+/g, ' ').trim();
      const rowProgram = normalizeProgramKey(rawProgram);
      if (useProgramFilter && !selectedPrograms.has(rowProgram)) return false;
      const rowYear = String(Number(row.anio) || '');
      if (useYearFilter && !selectedYears.has(rowYear)) return false;
      return true;
    });
  }, [flujoRowsForAnnualIndependentCharts, flujoChartProgramsFilter, flujoChartYearsFilter]);
  const flujoTableYearOptions = useMemo(
    () => Array.from(new Set(
      (activeSectionCatalog.rows || [])
        .filter((row) => ['Inscritos', 'Admitidos', 'Primer Curso'].includes(row.subcategoria))
        .map((row) => String(Number(row.anio) || ''))
    ))
      .filter(Boolean)
      .sort((a, b) => Number(a) - Number(b)),
    [activeSectionCatalog.rows]
  );
  const flujoTableAcademicPeriodOptions = useMemo(() => {
    const optionsSet = new Set();
    (activeSectionCatalog.rows || [])
      .filter((row) => ['Inscritos', 'Admitidos', 'Primer Curso'].includes(row.subcategoria))
      .forEach((row) => {
        const { periodLabel } = getRowPeriodMeta(row);
        const slot = String(periodLabel || '').endsWith('-2') ? '2' : '1';
        optionsSet.add(slot);
      });
    return Array.from(optionsSet).sort((a, b) => Number(a) - Number(b));
  }, [activeSectionCatalog.rows]);
  const flujoAnnualComparisonData = useMemo(() => {
    const map = new Map();
    flujoRowsForChartsFiltered.forEach((row) => {
      const year = String(Number(row.anio) || '');
      if (!year) return;
      const { periodLabel } = getRowPeriodMeta(row);
      const periodSlot = String(periodLabel || '').endsWith('-2') ? 2 : 1;
      const current = map.get(year) || {
        anio: year,
        inscritosP1: 0,
        inscritosP2: 0,
        admitidosP1: 0,
        admitidosP2: 0,
        primerCursoP1: 0,
        primerCursoP2: 0
      };
      const value = normalizeNumber(row.valor);
      if (row.subcategoria === 'Inscritos') {
        if (periodSlot === 1) current.inscritosP1 += value;
        else current.inscritosP2 += value;
      }
      if (row.subcategoria === 'Admitidos') {
        if (periodSlot === 1) current.admitidosP1 += value;
        else current.admitidosP2 += value;
      }
      if (row.subcategoria === 'Primer Curso') {
        if (periodSlot === 1) current.primerCursoP1 += value;
        else current.primerCursoP2 += value;
      }
      map.set(year, current);
    });
    return Array.from(map.values()).sort((a, b) => Number(a.anio) - Number(b.anio));
  }, [flujoRowsForChartsFiltered]);

  const flujoDashboardSeries = useMemo(() => sectionSeriesMap.flujo || [], [sectionSeriesMap]);
  const flujoDashboardRows = useMemo(() => {
    const catalog = sectionCatalogs.flujo || { rows: [], programas: [], facultades: [], anios: [], periodos: [] };
    const filters = statsFiltersBySection.flujo || initialStatsFilters;
    return applyStatsFiltersToRows({
      rows: catalog.rows || [],
      filters,
      programasDisponibles: catalog.programas || [],
      facultadesDisponibles: catalog.facultades || [],
      aniosDisponibles: catalog.anios || [],
      periodosDisponibles: catalog.periodos || []
    });
  }, [sectionCatalogs, statsFiltersBySection]);
  const flujoDashboardMetrics = useMemo(() => {
    const totals = flujoDashboardRows.reduce((acc, row) => {
      const value = normalizeNumber(row.valor);
      if (row.subcategoria === 'Inscritos') acc.inscritos += value;
      if (row.subcategoria === 'Admitidos') acc.admitidos += value;
      if (row.subcategoria === 'Primer Curso') acc.primerCurso += value;
      return acc;
    }, { inscritos: 0, admitidos: 0, primerCurso: 0 });
    const latest = flujoDashboardSeries[flujoDashboardSeries.length - 1] || {};
    return {
      ...totals,
      latest,
      selectividad: totals.inscritos > 0 ? (totals.admitidos / totals.inscritos) * 100 : 0,
      absorcion: totals.admitidos > 0 ? (totals.primerCurso / totals.admitidos) * 100 : 0
    };
  }, [flujoDashboardRows, flujoDashboardSeries]);
  const flujoDashboardChartData = useMemo(
    () => flujoDashboardSeries.map((row) => ({
      ...row,
      periodo: String(row.periodLabel || '').replace('-1', '-I').replace('-2', '-II'),
      year: String(row.periodLabel || '').split('-')[0] || '',
      semester: String(row.periodLabel || '').endsWith('-2') ? 'II' : 'I',
      total: normalizeNumber(row.inscritos) + normalizeNumber(row.admitidos) + normalizeNumber(row.primerCurso)
    })),
    [flujoDashboardSeries]
  );
  useEffect(() => {
    if (!flujoTableYearOptions.length) return;
    setFlujoTableYearsFilter((prev) => prev.filter((year) => flujoTableYearOptions.includes(year)));
  }, [flujoTableYearOptions]);
  useEffect(() => {
    if (!flujoTableAcademicPeriodOptions.length) return;
    setFlujoTableAcademicPeriodsFilter((prev) => prev.filter((period) => flujoTableAcademicPeriodOptions.includes(period)));
  }, [flujoTableAcademicPeriodOptions]);
  useEffect(() => {
    if (!flujoChartProgramOptions.length) return;
    setFlujoChartProgramsFilter((prev) => {
      if (!prev.length) return [...flujoChartProgramOptions];
      return prev.filter((program) => flujoChartProgramOptions.some((item) => normalizeProgramKey(item) === normalizeProgramKey(program)));
    });
  }, [flujoChartProgramOptions]);
  useEffect(() => {
    if (!flujoChartYearOptions.length) return;
    setFlujoChartYearsFilter((prev) => {
      if (!prev.length) return [...flujoChartYearOptions];
      return prev.filter((year) => flujoChartYearOptions.includes(year));
    });
  }, [flujoChartYearOptions]);

  useEffect(() => {
    if (egresadosDetalleActivo && !cantidadTotalEgresadosDashboard.porDetalle.some((item) => item.label === egresadosDetalleActivo)) {
      setEgresadosDetalleActivo('');
    }
  }, [cantidadTotalEgresadosDashboard, egresadosDetalleActivo]);

  useEffect(() => {
    const programas = Array.from(new Set(desercionRows.map((r) => String(r.programa || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'es'));
    if (desercionUi.programa && !programas.includes(desercionUi.programa)) {
      setDesercionUi((prev) => ({ ...prev, programa: '' }));
    }
  }, [desercionRows, desercionUi.programa]);

  useEffect(() => {
    if (desercionUi.tipo !== 'COHORTE' && desercionUi.corteCohorte !== 'Todos') {
      setDesercionUi((prev) => ({ ...prev, corteCohorte: 'Todos' }));
    }
  }, [desercionUi.tipo, desercionUi.corteCohorte]);

  useEffect(() => {
    const programas = Array.from(new Set(empleabilidadRows.map((r) => String(r.programa || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'es'));
    if (empleabilidadUi.programa && !programas.includes(empleabilidadUi.programa)) {
      setEmpleabilidadUi({ programa: '', anios: [] });
    }
  }, [empleabilidadRows, empleabilidadUi.programa]);

  useEffect(() => {
    const parsed = contextoExternoRows.map((row) => parseObservacionesToMap(row.observaciones));
    const programasObjetivo = Array.from(new Set(parsed.map((m) => String(m.programa_objetivo || '').trim()).filter(Boolean)));
    if (contextoExternoUi.programaObjetivo && !programasObjetivo.includes(contextoExternoUi.programaObjetivo)) {
      setContextoExternoUi((prev) => ({ ...prev, programaObjetivo: '' }));
    }
  }, [contextoExternoRows, contextoExternoUi.programaObjetivo]);

  const handleDownloadTemplate = async () => {
    if (!isSelectionValid) {
      enqueueSnackbar('Selecciona la base antes de descargar la plantilla', { variant: 'warning' });
      return;
    }
    try {
      const effectiveSubcategoria = baseSeleccionada === 'georreferencia'
        ? GEOREFERENCIA_CANONICAL_SUBBASE
        : subcategoria;
      const response = baseSeleccionada === 'politicas_institucionales'
        ? await institutionalPolicyService.template()
        : isPesvParkingSelection
        ? await gestionInformacionService.downloadPesvParqueaderosTemplate()
        : await gestionInformacionService.downloadTemplate(
          backendCategoria,
          effectiveSubcategoria,
          requiresSubSubBase ? subSubBaseSeleccionada : ''
        );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      const contentDisposition = response.headers?.['content-disposition'] || response.headers?.['Content-Disposition'] || '';
      const serverFilenameMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
      const serverFilename = serverFilenameMatch?.[1] ? String(serverFilenameMatch[1]).trim() : '';
      const suffix = baseSeleccionada === 'georreferencia'
        ? '_DIVIPOLA_Departamento'
        : `${effectiveSubcategoria ? `_${effectiveSubcategoria}` : ''}${requiresSubSubBase ? `_${subSubBaseSeleccionada}` : ''}`.replace(/\s+/g, '_');
      link.setAttribute('download', serverFilename || `plantilla_${baseSeleccionada}${suffix}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      enqueueSnackbar(error.response?.data?.message || 'Error al descargar plantilla', { variant: 'error' });
    }
  };

  const handleImport = async () => {
    if (!isSelectionValid) {
      enqueueSnackbar('Selecciona la base antes de importar', { variant: 'warning' });
      return;
    }
    if (!importFile) {
      enqueueSnackbar('Selecciona un archivo Excel o CSV', { variant: 'warning' });
      return;
    }
    if (isPesvParkingSelection && !window.confirm('La importación reemplazará la base actual de Parqueaderos PESV. ¿Deseas continuar?')) return;
    setImporting(true);
    try {
      const effectiveSubcategoria = baseSeleccionada === 'georreferencia'
        ? GEOREFERENCIA_CANONICAL_SUBBASE
        : subcategoria;
      const response = baseSeleccionada === 'politicas_institucionales'
        ? await institutionalPolicyService.import(importFile)
        : isPesvParkingSelection
        ? await gestionInformacionService.importPesvParqueaderos(importFile, true)
        : await gestionInformacionService.importExcel(
          backendCategoria,
          importFile,
          effectiveSubcategoria,
          requiresSubSubBase ? subSubBaseSeleccionada : ''
        );
      enqueueSnackbar(response.message || 'Importacion completada', { variant: 'success' });
      const errores = response?.data?.errores || [];
      if (errores.length > 0) {
        const primerError = errores[0];
        enqueueSnackbar(`Se omitieron ${errores.length} filas. Ejemplo fila ${primerError.fila}: ${primerError.error}`, { variant: 'warning' });
      }
      if (isPesvParkingSelection && response?.data?.warningCount > 0) {
        enqueueSnackbar(`Se importaron ${response.data.imported} registros con ${response.data.warningCount} advertencias para revisar.`, { variant: 'warning' });
      }
      setImportFile(null);
      await fetchData();
      if (baseSeleccionada === 'poblacional') {
        const nextSection = POBLACIONAL_SUBBASE_TO_SECTION[subcategoria];
        if (nextSection) {
          const isAnalyticsSection = REPORT_SECTIONS.some((s) => s.key === nextSection);
          setSectionFilterMode(nextSection, 'auto');
          if (nextSection === 'caracterizacion') {
            caracterizacionProgramsTouchedRef.current = false;
          }
          autoFilterCatalogSignatureRef.current = {
            ...autoFilterCatalogSignatureRef.current,
            [nextSection]: ''
          };
          setSelectedCard('poblacional');
          setMenuView('estadistica');
          if (isAnalyticsSection) {
            if (nextSection === 'matriculados') {
              matLoadedKeyRef.current = null;
              matProgCacheFetchedRef.current = false;
              setMatriculadosPanelData(null);
              setMatHistoricoCache(null);
              setMatProgramaCache({});
              setMatFilters({ anios: [], periodos: [], programas: [] });
              setGeoTerritorialFilters({ sexos: [], niveles: [] });
              setGeoTerritorialAppliedFilters({ sexos: [], niveles: [] });
              requestMatriculadosRefresh();
            }
            setPoblacionalPanel('analytics');
            setStatSection(nextSection);
            await fetchSeriesRows({ panel: 'analytics', section: nextSection });
            if (nextSection === 'graduados') {
              graduadosGeneralCacheRef.current.clear();
              await fetchGraduadosGeneralDashboard({ force: true });
            }
          } else {
            setPoblacionalPanel(nextSection);
            await fetchSeriesRows({ panel: nextSection, section: statSection });
          }
        } else {
          await fetchSeriesRows();
        }
      }
      if (baseSeleccionada === 'registros_calificados_acreditacion') {
        setSelectedCard('registros_calificados_acreditacion');
        setMenuView('estadistica');
        await fetchRegistrosCalificadosDashboard();
      }
    } catch (error) {
      const backendMessage = error?.response?.data?.message;
      const status = error?.response?.status;
      const fallbackMessage = error?.code === 'ECONNABORTED'
        ? 'La importacion excedio el tiempo de espera. Intenta con un archivo mas pequeno o vuelve a intentar.'
        : (!error?.response
            ? 'La conexion se cerro antes de recibir la confirmacion. Revisa el historial de cargas antes de reintentar; la importacion pudo completarse o revertirse de forma segura.'
            : `Error al importar (HTTP ${status || 'desconocido'}).`);
      enqueueSnackbar(backendMessage || fallbackMessage, { variant: 'error' });
    } finally {
      setImporting(false);
    }
  };

  const handleClearDataset = async () => {
    if (!isSelectionValid) {
      enqueueSnackbar('Selecciona la base antes de eliminar datos', { variant: 'warning' });
      return;
    }
    setClearCredentials({
      identifier: user?.email || user?.username || '',
      password: ''
    });
    setClearDialogOpen(true);
  };

  const confirmClearDataset = async () => {
    const etiqueta = `${categoria}${subcategoria ? ` / ${subcategoria}` : ''}`;
    if (!clearCredentials.identifier || !clearCredentials.password) {
      enqueueSnackbar('Ingresa usuario/correo y contraseña de administrador', { variant: 'warning' });
      return;
    }
    setClearing(true);
    try {
      const response = await gestionInformacionService.clearCategoria(
        backendCategoria,
        subcategoria,
        requiresSubSubBase ? subSubBaseSeleccionada : '',
        clearCredentials
      );
      enqueueSnackbar(response.message || 'Datos eliminados', { variant: 'success' });
      setClearDialogOpen(false);
      setClearCredentials((prev) => ({ ...prev, password: '' }));
      await fetchData();
      if (baseSeleccionada === 'poblacional') await fetchSeriesRows();
    } catch (error) {
      enqueueSnackbar(error.response?.data?.message || `Error al eliminar datos de ${etiqueta}`, { variant: 'error' });
    } finally {
      setClearing(false);
    }
  };

  const formatDateTime = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return `${date.toLocaleDateString('es-CO')} ${date.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}`;
  };

  const getStatusChip = (row) => {
    const pct = Number(row.porcentaje_cargado || 0);
    if (pct >= 100) return { label: '100% Cargado', sx: { bgcolor: '#dcfce7', color: '#166534' } };
    if (pct > 0) return { label: `${pct.toFixed(2)}% Parcial`, sx: { bgcolor: '#fef3c7', color: '#92400e' } };
    return { label: '0% Fallido', sx: { bgcolor: '#fee2e2', color: '#991b1b' } };
  };

  const groupedCargues = useMemo(() => {
    const normalizeTreeLabel = (value = '') =>
      String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '')
        .toUpperCase();

    const sorted = [...estadisticas].sort((a, b) => {
      const ca = String(a.categoria || '');
      const cb = String(b.categoria || '');
      if (ca !== cb) return ca.localeCompare(cb);
      const sa = String(a.subcategoria || '');
      const sb = String(b.subcategoria || '');
      const oa = SUBBASE_ORDER[sa] || 999;
      const ob = SUBBASE_ORDER[sb] || 999;
      if (oa !== ob) return oa - ob;
      const da = new Date(a.createdAt || a.created_at || 0).getTime();
      const db = new Date(b.createdAt || b.created_at || 0).getTime();
      return db - da;
    });

    const rows = [];
    let lastGroup = '';
    let lastSubgroup = '';
    sorted.forEach((item) => {
      const groupKey = `${item.categoria || 'Sin categoria'}`;
      if (groupKey !== lastGroup) {
        rows.push({
          __group: true,
          id: `group-${groupKey}`,
          label: `${item.categoria || 'Sin categoria'}`
        });
        lastGroup = groupKey;
        lastSubgroup = '';
      }
      const subgroupLabel = String(item.subcategoria || 'General').trim();
      const subgroupKey = `${groupKey}::${subgroupLabel}`;
      const variableLabel = String(item.variable || '').trim();
      const shouldRenderSubgroup = normalizeTreeLabel(subgroupLabel) !== normalizeTreeLabel(variableLabel || subgroupLabel);
      if (shouldRenderSubgroup && subgroupKey !== lastSubgroup) {
        rows.push({
          __subgroup: true,
          id: `subgroup-${subgroupKey}`,
          label: subgroupLabel
        });
        lastSubgroup = subgroupKey;
      } else if (!shouldRenderSubgroup) {
        lastSubgroup = '';
      }
      rows.push({ ...item });
    });
    return rows;
  }, [estadisticas]);

  const normalizeKey = (value) =>
    String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toUpperCase();

  const contextoListaKeys = new Set(CONTEXTO_EXTERNO_LISTAS.map((item) => normalizeKey(item)));

  const isContextoSublistaRow = (row) =>
    String(row?.categoria || '').toLowerCase() === 'poblacional'
    && String(row?.subcategoria || '').toLowerCase() === 'contexto externo'
    && contextoListaKeys.has(normalizeKey(row?.variable || ''));

  const canExportContextoRow = (row) => isContextoSublistaRow(row);

  const resolveBlobErrorMessage = async (error, fallbackMessage) => {
    try {
      if (error?.code === 'ECONNABORTED' || String(error?.message || '').toLowerCase().includes('timeout')) {
        return 'La exportacion demoro demasiado. Intenta de nuevo; la base es grande y puede tardar varios segundos.';
      }
      const blob = error?.response?.data;
      if (blob && typeof Blob !== 'undefined' && blob instanceof Blob) {
        const text = await blob.text();
        try {
          const parsed = JSON.parse(text);
          return parsed?.message || fallbackMessage;
        } catch (_) {
          return text || fallbackMessage;
        }
      }
      return error?.response?.data?.message || fallbackMessage;
    } catch (_) {
      return fallbackMessage;
    }
  };

  const handleExportContextoNormalizado = async (row) => {
    const variable = row?.variable || '';
    if (!variable) return;
    setExportingContextoRowId(row.id);
    try {
      const response = await gestionInformacionService.downloadContextoExternoNormalizado(variable);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `normalizados_${String(variable).replace(/\s+/g, '_')}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      enqueueSnackbar(`Exportacion normalizada lista: ${variable}`, { variant: 'success' });
    } catch (error) {
      const message = await resolveBlobErrorMessage(error, 'Error al exportar normalizados de Contexto Externo');
      enqueueSnackbar(message, { variant: 'error' });
    } finally {
      setExportingContextoRowId(null);
    }
  };

  const canExportErroresRow = (row) => Number(row?.total_omitidos || 0) > 0 && !String(row?.id || '').startsWith('fallback-');

  const handleExportCargueErrores = async (row) => {
    setExportingErroresRowId(row.id);
    try {
      const response = await gestionInformacionService.downloadCargueErrores({
        id: row.id,
        categoria: row.categoria,
        subcategoria: row.subcategoria,
        variable: row.variable
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `errores_${String(row.variable || 'cargue').replace(/\s+/g, '_')}_${row.id}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      enqueueSnackbar('Exportacion de errores lista', { variant: 'success' });
    } catch (error) {
      const message = await resolveBlobErrorMessage(error, 'No se pudo exportar errores del cargue');
      enqueueSnackbar(message, { variant: 'error' });
    } finally {
      setExportingErroresRowId(null);
    }
  };

  const canExportBaseRow = (row) => Boolean(row?.categoria) && row?.categoria !== 'Sin categoria';

  const getCargaTrackingSummary = (row) => {
    try {
      const parsed = JSON.parse(String(row?.detalle || '{}'));
      const limpieza = parsed?.limpieza && typeof parsed.limpieza === 'object' ? parsed.limpieza : null;
      if (!limpieza) return '';
      const total = Number(limpieza.totalCorrecciones || 0);
      const tec = Number(limpieza.tecnicas || 0);
      const dic = Number(limpieza.diccionario || 0);
      const nov = Number(limpieza.novedadesGuardadas || 0);
      return `LIMPIEZA ${total} | TEC ${tec} | DIC ${dic} | NUEVAS ${nov}`;
    } catch (_) {
      return '';
    }
  };

  const handleExportBaseCargada = async (row) => {
    setExportingBaseRowId(row.id);
    try {
      const response = isContextoSublistaRow(row)
        ? await gestionInformacionService.downloadContextoExternoNormalizado(row.variable)
        : await gestionInformacionService.downloadCargueBase({
          id: String(row?.id || '').startsWith('fallback-') ? '' : row.id,
          categoria: row.categoria,
          subcategoria: row.subcategoria,
          variable: row.variable
        });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `base_${String(row.variable || row.subcategoria || row.categoria || 'cargada').replace(/\s+/g, '_')}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      enqueueSnackbar('Base cargada exportada', { variant: 'success' });
    } catch (error) {
      const message = await resolveBlobErrorMessage(error, 'No se pudo exportar la base cargada');
      enqueueSnackbar(message, { variant: 'error' });
    } finally {
      setExportingBaseRowId(null);
    }
  };

  const enterCard = (key) => {
    if (!['poblacional', 'gestion_riesgo_ambiente', 'saber_pro', 'recurso_humano', 'internacionalizacion', 'gestion_procesos', 'registros_calificados_acreditacion', 'infraestructura_fisica', 'plan_accion', 'vicerrectoria_academica', 'vicerrectoria_financiera', 'oficina_juridica', 'activity_monitor', 'security_application'].includes(key)) {
      enqueueSnackbar('Modulo en construccion. La estructura ya quedo lista para activarlo.', { variant: 'info' });
      return;
    }
    if (key === 'security_application' && !canAccessSecurityApplication) {
      enqueueSnackbar('No tienes permiso para Gestion de Seguridad Aplicativa.', { variant: 'warning' });
      return;
    }
    if (key === 'oficina_juridica') {
      if (!canAccessOficinaJuridica) {
        enqueueSnackbar('No tienes permiso para ingresar a la Oficina Jurídica.', { variant: 'warning' });
        return;
      }
      navigate('/dashboard/gestion-juridica');
      return;
    }
    if (key === 'poblacional') {
      resetPoblacionalStatsFilters();
      setStatSection('flujo');
      setPoblacionalPanel('hub');
    }
    if (key === 'saber_pro') {
      setSaberProStatSection('hub');
    }
    if (key === 'gestion_procesos') {
      setGestionProcesosPanel('hub');
    }
    if (key === 'vicerrectoria_financiera') {
      setFinancialPanel('hub');
    }
    setSelectedCard(key);
  };

  const returnToCards = useCallback(() => {
    setMenuView('estadistica');
    setSelectedCard(null);
    setGestionProcesosPanel('hub');
    setFinancialPanel('hub');
    setSelectedProgramHub(null);
    setShowAcademicMovilidadModule(false);
    setAcademicMovilidadPrograma(null);
    setPoblacionalPanel('hub');
    setSaberProStatSection('hub');
    navigate('/dashboard/gestion-informacion?tab=estadistica', { replace: true });
  }, [navigate]);

  const renderAcademicViceRectoryHub = () => {
    // 1. Vista del Módulo de Movilidad
    if (showAcademicMovilidadModule) {
      return (
        <Box sx={{ maxWidth: 1500, mx: 'auto' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
            <Button
              variant="outlined"
              startIcon={<ArrowBackRoundedIcon />}
              onClick={() => {
                setShowAcademicMovilidadModule(false);
              }}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 800 }}
            >
              {selectedProgramHub ? `Volver a ${selectedProgramHub.name}` : 'Volver a Vicerrectoría Académica'}
            </Button>
            <Chip
              icon={<FlightTakeoffIcon />}
              label={academicMovilidadPrograma ? `Práctica Integral de Movilidad: ${academicMovilidadPrograma}` : 'Práctica Integral de Movilidad (Todos los Programas)'}
              color="primary"
              sx={{ fontWeight: 800, py: 0.5, px: 1 }}
            />
          </Stack>

          <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 2.5 }, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff' }}>
            <CronogramaMovilidadModule initialPrograma={academicMovilidadPrograma} />
          </Paper>
        </Box>
      );
    }

    // 2. Vista de Módulos del Programa Seleccionado (Hub del Programa)
    if (selectedProgramHub) {
      return (
        <Box sx={{ maxWidth: 1500, mx: 'auto' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} alignItems={{ xs: 'stretch', sm: 'center' }} sx={{ mb: 2 }}>
            <Button
              variant="outlined"
              startIcon={<ArrowBackRoundedIcon />}
              onClick={() => setSelectedProgramHub(null)}
              sx={{ alignSelf: { sm: 'flex-start' }, borderRadius: 2, textTransform: 'none', fontWeight: 800 }}
            >
              Volver a programas académicos
            </Button>
            <Chip label={selectedProgramHub.level} color="primary" variant="outlined" sx={{ fontWeight: 800 }} />
            {selectedProgramHub.snies && (
              <Chip label={`SNIES ${selectedProgramHub.snies}`} variant="outlined" sx={{ fontWeight: 750 }} />
            )}
          </Stack>

          {/* Hero Banner del Programa */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2.2, sm: 2.8, md: 3.4 },
              mb: 3,
              borderRadius: { xs: 3, md: 4 },
              color: '#fff',
              background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 58%, #3b82f6 100%)',
              boxShadow: '0 18px 40px rgba(30,64,175,.18)'
            }}
          >
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', md: 'center' }} justifyContent="space-between">
              <Box>
                <Typography variant="overline" sx={{ color: '#bfdbfe', fontWeight: 900, letterSpacing: 1.1 }}>
                  {selectedProgramHub.faculty}
                </Typography>
                <Typography sx={{ mt: 0.2, fontWeight: 900, fontSize: { xs: 24, md: 34 }, lineHeight: 1.1 }}>
                  {selectedProgramHub.name}
                </Typography>
                <Typography sx={{ mt: 1, maxWidth: 760, color: 'rgba(255,255,255,.88)', lineHeight: 1.5 }}>
                  Módulos de información, estadísticas, movilidad y trazabilidad institucional del programa.
                </Typography>
              </Box>
              <SchoolGradIcon sx={{ fontSize: { xs: 58, md: 78 }, color: '#dbeafe', opacity: 0.9 }} />
            </Stack>
          </Paper>

          <Typography sx={{ mb: 2, fontWeight: 900, color: '#0f172a', fontSize: { xs: 19, md: 22 } }}>
            Módulos disponibles para {selectedProgramHub.name}
          </Typography>

          {/* MÓDULOS DEL PROGRAMA */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2.2 }}>

            {/* MÓDULO 1: PRÁCTICA INTEGRAL DE MOVILIDAD */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 3.5,
                border: '2px solid #3b82f6',
                bgcolor: '#fff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 10px 28px rgba(37,99,235,.08)',
                transition: 'transform .18s ease, box-shadow .18s ease',
                '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 16px 36px rgba(37,99,235,.15)' }
              }}
            >
              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1.5 }}>
                  <Box sx={{ width: 50, height: 50, borderRadius: 2.5, bgcolor: '#2563eb', color: '#fff', display: 'grid', placeItems: 'center', boxShadow: '0 8px 18px rgba(37,99,235,.28)' }}>
                    <FlightTakeoffIcon sx={{ fontSize: 28 }} />
                  </Box>
                  <Chip label="Permanente" size="small" color="primary" sx={{ fontWeight: 800 }} />
                </Stack>
                <Typography variant="h6" sx={{ fontWeight: 950, color: '#0f172a' }}>
                  Práctica Integral de Movilidad
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b', mt: 0.8, lineHeight: 1.5 }}>
                  Gestión, radicación y consulta permanente de cronogramas de salidas pedagógicas, prácticas formativas y oficios PDF de movilidad del programa.
                </Typography>
              </Box>
              <Button
                fullWidth
                variant="contained"
                endIcon={<ArrowForwardRoundedIcon />}
                onClick={() => {
                  setAcademicMovilidadPrograma(selectedProgramHub.name);
                  setShowAcademicMovilidadModule(true);
                }}
                sx={{ mt: 2.5, borderRadius: 99, fontWeight: 900, textTransform: 'none', py: 1.1, bgcolor: '#2563eb', '&:hover': { bgcolor: '#1d4ed8' } }}
              >
                Ingresar a Movilidad →
              </Button>
            </Paper>

            {/* MÓDULO 2: ESTADÍSTICAS POBLACIONALES */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 3.5,
                border: '1px solid #dbe6f5',
                bgcolor: '#fff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 8px 22px rgba(15,23,42,.045)',
                transition: 'transform .18s ease, box-shadow .18s ease',
                '&:hover': { transform: 'translateY(-3px)', borderColor: '#93c5fd', boxShadow: '0 14px 30px rgba(37,99,235,.10)' }
              }}
            >
              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1.5 }}>
                  <Box sx={{ width: 50, height: 50, borderRadius: 2.5, bgcolor: '#0b3a6f', color: '#fff', display: 'grid', placeItems: 'center', boxShadow: '0 8px 18px rgba(11,58,111,.22)' }}>
                    <GroupsIcon sx={{ fontSize: 28 }} />
                  </Box>
                  <Chip label="Indicadores" size="small" variant="outlined" sx={{ fontWeight: 800, borderColor: '#93c5fd', color: '#1e40af' }} />
                </Stack>
                <Typography variant="h6" sx={{ fontWeight: 950, color: '#0f172a' }}>
                  Estadísticas Poblacionales
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b', mt: 0.8, lineHeight: 1.5 }}>
                  Series históricas e indicadores de inscritos, admitidos, matriculados, graduados y tasas de deserción del programa.
                </Typography>
              </Box>
              <Button
                fullWidth
                variant="outlined"
                endIcon={<ArrowForwardRoundedIcon />}
                onClick={() => {
                  setBaseSeleccionada('poblacional');
                  setSelectedCard(null);
                  setMenuView('estadistica');
                }}
                sx={{ mt: 2.5, borderRadius: 99, fontWeight: 900, textTransform: 'none', py: 1.1 }}
              >
                Ver Estadísticas Poblacionales →
              </Button>
            </Paper>

            {/* MÓDULO 3: SABER PRO */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 3.5,
                border: '1px solid #dbe6f5',
                bgcolor: '#fff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 8px 22px rgba(15,23,42,.045)',
                transition: 'transform .18s ease, box-shadow .18s ease',
                '&:hover': { transform: 'translateY(-3px)', borderColor: '#93c5fd', boxShadow: '0 14px 30px rgba(37,99,235,.10)' }
              }}
            >
              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1.5 }}>
                  <Box sx={{ width: 50, height: 50, borderRadius: 2.5, bgcolor: '#059669', color: '#fff', display: 'grid', placeItems: 'center', boxShadow: '0 8px 18px rgba(5,150,105,.22)' }}>
                    <SchoolIcon sx={{ fontSize: 28 }} />
                  </Box>
                  <Chip label="Pruebas Estado" size="small" variant="outlined" sx={{ fontWeight: 800, borderColor: '#a7f3d0', color: '#047857' }} />
                </Stack>
                <Typography variant="h6" sx={{ fontWeight: 950, color: '#0f172a' }}>
                  Resultados Saber Pro
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b', mt: 0.8, lineHeight: 1.5 }}>
                  Resultados agregados e individuales de las competencias genéricas y específicas evaluadas por el ICFES.
                </Typography>
              </Box>
              <Button
                fullWidth
                variant="outlined"
                color="success"
                endIcon={<ArrowForwardRoundedIcon />}
                onClick={() => {
                  setBaseSeleccionada('saber_pro');
                  setSelectedCard(null);
                  setMenuView('estadistica');
                }}
                sx={{ mt: 2.5, borderRadius: 99, fontWeight: 900, textTransform: 'none', py: 1.1 }}
              >
                Ver Resultados Saber Pro →
              </Button>
            </Paper>

            {/* MÓDULO 4: REGISTROS CALIFICADOS */}
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 3.5,
                border: '1px solid #dbe6f5',
                bgcolor: '#fff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 8px 22px rgba(15,23,42,.045)',
                transition: 'transform .18s ease, box-shadow .18s ease',
                '&:hover': { transform: 'translateY(-3px)', borderColor: '#93c5fd', boxShadow: '0 14px 30px rgba(37,99,235,.10)' }
              }}
            >
              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1.5 }}>
                  <Box sx={{ width: 50, height: 50, borderRadius: 2.5, bgcolor: '#7c3aed', color: '#fff', display: 'grid', placeItems: 'center', boxShadow: '0 8px 18px rgba(124,58,237,.22)' }}>
                    <FolderIcon sx={{ fontSize: 28 }} />
                  </Box>
                  <Chip label="Normatividad" size="small" variant="outlined" sx={{ fontWeight: 800, borderColor: '#ddd6fe', color: '#6d28d9' }} />
                </Stack>
                <Typography variant="h6" sx={{ fontWeight: 950, color: '#0f172a' }}>
                  Registros Calificados y Acreditación
                </Typography>
                <Typography variant="body2" sx={{ color: '#64748b', mt: 0.8, lineHeight: 1.5 }}>
                  Resoluciones del Ministerio de Educación, registros vigentes, planes de estudio y evidencias de acreditación.
                </Typography>
              </Box>
              <Button
                fullWidth
                variant="outlined"
                color="secondary"
                endIcon={<ArrowForwardRoundedIcon />}
                onClick={() => {
                  setBaseSeleccionada('registros_calificados_acreditacion');
                  setSelectedCard(null);
                  setMenuView('estadistica');
                }}
                sx={{ mt: 2.5, borderRadius: 99, fontWeight: 900, textTransform: 'none', py: 1.1 }}
              >
                Ver Registros y Evidencias →
              </Button>
            </Paper>

          </Box>
        </Box>
      );
    }

    // 3. Catálogo General de Programas Académicos
    const groupedPrograms = ACADEMIC_PROGRAM_LEVELS.map((level) => ({
      level,
      programs: visibleAcademicPrograms.filter((program) => program.level === level)
    })).filter(({ programs }) => programs.length > 0);

    return (
      <Box sx={{ maxWidth: 1500, mx: 'auto' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} alignItems={{ xs: 'stretch', sm: 'center' }} sx={{ mb: 2 }}>
          <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={returnToCards} sx={{ alignSelf: { sm: 'flex-start' }, borderRadius: 2, textTransform: 'none', fontWeight: 800 }}>
            Volver a módulos
          </Button>
          <Chip label={`${visibleAcademicPrograms.length} programas autorizados`} color="primary" variant="outlined" sx={{ alignSelf: { xs: 'flex-start', sm: 'center' }, fontWeight: 800 }} />
        </Stack>

        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.2, sm: 2.8, md: 3.4 },
            mb: 2.5,
            borderRadius: { xs: 3, md: 4 },
            color: '#fff',
            background: 'linear-gradient(135deg, #172554 0%, #1d4ed8 58%, #2563eb 100%)',
            boxShadow: '0 18px 40px rgba(30,64,175,.18)'
          }}
        >
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', md: 'center' }} justifyContent="space-between">
            <Box>
              <Typography variant="overline" sx={{ color: '#bfdbfe', fontWeight: 900, letterSpacing: 1.1 }}>Gestión académica institucional</Typography>
              <Typography sx={{ mt: 0.2, fontWeight: 900, fontSize: { xs: 28, md: 36 }, lineHeight: 1.08 }}>Vicerrectoría Académica</Typography>
              <Typography sx={{ mt: 1, maxWidth: 760, color: 'rgba(255,255,255,.84)', lineHeight: 1.5 }}>
                Seleccione un programa académico para acceder a sus módulos de movilidad, estadísticas, resultados Saber Pro y normatividad.
              </Typography>
            </Box>
            <SchoolIcon sx={{ fontSize: { xs: 58, md: 78 }, color: '#dbeafe', opacity: 0.9 }} />
          </Stack>
        </Paper>

        {/* MÓDULO DESTACADO GLOBAL DE MOVILIDAD: solo perfiles institucionales */}
        {[ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role) && <Paper
          elevation={0}
          sx={{
            p: { xs: 2.2, sm: 2.8 },
            mb: 3,
            borderRadius: 3.5,
            border: '2px solid #3b82f6',
            background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)',
            boxShadow: '0 10px 28px rgba(37,99,235,.08)'
          }}
        >
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} alignItems={{ xs: 'flex-start', md: 'center' }} justifyContent="space-between">
            <Stack direction="row" spacing={2} alignItems="center">
              <Box sx={{ width: 54, height: 54, borderRadius: 2.8, bgcolor: '#2563eb', color: '#fff', display: 'grid', placeItems: 'center', boxShadow: '0 8px 20px rgba(37,99,235,.28)', flexShrink: 0 }}>
                <FlightTakeoffIcon sx={{ fontSize: 30 }} />
              </Box>
              <Box>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" gap={0.5}>
                  <Typography variant="h6" sx={{ fontWeight: 950, color: '#1e3a8a', fontSize: { xs: 18, md: 21 } }}>
                    Práctica Integral de Movilidad (Consolidado Institucional)
                  </Typography>
                  <Chip label="Módulo Permanente" size="small" color="primary" sx={{ fontWeight: 800, fontSize: 11 }} />
                </Stack>
                <Typography variant="body2" sx={{ color: '#475569', mt: 0.5, lineHeight: 1.45 }}>
                  Gestión, radicación y consulta institucional de cronogramas de movilidad para todos los programas académicos.
                </Typography>
              </Box>
            </Stack>
            <Button
              variant="contained"
              endIcon={<ArrowForwardRoundedIcon />}
              onClick={() => {
                setAcademicMovilidadPrograma(null);
                setShowAcademicMovilidadModule(true);
              }}
              sx={{
                borderRadius: 99,
                fontWeight: 900,
                textTransform: 'none',
                px: 3,
                py: 1.2,
                bgcolor: '#2563eb',
                '&:hover': { bgcolor: '#1d4ed8' },
                whiteSpace: 'nowrap',
                alignSelf: { xs: 'stretch', md: 'auto' }
              }}
            >
              Ingresar al Módulo General →
            </Button>
          </Stack>
        </Paper>}

        {/* CATÁLOGO DE PROGRAMAS ACADÉMICOS */}
        {visibleAcademicPrograms.length === 0 ? (
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px dashed #93c5fd', bgcolor: '#f8fbff', textAlign: 'center' }}>
            <SchoolGradIcon sx={{ color: '#2563eb', fontSize: 42, mb: 0.8 }} />
            <Typography sx={{ color: '#1e3a8a', fontWeight: 900 }}>Sin programas académicos asignados</Typography>
            <Typography variant="body2" sx={{ mt: 0.5, color: '#64748b' }}>
              Un administrador debe habilitar al menos un programa dentro del permiso Vicerrectoría Académica.
            </Typography>
          </Paper>
        ) : <Stack spacing={3}>
          {groupedPrograms.map(({ level, programs }) => (
            <Box key={level}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.4 }}>
                <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: { xs: 20, md: 23 } }}>{level}</Typography>
                <Chip size="small" label={`${programs.length} programas`} sx={{ bgcolor: '#e0e7ff', color: '#3730a3', fontWeight: 900 }} />
              </Stack>
              <Box sx={{ display: 'grid', gap: 1.6, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' } }}>
                {programs.map((program) => (
                  <Paper
                    key={`${program.level}-${program.name}`}
                    elevation={0}
                    onClick={() => setSelectedProgramHub(program)}
                    sx={{
                      p: 2.2,
                      minHeight: 160,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      borderRadius: 3,
                      border: '1px solid #dbe6f5',
                      bgcolor: '#fff',
                      cursor: 'pointer',
                      boxShadow: '0 8px 22px rgba(15,23,42,.045)',
                      transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
                      '&:hover': { transform: 'translateY(-3px)', borderColor: '#2563eb', boxShadow: '0 14px 30px rgba(37,99,235,.15)' }
                    }}
                  >
                    <Stack direction="row" spacing={1.4} alignItems="flex-start">
                      <Box sx={{ width: 46, height: 46, flex: '0 0 auto', borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: level === 'Pregrado' ? '#eff6ff' : '#eef2ff', color: level === 'Pregrado' ? '#2563eb' : '#4f46e5' }}>
                        <SchoolGradIcon sx={{ fontSize: 26 }} />
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 900, color: '#0f172a', lineHeight: 1.24, fontSize: 16.5 }}>{program.name}</Typography>
                        <Typography sx={{ mt: 0.65, color: '#64748b', fontSize: 12.5, lineHeight: 1.35 }}>{program.faculty}</Typography>
                      </Box>
                    </Stack>

                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 2 }}>
                      <Stack direction="row" spacing={0.8} alignItems="center">
                        <Chip size="small" label={program.level} sx={{ bgcolor: level === 'Pregrado' ? '#dbeafe' : '#e0e7ff', color: level === 'Pregrado' ? '#1e40af' : '#3730a3', fontWeight: 800 }} />
                        <Chip size="small" variant="outlined" label={program.snies ? `SNIES ${program.snies}` : 'SNIES'} sx={{ borderColor: '#cbd5e1', color: '#475569', fontWeight: 750 }} />
                      </Stack>
                      <Button size="small" variant="contained" disableElevation endIcon={<ArrowForwardRoundedIcon fontSize="small" />} sx={{ fontWeight: 850, textTransform: 'none', borderRadius: 99, px: 2, py: 0.6, fontSize: 12.5, bgcolor: '#2563eb' }}>
                        Ingresar
                      </Button>
                    </Stack>
                  </Paper>
                ))}
              </Box>
            </Box>
          ))}
        </Stack>}
      </Box>
    );
  };

  const renderFinancialHub = () => {
    const canOpenViaticos = user?.role === ROLES.ADMINISTRADOR
      || explicitGiModules.includes('vicerrectoria_financiera.viaticos')
      || explicitGiModules.some((key) => key.startsWith('vicerrectoria_financiera.viaticos.'));

    return (
      <Box sx={{ maxWidth: 1500, mx: 'auto' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} alignItems={{ xs: 'stretch', sm: 'center' }} sx={{ mb: 2 }}>
          <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={returnToCards} sx={{ alignSelf: { sm: 'flex-start' }, borderRadius: 2, textTransform: 'none', fontWeight: 800 }}>
            Volver a módulos
          </Button>
          <Chip label="Módulo financiero institucional" color="primary" variant="outlined" sx={{ alignSelf: { xs: 'flex-start', sm: 'center' }, fontWeight: 800 }} />
        </Stack>

        <Paper
          elevation={0}
          sx={{
            position: 'relative',
            overflow: 'hidden',
            p: { xs: 2.2, sm: 2.8, md: 3.4 },
            mb: 2.3,
            borderRadius: { xs: 3, md: 4 },
            color: '#fff',
            background: 'linear-gradient(125deg, #071f43 0%, #0b3a6f 58%, #185ea5 100%)',
            boxShadow: '0 18px 42px rgba(11,58,111,.19)',
            '&:before': { content: '""', position: 'absolute', width: 230, height: 230, borderRadius: '50%', right: -65, top: -130, bgcolor: 'rgba(96,165,250,.20)' }
          }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ xs: 'flex-start', sm: 'center' }} sx={{ position: 'relative', zIndex: 1 }}>
            <Box sx={{ width: { xs: 54, md: 64 }, height: { xs: 54, md: 64 }, flex: '0 0 auto', display: 'grid', placeItems: 'center', borderRadius: 2.8, bgcolor: 'rgba(255,255,255,.14)', border: '1px solid rgba(255,255,255,.24)' }}>
              <AccountBalanceIcon sx={{ fontSize: { xs: 31, md: 37 } }} />
            </Box>
            <Box>
              <Typography variant="overline" sx={{ color: '#bfdbfe', fontWeight: 900, letterSpacing: 1.1 }}>Gestión de la Información</Typography>
              <Typography variant="h4" sx={{ fontSize: { xs: 24, sm: 29, md: 34 }, lineHeight: 1.12, fontWeight: 950 }}>
                Vicerrectoría Financiera y de Desarrollo Institucional
              </Typography>
              <Typography sx={{ mt: 0.8, maxWidth: 850, color: '#dbeafe', fontSize: { xs: 13.5, md: 15 } }}>
                Seleccione una solución financiera para consultar, gestionar y analizar la información institucional.
              </Typography>
            </Box>
          </Stack>
        </Paper>

        <Box sx={{ mb: 1.2 }}>
          <Typography sx={{ color: '#0f172a', fontWeight: 900, fontSize: { xs: 19, md: 22 } }}>Soluciones disponibles</Typography>
          <Typography sx={{ color: '#64748b', fontSize: 13.5 }}>Los accesos se muestran de acuerdo con los permisos asignados al usuario.</Typography>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' }, gap: 1.8 }}>
          {canOpenViaticos && (
            <Paper elevation={0} sx={{ display: 'flex', flexDirection: 'column', minHeight: 270, p: { xs: 2, sm: 2.4 }, borderRadius: 3.5, border: '1px solid #cfe0f5', bgcolor: '#fff', boxShadow: '0 12px 30px rgba(15,45,80,.08)', transition: 'transform .2s ease, box-shadow .2s ease', '&:hover': { transform: 'translateY(-4px)', boxShadow: '0 20px 38px rgba(37,99,235,.15)' } }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
                <Box sx={{ width: 58, height: 58, display: 'grid', placeItems: 'center', borderRadius: 2.7, color: '#fff', background: 'linear-gradient(145deg,#4f46e5,#2563eb)', boxShadow: '0 12px 24px rgba(79,70,229,.28)' }}>
                  <FolderIcon sx={{ fontSize: 32 }} />
                </Box>
                <Chip label="Disponible" size="small" sx={{ bgcolor: '#ecfdf5', color: '#047857', fontWeight: 850, border: '1px solid #a7f3d0' }} />
              </Stack>
              <Typography sx={{ mt: 2.2, color: '#0f172a', fontWeight: 950, fontSize: { xs: 22, md: 25 } }}>Viáticos</Typography>
              <Typography sx={{ mt: 0.7, mb: 2.2, color: '#64748b', lineHeight: 1.55, fontSize: 13.5 }}>
                Gestión de solicitudes, liquidaciones, legalizaciones e indicadores de viáticos y gastos de viaje.
              </Typography>
              <Button fullWidth variant="contained" endIcon={<ArrowForwardRoundedIcon />} onClick={() => setFinancialPanel('viaticos')} sx={{ mt: 'auto', py: 1.15, borderRadius: 99, textTransform: 'none', fontWeight: 900, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', boxShadow: '0 10px 22px rgba(37,99,235,.22)' }}>
                Ingresar a Viáticos
              </Button>
            </Paper>
          )}
        </Box>

        {!canOpenViaticos && <Alert severity="info" sx={{ mt: 2, borderRadius: 2.5 }}>No tiene soluciones financieras internas habilitadas. Solicite el permiso de Viáticos al administrador.</Alert>}
      </Box>
    );
  };

  const cloneNodeWithComputedStyles = (node) => {
    const clone = node.cloneNode(true);
    const defaultFont = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

    const applyComputedStyles = (source, target) => {
      if (!(source instanceof Element) || !(target instanceof Element)) return;
      const computed = window.getComputedStyle(source);
      let styleText = '';
      if (computed.cssText) {
        styleText = computed.cssText;
      } else {
        styleText = Array.from(computed)
          .map((prop) => `${prop}:${computed.getPropertyValue(prop)};`)
          .join('');
      }
      target.setAttribute('style', styleText);

      const fontFamily = computed.fontFamily || defaultFont;
      target.style.fontFamily = fontFamily;

      const tagName = String(source.tagName || '').toLowerCase();
      if (['text', 'tspan', 'svg', 'g'].includes(tagName)) {
        target.setAttribute('font-family', fontFamily);
        if (computed.fontWeight) target.setAttribute('font-weight', computed.fontWeight);
        if (computed.fontSize) target.setAttribute('font-size', computed.fontSize);
        if (computed.fill && computed.fill !== 'none') target.setAttribute('fill', computed.fill);
      }

      const sourceChildren = source.children || [];
      const targetChildren = target.children || [];
      for (let i = 0; i < sourceChildren.length; i += 1) {
        applyComputedStyles(sourceChildren[i], targetChildren[i]);
      }
    };
    applyComputedStyles(node, clone);
    return clone;
  };

  const cropCanvasToVisualContent = (sourceCanvas, padding = 20) => {
    const sourceContext = sourceCanvas.getContext('2d', { willReadFrequently: true });
    if (!sourceContext) return sourceCanvas;

    const { width, height } = sourceCanvas;
    const pixels = sourceContext.getImageData(0, 0, width, height).data;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    // The export canvas is white. Anything visibly different from white belongs
    // to the chart (including the very light grid, axes and grouped-year border).
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const offset = (y * width + x) * 4;
        const alpha = pixels[offset + 3];
        const isVisualPixel = alpha > 8 && (
          pixels[offset] < 252
          || pixels[offset + 1] < 252
          || pixels[offset + 2] < 252
        );
        if (!isVisualPixel) continue;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }

    if (maxX < minX || maxY < minY) return sourceCanvas;

    const safePadding = Math.max(0, Math.round(padding));
    const cropLeft = Math.max(0, minX - safePadding);
    const cropTop = Math.max(0, minY - safePadding);
    const cropRight = Math.min(width, maxX + safePadding + 1);
    const cropBottom = Math.min(height, maxY + safePadding + 1);
    const cropWidth = cropRight - cropLeft;
    const cropHeight = cropBottom - cropTop;

    // Avoid an extra rasterization when the node already fits its visual bounds.
    if (cropLeft === 0 && cropTop === 0 && cropRight === width && cropBottom === height) {
      return sourceCanvas;
    }

    const croppedCanvas = document.createElement('canvas');
    croppedCanvas.width = cropWidth;
    croppedCanvas.height = cropHeight;
    const croppedContext = croppedCanvas.getContext('2d');
    if (!croppedContext) return sourceCanvas;
    croppedContext.fillStyle = '#ffffff';
    croppedContext.fillRect(0, 0, cropWidth, cropHeight);
    croppedContext.drawImage(
      sourceCanvas,
      cropLeft,
      cropTop,
      cropWidth,
      cropHeight,
      0,
      0,
      cropWidth,
      cropHeight
    );
    return croppedCanvas;
  };

  const captureNodeAsPngBlob = async (node, scale = 2) => {
    if (!node) throw new Error('Nodo de grafico no encontrado');

    const rect = node.getBoundingClientRect();
    const contentWidth = Array.from(node.querySelectorAll('*')).reduce((max, element) => {
      const elementRect = element.getBoundingClientRect();
      const relativeLeft = Math.max(0, elementRect.left - rect.left);
      const elementWidth = Number(element.scrollWidth || elementRect.width || 0);
      const next = Math.ceil(relativeLeft + elementWidth);
      return Number.isFinite(next) ? Math.max(max, next) : max;
    }, node.scrollWidth);
    const contentHeight = Array.from(node.querySelectorAll('*')).reduce((max, element) => {
      const elementRect = element.getBoundingClientRect();
      const relativeTop = Math.max(0, elementRect.top - rect.top);
      const elementHeight = Number(element.scrollHeight || elementRect.height || 0);
      const next = Math.ceil(relativeTop + elementHeight);
      return Number.isFinite(next) ? Math.max(max, next) : max;
    }, node.scrollHeight);

    const width = Math.max(640, Math.round(rect.width), contentWidth);
    const height = Math.max(360, Math.round(rect.height), contentHeight);

    const clonedNode = cloneNodeWithComputedStyles(node);
    clonedNode.querySelectorAll('[data-copy-exclude="true"]').forEach((element) => element.remove());
    clonedNode.querySelectorAll('[data-chart-scroll="true"]').forEach((element) => {
      element.style.overflow = 'visible';
      element.style.overflowX = 'visible';
      element.style.overflowY = 'visible';
      element.style.width = '100%';
    });
    clonedNode.style.width = `${width}px`;
    clonedNode.style.maxWidth = 'none';
    clonedNode.style.overflow = 'visible';

    const serialized = new XMLSerializer().serializeToString(clonedNode);
    const fontCss = `
      * { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important; }
      text, tspan { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important; }
    `;
    const svgText = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
        <style>${fontCss}</style>
        <foreignObject x="0" y="0" width="100%" height="100%">
          <div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;height:${height}px;background:#ffffff;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
            ${serialized}
          </div>
        </foreignObject>
      </svg>
    `;
    const dataUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width * scale;
        canvas.height = height * scale;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No fue posible crear canvas'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, width, height);
        try {
          const exportCanvas = cropCanvasToVisualContent(canvas, 10 * scale);
          exportCanvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error('No fue posible exportar el grafico'));
              return;
            }
            resolve(blob);
          }, 'image/png');
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => {
        reject(new Error('Error al renderizar la imagen del grafico'));
      };
      img.src = dataUri;
    });
  };

  const capturePoblacionalSeriesAsPngBlob = async () => {
    if (!activeSection || !Array.isArray(activeSeries) || activeSeries.length === 0) {
      throw new Error('Sin datos para exportar');
    }
    const sectionKey = activeSection.key;
    if (!['flujo', 'matriculados', 'graduados'].includes(sectionKey)) {
      throw new Error('Tipo de grafico no soportado para exportacion directa');
    }

    const width = Math.max(980, 220 + activeSeries.length * 72);
    const height = sectionKey === 'flujo' ? 500 : 560;
    const margin = sectionKey === 'flujo'
      ? { top: 44, right: 34, bottom: 116, left: 12 }
      : { top: 76, right: 40, bottom: 96, left: 74 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    const canvas = document.createElement('canvas');
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No fue posible crear canvas');
    ctx.scale(2, 2);

    const toPeriod = (label = '') => {
      const [year = label, slot = ''] = String(label).split('-');
      if (slot === '1') return `${year}-I`;
      if (slot === '2') return `${year}-II`;
      return String(label);
    };

    const roundRect = (x, y, w, h, r = 8, fill = null, stroke = null) => {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    };

    ctx.fillStyle = '#f5f7fb';
    ctx.fillRect(0, 0, width, height);

    if (sectionKey === 'flujo') {
      const chips = [
        { label: 'Inscritos', bg: '#e3e5ff', fg: '#3b3fbf' },
        { label: 'Admitidos', bg: '#fee2e2', fg: '#b91c1c' },
        { label: 'Primer Curso', bg: '#e5e7eb', fg: '#374151' }
      ];
      let chipX = margin.left + 8;
      chips.forEach((chip) => {
        const w = chip.label.length * 7.2 + 22;
        roundRect(chipX, 14, w, 24, 12, chip.bg);
        ctx.fillStyle = chip.fg;
        ctx.font = '700 13px Arial';
        ctx.fillText(chip.label, chipX + 11, 30);
        chipX += w + 10;
      });
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 22px Arial';
      ctx.fillText(activeSection.title || 'Grafico poblacional', margin.left, 38);
      ctx.fillStyle = '#475569';
      ctx.font = '400 13px Arial';
      ctx.fillText('Exportacion de grafico para analisis institucional', margin.left, 58);
    }

    const axisBottom = margin.top + chartHeight;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, axisBottom);
    ctx.lineTo(margin.left + chartWidth, axisBottom);
    ctx.stroke();

    const values = activeSeries.map((row) => {
      if (sectionKey === 'flujo') {
        return normalizeNumber(row.inscritos) + normalizeNumber(row.admitidos) + normalizeNumber(row.primerCurso);
      }
      if (sectionKey === 'matriculados') return normalizeNumber(row.matriculados);
      return normalizeNumber(row.graduados);
    });
    const maxVal = Math.max(...values, 1);

    const ticks = 4;
    for (let i = 0; i <= ticks; i += 1) {
      const y = margin.top + (chartHeight / ticks) * i;
      ctx.strokeStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(margin.left, y);
      ctx.lineTo(margin.left + chartWidth, y);
      ctx.stroke();
      if (sectionKey !== 'flujo') {
        const value = Math.round(maxVal * (1 - i / ticks));
        ctx.fillStyle = '#64748b';
        ctx.font = '11px Arial';
        ctx.fillText(String(value.toLocaleString('es-CO')), 8, y + 4);
      }
    }

    const step = chartWidth / Math.max(activeSeries.length, 1);
    const barW = sectionKey === 'flujo'
      ? Math.max(22, Math.min(52, step * 0.72))
      : Math.max(18, Math.min(40, step * 0.56));
    activeSeries.forEach((row, idx) => {
      const x = margin.left + step * idx + (step - barW) / 2;
      const period = toPeriod(row.periodLabel);
      if (sectionKey === 'flujo') {
        const parts = [
          { v: normalizeNumber(row.inscritos), c: '#3b3fbf' },
          { v: normalizeNumber(row.admitidos), c: '#b91c1c' },
          { v: normalizeNumber(row.primerCurso), c: '#6b7280' }
        ];
        let yCursor = axisBottom;
        parts.forEach((part) => {
          const h = Math.max(1, (part.v / maxVal) * chartHeight);
          yCursor -= h;
          if (part === parts[0]) {
            roundRect(x, yCursor, barW, h, 0, part.c);
          } else if (part === parts[2]) {
            roundRect(x, yCursor, barW, h, 8, part.c);
          } else {
            ctx.fillStyle = part.c;
            ctx.fillRect(x, yCursor, barW, h);
          }

          if (h > 20) {
            ctx.fillStyle = '#ffffff';
            ctx.font = '700 14px Arial';
            const txt = formatNumber(part.v);
            const tw = ctx.measureText(txt).width;
            ctx.fillText(txt, x + (barW - tw) / 2, yCursor + (h / 2) + 5);
          }
        });

        const [yearRaw = '', slotRaw = ''] = String(row.periodLabel || '').split('-');
        const slot = slotRaw === '2' ? 'II' : 'I';
        roundRect(x + (barW / 2) - 14, axisBottom + 8, 28, 18, 9, '#e2e8f0');
        ctx.fillStyle = '#334155';
        ctx.font = '700 11px Arial';
        const sw = ctx.measureText(slot).width;
        ctx.fillText(slot, x + (barW / 2) - (sw / 2), axisBottom + 21);
        roundRect(x - 12, axisBottom + 30, barW + 24, 28, 0, '#f1f5f9', '#94a3b8');
        ctx.fillStyle = '#0f172a';
        ctx.font = '700 12px Arial';
        const yw = ctx.measureText(yearRaw).width;
        ctx.fillText(yearRaw, x + (barW / 2) - (yw / 2), axisBottom + 48);
      } else {
        const v = sectionKey === 'matriculados' ? normalizeNumber(row.matriculados) : normalizeNumber(row.graduados);
        const h = Math.max(1, (v / maxVal) * chartHeight);
        ctx.fillStyle = sectionKey === 'matriculados' ? '#4338ca' : '#1e5a96';
        ctx.fillRect(x, axisBottom - h, barW, h);
      }
      if (sectionKey !== 'flujo') {
        ctx.fillStyle = '#334155';
        ctx.font = '10px Arial';
        ctx.save();
        ctx.translate(x + barW / 2, axisBottom + 10);
        ctx.rotate(-Math.PI / 6);
        ctx.fillText(period, 0, 0);
        ctx.restore();
      }
    });

    if (sectionKey !== 'flujo') {
      const legend = sectionKey === 'matriculados'
        ? [{ l: 'Matriculados', c: '#4338ca' }]
        : [{ l: 'Graduados', c: '#1e5a96' }];
      legend.forEach((item, i) => {
        const lx = margin.left + i * 150;
        const ly = height - 28;
        ctx.fillStyle = item.c;
        ctx.fillRect(lx, ly - 10, 12, 12);
        ctx.fillStyle = '#334155';
        ctx.font = '12px Arial';
        ctx.fillText(item.l, lx + 18, ly);
      });
    }

    return new Promise((resolve, reject) => {
      try {
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('No fue posible exportar el grafico'));
            return;
          }
          resolve(blob);
        }, 'image/png');
      } catch (err) {
        reject(err);
      }
    });
  };

  const handleDownloadPoblacionalChart = async () => {
    try {
      const node = poblacionalChartRef.current;
      if (!node) {
        enqueueSnackbar('No se encontro el grafico para descargar', { variant: 'warning' });
        return;
      }
      let blob;
      try {
        blob = await captureNodeAsPngBlob(node, 3);
      } catch (_) {
        blob = await capturePoblacionalSeriesAsPngBlob();
      }
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `grafico_${activeSection?.key || 'poblacional'}_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
      enqueueSnackbar('Grafico descargado', { variant: 'success' });
    } catch (_) {
      enqueueSnackbar('No fue posible descargar el grafico', { variant: 'error' });
    }
  };

  const writeImageBlobToClipboard = async (blob) => {
    if (!navigator.clipboard || !window.ClipboardItem) {
      throw new Error('Clipboard de imagen no disponible');
    }
    await navigator.clipboard.write([new ClipboardItem({ [blob.type || 'image/png']: blob })]);
  };

  const handleCopyPoblacionalChart = async () => {
    try {
      const node = poblacionalChartRef.current;
      if (!node) {
        enqueueSnackbar('No se encontro el grafico para copiar', { variant: 'warning' });
        return;
      }
      if (!navigator.clipboard || !window.ClipboardItem) {
        enqueueSnackbar('Tu navegador no permite copiar imagen. Usa Descargar.', { variant: 'info' });
        return;
      }
      try {
        const blob = await captureNodeAsPngBlob(node, 3);
        await writeImageBlobToClipboard(blob);
      } catch (_) {
        try {
          const blob = await captureNodeAsPngBlob(node, 2);
          await writeImageBlobToClipboard(blob);
        } catch (fallbackError) {
          const blob = await capturePoblacionalSeriesAsPngBlob();
          await writeImageBlobToClipboard(blob);
        }
      }
      enqueueSnackbar('Grafico copiado al portapapeles', { variant: 'success' });
    } catch (_) {
      enqueueSnackbar('No fue posible copiar el grafico', { variant: 'error' });
    }
  };

  const downloadPngBlob = (blob, fileName = 'grafico.png') => {
    try {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error al descargar blob PNG:', err);
    }
  };

  const handleCopyChartNode = async (node, successMessage = 'Grafico copiado al portapapeles') => {
    try {
      if (!node) {
        enqueueSnackbar('No se encontro el grafico para copiar', { variant: 'warning' });
        return;
      }
      let blob = null;
      try {
        blob = await captureNodeAsPngBlob(node, 2);
      } catch (e1) {
        console.warn('captureNodeAsPngBlob scale 2 falló, intentando escala 1:', e1);
        try {
          blob = await captureNodeAsPngBlob(node, 1);
        } catch (e2) {
          console.warn('captureNodeAsPngBlob scale 1 falló, intentando series fallback:', e2);
          blob = await capturePoblacionalSeriesAsPngBlob();
        }
      }

      if (!blob) {
        enqueueSnackbar('No fue posible generar la imagen del grafico', { variant: 'error' });
        return;
      }

      if (navigator.clipboard && window.ClipboardItem) {
        try {
          await writeImageBlobToClipboard(blob);
          enqueueSnackbar(successMessage, { variant: 'success' });
          return;
        } catch (clipErr) {
          console.warn('Escritura en portapapeles no permitida directamente por el navegador, se procede a descargar:', clipErr);
        }
      }

      // Fallback: descargar la imagen PNG si el navegador restringe la API del portapapeles
      downloadPngBlob(blob, `grafico_${new Date().toISOString().slice(0, 10)}.png`);
      enqueueSnackbar('Grafico descargado como imagen (portapapeles restringido en este navegador)', { variant: 'info' });
    } catch (err) {
      console.error('handleCopyChartNode error final:', err);
      enqueueSnackbar('No fue posible exportar el grafico', { variant: 'error' });
    }
  };

  const downloadStyledExcel = ({ filename = 'datos.xlsx', sheetName = 'Datos', title = 'Exportacion de datos', columns = [], rows = [], totalRow = null }) => {
    if (!Array.isArray(rows) || rows.length === 0) {
      enqueueSnackbar('No hay datos para exportar', { variant: 'warning' });
      return;
    }
    const safeColumns = columns.length ? columns : Object.keys(rows[0] || {}).map((key) => ({ key, label: key }));
    const aoa = [
      [title],
      [`Generado: ${new Date().toLocaleString('es-CO')}`],
      [],
      safeColumns.map((column) => column.label)
    ];
    rows.forEach((row) => {
      aoa.push(safeColumns.map((column) => row[column.key] ?? ''));
    });
    if (totalRow) {
      aoa.push(safeColumns.map((column) => totalRow[column.key] ?? ''));
    }

    const worksheet = XLSXStyle.utils.aoa_to_sheet(aoa);
    const lastColumnIndex = Math.max(0, safeColumns.length - 1);
    const lastColumnLetter = XLSXStyle.utils.encode_col(lastColumnIndex);
    worksheet['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: lastColumnIndex } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: lastColumnIndex } }
    ];
    worksheet['!autofilter'] = { ref: `A4:${lastColumnLetter}${aoa.length}` };
    worksheet['!freeze'] = { xSplit: 0, ySplit: 4 };
    worksheet['!cols'] = safeColumns.map((column) => ({
      wch: Math.max(14, Math.min(52, Number(column.width || String(column.label || '').length + 8)))
    }));

    const border = {
      top: { style: 'thin', color: { rgb: 'D7E4FB' } },
      bottom: { style: 'thin', color: { rgb: 'D7E4FB' } },
      left: { style: 'thin', color: { rgb: 'D7E4FB' } },
      right: { style: 'thin', color: { rgb: 'D7E4FB' } }
    };
    const titleStyle = {
      font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 16 },
      fill: { fgColor: { rgb: '153E69' } },
      alignment: { horizontal: 'center', vertical: 'center' }
    };
    const subtitleStyle = {
      font: { bold: true, color: { rgb: '153E69' }, sz: 11 },
      fill: { fgColor: { rgb: 'EAF3FF' } },
      alignment: { horizontal: 'left', vertical: 'center' }
    };
    const headerStyle = {
      font: { bold: true, color: { rgb: 'FFFFFF' }, sz: 11 },
      fill: { fgColor: { rgb: '1E5A96' } },
      alignment: { horizontal: 'center', vertical: 'center' },
      border
    };
    const bodyStyle = {
      font: { color: { rgb: '0F172A' }, sz: 10 },
      alignment: { vertical: 'center', wrapText: true },
      border
    };
    const altFill = { fgColor: { rgb: 'F1F5F9' } };
    const totalStyle = {
      font: { bold: true, color: { rgb: '153E69' }, sz: 11 },
      fill: { fgColor: { rgb: 'DBEAFE' } },
      alignment: { vertical: 'center' },
      border
    };

    const range = XLSXStyle.utils.decode_range(worksheet['!ref']);
    for (let r = range.s.r; r <= range.e.r; r += 1) {
      for (let c = range.s.c; c <= range.e.c; c += 1) {
        const address = XLSXStyle.utils.encode_cell({ r, c });
        if (!worksheet[address]) continue;
        if (r === 0) worksheet[address].s = titleStyle;
        else if (r === 1) worksheet[address].s = subtitleStyle;
        else if (r === 3) worksheet[address].s = headerStyle;
        else if (totalRow && r === range.e.r) worksheet[address].s = totalStyle;
        else if (r > 3) {
          worksheet[address].s = {
            ...bodyStyle,
            fill: (r % 2 === 0) ? altFill : { fgColor: { rgb: 'FFFFFF' } },
            alignment: {
              ...bodyStyle.alignment,
              horizontal: safeColumns[c]?.align === 'right' ? 'right' : 'left'
            }
          };
          if (safeColumns[c]?.type === 'number') worksheet[address].z = '#,##0';
          if (safeColumns[c]?.type === 'percent') worksheet[address].z = '0.0%';
        }
      }
    }

    const workbook = XLSXStyle.utils.book_new();
    XLSXStyle.utils.book_append_sheet(workbook, worksheet, String(sheetName || 'Datos').slice(0, 31));
    XLSXStyle.writeFile(workbook, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
    enqueueSnackbar('Datos exportados en Excel', { variant: 'success' });
  };

  const handleExpandPoblacionalChart = async () => {
    try {
      const node = poblacionalChartRef.current;
      if (!node) {
        enqueueSnackbar('No se encontro el grafico para ampliar', { variant: 'warning' });
        return;
      }
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (node.requestFullscreen) {
        await node.requestFullscreen();
        return;
      }
      enqueueSnackbar('Tu navegador no soporta modo pantalla completa', { variant: 'info' });
    } catch (_) {
      enqueueSnackbar('No fue posible ampliar el grafico', { variant: 'error' });
    }
  };

  const handleCopyAnalysisText = async () => {
    try {
      const text = String(activeSection.key === 'matriculados' ? matriculadosAnalysisText : automaticChartAnalysis || '').trim();
      if (!text) {
        enqueueSnackbar('No hay texto de analisis para copiar', { variant: 'warning' });
        return;
      }
      if (!navigator.clipboard?.writeText) {
        enqueueSnackbar('Tu navegador no permite copiar texto automaticamente', { variant: 'info' });
        return;
      }
      await navigator.clipboard.writeText(text);
      enqueueSnackbar('Analisis copiado al portapapeles', { variant: 'success' });
    } catch (_) {
      enqueueSnackbar('No fue posible copiar el analisis', { variant: 'error' });
    }
  };

  const handleDownloadFlujoRatesTable = () => {
    try {
      if (!flujoProgramMetrics.length) {
        enqueueSnackbar('No hay datos para descargar la tabla', { variant: 'warning' });
        return;
      }
      const rows = flujoProgramMetrics.map((item) => ({
        programa: String(item.programa || '').toLocaleUpperCase('es-CO'),
        inscritos: normalizeNumber(item.inscritos),
        admitidos: normalizeNumber(item.admitidos),
        primerCurso: normalizeNumber(item.primerCurso),
        selectividad: item.tasaSelectividad === null ? '' : Number((item.tasaSelectividad * 100).toFixed(1)),
        absorcion: item.tasaAbsorcion === null ? '' : Number((item.tasaAbsorcion * 100).toFixed(1))
      }));
      downloadStyledExcel({
        filename: `tabla_ingreso_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.xlsx`,
        sheetName: 'Ingreso',
        title: 'Inscritos, Admitidos y Primer Curso - Datos por programa',
        columns: [
          { key: 'programa', label: 'PROGRAMA', width: 46 },
          { key: 'inscritos', label: 'INSCRITOS', type: 'number', align: 'right', width: 16 },
          { key: 'admitidos', label: 'ADMITIDOS', type: 'number', align: 'right', width: 16 },
          { key: 'primerCurso', label: 'PRIMER CURSO', type: 'number', align: 'right', width: 18 },
          { key: 'selectividad', label: 'SELECTIVIDAD %', align: 'right', width: 18 },
          { key: 'absorcion', label: 'ABSORCION %', align: 'right', width: 18 }
        ],
        rows,
        totalRow: {
          programa: 'TOTAL GENERAL',
          inscritos: rows.reduce((acc, row) => acc + normalizeNumber(row.inscritos), 0),
          admitidos: rows.reduce((acc, row) => acc + normalizeNumber(row.admitidos), 0),
          primerCurso: rows.reduce((acc, row) => acc + normalizeNumber(row.primerCurso), 0),
          selectividad: '',
          absorcion: ''
        }
      });
    } catch (_) {
      enqueueSnackbar('No fue posible descargar la tabla', { variant: 'error' });
    }
  };

  const handleDownloadResumenEstadisticoTable = () => {
    try {
      const studentSheet = resumenEstadisticoWorkbookSheets.find((sheet) => sheet.key === 'estudiantes');
      if (!studentSheet || !studentSheet.rows.length) {
        enqueueSnackbar('No hay datos para descargar el cuadro maestro', { variant: 'warning' });
        return;
      }
      const workbookXml = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default"><Alignment ss:Vertical="Center"/><Font ss:FontName="Calibri" ss:Size="11"/></Style>
    <Style ss:ID="title"><Font ss:Bold="1" ss:Size="14"/><Interior ss:Color="#EAF1FB" ss:Pattern="Solid"/></Style>
    <Style ss:ID="header"><Font ss:Bold="1"/><Interior ss:Color="#EEF2F7" ss:Pattern="Solid"/></Style>
    <Style ss:ID="number"><NumberFormat ss:Format="Standard"/></Style>
  </Styles>
  ${resumenEstadisticoWorkbookSheets.map((sheet) => {
    const headerCells = sheet.columns.map((column) => `<Cell ss:StyleID="header"><Data ss:Type="String">${escapeXml(column)}</Data></Cell>`).join('');
    const dataRows = sheet.rows.map((row) => `
      <Row>
        ${row.map((cell) => {
          const asNumber = typeof cell === 'number' && Number.isFinite(cell);
          return `<Cell${asNumber ? ' ss:StyleID="number"' : ''}><Data ss:Type="${asNumber ? 'Number' : 'String'}">${escapeXml(asNumber ? String(cell) : String(cell ?? ''))}</Data></Cell>`;
        }).join('')}
      </Row>`).join('');
    const footerRow = Array.isArray(sheet.footer) ? `
      <Row>
        ${sheet.footer.map((cell) => `<Cell><Data ss:Type="String">${escapeXml(String(cell ?? ''))}</Data></Cell>`).join('')}
      </Row>` : '';
    return `
    <Worksheet ss:Name="${escapeXml(sheet.title.slice(0, 30))}">
      <Table>
        <Row><Cell ss:StyleID="title"><Data ss:Type="String">${escapeXml(`Cuadros Maestros - ${sheet.title}`)}</Data></Cell></Row>
        <Row><Cell><Data ss:Type="String">${escapeXml(`Programa: ${resumenEstadisticoUi.programa || 'Todos los programas'}`)}</Data></Cell></Row>
        <Row>${headerCells}</Row>
        ${dataRows}
        ${footerRow}
      </Table>
    </Worksheet>`;
  }).join('')}
</Workbook>`;
      const blob = new Blob([`\uFEFF${workbookXml}`], { type: 'application/vnd.ms-excel;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cuadros_maestros_${(resumenEstadisticoUi.programa || 'todos').replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.xls`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      enqueueSnackbar('Cuadros Maestros descargados en Excel', { variant: 'success' });
    } catch (_) {
      enqueueSnackbar('No fue posible descargar los cuadros maestros', { variant: 'error' });
    }
  };

  const renderSimpleBars = (series, accessor, color, options = {}) => {
    const compact = Boolean(options.compact);
    const center = Boolean(options.center);
    const max = Math.max(...series.map((row) => normalizeNumber(row[accessor])), 0);
    const barWidth = compact
      ? (series.length > 18 ? 40 : 46)
      : (series.length > 18 ? 52 : 60);
    const colGap = compact
      ? (series.length > 18 ? 8 : 10)
      : (series.length > 18 ? 10 : 12);
    const chartHeight = compact ? 236 : 280;
    const drawableHeight = compact ? 200 : 240;
    const yearGroups = getYearGroups(series);
    const yTicks = buildYAxisTicks(max, 4);
    const computedMinWidth = center
      ? undefined
      : Math.max(compact ? 660 : 760, series.length * (barWidth + colGap) + (compact ? 120 : 140));
    return (
      <Box sx={{ width: '100%', overflowX: 'auto', overflowY: 'hidden', pb: 1 }}>
        <Box sx={{ minWidth: computedMinWidth, px: compact ? 0.8 : 1.2 }}>
          <Box sx={{ position: 'relative' }}>
            {yTicks.map((tick, index) => (
              <Box
                key={`grid-${accessor}-${index}`}
                sx={{
                  position: 'absolute',
                  top: tick.top,
                  left: 0,
                  right: 0,
                  borderTop: '1px dashed #dbeafe',
                  transform: 'translateY(-50%)',
                  pointerEvents: 'none'
                }}
              />
            ))}
            <Box
              sx={{
                height: chartHeight,
                borderLeft: '1px solid #cbd5e1',
                borderBottom: '1px solid #cbd5e1',
                display: 'grid',
                gridTemplateColumns: `repeat(${series.length}, ${barWidth}px)`,
                columnGap: `${colGap}px`,
                alignItems: 'end',
                px: compact ? 1 : 1.6,
                position: 'relative',
                justifyContent: center ? 'center' : 'start'
              }}
            >
            {series.map((row) => {
              const value = normalizeNumber(row[accessor]);
              const height = max > 0 ? Math.max(2, (value / max) * drawableHeight) : 0;
              const canShowInsideLabel = height >= (compact ? 30 : 34);
              return (
                <Box key={row.periodLabel} sx={{ textAlign: 'center' }}>
                  <Box
                    title={`${row.periodLabel}: ${formatNumber(value)}`}
                    sx={{
                      position: 'relative',
                      overflow: 'visible',
                      height,
                      minHeight: height > 0 ? 8 : 0,
                      borderRadius: compact ? '10px 10px 0 0' : '12px 12px 0 0',
                      bgcolor: color,
                      boxShadow: compact ? `0 8px 14px -12px ${color}` : `0 10px 18px -14px ${color}`,
                      border: '1px solid rgba(255,255,255,0.14)',
                      borderBottom: 'none',
                      transition: 'all .25s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      px: 0.4
                    }}
                  >
                    {canShowInsideLabel && (
                      <Typography
                        sx={{
                          color: '#ffffff',
                          fontWeight: 900,
                          fontSize: compact ? { xs: 11, md: 13 } : { xs: 12, md: 15 },
                          lineHeight: 1,
                          textShadow: '0 1px 2px rgba(0,0,0,.35)',
                          letterSpacing: '-0.02em'
                        }}
                      >
                        {formatNumber(value)}
                      </Typography>
                    )}
                  </Box>
                </Box>
              );
            })}
            </Box>
          </Box>
          <Box sx={{ mt: compact ? 0.6 : 0.8, px: compact ? 1 : 1.6 }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${series.length}, ${barWidth}px)`,
                columnGap: `${colGap}px`,
                justifyContent: center ? 'center' : 'start'
              }}
            >
              {series.map((row) => (
                <Box key={`p-${row.periodLabel}`} sx={{ display: 'grid', placeItems: 'center', justifySelf: 'center' }}>
                  <Box sx={{ minWidth: compact ? 24 : 28, px: compact ? 0.55 : 0.7, py: 0.15, borderRadius: 999, bgcolor: '#e2e8f0', color: '#334155' }}>
                    <Typography variant="caption" sx={{ textAlign: 'center', fontWeight: 800, display: 'block' }}>
                      {splitPeriodLabel(row.periodLabel).part}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${series.length}, ${barWidth}px)`,
                columnGap: `${colGap}px`,
                mt: 0.3,
                justifyContent: center ? 'center' : 'start'
              }}
            >
              {yearGroups.map((group) => (
                <Box
                  key={`y-${group.year}-${group.start}`}
                  sx={{
                    gridColumn: `${group.start + 1} / ${group.end + 2}`,
                    border: '1px solid #94a3b8',
                    py: compact ? 0.22 : 0.3,
                    textAlign: 'center',
                    bgcolor: '#f8fafc'
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#0f172a' }}>{group.year}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      </Box>
    );
  };

  const renderRecursoHumanoStatsModule = () => (
    <RecursoHumanoLandingPage onBack={returnToCards} />
  );

  const renderStackedBars = (series) => {
    const max = Math.max(...series.map((row) => row.inscritos + row.admitidos + row.primerCurso), 0);
    const colors = { inscritos: '#3b3fbf', admitidos: '#b91c1c', primerCurso: '#6b7280' };
    const barWidth = series.length > 18 ? 46 : 54;
    const colGap = series.length > 18 ? 10 : 14;
    const estimateHeights = series.map((row) => {
      const total = row.inscritos + row.admitidos + row.primerCurso;
      const projectedTotalHeight = max > 0 ? Math.max(2, (total / max) * 300) : 0;
      return {
        hIns: total > 0 ? (row.inscritos / total) * projectedTotalHeight : 0,
        hAdm: total > 0 ? (row.admitidos / total) * projectedTotalHeight : 0,
        hPri: total > 0 ? (row.primerCurso / total) * projectedTotalHeight : 0
      };
    });
    const hiddenSegmentsCount = estimateHeights.reduce((acc, h) => {
      const hidden = [h.hIns, h.hAdm, h.hPri].filter((v) => v > 0 && v <= 20).length;
      return acc + hidden;
    }, 0);
    const extraHeight = Math.min(220, hiddenSegmentsCount * 8);
    const chartHeight = 340 + extraHeight;
    const drawableHeight = 300 + extraHeight;
    const yearGroups = getYearGroups(series);
    const yTicks = buildYAxisTicks(max, 4);
    return (
      <Box sx={{ width: '100%', overflowX: 'auto', overflowY: 'hidden', pb: 1 }}>
        <Box sx={{ minWidth: Math.max(760, series.length * (barWidth + colGap) + 120), px: 1.2 }}>
          <Stack direction="row" spacing={1} sx={{ mb: 1.2 }}>
            <Chip size="small" label="Inscritos" sx={{ bgcolor: '#e3e5ff', color: '#3b3fbf' }} />
            <Chip size="small" label="Admitidos" sx={{ bgcolor: '#fee2e2', color: '#b91c1c' }} />
            <Chip size="small" label="Primer Curso" sx={{ bgcolor: '#e5e7eb', color: '#374151' }} />
          </Stack>
          <Box sx={{ position: 'relative' }}>
            {yTicks.map((tick, index) => (
              <Box
                key={`grid-flujo-${index}`}
                sx={{
                  position: 'absolute',
                  top: tick.top,
                  left: 0,
                  right: 0,
                  borderTop: '1px dashed #dbeafe',
                  transform: 'translateY(-50%)',
                  pointerEvents: 'none'
                }}
              />
            ))}
            <Box
              sx={{
                height: chartHeight,
                borderLeft: '1px solid #cbd5e1',
                borderBottom: '1px solid #cbd5e1',
                display: 'grid',
                gridTemplateColumns: `repeat(${series.length}, ${barWidth}px)`,
                columnGap: `${colGap}px`,
                alignItems: 'end',
                px: 1.6,
                position: 'relative',
                justifyContent: 'start'
              }}
            >
            {series.map((row) => {
              const total = row.inscritos + row.admitidos + row.primerCurso;
              const totalHeight = max > 0 ? Math.max(2, (total / max) * drawableHeight) : 0;
              const hIns = total > 0 ? (row.inscritos / total) * totalHeight : 0;
              const hAdm = total > 0 ? (row.admitidos / total) * totalHeight : 0;
              const hPri = total > 0 ? (row.primerCurso / total) * totalHeight : 0;
              return (
                <Box key={row.periodLabel} sx={{ textAlign: 'center' }}>
                  <Tooltip
                    arrow
                    placement="top"
                    title={
                      <Box sx={{ p: 0.2 }}>
                        <Typography sx={{ fontWeight: 900, fontSize: 12 }}>{row.periodLabel}</Typography>
                        <Typography sx={{ fontSize: 12 }}>Inscritos: {formatNumber(row.inscritos)}</Typography>
                        <Typography sx={{ fontSize: 12 }}>Admitidos: {formatNumber(row.admitidos)}</Typography>
                        <Typography sx={{ fontSize: 12 }}>Primer curso: {formatNumber(row.primerCurso)}</Typography>
                        <Typography sx={{ fontSize: 12, fontWeight: 900 }}>Total: {formatNumber(total)}</Typography>
                      </Box>
                    }
                  >
                    <Box sx={{ position: 'relative', display: 'flex', flexDirection: 'column-reverse', height: totalHeight, borderRadius: '8px 8px 0 0', overflow: 'hidden' }}>
                    <Box sx={{ position: 'relative', height: hIns, bgcolor: colors.inscritos, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {hIns > 20 && (
                        <Typography
                          sx={{
                            color: '#fff',
                            fontWeight: 900,
                            fontSize: { xs: 12, md: 15 },
                            lineHeight: 1,
                            textShadow: '0 1px 2px rgba(0,0,0,.35)',
                            letterSpacing: '-0.02em'
                          }}
                        >
                          {formatNumber(row.inscritos)}
                        </Typography>
                      )}
                    </Box>
                    <Box sx={{ position: 'relative', height: hAdm, bgcolor: colors.admitidos, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {hAdm > 20 && (
                        <Typography
                          sx={{
                            color: '#fff',
                            fontWeight: 900,
                            fontSize: { xs: 12, md: 15 },
                            lineHeight: 1,
                            textShadow: '0 1px 2px rgba(0,0,0,.35)',
                            letterSpacing: '-0.02em'
                          }}
                        >
                          {formatNumber(row.admitidos)}
                        </Typography>
                      )}
                    </Box>
                    <Box sx={{ position: 'relative', height: hPri, bgcolor: colors.primerCurso, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {hPri > 20 && (
                        <Typography
                          sx={{
                            color: '#fff',
                            fontWeight: 900,
                            fontSize: { xs: 12, md: 15 },
                            lineHeight: 1,
                            textShadow: '0 1px 2px rgba(0,0,0,.35)',
                            letterSpacing: '-0.02em'
                          }}
                        >
                          {formatNumber(row.primerCurso)}
                        </Typography>
                      )}
                    </Box>
                    {totalHeight > 0 && (
                      <Typography
                        sx={{
                          position: 'absolute',
                          top: -18,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          color: '#0f172a',
                          fontWeight: 900,
                          fontSize: { xs: 10, md: 12 },
                          lineHeight: 1,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {formatNumber(total)}
                      </Typography>
                    )}
                    </Box>
                  </Tooltip>
                </Box>
              );
            })}
            </Box>
          </Box>
          <Box sx={{ mt: 0.8, px: 1.6 }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${series.length}, ${barWidth}px)`,
                columnGap: `${colGap}px`,
                justifyContent: 'start'
              }}
            >
              {series.map((row) => (
                <Box key={`p-${row.periodLabel}`} sx={{ display: 'grid', placeItems: 'center', justifySelf: 'center' }}>
                  <Box sx={{ minWidth: 28, px: 0.7, py: 0.15, borderRadius: 999, bgcolor: '#e2e8f0', color: '#334155' }}>
                    <Typography variant="caption" sx={{ textAlign: 'center', fontWeight: 800, display: 'block' }}>
                      {splitPeriodLabel(row.periodLabel).part}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: `repeat(${series.length}, ${barWidth}px)`,
                columnGap: `${colGap}px`,
                mt: 0.3,
                justifyContent: 'start'
              }}
            >
              {yearGroups.map((group) => (
                <Box
                  key={`y-${group.year}-${group.start}`}
                  sx={{
                    gridColumn: `${group.start + 1} / ${group.end + 2}`,
                    border: '1px solid #94a3b8',
                    py: 0.3,
                    textAlign: 'center',
                    bgcolor: '#f8fafc'
                  }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#0f172a' }}>{group.year}</Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      </Box>
    );
  };

  const renderFlujoProgramTables = () => {
    if (activeSection.key !== 'flujo') return null;
    return (
      <Paper
        elevation={0}
        sx={{
          mt: 1.2,
          p: 0,
          borderRadius: 3,
          border: '1px solid #cfe0f9',
          bgcolor: '#fff',
          overflow: 'hidden'
        }}
      >
        <Box sx={{ px: 1.6, py: 1.2, background: 'linear-gradient(135deg, #0f2f57 0%, #1d4f8c 45%, #2d6bb6 100%)' }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.2} justifyContent="space-between" alignItems={{ xs: 'stretch', md: 'center' }}>
            <Box>
              <Typography sx={{ fontWeight: 900, color: '#ffffff', fontSize: 16.2, letterSpacing: 0.2 }}>Tasas de ingreso por programa</Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.88)' }}>
                Selectividad = Admitidos / Inscritos | Absorcion = Primer Curso / Admitidos
              </Typography>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ width: { xs: '100%', md: 'auto' } }}>
              <Button
                size="small"
                variant="outlined"
                onClick={() => {
                  setFlujoTableLevelFilter('todos');
                }}
                sx={{
                  minWidth: { xs: '100%', md: 172 },
                  height: 40,
                  borderRadius: 1.4,
                  borderColor: 'rgba(191,219,254,.95)',
                  color: '#dbeafe',
                  bgcolor: 'rgba(15,23,42,.18)',
                  textTransform: 'none',
                  fontWeight: 800,
                  '&:hover': {
                    borderColor: '#dbeafe',
                    bgcolor: 'rgba(15,23,42,.3)'
                  }
                }}
              >
                Restablecer nivel
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<DownloadIconSmall />}
                onClick={handleDownloadFlujoRatesTable}
                sx={{
                  minWidth: { xs: '100%', md: 220 },
                  height: 40,
                  borderRadius: 1.4,
                  borderColor: 'rgba(191,219,254,.95)',
                  color: '#dbeafe',
                  bgcolor: 'rgba(15,23,42,.18)',
                  textTransform: 'none',
                  fontWeight: 800,
                  '&:hover': {
                    borderColor: '#dbeafe',
                    bgcolor: 'rgba(15,23,42,.3)'
                  }
                }}
              >
                Descargar tabla
              </Button>
            </Stack>
          </Stack>
        </Box>
        <Box sx={{ p: { xs: 1.2, sm: 1.5, md: 1.8 } }}>
          <Box
            sx={{
              mb: 1.2,
              px: { xs: 1, sm: 1.2 },
              py: 0.85,
              borderRadius: 1.6,
              bgcolor: '#f8fbff',
              border: '1px solid #dbeafe'
            }}
          >
            <Typography variant="body2" sx={{ color: '#475569', fontWeight: 600, fontSize: { xs: 12.5, sm: 13 } }}>
              Tabla general con segmentación por nivel académico.
            </Typography>
          </Box>
          <Box
            sx={{
              mb: 1.1,
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
              gap: 1.4
            }}
          >
            <Box>
              <FormControl size="small" fullWidth>
                <Typography variant="caption" sx={GI_FILTER_LABEL_SX}>{'A\u00f1o'}</Typography>
                <Select
                multiple
                displayEmpty
                value={flujoTableYearsFilter}
                onChange={(e) => handleFlujoTableYearsChange(e.target.value, flujoTableYearOptions)}
                renderValue={(selected) => {
                  const allSelected = flujoTableYearOptions.length > 0 && selected.length === flujoTableYearOptions.length;
                  return !selected.length || allSelected ? 'A\u00f1o: Todos' : ('A\u00f1o: ' + selected.length + ' seleccionados');
                }}
                MenuProps={{ PaperProps: { style: { maxHeight: 320 } } }}
                sx={GI_FILTER_SELECT_SX}
              >
                <MenuItem value="__ALL__">
                  <Checkbox checked={flujoTableYearOptions.length > 0 && flujoTableYearsFilter.length === flujoTableYearOptions.length} size="small" />
                  <ListItemText primary="Seleccionar todos" />
                </MenuItem>
                {flujoTableYearOptions.map((anio) => (
                  <MenuItem value={anio} key={anio}>
                    <Checkbox checked={flujoTableYearsFilter.includes(anio)} size="small" />
                    <ListItemText primary={anio} />
                  </MenuItem>
                ))}
              </Select>
              </FormControl>
            </Box>
            <Box>
              <FormControl size="small" fullWidth>
                <Typography variant="caption" sx={GI_FILTER_LABEL_SX}>Período académico</Typography>
                <Select
                multiple
                displayEmpty
                value={flujoTableAcademicPeriodsFilter}
                onChange={(e) => handleFlujoTableAcademicPeriodsChange(e.target.value, flujoTableAcademicPeriodOptions)}
                renderValue={(selected) => {
                  const allSelected = flujoTableAcademicPeriodOptions.length > 0 && selected.length === flujoTableAcademicPeriodOptions.length;
                  return !selected.length || allSelected
                    ? 'Período académico: Todos'
                    : `Período académico: ${selected.map((p) => (p === '1' ? 'I' : 'II')).join(', ')}`;
                }}
                MenuProps={{ PaperProps: { style: { maxHeight: 320 } } }}
                sx={GI_FILTER_SELECT_SX}
              >
                <MenuItem value="__ALL__">
                  <Checkbox checked={flujoTableAcademicPeriodOptions.length > 0 && flujoTableAcademicPeriodsFilter.length === flujoTableAcademicPeriodOptions.length} size="small" />
                  <ListItemText primary="Seleccionar todos" />
                </MenuItem>
                {flujoTableAcademicPeriodOptions.map((period) => (
                  <MenuItem value={period} key={period}>
                    <Checkbox checked={flujoTableAcademicPeriodsFilter.includes(period)} size="small" />
                    <ListItemText primary={period === '1' ? 'Periodo I' : 'Periodo II'} />
                  </MenuItem>
                ))}
              </Select>
              </FormControl>
            </Box>
          </Box>
          <Box sx={{ mb: 1.3 }}>
            <Box>
              <ToggleButtonGroup
                exclusive
                fullWidth
                value={flujoTableLevelFilter === 'todos' ? null : flujoTableLevelFilter}
                onChange={(_, nextValue) => setFlujoTableLevelFilter(nextValue || 'todos')}
                sx={GI_SEGMENTED_SX}
              >
                <ToggleButton
                  value="pregrado"
                  sx={{
                    borderTopLeftRadius: 999,
                    borderBottomLeftRadius: 999
                  }}
                >
                  Pregrado
                </ToggleButton>
                <ToggleButton
                  value="postgrado"
                  sx={{
                    borderTopRightRadius: 999,
                    borderBottomRightRadius: 999
                  }}
                >
                  Posgrado
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
          </Box>
        <Stack direction="row" spacing={0.8} useFlexGap flexWrap="wrap" sx={{ mb: 1.1 }}>
          <Chip
            size="small"
            label={flujoTableYearsFilter.length ? `Años: ${flujoTableYearsFilter.join(', ')}` : 'Años: Todos'}
            sx={{ bgcolor: '#eef2ff', color: '#3730a3', fontWeight: 700 }}
          />
          <Chip
            size="small"
            label={
              flujoTableAcademicPeriodsFilter.length
                ? `Periodos (tabla): ${flujoTableAcademicPeriodsFilter.map((p) => (p === '1' ? 'I' : 'II')).join(', ')}`
                : 'Periodos: Todos'
            }
            sx={{ bgcolor: '#fff7ed', color: '#9a3412', fontWeight: 700 }}
          />
          <Chip
            size="small"
            label={
              flujoTableLevelFilter === 'pregrado'
                ? 'Segmentación: Pregrado'
                : flujoTableLevelFilter === 'postgrado'
                  ? 'Segmentación: Posgrado'
                  : 'Segmentación: Todos'
            }
            sx={{ bgcolor: '#ecfeff', color: '#155e75', fontWeight: 700 }}
          />
        </Stack>

        <Grid container spacing={1.6}>
          <Grid item xs={12}>
            <TableContainer
              sx={{
                border: '1px solid #dbe6f5',
                borderRadius: 2.2,
                boxShadow: '0 10px 24px rgba(15,23,42,.05)',
                overflowX: 'auto',
                '&::-webkit-scrollbar': { width: 10, height: 10 },
                '&::-webkit-scrollbar-thumb': { backgroundColor: '#cbd5e1', borderRadius: 8 }
              }}
            >
              <Table
                size="small"
                sx={{
                  minWidth: 840,
                  tableLayout: 'fixed',
                  '& .MuiTableCell-root': { py: 1, borderColor: '#e6edf8' }
                }}
              >
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 900, fontSize: 12.5, width: '30%', bgcolor: '#eff6ff', color: '#1e3a8a', letterSpacing: 0.2, textTransform: 'uppercase' }}>PROGRAMA</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 900, fontSize: 12, width: '14%', bgcolor: '#eff6ff', color: '#1e3a8a', letterSpacing: 0.2, textTransform: 'uppercase' }}>INSCRITOS</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 900, fontSize: 12, width: '14%', bgcolor: '#eff6ff', color: '#1e3a8a', letterSpacing: 0.2, textTransform: 'uppercase' }}>ADMITIDOS</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 900, fontSize: 12, width: '14%', bgcolor: '#eff6ff', color: '#1e3a8a', letterSpacing: 0.2, textTransform: 'uppercase' }}>PRIMER CURSO</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 900, fontSize: 12, width: '14%', bgcolor: '#eff6ff', color: '#1e3a8a', letterSpacing: 0.2, textTransform: 'uppercase' }}>SELECTIVIDAD %</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 900, fontSize: 12, width: '14%', bgcolor: '#eff6ff', color: '#1e3a8a', letterSpacing: 0.2, textTransform: 'uppercase' }}>ABSORCIÁ"N %</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {flujoProgramMetrics.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} sx={{ color: '#64748b' }}>Sin datos para los filtros actuales.</TableCell>
                    </TableRow>
                  )}
                  {flujoProgramMetrics.map((item, index) => (
                    <TableRow
                      key={`tasas-${item.programa}`}
                      sx={{
                        bgcolor: index % 2 === 0 ? '#fbfdff' : '#ffffff',
                        '&:hover': { bgcolor: '#f1f5f9' }
                      }}
                    >
                      <TableCell sx={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase' }}>
                        {String(item.programa || '-').toLocaleUpperCase('es-CO')}
                      </TableCell>
                      <TableCell align="right" sx={{ fontSize: 11.5 }}>{formatNumber(item.inscritos)}</TableCell>
                      <TableCell align="right" sx={{ fontSize: 11.5 }}>{formatNumber(item.admitidos)}</TableCell>
                      <TableCell align="right" sx={{ fontSize: 11.5 }}>{formatNumber(item.primerCurso)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, fontSize: 11.5 }}>
                        {item.tasaSelectividad === null ? '-' : `${(item.tasaSelectividad * 100).toFixed(2)}%`}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, fontSize: 11.5 }}>
                        {item.tasaAbsorcion === null ? '-' : `${(item.tasaAbsorcion * 100).toFixed(2)}%`}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Grid>

        </Grid>
        </Box>
      </Paper>
    );
  };

  const renderFlujoAnnualIndependentCharts = () => {
  if (activeSection.key !== 'flujo') return null;
  const chartCards = [
    { key: 'inscritos', title: 'Inscritos por año', p1: 'inscritosP1', p2: 'inscritosP2', color: '#2f5fe3' },
    { key: 'admitidos', title: 'Admitidos por año', p1: 'admitidosP1', p2: 'admitidosP2', color: '#c81e1e' },
    { key: 'primer-curso', title: 'Primer curso por año', p1: 'primerCursoP1', p2: 'primerCursoP2', color: '#6b7280' }
  ];

  return (
    <Paper elevation={0} sx={{ mt: 1.6, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff', overflow: 'hidden' }}>
            <Box sx={{ px: 1.6, py: 1.2, background: 'linear-gradient(135deg, #0f2f57 0%, #1d4f8c 45%, #2d6bb6 100%)' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.2} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
          <Box>
            <Typography sx={{ fontWeight: 900, color: '#ffffff', fontSize: 16.2, letterSpacing: 0.2 }}>
              Histórico de admitidos, inscritos y primer curso
            </Typography>
            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.88)' }}>
              Gráficas independientes con filtros de programa y año.
            </Typography>
          </Box>
          <Button
            size="small"
            variant="outlined"
            onClick={() => {
              setFlujoChartProgramsFilter([]);
              setFlujoChartYearsFilter([]);
            }}
            sx={{
              ...GI_OUTLINE_ACTION_BTN_SX,
              width: { xs: '100%', md: 170 },
              borderColor: 'rgba(191,219,254,.95)',
              color: '#dbeafe',
              bgcolor: 'rgba(15,23,42,.18)',
              '&:hover': {
                borderColor: '#dbeafe',
                bgcolor: 'rgba(15,23,42,.3)'
              }
            }}
          >
            Restablecer filtros
          </Button>
        </Stack>
      </Box>

      <Box sx={{ p: 1.6 }}>

      <Box
        sx={{
          mb: 1.1,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
          gap: 1.4
        }}
      >
        <Box>
          <FormControl size="small" fullWidth>
            <Typography variant="caption" sx={GI_FILTER_LABEL_SX}>{'Programa acad\u00e9mico'}</Typography>
              <Select
                multiple
                displayEmpty
                value={flujoChartProgramsFilter}
                onChange={(e) => {
                  const list = typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value;
                  if (list.includes('__ALL__')) {
                    const allSelected = flujoChartProgramOptions.length > 0 && flujoChartProgramsFilter.length === flujoChartProgramOptions.length;
                    setFlujoChartProgramsFilter(allSelected ? [] : [...flujoChartProgramOptions]);
                    return;
                  }
                  const normalizedOptions = new Set(flujoChartProgramOptions.map((item) => normalizeProgramKey(item)));
                  setFlujoChartProgramsFilter(
                    list
                      .filter((item) => item !== '__ALL__')
                      .filter((item) => normalizedOptions.has(normalizeProgramKey(item)))
                  );
                }}
                renderValue={(selected) => {
                  const allSelected = flujoChartProgramOptions.length > 0 && selected.length === flujoChartProgramOptions.length;
                  return !selected.length || allSelected
                    ? 'Programa: Todos'
                    : `Programa: ${selected.length} seleccionados`;
                }}
                MenuProps={{ PaperProps: { style: { maxHeight: 340 } } }}
                sx={GI_FILTER_SELECT_SX}
              >
                <MenuItem value="__ALL__">
                  <Checkbox checked={flujoChartProgramOptions.length > 0 && flujoChartProgramsFilter.length === flujoChartProgramOptions.length} size="small" />
                  <ListItemText primary="Seleccionar todos" />
                </MenuItem>
                {flujoChartProgramOptions.map((program) => (
                  <MenuItem value={program} key={program}>
                    <Checkbox checked={flujoChartProgramsFilter.some((item) => normalizeProgramKey(item) === normalizeProgramKey(program))} size="small" />
                    <ListItemText primary={program} />
                  </MenuItem>
                ))}
              </Select>
          </FormControl>
        </Box>
        <Box>
          <FormControl size="small" fullWidth>
            <Typography variant="caption" sx={GI_FILTER_LABEL_SX}>{'A\u00f1o'}</Typography>
              <Select
                multiple
                displayEmpty
                value={flujoChartYearsFilter}
                onChange={(e) => {
                  const list = typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value;
                  if (list.includes('__ALL__')) {
                    const allSelected = flujoChartYearOptions.length > 0 && flujoChartYearsFilter.length === flujoChartYearOptions.length;
                    setFlujoChartYearsFilter(allSelected ? [] : [...flujoChartYearOptions]);
                    return;
                  }
                  setFlujoChartYearsFilter(list.map((item) => String(item)).filter((item) => item !== '__ALL__' && flujoChartYearOptions.includes(item)));
                }}
                renderValue={(selected) => {
                  const allSelected = flujoChartYearOptions.length > 0 && selected.length === flujoChartYearOptions.length;
                  return !selected.length || allSelected
                    ? 'A\u00f1o: Todos' : ('A\u00f1o: ' + selected.length + ' seleccionados');
                }}
                MenuProps={{ PaperProps: { style: { maxHeight: 340 } } }}
                sx={GI_FILTER_SELECT_SX}
              >
                <MenuItem value="__ALL__">
                  <Checkbox checked={flujoChartYearOptions.length > 0 && flujoChartYearsFilter.length === flujoChartYearOptions.length} size="small" />
                  <ListItemText primary="Seleccionar todos" />
                </MenuItem>
                {flujoChartYearOptions.map((year) => (
                  <MenuItem value={year} key={year}>
                    <Checkbox checked={flujoChartYearsFilter.includes(year)} size="small" />
                    <ListItemText primary={year} />
                  </MenuItem>
                ))}
              </Select>
          </FormControl>
        </Box>
      </Box>

      <Grid container spacing={1.6} sx={{ mt: 0.3 }}>
        {chartCards.map((chart) => {
          const chartSeries = flujoAnnualComparisonData.flatMap((row) => ([
            { periodLabel: `${row.anio}-1`, valor: normalizeNumber(row[chart.p1]) },
            { periodLabel: `${row.anio}-2`, valor: normalizeNumber(row[chart.p2]) }
          ]));
          const isYearFiltered = flujoChartYearOptions.length > 0
            && flujoChartYearsFilter.length > 0
            && flujoChartYearsFilter.length < flujoChartYearOptions.length;
          return (
            <Grid item xs={12} key={chart.key}>
              <Paper elevation={0} sx={{ p: 1.3, borderRadius: 2.2, border: '1px solid #edf2fb', bgcolor: '#fbfdff' }}>
                <Typography sx={{ fontWeight: 800, color: '#1f2937', fontSize: 13.2, mb: 0.7 }}>{chart.title}</Typography>
                {chartSeries.length === 0 ? (
                  <Typography variant="body2" sx={{ color: '#64748b', py: 2 }}>
                    Sin datos para los filtros gráficos actuales.
                  </Typography>
                ) : (
                  renderSimpleBars(chartSeries, 'valor', chart.color, { compact: true, center: isYearFiltered })
                )}
              </Paper>
            </Grid>
          );
        })}
      </Grid>
      </Box>
    </Paper>
  );
};
const renderCategoryBars = (items = [], options = {}) => {
    const {
      color = '#2563eb',
      titleMap = null,
      maxItems = 8,
      minBarWidth = 60,
      baseMinWidth = 420,
      height = 240,
      palette = [],
      labelSize = 11,
      valueSize = 13,
      smartOutsideLabels = false,
      outsideLabelColor = '#0f172a',
      insideLabelMinHeight = 26,
      forceInsideLabelColor = null
    } = options;
    const rows = (items || []).slice(0, maxItems);
    const max = Math.max(...rows.map((x) => normalizeNumber(x.total)), 0);
    const getBarLabelColor = (barHex) => {
      const hex = String(barHex || '').replace('#', '');
      if (hex.length !== 6) return '#ffffff';
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const luminance = (0.299 * r) + (0.587 * g) + (0.114 * b);
      return luminance > 185 ? '#1d4ed8' : '#ffffff';
    };
    if (!rows.length) {
      return <Typography variant="body2" sx={{ color: '#64748b', py: 2 }}>Sin datos para esta seccion.</Typography>;
    }
    return (
      <Box sx={{ overflowX: 'auto' }}>
        <Box sx={{ minWidth: Math.max(baseMinWidth, rows.length * (minBarWidth + 14)), width: 'fit-content', mx: 'auto', px: 0.5 }}>
          <Box sx={{ height, display: 'grid', gridTemplateColumns: `repeat(${rows.length}, ${minBarWidth}px)`, columnGap: '14px', alignItems: 'end', borderLeft: '1px solid #cbd5e1', borderBottom: '1px solid #cbd5e1', px: 1, pt: smartOutsideLabels ? 2.5 : 0, overflow: 'visible' }}>
            {rows.map((item) => {
              const value = normalizeNumber(item.total);
              const barHeight = max > 0 ? Math.max(6, (value / max) * (height - (smartOutsideLabels ? 56 : 40))) : 0;
              const label = titleMap?.[item.label] || item.label;
              const barColor = palette.length ? palette[rows.indexOf(item) % palette.length] : color;
              const showInside = barHeight > insideLabelMinHeight;
              return (
                <Box key={`${label}-${value}`} sx={{ textAlign: 'center' }}>
                  <Box sx={{ position: 'relative', height: barHeight, borderRadius: '10px 10px 0 0', bgcolor: barColor, display: 'flex', alignItems: 'center', justifyContent: 'center', px: 0.5 }}>
                    {showInside && (
                      <Typography sx={{ color: forceInsideLabelColor || getBarLabelColor(barColor), fontWeight: 900, fontSize: { xs: valueSize - 1, md: valueSize }, lineHeight: 1 }}>
                        {formatNumber(value)}
                      </Typography>
                    )}
                    {!showInside && smartOutsideLabels && (
                      <Typography
                        sx={{
                          position: 'absolute',
                          top: -18,
                          left: '50%',
                          transform: 'translateX(-50%)',
                          color: outsideLabelColor,
                          fontWeight: 900,
                          fontSize: { xs: valueSize - 1, md: valueSize },
                          lineHeight: 1,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {formatNumber(value)}
                      </Typography>
                    )}
                  </Box>
                </Box>
              );
            })}
          </Box>
          <Box sx={{ mt: 0.7, display: 'grid', gridTemplateColumns: `repeat(${rows.length}, ${minBarWidth}px)`, columnGap: '14px', px: 1 }}>
            {rows.map((item) => {
              const label = titleMap?.[item.label] || item.label;
              return (
                <Typography
                  key={`lbl-${label}`}
                  variant="caption"
                  sx={{
                    textAlign: 'center',
                    fontWeight: 800,
                    color: '#334155',
                    lineHeight: 1.1,
                    fontSize: { xs: labelSize - 1, md: labelSize },
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}
                  title={label}
                >
                  {label}
                </Typography>
              );
            })}
          </Box>
        </Box>
      </Box>
    );
  };

  const exportCaracterizacionSummary = ({ title, rows = [], total = 0 }) => {
    const normalizedRows = (rows || []).map((row) => {
      const value = normalizeNumber(row.total ?? row.value);
      return {
        categoria: row.label || 'SIN INFORMACION',
        registros: value,
        porcentaje: total > 0 ? value / total : 0
      };
    });
    const safeName = String(title || 'grafico')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .toLowerCase();
    downloadStyledExcel({
      filename: `resumen_caracterizacion_${safeName}_${new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: 'Resumen',
      title: `${title} | Caracterizacion estudiantil`,
      columns: [
        { key: 'categoria', label: 'Categoria', width: 34 },
        { key: 'registros', label: 'Registros', type: 'number', align: 'right', width: 16 },
        { key: 'porcentaje', label: 'Porcentaje', type: 'percent', align: 'right', width: 16 }
      ],
      rows: normalizedRows,
      totalRow: {
        categoria: 'TOTAL DE REFERENCIA',
        registros: total,
        porcentaje: total > 0 ? 1 : 0
      }
    });
  };

  const exportCaracterizacionRecords = async ({ dimension, title }) => {
    const exportKey = `${dimension}:${title}`;
    try {
      setCaracterizacionExporting(exportKey);
      const programasCatalog = caracterizacionCatalogs.programas || [];
      const allProgramasSelected = activeStatsFilters.programas.length === 0
        || (programasCatalog.length > 0 && activeStatsFilters.programas.length === programasCatalog.length);
      const response = await gestionInformacionService.exportCaracterizacionRecords({
        dimension,
        programas: allProgramasSelected ? '' : activeStatsFilters.programas.join(','),
        anios: activeStatsFilters.anios.join(','),
        periodos: activeStatsFilters.periodos.join(',')
      });
      const contentDisposition = response.headers?.['content-disposition'] || '';
      const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
      const filename = filenameMatch?.[1] || `evidencia_caracterizacion_${dimension}.xlsx`;
      const blobUrl = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
      enqueueSnackbar('Evidencia exportada con los registros completos', { variant: 'success' });
    } catch (error) {
      let message = 'No fue posible exportar los registros completos';
      const errorBlob = error?.response?.data;
      if (errorBlob instanceof Blob) {
        try {
          const payload = JSON.parse(await errorBlob.text());
          message = payload?.message || message;
        } catch (_) {
          // Mantiene el mensaje general cuando la respuesta no es JSON.
        }
      } else {
        message = error?.response?.data?.message || message;
      }
      enqueueSnackbar(message, { variant: 'error' });
    } finally {
      setCaracterizacionExporting('');
    }
  };

  const renderCaracterizacionExportMenu = ({ title, dimension, rows = [], total = 0 }) => {
    const exportKey = `${dimension}:${title}`;
    return (
      <CaracterizacionExportMenu
        disabled={!rows.length}
        loading={caracterizacionExporting === exportKey}
        onExportSummary={() => exportCaracterizacionSummary({ title, rows, total })}
        onExportRecords={() => exportCaracterizacionRecords({ dimension, title })}
      />
    );
  };

  const renderInsightRows = (items = [], options = {}) => {
    const {
      total = 0,
      colorPalette = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#0ea5e9', '#64748b'],
      selectedKey = '',
      onSelect = () => {},
      compactLabel = (label) => label,
      getColor = null,
      exportActions = null,
      title = 'INFORMACION GENERAL'
    } = options;
    return (
      <Paper elevation={0} sx={{ p: 1.4, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff' }}>
        {title ? (
          <Box sx={{ px: 1.2, py: 0.65, borderRadius: 2, bgcolor: '#1d4ed8', mb: 1.2, minHeight: 38, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
            <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: 12, letterSpacing: '.06em' }}>{title}</Typography>
            {exportActions}
          </Box>
        ) : null}
        <Stack spacing={1}>
          {items.map((item, index) => {
            const color = typeof getColor === 'function'
              ? getColor(item.label, index)
              : colorPalette[index % colorPalette.length];
            const isSelected = selectedKey === item.label;
            const pct = total > 0 ? (normalizeNumber(item.total) / total) * 100 : 0;
            return (
              <Paper
                key={`row-${item.label}`}
                elevation={0}
                onClick={() => onSelect(isSelected ? '' : item.label)}
                sx={{
                  p: 1.15,
                  borderRadius: 2.5,
                  border: `1px solid ${isSelected ? color : '#e2e8f0'}`,
                  boxShadow: isSelected ? `0 10px 24px -16px ${color}` : '0 2px 10px rgba(15,23,42,0.03)',
                  cursor: 'pointer',
                  transition: 'all .2s ease',
                  background: isSelected ? `linear-gradient(180deg, ${color}10, #ffffff)` : 'linear-gradient(180deg,#ffffff,#fbfdff)',
                  '&:hover': { borderColor: color, transform: 'translateX(2px)', boxShadow: `0 12px 24px -18px ${color}` }
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                    <Box sx={{ minWidth: 24, height: 24, px: 0.8, borderRadius: 1.3, bgcolor: color, color: '#fff', display: 'grid', placeItems: 'center' }}>
                      <Typography sx={{ fontWeight: 900, fontSize: 11 }}>{index + 1}</Typography>
                    </Box>
                    <Typography sx={{ fontWeight: 800, color: '#0f172a', fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={item.label}>
                      {compactLabel(item.label)}
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={0.8} alignItems="center">
                    <Typography sx={{ fontWeight: 900, color: '#1d4ed8', fontSize: { xs: 18, md: 22 }, lineHeight: 1 }}>
                      {formatNumber(item.total)}
                    </Typography>
                    <Chip
                      size="small"
                      label={`${pct.toFixed(2)}%`}
                      sx={{
                        bgcolor: isSelected ? `${color}16` : '#eff6ff',
                        color: isSelected ? color : '#1d4ed8',
                        fontWeight: 900,
                        fontSize: 11,
                        border: `1px solid ${isSelected ? `${color}40` : '#dbeafe'}`
                      }}
                    />
                  </Stack>
                </Stack>
                <Box
                  sx={{
                    mt: 0.9,
                    height: 8,
                    borderRadius: 999,
                    bgcolor: '#eef2ff',
                    overflow: 'hidden',
                    border: '1px solid #e2e8f0',
                    position: 'relative'
                  }}
                >
                  <Box
                    sx={{
                      width: `${Math.max(4, pct)}%`,
                      height: '100%',
                      background: `linear-gradient(90deg, ${color}, ${color}CC)`,
                      boxShadow: `0 0 12px ${color}55`,
                      borderRadius: 999,
                      transition: 'width .35s ease'
                    }}
                  />
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(180deg, rgba(255,255,255,0.35), rgba(255,255,255,0))',
                      pointerEvents: 'none'
                    }}
                  />
                </Box>
              </Paper>
            );
          })}
        </Stack>
      </Paper>
    );
  };

  const renderCaracterizacionDashboard = (series) => {
    const data = caracterizacionPanel || {};
    const hasRequiredCaracterizacionFilters =
      (activeStatsFilters.anios || []).length === 1
      && (activeStatsFilters.periodos || []).length === 1;
    const victimasDistribucion = data.victimas?.distribucion || [];
    const victimasGenero = data.victimas?.genero || [];
    const victimasEstratos = [...(data.victimas?.estratos || [])].sort((a, b) => {
      const numericA = Number(a.label);
      const numericB = Number(b.label);
      if (Number.isFinite(numericA) && Number.isFinite(numericB)) return numericA - numericB;
      return String(a.label || '').localeCompare(String(b.label || ''), 'es');
    });
    const victimasMunicipios = data.victimas?.municipiosResidencia || [];
    const afroGenero = data.afrodescendientes?.genero || [];
    const generoGeneral = data.generoGeneral?.distribucion || [];
    const estratosDistribucion = [...(data.estratos?.distribucion || [])].sort((a, b) => {
      const numericA = Number(a.label);
      const numericB = Number(b.label);
      if (Number.isFinite(numericA) && Number.isFinite(numericB)) return numericA - numericB;
      return String(a.label || '').localeCompare(String(b.label || ''), 'es');
    });
    const gruposEtnicos = data.gruposEtnicos?.distribucion || [];
    const totalRegistros = normalizeNumber(data.totalRegistros);
    const victimasPct = totalRegistros > 0 ? ((normalizeNumber(data.victimas?.total) / totalRegistros) * 100) : 0;
    const afroPct = totalRegistros > 0 ? ((normalizeNumber(data.afrodescendientes?.total) / totalRegistros) * 100) : 0;
    const afroTotal = normalizeNumber(data.afrodescendientes?.total);
    const noAfroTotal = Math.max(0, totalRegistros - afroTotal);
    const getPct = (value, total) => (total > 0 ? (normalizeNumber(value) / total) * 100 : 0);
    const estratoPalette = ['#ef4444', '#f59e0b', '#facc15', '#10b981', '#6366f1', '#1d4ed8', '#64748b', '#0ea5e9'];
    const etnicoPalette = ['#3b82f6', '#10b981', '#8b5cf6', '#f97316', '#ec4899', '#14b8a6', '#64748b', '#f43f5e', '#6366f1', '#84cc16'];
    const normalizeCategoryKey = (label) => String(label || '').trim().toLocaleUpperCase('es-CO');
    const etnicoColorByLabel = new Map(
      gruposEtnicos.map((item, index) => [
        normalizeCategoryKey(item.label),
        etnicoPalette[index % etnicoPalette.length]
      ])
    );
    const getEtnicoColor = (label, index = 0) => (
      etnicoColorByLabel.get(normalizeCategoryKey(label))
      || etnicoPalette[index % etnicoPalette.length]
    );
    const genderSeriesPalette = ['#2563eb', '#be185d', '#7c3aed'];
    const estratosChartData = caracterizacionUi.estrato ? estratosDistribucion.filter((x) => x.label === caracterizacionUi.estrato) : estratosDistribucion;
    const gruposEtnicosTotal = gruposEtnicos.reduce((acc, item) => acc + normalizeNumber(item.total), 0);
    const gruposSoloEtnicos = gruposEtnicos.filter((x) => {
      const token = String(x.label || '').toUpperCase();
      return !token.includes('NO APLICA') && !token.includes('SIN INFORMACION') && !token.includes('SIN INFORMACIÓN');
    });
    const gruposSoloEtnicosTotal = gruposSoloEtnicos.reduce((acc, item) => acc + normalizeNumber(item.total), 0);
    const gruposSoloEtnicosPct = totalRegistros > 0 ? (gruposSoloEtnicosTotal / totalRegistros) * 100 : 0;
    const genderIconFor = (label) => {
      const t = String(label || '').toUpperCase();
      if (t.includes('MASC')) return <MaleIcon sx={{ fontSize: 30 }} />;
      if (t.includes('FEM')) return <FemaleIcon sx={{ fontSize: 30 }} />;
      return <TransgenderIcon sx={{ fontSize: 30 }} />;
    };
    const sectionHeader = (icon, title, colorA, colorB, actions = null) => (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 2.2, pb: 1.6, borderBottom: '2px solid #eef2ff' }}>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 3,
              display: 'grid',
              placeItems: 'center',
              color: '#fff',
              background: `linear-gradient(135deg, ${colorA}, ${colorB})`,
              boxShadow: `0 12px 22px -14px ${colorA}`,
              flexShrink: 0,
              '& .MuiSvgIcon-root': { fontSize: 30 }
            }}
          >
            {icon}
          </Box>
          <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: { xs: 22, md: 28 }, lineHeight: 1.1 }}>{title}</Typography>
        </Stack>
        {actions}
      </Box>
    );
    const victimasTotal = normalizeNumber(data.victimas?.total);
    const victimSiData = victimasDistribucion.find((x) => String(x.label || '').trim().toUpperCase() === 'SI');
    const victimasSi = normalizeNumber(victimSiData?.total);
    const victimasResto = Math.max(0, totalRegistros - victimasSi);
    const makeDonutGradient = (segments) => {
      const total = segments.reduce((acc, s) => acc + normalizeNumber(s.value), 0);
      if (!total) return 'conic-gradient(#e2e8f0 0 100%)';
      let start = 0;
      const parts = segments.map((seg) => {
        const pct = (normalizeNumber(seg.value) / total) * 100;
        const end = start + pct;
        const part = `${seg.color} ${start}% ${end}%`;
        start = end;
        return part;
      });
      return `conic-gradient(${parts.join(', ')})`;
    };
    const renderDonutPanel = ({ title, subtitle, total, segments, accent = '#ef4444', centerValue = null, headerValue = null, exportActions = null }) => (
      <Paper elevation={0} sx={{ p: 1.4, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff', height: '100%' }}>
        <Box sx={{ px: 1.2, py: 0.9, borderRadius: 2, bgcolor: '#1d4ed8', mb: 1.2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: 12, letterSpacing: '.06em' }}>{title}</Typography>
          <Stack direction="row" spacing={0.7} alignItems="center">
            <Chip size="small" label={formatNumber(headerValue ?? total)} sx={{ bgcolor: 'rgba(255,255,255,.16)', color: '#fff', fontWeight: 900 }} />
            {exportActions}
          </Stack>
        </Box>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '180px minmax(280px, 440px)' },
            gap: 1.4,
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 220
          }}
        >
          <Box sx={{ display: 'grid', placeItems: 'center', py: 0.6, alignSelf: 'center', justifySelf: 'center' }}>
            <Box sx={{ position: 'relative', width: 170, height: 170 }}>
              <Box
                sx={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  background: makeDonutGradient(segments)
                }}
              />
              <Box
                sx={{
                  position: 'absolute',
                  inset: 20,
                  borderRadius: '50%',
                  bgcolor: '#fff',
                  boxShadow: 'inset 0 0 0 1px #e2e8f0',
                  display: 'grid',
                  placeItems: 'center',
                  textAlign: 'center',
                  px: 1
                }}
              >
                <Box>
                  <Typography sx={{ color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em' }}>
                    {subtitle}
                  </Typography>
                  <Typography sx={{ color: accent, fontWeight: 900, fontSize: 24, lineHeight: 1.05 }}>
                    {formatNumber(centerValue ?? total)}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
          <Stack spacing={1} sx={{ alignSelf: 'center', width: '100%' }}>
            {segments.map((seg) => {
              const pct = getPct(seg.value, total);
              return (
                <Paper key={`${title}-${seg.label}`} elevation={0} sx={{ p: 1, borderRadius: 2, border: '1px solid #e2e8f0', bgcolor: '#fff' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                    <Stack direction="row" spacing={0.8} alignItems="center" sx={{ minWidth: 0 }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: 99, bgcolor: seg.color, flexShrink: 0 }} />
                      <Typography sx={{ fontWeight: 800, color: '#0f172a', fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {seg.label}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={0.8} alignItems="center">
                      <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 17, lineHeight: 1 }}>
                        {formatNumber(seg.value)}
                      </Typography>
                      <Chip
                        size="small"
                        label={`${pct.toFixed(2)}%`}
                        sx={{
                          bgcolor: `${seg.color}18`,
                          color: '#0f172a',
                          border: `1px solid ${seg.color}55`,
                          fontWeight: 900,
                          fontSize: 12,
                          height: 26,
                          boxShadow: 'inset 0 1px 0 rgba(255,255,255,.6)'
                        }}
                      />
                    </Stack>
                  </Stack>
                  <Box sx={{ mt: 0.8, height: 6, borderRadius: 999, bgcolor: '#eef2ff', overflow: 'hidden' }}>
                    <Box sx={{ width: `${Math.max(2, pct)}%`, height: '100%', bgcolor: seg.color }} />
                  </Box>
                </Paper>
              );
            })}
          </Stack>
        </Box>
      </Paper>
    );
    const caracterizacionYearOptions = [...(caracterizacionCatalogs.anios || [])].map(String).sort((a, b) => Number(b) - Number(a));
    const selectedCaracterizacionYear = (activeStatsFilters.anios || []).length === 1
      ? String(activeStatsFilters.anios[0])
      : '';
    const selectedCaracterizacionPeriod = (activeStatsFilters.periodos || []).length === 1
      ? String(activeStatsFilters.periodos[0])
      : '';
    const caracterizacionPeriodOptions = (caracterizacionCatalogs.periodos || [])
      .map((item) => item.label || item)
      .filter((label) => selectedCaracterizacionYear && String(label).startsWith(`${selectedCaracterizacionYear}-`))
      .map((label) => {
        const [year, slot] = String(label).split('-');
        return {
          value: label,
          label: slot === '2'
            ? `${year} IIP · Segundo período`
            : `${year} IP · Primer período`
        };
      });
    const caracterizacionProgramOptions = caracterizacionCatalogs.programas || [];
    const isCaracterizacionProgramsNone = (activeStatsFilters.programas || []).includes('__NONE__');
    const selectedCaracterizacionPrograms = isCaracterizacionProgramsNone
      ? ['__NONE__']
      : (activeStatsFilters.programas || []).filter((item) =>
          caracterizacionProgramOptions.some((option) => normalizeProgramKey(option) === normalizeProgramKey(item))
        );
    const handleCaracterizacionYearChange = (nextValues) => {
      const nextYear = String(nextValues?.[0] || '');
      setSectionFilterMode('caracterizacion', 'manual');
      setStatsFiltersBySection((prev) => ({
        ...prev,
        caracterizacion: {
          ...(prev.caracterizacion || initialStatsFilters),
          anios: nextYear ? [nextYear] : [],
          periodos: []
        }
      }));
    };
    const handleCaracterizacionPeriodChange = (nextValues) => {
      const nextPeriod = String(nextValues?.[0] || '');
      const periodYear = nextPeriod ? nextPeriod.split('-')[0] : selectedCaracterizacionYear;
      setSectionFilterMode('caracterizacion', 'manual');
      setStatsFiltersBySection((prev) => ({
        ...prev,
        caracterizacion: {
          ...(prev.caracterizacion || initialStatsFilters),
          anios: periodYear ? [periodYear] : [],
          periodos: nextPeriod ? [nextPeriod] : []
        }
      }));
    };
    const activeCaracterizacionFilterCount = [
      Boolean(selectedCaracterizacionYear),
      Boolean(selectedCaracterizacionPeriod),
      selectedCaracterizacionPrograms.length > 0 && selectedCaracterizacionPrograms.length < caracterizacionProgramOptions.length
    ].filter(Boolean).length;
    const kpiItems = [
      {
        icon: <PeopleIcon />,
        label: 'Registros de caracterización',
        value: totalRegistros,
        color: '#2563eb',
        gradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)'
      },
      {
        icon: <SecurityIcon />,
        label: 'Víctimas del conflicto',
        value: data.victimas?.total || 0,
        badge: `${victimasPct.toFixed(2)}%`,
        color: '#dc2626',
        gradient: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)'
      },
      {
        icon: <Diversity3Icon />,
        label: 'Afrodescendientes',
        value: data.afrodescendientes?.total || 0,
        badge: `${afroPct.toFixed(2)}%`,
        color: '#0f766e',
        gradient: 'linear-gradient(135deg, #14b8a6 0%, #0f766e 100%)'
      },
      {
        icon: <GroupsIcon />,
        label: 'Pertenencia étnica',
        value: gruposSoloEtnicosTotal,
        badge: `${gruposSoloEtnicosPct.toFixed(2)}%`,
        color: '#7c3aed',
        gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)'
      }
    ];
    return (
      <Stack spacing={2.2}>
        <Paper
          component="header"
          elevation={0}
          sx={{
            p: { xs: 2, md: 2.8 },
            borderRadius: 3,
            border: '1px solid #dbe6f5',
            bgcolor: '#ffffff',
            overflow: 'hidden',
            position: 'relative'
          }}
        >
          <Box sx={{ position: 'absolute', inset: '0 0 0 auto', width: { xs: 8, md: '32%' }, bgcolor: '#f5f8ff', borderLeft: '1px solid #edf2f9' }} />
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            alignItems={{ xs: 'flex-start', md: 'center' }}
            justifyContent="space-between"
            sx={{ position: 'relative' }}
          >
            <Stack direction="row" spacing={1.8} alignItems="center">
              <Box sx={{ width: 52, height: 52, borderRadius: 2.5, display: 'grid', placeItems: 'center', bgcolor: '#eef4ff', color: '#3155a6', border: '1px solid #d7e3fb' }}>
                <AssessmentIcon sx={{ fontSize: 28 }} />
              </Box>
              <Box>
                <Typography sx={{ color: '#3155a6', fontSize: 11.5, fontWeight: 900, letterSpacing: '.11em', textTransform: 'uppercase' }}>
                  Poblacional · Caracterización
                </Typography>
                <Typography component="h1" sx={{ color: '#10233f', fontWeight: 900, fontSize: { xs: 24, md: 31 }, lineHeight: 1.15, mt: 0.35 }}>
                  Caracterización estudiantil
                </Typography>
                <Typography sx={{ color: '#64748b', fontSize: 13.5, mt: 0.55 }}>
                  Perfil sociodemográfico y condiciones de la población estudiantil de UNICESMAG.
                </Typography>
              </Box>
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ width: { xs: '100%', md: 'auto' } }}>
              <Chip
                label={caracterizacionCatalogsLoading ? 'Cargando filtros...' : `${(caracterizacionCatalogs.periodos || []).length} períodos disponibles`}
                sx={{ bgcolor: '#eef4ff', color: '#3155a6', border: '1px solid #d7e3fb', fontWeight: 800 }}
              />
              <Button
                variant="outlined"
                startIcon={<ArrowBackRoundedIcon />}
                onClick={() => setPoblacionalPanel('hub')}
                sx={{ borderColor: '#cbd8ea', color: '#334155', bgcolor: '#fff', fontWeight: 800, textTransform: 'none', borderRadius: 2 }}
              >
                Volver a dashboards
              </Button>
            </Stack>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={{ p: { xs: 1.6, md: 2 }, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#f8fafc' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" spacing={1} sx={{ mb: 1.5 }}>
            <Box>
              <Typography sx={{ color: '#10233f', fontWeight: 900, fontSize: 16 }}>Filtros de consulta</Typography>
              <Typography sx={{ color: '#64748b', fontSize: 12.5 }}>Los indicadores y gráficos se actualizan con la selección.</Typography>
            </Box>
            {activeCaracterizacionFilterCount > 0 && (
              <Chip size="small" label={`${activeCaracterizacionFilterCount} filtro${activeCaracterizacionFilterCount > 1 ? 's' : ''} activo${activeCaracterizacionFilterCount > 1 ? 's' : ''}`} sx={{ bgcolor: '#e8eefb', color: '#3155a6', fontWeight: 800 }} />
            )}
          </Stack>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(150px, .55fr) minmax(190px, .7fr) minmax(300px, 1.6fr) auto' }, gap: 1.4, alignItems: 'end' }}>
            <DocFilterPanel
              label="AÑO"
              placeholder="Buscar año..."
              options={caracterizacionYearOptions}
              value={selectedCaracterizacionYear ? [selectedCaracterizacionYear] : []}
              onChange={handleCaracterizacionYearChange}
              accentColor="#3155a6"
              disabled={caracterizacionCatalogsLoading}
              single
            />
            <DocFilterPanel
              label="PERÍODO ACADÉMICO"
              placeholder="Buscar período..."
              options={caracterizacionPeriodOptions}
              value={selectedCaracterizacionPeriod ? [selectedCaracterizacionPeriod] : []}
              onChange={handleCaracterizacionPeriodChange}
              accentColor="#3155a6"
              disabled={!selectedCaracterizacionYear}
              single
            />
            <DocFilterPanel
              label="PROGRAMA ACADÉMICO"
              placeholder="Buscar programa..."
              options={caracterizacionProgramOptions}
              value={selectedCaracterizacionPrograms}
              onChange={(nextValues) => {
                caracterizacionProgramsTouchedRef.current = true;
                handleMultiFilterChange('programas', nextValues);
              }}
              accentColor="#3155a6"
              disabled={caracterizacionCatalogsLoading}
            />
            <Button
              variant="outlined"
              startIcon={<RestartAltRoundedIcon />}
              onClick={resetActiveStatsFilters}
              disabled={activeCaracterizacionFilterCount === 0}
              sx={{ height: 46, px: 2, borderRadius: 2, borderColor: '#cbd8ea', color: '#475569', bgcolor: '#fff', fontWeight: 800, textTransform: 'none', whiteSpace: 'nowrap' }}
            >
              Restablecer
            </Button>
          </Box>
        </Paper>

        {!hasRequiredCaracterizacionFilters ? (
          <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, borderRadius: 3, border: '1px dashed #9fb5d9', bgcolor: '#f8fbff', textAlign: 'center' }}>
            <AssessmentIcon sx={{ color: '#3155a6', fontSize: 34, mb: 1 }} />
            <Typography sx={{ color: '#10233f', fontWeight: 900, fontSize: 17 }}>Selecciona un año y un período académico</Typography>
            <Typography sx={{ color: '#64748b', fontSize: 13, mt: 0.5 }}>Los datos y gráficos se cargarán cuando estén definidos estos dos filtros.</Typography>
          </Paper>
        ) : caracterizacionPanelLoading ? (
          <Paper elevation={0} sx={{ p: 4, borderRadius: 3, border: '1px solid #dbe6f5', textAlign: 'center' }}>
            <CircularProgress size={30} sx={{ color: '#3155a6', mb: 1.2 }} />
            <Typography sx={{ color: '#475569', fontWeight: 700 }}>Cargando caracterización seleccionada...</Typography>
          </Paper>
        ) : !caracterizacionPanel ? (
          <Alert severity="warning" sx={{ borderRadius: 3 }}>No fue posible cargar los datos para la selección actual.</Alert>
        ) : (
          <>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.6, md: 2.2 },
            borderRadius: 3,
            border: '1px solid #dbe6f5',
            bgcolor: '#ffffff'
          }}
        >
          <Box sx={{ mb: 1.8 }}>
            <Typography sx={{ color: '#10233f', fontWeight: 900, fontSize: 17 }}>Resumen de la selección</Typography>
          </Box>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, minmax(0, 1fr))',
                lg: 'repeat(4, minmax(0, 1fr))'
              },
              gap: 1.4,
              width: '100%'
            }}
          >
            {kpiItems.map((item) => (
              <Box key={item.label}>
                <Card
                  sx={{
                    borderRadius: 3,
                    height: '100%',
                    minHeight: 96,
                    color: '#ffffff',
                    background: item.gradient,
                    border: '1px solid rgba(255,255,255,.18)',
                    boxShadow: `0 10px 20px -10px ${item.color}88`,
                    overflow: 'hidden',
                    transition: 'transform .2s ease, box-shadow .2s ease, filter .2s ease',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: `0 16px 28px -12px ${item.color}aa`,
                      filter: 'saturate(1.08)',
                      '& .caracterizacion-kpi-icon': { transform: 'scale(1.08)' }
                    }
                  }}
                >
                  <CardContent sx={{ p: 1.7, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', '&:last-child': { pb: 1.7 } }}>
                    <Stack direction="row" spacing={1.1} alignItems="center" justifyContent="space-between">
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ color: 'rgba(255,255,255,.88)', fontWeight: 900, fontSize: 10.5, lineHeight: 1.2, textTransform: 'uppercase', letterSpacing: '.045em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.label}
                        </Typography>
                        <Stack direction="row" spacing={0.8} alignItems="center" sx={{ mt: 0.45 }}>
                          <Typography sx={{ color: '#ffffff', fontSize: { xs: 24, md: 27 }, fontWeight: 950, lineHeight: 1 }}>
                            {formatNumber(item.value)}
                          </Typography>
                          {item.badge && (
                            <Box sx={{ px: 0.75, py: 0.2, borderRadius: 99, bgcolor: 'rgba(255,255,255,.2)', color: '#fff', fontSize: 10.5, fontWeight: 900 }}>
                              {item.badge}
                            </Box>
                          )}
                        </Stack>
                      </Box>
                      <Box className="caracterizacion-kpi-icon" sx={{ width: 48, height: 48, borderRadius: 2.3, display: 'grid', placeItems: 'center', bgcolor: 'rgba(255,255,255,.18)', color: '#ffffff', border: '1px solid rgba(255,255,255,.16)', flexShrink: 0, transition: 'transform .2s ease', '& .MuiSvgIcon-root': { fontSize: 27 } }}>
                        {item.icon}
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>
              </Box>
            ))}
          </Box>
        </Paper>

        <Paper elevation={0} sx={{ p: { xs: 1.6, md: 2.2 }, borderRadius: 4, border: '1px solid #dbe6f5' }}>
          {sectionHeader(
            <PeopleIcon />,
            'Distribucion general por genero',
            '#f59e0b',
            '#d97706',
            renderCaracterizacionExportMenu({ title: 'Distribucion general por genero', dimension: 'genero', rows: generoGeneral, total: totalRegistros })
          )}
          <Box
            sx={{
              ...GI_DASHBOARD_AUTO_GRID_SX,
              gap: 1.8
            }}
          >
            {generoGeneral.filter((item) => normalizeNumber(item.total) > 0).slice(0, 6).map((item, index) => {
              const styles = [
                { border: '#3b82f6', bg: '#eff6ff', fg: '#1e40af', chip: '#2563eb', glow: '#3b82f633' },
                { border: '#ec4899', bg: '#fdf2f8', fg: '#9d174d', chip: '#be185d', glow: '#ec489933' },
                { border: '#8b5cf6', bg: '#f5f3ff', fg: '#6d28d9', chip: '#7c3aed', glow: '#8b5cf633' }
              ];
              const s = styles[index % styles.length];
              const pct = getPct(item.total, totalRegistros);
              return (
                <Box key={`gen-top-${item.label}`}>
                  <Card
                    sx={{
                      position: 'relative',
                      borderRadius: 3,
                      border: '1px solid #dbe6f5',
                      borderTop: `4px solid ${s.border}`,
                      background: `linear-gradient(145deg, #ffffff 20%, ${s.bg} 100%)`,
                      boxShadow: `0 10px 24px -18px ${s.chip}`,
                      height: '100%',
                      overflow: 'hidden',
                      transition: 'transform .2s ease, box-shadow .2s ease',
                      '&:hover': {
                        transform: 'translateY(-4px)',
                        boxShadow: `0 18px 32px -18px ${s.chip}`,
                        '& .genero-card-icon': { transform: 'scale(1.08)' }
                      }
                    }}
                  >
                    <CardContent sx={{ p: { xs: 1.7, md: 2 }, '&:last-child': { pb: { xs: 1.7, md: 2 } } }}>
                      <Stack direction="row" spacing={1.1} alignItems="center" justifyContent="space-between">
                        <Stack direction="row" spacing={1.1} alignItems="center" sx={{ minWidth: 0 }}>
                        <Box className="genero-card-icon" sx={{ color: '#fff', display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: 2.2, bgcolor: s.chip, boxShadow: `0 8px 18px ${s.glow}`, flexShrink: 0, transition: 'transform .2s ease', '& .MuiSvgIcon-root': { fontSize: 28 } }}>
                          {genderIconFor(item.label)}
                        </Box>
                        <Typography variant="caption" sx={{ color: s.fg, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.055em', fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.label}
                        </Typography>
                        </Stack>
                      </Stack>
                      <Stack direction="row" spacing={1.2} alignItems="flex-end" justifyContent="space-between" sx={{ mt: 1.55 }}>
                        <Typography sx={{ fontWeight: 950, color: s.fg, fontSize: { xs: 27, md: 32 }, lineHeight: 1 }}>
                          {formatNumber(item.total)}
                        </Typography>
                        <Chip size="small" label={`${pct.toFixed(2)}%`} sx={{ bgcolor: s.chip, color: '#fff', fontWeight: 900, fontSize: 12.5, height: 27, flexShrink: 0, '& .MuiChip-label': { px: 1.1 } }} />
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={Math.max(0, Math.min(100, pct))}
                        sx={{
                          mt: 1.6,
                          height: 8,
                          borderRadius: 999,
                          bgcolor: '#e8eef7',
                          '& .MuiLinearProgress-bar': { bgcolor: s.chip, borderRadius: 999 }
                        }}
                      />
                    </CardContent>
                  </Card>
                </Box>
              );
            })}
          </Box>
        </Paper>

        <Grid container spacing={2}>
          <Grid item xs={12}>
            <Paper elevation={0} sx={{ p: { xs: 1.5, md: 2 }, borderRadius: 4, border: '1px solid #dbe6f5' }}>
              {sectionHeader(<SecurityIcon />, 'Victimas del conflicto armado', '#ef4444', '#b91c1c')}
              <Card sx={{ mb: 1.6, borderRadius: 2.8, border: '1px solid #fecaca', bgcolor: '#fff7f7' }}>
                <CardContent sx={{ p: { xs: 1.4, md: 1.6 } }}>
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.2} alignItems={{ xs: 'flex-start', md: 'center' }} justifyContent="space-between">
                    <Box>
                      <Typography variant="caption" sx={{ color: '#991b1b', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.07em' }}>Victimas identificadas</Typography>
                      <Stack direction="row" spacing={1.1} alignItems="center" sx={{ mt: 0.4, flexWrap: 'wrap' }}>
                        <Typography sx={{ fontWeight: 900, color: '#b91c1c', fontSize: { xs: 28, md: 34 }, lineHeight: 1 }}>
                          {formatNumber(victimasTotal)}
                        </Typography>
                        <Chip size="small" label={`${victimasPct.toFixed(2)}% del total filtrado`} sx={{ bgcolor: '#ef4444', color: '#fff', fontWeight: 900, fontSize: 12.5, height: 28 }} />
                      </Stack>
                    </Box>
                    <Typography variant="body2" sx={{ color: '#475569', maxWidth: 560, fontWeight: 600 }}>
                      Cruce de las victimas identificadas por genero, estrato y municipio de residencia.
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                  gap: 1.6
                }}
              >
                {renderDonutPanel({
                  title: 'DISTRIBUCION DEL TOTAL FILTRADO',
                  subtitle: 'Total registros',
                  total: totalRegistros,
                  headerValue: totalRegistros,
                  centerValue: totalRegistros,
                  accent: '#b91c1c',
                  segments: [
                    { label: 'Victimas (SI)', value: victimasSi, color: '#ef4444' },
                    { label: 'No identificadas como victimas', value: victimasResto, color: '#cbd5e1' }
                  ],
                  exportActions: renderCaracterizacionExportMenu({
                    title: 'Victimas sobre el total filtrado',
                    dimension: 'victimas',
                    rows: [
                      { label: 'Victimas (SI)', total: victimasSi },
                      { label: 'No identificadas como victimas', total: victimasResto }
                    ],
                    total: totalRegistros
                  })
                })}

                <Paper elevation={0} sx={{ p: 1.4, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff', height: '100%' }}>
                  <Box sx={{ px: 1.2, py: 0.65, minHeight: 38, borderRadius: 2, bgcolor: '#1d4ed8', mb: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                    <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: 12, letterSpacing: '.06em' }}>VICTIMAS IDENTIFICADAS POR GENERO</Typography>
                    {renderCaracterizacionExportMenu({ title: 'Victimas por genero', dimension: 'victimas_genero', rows: victimasGenero, total: victimasTotal })}
                  </Box>
                  {renderCategoryBars(victimasGenero, {
                    color: genderSeriesPalette[0],
                    palette: genderSeriesPalette,
                    maxItems: 6,
                    minBarWidth: 104,
                    baseMinWidth: 320,
                    height: 280,
                    labelSize: 13,
                    valueSize: 16,
                    smartOutsideLabels: true,
                    outsideLabelColor: '#0f172a',
                    insideLabelMinHeight: 30
                  })}
                </Paper>
              </Box>

              <Box sx={{ mt: 1.6, display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 1.6, alignItems: 'start' }}>
                {renderInsightRows(victimasMunicipios.slice(0, 6), {
                  total: victimasTotal,
                  colorPalette: ['#ef4444', '#f97316', '#f59e0b', '#14b8a6', '#3b82f6', '#8b5cf6'],
                  compactLabel: (label) => String(label || '').slice(0, 28),
                  exportActions: renderCaracterizacionExportMenu({ title: 'Victimas por municipio de residencia', dimension: 'victimas_municipios', rows: victimasMunicipios, total: victimasTotal }),
                  title: 'MUNICIPIO DE RESIDENCIA'
                })}
                {renderInsightRows(victimasEstratos.slice(0, 6), {
                  total: victimasTotal,
                  colorPalette: estratoPalette,
                  compactLabel: (label) => `Estrato ${String(label || '').replace(/ESTRATO\s*/i, '')}`,
                  exportActions: renderCaracterizacionExportMenu({ title: 'Victimas por estrato socioeconomico', dimension: 'victimas_estratos', rows: victimasEstratos, total: victimasTotal }),
                  title: 'ESTRATO SOCIOECONOMICO'
                })}
              </Box>
            </Paper>
          </Grid>
        </Grid>

        <Grid container spacing={2}>
          <Grid item xs={12}>
            <Paper elevation={0} sx={{ p: { xs: 1.5, md: 2 }, borderRadius: 4, border: '1px solid #dbe6f5', height: '100%' }}>
              {sectionHeader(<Diversity3Icon />, 'Afrodescendientes', '#0ea5e9', '#2563eb')}
              <Card sx={{ mb: 1.6, borderRadius: 2.8, border: '1px solid #bfdbfe', bgcolor: '#eff6ff' }}>
                <CardContent sx={{ p: { xs: 1.4, md: 1.6 } }}>
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.2} alignItems={{ xs: 'flex-start', md: 'center' }} justifyContent="space-between">
                    <Box>
                      <Typography variant="caption" sx={{ color: '#1d4ed8', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.07em' }}>Afrodescendientes</Typography>
                      <Stack direction="row" spacing={1.1} alignItems="center" sx={{ mt: 0.4, flexWrap: 'wrap' }}>
                        <Typography sx={{ fontWeight: 900, color: '#1e40af', fontSize: { xs: 28, md: 34 }, lineHeight: 1 }}>
                          {formatNumber(afroTotal)}
                        </Typography>
                        <Chip size="small" label={`${afroPct.toFixed(2)}% del total filtrado`} sx={{ bgcolor: '#2563eb', color: '#fff', fontWeight: 900, fontSize: 12.5, height: 28 }} />
                      </Stack>
                    </Box>
                    <Typography variant="body2" sx={{ color: '#475569', maxWidth: 560, fontWeight: 600 }}>
                      De {formatNumber(totalRegistros)} registros filtrados, {formatNumber(afroTotal)} reportan pertenencia afrodescendiente.
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                  gap: 1.6
                }}
              >
                {renderDonutPanel({
                  title: 'DISTRIBUCION DEL TOTAL FILTRADO',
                  subtitle: 'Total registros',
                  total: totalRegistros,
                  headerValue: totalRegistros,
                  centerValue: totalRegistros,
                  accent: '#1d4ed8',
                  segments: [
                    { label: 'No afrodescendientes', value: noAfroTotal, color: '#cbd5e1' },
                    { label: 'Afrodescendientes', value: afroTotal, color: '#2563eb' }
                  ],
                  exportActions: renderCaracterizacionExportMenu({
                    title: 'Afrodescendientes sobre el total filtrado',
                    dimension: 'afrodescendientes',
                    rows: [
                      { label: 'No afrodescendientes', total: noAfroTotal },
                      { label: 'Afrodescendientes', total: afroTotal }
                    ],
                    total: totalRegistros
                  })
                })}

                <Paper elevation={0} sx={{ p: 1.4, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff', height: '100%' }}>
                  <Box sx={{ px: 1.2, py: 0.65, minHeight: 38, borderRadius: 2, bgcolor: '#1d4ed8', mb: 1.2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                    <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: 12, letterSpacing: '.06em' }}>AFRODESCENDIENTES POR GENERO</Typography>
                    {renderCaracterizacionExportMenu({ title: 'Afrodescendientes por genero', dimension: 'afro_genero', rows: afroGenero, total: afroTotal })}
                  </Box>
                  {renderCategoryBars(afroGenero, {
                    color: genderSeriesPalette[0],
                    palette: genderSeriesPalette,
                    maxItems: 6,
                    minBarWidth: 104,
                    baseMinWidth: 300,
                    height: 280,
                    labelSize: 13,
                    valueSize: 16,
                    smartOutsideLabels: true,
                    outsideLabelColor: '#0f172a',
                    insideLabelMinHeight: 30
                  })}
                </Paper>
              </Box>
            </Paper>
          </Grid>
          <Grid item xs={12}>
            <Paper elevation={0} sx={{ p: { xs: 1.5, md: 2 }, borderRadius: 4, border: '1px solid #dbe6f5', height: '100%' }}>
              {sectionHeader(<HomeWorkIcon />, 'Estratos socioeconomicos', '#10b981', '#059669')}
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 1.6 }}>
                {renderInsightRows(estratosDistribucion.slice(0, 8), {
                  total: totalRegistros,
                  colorPalette: estratoPalette,
                  selectedKey: caracterizacionUi.estrato,
                  onSelect: (label) => setCaracterizacionUi((prev) => ({ ...prev, estrato: label })),
                  compactLabel: (label) => String(label || '').replace(/ESTRATO\s*/i, 'ESTRATO '),
                  exportActions: renderCaracterizacionExportMenu({ title: 'Estratos socioeconomicos', dimension: 'estratos', rows: estratosDistribucion, total: totalRegistros }),
                  title: 'INFORMACION GENERAL'
                })}
                <Paper elevation={0} sx={{ p: 1.4, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff', height: '100%' }}>
                  <Box sx={{ px: 1.2, py: 0.9, borderRadius: 2, bgcolor: '#1d4ed8', mb: 1.2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: 12, letterSpacing: '.06em' }}>DISTRIBUCION VISUAL</Typography>
                    <Stack direction="row" spacing={0.7} alignItems="center">
                      {caracterizacionUi.estrato && (
                        <Chip size="small" label={caracterizacionUi.estrato} onDelete={() => setCaracterizacionUi((prev) => ({ ...prev, estrato: '' }))} sx={{ bgcolor: 'rgba(255,255,255,.15)', color: '#fff', '& .MuiChip-deleteIcon': { color: '#fff' } }} />
                      )}
                      {renderCaracterizacionExportMenu({ title: 'Distribucion visual por estrato', dimension: 'estratos', rows: estratosChartData, total: totalRegistros })}
                    </Stack>
                  </Box>
                  {renderCategoryBars(estratosChartData, { color: '#3b82f6', palette: estratoPalette, maxItems: 10, minBarWidth: 88, baseMinWidth: 320, height: 320, labelSize: 13, valueSize: 16, smartOutsideLabels: true, outsideLabelColor: '#0f172a', insideLabelMinHeight: 30, forceInsideLabelColor: '#ffffff' })}
                </Paper>
              </Box>
            </Paper>
          </Grid>
        </Grid>

        <Grid container spacing={2}>
          <Grid item xs={12}>
            <Paper elevation={0} sx={{ p: { xs: 1.5, md: 2 }, borderRadius: 4, border: '1px solid #dbe6f5' }}>
              {sectionHeader(<GroupsIcon />, 'Grupos etnicos', '#2563eb', '#0ea5e9')}
              <Card sx={{ mb: 1.6, borderRadius: 2.8, border: '1px solid #bfdbfe', bgcolor: '#eff6ff' }}>
                <CardContent sx={{ p: { xs: 1.4, md: 1.6 } }}>
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', md: 'minmax(240px, 340px) 1fr' },
                      gap: 1.2,
                      alignItems: 'center'
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" sx={{ color: '#1d4ed8', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '.07em' }}>Diversidad etnica</Typography>
                      <Stack direction="row" spacing={1.1} alignItems="center" sx={{ mt: 0.4, flexWrap: 'wrap' }}>
                        <Typography sx={{ fontWeight: 900, color: '#1e40af', fontSize: { xs: 28, md: 34 }, lineHeight: 1 }}>
                          {formatNumber(gruposSoloEtnicosTotal)}
                        </Typography>
                        <Chip size="small" label={`${gruposSoloEtnicosPct.toFixed(2)}% del total filtrado`} sx={{ bgcolor: '#2563eb', color: '#fff', fontWeight: 900, fontSize: 12.5, height: 28 }} />
                      </Stack>
                    </Box>
                    <Typography variant="body2" sx={{ color: '#64748b', lineHeight: 1.4 }}>
                      Lectura consolidada de diversidad etnica, separando poblacion total/no aplica y grupos etnicos reportados.
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 1.6, alignItems: 'start' }}>
                <Box sx={{ minWidth: 0 }}>
                  {renderInsightRows(gruposEtnicos.slice(0, 10), {
                    total: gruposEtnicosTotal,
                    colorPalette: etnicoPalette,
                    getColor: getEtnicoColor,
                    selectedKey: caracterizacionUi.grupoEtnico,
                    onSelect: (label) => setCaracterizacionUi((prev) => ({ ...prev, grupoEtnico: label })),
                    compactLabel: (label) => String(label || '').slice(0, 28),
                    exportActions: renderCaracterizacionExportMenu({ title: 'Poblacion por grupo etnico', dimension: 'grupos_etnicos', rows: gruposEtnicos, total: gruposEtnicosTotal }),
                    title: 'POBLACION TOTAL'
                  })}
                </Box>
                <Paper elevation={0} sx={{ p: 1.4, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff', height: '100%', minWidth: 0 }}>
                  <Box sx={{ px: 1.2, py: 0.9, borderRadius: 2, bgcolor: '#1d4ed8', mb: 1.2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: 12, letterSpacing: '.06em' }}>GRUPOS ETNICOS</Typography>
                    <Stack direction="row" spacing={0.7} alignItems="center">
                      {caracterizacionUi.grupoEtnico && (
                        <Chip size="small" label={caracterizacionUi.grupoEtnico} onDelete={() => setCaracterizacionUi((prev) => ({ ...prev, grupoEtnico: '' }))} sx={{ bgcolor: 'rgba(255,255,255,.15)', color: '#fff', '& .MuiChip-deleteIcon': { color: '#fff' } }} />
                      )}
                      {renderCaracterizacionExportMenu({ title: 'Pertenencia etnica reportada', dimension: 'pertenencia_etnica', rows: gruposSoloEtnicos, total: gruposSoloEtnicosTotal })}
                    </Stack>
                  </Box>
                  {renderInsightRows(gruposSoloEtnicos.slice(0, 10), {
                    total: gruposSoloEtnicosTotal,
                    colorPalette: etnicoPalette,
                    getColor: getEtnicoColor,
                    selectedKey: caracterizacionUi.grupoEtnico,
                    onSelect: (label) => setCaracterizacionUi((prev) => ({ ...prev, grupoEtnico: label })),
                    compactLabel: (label) => String(label || '').slice(0, 28),
                    title: ''
                  })}
                </Paper>
              </Box>
            </Paper>
          </Grid>
        </Grid>
          </>
        )}
      </Stack>
    );
  };

  const renderStatsCards = () => (
    <Box
      sx={{
        display: 'grid',
        width: '100%',
        gap: 2.2,
        gridTemplateColumns: {
          xs: '1fr',
          md: 'repeat(2, minmax(0, 1fr))'
        },
        alignItems: 'stretch'
      }}
    >
      {visibleBases.length === 0 && !canAccessSecurityApplication && !([ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role) || normalizeModulePermissionList(user?.allowedModules).concat(normalizeModulePermissionList(user?.modulePermissions)).concat(normalizeModulePermissionList(user?.permissions?.modules)).includes('monitor_actividad')) && (
        <Paper
          elevation={0}
          sx={{
            gridColumn: '1 / -1',
            p: 3,
            borderRadius: 3,
            border: '1px dashed #bfd4fb',
            bgcolor: '#f8fbff'
          }}
        >
          <Typography sx={{ fontWeight: 800, color: '#1e3a8a', mb: 0.5 }}>
            Sin módulos asignados
          </Typography>
          <Typography variant="body2" sx={{ color: '#475569' }}>
            Este usuario aún no tiene módulos visibles de Gestión de la Información. Puedes habilitarlos por rol o por permiso granular.
          </Typography>
        </Paper>
      )}
      {visibleBases.filter((base) => !['registros_calificados_acreditacion', 'politicas_institucionales'].includes(base.key)).map((base) => (
        <Paper
          key={base.key}
          elevation={0}
          sx={{
            borderRadius: 4,
            p: { xs: 2.2, md: 2.6 },
            border: '1px solid #dbe6f5',
            minHeight: { xs: 220, md: 250 },
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'linear-gradient(180deg, #f8fbff 0%, #ffffff 100%)',
            boxShadow: '0 10px 28px rgba(15,23,42,0.04)',
            transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
            '&:hover': {
              transform: 'translateY(-2px)',
              boxShadow: '0 14px 34px rgba(37,99,235,0.08)',
              borderColor: '#bfd4fb'
            }
          }}
        >
          <Stack spacing={1.8}>
            <Box
              sx={{
                width: 74,
                height: 74,
                borderRadius: 2.5,
                background: base.key === 'oficina_juridica'
                  ? 'linear-gradient(145deg, #0f172a, #1e3a8a 55%, #1d4ed8)'
                  : 'linear-gradient(145deg, #6366f1, #4f46e5 55%, #4338ca)',
                display: 'grid',
                placeItems: 'center',
                boxShadow: base.key === 'oficina_juridica'
                  ? '0 10px 22px rgba(30,58,138,0.28)'
                  : '0 10px 22px rgba(79,70,229,0.22)'
              }}
            >
              {base.key === 'oficina_juridica' ? (
                <GavelRoundedIcon sx={{ color: '#fff', fontSize: 36 }} />
              ) : (
                <FolderIcon sx={{ color: '#fff', fontSize: 36 }} />
              )}
            </Box>

            <Box sx={{ minHeight: 92 }}>
              <Typography
                sx={{
                  fontSize: { xs: 22, md: 24 },
                  fontWeight: 900,
                  color: '#0f172a',
                  lineHeight: 1.08,
                  letterSpacing: '-0.02em'
                }}
              >
                {base.label}
              </Typography>
              <Typography
                sx={{
                  mt: 0.8,
                  color: '#475569',
                  lineHeight: 1.32,
                  fontSize: { xs: 14, md: 15 }
                }}
              >
                {base.description}
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ pt: 1 }}>
            <Button
              fullWidth
              variant="contained"
              endIcon={<ArrowForwardRoundedIcon />}
              onClick={() => enterCard(base.key)}
              sx={{
                mt: 1,
                borderRadius: 999,
                py: 1.15,
                textTransform: 'none',
                fontWeight: 800,
                letterSpacing: '-0.01em',
                background: 'linear-gradient(140deg, #2563eb, #1d4ed8)',
                boxShadow: '0 10px 22px rgba(37,99,235,.22)'
              }}
            >
              Ingresar al módulo
            </Button>
            <Typography variant="caption" sx={{ display: 'block', mt: 0.9, color: '#64748b' }}>
              {base.key === 'poblacional'
                ? `${countMap.Poblacional || 0} registros disponibles`
                : base.key === 'infraestructura_fisica'
                ? `${countMap['Infraestructura Fisica'] || 0} registros disponibles`
                : base.key === 'internacionalizacion'
                ? 'Movilidad, convenios y actividades de cooperación'
                : base.key === 'vicerrectoria_financiera'
                ? 'Gestión de Viáticos y Estadística de Viáticos'
                : base.key === 'vicerrectoria_academica'
                ? `${visibleAcademicPrograms.length} programas académicos autorizados`
                : base.key === 'oficina_juridica'
                ? 'Gestión jurídica institucional y procesos legales'
                : 'Interfaz preparada para activacion'}
            </Typography>
          </Box>
        </Paper>
      ))}

      {/* ── Tarjeta Monitor de Actividad ── */}
      {([ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role) || normalizeModulePermissionList(user?.allowedModules).concat(normalizeModulePermissionList(user?.modulePermissions)).concat(normalizeModulePermissionList(user?.permissions?.modules)).includes('monitor_actividad')) && (
        <Paper
          elevation={0}
          sx={{
            borderRadius: 4,
            p: { xs: 2.2, md: 2.6 },
            border: '1.5px solid #bfdbfe',
            minHeight: { xs: 220, md: 250 },
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'linear-gradient(160deg, #eff6ff 0%, #ffffff 100%)',
            boxShadow: '0 10px 28px rgba(37,99,235,0.06)',
            transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
            '&:hover': {
              transform: 'translateY(-2px)',
              boxShadow: '0 14px 34px rgba(37,99,235,0.13)',
              borderColor: '#93c5fd'
            }
          }}
        >
          <Stack spacing={1.8}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              <Box
                sx={{
                  width: 74,
                  height: 74,
                  borderRadius: 2.5,
                  background: 'linear-gradient(145deg, #1d4ed8, #2563eb 55%, #3b82f6)',
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 10px 22px rgba(37,99,235,0.28)'
                }}
              >
                <MonitorHeartIcon sx={{ color: '#fff', fontSize: 36 }} />
              </Box>
              <Chip label="Solo Admin" size="small" sx={{ bgcolor: '#eff6ff', color: '#1d4ed8', fontWeight: 700, fontSize: 10, border: '1px solid #bfdbfe' }} />
            </Box>

            <Box sx={{ minHeight: 92 }}>
              <Typography sx={{ fontSize: { xs: 22, md: 24 }, fontWeight: 900, color: '#0f172a', lineHeight: 1.08, letterSpacing: '-0.02em' }}>
                Monitor de Actividad
              </Typography>
              <Typography sx={{ mt: 0.8, color: '#475569', lineHeight: 1.32, fontSize: { xs: 14, md: 15 } }}>
                Seguimiento de interacción de usuarios con el sistema. Estadísticas de uso por módulo, rol y período.
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ pt: 1 }}>
            <Button
              fullWidth
              variant="contained"
              endIcon={<ArrowForwardRoundedIcon />}
              onClick={() => enterCard('activity_monitor')}
              sx={{
                mt: 1,
                borderRadius: 999,
                py: 1.15,
                textTransform: 'none',
                fontWeight: 800,
                letterSpacing: '-0.01em',
                background: 'linear-gradient(140deg, #1d4ed8, #2563eb)',
                boxShadow: '0 10px 22px rgba(37,99,235,.28)'
              }}
            >
              Ver estadísticas
            </Button>
            <Typography variant="caption" sx={{ display: 'block', mt: 0.9, color: '#64748b' }}>
              Dashboard exclusivo del administrador
            </Typography>
          </Box>
        </Paper>
      )}

      {canAccessSecurityApplication && (
        <Paper
          elevation={0}
          sx={{
            borderRadius: 4,
            p: { xs: 2.2, md: 2.6 },
            border: '1.5px solid #bfdbfe',
            minHeight: { xs: 220, md: 250 },
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'linear-gradient(160deg, #f8fbff 0%, #ffffff 100%)',
            boxShadow: '0 10px 28px rgba(15,23,42,0.06)',
            transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
            '&:hover': {
              transform: 'translateY(-2px)',
              boxShadow: '0 14px 34px rgba(15,23,42,0.12)',
              borderColor: '#93c5fd'
            }
          }}
        >
          <Stack spacing={1.8}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
              <Box
                sx={{
                  width: 74,
                  height: 74,
                  borderRadius: 2.5,
                  background: 'linear-gradient(145deg, #0f172a, #1d4ed8 55%, #0f766e)',
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 10px 22px rgba(15,23,42,0.28)'
                }}
              >
                <SecurityIcon sx={{ color: '#fff', fontSize: 36 }} />
              </Box>
              <Chip label="DevSecOps" size="small" sx={{ bgcolor: '#ecfdf5', color: '#0f766e', fontWeight: 800, fontSize: 10, border: '1px solid #99f6e4' }} />
            </Box>

            <Box sx={{ minHeight: 92 }}>
              <Typography sx={{ fontSize: { xs: 22, md: 24 }, fontWeight: 900, color: '#0f172a', lineHeight: 1.08, letterSpacing: '-0.02em' }}>
                Gestión de Seguridad Aplicativa
              </Typography>
              <Typography sx={{ mt: 0.8, color: '#475569', lineHeight: 1.32, fontSize: { xs: 14, md: 15 } }}>
                Monitoreo de vulnerabilidades, hallazgos técnicos y propuestas de remediación segura asistida.
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ pt: 1 }}>
            <Button
              fullWidth
              variant="contained"
              endIcon={<ArrowForwardRoundedIcon />}
              onClick={() => enterCard('security_application')}
              sx={{
                mt: 1,
                borderRadius: 999,
                py: 1.15,
                textTransform: 'none',
                fontWeight: 800,
                letterSpacing: '-0.01em',
                background: 'linear-gradient(140deg, #0f172a, #1d4ed8)',
                boxShadow: '0 10px 22px rgba(15,23,42,.22)'
              }}
            >
              Abrir centro de seguridad
            </Button>
            <Typography variant="caption" sx={{ display: 'block', mt: 0.9, color: '#64748b' }}>
              Escáner interno por reglas y remediación con revisión humana
            </Typography>
          </Box>
        </Paper>
      )}
    </Box>
  );

  const renderGestionProcesosModule = () => {
    const canViewDocumentStatistics = visibleGestionProcesosDashboards.includes('estadistica_documental');
    const canViewFormatStatistics = visibleGestionProcesosDashboards.includes('estadisticas_formatos');
    if (!canViewDocumentStatistics && !canViewFormatStatistics) {
      return <Alert severity="info">Este usuario no tiene habilitados tableros estadísticos de Gestión por Procesos.</Alert>;
    }

    if (isDirectDocumentalView && canViewDocumentStatistics) {
      return (
        <Stack spacing={2}>
          <Paper elevation={0} sx={{ p: 1.4, border: '1px solid #dbe6f5', borderRadius: 2.5, bgcolor: '#f8fbff' }}>
            <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={returnToCards}>
              Volver a tarjetas
            </Button>
          </Paper>
          <EstadisticaDocumentalPanel embedded />
        </Stack>
      );
    }

    return gestionProcesosPanel === 'hub' ? (
      <Stack spacing={2.2}>
        <Paper elevation={0} sx={{ p: 2.5, border: '1px solid #dbe6f5', borderRadius: 3, background: 'linear-gradient(120deg, #f8fbff 0%, #eef6ff 100%)' }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={returnToCards}>Volver a tarjetas</Button>
              <Chip label="Modulo Gestión por Procesos" color="primary" variant="outlined" />
            </Stack>
            <Typography variant="caption" sx={{ color: '#64748b' }}>
              Dashboard centralizado dentro de Estadística Institucional.
            </Typography>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={{ p: { xs: 1.2, md: 1.8 }, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#f8fbff' }}>
          <Box sx={{ display: 'grid', gap: 1.6, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
            {canViewDocumentStatistics && <Paper
              elevation={0}
              sx={{
                p: { xs: 1.5, md: 1.8 },
                borderRadius: 3,
                border: '1px solid #d7e4fb',
                background: 'linear-gradient(165deg, #ffffff 0%, #f7fbff 100%)',
                minHeight: 210,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <Box>
                <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: '#1d4ed816', color: '#1d4ed8', display: 'grid', placeItems: 'center', mb: 0.9, border: '1px solid #1d4ed822' }}>
                  <InsightsIcon />
                </Box>
                <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 19 }}>
                  Estadística Documental
                </Typography>
                <Typography sx={{ mt: 0.7, color: '#475569', fontSize: 14, lineHeight: 1.3 }}>
                  Cantidad de documentos por tipo, macroproceso y periodo académico institucional.
                </Typography>
                <Chip size="small" label="Disponible" sx={{ mt: 1, fontWeight: 700, bgcolor: '#dbeafe', color: '#1d4ed8' }} />
              </Box>
              <Button
                sx={{
                  mt: 1.2,
                  minHeight: 40,
                  borderRadius: 999,
                  textTransform: 'none',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg,#3b82f6,#2563eb)',
                  boxShadow: '0 8px 18px rgba(37,99,235,.22)'
                }}
                variant="contained"
                onClick={() => setGestionProcesosPanel('estadistica_documental')}
              >
                Abrir dashboard
              </Button>
            </Paper>}
            {canViewFormatStatistics && (
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 1.5, md: 1.8 },
                  borderRadius: 3,
                  border: '1px solid #bbf7d0',
                  background: 'linear-gradient(165deg, #ffffff 0%, #f0fdf4 100%)',
                  minHeight: 210,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                <Box>
                  <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: '#16a34a16', color: '#15803d', display: 'grid', placeItems: 'center', mb: 0.9, border: '1px solid #16a34a22' }}>
                    <AssessmentIcon />
                  </Box>
                  <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 19 }}>
                    Estadísticas de formatos
                  </Typography>
                  <Typography sx={{ mt: 0.7, color: '#475569', fontSize: 14, lineHeight: 1.3 }}>
                    Selecciona un formato institucional para consultar sus indicadores y estados.
                  </Typography>
                  <Chip size="small" label="Disponible" sx={{ mt: 1, fontWeight: 700, bgcolor: '#dcfce7', color: '#15803d' }} />
                </Box>
                <Button
                  sx={{ mt: 1.2, minHeight: 40, borderRadius: 999, textTransform: 'none', fontWeight: 800, background: 'linear-gradient(135deg,#22c55e,#15803d)', boxShadow: '0 8px 18px rgba(21,128,61,.22)' }}
                  variant="contained"
                  onClick={() => setGestionProcesosPanel('estadisticas_formatos')}
                >
                  Abrir dashboard
                </Button>
              </Paper>
            )}
          </Box>
        </Paper>
      </Stack>
    ) : (
      <Stack spacing={2}>
        <Paper elevation={0} sx={{ p: 1.4, border: '1px solid #dbe6f5', borderRadius: 2.5, bgcolor: '#f8fbff' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={() => setGestionProcesosPanel('hub')}>
              Volver a módulo Gestión por Procesos
            </Button>
            <Button variant="text" startIcon={<GridViewIcon />} onClick={returnToCards}>
              Volver a tarjetas
            </Button>
          </Stack>
        </Paper>
        {gestionProcesosPanel === 'estadisticas_formatos'
          ? <EstadisticasFormatosHub />
          : <EstadisticaDocumentalPanel embedded />}
      </Stack>
    );
  };

  const renderCantidadTotalEgresadosCards = () => {
    const data = cantidadTotalEgresadosDashboard;
    if (!data?.totalRegistros) {
      return (
        <Paper elevation={0} sx={{ mt: 2, p: 1.8, borderRadius: 2.5, border: '1px dashed #cbd5e1', bgcolor: '#f8fafc' }}>
          <Typography sx={{ fontWeight: 700, color: '#0f172a' }}>Cantidad Total Egresados</Typography>
          <Typography variant="body2" sx={{ color: '#64748b', mt: 0.6 }}>
            No hay datos cargados en la subbase "Cantidad Total Egresados" para los filtros actuales.
          </Typography>
        </Paper>
      );
    }

    const detalleActivo = egresadosDetalleActivo || data.porDetalle[0]?.label || '';
    const detallesTop = data.porDetalle.slice(0, 6);
    const totalDetalleActivo = data.porDetalle.find((x) => x.label === detalleActivo)?.total || 0;
    const rowsDetalleActivo = cantidadTotalEgresadosRows.filter((row) => {
      const indicador = String(row?.indicador || '').trim();
      return (indicador || 'Sin detalle') === detalleActivo;
    });
    const programasDetalle = Array.from(
      rowsDetalleActivo.reduce((map, row) => {
        const key = String(row.programa || 'Sin informacion').trim() || 'Sin informacion';
        map.set(key, (map.get(key) || 0) + normalizeNumber(row.valor));
        return map;
      }, new Map()).entries()
    ).map(([label, total]) => ({ label, total })).sort((a, b) => b.total - a.total).slice(0, 8);

    return (
      <Paper elevation={0} sx={{ mt: 2, p: { xs: 1.4, md: 1.8 }, borderRadius: 2.5, border: '1px solid #bfdbfe', bgcolor: '#eff6ff' }}>
        <Stack spacing={1.4}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
            <Box>
              <Typography sx={{ fontWeight: 800, color: '#153e69' }}>Tarjetas de Egresados (Subbase: Cantidad Total Egresados)</Typography>
              <Typography variant="body2" sx={{ color: '#1e5a96' }}>
                Complementa la pestaña de Graduados con el total de egresados por detalle/programa. La gráfica de barras superior se mantiene con la subbase de Graduados.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip size="small" label={`Total egresados: ${formatNumber(data.total)}`} sx={{ bgcolor: '#dbeafe', color: '#153e69', fontWeight: 700 }} />
              <Chip size="small" label={`Registros: ${formatNumber(data.totalRegistros)}`} variant="outlined" />
            </Stack>
          </Stack>

          <Grid container spacing={1.2}>
            {detallesTop.map((item) => {
              const active = item.label === detalleActivo;
              const pct = data.total > 0 ? Math.round((item.total / data.total) * 100) : 0;
              return (
                <Grid item xs={12} sm={6} md={4} key={item.label}>
                  <Card
                    onClick={() => setEgresadosDetalleActivo((prev) => (prev === item.label ? '' : item.label))}
                    sx={{
                      cursor: 'pointer',
                      borderRadius: 2.4,
                      border: active ? '2px solid #1e5a96' : '1px solid #bfdbfe',
                      bgcolor: active ? '#eff6ff' : '#ffffff',
                      boxShadow: active ? '0 8px 20px rgba(16,185,129,.12)' : 'none'
                    }}
                  >
                    <CardContent sx={{ p: 1.6 }}>
                      <Typography sx={{ fontWeight: 800, color: '#064e3b', fontSize: 14.5 }}>{item.label}</Typography>
                      <Typography sx={{ mt: 0.5, fontSize: 24, fontWeight: 900, color: '#153e69' }}>{formatNumber(item.total)}</Typography>
                      <Typography variant="caption" sx={{ color: '#1e5a96', fontWeight: 700 }}>{pct}% del total</Typography>
                      <LinearProgress
                        variant="determinate"
                        value={Math.min(100, pct)}
                        sx={{ mt: 1, height: 8, borderRadius: 10, bgcolor: '#dbeafe', '& .MuiLinearProgress-bar': { bgcolor: '#1e5a96' } }}
                      />
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>

          <Grid container spacing={1.4}>
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 1.4, borderRadius: 2, border: '1px solid #bbf7d0', bgcolor: '#fff' }}>
                <Typography sx={{ fontWeight: 700, color: '#153e69', mb: 1 }}>
                  {detalleActivo ? `Top programas - ${detalleActivo}` : 'Top programas'}
                </Typography>
                {programasDetalle.length === 0 ? (
                  <Typography variant="body2" sx={{ color: '#64748b' }}>Sin datos para el detalle seleccionado.</Typography>
                ) : (
                  <Stack spacing={0.9}>
                    {programasDetalle.map((item) => {
                      const pct = totalDetalleActivo > 0 ? Math.round((item.total / totalDetalleActivo) * 100) : 0;
                      return (
                        <Box key={item.label}>
                          <Stack direction="row" justifyContent="space-between" spacing={1}>
                            <Typography variant="body2" sx={{ color: '#0f172a', fontWeight: 600 }}>{item.label}</Typography>
                            <Typography variant="body2" sx={{ color: '#153e69', fontWeight: 800 }}>{formatNumber(item.total)}</Typography>
                          </Stack>
                          <LinearProgress
                            variant="determinate"
                            value={Math.min(100, pct)}
                            sx={{ mt: 0.5, height: 6, borderRadius: 10, bgcolor: '#dbeafe', '& .MuiLinearProgress-bar': { bgcolor: '#2f6df6' } }}
                          />
                        </Box>
                      );
                    })}
                  </Stack>
                )}
              </Paper>
            </Grid>
            <Grid item xs={12} md={6}>
              <Paper elevation={0} sx={{ p: 1.4, borderRadius: 2, border: '1px solid #bfdbfe', bgcolor: '#fff', height: '100%' }}>
                <Typography sx={{ fontWeight: 700, color: '#153e69', mb: 1 }}>Tendencia anual (Cantidad Total Egresados)</Typography>
                <Box sx={{ height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.porAnio}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="label" />
                      <YAxis />
                      <RechartsTooltip formatter={(value) => [formatNumber(value), 'Egresados']} />
                      <Bar dataKey="total" radius={[8, 8, 0, 0]} fill="#1e5a96">
                        <LabelList dataKey="total" position="top" formatter={(value) => formatNumber(value)} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </Stack>
      </Paper>
    );
  };

  const renderGraduadosDashboard = () => {
    const GRAD_COLOR = '#1e5a96';
    const GRAD_DARK = '#153e69';
    const GRAD_LIGHT = '#dbeafe';
    const allPeriodObjs = periodosDisponibles;
    const allPeriodFilterOptions = allPeriodObjs.map((p) => p.label || p);
    const allYearOptions = aniosDisponibles.map((x) => String(x));

    const getGraduadosFacetRows = (excludeKey = '') => {
      return getFacetFilteredRows({
        rows: (activeSectionCatalog.rows || []).filter((row) => row.subcategoria === 'Graduados'),
        filters: activeStatsFilters,
        excludeKey,
        programasDisponibles,
        facultadesDisponibles,
        aniosDisponibles: allYearOptions,
        periodosDisponibles: allPeriodFilterOptions
      });
    };

    const periodFilterOptions = (() => {
      const facetRows = getGraduadosFacetRows('periodos');
      const validPeriods = new Set(facetRows.map((r) => getRowPeriodMeta(r).periodLabel));
      const res = allPeriodFilterOptions.filter((p) => validPeriods.has(p));
      return res.length > 0 ? res : allPeriodFilterOptions;
    })();

    const allYears = (() => {
      const facetRows = getGraduadosFacetRows('anios');
      const validYears = new Set(facetRows.map((r) => String(Number(r.anio) || '')));
      const res = allYearOptions.filter((y) => validYears.has(y));
      return res.length > 0 ? res : allYearOptions;
    })();

    const dynamicProgramaOptions = (() => {
      const facetRows = getGraduadosFacetRows('programas');
      const validProgs = new Set(facetRows.map((r) => normalizeProgramKey(r.programa)));
      const res = programasDisponibles.filter((p) => validProgs.has(normalizeProgramKey(p)));
      return res.length > 0 ? res : programasDisponibles;
    })();

    const dynamicFacultadOptions = (() => {
      const facetRows = getGraduadosFacetRows('facultades');
      const validFacs = new Set(facetRows.map((r) => normalizeRawProgramKey(getRowFacultyValue(r))));
      const res = facultadesDisponibles.filter((f) => validFacs.has(normalizeRawProgramKey(f)));
      return res.length > 0 ? res : facultadesDisponibles;
    })();

    const visibleProgramValues = activeStatsFilters.programas || [];
    const visibleFacultadValues = activeStatsFilters.facultades || [];
    const activeGraduadosSegmentCount = [
      allYearOptions.length > 0 && activeStatsFilters.anios.length < allYearOptions.length,
      allPeriodFilterOptions.length > 0 && activeStatsFilters.periodos.length < allPeriodFilterOptions.length,
      dynamicFacultadOptions.length > 0 && visibleFacultadValues.length < dynamicFacultadOptions.length,
      dynamicProgramaOptions.length > 0 && visibleProgramValues.length < dynamicProgramaOptions.length,
      Boolean(graduadosChartPeriodFilter),
      graduadosNivelFilter !== 'todos'
    ].filter(Boolean).length;
    const renderFilterValue = (value, allLabel, partialLabel, optionsLength) => {
      const count = Array.isArray(value) ? value.length : 0;
      if (!count || (optionsLength > 0 && count === optionsLength)) return allLabel;
      return `${count} ${partialLabel}`;
    };
    const filterSelectSx = {
      width: '100%',
      minWidth: 0,
      '& .MuiOutlinedInput-root': {
        borderRadius: 2,
        bgcolor: '#ffffff',
        '& fieldset': { borderColor: '#bfdbfe' },
        '&:hover fieldset': { borderColor: GRAD_COLOR },
        '&.Mui-focused fieldset': { borderColor: GRAD_COLOR, borderWidth: 1.5 }
      }
    };
    const isPostgradoProgram = (programa = '') => {
      const text = String(programa || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase();
      return /(ESPECIALIZACION|MAESTRIA|MAESTRIA|DOCTORADO|POSGRADO)/.test(text);
    };
    const getNivelFormacion = (programa = '') => isPostgradoProgram(programa) ? 'Posgrado' : 'Pregrado';
    const graduadosRows = filteredSeriesRows
      .filter((row) => row.subcategoria === 'Graduados')
      .filter((row) => {
        if (graduadosNivelFilter === 'todos') return true;
        return getNivelFormacion(row.programa).toLowerCase() === graduadosNivelFilter;
      });
    const toggleGraduadosChartPeriod = (periodLabel = '') => {
      if (!periodLabel) return;
      setGraduadosChartPeriodFilter((prev) => (prev === periodLabel ? '' : periodLabel));
    };
    const isGraduadosPeriodSelected = (periodLabel = '') => Boolean(graduadosChartPeriodFilter && graduadosChartPeriodFilter === periodLabel);
    const isGraduadosPeriodDimmed = (periodLabel = '') => Boolean(graduadosChartPeriodFilter && graduadosChartPeriodFilter !== periodLabel);
    const aggregateByPeriod = (rows = []) => {
      const bucket = new Map();
      rows.forEach((row) => {
        const { anio, periodOrder, periodLabel } = getRowPeriodMeta(row);
        if (!bucket.has(periodLabel)) {
          bucket.set(periodLabel, {
            periodLabel,
            periodOrder,
            anio,
            graduados: 0
          });
        }
        bucket.get(periodLabel).graduados += normalizeNumber(row.valor);
      });
      return Array.from(bucket.values()).sort((a, b) => a.periodOrder - b.periodOrder);
    };
    const chartData = aggregateByPeriod(graduadosRows).map((row) => ({
      ...row,
      graduados: normalizeNumber(row.graduados),
      periodDisplay: formatAcademicPeriodLabel(row.periodLabel),
      semester: splitPeriodLabel(row.periodLabel).part
    }));
    const lastBySemester = new Map();
    const trendData = chartData.map((row) => {
      const previousSame = lastBySemester.get(row.semester) || null;
      const diff = previousSame ? row.graduados - previousSame.graduados : null;
      const delta = previousSame ? getDeltaPct(previousSame.graduados, row.graduados) : null;
      const next = {
        ...row,
        compareAgainst: previousSame?.periodDisplay || '',
        diffSamePeriod: diff,
        deltaSamePeriod: delta
      };
      lastBySemester.set(row.semester, next);
      return next;
    });
    const segmentedGraduadosRows = graduadosChartPeriodFilter
      ? graduadosRows.filter((row) => getRowPeriodMeta(row).periodLabel === graduadosChartPeriodFilter)
      : graduadosRows;
    const tableRows = Array.from(
      segmentedGraduadosRows.reduce((map, row) => {
        const { periodLabel, periodOrder } = getRowPeriodMeta(row);
        const rawPrograma = String(row.programa || '').replace(/\s+/g, ' ').trim();
        const programaKey = normalizeProgramKey(rawPrograma) || 'SIN_PROGRAMA';
        const programaLabel = programaKey === 'SIN_PROGRAMA' ? 'Sin informacion' : programaKey;
        const key = `${periodLabel}||${programaKey}`;
        const current = map.get(key) || {
          periodLabel,
          periodOrder,
          anio: Number(row.anio) || 0,
          periodo: splitPeriodLabel(periodLabel).part,
          programa: programaLabel,
          nivel: getNivelFormacion(programaLabel),
          graduados: 0
        };
        current.graduados += normalizeNumber(row.valor);
        map.set(key, current);
        return map;
      }, new Map()).values()
    ).sort((a, b) =>
      b.graduados - a.graduados
      || a.periodOrder - b.periodOrder
      || String(a.programa).localeCompare(String(b.programa), 'es')
    );
    const totalGeneralGraduados = tableRows.reduce((acc, row) => acc + normalizeNumber(row.graduados), 0);
    const exportGraduadosTable = () => {
      downloadStyledExcel({
        filename: `tabla_graduados_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.xlsx`,
        sheetName: 'Graduados',
        title: 'Graduados - Datos por periodo y programa',
        columns: [
          { key: 'anio', label: 'AÑO', type: 'number', align: 'right', width: 12 },
          { key: 'periodo', label: 'PERIODO', width: 12 },
          { key: 'nivel', label: 'NIVEL', width: 16 },
          { key: 'programa', label: 'PROGRAMA', width: 48 },
          { key: 'graduados', label: 'GRADUADOS', type: 'number', align: 'right', width: 16 }
        ],
        rows: tableRows.map((row) => ({
          anio: row.anio,
          periodo: row.periodo,
          nivel: row.nivel,
          programa: String(row.programa || '').toLocaleUpperCase('es-CO'),
          graduados: normalizeNumber(row.graduados)
        })),
        totalRow: {
          anio: '',
          periodo: '',
          nivel: '',
          programa: 'TOTAL GENERAL',
          graduados: totalGeneralGraduados
        }
      });
    };
    const selectedYears = (activeStatsFilters.anios || []).filter((year) => allYears.includes(String(year)));
    const hasSingleYear = selectedYears.length === 1 && !(allYears.length > 0 && selectedYears.length === allYears.length);
    const singleYear = hasSingleYear ? selectedYears[0] : '';
    const singleYearTotals = hasSingleYear
      ? ['I', 'II'].map((semester) => ({
        semester,
        label: `${singleYear} ${semester === 'I' ? 'IP' : 'IIP'}`,
        total: trendData
          .filter((row) => String(row.anio) === String(singleYear) && row.semester === semester)
          .reduce((acc, row) => acc + normalizeNumber(row.graduados), 0)
      }))
      : [];
    const renderGraduadosLineLabel = ({ x, y, value, index }) => {
      if (value === null || value === undefined || !Number.isFinite(Number(value))) return null;
      const dy = index % 2 === 0 ? -13 : 20;
      return (
        <text
          x={x}
          y={y + dy}
          textAnchor="middle"
          style={{
            fontSize: 11,
            fontWeight: 900,
            fill: GRAD_DARK,
            stroke: '#ffffff',
            strokeWidth: 3,
            paintOrder: 'stroke',
            strokeLinejoin: 'round'
          }}
        >
          {formatNumber(value)}
        </text>
      );
    };
    const renderGraduadosTrendDot = (props = {}) => {
      const { cx, cy, payload } = props;
      if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
      const selected = isGraduadosPeriodSelected(payload?.periodLabel);
      const dimmed = isGraduadosPeriodDimmed(payload?.periodLabel);
      return (
        <circle
          cx={cx}
          cy={cy}
          r={selected ? 6 : 4}
          fill={selected ? '#38bdf8' : GRAD_COLOR}
          stroke={selected ? '#153e69' : '#ffffff'}
          strokeWidth={selected ? 2.5 : 1.2}
          opacity={dimmed ? 0.32 : 1}
          style={{ cursor: 'pointer', filter: selected ? 'drop-shadow(0 3px 6px rgba(21,62,105,0.35))' : 'none' }}
          onClick={() => toggleGraduadosChartPeriod(payload?.periodLabel)}
        />
      );
    };
    const renderGraduadosPeriodAxis = (rows = []) => {
      if (!rows.length) return null;
      const groups = [];
      rows.forEach((row, index) => {
        const year = String(row.anio || '').trim() || String(row.periodDisplay || '').split('-')[0] || '-';
        const last = groups[groups.length - 1];
        if (last && last.year === year) {
          last.count += 1;
        } else {
          groups.push({ year, start: index, count: 1 });
        }
      });
      return (
        <Box sx={{ mt: 0.35, pl: '54px', pr: '18px' }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: `repeat(${rows.length}, minmax(42px, 1fr))`,
              columnGap: 0,
              alignItems: 'center'
            }}
          >
            {rows.map((row, index) => (
              <Box key={`grad-sem-${row.periodLabel || index}`} sx={{ display: 'grid', placeItems: 'center' }}>
                <Box sx={{ width: 28, height: 23, borderRadius: 999, bgcolor: '#e2e8f0', display: 'grid', placeItems: 'center' }}>
                  <Typography sx={{ color: '#64748b', fontSize: 13, fontWeight: 900, lineHeight: 1 }}>
                    {row.semester || 'I'}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: `repeat(${rows.length}, minmax(42px, 1fr))`,
              columnGap: 0,
              mt: 0.45
            }}
          >
            {groups.map((group) => (
              <Box
                key={`grad-year-${group.year}-${group.start}`}
                sx={{
                  gridColumn: `${group.start + 1} / ${group.start + group.count + 1}`,
                  minHeight: 32,
                  display: 'grid',
                  placeItems: 'center',
                  border: '1px solid #94a3b8',
                  bgcolor: '#f8fafc'
                }}
              >
                <Typography sx={{ color: '#0f172a', fontWeight: 900, fontSize: 15 }}>
                  {group.year}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      );
    };
    const renderGraduadosGeneralDashboard = () => {
      if (graduadosGeneralLoading && !graduadosGeneralData) {
        return <Typography sx={{ py: 5, textAlign: 'center', color: '#334155' }}>Cargando general de graduados...</Typography>;
      }
      if (!graduadosGeneralData) {
        return <Typography sx={{ py: 5, textAlign: 'center', color: '#334155' }}>No hay datos para General de Graduados.</Typography>;
      }

      const generalProgramOptions = (graduadosGeneralData.programas || []).map((row) => row.programa).filter(Boolean);
      const isExplicitNonePrograms = (graduadosGeneralProgramsFilter || []).includes('__NONE__');
      const selectedProgramKeys = new Set(
        (graduadosGeneralProgramsFilter || [])
          .filter((item) => item !== '__NONE__')
          .map((item) => normalizeProgramKey(item))
      );
      const allProgramsSelected = !isExplicitNonePrograms && generalProgramOptions.length > 0 && (
        (graduadosGeneralProgramsFilter || []).length === 0
        || (graduadosGeneralProgramsFilter || []).length === generalProgramOptions.length
      );
      const generalSearchLower = (graduadosGeneralSearch || '').trim().toLowerCase();
      const rows = (graduadosGeneralData.programas || [])
        .filter((row) => {
          if (isExplicitNonePrograms) return false;
          const matchesProgram = allProgramsSelected || selectedProgramKeys.size === 0 || selectedProgramKeys.has(normalizeProgramKey(row.programa));
          const matchesSearch = !generalSearchLower || (row.programa || '').toLowerCase().includes(generalSearchLower);
          return matchesProgram && matchesSearch;
        })
        .map((row) => ({
          ...row,
          historico: normalizeNumber(row.historico || 0),
          dinamico: normalizeNumber(row.dinamico || 0),
          total: normalizeNumber(row.total || 0)
        }));
      const historicoTotal = rows.reduce((acc, row) => acc + row.historico, 0);
      const dinamicoTotal = rows.reduce((acc, row) => acc + row.dinamico, 0);
      const totalGeneral = historicoTotal + dinamicoTotal;
      const historicoPct = totalGeneral > 0 ? (historicoTotal / totalGeneral) * 100 : 0;
      const dynamicPct = totalGeneral > 0 ? (dinamicoTotal / totalGeneral) * 100 : 0;
      const formatPercent = (value) => `${Number(value || 0).toFixed(1).replace('.', ',')}%`;
      const latestGraduados = graduadosGeneralData.dinamico?.latest || {};
      const latestPeriodText = latestGraduados.period ? ` ${latestGraduados.period}` : '';
      const latestDateText = latestGraduados.dateLabel ? ` ${latestGraduados.dateLabel}` : '';
      const dinamicoDetail = latestGraduados.year
        ? `Universidad CESMAG 2020 - ${latestGraduados.year}${latestPeriodText}${latestDateText}`
        : 'Universidad CESMAG desde 2020';
      const flowItems = [
        {
          key: 'historico',
          title: '1984 hasta 2019',
          detail: 'Institucion universitaria CESMAG',
          value: historicoTotal,
          percent: historicoPct,
          color: '#153e69',
          accent: '#1e5a96',
          logo: '/brand/logo-institucion-cesmag.png',
          icon: <AccountBalanceIcon sx={{ color: '#153e69' }} />,
          caption: `${formatPercent(historicoPct)} del total`
        },
        {
          key: 'dinamico',
          title: 'Graduados Universidad CESMAG',
          detail: dinamicoDetail,
          value: dinamicoTotal,
          percent: dynamicPct,
          color: '#1e5a96',
          accent: '#2f6df6',
          logo: '/brand/logo-unicesmag.png',
          icon: <SchoolGradIcon sx={{ color: '#1e5a96' }} />,
          caption: `${formatPercent(dynamicPct)} del total`
        },
        {
          key: 'total',
          title: 'General de graduados',
          detail: 'Historico + Universidad CESMAG',
          value: totalGeneral,
          percent: totalGeneral > 0 ? 100 : 0,
          color: '#0f3a64',
          accent: '#38bdf8',
          logo: '/brand/logo-unicesmag.png',
          icon: <GroupsIcon sx={{ color: '#0f3a64' }} />,
          caption: '100% de graduados'
        }
      ];
      const exportGraduadosGeneralTable = () => {
        downloadStyledExcel({
          filename: `general_graduados_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.xlsx`,
          sheetName: 'General',
          title: 'General de Graduados UNICESMAG',
          columns: [
            { key: 'programa', label: 'PROGRAMA', width: 48 },
            { key: 'historico', label: '1984-2019', type: 'number', align: 'right', width: 16 },
            { key: 'dinamico', label: '2020+', type: 'number', align: 'right', width: 16 },
            { key: 'total', label: 'TOTAL', type: 'number', align: 'right', width: 16 }
          ],
          rows: rows.map((row) => ({
            programa: String(row.programa || '').toLocaleUpperCase('es-CO'),
            historico: normalizeNumber(row.historico),
            dinamico: normalizeNumber(row.dinamico),
            total: normalizeNumber(row.total)
          })),
          totalRow: {
            programa: 'TOTAL GENERAL',
            historico: historicoTotal,
            dinamico: dinamicoTotal,
            total: totalGeneral
          }
        });
      };

      return (
        <Stack spacing={1.4}>
          {graduadosGeneralLoading && (
            <Alert severity="info" sx={{ borderRadius: 2 }}>Actualizando General de Graduados...</Alert>
          )}

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
              gap: 1.4,
              width: '100%'
            }}
          >
            {flowItems.map((item) => (
              <Box key={item.key}>
                <Card
                  elevation={0}
                  sx={{
                    position: 'relative',
                    overflow: 'hidden',
                    height: '100%',
                    minHeight: 205,
                    borderRadius: 2.7,
                    border: `1px solid ${item.accent}`,
                    bgcolor: item.key === 'historico' ? '#f8fbff' : item.key === 'dinamico' ? '#eff6ff' : '#f0f9ff',
                    boxShadow: '0 18px 38px rgba(21,62,105,0.08)',
                    transition: 'transform .22s ease, box-shadow .22s ease, border-color .22s ease',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 24px 50px rgba(21,62,105,0.15)',
                      borderColor: item.accent
                    },
                    '&:before': {
                      content: '""',
                      position: 'absolute',
                      inset: 0,
                      background: `linear-gradient(135deg, ${item.color}24 0%, rgba(255,255,255,.55) 44%, ${item.accent}26 100%)`,
                      pointerEvents: 'none'
                    },
                    '&:after': {
                      content: '""',
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 6,
                      bgcolor: item.accent
                    }
                  }}
                >
                  <CardContent sx={{ p: 1.8, position: 'relative', zIndex: 1, height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <Stack direction="row" spacing={1.1} alignItems="center" justifyContent="space-between">
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                        <Box sx={{ width: 46, height: 46, borderRadius: 2, bgcolor: `${item.color}16`, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                          {item.icon}
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ color: item.color, fontSize: 11.5, fontWeight: 950, textTransform: 'uppercase' }}>{item.title}</Typography>
                          <Typography sx={{ color: '#64748b', fontSize: 11.5, fontWeight: 800 }}>{item.caption}</Typography>
                        </Box>
                      </Stack>
                      <Box sx={{ width: 88, height: 88, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                        <Box component="img" src={item.logo} alt={item.title} sx={{ width: 80, height: 80, objectFit: 'contain', filter: 'drop-shadow(0 10px 18px rgba(21,62,105,0.20))' }} />
                      </Box>
                    </Stack>
                    <Typography sx={{ color: '#0f172a', fontWeight: 950, fontSize: { xs: 34, md: 38 }, lineHeight: 1.05, mt: 1.3 }}>{formatNumber(item.value)}</Typography>
                    <Stack direction="row" spacing={0.7} alignItems="center" sx={{ mt: 0.9 }}>
                      <ArrowForwardRoundedIcon sx={{ color: item.accent, fontSize: 19 }} />
                      <Typography sx={{ color: '#475569', fontSize: 12, fontWeight: 800, lineHeight: 1.35 }}>
                        {item.detail}
                      </Typography>
                    </Stack>
                    <Box sx={{ mt: 'auto', pt: 1.3 }}>
                      <Box sx={{ height: 8, borderRadius: 99, bgcolor: '#e2e8f0', overflow: 'hidden' }}>
                        <Box sx={{ height: 1, width: `${Math.min(100, item.percent || 0)}%`, bgcolor: item.accent, borderRadius: 99, transition: 'width .45s ease' }} />
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Box>
            ))}
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', xl: 'minmax(360px, 0.85fr) minmax(0, 2.15fr)' },
              gap: 1.4,
              width: '100%'
            }}
          >
            <Box>
              <Paper elevation={0} sx={{ p: 1.5, borderRadius: 2.5, border: '1px solid #bfdbfe', bgcolor: '#f8fbff', height: '100%' }}>
                <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="center">
                  <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 15 }}>Composicion general</Typography>
                  <Button data-copy-exclude="true" size="small" variant="outlined" startIcon={<ContentCopyIcon />} onClick={() => handleCopyChartNode(graduadosGeneralCompositionRef.current, 'Composicion general copiada')} sx={GI_OUTLINE_ACTION_BTN_SX}>
                    Copiar grafico
                  </Button>
                </Stack>
                <Box ref={graduadosGeneralCompositionRef} sx={{ height: 300, mt: 1 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={flowItems.filter((item) => item.key !== 'total')} margin={{ top: 24, right: 12, left: 0, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                      <XAxis dataKey="title" tick={{ fontSize: 11, fill: '#334155', fontWeight: 800 }} interval={0} />
                      <YAxis tickFormatter={(v) => v >= 1000 ? `${Math.round(v / 1000)}k` : v} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <RechartsTooltip formatter={(value) => [formatNumber(value), 'Graduados']} />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]} isAnimationActive={false}>
                        {flowItems.filter((item) => item.key !== 'total').map((item) => <Cell key={item.key} fill={item.color} />)}
                        <LabelList dataKey="value" position="top" formatter={(value) => formatNumber(value)} style={{ fontSize: 12, fontWeight: 900, fill: '#0f172a' }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </Paper>
            </Box>
            <Box>
              <Paper elevation={0} sx={{ p: 1.5, borderRadius: 2.5, border: '1px solid #bfdbfe', bgcolor: '#ffffff', height: '100%' }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 15 }}>Programas con mayor total</Typography>
                    {(generalSearchLower || selectedProgramKeys.size > 0) && (
                      <Chip size="small" label={`${rows.length} resultado${rows.length !== 1 ? 's' : ''}`} sx={{ bgcolor: '#dbeafe', color: '#1e40af', fontWeight: 800, fontSize: 11 }} />
                    )}
                  </Stack>
                  <Button data-copy-exclude="true" size="small" variant="outlined" startIcon={<DownloadIconSmall />} onClick={exportGraduadosGeneralTable} sx={GI_OUTLINE_ACTION_BTN_SX}>
                    Exportar datos
                  </Button>
                </Stack>
                <TableContainer sx={{ maxHeight: 300, mt: 1 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow sx={{ '& th': { bgcolor: '#153e69', color: '#ffffff', fontWeight: 950, fontSize: 12, textTransform: 'uppercase' } }}>
                        <TableCell>Programa</TableCell>
                        <TableCell align="right">1984-2019</TableCell>
                        <TableCell align="right">2020+</TableCell>
                        <TableCell align="right">Total</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {rows.map((row) => (
                        <TableRow key={row.programa} hover sx={{ '&:nth-of-type(even) td': { bgcolor: '#f8fafc' } }}>
                          <TableCell sx={{ fontWeight: 800, color: '#0f172a' }}>{row.programa}</TableCell>
                          <TableCell align="right">{formatNumber(row.historico)}</TableCell>
                          <TableCell align="right">{formatNumber(row.dinamico)}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 950, color: GRAD_DARK }}>{formatNumber(row.total)}</TableCell>
                        </TableRow>
                      ))}
                      <TableRow sx={{ '& td': { bgcolor: '#e0f2fe', borderTop: '2px solid #153e69', fontWeight: 950 } }}>
                        <TableCell>Total general</TableCell>
                        <TableCell align="right">{formatNumber(historicoTotal)}</TableCell>
                        <TableCell align="right">{formatNumber(dinamicoTotal)}</TableCell>
                        <TableCell align="right">{formatNumber(totalGeneral)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </Box>
          </Box>
        </Stack>
      );
    };

    const renderGraduadosGeneralFilters = () => {
      if (!graduadosGeneralData) return null;
      const generalAniosOptions = (graduadosGeneralData.aniosDisponibles || []).map((anio) => String(anio));
      const isExplicitNoneAnio = graduadosGeneralAnioFilter === '__NONE__'
        || (Array.isArray(graduadosGeneralAnioFilter) && graduadosGeneralAnioFilter.includes('__NONE__'));
      const selectedAnioValues = graduadosGeneralAnioFilter === 'todos'
        ? []
        : (isExplicitNoneAnio ? ['__NONE__'] : (Array.isArray(graduadosGeneralAnioFilter) ? graduadosGeneralAnioFilter.map(String) : [String(graduadosGeneralAnioFilter)]));

      const generalProgramOptions = (graduadosGeneralData.programas || []).map((row) => row.programa).filter(Boolean);
      const isExplicitNonePrograms = (graduadosGeneralProgramsFilter || []).includes('__NONE__');
      const selectedGeneralProgramValues = isExplicitNonePrograms
        ? ['__NONE__']
        : (graduadosGeneralProgramsFilter || []).filter((item) => generalProgramOptions.includes(item));

      const isAnioFiltered = isExplicitNoneAnio || (generalAniosOptions.length > 0 && selectedAnioValues.length > 0 && selectedAnioValues.length < generalAniosOptions.length);
      const isProgramFiltered = isExplicitNonePrograms || (generalProgramOptions.length > 0 && selectedGeneralProgramValues.length > 0 && selectedGeneralProgramValues.length < generalProgramOptions.length);
      const isSearchFiltered = Boolean(graduadosGeneralSearch.trim());

      const activeGeneralFilterCount = [isAnioFiltered, isProgramFiltered, isSearchFiltered].filter(Boolean).length;

      return (
        <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 1.8 }, border: '1px solid #e2e8f0', borderRadius: 2.5, bgcolor: '#ffffff', width: '100%', boxSizing: 'border-box' }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: '1fr 1fr',
                md: '1.2fr 2.8fr auto'
              },
              gap: 1.5,
              alignItems: 'center',
              width: '100%'
            }}
          >
            <DocFilterPanel
              label="AÑO"
              placeholder="Buscar año..."
              options={generalAniosOptions}
              value={selectedAnioValues}
              onChange={(nextValues) => {
                if (!nextValues || nextValues.length === 0 || nextValues.length === generalAniosOptions.length) {
                  setGraduadosGeneralAnioFilter('todos');
                } else if (nextValues.length === 1) {
                  setGraduadosGeneralAnioFilter(nextValues[0]);
                } else {
                  setGraduadosGeneralAnioFilter(nextValues);
                }
              }}
            />
            <DocFilterPanel
              label="PROGRAMA ACADÉMICO"
              placeholder="Buscar programa..."
              options={generalProgramOptions}
              value={selectedGeneralProgramValues}
              onChange={(nextValues) => setGraduadosGeneralProgramsFilter(nextValues)}
            />
            <Button
              size="small"
              variant="outlined"
              startIcon={<RestartAltRoundedIcon />}
              onClick={() => {
                setGraduadosGeneralAnioFilter('todos');
                setGraduadosGeneralProgramsFilter([]);
                setGraduadosGeneralSearch('');
              }}
              sx={{
                color: '#b42338',
                fontWeight: 850,
                fontSize: 13,
                textTransform: 'none',
                borderRadius: '10px',
                px: 2.2,
                height: 52,
                width: { xs: '100%', md: 'auto' },
                whiteSpace: 'nowrap',
                borderColor: '#fecdd3',
                background: 'linear-gradient(135deg, #fff7f7 0%, #fff1f2 100%)',
                boxShadow: '0 2px 6px rgba(225,29,72,0.06)',
                '&:hover': {
                  borderColor: '#f43f5e',
                  background: 'linear-gradient(135deg, #ffe4e6 0%, #fecdd3 100%)',
                  color: '#9f1239'
                }
              }}
            >
              Restablecer
              {activeGeneralFilterCount > 0 && (
                <Box component="span" sx={{ ml: 0.8, bgcolor: '#b42338', color: '#fff', borderRadius: '50%', width: 18, height: 18, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  {activeGeneralFilterCount}
                </Box>
              )}
            </Button>
          </Box>
        </Paper>
      );
    };

    return (
      <Stack spacing={1.6}>
        <Paper elevation={0} sx={{ p: 1.4, border: '1px solid #dbe6f5', borderRadius: 2.5, bgcolor: '#f8fbff' }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between">
            <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={() => setPoblacionalPanel('hub')}>
              Volver a dashboards Poblacional
            </Button>
            <Chip label="Dashboard de Graduados" sx={{ bgcolor: GRAD_LIGHT, color: GRAD_DARK, fontWeight: 900 }} />
          </Stack>
        </Paper>

        <Paper elevation={0} sx={{ borderRadius: 4, border: '1px solid #cfe0f9', bgcolor: '#ffffff', overflow: 'hidden', boxShadow: '0 18px 42px rgba(15,58,100,0.08)' }}>
          <Stack spacing={0}>
            <Box sx={{ p: { xs: 1.2, md: 1.5 }, bgcolor: '#f8fbff', borderBottom: '1px solid #e2e8f0' }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1 }}>
                {[
                  { key: 'estadistica', label: 'Estadística de graduados', caption: 'Evolución histórica por período', icon: BarChartIcon, color: '#2563eb', gradient: 'linear-gradient(145deg, #2563eb, #1d4ed8 55%, #1e40af)' },
                  { key: 'general', label: 'General de graduados', caption: 'Composición y detalle institucional', icon: GroupsIcon, color: '#0f766e', gradient: 'linear-gradient(145deg, #0f766e, #0d9488 55%, #115e59)' }
                ].map((view) => {
                  const ViewIcon = view.icon;
                  const active = graduadosDashboardView === view.key;
                  return (
                    <Button
                      key={view.key}
                      onClick={() => setGraduadosDashboardView(view.key)}
                      aria-pressed={active}
                      sx={{
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        borderRadius: 2.5,
                        px: 1.5,
                        py: 1.25,
                        minHeight: 62,
                        border: `1px solid ${active ? view.color : '#dbe6f5'}`,
                        bgcolor: active ? `${view.color}0d` : '#ffffff',
                        color: active ? view.color : '#334155',
                        textTransform: 'none',
                        boxShadow: active ? `0 10px 24px ${view.color}1f` : '0 1px 2px rgba(15,23,42,0.04)',
                        transition: 'all .2s ease',
                        '&:hover': { bgcolor: `${view.color}10`, borderColor: view.color, color: view.color, transform: 'translateY(-1px)', boxShadow: `0 12px 24px ${view.color}22` }
                      }}
                    >
                      <Box sx={{ width: 38, height: 38, borderRadius: 2, display: 'grid', placeItems: 'center', mr: 1.35, flex: '0 0 auto', color: active ? '#ffffff' : view.color, background: active ? view.gradient : `${view.color}12`, boxShadow: active ? `0 8px 18px ${view.color}32` : 'none' }}>
                        <ViewIcon sx={{ fontSize: 21 }} />
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 950, fontSize: 14, lineHeight: 1.15 }}>{view.label}</Typography>
                        <Typography sx={{ color: active ? view.color : '#64748b', fontSize: 11.5, mt: 0.35, lineHeight: 1.2 }}>{view.caption}</Typography>
                      </Box>
                    </Button>
                  );
                })}
              </Box>
            </Box>

            {graduadosDashboardView === 'estadistica' && (
              <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 1.8 }, border: '1px solid #e2e8f0', borderRadius: 2.5, bgcolor: '#ffffff', width: '100%', boxSizing: 'border-box' }}>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: '1fr',
                      sm: '1fr 1fr',
                      md: '1.2fr 1.5fr 2.8fr auto'
                    },
                    gap: 1.5,
                    alignItems: 'center',
                    width: '100%'
                  }}
                >
                  <DocFilterPanel
                    label="AÑO"
                    placeholder="Buscar año..."
                    options={allYears}
                    value={activeStatsFilters.anios}
                    onChange={(nextValues) => handleMultiFilterChange('anios', nextValues)}
                  />
                  <DocFilterPanel
                    label="PERÍODO"
                    placeholder="Buscar período..."
                    options={periodFilterOptions}
                    value={activeStatsFilters.periodos}
                    onChange={(nextValues) => handleMultiFilterChange('periodos', nextValues)}
                  />
                  <DocFilterPanel
                    label="PROGRAMA ACADÉMICO"
                    placeholder="Buscar programa..."
                    options={dynamicProgramaOptions}
                    value={visibleProgramValues}
                    onChange={(nextValues) => handleMultiFilterChange('programas', nextValues)}
                  />
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<RestartAltRoundedIcon />}
                    onClick={() => {
                      resetActiveStatsFilters();
                      setGraduadosChartPeriodFilter('');
                      setGraduadosNivelFilter('todos');
                    }}
                    sx={{
                      color: '#b42338',
                      fontWeight: 850,
                      fontSize: 13,
                      textTransform: 'none',
                      borderRadius: '10px',
                      px: 2.2,
                      height: 52,
                      width: { xs: '100%', md: 'auto' },
                      whiteSpace: 'nowrap',
                      borderColor: '#fecdd3',
                      background: 'linear-gradient(135deg, #fff7f7 0%, #fff1f2 100%)',
                      boxShadow: '0 2px 6px rgba(225,29,72,0.06)',
                      '&:hover': {
                        borderColor: '#f43f5e',
                        background: 'linear-gradient(135deg, #ffe4e6 0%, #fecdd3 100%)',
                        color: '#9f1239'
                      }
                    }}
                  >
                    Restablecer
                    {activeGraduadosSegmentCount > 0 && (
                      <Box component="span" sx={{ ml: 0.8, bgcolor: '#b42338', color: '#fff', borderRadius: '50%', width: 18, height: 18, fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        {activeGraduadosSegmentCount}
                      </Box>
                    )}
                  </Button>
                </Box>
              </Paper>
            )}
            {graduadosDashboardView === 'general' && (
              <Box sx={{ p: { xs: 1.4, md: 1.8 }, bgcolor: '#f8fbff', borderBottom: '1px solid #dbe6f5' }}>
                {renderGraduadosGeneralFilters()}
              </Box>
            )}
            <Box sx={{ p: { xs: 1.6, md: 2 } }}>
            {graduadosDashboardView === 'general' ? (
              renderGraduadosGeneralDashboard()
            ) : isSeriesInitialLoad ? (
              <Typography sx={{ py: 4, textAlign: 'center', color: '#334155' }}>Cargando dashboard...</Typography>
            ) : trendData.length === 0 ? (
              <Typography sx={{ py: 4, textAlign: 'center', color: '#334155' }}>No hay datos para los filtros seleccionados.</Typography>
            ) : (
              <>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between">
                  {graduadosChartPeriodFilter ? (
                    <Chip
                      size="small"
                      label={`Periodo seleccionado: ${formatAcademicPeriodLabel(graduadosChartPeriodFilter)}`}
                      onDelete={() => setGraduadosChartPeriodFilter('')}
                      sx={{ bgcolor: '#dbeafe', color: GRAD_DARK, fontWeight: 900, border: '1px solid #bfdbfe', alignSelf: { xs: 'flex-start', sm: 'center' } }}
                    />
                  ) : (
                    <Typography sx={{ color: '#64748b', fontSize: 11.5, fontWeight: 700 }}>
                      Haz clic en una barra o punto para filtrar la tabla sin ocultar la serie historica.
                    </Typography>
                  )}
                  {graduadosChartPeriodFilter && (
                    <Typography sx={{ color: '#94a3b8', fontSize: 11.5, fontWeight: 700 }}>
                      Clic nuevamente sobre el periodo para quitar el filtro.
                    </Typography>
                  )}
                </Stack>
                {hasSingleYear && (
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.1 }}>
                    {[
                      { label: `Primer semestre ${singleYear}`, value: singleYearTotals[0]?.total || 0, helper: singleYearTotals[0]?.label || `${singleYear} IP`, color: GRAD_COLOR },
                      { label: `Segundo semestre ${singleYear}`, value: singleYearTotals[1]?.total || 0, helper: singleYearTotals[1]?.label || `${singleYear} IIP`, color: '#2f6df6' },
                      { label: 'Total general', value: totalGeneralGraduados, helper: `Año ${singleYear}`, color: '#0f3a64' }
                    ].map((item) => (
                      <Paper
                        key={item.label}
                        elevation={0}
                        sx={{
                          p: 1.55,
                          borderRadius: 2.6,
                          border: '1px solid #dbe6f5',
                          bgcolor: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1.2,
                          boxShadow: '0 12px 28px rgba(15,23,42,0.05)'
                        }}
                      >
                        <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: `${item.color}16`, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                          <SchoolGradIcon sx={{ color: item.color, fontSize: 24 }} />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ color: '#64748b', fontSize: 11.5, fontWeight: 900, textTransform: 'uppercase' }}>{item.label}</Typography>
                          <Typography sx={{ color: '#0f172a', fontWeight: 950, fontSize: 28, lineHeight: 1.05, mt: 0.35 }}>{formatNumber(item.value)}</Typography>
                          <Typography sx={{ color: item.color, fontSize: 12, fontWeight: 800, mt: 0.35 }}>{item.helper}</Typography>
                        </Box>
                      </Paper>
                    ))}
                  </Box>
                )}

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '1fr',
                    gap: 1.4,
                    width: '100%'
                  }}
                >
                    <Paper elevation={0} sx={{ p: 1.4, borderRadius: 2.5, border: '1px solid #dbe6f5', height: '100%' }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }}>
                        <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 15 }}>Graduados por periodo</Typography>
                        <Button data-copy-exclude="true" size="small" variant="outlined" startIcon={<ContentCopyIcon />} onClick={() => handleCopyChartNode(graduadosBarChartRef.current, 'Grafico de graduados copiado')} sx={GI_OUTLINE_ACTION_BTN_SX}>
                          Copiar grafico
                        </Button>
                      </Stack>
                      <Box ref={graduadosBarChartRef} sx={{ mt: 1, width: '100%' }}>
                      <Box sx={{ height: { xs: 380, md: 470 }, width: '100%' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={trendData} margin={{ top: 26, right: 18, bottom: 4, left: 4 }} barCategoryGap="18%">
                            <defs>
                              <linearGradient id="gradBarBlue" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#2f6df6" stopOpacity={1} />
                                <stop offset="100%" stopColor="#1e5a96" stopOpacity={0.94} />
                              </linearGradient>
                              <linearGradient id="gradBarSelected" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#60a5fa" stopOpacity={1} />
                                <stop offset="100%" stopColor="#153e69" stopOpacity={1} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                            <XAxis dataKey="periodDisplay" tick={false} axisLine={{ stroke: '#cbd5e1' }} height={10} padding={{ left: 0, right: 0 }} />
                            <YAxis tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v} tick={{ fontSize: 14, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} width={54} />
                            <RechartsTooltip formatter={(value) => [formatNumber(value), 'Graduados']} />
                            <Bar dataKey="graduados" radius={[6, 6, 0, 0]} maxBarSize={48} cursor="pointer" onClick={(_, index) => toggleGraduadosChartPeriod(trendData[index]?.periodLabel)} isAnimationActive={false}>
                              {trendData.map((entry) => {
                                const selected = isGraduadosPeriodSelected(entry.periodLabel);
                                const dimmed = isGraduadosPeriodDimmed(entry.periodLabel);
                                return (
                                  <Cell
                                    key={`grad-bar-${entry.periodLabel}`}
                                    fill={selected ? 'url(#gradBarSelected)' : 'url(#gradBarBlue)'}
                                    opacity={dimmed ? 0.28 : 1}
                                    stroke={selected ? '#153e69' : 'none'}
                                    strokeWidth={selected ? 2 : 0}
                                  />
                                );
                              })}
                              <LabelList dataKey="graduados" position="top" formatter={(value) => formatNumber(value)} style={{ fontSize: 15, fill: GRAD_DARK, fontWeight: 900 }} />
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                      {renderGraduadosPeriodAxis(trendData)}
                      </Box>
                    </Paper>
                    <Paper elevation={0} sx={{ p: 1.4, borderRadius: 2.5, border: '1px solid #dbe6f5', height: '100%' }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }}>
                        <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 15 }}>Tendencia de graduados</Typography>
                        <Button data-copy-exclude="true" size="small" variant="outlined" startIcon={<ContentCopyIcon />} onClick={() => handleCopyChartNode(graduadosLineChartRef.current, 'Tendencia de graduados copiada')} sx={GI_OUTLINE_ACTION_BTN_SX}>
                          Copiar grafico
                        </Button>
                      </Stack>
                      <Box ref={graduadosLineChartRef} sx={{ mt: 1, width: '100%' }}>
                      <Box sx={{ height: { xs: 380, md: 470 }, width: '100%' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={trendData} margin={{ top: 26, right: 22, bottom: 4, left: 4 }}>
                            <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                            <XAxis dataKey="periodDisplay" tick={false} axisLine={{ stroke: '#cbd5e1' }} height={10} />
                            <YAxis tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                            <RechartsTooltip formatter={(value) => [formatNumber(value), 'Graduados']} labelFormatter={(label) => `Periodo ${label}`} />
                            <Line type="linear" dataKey="graduados" name="Graduados" stroke={GRAD_COLOR} strokeWidth={3} dot={renderGraduadosTrendDot} activeDot={renderGraduadosTrendDot} isAnimationActive={false}>
                              <LabelList dataKey="graduados" content={renderGraduadosLineLabel} />
                            </Line>
                          </LineChart>
                        </ResponsiveContainer>
                      </Box>
                      {renderGraduadosPeriodAxis(trendData)}
                      </Box>
                    </Paper>
                </Box>

                <Paper elevation={0} sx={{ p: 1.4, borderRadius: 2.5, border: '1px solid #dbe6f5' }}>
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} alignItems={{ xs: 'stretch', md: 'center' }} justifyContent="space-between">
                    <Box>
                      <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 15 }}>Tabla de graduados</Typography>
                      <Typography sx={{ color: '#64748b', fontSize: 12.5, fontWeight: 700, mt: 0.25 }}>
                        Ordenada de mayor a menor por graduados.
                      </Typography>
                    </Box>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'stretch', sm: 'center' }}>
                      <Button size="small" variant="outlined" startIcon={<DownloadIconSmall />} onClick={exportGraduadosTable} sx={GI_OUTLINE_ACTION_BTN_SX}>
                        Exportar datos
                      </Button>
                      <ToggleButtonGroup
                        exclusive
                        size="small"
                        value={graduadosNivelFilter}
                        onChange={(_, next) => {
                          if (next) setGraduadosNivelFilter(next);
                        }}
                        sx={{
                          p: 0.35,
                          borderRadius: 2.4,
                          bgcolor: '#f8fafc',
                          border: '1px solid #dbe6f5',
                          alignSelf: { xs: 'stretch', md: 'center' },
                          '& .MuiToggleButton-root': {
                            flex: { xs: 1, md: 'initial' },
                            px: 2,
                            py: 0.75,
                            border: 0,
                            borderRadius: '14px !important',
                            fontWeight: 900,
                            color: '#475569',
                            textTransform: 'none'
                          },
                          '& .Mui-selected': {
                            bgcolor: `${GRAD_LIGHT} !important`,
                            color: `${GRAD_DARK} !important`,
                            boxShadow: '0 8px 18px rgba(21,62,105,0.14)'
                          }
                        }}
                      >
                        <ToggleButton value="todos">Todos</ToggleButton>
                        <ToggleButton value="pregrado">Pregrado</ToggleButton>
                        <ToggleButton value="posgrado">Posgrado</ToggleButton>
                      </ToggleButtonGroup>
                    </Stack>
                  </Stack>
                  <TableContainer sx={{ maxHeight: 430, mt: 1 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow sx={{ '& th': { bgcolor: '#153e69', color: '#ffffff', fontWeight: 950, fontSize: 12.5, textTransform: 'uppercase', py: 0.8 } }}>
                          <TableCell>Año</TableCell>
                          <TableCell>Periodo</TableCell>
                          <TableCell>Nivel</TableCell>
                          <TableCell>Programa</TableCell>
                          <TableCell align="right">Graduados</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {tableRows.map((row) => (
                          <TableRow
                            key={`${row.periodLabel}-${row.programa}`}
                            hover
                            sx={{ '&:nth-of-type(even) td': { bgcolor: '#f1f5f9' } }}
                          >
                            <TableCell sx={{ fontWeight: 700 }}>{row.anio}</TableCell>
                            <TableCell sx={{ fontWeight: 800 }}>{row.periodo}</TableCell>
                            <TableCell>
                              <Chip
                                size="small"
                                label={row.nivel}
                                sx={{
                                  height: 22,
                                  fontWeight: 900,
                                  fontSize: 11,
                                  bgcolor: row.nivel === 'Posgrado' ? '#e0f2fe' : GRAD_LIGHT,
                                  color: row.nivel === 'Posgrado' ? '#0f3a64' : GRAD_DARK
                                }}
                              />
                            </TableCell>
                            <TableCell sx={{ fontWeight: 700 }}>{String(row.programa || '').toLocaleUpperCase('es-CO')}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 900, color: GRAD_DARK }}>{formatNumber(row.graduados)}</TableCell>
                          </TableRow>
                        ))}
                        <TableRow sx={{ '& td': { bgcolor: '#eaf3ff', fontWeight: 950, borderTop: '2px solid #153e69' } }}>
                          <TableCell colSpan={4}>Total general</TableCell>
                          <TableCell align="right" sx={{ color: GRAD_DARK }}>{formatNumber(totalGeneralGraduados)}</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Paper>
              </>
            )}
            </Box>
          </Stack>
        </Paper>

      </Stack>
    );
  };

  const handleDownloadIntegralPdf = async () => {
    if (!selectedIntegralProgram) {
      enqueueSnackbar('Por favor selecciona un programa académico para exportar el informe integral.', { variant: 'warning' });
      return;
    }
    if (selectedIntegralYears.length === 1 && selectedIntegralYears[0] === '__NONE__') {
      enqueueSnackbar('Por favor selecciona al menos un año para el informe integral.', { variant: 'warning' });
      return;
    }
    setGeneratingIntegralPdf(true);
    try {
      const isAll = !selectedIntegralYears.length;
      const aniosParam = isAll ? null : selectedIntegralYears.filter((y) => y !== '__NONE__').join(',');
      const response = await gestionInformacionService.downloadInformeIntegralProgramaPdf(selectedIntegralProgram, aniosParam);
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      const cleanSlug = selectedIntegralProgram
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      const yearSuffix = aniosParam ? `_anios_${aniosParam.replace(/,/g, '_')}` : '';
      link.download = `informe_integral_${cleanSlug}${yearSuffix}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      enqueueSnackbar(`Informe integral PDF de ${selectedIntegralProgram} descargado exitosamente.`, { variant: 'success' });
    } catch (requestError) {
      let message = 'No fue posible generar el informe PDF integral.';
      const blob = requestError?.response?.data;
      if (blob instanceof Blob) {
        try {
          message = JSON.parse(await blob.text())?.message || message;
        } catch (_) {}
      } else if (requestError?.response?.data?.message) {
        message = requestError.response.data.message;
      }
      enqueueSnackbar(message, { variant: 'error' });
    } finally {
      setGeneratingIntegralPdf(false);
    }
  };

  const renderPoblacionalHub = () => (
    <Stack spacing={2.2}>
      <Paper elevation={0} sx={{ p: 2, border: '1px solid #dbe6f5', borderRadius: 3, background: 'linear-gradient(120deg, #f8fbff 0%, #eef6ff 100%)' }}>
        <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.8} justifyContent="space-between" alignItems={{ xs: 'stretch', lg: 'center' }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={returnToCards}>Volver a tarjetas</Button>
            <Chip label="Módulo Poblacional" color="primary" variant="outlined" />
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="center" sx={{ width: { xs: '100%', lg: 'auto' } }}>
            <Box sx={{ width: { xs: '100%', sm: 175, md: 195 } }}>
              <DocFilterPanel
                label="AÑOS"
                placeholder="Buscar año..."
                options={['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026']}
                value={selectedIntegralYears}
                onChange={(nextYears) => setSelectedIntegralYears(nextYears)}
                accentColor="#082b66"
              />
            </Box>
            <Autocomplete
              size="small"
              options={ACADEMIC_PROGRAMS.map((p) => p.name)}
              value={selectedIntegralProgram || null}
              onChange={(_, newValue) => setSelectedIntegralProgram(newValue || '')}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Programa para informe integral"
                  placeholder="Selecciona programa académico..."
                  sx={{
                    bgcolor: '#ffffff',
                    borderRadius: 1.5,
                    '& .MuiOutlinedInput-root': { minHeight: 52 }
                  }}
                />
              )}
              sx={{ minWidth: { xs: '100%', sm: 280, md: 340 } }}
            />
            <Button
              variant="contained"
              disabled={generatingIntegralPdf}
              onClick={handleDownloadIntegralPdf}
              startIcon={generatingIntegralPdf ? <CircularProgress size={18} color="inherit" /> : <PictureAsPdfIcon />}
              sx={{
                bgcolor: '#082b66',
                '&:hover': { bgcolor: '#061f4a' },
                color: '#ffffff',
                borderRadius: 2,
                px: 2.4,
                minHeight: 52,
                height: 52,
                whiteSpace: 'nowrap',
                fontWeight: 700,
                textTransform: 'none',
                boxShadow: '0 4px 12px rgba(8, 43, 102, 0.2)'
              }}
            >
              {generatingIntegralPdf ? 'Generando PDF Integral...' : 'Exportar informe PDF integral'}
            </Button>
          </Stack>
        </Stack>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 1.2, md: 1.8 },
          borderRadius: 3,
          border: '1px solid #e2e8f0',
          bgcolor: '#f8fbff'
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gap: { xs: 1.2, md: 1.6, xl: 1.8 },
            gridTemplateColumns: {
              xs: '1fr',
              md: 'repeat(2, minmax(0, 1fr))',
              xl: 'repeat(3, minmax(0, 1fr))'
            },
            alignItems: 'stretch'
          }}
        >
        {visiblePoblacionalDashboardCards.map((card, index) => {
          const totalCards = visiblePoblacionalDashboardCards.length;
          const remainingDesktop = totalCards % 3;
          const remainingTablet = totalCards % 2;
          const isLastSingleDesktop = remainingDesktop === 1 && index === totalCards - 1;
          const isLastSingleTablet = remainingTablet === 1 && index === totalCards - 1;
          return (
            <Paper
              key={`pob-hub-${card.key}`}
              elevation={0}
              sx={{
                p: { xs: 1.4, md: 1.55, xl: 1.7 },
                borderRadius: 3.2,
                border: '1px solid #d7e4fb',
                background: 'linear-gradient(165deg, #ffffff 0%, #f7fbff 100%)',
                minHeight: { xs: 204, md: 214, xl: 220 },
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 6px 20px rgba(15, 23, 42, 0.04)',
                transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
                gridColumn: {
                  md: isLastSingleTablet ? 'span 2' : 'auto',
                  xl: isLastSingleDesktop ? 'span 3' : (isLastSingleTablet ? 'auto' : 'auto')
                },
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: '0 12px 28px rgba(37, 99, 235, 0.10)',
                  borderColor: '#bcd0f7'
                }
              }}
            >
              <Box sx={{ minHeight: { xs: 114, md: 120 }, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: `${card.color}16`, color: card.color, display: 'grid', placeItems: 'center', mb: 0.9, border: `1px solid ${card.color}22` }}>
                  <InsightsIcon />
                </Box>
                <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: { xs: 17, md: 17.5, xl: 18 }, lineHeight: 1.08, letterSpacing: '-0.02em' }}>
                  {card.title}
                </Typography>
                <Typography
                  sx={{
                    mt: 0.55,
                    color: '#475569',
                    fontSize: { xs: 13.5, xl: 14 },
                    lineHeight: 1.28,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}
                >
                  {card.description}
                </Typography>
                <Box sx={{ mt: 0.8 }}>
                  <Chip
                    size="small"
                    label={
                      card.type === 'analytics'
                        ? 'Disponible'
                        : card.type === 'embedded_saber_pro'
                          ? 'Integrado'
                          : card.type === 'summary'
                            ? 'Consolidado'
                            : 'Estructura base'
                    }
                    sx={{
                      height: 24,
                      fontWeight: 700,
                      bgcolor: `${card.color}12`,
                      color: card.color,
                      border: `1px solid ${card.color}26`
                    }}
                  />
                </Box>
              </Box>
              <Button
                sx={{
                  mt: 1.1,
                  minHeight: 40,
                  borderRadius: 999,
                  textTransform: 'none',
                  fontWeight: 800,
                  fontSize: 14,
                  letterSpacing: '-0.01em',
                  background: 'linear-gradient(135deg,#3b82f6,#2563eb)',
                  boxShadow: '0 8px 18px rgba(37,99,235,.22)'
                }}
                variant="contained"
                onClick={() => {
                  if (card.type === 'analytics') {
                    setStatSection(card.key);
                    setPoblacionalPanel('analytics');
                    return;
                  }
                  setPoblacionalPanel(card.key);
                }}
              >
                Abrir dashboard
              </Button>
            </Paper>
          );
        })}
        </Box>
      </Paper>
    </Stack>
  );

  const openContextoExternoDataManagement = (lista = '') => {
    if (!canManageBasesInView || !canViewDatabaseData) {
      enqueueSnackbar('No tienes permisos para gestionar la base de datos de Contexto Externo.', { variant: 'warning' });
      return;
    }

    setBaseSeleccionada('poblacional');
    setSubBaseSeleccionada('Contexto Externo');
    setSubSubBaseSeleccionada(lista);
    setDatabaseCenterTab('data');
    setDatabaseDataView(canImportDatabaseData ? 'import' : 'catalog');
    setSelectedCard(null);
    setMenuView('gestion_bases');
  };

  const renderContextoExternoLanding = () => {
    const cards = [
      {
        key: 'gestion',
        title: 'Gestión de Contexto Externo General',
        description: 'Descarga la plantilla unificada y carga la base que alimenta exclusivamente este dashboard.',
        buttonLabel: 'Gestionar base general',
        icon: UploadFileIcon,
        color: '#0891b2',
        lightColor: '#ecfeff',
        gradient: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)',
        shadow: 'rgba(8,145,178,0.18)',
        onClick: () => openContextoExternoDataManagement('CONTEXTO EXTERNO GENERAL')
      },
      {
        key: 'estadistica',
        title: 'Estadística de Contexto Externo',
        description: 'Dashboard interactivo con indicadores, gráficas y filtros para analizar la oferta nacional, regional y las series históricas externas.',
        buttonLabel: 'Abrir dashboard',
        icon: InsightsIcon,
        color: '#2563eb',
        lightColor: '#eff6ff',
        gradient: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
        shadow: 'rgba(37,99,235,0.18)',
        onClick: () => setPoblacionalPanel('contexto_externo_estadistica')
      }
    ];

    return (
      <Fade in timeout={300}>
        <Stack spacing={2.5}>
          <Paper elevation={0} sx={{ p: 1.4, border: '1px solid #dbe6f5', borderRadius: 2.5, bgcolor: '#f8fbff' }}>
            <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={() => setPoblacionalPanel('hub')} sx={{ fontWeight: 800 }}>
              Volver a dashboards Poblacional
            </Button>
          </Paper>

          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, md: 2.5 },
              borderRadius: 3.5,
              background: 'linear-gradient(135deg, #0f766e 0%, #0ea5a4 100%)',
              boxShadow: '0 6px 20px rgba(15, 23, 42, 0.08)',
              color: '#fff'
            }}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: 'rgba(255,255,255,.15)', display: 'grid', placeItems: 'center' }}>
                <PublicIcon sx={{ fontSize: 28 }} />
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 900, fontSize: { xs: 20, md: 22 }, lineHeight: 1.1 }}>
                  Contexto Externo
                </Typography>
                <Typography sx={{ color: 'rgba(255,255,255,.86)', fontSize: 13.5, mt: 0.5 }}>
                  Gestión y análisis de información externa para la comparación institucional.
                </Typography>
              </Box>
            </Stack>
          </Paper>

          <Box>
            <Typography variant="h5" sx={{ fontWeight: 900, color: '#0f172a', mb: 3.5, mt: 1.5, textAlign: 'center', letterSpacing: -0.5 }}>
              Seleccione un submódulo para ingresar
            </Typography>

            <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, maxWidth: 820, mx: 'auto', px: 1 }}>
              {cards.map((card) => {
                const Icon = card.icon;
                return (
                  <Paper
                    key={card.key}
                    elevation={0}
                    onClick={card.onClick}
                    sx={{
                      p: { xs: 3.5, md: 4.5 },
                      minHeight: 420,
                      borderRadius: 5,
                      border: '1px solid #e2e8f0',
                      background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
                      boxShadow: '0 10px 25px rgba(15,23,42,.03)',
                      cursor: 'pointer',
                      transition: 'all .3s cubic-bezier(.4,0,.2,1)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      textAlign: 'center',
                      '&:hover': {
                        transform: 'translateY(-6px)',
                        boxShadow: `0 25px 50px ${card.shadow}`,
                        borderColor: card.color,
                        '& .contexto-icon': { background: card.gradient, color: '#fff', transform: 'scale(1.08) rotate(4deg)' },
                        '& .contexto-action': { background: card.gradient, boxShadow: `0 8px 22px ${card.shadow}` }
                      }
                    }}
                  >
                    <Box
                      className="contexto-icon"
                      sx={{
                        width: 84,
                        height: 84,
                        borderRadius: 4.5,
                        bgcolor: card.lightColor,
                        color: card.color,
                        display: 'grid',
                        placeItems: 'center',
                        transition: 'all .3s ease',
                        boxShadow: `0 12px 24px ${card.shadow}`
                      }}
                    >
                      <Icon sx={{ fontSize: 38 }} />
                    </Box>
                    <Typography sx={{ mt: 4, color: card.key === 'gestion' ? '#164e63' : '#1e3a8a', fontWeight: 900, fontSize: 20, lineHeight: 1.2 }}>
                      {card.title}
                    </Typography>
                    <Typography sx={{ mt: 2.2, color: '#64748b', fontSize: 15, lineHeight: 1.55, maxWidth: 300 }}>
                      {card.description}
                    </Typography>
                    <Button
                      className="contexto-action"
                      variant="contained"
                      onClick={(event) => { event.stopPropagation(); card.onClick(); }}
                      sx={{ mt: 'auto', pt: 1.15, pb: 1.15, px: 3.5, borderRadius: 999, textTransform: 'none', fontWeight: 900, background: card.gradient, boxShadow: `0 6px 16px ${card.shadow}` }}
                    >
                      {card.buttonLabel}
                    </Button>
                  </Paper>
                );
              })}
            </Box>
          </Box>
        </Stack>
      </Fade>
    );
  };

  const renderPoblacionalPlaceholderPanel = ({ title, description, templateHint, hideToolbar = false, filterEmptyState = false }) => (
    <Stack spacing={2}>
      {!hideToolbar && (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.6, md: 2 },
            border: '1px solid #d7e3f7',
            borderRadius: 3,
            background: 'linear-gradient(135deg, #f8fbff 0%, #eef4ff 55%, #f7fbff 100%)'
          }}
        >
          <Stack
            direction={{ xs: 'column', lg: 'row' }}
            spacing={1.2}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', lg: 'center' }}
          >
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={() => setPoblacionalPanel('hub')}>
                Volver a dashboards Poblacional
              </Button>
              <Chip label="Estructura base" color="warning" variant="outlined" />
              <Chip label="Pendiente de datos" sx={{ bgcolor: '#fff7ed', color: '#c2410c', fontWeight: 700 }} />
            </Stack>
            <Typography variant="body2" sx={{ color: '#64748b', fontWeight: 600 }}>
              Importa la plantilla para activar visualizaciones y KPIs
            </Typography>
          </Stack>
        </Paper>
      )}

      {filterEmptyState ? (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.2, md: 3 },
            borderRadius: 3,
            border: '1px solid #dbe8fb',
            bgcolor: '#f8fbff'
          }}
        >
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.6} alignItems={{ xs: 'flex-start', md: 'center' }}>
            <Box
              sx={{
                width: 52,
                height: 52,
                borderRadius: 2.5,
                bgcolor: '#eaf2ff',
                color: '#1559c6',
                display: 'grid',
                placeItems: 'center',
                border: '1px solid #cfe0f8'
              }}
            >
              <BarChartIcon />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 900, fontSize: { xs: 20, md: 24 }, color: '#0f172a', lineHeight: 1.15 }}>
                {title}
              </Typography>
              <Typography sx={{ color: '#52657c', mt: 0.6, maxWidth: 820 }}>
                {description}
              </Typography>
              <Chip
                size="small"
                label={templateHint}
                sx={{ mt: 1.2, bgcolor: '#dbeafe', color: '#075cc7', fontWeight: 900 }}
              />
            </Box>
          </Stack>
        </Paper>
      ) : (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 2.4 },
            borderRadius: 3,
            border: '1px solid #e2e8f0',
            background: 'linear-gradient(180deg, #ffffff 0%, #fbfdff 100%)',
            overflow: 'hidden'
          }}
        >
          <Grid container spacing={2}>
            <Grid item xs={12} lg={7}>
              <Stack spacing={1.1}>
                <Typography sx={{ fontWeight: 900, fontSize: { xs: 22, md: 28 }, color: '#0f172a', lineHeight: 1.15 }}>
                  {title}
                </Typography>
                <Typography sx={{ color: '#475569', maxWidth: 680 }}>
                  {description}
                </Typography>

                <Grid container spacing={1.2} sx={{ mt: 0.2 }}>
                  {[
                    { label: 'Estado del tablero', value: 'Esperando importacion', tone: '#f59e0b' },
                    { label: 'Plantilla', value: 'Disponible', tone: '#2563eb' },
                    { label: 'Visualizacion', value: 'Se activa con datos', tone: '#0f766e' }
                  ].map((item) => (
                    <Grid item xs={12} sm={4} key={item.label}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1.2,
                          borderRadius: 2,
                          border: '1px solid #e5edf6',
                          bgcolor: '#fff'
                        }}
                      >
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 700 }}>
                          {item.label}
                        </Typography>
                        <Typography sx={{ mt: 0.35, color: '#0f172a', fontWeight: 800, fontSize: 14 }}>
                          {item.value}
                        </Typography>
                        <Box sx={{ mt: 0.8, height: 4, borderRadius: 999, bgcolor: `${item.tone}20` }}>
                          <Box sx={{ width: '100%', height: '100%', borderRadius: 999, bgcolor: item.tone }} />
                        </Box>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              </Stack>
            </Grid>

            <Grid item xs={12} lg={5}>
              <Paper
                elevation={0}
                sx={{
                  p: 1.6,
                  borderRadius: 2.4,
                  border: '1px dashed #a7b8d0',
                  bgcolor: '#f8fbff',
                  height: '100%'
                }}
              >
                <Typography sx={{ fontWeight: 800, color: '#1e293b', mb: 0.8 }}>
                  Plantilla base lista para importar
                </Typography>
                <Typography variant="body2" sx={{ color: '#5b6b80', mb: 1.1 }}>
                  {templateHint}
                </Typography>
                <Divider sx={{ my: 1.1 }} />
                <Stack spacing={0.9}>
                  {[
                    'Ve a "Gestion de bases de datos" > Poblacional.',
                    'Selecciona la subbase correspondiente y carga el archivo Excel.',
                    'Vuelve a este dashboard para ver KPIs, tendencias y comparativos.'
                  ].map((step, idx) => (
                    <Stack key={step} direction="row" spacing={1} alignItems="flex-start">
                      <Chip
                        size="small"
                        label={idx + 1}
                        sx={{ height: 22, minWidth: 22, fontWeight: 800, bgcolor: '#dbeafe', color: '#1d4ed8' }}
                      />
                      <Typography variant="body2" sx={{ color: '#475569', pt: 0.15 }}>
                        {step}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Paper>
            </Grid>
          </Grid>
        </Paper>
      )}
    </Stack>
  );

  const renderDesercionDashboardPanel = () => {
    const parsed = desercionRows.map((row) => {
      const meta = parseObservacionesToMap(row.observaciones);
      return {
        ...row,
        tipo: String(meta.tipo || 'SIN TIPO').trim().toUpperCase(),
        periodoRef: meta.periodo_ref || '',
        corte: String(meta.corte || '').trim(),
        corteNorm: String(meta.corte || '').trim().toUpperCase(),
        metric: normalizeMetricKey(row.indicador),
        valorNum: normalizeNumber(row.valor)
      };
    });

    const programas = Array.from(new Set(parsed.map((r) => String(r.programa || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'es'));
    const tipoOrder = { PERIODO: 1, COHORTE: 2, ANUAL: 3 };
    const tipos = ['Todos', ...Array.from(new Set(parsed.map((r) => r.tipo).filter(Boolean)))
      .sort((a, b) => (tipoOrder[a] || 99) - (tipoOrder[b] || 99) || a.localeCompare(b, 'es'))];
    const tipoActivo = String(desercionUi.tipo || 'Todos').trim().toUpperCase();
    const corteCohorteActivo = String(desercionUi.corteCohorte || 'Todos').trim().toUpperCase();
    const isAnnualView = tipoActivo === 'ANUAL';
    const getDesercionSeriesLabel = (row) => {
      if (isAnnualView) return String(Number(row.anio) || '').trim() || 'Sin año';
      return formatDesercionPeriodDisplay(row.periodoRef, row.anio);
    };
    const getDesercionSeriesOrder = (row) => {
      if (isAnnualView) return (Number(row.anio) || 0) * 10;
      const rawPeriod = String(row.periodoRef || '').trim() || `${row.anio || ''}`.trim() || 'Sin periodo';
      const parsedPeriod = parseDesercionPeriodReference(rawPeriod, row.anio);
      return (parsedPeriod.year || 0) * 10 + (parsedPeriod.slot || 1);
    };
    const filteredByMain = parsed.filter((r) =>
      (!desercionUi.programa || r.programa === desercionUi.programa) &&
      (tipoActivo === 'TODOS' || r.tipo === tipoActivo)
    );
    const cortesCohorte = Array.from(new Set(
      filteredByMain
        .filter((r) => r.tipo === 'COHORTE')
        .map((r) => String(r.corte || '').trim())
        .filter(Boolean)
    )).sort((a, b) => a.localeCompare(b, 'es'));

    const periodCatalogMap = new Map();
    filteredByMain
      .filter((r) => tipoActivo !== 'COHORTE' || corteCohorteActivo === 'TODOS' || r.corteNorm === corteCohorteActivo)
      .forEach((r) => {
        const normalizedLabel = getDesercionSeriesLabel(r);
        const order = getDesercionSeriesOrder(r);
        const existing = periodCatalogMap.get(normalizedLabel);
        if (!existing || order > existing.order) {
          periodCatalogMap.set(normalizedLabel, {
            label: normalizedLabel,
            rawLabel: normalizedLabel,
            order
          });
        }
      });
    const periodOptions = Array.from(periodCatalogMap.values()).sort((a, b) => a.order - b.order);
    const selectedPeriods = (desercionUi.periodos || []).filter((item) => periodOptions.some((opt) => opt.label === item));
    const hasSelectedPeriodFilter = selectedPeriods.length > 0;

    const filtered = filteredByMain.filter((r) => {
      if (!hasSelectedPeriodFilter) return false;
      if (tipoActivo === 'COHORTE' && corteCohorteActivo !== 'TODOS' && r.corteNorm !== corteCohorteActivo) return false;
      const normalizedLabel = getDesercionSeriesLabel(r);
      return selectedPeriods.includes(normalizedLabel);
    });

    const pct1 = (v) => `${(Number(v) * 100).toFixed(1)}%`;
    const pct2 = (v) => `${(Number(v) * 100).toFixed(2)}%`;
    const periodMap = new Map();
    filtered.forEach((r) => {
      const periodLabel = getDesercionSeriesLabel(r);
      if (!periodMap.has(periodLabel)) {
        periodMap.set(periodLabel, {
          periodLabel,
          periodDisplay: periodLabel,
          periodOrder: getDesercionSeriesOrder(r),
          programa: null,
          institucional: null,
          departamental: null,
          nacional: null
        });
      }
      const target = periodMap.get(periodLabel);
      if (['programa', 'institucional', 'departamental', 'nacional'].includes(r.metric)) {
        target[r.metric] = r.valorNum;
      }
    });
    const byPeriod = Array.from(periodMap.values()).sort((a, b) => a.periodOrder - b.periodOrder);
    const visibleByPeriod = byPeriod;

    const latestPeriod = visibleByPeriod[visibleByPeriod.length - 1] || null;
    const avgFromVisiblePeriods = (key) => {
      const values = visibleByPeriod
        .map((row) => Number(row?.[key]))
        .filter((value) => Number.isFinite(value));
      if (!values.length) return null;
      return values.reduce((acc, value) => acc + value, 0) / values.length;
    };
    const averageKpis = [
      {
        label: 'Promedio programa',
        value: avgFromVisiblePeriods('programa'),
        color: '#0f2358',
        bg: '#eff6ff',
        Icon: SchoolIcon,
        sub: 'Periodos filtrados'
      },
      {
        label: 'Promedio institucional',
        value: avgFromVisiblePeriods('institucional'),
        color: '#2563eb',
        bg: '#eff6ff',
        Icon: AccountBalanceIcon,
        sub: 'Referencia interna'
      },
      {
        label: 'Promedio nacional',
        value: avgFromVisiblePeriods('nacional'),
        color: '#f59e0b',
        bg: '#fffbeb',
        Icon: PublicIcon,
        sub: 'Referencia externa'
      }
    ];

    const comparisonLatest = latestPeriod ? [
      { label: 'Programa', valor: latestPeriod.programa, color: '#0f2358' },
      { label: 'Institucional', valor: latestPeriod.institucional, color: '#2563eb' },
      { label: 'Departamental', valor: latestPeriod.departamental, color: '#7c3aed' },
      { label: 'Nacional', valor: latestPeriod.nacional, color: '#f59e0b' }
    ] : [];
    const getDesercionAxisBoundsForKeys = (keys = [], minCap = 0.08) => {
      const vals = visibleByPeriod
        .flatMap((r) => keys.map((k) => Number(r?.[k])))
        .filter((v) => Number.isFinite(v) && v >= 0);
      if (!vals.length) return { min: 0, max: 0.3 };
      const maxVal = Math.max(...vals);
      const paddedMax = maxVal + Math.max(maxVal * 0.2, 0.01);
      return {
        min: 0,
        max: Math.min(1, Math.max(minCap, Math.ceil(paddedMax * 100) / 100))
      };
    };
    const desercionMainAxisBounds = getDesercionAxisBoundsForKeys(['programa'], 0.08);
    const desercionAxisBounds = (() => {
      const vals = visibleByPeriod.flatMap((r) => [r.programa, r.institucional, r.departamental, r.nacional])
        .map((v) => Number(v))
        .filter((v) => Number.isFinite(v));
      if (!vals.length) return { min: 0, max: 0.3 };
      const minVal = Math.min(...vals);
      const maxVal = Math.max(...vals);
      const span = Math.max(maxVal - minVal, 0.01);
      const pad = Math.max(span * 0.15, 0.01);
      const min = Math.max(0, minVal - pad);
      const max = Math.min(1, maxVal + pad);
      return {
        min: Math.floor(min * 100) / 100,
        max: Math.ceil(max * 100) / 100
      };
    })();
    const pairCharts = [
      {
        key: 'nacional',
        title: 'Programa vs Nacional',
        subtitle: 'Comparacion directa de la desercion del programa frente al referente nacional.',
        leftKey: 'programa',
        rightKey: 'nacional',
        leftLabel: 'Programa',
        rightLabel: 'Nacional',
        leftColor: '#0f2358',
        rightColor: '#3b82f6'
      },
      {
        key: 'departamental',
        title: 'Programa vs Departamental',
        subtitle: 'Lectura del comportamiento del programa frente al contexto departamental.',
        leftKey: 'programa',
        rightKey: 'departamental',
        leftLabel: 'Programa',
        rightLabel: 'Departamental',
        leftColor: '#0f2358',
        rightColor: '#3b82f6'
      },
      {
        key: 'institucional',
        title: 'Programa vs Institucional',
        subtitle: 'Comparacion con la referencia institucional de la universidad.',
        leftKey: 'programa',
        rightKey: 'institucional',
        leftLabel: 'Programa',
        rightLabel: 'Institucional',
        leftColor: '#0f2358',
        rightColor: '#3b82f6'
      }
    ];

    const resetDesercionFilters = () => {
      setDesercionUi({
        programa: '',
        tipo: 'Todos',
        corteCohorte: 'Todos',
        periodos: []
      });
    };
    const desercionSelectSx = {
      borderRadius: 2,
      bgcolor: '#fff',
      '& .MuiOutlinedInput-notchedOutline': { borderColor: '#c7d6ea' },
      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#9bbcff' },
      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#1d7cf2', borderWidth: 1.5 },
      '& .MuiSelect-select': {
        minHeight: 24,
        py: 1.15,
        color: '#415a78',
        fontWeight: 600
      }
    };
    const desercionInputLabelSx = {
      bgcolor: '#fff',
      px: 0.6,
      color: '#5b7190',
      fontWeight: 700,
      '&.Mui-focused': { color: '#1559c6' }
    };
    const periodYearCounts = visibleByPeriod.reduce((acc, row) => {
      const [yearRaw = ''] = String(row?.periodDisplay || '').split('-');
      const yearKey = String(yearRaw || '').trim();
      if (!yearKey) return acc;
      acc.set(yearKey, (acc.get(yearKey) || 0) + 1);
      return acc;
    }, new Map());
    const firstPeriodXByYear = new Map();

    const periodTickRenderer = (props) => {
      const { x, y, payload } = props || {};
      const value = String(payload?.value || '');
      if (x == null || y == null || !value) return null;
      const [yearRaw = value, partRaw = ''] = value.split('-');
      const year = String(yearRaw || '').trim() || value;
      const normalizedPart = String(partRaw || '').trim().toUpperCase();
      const part = normalizedPart === '1' ? 'I' : normalizedPart === '2' ? 'II' : (normalizedPart || 'I');
      const yearCount = periodYearCounts.get(year) || 1;
      const showYearBox = isAnnualView || yearCount <= 1 || part === 'II';
      const pairWidth = 76;
      const yearWidth = yearCount > 1
        ? pairWidth
        : Math.max(44, Math.min(58, year.length * 7 + 12));
      const partWidth = 24;
      if (!isAnnualView && yearCount > 1 && part === 'I') {
        firstPeriodXByYear.set(year, Number(x));
      }
      const firstX = firstPeriodXByYear.get(year);
      const pairCenterOffset = !isAnnualView && yearCount > 1 && part === 'II' && Number.isFinite(firstX)
        ? ((firstX + Number(x)) / 2) - Number(x)
        : 0;
      return (
        <g transform={`translate(${x},${y})`}>
          {!isAnnualView && (
            <>
              <rect
                x={-partWidth / 2}
                y={8}
                width={partWidth}
                height={16}
                rx={8}
                fill="#e2e8f0"
                stroke="#d1dbe8"
              />
              <text
                x={0}
                y={20}
                textAnchor="middle"
                fontSize="10"
                fontWeight="800"
                fill="#334155"
              >
                {part}
              </text>
            </>
          )}
          {showYearBox && (
            <>
              <rect
                x={(-yearWidth / 2) + pairCenterOffset}
                y={isAnnualView ? 10 : 30}
                width={yearWidth}
                height={18}
                rx={0}
                fill="#f8fafc"
                stroke="#94a3b8"
              />
              <text
                x={pairCenterOffset}
                y={isAnnualView ? 23 : 43}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="#0f172a"
              >
                {year}
              </text>
            </>
          )}
        </g>
      );
    };

    const downloadChartAsPng = async (chartDomId, fileBaseName) => {
      try {
        const root = document.getElementById(chartDomId);
        if (!root) {
          enqueueSnackbar('No fue posible encontrar el gráfico para descargar', { variant: 'warning' });
          return;
        }

        const blob = await captureNodeAsPngBlob(root, 2);
        if (!blob) {
          enqueueSnackbar('No fue posible generar la imagen del gráfico', { variant: 'error' });
          return;
        }

        const fileName = `${fileBaseName || 'grafico'}_${new Date().toISOString().slice(0, 10)}.png`;
        downloadPngBlob(blob, fileName);
        enqueueSnackbar('Gráfico descargado exitosamente (PNG)', { variant: 'success' });
      } catch (err) {
        console.error('Error al descargar gráfico:', err);
        enqueueSnackbar('Error al descargar el gráfico', { variant: 'error' });
      }
    };

    const chartHeaderActions = (chartKey, title, chartDomId, fileBaseName) => (
      <Stack direction="row" spacing={0.5}>
        <Tooltip title="Descargar PNG (HD)">
          <IconButton
            size="small"
            onClick={() => downloadChartAsPng(chartDomId, fileBaseName)}
            sx={{ border: '1px solid #e2e8f0', bgcolor: '#fff', '&:hover': { bgcolor: '#f8fafc' } }}
          >
            <DownloadIconSmall fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title={`Ampliar ${title}`}>
          <IconButton
            size="small"
            onClick={() => setDesercionZoom({ open: true, chartKey })}
            sx={{ border: '1px solid #e2e8f0', bgcolor: '#fff', '&:hover': { bgcolor: '#f8fafc' } }}
          >
            <ZoomInIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    );

    const renderMainPeriodChart = (height = { xs: 300, md: 340 }, chartDomId = '') => {
      return (
      <Box id={chartDomId || undefined} sx={{ height, width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={visibleByPeriod} margin={{ top: 20, right: 18, left: 8, bottom: 34 }} barGap={2} barCategoryGap="14%">
            <CartesianGrid strokeDasharray="3 3" stroke="#dbe7f5" />
            <XAxis
              dataKey="periodDisplay"
              padding={{ left: 12, right: 12 }}
              tickMargin={10}
              interval={0}
              tick={periodTickRenderer}
              height={isAnnualView ? 48 : 72}
              minTickGap={6}
            />
            <YAxis
              domain={[desercionMainAxisBounds.min, desercionMainAxisBounds.max]}
              tickFormatter={(v) => `${(Number(v) * 100).toFixed(0)}%`}
              width={56}
              tickMargin={8}
              tick={{ fontSize: 11, fill: '#475569' }}
            />
            <RechartsTooltip
              formatter={(value, name) => [pct2(value), name]}
              labelFormatter={(label, payload) => payload?.[0]?.payload?.periodDisplay || label}
            />
            <Legend
              verticalAlign="bottom"
              align="center"
              wrapperStyle={{ paddingTop: 10, fontSize: 12, fontWeight: 700 }}
              formatter={(value) => <span style={{ color: '#0f172a', fontWeight: 800 }}>{value}</span>}
            />
            <Bar dataKey="programa" name={desercionUi.programa ? formatTitleCase(desercionUi.programa) : 'Programa'} fill="#0f2358" radius={[0, 0, 0, 0]} maxBarSize={42}>
              <LabelList
                dataKey="programa"
                position="top"
                offset={6}
                formatter={(v) => pct2(v)}
                style={{ fontSize: 10, fontWeight: 900, fill: '#0f2358' }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Box>
      );
    };

    const renderAllReferencesChart = (height = { xs: 360, md: 460 }, chartDomId = '') => (
      <Box id={chartDomId || undefined} sx={{ height, width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={visibleByPeriod} margin={{ top: 22, right: 18, left: 8, bottom: 44 }} barGap={2} barCategoryGap="12%">
            <CartesianGrid strokeDasharray="3 3" stroke="#dbe7f5" />
            <XAxis
              dataKey="periodDisplay"
              padding={{ left: 12, right: 12 }}
              tickMargin={10}
              interval={0}
              tick={periodTickRenderer}
              height={isAnnualView ? 48 : 72}
              minTickGap={6}
            />
            <YAxis
              domain={[desercionAxisBounds.min, desercionAxisBounds.max]}
              tickFormatter={(v) => `${(Number(v) * 100).toFixed(0)}%`}
              width={56}
              tickMargin={8}
              tick={{ fontSize: 11, fill: '#475569' }}
            />
            <RechartsTooltip
              formatter={(value, name) => [pct2(value), name]}
              labelFormatter={(label, payload) => payload?.[0]?.payload?.periodDisplay || label}
            />
            <Bar dataKey="programa" name={desercionUi.programa ? formatTitleCase(desercionUi.programa) : 'Programa'} fill="#0f2358" radius={[0, 0, 0, 0]} maxBarSize={34}>
              <LabelList
                dataKey="programa"
                content={({ x, y, width, height, value }) => (
                  Number.isFinite(Number(value)) && Number(value) > 0 && height > 22
                    ? (
                      <text
                        x={Number(x) + Number(width) / 2}
                        y={Number(y) + Number(height) / 2 + 5}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(-90 ${Number(x) + Number(width) / 2} ${Number(y) + Number(height) / 2 + 5})`}
                        style={{
                          fontFamily: 'Arial, Helvetica, sans-serif',
                          fontSize: 11,
                          fontWeight: 600,
                          fill: '#fff'
                        }}
                      >
                        {pct1(value)}
                      </text>
                    )
                    : null
                )}
              />
            </Bar>
            <Bar dataKey="institucional" name="Deserción institucional" fill="#2563eb" radius={[0, 0, 0, 0]} maxBarSize={34}>
              <LabelList
                dataKey="institucional"
                content={({ x, y, width, height, value }) => (
                  Number.isFinite(Number(value)) && Number(value) > 0 && height > 22
                    ? (
                      <text
                        x={Number(x) + Number(width) / 2}
                        y={Number(y) + Number(height) / 2 + 5}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(-90 ${Number(x) + Number(width) / 2} ${Number(y) + Number(height) / 2 + 5})`}
                        style={{
                          fontFamily: 'Arial, Helvetica, sans-serif',
                          fontSize: 11,
                          fontWeight: 600,
                          fill: '#fff'
                        }}
                      >
                        {pct1(value)}
                      </text>
                    )
                    : null
                )}
              />
            </Bar>
            <Bar dataKey="departamental" name="Deserción departamental" fill="#3b82f6" radius={[0, 0, 0, 0]} maxBarSize={34}>
              <LabelList
                dataKey="departamental"
                content={({ x, y, width, height, value }) => (
                  Number.isFinite(Number(value)) && Number(value) > 0 && height > 22
                    ? (
                      <text
                        x={Number(x) + Number(width) / 2}
                        y={Number(y) + Number(height) / 2 + 5}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(-90 ${Number(x) + Number(width) / 2} ${Number(y) + Number(height) / 2 + 5})`}
                        style={{
                          fontFamily: 'Arial, Helvetica, sans-serif',
                          fontSize: 11,
                          fontWeight: 600,
                          fill: '#fff'
                        }}
                      >
                        {pct1(value)}
                      </text>
                    )
                    : null
                )}
              />
            </Bar>
            <Bar dataKey="nacional" name="Deserción nacional" fill="#93c5fd" radius={[0, 0, 0, 0]} maxBarSize={34}>
              <LabelList
                dataKey="nacional"
                content={({ x, y, width, height, value }) => (
                  Number.isFinite(Number(value)) && Number(value) > 0 && height > 22
                    ? (
                      <text
                        x={Number(x) + Number(width) / 2}
                        y={Number(y) + Number(height) / 2 + 5}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(-90 ${Number(x) + Number(width) / 2} ${Number(y) + Number(height) / 2 + 5})`}
                        style={{
                          fontFamily: 'Arial, Helvetica, sans-serif',
                          fontSize: 11,
                          fontWeight: 600,
                          fill: '#fff'
                        }}
                      >
                        {pct1(value)}
                      </text>
                    )
                    : null
                )}
              />
            </Bar>
            <Legend
              verticalAlign="bottom"
              align="center"
              wrapperStyle={{ fontSize: 12, fontWeight: 700, paddingTop: 10 }}
              payload={[
                { value: desercionUi.programa ? formatTitleCase(desercionUi.programa) : 'Programa', type: 'square', color: '#0f2358' },
                { value: 'Institucional', type: 'square', color: '#2563eb' },
                { value: 'Departamental', type: 'square', color: '#3b82f6' },
                { value: 'Nacional', type: 'square', color: '#93c5fd' }
              ]}
              formatter={(value) => <span style={{ color: '#0f172a', fontWeight: 800 }}>{value}</span>}
            />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    );

    const renderLatestComparisonChart = (height = { xs: 220, sm: 200 }, chartDomId = '') => (
      <Box id={chartDomId || undefined} sx={{ height, maxWidth: 560, mx: 'auto', width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={comparisonLatest} margin={{ top: 20, right: 10, left: 0, bottom: 8 }} barCategoryGap="24%">
            <CartesianGrid strokeDasharray="3 3" stroke="#dbe7f5" />
            <XAxis dataKey="label" hide />
            <YAxis
              domain={[desercionAxisBounds.min, desercionAxisBounds.max]}
              tickFormatter={(v) => `${(Number(v) * 100).toFixed(0)}%`}
              width={50}
              tick={{ fontSize: 11, fill: '#475569' }}
            />
            <RechartsTooltip formatter={(v) => [pct2(v), 'Tasa']} />
            <Bar dataKey="valor" radius={[0, 0, 0, 0]} maxBarSize={48}>
              {comparisonLatest.map((entry) => <Cell key={entry.label} fill={entry.color} />)}
              <LabelList
                dataKey="valor"
                position="insideTop"
                offset={8}
                formatter={(v) => pct2(v)}
                style={{ fontSize: 11, fontWeight: 900, fill: '#ffffff', textShadow: '0 1px 2px rgba(0,0,0,.35)' }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Box>
    );

    const renderPairChart = (panel, height = 235, chartDomId = '') => {
      const hasAnyData = visibleByPeriod.some((r) => Number.isFinite(Number(r[panel.leftKey])) || Number.isFinite(Number(r[panel.rightKey])));
      if (!hasAnyData) {
        return (
          <Stack alignItems="center" justifyContent="center" sx={{ height: '100%' }}>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Sin datos suficientes para este comparativo.
            </Typography>
          </Stack>
        );
      }
      const pairAxisBounds = getDesercionAxisBoundsForKeys([panel.leftKey, panel.rightKey], 0.1);
        return (
            <Box id={chartDomId || undefined} sx={{ height, maxWidth: 960, mx: 'auto', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
            <BarChart data={visibleByPeriod} margin={{ top: 20, right: 14, left: 8, bottom: 34 }} barGap={-2} barCategoryGap="0%">
              <CartesianGrid strokeDasharray="3 3" stroke="#dbe7f5" />
              <XAxis
                dataKey="periodDisplay"
                padding={{ left: 10, right: 10 }}
                tickMargin={10}
                interval={0}
                tick={periodTickRenderer}
                height={isAnnualView ? 48 : 72}
                minTickGap={6}
              />
              <YAxis
                domain={[pairAxisBounds.min, pairAxisBounds.max]}
                tickFormatter={(v) => `${(Number(v) * 100).toFixed(0)}%`}
                tick={{ fontSize: 11, fill: '#475569' }}
                width={46}
                tickMargin={8}
              />
              <RechartsTooltip
                formatter={(v, name) => [pct2(v), name]}
                labelFormatter={(label) => `Periodo: ${label}`}
              />
              <Legend
                verticalAlign="bottom"
                align="center"
                wrapperStyle={{ paddingTop: 10, fontSize: 12, fontWeight: 700 }}
                payload={[
                  { value: desercionUi.programa ? formatTitleCase(desercionUi.programa) : panel.leftLabel, type: 'rect', color: panel.leftColor },
                  { value: panel.rightLabel, type: 'rect', color: panel.rightColor }
                ]}
                formatter={(value) => <span style={{ color: '#0f172a', fontWeight: 800 }}>{value}</span>}
              />
              <Bar dataKey={panel.leftKey} name={desercionUi.programa ? formatTitleCase(desercionUi.programa) : panel.leftLabel} fill={panel.leftColor} radius={[0, 0, 0, 0]} barSize={36}>
                <LabelList
                  dataKey={panel.leftKey}
                  position="top"
                  offset={5}
                  formatter={(v) => pct1(v)}
                  style={{ fontSize: 9, fontWeight: 900, fill: panel.leftColor }}
                />
              </Bar>
              <Bar dataKey={panel.rightKey} name={panel.rightLabel} fill={panel.rightColor} radius={[0, 0, 0, 0]} barSize={36}>
                <LabelList
                  dataKey={panel.rightKey}
                  position="top"
                  offset={5}
                  formatter={(v) => pct1(v)}
                  style={{ fontSize: 9, fontWeight: 900, fill: panel.rightColor }}
                />
              </Bar>
          </BarChart>
          </ResponsiveContainer>
        </Box>
      );
    };

    const zoomConfigs = {
      trend: {
        title: isAnnualView ? 'Desercion anual del programa' : 'Desercion por periodo del programa',
        subtitle: isAnnualView ? 'Vista ampliada de la serie anual filtrada.' : 'Vista ampliada de la serie filtrada por periodos visibles.',
        content: renderMainPeriodChart({ xs: 420, md: 540 })
      },
      latest_compare: {
        title: isAnnualView ? 'Comparativo ultimo año' : 'Comparativo ultimo corte',
        subtitle: isAnnualView ? 'Comparativo ampliado de referencias para el ultimo año visible.' : 'Comparativo ampliado de referencias para el ultimo periodo visible.',
        content: renderLatestComparisonChart({ xs: 360, md: 460 })
      },
      all_references: {
        title: isAnnualView ? 'Desercion anual consolidada' : 'Desercion por periodo consolidada',
        subtitle: 'Vista ampliada con programa y referentes nacional, departamental e institucional.',
        content: renderAllReferencesChart({ xs: 440, md: 620 })
      },
      pair_nacional: {
        title: 'Programa vs Nacional',
        subtitle: 'Comparativo ampliado.',
        content: renderPairChart(pairCharts[0], 460)
      },
      pair_departamental: {
        title: 'Programa vs Departamental',
        subtitle: 'Comparativo ampliado.',
        content: renderPairChart(pairCharts[1], 460)
      },
      pair_institucional: {
        title: 'Programa vs Institucional',
        subtitle: 'Comparativo ampliado.',
        content: renderPairChart(pairCharts[2], 460)
      }
    };

    return (
      <Stack spacing={2.2}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, md: 3 },
            minHeight: { xs: 180, md: 142 },
            border: '1px solid #bfd8ff',
            borderRadius: 3.8,
            background: 'linear-gradient(135deg, #1457b7 0%, #1f7fe4 58%, #55b2f4 100%)',
            color: '#fff',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          <Box sx={{ position: 'absolute', left: 100, top: -28, width: 180, height: 180, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.07)' }} />
          <Box sx={{ position: 'absolute', right: 252, top: 34, width: 90, height: 90, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.08)' }} />
          <Box sx={{ position: 'absolute', right: -42, top: -58, width: 220, height: 220, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.12)' }} />

          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={{ xs: 2, md: 2.4 }}
            alignItems={{ xs: 'flex-start', md: 'center' }}
            justifyContent="space-between"
            sx={{ position: 'relative', zIndex: 1 }}
          >
            <Stack direction="row" spacing={2.2} alignItems="center">
              <Box
                sx={{
                  width: { xs: 58, md: 70 },
                  height: { xs: 58, md: 70 },
                  borderRadius: 3,
                  border: '1px solid rgba(255,255,255,0.32)',
                  bgcolor: 'rgba(255,255,255,0.12)',
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.18)'
                }}
              >
                <TrendingDownIcon sx={{ fontSize: { xs: 30, md: 38 }, color: '#fff' }} />
              </Box>
              <Box>
                <Typography sx={{ fontSize: 11, fontWeight: 900, letterSpacing: 1.1, textTransform: 'uppercase', color: 'rgba(255,255,255,0.82)' }}>
                  Gestión de la Información
                </Typography>
                <Typography sx={{ mt: 0.35, fontWeight: 950, fontSize: { xs: 26, md: 31 }, lineHeight: 1, color: '#fff' }}>
                  Analítica de Deserción
                </Typography>
                <Typography sx={{ mt: 0.75, fontSize: { xs: 14, md: 16 }, fontWeight: 900, letterSpacing: 1.2, color: 'rgba(255,255,255,0.9)' }}>
                  UNICESMAG
                </Typography>
              </Box>
            </Stack>

            <Button
              startIcon={<ArrowBackRoundedIcon />}
              onClick={() => setPoblacionalPanel('hub')}
              variant="outlined"
              sx={{
                alignSelf: { xs: 'stretch', md: 'center' },
                minWidth: { xs: '100%', md: 250 },
                height: 48,
                px: 2.4,
                borderRadius: 2.4,
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.38)',
                bgcolor: 'rgba(255,255,255,0.14)',
                fontWeight: 900,
                textTransform: 'none',
                backdropFilter: 'blur(4px)',
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.22)',
                  borderColor: 'rgba(255,255,255,0.62)'
                }
              }}
            >
              Volver a dashboards Poblacional
            </Button>
          </Stack>
        </Paper>

        <Paper
          elevation={0}
          sx={{
            borderRadius: 3.2,
            border: '1px solid #cfe0f8',
            bgcolor: '#f8fbff',
            overflow: 'hidden',
            boxShadow: '0 12px 30px rgba(29,78,216,0.06)'
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{
              px: { xs: 1.8, md: 2.2 },
              py: 1,
              background: 'linear-gradient(180deg, #e8f1ff 0%, #f7fbff 100%)',
              borderBottom: '1px solid #d9e7fb'
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#1d7cf2' }} />
              <Typography sx={{ fontSize: 12, fontWeight: 950, letterSpacing: 0.8, textTransform: 'uppercase', color: '#1559c6' }}>
                Filtros de consulta
              </Typography>
            </Stack>
            <Chip
              size="small"
              label={`${filtered.length} registros`}
              sx={{ height: 23, bgcolor: '#dbeafe', color: '#075cc7', fontWeight: 900, fontSize: 11 }}
            />
          </Stack>

          <Box sx={{ p: { xs: 1.6, md: 2 } }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.2, alignItems: 'center' }}>
              <FormControl size="small" sx={{ flex: '1.35 1 210px', minWidth: 0 }}>
                <InputLabel id="desercion-tipo-label" shrink sx={desercionInputLabelSx}>Tipo de deserción</InputLabel>
                <Select
                  labelId="desercion-tipo-label"
                  label="Tipo de deserción"
                  notched
                  value={desercionUi.tipo}
                  onChange={(e) => setDesercionUi((prev) => ({ ...prev, tipo: e.target.value, corteCohorte: 'Todos', periodos: [] }))}
                  sx={desercionSelectSx}
                >
                  {tipos.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ flex: '3.2 1 320px', minWidth: 0 }}>
                <InputLabel id="desercion-programa-label" shrink sx={desercionInputLabelSx}>Programa</InputLabel>
                <Select
                  labelId="desercion-programa-label"
                  displayEmpty
                  label="Programa"
                  notched
                  value={desercionUi.programa}
                  onChange={(e) => setDesercionUi((prev) => ({ ...prev, programa: e.target.value, periodos: [] }))}
                  renderValue={(v) => v || 'Todos los programas'}
                  sx={desercionSelectSx}
                >
                  <MenuItem value="">Todos los programas</MenuItem>
                  {programas.map((p) => <MenuItem key={p} value={p}>{p}</MenuItem>)}
                </Select>
              </FormControl>
              {tipoActivo === 'COHORTE' && (
                <FormControl size="small" sx={{ flex: '1.5 1 160px', minWidth: 0 }}>
                  <InputLabel id="desercion-cohorte-corte-label" shrink sx={desercionInputLabelSx}>Cohorte</InputLabel>
                  <Select
                    labelId="desercion-cohorte-corte-label"
                    label="Cohorte"
                    notched
                    value={desercionUi.corteCohorte}
                    onChange={(e) => setDesercionUi((prev) => ({ ...prev, corteCohorte: e.target.value, periodos: [] }))}
                    sx={desercionSelectSx}
                  >
                    <MenuItem value="Todos">Todos</MenuItem>
                    {cortesCohorte.map((c) => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                  </Select>
                </FormControl>
              )}
              <FormControl size="small" sx={{ flex: '2 1 200px', minWidth: 0 }}>
                <InputLabel id="desercion-periodos-label" shrink sx={desercionInputLabelSx}>Periodo</InputLabel>
                <Select
                  labelId="desercion-periodos-label"
                  multiple
                  value={selectedPeriods}
                  label="Periodo"
                  notched
                  onChange={(e) => {
                    const value = typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value;
                    if (value.includes('__ALL__')) {
                      const allSelected = selectedPeriods.length === periodOptions.length && periodOptions.length > 0;
                      setDesercionUi((prev) => ({ ...prev, periodos: allSelected ? [] : periodOptions.map((p) => p.label) }));
                      return;
                    }
                    setDesercionUi((prev) => ({ ...prev, periodos: value.filter((v) => v !== '__ALL__') }));
                  }}
                  renderValue={(vals) => {
                    const arr = Array.isArray(vals) ? vals : [];
                    if (!arr.length) return 'Selecciona periodos';
                    if (arr.length <= 3) return arr.join(', ');
                    return `${arr.length} periodos seleccionados`;
                  }}
                  sx={desercionSelectSx}
                >
                  <MenuItem value="__ALL__" onClick={() => {
                    const allSelected = selectedPeriods.length === periodOptions.length && periodOptions.length > 0;
                    setDesercionUi((prev) => ({ ...prev, periodos: allSelected ? [] : periodOptions.map((p) => p.label) }));
                  }}>
                    <Checkbox checked={periodOptions.length > 0 && selectedPeriods.length === periodOptions.length} />
                    <ListItemText primary="Todos los periodos" />
                  </MenuItem>
                  {periodOptions.map((p) => (
                    <MenuItem key={p.label} value={p.label}>
                      <Checkbox checked={selectedPeriods.includes(p.label)} />
                      <ListItemText primary={p.label} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Tooltip title="Limpiar filtros">
                <IconButton
                  onClick={resetDesercionFilters}
                  sx={{
                    flex: '0 0 42px',
                    width: 42,
                    height: 42,
                    border: '1px solid #c7d6ea',
                    bgcolor: '#fff',
                    color: '#9aa8b8',
                    '&:hover': { bgcolor: '#eff6ff', color: '#1559c6', borderColor: '#9bbcff' }
                  }}
                >
                  <FilterAltOffIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>

            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 1.5 }}>
              <Chip size="small" label={`Filtrados: ${filtered.length}`} sx={{ bgcolor: '#dbeafe', color: '#075cc7', fontWeight: 900 }} />
              <Chip size="small" label={`Total BD: ${parsed.length}`} sx={{ bgcolor: '#eaf2ff', color: '#075cc7', fontWeight: 900 }} />
              <Button
                size="small"
                startIcon={<RefreshIcon />}
                onClick={() => setDesercionUi((prev) => ({ ...prev }))}
                sx={{ color: '#075cc7', fontWeight: 800, textTransform: 'none' }}
              >
                Actualizar
              </Button>
            </Stack>
          </Box>
        </Paper>

        {!desercionRows.length || !periodOptions.length || !hasSelectedPeriodFilter || !visibleByPeriod.length ? (
          renderPoblacionalPlaceholderPanel({
            title: 'Selecciona periodos para visualizar la información',
            description: hasSelectedPeriodFilter
              ? 'No hay periodos disponibles para construir el tablero con los filtros actuales.'
              : 'El tablero se construye únicamente con los periodos que elijas en los filtros de consulta.',
            templateHint: 'Sin periodo seleccionado',
            hideToolbar: true,
            filterEmptyState: true
          })
        ) : (
          <>
            <Box
              sx={{
                width: '100%',
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
                gap: 1.5
              }}
            >
              {averageKpis.map((kpi) => {
                const Icon = kpi.Icon;
                return (
                  <Paper
                    key={kpi.label}
                    elevation={0}
                    sx={{
                      p: 1.8,
                      borderRadius: 3,
                      border: '1px solid #dfe8f5',
                      bgcolor: '#fff',
                      height: '100%',
                      boxShadow: '0 10px 26px rgba(15,23,42,0.05)',
                      transition: 'transform .18s ease, box-shadow .18s ease, border-color .18s ease',
                      '&:hover': {
                        transform: 'translateY(-3px)',
                        boxShadow: `0 18px 34px ${kpi.color}22`,
                        borderColor: `${kpi.color}55`
                      }
                    }}
                  >
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.3}>
                      <Box>
                        <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 900, letterSpacing: 0.2 }}>
                          {kpi.label}
                        </Typography>
                        <Typography sx={{ mt: 0.8, fontWeight: 950, fontSize: { xs: 28, md: 31 }, color: '#0f172a', lineHeight: 1 }}>
                          {kpi.value === null || kpi.value === undefined ? '-' : `${(Number(kpi.value) * 100).toFixed(2)}%`}
                        </Typography>
                        <Typography variant="body2" sx={{ mt: 0.55, color: '#64748b', fontWeight: 600 }}>
                          {kpi.sub}
                        </Typography>
                      </Box>
                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: 2.4,
                          bgcolor: kpi.bg,
                          color: kpi.color,
                          display: 'grid',
                          placeItems: 'center',
                          border: `1px solid ${kpi.color}22`
                        }}
                      >
                        <Icon fontSize="small" />
                      </Box>
                    </Stack>
                    <Box sx={{ mt: 1.35, height: 4, borderRadius: 99, bgcolor: `${kpi.color}16` }}>
                      <Box sx={{ width: '100%', height: '100%', borderRadius: 99, bgcolor: kpi.color }} />
                    </Box>
                  </Paper>
                );
              })}
            </Box>

            <Paper elevation={0} sx={{ p: 1.8, borderRadius: 2.8, border: '1px solid #e2e8f0', bgcolor: '#fff', width: '100%' }}>
              <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={0.8} sx={{ mb: 1.2 }}>
                <Box>
                  <Typography sx={{ fontWeight: 900, color: '#0f172a' }}>{isAnnualView ? 'Desercion anual del programa' : 'Desercion por periodo del programa'}</Typography>
                  <Typography variant="body2" sx={{ color: '#64748b' }}>
                    {isAnnualView
                      ? 'Serie anual del programa según el filtro seleccionado.'
                      : 'Fechas entre enero y junio se normalizan a `AAAA-I`; fechas entre julio y diciembre se normalizan a `AAAA-II`.'}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={0.8} flexWrap="wrap" useFlexGap alignItems="center">
                  <Chip size="small" label="Programa" sx={{ bgcolor: '#e8eef9', color: '#0f2358', fontWeight: 800, border: '1px solid #cbd7ee' }} />
                  {chartHeaderActions('trend', 'serie de desercion', 'desercion-chart-trend', 'desercion_tendencia')}
                </Stack>
              </Stack>
              {renderMainPeriodChart({ xs: 280, md: 330 }, 'desercion-chart-trend')}
            </Paper>

            <Paper elevation={0} sx={{ p: 1.8, borderRadius: 2.8, border: '1px solid #e2e8f0', bgcolor: '#fff', width: '100%' }}>
              <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={0.8} sx={{ mb: 1.2 }}>
                <Box>
                  <Typography sx={{ fontWeight: 900, color: '#0f172a' }}>
                    {isAnnualView ? 'Desercion anual consolidada' : 'Desercion por periodo consolidada'}
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#64748b' }}>
                    Comparativo del programa frente a los referentes nacional, departamental e institucional.
                  </Typography>
                </Box>
                <Stack direction="row" spacing={0.8} flexWrap="wrap" useFlexGap alignItems="center">
                  <Chip size="small" label="Programa vs Nacional" sx={{ bgcolor: '#eff6ff', color: '#1d4ed8', fontWeight: 800 }} />
                  <Chip size="small" label="Programa vs Departamental" sx={{ bgcolor: '#eef2ff', color: '#275294', fontWeight: 800 }} />
                  <Chip size="small" label="Programa vs Institucional" sx={{ bgcolor: '#f8fafc', color: '#475569', fontWeight: 800 }} />
                  {chartHeaderActions('all_references', 'desercion consolidada', 'desercion-chart-all-references', 'desercion_consolidada')}
                </Stack>
              </Stack>
              {renderAllReferencesChart({ xs: 380, md: 520 }, 'desercion-chart-all-references')}
            </Paper>

            <Box
              sx={{
                width: '100%',
                display: 'grid',
                gridTemplateColumns: '1fr',
                gap: 1.6,
                alignItems: 'stretch'
              }}
            >
              {pairCharts.map((panel) => (
                <Paper
                  key={panel.key}
                  elevation={0}
                  sx={{
                    p: 1.5,
                    borderRadius: 2.8,
                    border: '1px solid #e2e8f0',
                    bgcolor: '#fff',
                    minWidth: 0,
                    maxWidth: '100%'
                  }}
                >
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1} sx={{ mb: 1 }}>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 15 }}>
                        {panel.title}
                      </Typography>
                      <Typography variant="body2" sx={{ color: '#64748b', fontSize: 12.4, lineHeight: 1.35 }}>
                        {panel.leftLabel} frente a {panel.rightLabel.toLowerCase()}.
                      </Typography>
                    </Box>
                    {chartHeaderActions(`pair_${panel.key}`, panel.title, `desercion-chart-pair-${panel.key}`, `desercion_${panel.key}`)}
                  </Stack>
                  {renderPairChart(panel, { xs: 280, md: 330 }, `desercion-chart-pair-${panel.key}`)}
                </Paper>
              ))}
            </Box>
          </>
        )}

        <Dialog
          open={desercionZoom.open}
          onClose={() => setDesercionZoom({ open: false, chartKey: '' })}
          fullWidth
          maxWidth="lg"
          PaperProps={{
            sx: {
              borderRadius: 3,
              border: '1px solid #e2e8f0',
              overflow: 'hidden'
            }
          }}
        >
          <DialogTitle sx={{ pb: 1, pr: 7 }}>
            <Typography sx={{ fontWeight: 900, color: '#0f172a' }}>
              {zoomConfigs[desercionZoom.chartKey]?.title || 'Grafico ampliado'}
            </Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              {zoomConfigs[desercionZoom.chartKey]?.subtitle || 'Vista ampliada para facilitar lectura y analisis.'}
            </Typography>
            <IconButton
              onClick={() => setDesercionZoom({ open: false, chartKey: '' })}
              sx={{ position: 'absolute', right: 12, top: 12, border: '1px solid #e2e8f0' }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent dividers sx={{ bgcolor: '#f8fafc' }}>
            <Paper elevation={0} sx={{ p: 1.5, borderRadius: 2.5, border: '1px solid #e2e8f0', bgcolor: '#fff' }}>
              {zoomConfigs[desercionZoom.chartKey]?.content || (
                <Typography variant="body2" sx={{ color: '#64748b' }}>
                  No hay grafico disponible.
                </Typography>
              )}
            </Paper>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDesercionZoom({ open: false, chartKey: '' })}>Cerrar</Button>
          </DialogActions>
        </Dialog>
      </Stack>
    );
  };

  const renderEmpleabilidadDashboardPanel = () => {
    const parsed = empleabilidadRows.map((row) => ({
      ...row,
      metric: normalizeMetricKey(row.indicador),
      valorNum: normalizeNumber(row.valor)
    }));

    const programas = Array.from(new Set(parsed.map((r) => String(r.programa || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'es'));
    const hayPrograma = Boolean(empleabilidadUi.programa);

    const byYearMapAll = new Map();
    if (hayPrograma) {
      parsed.filter((r) => r.programa === empleabilidadUi.programa).forEach((r) => {
        const anio = Number(r.anio) || 0;
        if (!anio) return;
        if (!byYearMapAll.has(anio)) {
          byYearMapAll.set(anio, { anio, programa: null, nacional: null, progCount: 0, nacCount: 0 });
        }
        const target = byYearMapAll.get(anio);
        if (r.metric === 'programa' && r.valorNum > 0) {
          target.programa = (target.programa || 0) + r.valorNum;
          target.progCount += 1;
        } else if (r.metric === 'nacional' && r.valorNum > 0) {
          target.nacional = (target.nacional || 0) + r.valorNum;
          target.nacCount += 1;
        }
      });
      byYearMapAll.forEach((val) => {
        if (val.progCount > 1) val.programa = parseFloat((val.programa / val.progCount).toFixed(2));
        if (val.nacCount > 1) val.nacional = parseFloat((val.nacional / val.nacCount).toFixed(2));
      });
    } else {
      parsed.forEach((r) => {
        const anio = Number(r.anio) || 0;
        if (!anio) return;
        if (!byYearMapAll.has(anio)) {
          byYearMapAll.set(anio, { anio, progSum: 0, progCount: 0, nacSum: 0, nacCount: 0 });
        }
        const target = byYearMapAll.get(anio);
        if (r.metric === 'programa' && r.valorNum > 0) {
          target.progSum += r.valorNum;
          target.progCount += 1;
        } else if (r.metric === 'nacional' && r.valorNum > 0) {
          target.nacSum += r.valorNum;
          target.nacCount += 1;
        }
      });
      byYearMapAll.forEach((val) => {
        val.programa = val.progCount > 0 ? parseFloat((val.progSum / val.progCount).toFixed(2)) : null;
        val.nacional = val.nacCount > 0 ? parseFloat((val.nacSum / val.nacCount).toFixed(2)) : null;
      });
    }

    const todosLosAnios = Array.from(byYearMapAll.keys()).sort((a, b) => a - b);
    const aniosDisponibles = todosLosAnios;

    const aniosSeleccionados = empleabilidadUi.anios || [];
    const lineData = (
      aniosSeleccionados.length > 0
        ? aniosDisponibles.filter((a) => aniosSeleccionados.includes(a))
        : aniosDisponibles
    ).map((a) => byYearMapAll.get(a)).filter(Boolean);

    const programaValues = lineData.map((r) => r.programa).filter((v) => typeof v === 'number' && v > 0);
    const maxEmpVal = programaValues.length ? Math.max(...programaValues) : null;
    const minEmpVal = programaValues.length ? Math.min(...programaValues) : null;
    const avgEmpVal = programaValues.length ? parseFloat((programaValues.reduce((a, b) => a + b, 0) / programaValues.length).toFixed(2)) : null;
    const maxEmpAnio = maxEmpVal !== null ? (lineData.find((r) => r.programa === maxEmpVal)?.anio ?? '') : '';
    const minEmpAnio = minEmpVal !== null ? (lineData.find((r) => r.programa === minEmpVal)?.anio ?? '') : '';

    const dataAvailable = Boolean(empleabilidadRows.length);
    const chartTitle = hayPrograma
      ? `UNICESMAG (Pasto) — ${empleabilidadUi.programa}`
      : 'UNICESMAG (Pasto) — Promedio Institucional (Todos los programas)';
    const hayFiltroActivo = true;
    const hayFiltroAnio = aniosSeleccionados.length > 0;

    // Ranking data — todos los programas, sin slice
    const rankingData = (() => {
      const sumMap = new Map();
      const cntMap = new Map();
      const srcRows = hayFiltroAnio
        ? parsed.filter((r) => aniosSeleccionados.includes(Number(r.anio)))
        : parsed;
      srcRows.forEach((r) => {
        const key = String(r.programa || '').trim();
        if (!key || r.metric !== 'programa' || r.valorNum <= 0) return;
        if (!sumMap.has(key)) { sumMap.set(key, 0); cntMap.set(key, 0); }
        sumMap.set(key, sumMap.get(key) + r.valorNum);
        cntMap.set(key, cntMap.get(key) + 1);
      });
      return Array.from(sumMap.entries())
        .map(([key, sum]) => ({ label: key, programa: parseFloat((sum / cntMap.get(key)).toFixed(2)) }))
        .filter((r) => r.programa > 0)
        .sort((a, b) => b.programa - a.programa);
    })();

    const rankingHeight = Math.max(260, rankingData.length * 38 + 20);

    const handleRankingClick = (chartData) => {
      if (!chartData || !chartData.activePayload) return;
      const prog = chartData.activePayload[0]?.payload?.label;
      if (!prog) return;
      setEmpleabilidadUi((prev) => ({
        ...prev,
        programa: prev.programa === prog ? '' : prog,
        anios: []
      }));
    };

    const copyChart = (id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const svg = el.querySelector('svg');
      if (!svg) return;
      const w = svg.viewBox?.baseVal?.width || Number(svg.getAttribute('width')) || el.offsetWidth || 800;
      const h = svg.viewBox?.baseVal?.height || Number(svg.getAttribute('height')) || el.scrollHeight || el.offsetHeight || 400;
      const svgStr = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = 2;
        canvas.width = w * scale;
        canvas.height = h * scale;
        const ctx = canvas.getContext('2d');
        ctx.scale(scale, scale);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        canvas.toBlob(async (pngBlob) => {
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
            enqueueSnackbar('Gráfico copiado al portapapeles', { variant: 'success' });
          } catch {
            enqueueSnackbar('Usa clic derecho → Guardar imagen', { variant: 'info' });
          }
        }, 'image/png');
      };
      img.src = url;
    };

    const EMP_KPIS = [
      {
        label: hayPrograma ? 'PORCENTAJE MÁXIMO EMPLEABILIDAD' : 'MÁXIMO INSTITUCIONAL HISTÓRICO',
        value: maxEmpVal !== null ? `${maxEmpVal.toFixed(2)} %` : '—',
        sub: maxEmpAnio ? `Año ${maxEmpAnio}${!hayPrograma ? ' (Promedio)' : ''}` : (hayPrograma ? 'Sin datos' : 'Todos los programas'),
        gradient: 'linear-gradient(135deg, #0f2d6b 0%, #1d4ed8 100%)',
        shadow: 'rgba(29,78,216,0.28)',
        icon: <TrendingUpIcon sx={{ fontSize: 56 }} />
      },
      {
        label: hayPrograma ? 'PORCENTAJE MÍNIMO EMPLEABILIDAD' : 'MÍNIMO INSTITUCIONAL HISTÓRICO',
        value: minEmpVal !== null ? `${minEmpVal.toFixed(2)} %` : '—',
        sub: minEmpAnio ? `Año ${minEmpAnio}${!hayPrograma ? ' (Promedio)' : ''}` : (hayPrograma ? 'Sin datos' : 'Todos los programas'),
        gradient: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)',
        shadow: 'rgba(37,99,235,0.28)',
        icon: <TrendingDownIcon sx={{ fontSize: 56 }} />
      },
      {
        label: hayPrograma ? 'PROMEDIO DE EMPLEABILIDAD' : 'PROMEDIO INSTITUCIONAL GLOBAL',
        value: avgEmpVal !== null ? `${avgEmpVal.toFixed(2)} %` : '—',
        sub: `${lineData.length} año${lineData.length !== 1 ? 's' : ''} analizado${lineData.length !== 1 ? 's' : ''}${!hayPrograma ? ' · Todos los programas' : ''}`,
        gradient: 'linear-gradient(135deg, #1d4ed8 0%, #60a5fa 100%)',
        shadow: 'rgba(96,165,250,0.28)',
        icon: <AutoGraphIcon sx={{ fontSize: 56 }} />
      }
    ];

    return (
      <Stack spacing={2.5}>
        {/* HEADER */}
        <Paper elevation={0} sx={{
          p: { xs: 2, md: 2.8 }, borderRadius: 3,
          background: 'linear-gradient(130deg, #1d4ed8 0%, #2563eb 55%, #60a5fa 100%)',
          position: 'relative', overflow: 'hidden',
          boxShadow: '0 8px 28px rgba(29,78,216,0.22)'
        }}>
          <Box sx={{ position: 'absolute', right: -60, top: -60, width: 240, height: 240, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.08)', pointerEvents: 'none' }} />
          <Box sx={{ position: 'absolute', right: 60, bottom: -80, width: 160, height: 160, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.05)', pointerEvents: 'none' }} />
          <Stack spacing={1.8}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Button variant="outlined" size="small" startIcon={<ArrowBackRoundedIcon />}
                onClick={() => setPoblacionalPanel('hub')}
                sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.5)', fontWeight: 700, borderRadius: 2,
                  '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.15)' } }}>
                Volver
              </Button>
              <Chip label="Empleabilidad" sx={{ bgcolor: 'rgba(255,255,255,0.22)', color: '#fff', fontWeight: 800, fontSize: 13, border: '1px solid rgba(255,255,255,0.35)' }} />
              <Chip label={dataAvailable ? 'Dashboard activo' : 'Esperando datos'} sx={{
                bgcolor: dataAvailable ? 'rgba(134,239,172,0.25)' : 'rgba(253,224,71,0.25)',
                color: dataAvailable ? '#d1fae5' : '#fef9c3', fontWeight: 700,
                border: `1px solid ${dataAvailable ? 'rgba(134,239,172,0.4)' : 'rgba(253,224,71,0.4)'}` }} />
              {hayPrograma && (
                <Chip
                  label={`Programa: ${empleabilidadUi.programa}`}
                  onDelete={() => setEmpleabilidadUi((prev) => ({ ...prev, programa: '', anios: [] }))}
                  sx={{ bgcolor: 'rgba(255,255,255,0.9)', color: '#1d4ed8', fontWeight: 800, maxWidth: 300,
                    '& .MuiChip-deleteIcon': { color: '#1d4ed8' } }} />
              )}
            </Stack>
            <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ xs: 'flex-start', lg: 'center' }}>
              <Box>
                <Typography sx={{ fontWeight: 900, fontSize: { xs: 24, md: 32 }, color: '#fff', lineHeight: 1.1, letterSpacing: '-0.5px' }}>
                  Analítica de Empleabilidad
                </Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.75)', mt: 0.5, fontSize: 14, fontWeight: 500 }}>
                  Haz clic en una barra del ranking para seleccionar el programa · Ajusta años con el filtro
                </Typography>
              </Box>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ minWidth: { xs: '100%', lg: 580 } }}>
                <FormControl size="small" fullWidth sx={{
                  '& .MuiOutlinedInput-root': { color: '#fff', borderRadius: 2, bgcolor: 'rgba(255,255,255,0.15)',
                    '& fieldset': { borderColor: 'rgba(255,255,255,0.4)' },
                    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.7)' },
                    '&.Mui-focused fieldset': { borderColor: '#fff' } },
                  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.8)' },
                  '& .MuiInputLabel-root.Mui-focused': { color: '#fff' },
                  '& .MuiSelect-icon': { color: 'rgba(255,255,255,0.8)' }
                }}>
                  <InputLabel id="emp-prog-lbl">Programa académico</InputLabel>
                  <Select labelId="emp-prog-lbl" label="Programa académico"
                    value={empleabilidadUi.programa}
                    onChange={(e) => setEmpleabilidadUi((prev) => ({ ...prev, programa: e.target.value, anios: [] }))}
                    renderValue={(v) => v || 'Todos los programas'}
                    MenuProps={{ PaperProps: { sx: { maxHeight: 340, borderRadius: 2, mt: 0.5 } } }}>
                    <MenuItem value="">Todos los programas</MenuItem>
                    {programas.map((p) => <MenuItem key={p} value={p} sx={{ fontSize: 13 }}>{p}</MenuItem>)}
                  </Select>
                </FormControl>
                <Autocomplete
                  multiple disableCloseOnSelect
                  options={aniosDisponibles}
                  value={aniosSeleccionados}
                  onChange={(_, newVal) => setEmpleabilidadUi((prev) => ({ ...prev, anios: newVal }))}
                  limitTags={2} size="small" fullWidth
                  noOptionsText="Sin años disponibles"
                  getLimitTagsText={(more) => `+${more} más`}
                  renderOption={(props, option, { selected }) => (
                    <li {...props} style={{ padding: '4px 12px' }}>
                      <Checkbox size="small" checked={selected}
                        sx={{ mr: 1, p: 0.3, color: '#2563eb', '&.Mui-checked': { color: '#1d4ed8' } }} />
                      <ListItemText primary={option} primaryTypographyProps={{ fontSize: 13, fontWeight: 600 }} />
                    </li>
                  )}
                  renderInput={(params) => (
                    <TextField {...params} label="Años específicos" placeholder={aniosSeleccionados.length === 0 ? 'Todos los años' : ''}
                      sx={{
                        '& .MuiOutlinedInput-root': { color: '#fff', bgcolor: 'rgba(255,255,255,0.15)', borderRadius: 2,
                          '& fieldset': { borderColor: 'rgba(255,255,255,0.4)' },
                          '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.7)' },
                          '&.Mui-focused fieldset': { borderColor: '#fff' },
                          '& input': { color: '#fff' },
                          '& input::placeholder': { color: 'rgba(255,255,255,0.55)', opacity: 1 } },
                        '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.75)' },
                        '& .MuiInputLabel-root.Mui-focused': { color: '#fff' },
                        '& .MuiSvgIcon-root': { color: 'rgba(255,255,255,0.7)' },
                        '& .MuiAutocomplete-clearIndicator': { color: 'rgba(255,255,255,0.7)' },
                        '& .MuiAutocomplete-popupIndicator': { color: 'rgba(255,255,255,0.7)' }
                      }} />
                  )}
                  renderTags={(value, getTagProps) =>
                    value.length <= 2
                      ? value.map((opt, idx) => (
                          <Chip {...getTagProps({ index: idx })} key={opt} label={opt} size="small"
                            sx={{ bgcolor: 'rgba(255,255,255,0.25)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', height: 22, fontSize: 12, fontWeight: 700,
                              '& .MuiChip-deleteIcon': { color: 'rgba(255,255,255,0.7)', '&:hover': { color: '#fff' } } }} />
                        ))
                      : [<Chip key="cnt" label={`${value.length} años`} size="small"
                            sx={{ bgcolor: 'rgba(255,255,255,0.25)', color: '#fff', border: '1px solid rgba(255,255,255,0.4)', height: 22, fontSize: 12, fontWeight: 700 }} />]
                  }
                  PaperComponent={({ children, ...rest }) => (
                    <Paper {...rest} elevation={8} sx={{ borderRadius: 2, mt: 0.5, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                      <Box sx={{ px: 1.5, pt: 1, pb: 0.5, borderBottom: '1px solid #f1f5f9' }}>
                        <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.8 }}>
                          {`${aniosSeleccionados.length} de ${aniosDisponibles.length} seleccionados`}
                        </Typography>
                      </Box>
                      {children}
                    </Paper>
                  )}
                />
              </Stack>
            </Stack>
          </Stack>
        </Paper>

        {!empleabilidadRows.length ? (
          renderPoblacionalPlaceholderPanel({
            title: 'Dashboard de Empleabilidad',
            description: 'Aún no hay datos importados en la subbase Empleabilidad.',
            templateHint: 'Importa la hoja BD_EMPLEABILIDAD.'
          })
        ) : (
          <>
            {/* KPI CARDS */}
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
              {EMP_KPIS.map((kpi, i) => (
                <Paper key={i} elevation={0} sx={{
                  p: { xs: 2.5, md: 3 }, borderRadius: 3, background: kpi.gradient,
                  color: '#fff', position: 'relative', overflow: 'hidden',
                  boxShadow: `0 10px 30px ${kpi.shadow}`,
                  transition: 'transform 0.25s cubic-bezier(.4,0,.2,1), box-shadow 0.25s cubic-bezier(.4,0,.2,1)',
                  '&:hover': { transform: 'translateY(-5px)', boxShadow: `0 20px 44px ${kpi.shadow}` }
                }}>
                  <Box sx={{ position: 'absolute', right: -18, top: '50%', transform: 'translateY(-50%)', opacity: 0.13 }}>{kpi.icon}</Box>
                  <Box sx={{ position: 'absolute', bottom: -28, left: -28, width: 110, height: 110, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.07)', pointerEvents: 'none' }} />
                  <Typography sx={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.1, opacity: 0.8, mb: 1.5, textTransform: 'uppercase', lineHeight: 1.45 }}>{kpi.label}</Typography>
                  <Typography sx={{ fontWeight: 900, fontSize: { xs: 36, md: 48 }, lineHeight: 1, mb: 1, letterSpacing: '-2px' }}>{kpi.value}</Typography>
                  <Stack direction="row" spacing={0.5} alignItems="center">
                    <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.55)' }} />
                    <Typography sx={{ fontSize: 13, opacity: 0.75, fontWeight: 500 }}>{kpi.sub}</Typography>
                  </Stack>
                </Paper>
              ))}
            </Box>

            {/* GRAFICA DE LINEAS */}
            {dataAvailable && (
              <Paper elevation={0} sx={{ p: { xs: 1.5, md: 2 }, borderRadius: 3, border: '1px solid #e8edf5', bgcolor: '#fff', boxShadow: '0 4px 24px rgba(15,23,42,0.07)', position: 'relative' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5, px: 0.5 }}>
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.3 }}>
                      <Box sx={{ width: 4, height: 20, borderRadius: 2, bgcolor: '#1d4ed8' }} />
                      <Typography sx={{ fontWeight: 900, fontSize: 16, color: '#0f172a' }}>Evolución de Empleabilidad</Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ color: '#64748b', ml: '20px', fontWeight: 500, fontSize: 12 }}>
                      📌 {chartTitle}{hayFiltroAnio && ` · Años: ${aniosSeleccionados.join(', ')}`}
                    </Typography>
                  </Box>
                  <Tooltip title="Copiar gráfico">
                    <IconButton size="small" onClick={() => copyChart('emp-line-chart')}
                      sx={{ bgcolor: '#f8fafc', border: '1px solid #e2e8f0', '&:hover': { bgcolor: '#eff6ff', borderColor: '#bfdbfe' } }}>
                      <ContentCopyIcon sx={{ fontSize: 16, color: '#64748b' }} />
                    </IconButton>
                  </Tooltip>
                </Stack>
                {lineData.length === 0 ? (
                  <Box sx={{ height: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, bgcolor: '#f8fafc', borderRadius: 2, border: '1px dashed #cbd5e1' }}>
                    <AutoGraphIcon sx={{ fontSize: 36, color: '#94a3b8' }} />
                    <Typography sx={{ fontWeight: 700, color: '#475569', fontSize: 14 }}>Sin datos para los años seleccionados</Typography>
                  </Box>
                ) : (
                  <Box id="emp-line-chart" sx={{ height: lineData.length === 1 ? 240 : 400 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={lineData} margin={{ top: 24, right: 30, left: 10, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="6 3" stroke="#c8d6e5" strokeWidth={1} />
                        <XAxis dataKey="anio" tick={{ fontSize: 12, fontWeight: 700, fill: '#475569' }}
                          axisLine={{ stroke: '#e2e8f0', strokeWidth: 1.5 }} tickLine={false}
                          label={{ value: 'Año', position: 'insideBottom', offset: -12, fill: '#64748b', fontWeight: 700, fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false}
                          tickFormatter={(v) => `${v}%`}
                          label={{ value: 'PORCENTAJE DE EMPLEABILIDAD', angle: -90, position: 'insideLeft', offset: -6, fill: '#64748b', fontWeight: 700, fontSize: 10 }} />
                        <RechartsTooltip
                          contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', fontSize: 13, fontWeight: 600 }}
                          formatter={(v, name) => [v !== null && v !== undefined ? `${Number(v).toFixed(2)}%` : 'Sin dato', name]}
                          labelFormatter={(l) => `Año ${l}`}
                          cursor={{ stroke: '#1d4ed8', strokeWidth: 1.5, strokeDasharray: '4 2' }} />
                        <Legend verticalAlign="bottom" height={36} wrapperStyle={{ paddingTop: 10, fontSize: 12, fontWeight: 700 }} />
                        <Line type="linear" dataKey="programa" name={hayPrograma ? 'Tasa Programa' : 'Promedio Institucional'} stroke="#1d4ed8" strokeWidth={2.8}
                          dot={{ r: 5, fill: '#1d4ed8', stroke: '#fff', strokeWidth: 2.5 }}
                          activeDot={{ r: 9, fill: '#1d4ed8', stroke: '#fff', strokeWidth: 3 }}>
                          <LabelList dataKey="programa" position="top" offset={8}
                            formatter={(v) => (v !== null && v !== undefined ? `${Number(v).toFixed(1)}%` : '')}
                            style={{ fontSize: 11, fontWeight: 800, fill: '#1d4ed8' }} />
                        </Line>
                        <Line type="linear" dataKey="nacional" name="Referente Nacional" stroke="#64748b" strokeWidth={2.2} strokeDasharray="4 3"
                          dot={{ r: 4, fill: '#64748b', stroke: '#fff', strokeWidth: 2 }}
                          activeDot={{ r: 7, fill: '#64748b', stroke: '#fff', strokeWidth: 2 }}>
                          <LabelList dataKey="nacional" position="bottom" offset={8}
                            formatter={(v) => (v !== null && v !== undefined ? `${Number(v).toFixed(1)}%` : '')}
                            style={{ fontSize: 10, fontWeight: 700, fill: '#64748b' }} />
                        </Line>
                      </LineChart>
                    </ResponsiveContainer>
                  </Box>
                )}
              </Paper>
            )}

            {/* RANKING — todos los programas, clicable como segmentador */}
            <Paper elevation={0} sx={{ p: { xs: 1.5, md: 2 }, borderRadius: 3, border: '1px solid #e8edf5', bgcolor: '#fff', boxShadow: '0 4px 24px rgba(15,23,42,0.07)' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5, px: 0.5 }}>
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.3 }}>
                    <Box sx={{ width: 4, height: 20, borderRadius: 2, bgcolor: '#0284c7' }} />
                    <Typography sx={{ fontWeight: 900, fontSize: 16, color: '#0f172a' }}>Ranking de Empleabilidad</Typography>
                    <Chip size="small" label="Clic para seleccionar programa"
                      sx={{ bgcolor: '#eff6ff', color: '#2563eb', fontWeight: 700, fontSize: 11, border: '1px solid #bfdbfe', height: 22 }} />
                  </Stack>
                  <Typography variant="body2" sx={{ color: '#64748b', ml: '20px', fontWeight: 500, fontSize: 12 }}>
                    {hayFiltroAnio
                      ? `Promedio año${aniosSeleccionados.length > 1 ? 's' : ''} ${aniosSeleccionados.join(', ')} · ${rankingData.length} programas`
                      : `Promedio histórico de todos los años · ${rankingData.length} programas`}
                  </Typography>
                </Box>
                <Tooltip title="Copiar gráfico">
                  <IconButton size="small" onClick={() => copyChart('emp-ranking-chart')}
                    sx={{ bgcolor: '#f8fafc', border: '1px solid #e2e8f0', '&:hover': { bgcolor: '#eff6ff', borderColor: '#bfdbfe' } }}>
                    <ContentCopyIcon sx={{ fontSize: 16, color: '#64748b' }} />
                  </IconButton>
                </Tooltip>
              </Stack>
              <Box sx={{ overflowY: 'auto', maxHeight: 560, mt: 1, '&::-webkit-scrollbar': { width: 10, height: 10 }, '&::-webkit-scrollbar-track': { bgcolor: '#f1f5f9', borderRadius: 3 }, '&::-webkit-scrollbar-thumb': { bgcolor: '#94a3b8', borderRadius: 3, '&:hover': { bgcolor: '#64748b' } } }}>
                <Box id="emp-ranking-chart" style={{ height: rankingHeight, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rankingData} layout="vertical"
                    margin={{ left: 0, right: 48, top: 2, bottom: 2 }}
                    barSize={20}
                    onClick={handleRankingClick}
                    style={{ cursor: 'pointer' }}>
                    <CartesianGrid strokeDasharray="6 3" stroke="#c8d6e5" strokeWidth={1} horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false}
                      tickFormatter={(v) => `${v}%`} />
                    <YAxis type="category" dataKey="label" width={155}
                      tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} axisLine={false} tickLine={false} />
                    <RechartsTooltip
                      contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', fontSize: 13 }}
                      formatter={(v, _, props) => {
                        const isSelected = props?.payload?.label === empleabilidadUi.programa;
                        return [`${Number(v).toFixed(2)}%`, isSelected ? '✓ Programa seleccionado' : 'Clic para seleccionar'];
                      }}
                      labelFormatter={(l) => l} />
                    <Bar dataKey="programa" radius={[0, 7, 7, 0]}>
                      {rankingData.map((entry, idx) => {
                        const isSelected = entry.label === empleabilidadUi.programa;
                        const haySeleccion = Boolean(empleabilidadUi.programa);
                        return (
                          <Cell key={idx}
                            fill={isSelected ? '#1d4ed8' : `hsl(${215 - idx * 6}, 72%, ${44 + idx * 1.8}%)`}
                            opacity={haySeleccion && !isSelected ? 0.4 : 1}
                            stroke={isSelected ? '#0f2d6b' : 'none'}
                            strokeWidth={isSelected ? 1.5 : 0} />
                        );
                      })}
                      <LabelList dataKey="programa" position="right"
                        formatter={(v) => `${Number(v).toFixed(1)}%`}
                        style={{ fontSize: 11, fontWeight: 700, fill: '#475569' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                </Box>
              </Box>
            </Paper>
          </>
        )}
      </Stack>
    );
  };
  const renderResumenEstadisticoPanel = () => {
    const { rows, averageRow, visibleYears } = resumenEstadisticoEstudiantesRows;
    const totalInscritos = rows.reduce((acc, row) => acc + row.inscritos, 0);
    const totalAdmitidos = rows.reduce((acc, row) => acc + row.admitidos, 0);
    const totalPrimerCurso = rows.reduce((acc, row) => acc + row.primerCurso, 0);
    const totalGraduados = rows.reduce((acc, row) => acc + row.graduados, 0);
    const visibleYearsLabel = visibleYears.length
      ? `${Math.max(...visibleYears)} a ${Math.min(...visibleYears)}`
      : 'Sin años disponibles';
    const academicRows = buildAcademicYearRows(visibleYears);
    const annualRows = buildAnnualRows(visibleYears);
    const activeMasterModule = CUADROS_MAESTROS_MODULES.find((item) => item.key === resumenEstadisticoUi.module) || CUADROS_MAESTROS_MODULES[1];
    const isStudentMasterModule = activeMasterModule.key === 'estudiantes';
    const masterTablesByModule = {
      informacion_general: [
        {
          key: 'portada_general',
          title: 'Información General',
          subtitle: 'Mapa maestro de módulos y hojas base detectadas.',
          columns: [
            { key: 'modulo', label: 'Módulo' },
            { key: 'hojas', label: 'Hojas base' },
            { key: 'estado', label: 'Estado' },
            { key: 'observacion', label: 'Observación' }
          ],
          rows: CUADROS_MAESTROS_MODULES.filter((module) => module.key !== 'informacion_general').map((module) => ({
            modulo: module.label,
            hojas: module.sheets.map((sheet) => sheet.trim()).join(', '),
            estado: module.key === 'estudiantes' ? 'Integrado' : 'Diseñado',
            observacion: module.key === 'estudiantes' ? 'Con datos visibles y exportación activa.' : 'Tabla estructurada y lista para llenado estadístico.'
          }))
        }
      ],
      estudiantes: [
        {
          key: 'estudiantes',
          title: 'Cuadros Maestros de Estudiantes',
          subtitle: `Filtro actual: ${resumenEstadisticoUi.programa || 'Todos los programas'}.`,
          columns: [
            { key: 'anio', label: 'Año' },
            { key: 'periodo', label: 'Período académico' },
            { key: 'inscritos', label: 'Inscritos', type: 'number' },
            { key: 'admitidos', label: 'Admitidos', type: 'number' },
            { key: 'tasaSelectividad', label: 'Tasa de selectividad', type: 'rate' },
            { key: 'matriculados', label: 'Matriculados', type: 'number' },
            { key: 'primerCurso', label: 'Primer curso', type: 'number' },
            { key: 'tasaAbsorcion', label: 'Tasa de absorción', type: 'rate' },
            { key: 'graduados', label: 'N° total de graduados', type: 'number' },
            { key: 'desercionSpadies', label: 'Tasa de deserción programa anual según SPADIES', type: 'rate' },
            { key: 'promedioSaberPro', label: 'Promedio del puntaje global del Programa en Saber Pro', type: 'number' },
            { key: 'movilidadSalienteNacional', label: 'Movilidad saliente nacional', type: 'number' },
            { key: 'movilidadSalienteInternacional', label: 'Movilidad saliente internacional', type: 'number' },
            { key: 'movilidadEntranteNacional', label: 'Movilidad entrante nacional', type: 'number' },
            { key: 'movilidadEntranteInternacional', label: 'Movilidad entrante internacional', type: 'number' }
          ],
          rows,
          averageRow
        }
      ],
      profesores: [
        {
          key: 'profesores_detallado',
          title: 'Profesores Listado Detallado',
          subtitle: 'Base estructurada para detalle de profesores por año y periodo.',
          columns: [
            { key: 'anio', label: 'Año' },
            { key: 'periodo', label: 'Período académico' },
            { key: 'planta', label: 'Planta', type: 'number' },
            { key: 'tiempoCompleto', label: 'Tiempo completo', type: 'number' },
            { key: 'medioTiempo', label: 'Medio tiempo', type: 'number' },
            { key: 'catedra', label: 'Cátedra', type: 'number' },
            { key: 'doctores', label: 'Doctores', type: 'number' },
            { key: 'magister', label: 'Magíster', type: 'number' }
          ],
          rows: academicRows.map((row) => ({ ...row, planta: 0, tiempoCompleto: 0, medioTiempo: 0, catedra: 0, doctores: 0, magister: 0 }))
        },
        {
          key: 'profesores_resumen',
          title: 'Profesores Resumen Contractual y Formativo',
          subtitle: 'Resumen base para composición contractual y nivel de formación.',
          columns: [
            { key: 'anio', label: 'Año' },
            { key: 'vinculacion', label: 'Tipo de vinculación' },
            { key: 'cantidad', label: 'Cantidad', type: 'number' },
            { key: 'participacion', label: 'Participación %', type: 'rate' }
          ],
          rows: annualRows.flatMap((row) => ([
            { anio: row.anio, vinculacion: 'Planta', cantidad: 0, participacion: 0 },
            { anio: row.anio, vinculacion: 'Tiempo completo', cantidad: 0, participacion: 0 },
            { anio: row.anio, vinculacion: 'Cátedra', cantidad: 0, participacion: 0 }
          ]))
        }
      ],
      movilidad: [
        {
          key: 'movilidad_profesores',
          title: 'Profesores Movilidad',
          subtitle: 'Estructura de movilidad docente.',
          columns: [
            { key: 'anio', label: 'Año' },
            { key: 'periodo', label: 'Período académico' },
            { key: 'salienteNacional', label: 'Saliente nacional', type: 'number' },
            { key: 'salienteInternacional', label: 'Saliente internacional', type: 'number' },
            { key: 'entranteNacional', label: 'Entrante nacional', type: 'number' },
            { key: 'entranteInternacional', label: 'Entrante internacional', type: 'number' }
          ],
          rows: academicRows.map((row) => ({ ...row, salienteNacional: 0, salienteInternacional: 0, entranteNacional: 0, entranteInternacional: 0 }))
        },
        {
          key: 'movilidad_estudiantes',
          title: 'Estudiantes Movilidad',
          subtitle: 'Estructura de movilidad estudiantil.',
          columns: [
            { key: 'anio', label: 'Año' },
            { key: 'periodo', label: 'Período académico' },
            { key: 'salienteNacional', label: 'Saliente nacional', type: 'number' },
            { key: 'salienteInternacional', label: 'Saliente internacional', type: 'number' },
            { key: 'entranteNacional', label: 'Entrante nacional', type: 'number' },
            { key: 'entranteInternacional', label: 'Entrante internacional', type: 'number' }
          ],
          rows: academicRows.map((row) => ({ ...row, salienteNacional: 0, salienteInternacional: 0, entranteNacional: 0, entranteInternacional: 0 }))
        }
      ],
      investigacion: [
        {
          key: 'investigacion_grupos',
          title: 'Investigación, grupos y profesores',
          subtitle: 'Tabla base para consolidado anual de investigación.',
          columns: [
            { key: 'anio', label: 'Año' },
            { key: 'grupos', label: 'Grupos de investigación', type: 'number' },
            { key: 'profesores', label: 'Profesores investigadores', type: 'number' },
            { key: 'semilleros', label: 'Semilleros', type: 'number' },
            { key: 'proyectos', label: 'Proyectos', type: 'number' },
            { key: 'productos', label: 'Productos', type: 'number' }
          ],
          rows: annualRows.map((row) => ({ ...row, grupos: 0, profesores: 0, semilleros: 0, proyectos: 0, productos: 0 }))
        }
      ],
      bienestar: [
        {
          key: 'bienestar_estadisticas',
          title: 'Estadísticas de Bienestar',
          subtitle: 'Tabla base de cobertura y atención.',
          columns: [
            { key: 'anio', label: 'Año' },
            { key: 'periodo', label: 'Período académico' },
            { key: 'estudiantesAtendidos', label: 'Estudiantes atendidos', type: 'number' },
            { key: 'docentesAtendidos', label: 'Docentes atendidos', type: 'number' },
            { key: 'administrativosAtendidos', label: 'Administrativos atendidos', type: 'number' },
            { key: 'actividades', label: 'Actividades / jornadas', type: 'number' }
          ],
          rows: academicRows.map((row) => ({ ...row, estudiantesAtendidos: 0, docentesAtendidos: 0, administrativosAtendidos: 0, actividades: 0 }))
        }
      ],
      proyeccion_social: [
        {
          key: 'proyeccion_social',
          title: 'Proyección social o extensión',
          subtitle: 'Tabla base para seguimiento institucional de extensión.',
          columns: [
            { key: 'anio', label: 'Año' },
            { key: 'proyectos', label: 'Proyectos / programas', type: 'number' },
            { key: 'beneficiariosInternos', label: 'Beneficiarios internos', type: 'number' },
            { key: 'beneficiariosExternos', label: 'Beneficiarios externos', type: 'number' },
            { key: 'eventos', label: 'Eventos / actividades', type: 'number' },
            { key: 'alianzas', label: 'Alianzas', type: 'number' }
          ],
          rows: annualRows.map((row) => ({ ...row, proyectos: 0, beneficiariosInternos: 0, beneficiariosExternos: 0, eventos: 0, alianzas: 0 }))
        }
      ],
      convenios: [
        {
          key: 'convenios',
          title: 'Convenios',
          subtitle: 'Tabla base para convenios institucionales.',
          columns: [
            { key: 'anio', label: 'Año' },
            { key: 'activos', label: 'Convenios activos', type: 'number' },
            { key: 'nacionales', label: 'Nacionales', type: 'number' },
            { key: 'internacionales', label: 'Internacionales', type: 'number' },
            { key: 'nuevos', label: 'Nuevos', type: 'number' },
            { key: 'finalizados', label: 'Finalizados', type: 'number' }
          ],
          rows: annualRows.map((row) => ({ ...row, activos: 0, nacionales: 0, internacionales: 0, nuevos: 0, finalizados: 0 }))
        }
      ]
    };
    const activeMasterTables = masterTablesByModule[activeMasterModule.key] || [];
    const renderTableCellValue = (value, type = 'text') => {
      if (type === 'number') return formatNumber(value);
      if (type === 'rate') return formatSummaryRate(value);
      return String(value ?? '0');
    };
    const renderMasterModuleTables = () => (
      <Stack spacing={1.6}>
        <Grid container spacing={1.4}>
          {[
            { label: 'Módulo activo', value: activeMasterModule.label, tone: activeMasterModule.tone, plain: true },
            { label: 'Hojas base', value: activeMasterModule.sheets.length, tone: '#334155' },
            { label: 'Estado', value: 'Estructura base lista', tone: '#16a34a', plain: true },
            { label: 'Integración de datos', value: 'Pendiente por conectar', tone: '#d97706', plain: true }
          ].map((item) => (
            <Grid item xs={12} sm={6} lg={3} key={item.label}>
              <Paper elevation={0} sx={{ p: 1.5, borderRadius: 2.6, border: '1px solid #e2e8f0', bgcolor: '#fff' }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800 }}>{item.label}</Typography>
                <Typography sx={{ mt: 0.55, fontWeight: 900, fontSize: item.plain ? 18 : 24, color: '#0f172a' }}>
                  {item.value}
                </Typography>
                <Box sx={{ mt: 0.75, height: 4, borderRadius: 999, bgcolor: `${item.tone}1f` }}>
                  <Box sx={{ width: '100%', height: '100%', borderRadius: 999, bgcolor: item.tone }} />
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>

        {activeMasterTables.map((table) => (
          <Paper key={table.key} elevation={0} sx={{ borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff', overflow: 'hidden' }}>
            <Box sx={{ px: 2, py: 1.4, borderBottom: '1px solid #e2e8f0', background: 'linear-gradient(90deg, #eff6ff 0%, #f8fafc 100%)' }}>
              <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 17 }}>{table.title}</Typography>
              <Typography variant="body2" sx={{ color: '#64748b' }}>{table.subtitle}</Typography>
            </Box>
            <TableContainer sx={{ maxHeight: 560 }}>
              <Table stickyHeader size="small" sx={{ minWidth: Math.max(980, table.columns.length * 120) }}>
                <TableHead>
                  <TableRow>
                    {table.columns.map((column) => (
                      <TableCell key={column.key} align={column.type === 'number' || column.type === 'rate' ? 'right' : 'center'} sx={{ bgcolor: '#f8fafc', fontWeight: 800 }}>
                        {column.label}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {table.rows.map((row, rowIndex) => (
                    <TableRow key={`${table.key}-${rowIndex}`} hover>
                      {table.columns.map((column) => (
                        <TableCell key={column.key} align={column.type === 'number' || column.type === 'rate' ? 'right' : 'center'} sx={{ fontWeight: column.type === 'rate' ? 700 : 500 }}>
                          {renderTableCellValue(row[column.key], column.type)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                  {table.averageRow && (
                    <TableRow sx={{ '& td': { bgcolor: '#eef4ff', fontWeight: 900 } }}>
                      {table.columns.map((column, index) => (
                        <TableCell key={column.key} align={column.type === 'number' || column.type === 'rate' ? 'right' : 'center'}>
                          {index === 0 ? 'Promedio' : index === 1 ? '' : renderTableCellValue(table.averageRow[column.key], column.type)}
                        </TableCell>
                      ))}
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        ))}
      </Stack>
    );

    return (
      <Stack spacing={2.2}>
        <Paper
          elevation={0}
          sx={{
            p: { xs: 1.6, md: 2 },
            border: '1px solid #d7e3f7',
            borderRadius: 3,
            background: 'linear-gradient(135deg, #f8fbff 0%, #eef4ff 55%, #f7fbff 100%)'
          }}
        >
          <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.2} justifyContent="space-between" alignItems={{ xs: 'flex-start', lg: 'center' }}>
            <Stack spacing={0.8}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={() => setPoblacionalPanel('hub')}>
                  Volver a dashboards Poblacional
                </Button>
                <Chip label="Cuadros Maestros" sx={{ bgcolor: '#dcfce7', color: '#166534', fontWeight: 800 }} />
                <Chip label={activeMasterModule.label} sx={{ bgcolor: '#dbeafe', color: '#1d4ed8', fontWeight: 800 }} />
              </Stack>
              <Box>
                <Typography sx={{ fontWeight: 900, fontSize: { xs: 22, md: 28 }, color: '#0f172a', lineHeight: 1.12 }}>
                  Cuadros Maestros
                </Typography>
                <Typography sx={{ color: '#5b6578', mt: 0.35 }}>
                  Contenedor institucional de cuadros maestros. Estudiantes ya está operativo; los demás módulos quedan diseñados y listos para integración incremental.
                </Typography>
              </Box>
            </Stack>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.1} sx={{ width: { xs: '100%', lg: 'auto' } }}>
              {isStudentMasterModule && (
              <FormControl size="small" sx={{ minWidth: { xs: '100%', md: 360 } }}>
                <InputLabel id="resumen-estadistico-programa-label">Programa</InputLabel>
                <Select
                  labelId="resumen-estadistico-programa-label"
                  label="Programa"
                  displayEmpty
                  value={resumenEstadisticoUi.programa}
                  onChange={(e) => setResumenEstadisticoUi((prev) => ({ ...prev, programa: e.target.value }))}
                  renderValue={(v) => v || 'Todos los programas'}
                >
                  <MenuItem value="">Todos los programas</MenuItem>
                  {resumenEstadisticoProgramOptions.map((programa) => (
                    <MenuItem key={programa} value={programa}>{programa}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              )}
              <Button
                variant="contained"
                startIcon={<DownloadIconSmall />}
                onClick={handleDownloadResumenEstadisticoTable}
                sx={{ ...GI_PRIMARY_ACTION_BTN_SX, minWidth: { xs: '100%', md: 240 } }}
              >
                Descargar Excel maestro
              </Button>
            </Stack>
          </Stack>
        </Paper>

        <Paper elevation={0} sx={{ p: 1.3, borderRadius: 2.8, border: '1px solid #dbe6f5', bgcolor: '#fff' }}>
          <Typography sx={{ fontWeight: 800, color: '#0f172a', mb: 1 }}>Módulos de Cuadros Maestros</Typography>
          <Box
            sx={{
              display: 'grid',
              gap: 1,
              gridTemplateColumns: {
                xs: 'repeat(2, minmax(0, 1fr))',
                md: 'repeat(4, minmax(0, 1fr))'
              }
            }}
          >
            {CUADROS_MAESTROS_MODULES.map((module) => {
              const active = module.key === activeMasterModule.key;
              return (
                <Button
                  key={module.key}
                  onClick={() => setResumenEstadisticoUi((prev) => ({ ...prev, module: module.key }))}
                  disableElevation
                  sx={{
                    textTransform: 'none',
                    fontWeight: 800,
                    borderRadius: 1.8,
                    px: 1.6,
                    py: 1.2,
                    minHeight: 58,
                    whiteSpace: 'normal',
                    lineHeight: 1.15,
                    border: active ? '1px solid transparent' : '1px solid #c7d8f5',
                    color: active ? '#ffffff' : module.tone,
                    background: active ? `linear-gradient(135deg, ${module.tone} 0%, #1e3a8a 100%)` : '#f8fbff',
                    '&:hover': {
                      background: active ? `linear-gradient(135deg, ${module.tone} 0%, #1e3a8a 100%)` : '#f1f6ff',
                      borderColor: active ? 'transparent' : '#aac4f6'
                    }
                  }}
                >
                  {module.shortLabel}
                </Button>
              );
            })}
          </Box>
        </Paper>

        {isStudentMasterModule ? (
        <>
        <Grid container spacing={1.4}>
          {[
            { label: 'Inscritos acumulados', value: totalInscritos, tone: '#2563eb' },
            { label: 'Admitidos acumulados', value: totalAdmitidos, tone: '#dc2626' },
            { label: 'Primer curso acumulado', value: totalPrimerCurso, tone: '#475569' },
            { label: 'Graduados acumulados', value: totalGraduados, tone: '#0f766e' }
          ].map((item) => (
            <Grid item xs={12} sm={6} lg={3} key={item.label}>
              <Paper elevation={0} sx={{ p: 1.5, borderRadius: 2.6, border: '1px solid #e2e8f0', bgcolor: '#fff' }}>
                <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800 }}>{item.label}</Typography>
                <Typography sx={{ mt: 0.55, fontWeight: 900, fontSize: 24, color: '#0f172a' }}>{formatNumber(item.value)}</Typography>
                <Box sx={{ mt: 0.75, height: 4, borderRadius: 999, bgcolor: `${item.tone}1f` }}>
                  <Box sx={{ width: '100%', height: '100%', borderRadius: 999, bgcolor: item.tone }} />
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>

        <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff', overflow: 'hidden' }}>
          <Box sx={{ px: 2, py: 1.4, borderBottom: '1px solid #e2e8f0', background: 'linear-gradient(90deg, #eff6ff 0%, #f8fafc 100%)' }}>
            <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 17 }}>Cuadros Maestros de Estudiantes</Typography>
            <Typography variant="body2" sx={{ color: '#64748b' }}>
              Vista consolidada para reporte institucional. Filtro actual: {resumenEstadisticoUi.programa || 'Todos los programas'}. Años visibles: {visibleYearsLabel}.
            </Typography>
          </Box>
          <TableContainer sx={{ maxHeight: 640 }}>
            <Table stickyHeader size="small" sx={{ minWidth: 1750 }}>
              <TableHead>
                <TableRow>
                  <TableCell rowSpan={2} align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 88 }}>Año</TableCell>
                  <TableCell rowSpan={2} align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 120 }}>Período académico</TableCell>
                  <TableCell rowSpan={2} align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 96 }}>Inscritos</TableCell>
                  <TableCell rowSpan={2} align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 96 }}>Admitidos</TableCell>
                  <TableCell rowSpan={2} align="center" sx={{ bgcolor: '#eff6ff', fontWeight: 800, minWidth: 118 }}>Tasa de selectividad</TableCell>
                  <TableCell colSpan={2} align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 900 }}>Matriculados</TableCell>
                  <TableCell rowSpan={2} align="center" sx={{ bgcolor: '#eff6ff', fontWeight: 800, minWidth: 118 }}>Tasa de absorción</TableCell>
                  <TableCell rowSpan={2} align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 120 }}>N° total de graduados</TableCell>
                  <TableCell rowSpan={2} align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 140 }}>Tasa de deserción programa anual según SPADIES</TableCell>
                  <TableCell rowSpan={2} align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 140 }}>Promedio del puntaje global del Programa en Saber Pro</TableCell>
                  <TableCell colSpan={2} align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 900 }}>Total Estudiantes en movilidad saliente</TableCell>
                  <TableCell colSpan={2} align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 900 }}>Total Estudiantes en movilidad entrante</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 104 }}>Matriculados</TableCell>
                  <TableCell align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 104 }}>Primer curso</TableCell>
                  <TableCell align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 96 }}>Nacional</TableCell>
                  <TableCell align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 110 }}>Internacional</TableCell>
                  <TableCell align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 96 }}>Nacional</TableCell>
                  <TableCell align="center" sx={{ bgcolor: '#f8fafc', fontWeight: 800, minWidth: 110 }}>Internacional</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={`${row.anio}-${row.periodo}`}
                    hover
                    sx={{
                      '& td': {
                        borderTop: row.isYearGroupStart ? '2px solid #cfe0fb' : undefined
                      }
                    }}
                  >
                    {row.yearRowSpan > 0 ? (
                      <TableCell rowSpan={row.yearRowSpan} align="center" sx={{ fontWeight: 800, verticalAlign: 'middle', bgcolor: '#fcfdff' }}>
                        {row.anio}
                      </TableCell>
                    ) : null}
                    <TableCell align="center" sx={{ fontWeight: 700 }}>{row.periodo === '1' ? 'I' : 'II'}</TableCell>
                    <TableCell align="right">{formatNumber(row.inscritos)}</TableCell>
                    <TableCell align="right">{formatNumber(row.admitidos)}</TableCell>
                    <TableCell align="right" sx={{ bgcolor: '#f8fbff', fontWeight: 700 }}>{formatSummaryRate(row.tasaSelectividad)}</TableCell>
                    <TableCell align="right">{formatNumber(row.matriculados)}</TableCell>
                    <TableCell align="right">{formatNumber(row.primerCurso)}</TableCell>
                    <TableCell align="right" sx={{ bgcolor: '#f8fbff', fontWeight: 700 }}>{formatSummaryRate(row.tasaAbsorcion)}</TableCell>
                    <TableCell align="right">{formatNumber(row.graduados)}</TableCell>
                    <TableCell align="right" sx={{ bgcolor: '#f8fbff', fontWeight: 700 }}>{formatSummaryRate(row.desercionSpadies)}</TableCell>
                    <TableCell align="right">0</TableCell>
                    <TableCell align="right">0</TableCell>
                    <TableCell align="right">0</TableCell>
                    <TableCell align="right">0</TableCell>
                    <TableCell align="right">0</TableCell>
                  </TableRow>
                ))}
                <TableRow sx={{ '& td': { bgcolor: '#eef4ff', fontWeight: 900 } }}>
                  <TableCell colSpan={2} align="center">Promedio</TableCell>
                  <TableCell align="right">{formatNumber(averageRow.inscritos)}</TableCell>
                  <TableCell align="right">{formatNumber(averageRow.admitidos)}</TableCell>
                  <TableCell align="right">{formatSummaryRate(averageRow.tasaSelectividad)}</TableCell>
                  <TableCell align="right">{formatNumber(averageRow.matriculados)}</TableCell>
                  <TableCell align="right">{formatNumber(averageRow.primerCurso)}</TableCell>
                  <TableCell align="right">{formatSummaryRate(averageRow.tasaAbsorcion)}</TableCell>
                  <TableCell align="right">{formatNumber(averageRow.graduados)}</TableCell>
                  <TableCell align="right">{formatSummaryRate(averageRow.desercionSpadies)}</TableCell>
                  <TableCell align="right">0</TableCell>
                  <TableCell align="right">0</TableCell>
                  <TableCell align="right">0</TableCell>
                  <TableCell align="right">0</TableCell>
                  <TableCell align="right">0</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
        </>
        ) : (
          renderMasterModuleTables()
        )}
      </Stack>
    );
  };

  const renderContextoExternoDashboardPanel = () => {
    const parsed = contextoExternoRows.map((row) => {
      const meta = parseObservacionesToMap(row.observaciones);
      return {
        ...row,
        meta,
        valorNum: normalizeNumber(row.valor),
        baseIndicador: String(meta.base || '').trim() || String(row.indicador || '').trim(),
        alcanceMeta: String(meta.alcance || '').trim() || null,
        periodoRef: String(meta.periodo_ref || '').trim(),
        programaObjetivo: String(meta.programa_objetivo || '').trim(),
        tipoRegistroCx: String(meta.tipo_registro || '').trim(),
        sectorMeta: String(meta.sector || '').trim()
      };
    });

    const programaObjetivoOptions = Array.from(new Set(parsed.map((r) => r.programaObjetivo).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'es'));
    const alcanceOptions = ['Todos', ...Array.from(new Set(parsed.map((r) => r.alcanceMeta).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'es'))];
    const baseOptions = ['Todos', ...Array.from(new Set(parsed.map((r) => r.baseIndicador).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'es'))];

    const filteredMain = parsed.filter((r) =>
      (!contextoExternoUi.programaObjetivo || r.programaObjetivo === contextoExternoUi.programaObjetivo) &&
      (contextoExternoUi.alcance === 'Todos' || r.alcanceMeta === contextoExternoUi.alcance) &&
      (contextoExternoUi.base === 'Todos' || r.baseIndicador === contextoExternoUi.base)
    );

    const periodCatalog = Array.from(new Set(
      filteredMain
        .filter((r) => r.periodoRef)
        .map((r) => r.periodoRef)
    ))
      .map((label) => ({ label, order: parsePeriodoLabelToSort(label) || 0 }))
      .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, 'es'));

    const selectedPeriods = (contextoExternoUi.periodos || []).filter((p) => periodCatalog.some((x) => x.label === p));
    const filtered = filteredMain.filter((r) => !selectedPeriods.length || !r.periodoRef || selectedPeriods.includes(r.periodoRef));

    const ofertaRows = filtered.filter((r) => r.baseIndicador === 'Oferta');
    const seriesRowsCx = filtered.filter((r) => r.baseIndicador !== 'Oferta');
    const totalOferta = ofertaRows.length;
    const ofertaNacional = ofertaRows.filter((r) => (r.alcanceMeta || '').toLowerCase() === 'nacional').length;
    const ofertaRegional = ofertaRows.filter((r) => (r.alcanceMeta || '').toLowerCase() === 'regional').length;

    const seriesByPeriodoMap = new Map();
    seriesRowsCx.forEach((r) => {
      const period = r.periodoRef || `${Number(r.anio) || ''}`.trim();
      if (!period) return;
      const key = `${period}||${r.baseIndicador}`;
      if (!seriesByPeriodoMap.has(key)) {
        seriesByPeriodoMap.set(key, { periodLabel: period, periodOrder: parsePeriodoLabelToSort(period), base: r.baseIndicador, total: 0 });
      }
      seriesByPeriodoMap.get(key).total += r.valorNum;
    });

    const trendRows = Array.from(seriesByPeriodoMap.values())
      .sort((a, b) => a.periodOrder - b.periodOrder || a.base.localeCompare(b.base, 'es'));
    const trendPeriods = Array.from(new Set(trendRows.map((r) => r.periodLabel)))
      .map((label) => ({ label, order: parsePeriodoLabelToSort(label) }))
      .sort((a, b) => a.order - b.order);
    const trendBases = Array.from(new Set(trendRows.map((r) => r.base))).sort((a, b) => a.localeCompare(b, 'es'));
    const trendChartData = trendPeriods.map((p) => {
      const row = { periodLabel: p.label, periodOrder: p.order };
      trendBases.forEach((b) => {
        const item = trendRows.find((x) => x.periodLabel === p.label && x.base === b);
        row[b] = item ? item.total : 0;
      });
      return row;
    });

    const rankingProgramas = Array.from(
      seriesRowsCx.reduce((map, r) => {
        const key = String(r.programa || '').trim() || 'Sin programa';
        map.set(key, (map.get(key) || 0) + r.valorNum);
        return map;
      }, new Map()).entries()
    )
      .map(([label, total]) => ({ label, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);

    const alcanceComposition = [
      { label: 'Nacional', total: ofertaNacional, color: '#2563eb' },
      { label: 'Regional', total: ofertaRegional, color: '#0ea5a4' }
    ];

    const hasData = Boolean(contextoExternoRows.length);

    return (
      <Stack spacing={2.2}>
        <Paper elevation={0} sx={{ p: { xs: 1.6, md: 2 }, border: '1px solid #c7f0ea', borderRadius: 3, background: 'linear-gradient(135deg, #f0fdfa 0%, #effcf8 52%, #f8fffd 100%)' }}>
          <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.4} justifyContent="space-between" alignItems={{ xs: 'flex-start', lg: 'center' }}>
            <Stack spacing={0.8}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={() => setPoblacionalPanel('contexto_externo')}>
                  Volver a Contexto Externo
                </Button>
                <Chip label="Contexto Externo" sx={{ bgcolor: '#ccfbf1', color: '#0f766e', fontWeight: 800 }} />
                <Chip label={hasData ? 'Dashboard activo' : 'Esperando datos'} sx={{ bgcolor: hasData ? '#dcfce7' : '#fff7ed', color: hasData ? '#166534' : '#c2410c', fontWeight: 700 }} />
              </Stack>
              <Box>
                <Typography sx={{ fontWeight: 900, fontSize: { xs: 22, md: 28 }, color: '#0f172a', lineHeight: 1.15 }}>
                  Analitica de Contexto Externo
                </Typography>
                <Typography sx={{ color: '#5b6578', mt: 0.35 }}>
                  Oferta nacional/regional y series historicas externas para benchmarking del programa.
                </Typography>
              </Box>
            </Stack>
            <Grid container spacing={1} sx={{ width: { xs: '100%', lg: 820 }, maxWidth: '100%' }}>
              <Grid item xs={12} md={4}>
                <FormControl fullWidth size="small">
                  <InputLabel id="cx-programa-objetivo-label">Programa objetivo</InputLabel>
                  <Select
                    labelId="cx-programa-objetivo-label"
                    label="Programa objetivo"
                    value={contextoExternoUi.programaObjetivo}
                    onChange={(e) => setContextoExternoUi((prev) => ({ ...prev, programaObjetivo: e.target.value }))}
                    renderValue={(v) => v || 'Todos'}
                  >
                    <MenuItem value="">Todos</MenuItem>
                    {programaObjetivoOptions.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2.5}>
                <FormControl fullWidth size="small">
                  <InputLabel id="cx-alcance-label">Cobertura</InputLabel>
                  <Select labelId="cx-alcance-label" label="Cobertura" value={contextoExternoUi.alcance} onChange={(e) => setContextoExternoUi((prev) => ({ ...prev, alcance: e.target.value }))}>
                    {alcanceOptions.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2.5}>
                <FormControl fullWidth size="small">
                  <InputLabel id="cx-base-label">Base</InputLabel>
                  <Select labelId="cx-base-label" label="Base" value={contextoExternoUi.base} onChange={(e) => setContextoExternoUi((prev) => ({ ...prev, base: e.target.value }))}>
                    {baseOptions.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel id="cx-periodos-label">Periodos</InputLabel>
                  <Select
                    labelId="cx-periodos-label"
                    label="Periodos"
                    multiple
                    value={selectedPeriods}
                    onChange={(e) => {
                      const value = typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value;
                      setContextoExternoUi((prev) => ({ ...prev, periodos: value }));
                    }}
                    renderValue={(vals) => {
                      const arr = Array.isArray(vals) ? vals : [];
                      if (!arr.length) return 'Todos';
                      if (arr.length <= 2) return arr.join(', ');
                      return `${arr.length} periodos`;
                    }}
                  >
                    {periodCatalog.map((p) => (
                      <MenuItem key={p.label} value={p.label}>
                        <Checkbox checked={selectedPeriods.includes(p.label)} />
                        <ListItemText primary={p.label} />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Stack>
        </Paper>

        {!hasData ? (
          renderPoblacionalPlaceholderPanel({
            title: 'Dashboard de Contexto Externo',
            description: 'Aún no hay datos importados en la subbase Contexto Externo.',
            templateHint: 'Importa la plantilla consolidada con hojas OFERTA COLOMBIA/REGIONAL e historicos NACIONAL/REGIONAL.'
          })
        ) : (
          <>
            <Grid container spacing={1.4}>
              {[
                { label: 'Registros analizados', value: filtered.length, tone: '#0ea5a4', sub: 'Filas estadisticas segun filtros' },
                { label: 'Oferta total', value: totalOferta, tone: '#2563eb', sub: 'Programas comparables en oferta' },
                { label: 'Oferta regional', value: ofertaRegional, tone: '#0f766e', sub: 'Valle/Cauca/Nariño/Putumayo (según plantilla)' },
                { label: 'Series historicas', value: trendChartData.length, tone: '#d97706', sub: 'Periodos con datos disponibles' }
              ].map((kpi) => (
                <Grid item xs={12} sm={6} lg={3} key={kpi.label}>
                  <Paper elevation={0} sx={{ p: 1.6, borderRadius: 2.6, border: '1px solid #e5edf7', bgcolor: '#fff', height: '100%' }}>
                    <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800 }}>{kpi.label}</Typography>
                    <Typography sx={{ mt: 0.6, fontWeight: 900, fontSize: 26, color: '#0f172a', lineHeight: 1.05 }}>{formatNumber(kpi.value)}</Typography>
                    <Typography variant="body2" sx={{ mt: 0.35, color: '#64748b' }}>{kpi.sub}</Typography>
                    <Box sx={{ mt: 0.8, height: 4, borderRadius: 99, bgcolor: `${kpi.tone}22` }}>
                      <Box sx={{ width: '100%', height: '100%', borderRadius: 99, bgcolor: kpi.tone }} />
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>

            <Grid container spacing={1.6}>
              <Grid item xs={12} xl={8}>
                <Paper elevation={0} sx={{ p: 1.6, borderRadius: 2.8, border: '1px solid #e2e8f0', bgcolor: '#fff', height: '100%' }}>
                  <Typography sx={{ fontWeight: 900, color: '#0f172a' }}>Tendencia historica consolidada</Typography>
                  <Typography variant="body2" sx={{ color: '#64748b', mb: 1.1 }}>Suma por periodo para la base seleccionada (o todas), derivada de las hojas nacionales/regionales.</Typography>
                  <Box sx={{ height: 380 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trendChartData} margin={{ top: 10, right: 16, left: 6, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="periodLabel" tick={{ fontSize: 11 }} interval={0} angle={trendChartData.length > 10 ? -20 : 0} textAnchor={trendChartData.length > 10 ? 'end' : 'middle'} height={trendChartData.length > 10 ? 52 : 28} />
                        <YAxis />
                        <RechartsTooltip formatter={(v) => [formatNumber(v), 'Total']} />
                        <Legend />
                        {trendBases.slice(0, 6).map((baseKey, idx) => {
                          const colors = ['#0ea5a4', '#2563eb', '#f59e0b', '#7c3aed', '#ef4444', '#0891b2'];
                          return <Line key={baseKey} type="monotone" dataKey={baseKey} stroke={colors[idx % colors.length]} strokeWidth={2.6} dot={false} />;
                        })}
                      </LineChart>
                    </ResponsiveContainer>
                  </Box>
                </Paper>
              </Grid>
              <Grid item xs={12} xl={4}>
                <Stack spacing={1.6} sx={{ height: '100%' }}>
                  <Paper elevation={0} sx={{ p: 1.5, borderRadius: 2.6, border: '1px solid #e2e8f0', bgcolor: '#fff' }}>
                    <Typography sx={{ fontWeight: 900, color: '#0f172a', mb: 0.2 }}>Composicion oferta</Typography>
                    <Typography variant="body2" sx={{ color: '#64748b', mb: 1 }}>Distribucion de la oferta por cobertura en la muestra filtrada.</Typography>
                    <Box sx={{ height: 220 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={alcanceComposition}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="label" />
                          <YAxis />
                          <RechartsTooltip formatter={(v) => [formatNumber(v), 'Programas']} />
                          <Bar dataKey="total" radius={[8, 8, 0, 0]}>
                            {alcanceComposition.map((r) => <Cell key={r.label} fill={r.color} />)}
                            <LabelList dataKey="total" position="top" formatter={(v) => formatNumber(v)} />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </Paper>
                  <Paper elevation={0} sx={{ p: 1.5, borderRadius: 2.6, border: '1px solid #e2e8f0', bgcolor: '#fff', flex: 1 }}>
                    <Typography sx={{ fontWeight: 900, color: '#0f172a', mb: 0.2 }}>Programas con mayor volumen</Typography>
                    <Typography variant="body2" sx={{ color: '#64748b', mb: 1 }}>Suma histórica de registros en la base filtrada (top 8).</Typography>
                    <Stack spacing={0.9}>
                      {rankingProgramas.slice(0, 8).map((item) => (
                        <Box key={item.label}>
                          <Stack direction="row" justifyContent="space-between" spacing={1}>
                            <Typography variant="body2" sx={{ color: '#0f172a', fontWeight: 600 }}>{item.label}</Typography>
                            <Typography variant="body2" sx={{ color: '#0f766e', fontWeight: 800 }}>{formatNumber(item.total)}</Typography>
                          </Stack>
                          <LinearProgress variant="determinate" value={rankingProgramas[0]?.total ? Math.min(100, (item.total / rankingProgramas[0].total) * 100) : 0} sx={{ mt: 0.4, height: 6, borderRadius: 10, bgcolor: '#ccfbf1', '& .MuiLinearProgress-bar': { bgcolor: '#14b8a6' } }} />
                        </Box>
                      ))}
                    </Stack>
                  </Paper>
                </Stack>
              </Grid>
            </Grid>
          </>
        )}
      </Stack>
    );
  };

  const renderMatriculadosDashboardPanel = () => {
    const bundleLoading = !matriculadosBundleReady;
    const total = normalizeNumber(matriculadosPanelData?.totalRegistros || 0);
    const visibleTotal = normalizeNumber(activeTerritorialScope?.total || total);
    const topDepto = matriculadosDepartments[0] || null;
    const topMunicipio = selectedMatriculadosDepartment?.municipios?.[0] || null;
    const internationalTotal = matriculadosCountries.reduce((acc, item) => acc + normalizeNumber(item.total || 0), 0);
    const originPieData = [
      { name: 'Colombia', total: Math.max(0, total - internationalTotal), color: '#1d4ed8' },
      { name: 'Internacional', total: internationalTotal, color: '#f59e0b' }
    ].filter((item) => item.total > 0);
    const nivelesFormacionData = (matriculadosPanelData?.nivelesFormacion || []).map((item, index) => ({
      name: item?.name || `Nivel ${index + 1}`,
      total: normalizeNumber(item?.total || 0)
    }));
    const historicoByYear = Object.values(
      (matriculadosHistorico || []).reduce((acc, item) => {
        const year = String(Number(item?.anio || 0) || '');
        if (!year) return acc;
        if (!acc[year]) acc[year] = { anio: year, semestre1: 0, semestre2: 0, total: 0 };
        const semesterKey = String(item?.semestre || '1') === '2' ? 'semestre2' : 'semestre1';
        const totalItem = normalizeNumber(item?.total || 0);
        acc[year][semesterKey] += totalItem;
        acc[year].total += totalItem;
        return acc;
      }, {})
    ).sort((a, b) => Number(a.anio) - Number(b.anio));
    const geoCentroidMatches = matriculadosDepartmentsMapData.reduce((acc, item) => {
      const key = normalizeGeoNameKey(item.name);
      return deptCentroids[key] ? acc + 1 : acc;
    }, 0);
    const hasAnyData = Boolean(visibleTotal || matriculadosDepartments.length || matriculadosCountries.length || sexPieData.length || matriculadosHistorico.length);
    const hasGeoData = hasAnyData || activeSeries.length > 0 || matriculadosPanelData !== null;
    const deptSummaryRows = [...matriculadosDepartmentsMapData]
      .sort((a, b) => normalizeNumber(b.total || 0) - normalizeNumber(a.total || 0));
    const selectedDeptTotal = normalizeNumber(selectedMatriculadosDepartment?.total || 0);
    const muniSummaryRows = [...matriculadosMunicipiosMapData]
      .sort((a, b) => normalizeNumber(b.total || 0) - normalizeNumber(a.total || 0));
    const muniSummaryColumns = chunkArray(muniSummaryRows, 10);
    const deptTableTotal = Math.max(
      deptSummaryRows.reduce((acc, item) => acc + normalizeNumber(item.total || 0), 0),
      1
    );
    const muniTableTotal = Math.max(
      muniSummaryRows.reduce((acc, item) => acc + normalizeNumber(item.total || 0), 0),
      1
    );
    const _mfPeriodos = matFilters.periodos || [];
    const _aniosSent = _mfPeriodos.length > 0
      ? [...new Set(_mfPeriodos.map((p) => String(p).split('-')[0]))]
      : (matFilters.anios || []);
    const _semestresSent = _mfPeriodos.length > 0
      ? [...new Set(_mfPeriodos.map((p) => String(p).split('-')[1]))]
      : ['1', '2'];
    const appliedFilters = matriculadosPanelData?.filtrosAplicados || {};
    const mapFiltersAligned = (
      JSON.stringify([...new Set((matFilters.programas || []).map(normalizeProgramKey))].sort()) === JSON.stringify([...new Set((appliedFilters.programas || []).map(normalizeProgramKey))].sort())
      && JSON.stringify([..._aniosSent].map(String).sort()) === JSON.stringify([...(appliedFilters.anios || [])].map(String).sort())
      && JSON.stringify([..._semestresSent].sort()) === JSON.stringify([...(appliedFilters.periodos || ['1', '2'])].map(String).sort())
      && JSON.stringify([...(geoTerritorialAppliedFilters.sexos || [])].sort()) === JSON.stringify([...(appliedFilters.sexos || [])].sort())
      && JSON.stringify([...(geoTerritorialAppliedFilters.niveles || [])].sort()) === JSON.stringify([...(appliedFilters.niveles || [])].sort())
    );
    const SEX_META = {
      Femenino:    { key: 'Femenino',    label: 'FEMENINO',    color: '#EC4899', bg: '#fdf2f8', iconGender: 'F' },
      Masculino:   { key: 'Masculino',   label: 'MASCULINO',   color: '#3B82F6', bg: '#eff6ff', iconGender: 'M' },
      'No binario':{ key: 'No binario',  label: 'NO BINARIO',  color: '#8b5cf6', bg: '#f5f3ff', iconGender: 'N' }
    };
    const SEX_ORDER = ['Femenino', 'Masculino', 'No binario'];
    const programasPorSexo = matriculadosPanelData?.programasPorSexo || {};
    // El backend puede devolver claves en mayúsculas (FEMENINO, MASCULINO) o título (Femenino).
    // Construimos un mapa normalizado para acceso case-insensitive.
    const programasPorSexoNorm = Object.fromEntries(
      Object.entries(programasPorSexo).map(([k, v]) => [k.toUpperCase(), v])
    );
    const sexoRows = SEX_ORDER
      .map((k) => {
        const progList = programasPorSexoNorm[k.toUpperCase()] || [];
        /* Primary: sum from programasPorSexo (always available with geo dashboard data) */
        const tFromPrograms = progList.reduce((s, p) => s + normalizeNumber(p.total || 0), 0);
        /* Fallback: from sexPieData if programasPorSexo not populated */
        const found = sexPieData.find((i) => String(i.name || '').toLowerCase() === k.toLowerCase());
        const t = tFromPrograms > 0 ? tFromPrograms : normalizeNumber(found?.total || 0);
        return {
          ...(SEX_META[k] || { key: k, label: k.toUpperCase(), color: '#64748b', bg: '#f8fafc', iconGender: 'N' }),
          total: t,
          pct: 0, /* calculated below after grand total */
          programas: progList
        };
      })
      .filter((r) => r.total > 0);
    const sexoGrandTotal = Math.max(sexoRows.reduce((s, r) => s + r.total, 0), 1);
    sexoRows.forEach((r) => { r.pct = (r.total / sexoGrandTotal) * 100; });
    // Usamos programasDisponibles del geo dashboard (viene de filteredRows del backend) para
    // que los niveles de formación sean dinámicos: aparecen/desaparecen con los filtros y
    // reflejan datos nuevos (ej. Maestría 2026) sin depender de la tabla de estadísticas.
    // Deduplica por clave canónica, prefiriendo la variante CON tilde como label de display
    const _hasAccents = (s) => /[áéíóúÁÉÍÓÚñÑüÜ]/.test(String(s));
    const uniqueProgramLabels = (() => {
      const seen = new Map();
      (matriculadosPanelData?.programasDisponibles || []).filter(Boolean).forEach((label) => {
        const key = normalizeProgramKey(label);
        if (!key) return;
        if (!seen.has(key) || (!_hasAccents(seen.get(key)) && _hasAccents(label))) {
          seen.set(key, label);
        }
      });
      return Array.from(seen.values());
    })();
    const historicoCompareExtremes = historicoByYear.reduce((acc, row) => {
      const values = [normalizeNumber(row.semestre1 || 0), normalizeNumber(row.semestre2 || 0)];
      const min = Math.min(...values);
      const max = Math.max(...values);
      return {
        min: Math.min(acc.min, min),
        max: Math.max(acc.max, max)
      };
    }, { min: Number.POSITIVE_INFINITY, max: 0 });
    const historicoCompareMin = Number.isFinite(historicoCompareExtremes.min) ? historicoCompareExtremes.min : 0;
    const historicoCompareMax = historicoCompareExtremes.max > 0 ? historicoCompareExtremes.max : 1;
    const historicoPadding = Math.max(2, Math.round((historicoCompareMax - historicoCompareMin) * 0.12));
    const historicoDomainMin = Math.max(0, historicoCompareMin - historicoPadding);
    const historicoDomainMax = historicoCompareMax + historicoPadding;

    /* ── Histórico semestral: usa matHistoricoCache (no filtrado por período) cuando está
       disponible, para mostrar SIEMPRE todos los años sin importar el filtro activo ── */
    const semCompareData = (() => {
      if (matHistoricoCache && matHistoricoCache.length > 0) {
        const byYear = {};
        matHistoricoCache.forEach((item) => {
          const parts = String(item.periodLabel || '').split('-');
          const anio = parts[0];
          const sem = parts[1];
          if (!anio || !sem) return;
          if (!byYear[anio]) byYear[anio] = { anio, s1: null, s2: null, total: 0 };
          if (sem === '1') byYear[anio].s1 = normalizeNumber(item.total || 0);
          if (sem === '2') byYear[anio].s2 = normalizeNumber(item.total || 0);
          byYear[anio].total = (byYear[anio].s1 || 0) + (byYear[anio].s2 || 0);
        });
        return Object.values(byYear).sort((a, b) => Number(a.anio) - Number(b.anio));
      }
      return (matriculadosPanelData?.semestres || [])
        .map((s) => ({
          anio: String(s.anio),
          s1: s.semestre1 ? normalizeNumber(s.semestre1) : null,
          s2: s.semestre2 ? normalizeNumber(s.semestre2) : null,
          total: normalizeNumber(s.semestre1 || 0) + normalizeNumber(s.semestre2 || 0)
        }))
        .sort((a, b) => Number(a.anio) - Number(b.anio));
    })();

    /* ── Formation levels ── */
    const NIVEL_META = {
      TECNOLOGICO:    { label: 'Tecnológico',    color: '#b45309', bg: '#fffbeb' },
      PROFESIONAL:    { label: 'Profesional',    color: '#1d4ed8', bg: '#eff6ff' },
      ESPECIALIZACION:{ label: 'Especialización',color: '#0f766e', bg: '#f0fdf4' },
      MAESTRIA:       { label: 'Maestría',       color: '#7c3aed', bg: '#f5f3ff' },
      DOCTORADO:      { label: 'Doctorado',      color: '#9f1239', bg: '#fff1f2' }
    };
    const NIVEL_ORDER = ['TECNOLOGICO', 'PROFESIONAL', 'ESPECIALIZACION', 'MAESTRIA', 'DOCTORADO'];
    const levelProgramsMap = uniqueProgramLabels.reduce((acc, programName) => {
      const level = classifyProgramLevel(programName);
      if (!acc[level]) acc[level] = [];
      acc[level].push(programName);
      return acc;
    }, {});
    const nivelesRows = NIVEL_ORDER
      .map((nivelKey) => ({
        nivel: nivelKey,
        total: (levelProgramsMap[nivelKey] || []).length,
        programas: (levelProgramsMap[nivelKey] || []).slice().sort(),
        ...(NIVEL_META[nivelKey] || { label: nivelKey, color: '#64748b', bg: '#f8fafc' })
      }))
      .filter((r) => r.total > 0);
    const nivelTotal = Math.max(nivelesRows.reduce((s, r) => s + r.total, 0), 1);

    /* ── Map markers (geo pins) ── */
    const maxDeptVal = Math.max(...deptGeoPolygons.map((s) => s.total || 0), 1);
    const deptPins = departmentMapPins.map((item) => ({
      ...item,
      isSelected: normalizeGeoNameKey(item.name || '') === normalizeGeoNameKey(matriculadosGeoSelection || ''),
      scale: Math.max(0.82, normalizeNumber(item.total || 0) / maxDeptVal)
    }));

    /* ── Municipality markers ── */
    const muniMaxVal = Math.max(...municipalityPins.map((p) => normalizeNumber(p.total || 0)), 1);
    const municipalityMarkerGroups = buildGeoMarkerClusters({
      items: municipalityPins.map((item) => ({
        ...item,
        percent: selectedDeptTotal > 0 ? (normalizeNumber(item.total || 0) / selectedDeptTotal) * 100 : 0
      })),
      radius: 20,
      minItems: 2
    })
      .sort((a, b) => normalizeNumber(b.total || 0) - normalizeNumber(a.total || 0));

    /* ── Number formatter (compact: 10k, 1.2M) ── */
    const fmtCompact = (n) => {
      const v = normalizeNumber(n || 0);
      if (v >= 1000000) return (v / 1000000).toFixed(1) + 'M';
      if (v >= 1000) return (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k';
      return String(v);
    };

    return (
      <Box sx={{ width: '100%' }}>
      <Stack spacing={0}>

        {true && (<>

        {/* ── NO-DATA CALLOUT ── */}
        {!hasAnyData && (
          <Box sx={{ px: { xs: 2, sm: 2.5 }, py: 1.8, background: '#eef2ff', borderBottom: '2px solid #bfdbfe' }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'flex-start', sm: 'center' }}>
              <Box sx={{ bgcolor: '#dbeafe', borderRadius: 2, p: 1.3, display: 'flex', flexShrink: 0 }}>
                <SchoolIcon sx={{ color: '#1d4ed8', fontSize: 26 }} />
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 800, fontSize: 13.5, color: '#1e3a8a' }}>
                  Panel en espera de datos · Sin registros en la base de Matriculados
                </Typography>
                <Typography sx={{ fontSize: 12, color: '#475569', mt: 0.3 }}>
                  Para activar todos los gráficos, importa la base <strong>Matriculados</strong> y la <strong>Georreferencia DIVIPOLA</strong> en el módulo de Gestión de Bases de Datos.
                </Typography>
              </Box>
            </Stack>
          </Box>
        )}

        {/* ── GEO MAP + DEPT TABLE ── */}
        <Paper elevation={0} sx={{ borderRadius: 0, borderTop: '1px solid #dbeafe', borderBottom: '1px solid #dbeafe', overflow: 'hidden', mt: 0 }}>
          <Box sx={{ px: 2.2, py: 1.3, background: 'linear-gradient(135deg,#0f2f57 0%,#1d4f8c 100%)', display: 'flex', alignItems: 'center', gap: 1.2 }}>
            <Box sx={{ bgcolor: 'rgba(255,255,255,0.14)', borderRadius: 1.5, p: 0.6, display: 'flex', flexShrink: 0 }}>
              <PlaceIcon sx={{ fontSize: 17, color: '#fff' }} />
            </Box>
            <Box>
              <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 13.5 }}>Distribución Geográfica — Colombia</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.70)', fontSize: 11 }}>
                {deptGeoPolygons.filter((s) => s.total > 0).length} departamentos con registros · clic para ver municipios
              </Typography>
            </Box>
          </Box>
          <Box sx={{ p: { xs: 1.2, md: 2 } }}>
            <Box
              sx={{
                width: '100%',
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.55fr) minmax(0, 0.95fr)' },
                alignItems: 'stretch'
              }}
            >
              {/* SVG Colombia map */}
              <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                <Box
                  sx={{
                    width: '100%',
                    minHeight: { xs: 400, sm: 500, md: 620, lg: 720 },
                    height: { xs: 480, sm: 620, md: 780, lg: 900 },
                    maxHeight: { xs: 540, sm: 700, md: 860, lg: 980 },
                    position: 'relative',
                    bgcolor: '#f0f7ff',
                    border: '1px solid #dbeafe',
                    borderRadius: 2.5,
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <svg
                    viewBox={`0 0 ${COLOMBIA_MAP_CANVAS_WIDTH} ${COLOMBIA_MAP_CANVAS_HEIGHT}`}
                    style={{ width: 'auto', height: '100%', maxWidth: '100%', display: 'block' }}
                    preserveAspectRatio="xMidYMid meet"
                  >
                    {/* Polygon fills (choropleth) */}
                    {deptGeoPolygons.map((shape) => {
                      const isSelected = shape.key === normalizeGeoNameKey(matriculadosGeoSelection || '');
                      const baseBlue = shape.total > 0 ? shape.intensity : 0;
                      const fillColor = isSelected
                        ? '#1d4ed8'
                        : shape.total > 0
                          ? `rgba(29,78,216,${(0.10 + baseBlue * 0.75).toFixed(2)})`
                          : '#e8f0fe';
                      return (
                        <path
                          key={shape.key}
                          d={shape.path}
                          fill={fillColor}
                          stroke="#f8fbff"
                          strokeWidth="0.8"
                          style={{ cursor: shape.total > 0 ? 'pointer' : 'default', transition: 'fill 0.18s ease' }}
                          onClick={() => {
                            if (shape.total > 0) {
                              handleSelectMatriculadosDepartment(shape.name);
                            }
                          }}
                        >
                          <title>{shape.name}: {formatNumber(shape.total)} matriculados</title>
                        </path>
                      );
                    })}
                  </svg>
                  <svg
                    viewBox={`0 0 ${COLOMBIA_MAP_CANVAS_WIDTH} ${COLOMBIA_MAP_CANVAS_HEIGHT}`}
                    style={{ width: '100%', height: '100%', display: 'block', position: 'absolute', inset: 0, overflow: 'visible', zIndex: 2, pointerEvents: 'none' }}
                    preserveAspectRatio="xMidYMid meet"
                  >
                    {deptPins.map((m) => {
                      const totalLabel = formatNumber(m.total);
                      const badgeWidth = clampValue(Math.max((totalLabel.length * 8.6) + 14, 40), 40, 78);
                      const badgeHeight = 22;
                      const spreadSeed = hashString(m.key || m.name || '');
                      const spreadX = ((spreadSeed % 9) - 4) * 8;
                      const spreadY = ((Math.floor(spreadSeed / 9) % 7) - 3) * 6;
                      const badgeX = clampValue((m.x - (badgeWidth / 2)) + spreadX, 10, COLOMBIA_MAP_CANVAS_WIDTH - badgeWidth - 10);
                      const badgeY = clampValue((m.y - 36) + spreadY, 10, COLOMBIA_MAP_CANVAS_HEIGHT - badgeHeight - 10);
                      const markerColor = m.isSelected ? '#dc2626' : '#1d4ed8';
                      const shadowColor = m.isSelected ? 'rgba(220,38,38,0.22)' : 'rgba(29,78,216,0.20)';
                      const deptLabel = m.name.length > 15 ? m.name.substring(0, 13) + '...' : m.name;
                      const nameY = badgeY - 7;
                      const textX = badgeX + (badgeWidth / 2);
                      return (
                        <g
                          key={m.key}
                          style={{ cursor: 'pointer', pointerEvents: 'all' }}
                          onClick={() => handleSelectMatriculadosDepartment(m.name)}
                        >
                          <ellipse cx={m.x} cy={m.y + 20} rx="18" ry="7" fill={shadowColor} />
                          {/* Department name label above badge */}
                          <text
                            x={textX}
                            y={nameY}
                            textAnchor="middle"
                            fontSize="9.8"
                            fill="#0f172a"
                            fontWeight="700"
                            fontFamily="system-ui,sans-serif"
                            stroke="white"
                            strokeWidth="3.5"
                            paintOrder="stroke"
                          >
                            {deptLabel}
                          </text>
                          {/* Count badge */}
                          <rect x={badgeX} y={badgeY} width={badgeWidth} height={badgeHeight} rx="12" fill="#ffffff" stroke={markerColor} strokeWidth="1.8" />
                          <text
                            x={textX}
                            y={badgeY + 15}
                            textAnchor="middle"
                            fontSize="10.6"
                            fill={markerColor}
                            fontWeight="900"
                            fontFamily="system-ui,sans-serif"
                          >
                            {totalLabel}
                          </text>
                          {/* Pin marker */}
                          <g transform={`translate(${m.x - 16}, ${m.y - 6})`}>
                            <path
                              d="M16 29C16 29 27 18.8 27 11.8C27 5.9 22.1 1 16 1C9.9 1 5 5.9 5 11.8C5 18.8 16 29 16 29Z"
                              fill="#ffffff"
                              stroke={markerColor}
                              strokeWidth="2.2"
                              strokeLinejoin="round"
                            />
                            <circle
                              cx="16"
                              cy="12"
                              r="5.5"
                              fill="none"
                              stroke={markerColor}
                              strokeWidth="2"
                            />
                          </g>
                          <title>{`${m.name}: ${formatNumber(m.total)} matriculados (${Number(m.percent || 0).toFixed(1)}%)`}</title>
                        </g>
                      );
                    })}
                  </svg>
                  {/* Color scale legend */}
                  {deptGeoPolygons.length > 0 && (
                    <Box sx={{ position: 'absolute', bottom: 8, left: 10, display: 'flex', flexDirection: 'column', gap: 0.3 }}>
                      <Typography sx={{ fontSize: 9, color: '#475569', fontWeight: 700 }}>Densidad</Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4 }}>
                        <Box sx={{ width: 40, height: 8, borderRadius: 2, background: 'linear-gradient(to right, rgba(29,78,216,0.12), rgba(29,78,216,0.85))' }} />
                        <Typography sx={{ fontSize: 8, color: '#64748b' }}>min â†’ max</Typography>
                      </Box>
                    </Box>
                  )}
                  {hasAnyData && deptGeoPolygons.length === 0 && (
                    <Stack
                      alignItems="center"
                      justifyContent="center"
                      spacing={1.2}
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(160deg, #eff6ff 0%, #dbeafe 60%, #bfdbfe 100%)'
                      }}
                    >
                      <PlaceIcon sx={{ fontSize: 44, color: '#60a5fa' }} />
                      <Typography sx={{ color: '#1d4ed8', fontWeight: 800, fontSize: 13.5 }}>
                        Mapa base no disponible
                      </Typography>
                      <Typography sx={{ color: '#475569', fontSize: 11.5, maxWidth: 280, textAlign: 'center' }}>
                        No se pudo cargar el geojson de Colombia en este entorno. Los datos siguen disponibles en tablas y gráficos.
                      </Typography>
                    </Stack>
                  )}
                  {!hasAnyData && (
                    <Stack alignItems="center" justifyContent="center" spacing={2} sx={{
                      position: 'absolute', inset: 0,
                      background: 'linear-gradient(160deg, #eff6ff 0%, #dbeafe 60%, #bfdbfe 100%)'
                    }}>
                      {/* Colombia outline placeholder */}
                      <Box sx={{
                        width: 110, height: 130,
                        background: 'linear-gradient(160deg, #bfdbfe 0%, #93c5fd 100%)',
                        clipPath: 'polygon(35% 0%, 70% 5%, 100% 18%, 92% 42%, 78% 50%, 95% 68%, 85% 88%, 60% 100%, 30% 95%, 8% 80%, 0% 55%, 15% 35%, 5% 18%)',
                        opacity: 0.7,
                        flexShrink: 0
                      }} />
                      <Box sx={{ textAlign: 'center', px: 2 }}>
                        <Typography sx={{ color: '#1e40af', fontWeight: 900, fontSize: 15, mb: 0.5 }}>Mapa en espera de datos</Typography>
                        <Typography sx={{ color: '#3b82f6', fontSize: 12.5, fontWeight: 600, mb: 0.5 }}>Sin registros geolocalizados</Typography>
                        <Typography sx={{ color: '#64748b', fontSize: 11.5, maxWidth: 260, lineHeight: 1.5 }}>
                          Importa la base <strong style={{ color: '#1d4ed8' }}>Matriculados</strong> y <strong style={{ color: '#1d4ed8' }}>Georreferencia DIVIPOLA</strong> para activar el choropleth interactivo
                        </Typography>
                      </Box>
                    </Stack>
                  )}
                </Box>
              </Box>
              {/* Department table */}
              <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                <Box
                  sx={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    p: { xs: 2, sm: 2 },
                    minHeight: { xs: 400, sm: 500, md: 620, lg: 720 },
                    maxHeight: { xs: 540, sm: 700, md: 860, lg: 980 },
                    border: '1px solid #dbeafe',
                    borderRadius: 2.5,
                    bgcolor: '#fff'
                  }}
                >
                  <Typography sx={{ fontWeight: 800, color: '#0f172a', fontSize: 13, mb: 0.8, flexShrink: 0 }}>Resumen por departamento</Typography>
                  {deptSummaryRows.length === 0 && (
                    <Stack alignItems="center" justifyContent="center" spacing={1.5} sx={{ flex: 1, py: 6 }}>
                      <PlaceIcon sx={{ fontSize: 44, color: '#bfdbfe' }} />
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography sx={{ color: '#1d4ed8', fontWeight: 700, fontSize: 13 }}>Sin distribución departamental</Typography>
                        <Typography sx={{ color: '#94a3b8', fontSize: 11.5, mt: 0.4, maxWidth: 220 }}>Los datos aparecerán aquí una vez importes la base Matriculados</Typography>
                      </Box>
                    </Stack>
                  )}
                  <Box sx={{ flex: 1, overflowY: 'auto', minHeight: 0,
                      display: 'grid',
                      gridTemplateColumns: deptSummaryRows.length > 8 ? 'repeat(2, 1fr)' : '1fr',
                      gap: '3px 6px', alignContent: 'start'
                    }}>
                      {deptSummaryRows.map((item, idx) => {
                        const pct = (normalizeNumber(item.total || 0) / deptTableTotal) * 100;
                        const isSelected = normalizeGeoNameKey(item.name) === normalizeGeoNameKey(matriculadosGeoSelection || '');
                        return (
                          <Box
                            key={item.name}
                            onClick={() => handleSelectMatriculadosDepartment(item.name)}
                            sx={{
                              px: 1, py: 0.65, borderRadius: 1.5, cursor: 'pointer',
                              bgcolor: isSelected ? '#dbeafe' : 'transparent',
                              border: `1px solid ${isSelected ? '#93c5fd' : 'transparent'}`,
                              '&:hover': { bgcolor: isSelected ? '#dbeafe' : '#f8fafc' },
                              transition: 'all 0.15s'
                            }}
                          >
                            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.5 }}>
                              <Stack direction="row" alignItems="center" spacing={0.8} sx={{ minWidth: 0 }}>
                                <Typography sx={{ fontSize: 10, color: '#94a3b8', fontWeight: 700, minWidth: 16, flexShrink: 0 }}>{idx + 1}</Typography>
                                <Typography sx={{ fontSize: 12, color: '#0f172a', fontWeight: isSelected ? 800 : 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {normalizeUiUpper(String(item.name || ''))}
                                </Typography>
                              </Stack>
                              <Stack direction="row" spacing={0.4} alignItems="center" sx={{ flexShrink: 0, ml: 0.5 }}>
                                <Typography sx={{ fontSize: 11.5, color: '#1d4ed8', fontWeight: 800 }}>{formatNumber(item.total)}</Typography>
                                <Typography sx={{ fontSize: 9.5, color: '#94a3b8' }}>({pct.toFixed(1)}%)</Typography>
                              </Stack>
                            </Stack>
                            <Box sx={{ height: 4, bgcolor: '#e2e8f0', borderRadius: 99 }}>
                              <Box sx={{ width: Math.min(100, pct) + '%', height: '100%', bgcolor: isSelected ? '#1d4ed8' : '#60a5fa', borderRadius: 99, transition: 'width 0.5s ease' }} />
                            </Box>
                          </Box>
                        );
                      })}
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
        </Paper>

        {/* ── ROW 2: MUNICIPIOS (SIEMPRE VISIBLE) ── */}
        <Paper ref={municipalSectionRef} elevation={0} sx={{ borderRadius: 0, borderTop: '1px solid #d1fae5', borderBottom: '1px solid #d1fae5', overflow: 'hidden' }}>
          <Box sx={{ px: 2.2, py: 1.3, background: 'linear-gradient(135deg,#065f46 0%,#0f766e 100%)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Stack direction="row" spacing={1.2} alignItems="center">
              <Box sx={{ bgcolor: 'rgba(255,255,255,0.14)', borderRadius: 1.5, p: 0.6, display: 'flex' }}>
                <LocationCityIcon sx={{ fontSize: 17, color: '#fff' }} />
              </Box>
              <Box>
                <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 13.5 }}>
                  {matriculadosGeoSelection ? `Municipios — ${normalizeUiUpper(matriculadosGeoSelection)}` : 'Distribución Municipal'}
                </Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.70)', fontSize: 11 }}>
                  {matriculadosGeoSelection
                    ? `${formatNumber(selectedDeptTotal)} matriculados · ${(selectedMatriculadosDepartment?.municipios || []).length} municipios`
                    : 'Selecciona un departamento en el mapa superior para ver el detalle municipal'}
                </Typography>
              </Box>
            </Stack>
            {matriculadosGeoSelection && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 16 }} />}
                onClick={() => {
                  setMatriculadosGeoSelection('');
                  setMatriculadosMunicipioSelection('');
                }}
                sx={{
                  color: '#fff',
                  borderColor: 'rgba(255,255,255,0.28)',
                  fontWeight: 800,
                  textTransform: 'none',
                  '&:hover': { borderColor: 'rgba(255,255,255,0.48)', bgcolor: 'rgba(255,255,255,0.08)' }
                }}
              >
                Volver a Colombia
              </Button>
            )}
          </Box>
          <Box sx={{ p: { xs: 1.2, md: 2 } }}>
            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: '1fr',
                alignItems: 'stretch'
              }}
            >
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: { xs: 580, sm: 740, md: 900, lg: 1020 },
                    border: '1px solid #c9d9ef',
                    borderRadius: 2.5,
                    overflow: 'hidden',
                    bgcolor: '#eef4ff',
                    boxShadow: '0 10px 30px rgba(30,58,138,0.08)'
                  }}
                >
                <Box sx={{ px: 1.8, py: 1.1, borderBottom: '1px solid #dbeafe', background: 'linear-gradient(135deg, rgba(30,64,175,0.14) 0%, rgba(30,64,175,0.04) 100%)' }}>
                  <Typography sx={{ fontWeight: 900, color: '#1e3a8a', fontSize: 13.5 }}>
                    {matriculadosGeoSelection ? `Departamento seleccionado: ${normalizeUiUpper(matriculadosGeoSelection)}` : 'Mapa del departamento'}
                  </Typography>
                  <Typography sx={{ color: '#1e40af', fontSize: 11.2, mt: 0.2 }}>
                    {matriculadosGeoSelection
                      ? 'Silueta departamental y división municipal (clic sobre municipio para seleccionar)'
                      : 'La seccion inferior se activa al hacer clic en un departamento del mapa de Colombia'}
                  </Typography>
                </Box>
                <Box sx={{ width: '100%', flex: 1, minHeight: 0, bgcolor: '#edf3ff', overflow: 'hidden', position: 'relative' }}>
                {matriculadosGeoSelection && selectedDeptGeoPolygon ? (
                  <svg
                    viewBox={`0 0 ${DEPARTMENT_MAP_CANVAS_WIDTH} ${DEPARTMENT_MAP_CANVAS_HEIGHT}`}
                    style={{ width: '100%', height: '100%', display: 'block', position: 'absolute', top: 0, left: 0 }}
                    preserveAspectRatio="xMidYMid meet"
                  >
                    <path d={buildSvgPathFromRings(selectedDeptGeoPolygon.rings, { minLon: muniMapBounds.lonMin, maxLon: muniMapBounds.lonMax, minLat: muniMapBounds.latMin, maxLat: muniMapBounds.latMax }, DEPARTMENT_MAP_CANVAS_WIDTH, DEPARTMENT_MAP_CANVAS_HEIGHT, DEPARTMENT_MAP_CANVAS_PADDING)} fill="#eef4ff" stroke="#bfdbfe" strokeWidth="1.1" />
                    {deptMunicipalityPolygons.map((poly) => {
                      const isSelected = normalizeGeoNameKey(matriculadosMunicipioSelection || '') === poly.muniKey;
                      const pct = selectedDeptTotal > 0 ? (normalizeNumber(poly.total || 0) / selectedDeptTotal) * 100 : 0;
                      const fillColor = poly.total > 0
                        ? `rgba(59,130,246,${Math.min(0.58, 0.10 + (poly.intensity * 0.46)).toFixed(2)})`
                        : 'rgba(255,255,255,0.48)';
                      return (
                        <path
                          key={poly.key}
                          d={poly.path}
                          fill={isSelected ? '#3b82f6' : fillColor}
                          stroke={isSelected ? '#2563eb' : '#f8fbff'}
                          strokeWidth={isSelected ? 1.05 : 0.75}
                          style={{ cursor: 'pointer', transition: 'all .15s ease' }}
                          onClick={() => setMatriculadosMunicipioSelection((prev) => (prev === poly.name ? '' : poly.name))}
                          onMouseEnter={() => {
                            const point = projectLonLatToSvg({
                              lon: Number(poly.centroidLon),
                              lat: Number(poly.centroidLat),
                              bbox: { minLon: muniMapBounds.lonMin, maxLon: muniMapBounds.lonMax, minLat: muniMapBounds.latMin, maxLat: muniMapBounds.latMax },
                              width: DEPARTMENT_MAP_CANVAS_WIDTH,
                              height: DEPARTMENT_MAP_CANVAS_HEIGHT,
                              padding: DEPARTMENT_MAP_CANVAS_PADDING
                            });
                            setGeoHoverCard({ x: point.x, y: point.y, title: normalizeUiUpper(poly.name), total: normalizeNumber(poly.total || 0), percent: pct });
                          }}
                          onMouseLeave={() => setGeoHoverCard(null)}
                        >
                          <title>Municipio: {poly.name} | Total estudiantes: {formatNumber(poly.total)}</title>
                        </path>
                      );
                    })}
                    {municipalityMarkerGroups.map((group) => {
                      const isCluster = Boolean(group.isCluster && Number(group.clusterCount || 0) > 1);
                      const isSelected = !isCluster && normalizeGeoNameKey(matriculadosMunicipioSelection || '') === normalizeGeoNameKey(group.muniKey || '');
                      const markerColor = isSelected ? '#dc2626' : '#2563eb';
                      const normalizedTotal = normalizeNumber(group.total || 0);
                      const radius = isCluster
                        ? clampValue(6 + (Number(group.clusterCount || 0) * 0.35), 6, 10)
                        : clampValue(4.6 + ((normalizedTotal / muniMaxVal) * 2.1), 4.6, 7.8);
                      const labelText = fmtCompact(group.total || 0);
                      const seed = hashString(group.key || group.name || '');
                      const labelX = clampValue(group.x + (((seed % 7) - 3) * 4), 8, DEPARTMENT_MAP_CANVAS_WIDTH - 8);
                      const labelY = clampValue(group.y - 10 + (((Math.floor(seed / 7) % 5) - 2) * 3), 10, DEPARTMENT_MAP_CANVAS_HEIGHT - 10);
                      const title = isCluster
                        ? `Cluster: ${formatNumber(group.total)} matriculados en ${group.clusterCount} municipios`
                        : `${group.name}: ${formatNumber(group.total)} matriculados`;
                      return (
                        <g
                          key={`muni-group-${group.key}`}
                          style={{ cursor: isCluster ? 'default' : 'pointer' }}
                          onClick={() => {
                            if (!isCluster) {
                              setMatriculadosMunicipioSelection((prev) => (normalizeGeoNameKey(prev || '') === normalizeGeoNameKey(group.name || '') ? '' : group.name));
                            }
                          }}
                          onMouseEnter={() => {
                            const pct = selectedDeptTotal > 0 ? (normalizeNumber(group.total || 0) / selectedDeptTotal) * 100 : 0;
                            setGeoHoverCard({
                              x: group.x,
                              y: group.y,
                              title: isCluster ? `Cluster (${group.clusterCount} municipios)` : String(group.name || ''),
                              total: normalizeNumber(group.total || 0),
                              percent: pct
                            });
                          }}
                          onMouseLeave={() => setGeoHoverCard(null)}
                        >
                          {isCluster && (
                            <circle
                              cx={group.x}
                              cy={group.y}
                              r={radius + 2.2}
                              fill="none"
                              stroke={markerColor}
                              strokeOpacity="0.30"
                              strokeWidth="1.2"
                            />
                          )}
                          <circle
                            cx={group.x}
                            cy={group.y}
                            r={radius}
                            fill={markerColor}
                            fillOpacity={isCluster ? 0.90 : 0.84}
                            stroke="#eff6ff"
                            strokeWidth="1.15"
                          />
                          <text
                            x={labelX}
                            y={labelY}
                            textAnchor="middle"
                            fontSize={isCluster ? '8.4' : '8.1'}
                            fill={markerColor}
                            fontWeight="800"
                            fontFamily="system-ui,sans-serif"
                            stroke="#ffffff"
                            strokeWidth="2.2"
                            paintOrder="stroke"
                          >
                            {labelText}
                          </text>
                          <title>{title}</title>
                        </g>
                      );
                    })}
                    {deptMunicipalityPolygons.length === 0 && (
                      <text x={DEPARTMENT_MAP_CANVAS_WIDTH / 2} y={DEPARTMENT_MAP_CANVAS_HEIGHT - 40} textAnchor="middle" fontSize="13" fill="#6b7280" fontFamily="system-ui,sans-serif">Sin datos de municipio normalizado en los registros</text>
                    )}
                    {geoHoverCard && (
                      <g style={{ pointerEvents: 'none' }}>
                        <rect x={clampValue(geoHoverCard.x + 16, 16, DEPARTMENT_MAP_CANVAS_WIDTH - 206)} y={clampValue(geoHoverCard.y - 14, 16, DEPARTMENT_MAP_CANVAS_HEIGHT - 74)} width="190" height="58" rx="8" fill="#0f172a" opacity="0.94" />
                        <text x={clampValue(geoHoverCard.x + 28, 28, DEPARTMENT_MAP_CANVAS_WIDTH - 194)} y={clampValue(geoHoverCard.y + 4, 30, DEPARTMENT_MAP_CANVAS_HEIGHT - 48)} fontSize="9.8" fill="#fff" fontWeight="800" fontFamily="system-ui,sans-serif">{geoHoverCard.title}</text>
                        <text x={clampValue(geoHoverCard.x + 28, 28, DEPARTMENT_MAP_CANVAS_WIDTH - 194)} y={clampValue(geoHoverCard.y + 22, 46, DEPARTMENT_MAP_CANVAS_HEIGHT - 30)} fontSize="9.8" fill="#bfdbfe" fontWeight="700" fontFamily="system-ui,sans-serif">{`Total matriculados: ${formatNumber(geoHoverCard.total)}`}</text>
                        <text x={clampValue(geoHoverCard.x + 28, 28, DEPARTMENT_MAP_CANVAS_WIDTH - 194)} y={clampValue(geoHoverCard.y + 38, 62, DEPARTMENT_MAP_CANVAS_HEIGHT - 12)} fontSize="9.8" fill="#93c5fd" fontWeight="700" fontFamily="system-ui,sans-serif">{`Participación: ${Number(geoHoverCard.percent || 0).toFixed(1)}%`}</text>
                      </g>
                    )}
                  </svg>
                ) : (
                  <Stack alignItems="center" justifyContent="center" spacing={2} sx={{
                    height: '100%', minHeight: { xs: 580, md: 900, lg: 1020 },
                    background: 'linear-gradient(160deg, #f0fdf4 0%, #dcfce7 60%, #bbf7d0 100%)'
                  }}>
                    <LocationCityIcon sx={{ fontSize: 60, color: '#6ee7b7' }} />
                    <Typography sx={{ color: '#6b7280', fontSize: 13, fontWeight: 600, textAlign: 'center', maxWidth: 260, lineHeight: 1.6 }}>
                      Haz clic en un departamento del mapa superior para explorar sus municipios
                    </Typography>
                  </Stack>
                )}
              </Box>
              </Box>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  minHeight: { xs: 500, sm: 620, md: 760, lg: 860 },
                  border: '1px solid #b7e4d7',
                  borderRadius: 2.5,
                  overflow: 'hidden',
                  bgcolor: '#fff',
                  boxShadow: '0 10px 30px rgba(15,118,110,0.08)'
                }}
              >
                <Box sx={{ px: 1.8, py: 1.1, borderBottom: '1px solid #dcfce7', background: 'linear-gradient(135deg, rgba(15,118,110,0.08) 0%, rgba(15,118,110,0.02) 100%)' }}>
                  <Typography sx={{ fontWeight: 900, color: '#064e3b', fontSize: 13.5 }}>
                    Tablas de municipios
                  </Typography>
                  <Typography sx={{ color: '#0f766e', fontSize: 11.2, mt: 0.2 }}>
                    {matriculadosGeoSelection
                      ? 'Bloques de maximo 10 municipios ordenados de mayor a menor'
                      : 'La tabla se activa cuando selecciones un departamento'}
                  </Typography>
                </Box>
                <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', p: { xs: 1.5, sm: 1.8 }, minHeight: 0 }}>
                {muniSummaryRows.length > 0 ? (
                  <Box
                    sx={{
                      flex: 1,
                      minHeight: 0,
                      display: 'grid',
                      gap: 1.4,
                      alignContent: 'start',
                      gridTemplateColumns: {
                        xs: '1fr',
                        md: 'repeat(auto-fit, minmax(280px, 1fr))'
                      }
                    }}
                  >
                    {muniSummaryColumns.map((columnRows, columnIndex) => (
                      <TableContainer
                        key={`muni-column-${columnIndex}`}
                        sx={{
                          border: '1px solid #dcfce7',
                          borderRadius: 2,
                          bgcolor: '#fcfffd',
                          boxShadow: '0 8px 18px rgba(15,118,110,0.05)',
                          '& .MuiTableCell-root': { borderColor: '#e5f7ef', py: 0.8 }
                        }}
                      >
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell align="center" sx={{ width: 44, bgcolor: '#ecfdf5', fontWeight: 900, fontSize: 11.5 }}>#</TableCell>
                              <TableCell sx={{ bgcolor: '#ecfdf5', fontWeight: 900, fontSize: 11.5 }}>Municipio</TableCell>
                              <TableCell align="right" sx={{ width: 84, bgcolor: '#ecfdf5', fontWeight: 900, fontSize: 11.5 }}>Total</TableCell>
                              <TableCell align="right" sx={{ width: 64, bgcolor: '#ecfdf5', fontWeight: 900, fontSize: 11.5 }}>%</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {columnRows.map((item, localIndex) => {
                              const absoluteIndex = (columnIndex * 10) + localIndex;
                              const pct = (normalizeNumber(item.total || 0) / muniTableTotal) * 100;
                              const muniName = String(item.municipio || item.name || '');
                              const isSelected = normalizeGeoNameKey(muniName) === normalizeGeoNameKey(matriculadosMunicipioSelection || '');
                              return (
                                <TableRow
                                  key={`${muniName || absoluteIndex}-${columnIndex}`}
                                  hover
                                  onClick={() => setMatriculadosMunicipioSelection((prev) => (prev === muniName ? '' : muniName))}
                                  sx={{ cursor: 'pointer', '& td': { bgcolor: isSelected ? '#d1fae5' : '#fff' } }}
                                >
                                  <TableCell align="center" sx={{ fontWeight: 800, color: '#64748b' }}>{absoluteIndex + 1}</TableCell>
                                  <TableCell sx={{ fontWeight: 800, color: '#0f172a', textTransform: 'uppercase' }}>{normalizeUiUpper(muniName)}</TableCell>
                                  <TableCell align="right" sx={{ fontWeight: 900, color: '#0f766e' }}>{formatNumber(item.total)}</TableCell>
                                  <TableCell align="right" sx={{ color: '#64748b', fontWeight: 700 }}>{pct.toFixed(1)}%</TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    ))}
                  </Box>
                ) : (
                  <Stack alignItems="center" justifyContent="center" spacing={1.5} sx={{ flex: 1, py: 6 }}>
                    <LocationCityIcon sx={{ fontSize: 44, color: '#a7f3d0' }} />
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography sx={{ color: '#0f766e', fontWeight: 700, fontSize: 13 }}>
                        {matriculadosGeoSelection ? 'Sin municipios disponibles' : 'Selecciona un departamento'}
                      </Typography>
                      <Typography sx={{ color: '#94a3b8', fontSize: 11.5, mt: 0.4, maxWidth: 220 }}>
                        {matriculadosGeoSelection ? 'No hay datos de municipios para esta selección' : 'Haz clic en el mapa para ver la distribución municipal'}
                      </Typography>
                    </Box>
                  </Stack>
                )}
              </Box>
              </Box>
            </Box>
          </Box>
        </Paper>

        {/* ── ROW 3: SEXO BIOLÓGICO + NIVEL DE FORMACIÓN ── */}
        <Paper elevation={0} sx={{ borderRadius: 0, borderTop: '1px solid #cffafe', borderBottom: '1px solid #dbe6f5', overflow: 'hidden', p: 2 }}>
          <Box sx={GI_MATRICULADOS_LAYOUT_GRID_SX}>
            <Box sx={{ border: '1px solid #e2e8f0', borderRadius: 2.5, overflow: 'hidden', bgcolor: '#fff' }}>
              {/* Header */}
              <Box sx={{ px: 2.5, py: 1.4, background: 'linear-gradient(135deg,#164e63 0%,#0891b2 100%)', display: 'flex', alignItems: 'center', gap: 1.2 }}>
                <PeopleIcon sx={{ fontSize: 17, color: '#fff' }} />
                <Box>
                  <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 14 }}>Sexo Biológico</Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>{formatNumber(total)} matriculados · {sexoRows.length} categoría{sexoRows.length !== 1 ? 's' : ''}</Typography>
                </Box>
              </Box>

              <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
                {sexoRows.length > 0 ? (
                  <>
                    {/* ── Complementary donut charts ── */}
                    <Box sx={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${Math.min(sexoRows.length, 3)}, 1fr)`,
                      gap: 1.5, mb: 2
                    }}>
                      {sexoRows.map((s, si) => {
                        /* Direction: Femenino fills CCW (left), Masculino fills CW (right), No Binario CW */
                        const isCCW = s.iconGender === 'F';
                        const endAngle = isCCW ? 90 + 360 : 90 - 360;
                        const pieData = [
                          { name: s.label, value: s.pct },
                          { name: 'resto', value: 100 - s.pct }
                        ];
                        return (
                          <Box key={s.key} sx={{
                            borderRadius: 3, bgcolor: s.bg,
                            border: `1.5px solid ${s.color}22`,
                            p: '12px 8px 14px',
                            display: 'flex', flexDirection: 'column', alignItems: 'center',
                            position: 'relative', overflow: 'hidden'
                          }}>
                            {/* Top accent */}
                            <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, bgcolor: s.color, borderRadius: '3px 3px 0 0' }} />

                            {/* Recharts donut — percentage + label inside, no icon */}
                            <Box sx={{ width: '100%', height: 148 }}>
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                                  <Pie
                                    data={pieData}
                                    cx="50%" cy="50%"
                                    innerRadius="58%" outerRadius="82%"
                                    startAngle={90}
                                    endAngle={endAngle}
                                    dataKey="value"
                                    strokeWidth={0}
                                    isAnimationActive
                                    animationDuration={900}
                                    animationEasing="ease-out"
                                  >
                                    <Cell fill={s.color} />
                                    <Cell fill={`${s.color}22`} />
                                  </Pie>
                                  {/* Center: percentage */}
                                  <text x="50%" y="44%" textAnchor="middle" dominantBaseline="middle"
                                    fill={s.color} fontSize="20" fontWeight="900" fontFamily="system-ui,sans-serif">
                                    {s.pct.toFixed(1)}%
                                  </text>
                                  {/* Center: label */}
                                  <text x="50%" y="60%" textAnchor="middle" dominantBaseline="middle"
                                    fill={s.color} fontSize="9.5" fontWeight="800" fontFamily="system-ui,sans-serif"
                                    letterSpacing="0.8">
                                    {s.label}
                                  </text>
                                </PieChart>
                              </ResponsiveContainer>
                            </Box>

                            {/* Icon badge + count — below the donut */}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                              <Box sx={{
                                width: 30, height: 30, borderRadius: '50%',
                                bgcolor: '#fff', boxShadow: `0 2px 8px ${s.color}45`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                              }}>
                                <svg width="18" height="18" viewBox="0 0 24 24">
                                  {s.iconGender === 'F' ? (
                                    <g fill={s.color}>
                                      <circle cx="12" cy="5" r="2.8" />
                                      <path d="M12 9.5c-2.4 0-4.2 1.6-4.2 4v3h2.2v4h4v-4h2.2v-3c0-2.4-1.8-4-4.2-4z" />
                                    </g>
                                  ) : s.iconGender === 'M' ? (
                                    <g fill={s.color}>
                                      <circle cx="12" cy="5" r="2.8" />
                                      <path d="M12 9.5c-2.3 0-4 1.5-4 3.8V17h2.5v5h3v-5H16v-3.7c0-2.3-1.7-3.8-4-3.8z" />
                                    </g>
                                  ) : (
                                    <g fill={s.color}>
                                      <circle cx="12" cy="5" r="2.8" />
                                      <path d="M12 9.5c-2 0-3.5 1.3-3.5 3.2V16h1.8v5h3.4v-5h1.8v-3.3c0-1.9-1.5-3.2-3.5-3.2z" />
                                      <line x1="12" y1="1.5" x2="12" y2="3" stroke={s.color} strokeWidth="1.5" strokeLinecap="round" />
                                      <line x1="10.2" y1="2.2" x2="12" y2="3" stroke={s.color} strokeWidth="1.5" strokeLinecap="round" />
                                      <line x1="13.8" y1="2.2" x2="12" y2="3" stroke={s.color} strokeWidth="1.5" strokeLinecap="round" />
                                    </g>
                                  )}
                                </svg>
                              </Box>
                              <Typography sx={{ fontSize: 13, fontWeight: 700, color: '#334155', letterSpacing: 0.2 }}>
                                {formatNumber(s.total)}{' '}
                                <Typography component="span" sx={{ fontSize: 10.5, fontWeight: 500, color: '#64748b' }}>personas</Typography>
                              </Typography>
                            </Box>
                          </Box>
                        );
                      })}
                    </Box>

                    {/* ── Expandable table by sex ── */}
                    <Box sx={{ border: '1px solid #e2e8f0', borderRadius: 2, overflow: 'hidden' }}>
                      {/* Table header */}
                      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto auto', alignItems: 'center', px: 2, py: 1, bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                        <Typography sx={{ fontSize: 10.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: 0.5 }}>Sexo biológico</Typography>
                        <Typography sx={{ fontSize: 10.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: 0.5, mr: 3 }}>Total</Typography>
                        <Box sx={{ width: 20 }} />
                      </Box>

                      {sexoRows.map((s, idx) => {
                        const isExpanded = sexoExpandedKey === s.key;
                        const isLast = idx === sexoRows.length - 1;
                        return (
                          <Box key={s.key} sx={{ borderBottom: isLast ? 'none' : '1px solid #f1f5f9' }}>
                            {/* Row */}
                            <Box
                              onClick={() => setSexoExpandedKey(isExpanded ? null : s.key)}
                              sx={{
                                display: 'grid', gridTemplateColumns: '1fr auto auto',
                                alignItems: 'center', px: 2, py: 1.1, cursor: 'pointer',
                                bgcolor: isExpanded ? `${s.color}08` : 'transparent',
                                transition: 'background 0.2s',
                                '&:hover': { bgcolor: `${s.color}10` }
                              }}
                            >
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: s.color, flexShrink: 0 }} />
                                <Typography sx={{ fontSize: 12.5, fontWeight: 700, color: '#1e293b', textTransform: 'uppercase', letterSpacing: 0.3 }}>{s.label}</Typography>
                              </Box>
                              <Box sx={{
                                minWidth: 40, height: 22, borderRadius: 11, px: 1,
                                bgcolor: `${s.color}18`, border: `1px solid ${s.color}40`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 1.5
                              }}>
                                <Typography sx={{ fontSize: 11.5, fontWeight: 800, color: s.color }}>{formatNumber(s.total)}</Typography>
                              </Box>
                              <Box sx={{
                                width: 20, height: 20, borderRadius: '50%',
                                bgcolor: isExpanded ? s.color : '#f1f5f9',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                transition: 'all 0.25s'
                              }}>
                                <ExpandMoreIcon sx={{
                                  fontSize: 14,
                                  color: isExpanded ? '#fff' : '#94a3b8',
                                  transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                                  transition: 'transform 0.25s'
                                }} />
                              </Box>
                            </Box>

                            {/* Expanded: program breakdown */}
                            <Collapse in={isExpanded} timeout={260} unmountOnExit>
                              <Box sx={{ bgcolor: `${s.color}04`, borderTop: `1px solid ${s.color}20` }}>
                                {/* Sub-header */}
                                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto', px: 2, py: 0.8, bgcolor: `${s.color}10`, borderBottom: `1px solid ${s.color}15` }}>
                                  <Typography sx={{ fontSize: 9.5, fontWeight: 800, color: s.color, textTransform: 'uppercase', letterSpacing: 0.6 }}>Programa académico</Typography>
                                  <Typography sx={{ fontSize: 9.5, fontWeight: 800, color: s.color, textTransform: 'uppercase', letterSpacing: 0.6 }}>Cantidad</Typography>
                                </Box>
                                {s.programas.length > 0 ? s.programas.map((p, pi) => (
                                  <Box key={pi} sx={{
                                    display: 'grid', gridTemplateColumns: '1fr auto',
                                    alignItems: 'center', px: 2, py: 0.55,
                                    borderBottom: pi < s.programas.length - 1 ? `1px solid ${s.color}10` : 'none',
                                    '&:hover': { bgcolor: `${s.color}08` }
                                  }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7 }}>
                                      <Box sx={{ width: 4, height: 4, borderRadius: '50%', bgcolor: s.color, flexShrink: 0, opacity: 0.65 }} />
                                      <Typography sx={{ fontSize: 11, color: '#334155', fontWeight: 500, textTransform: 'uppercase', letterSpacing: 0.15, lineHeight: 1.3 }}>
                                        {p.programa}
                                      </Typography>
                                    </Box>
                                    <Box sx={{
                                      minWidth: 36, height: 20, borderRadius: 10, px: 0.8,
                                      bgcolor: `${s.color}15`,
                                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                                    }}>
                                      <Typography sx={{ fontSize: 11, fontWeight: 800, color: s.color }}>{formatNumber(p.total)}</Typography>
                                    </Box>
                                  </Box>
                                )) : (
                                  <Box sx={{ px: 2, py: 1.5 }}>
                                    <Typography sx={{ fontSize: 11, color: '#94a3b8' }}>Sin detalle de programas disponible</Typography>
                                  </Box>
                                )}
                              </Box>
                            </Collapse>
                          </Box>
                        );
                      })}
                    </Box>
                  </>
                ) : (
                  <Stack alignItems="center" justifyContent="center" spacing={1.5} sx={{ py: 5 }}>
                    <PeopleIcon sx={{ fontSize: 52, color: '#a5f3fc' }} />
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography sx={{ color: '#0891b2', fontWeight: 700, fontSize: 13 }}>Sin datos de sexo biológico</Typography>
                      <Typography sx={{ color: '#94a3b8', fontSize: 11.5, mt: 0.4 }}>Se muestra al importar la base Matriculados</Typography>
                    </Box>
                  </Stack>
                )}
              </Box>
            </Box>
            <Box sx={{ border: '1px solid #e2e8f0', borderRadius: 2.5, overflow: 'hidden', bgcolor: '#fff' }}>
              {/* Header */}
              <Box sx={{ px: 2.5, py: 1.4, background: 'linear-gradient(135deg,#0f2f57 0%,#1d4f8c 100%)', display: 'flex', alignItems: 'center', gap: 1.2 }}>
                <SchoolIcon sx={{ fontSize: 17, color: '#fff' }} />
                <Box>
                  <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 14 }}>Distribución por Nivel de Formación</Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>{formatNumber(total)} matriculados · {nivelesRows.length} nivel{nivelesRows.length !== 1 ? 'es' : ''}</Typography>
                </Box>
              </Box>

              <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
                {/* ── Compact cards ── */}
                <Box sx={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${nivelesRows.length || 1}, 1fr)`,
                  gap: 1.2,
                  mb: nivelesRows.length > 0 ? 2 : 0
                }}>
                  {nivelesRows.map((nivel) => {
                    const pct = ((nivel.total / nivelTotal) * 100).toFixed(1);
                    return (
                      <Box key={nivel.nivel} sx={{
                        p: { xs: 1.2, sm: 1.5 },
                        borderRadius: 2,
                        bgcolor: nivel.bg,
                        border: `1.5px solid ${nivel.color}30`,
                        textAlign: 'center',
                        position: 'relative',
                        overflow: 'hidden'
                      }}>
                        <Box sx={{
                          position: 'absolute', top: 0, left: 0, right: 0, height: 3,
                          bgcolor: nivel.color, borderRadius: '2px 2px 0 0'
                        }} />
                        <Typography sx={{ fontSize: 9.5, fontWeight: 800, color: nivel.color, textTransform: 'uppercase', letterSpacing: 0.6, mb: 0.3, mt: 0.3 }}>
                          {nivel.label}
                        </Typography>
                        <Typography sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: 900, color: nivel.color, lineHeight: 1.1 }}>
                          {nivel.total}
                        </Typography>
                        <Typography sx={{ fontSize: 10, color: '#64748b', mt: 0.2 }}>
                          {pct}% · {nivel.total} programa{nivel.total !== 1 ? 's' : ''}
                        </Typography>
                        <Box sx={{ height: 3.5, bgcolor: `${nivel.color}20`, borderRadius: 99, mt: 0.7 }}>
                          <Box sx={{ width: `${Math.min(100, Number(pct))}%`, height: '100%', bgcolor: nivel.color, borderRadius: 99, transition: 'width 0.6s ease' }} />
                        </Box>
                      </Box>
                    );
                  })}
                </Box>

                {/* ── Expandable table ── */}
                {nivelesRows.length > 0 && (
                  <Box sx={{ border: '1px solid #e2e8f0', borderRadius: 2, overflow: 'hidden' }}>
                    {/* Table header */}
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto auto', alignItems: 'center', px: 2, py: 1, bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                      <Typography sx={{ fontSize: 10.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: 0.5 }}>Nivel de formación</Typography>
                      <Typography sx={{ fontSize: 10.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: 0.5, mr: 3 }}>Programas</Typography>
                      <Box sx={{ width: 20 }} />
                    </Box>

                    {/* Table rows with accordion */}
                    {nivelesRows.map((nivel, idx) => {
                      const isExpanded = nivelExpandedKey === nivel.nivel;
                      const isLast = idx === nivelesRows.length - 1;
                      return (
                        <Box key={nivel.nivel} sx={{ borderBottom: isLast ? 'none' : '1px solid #f1f5f9' }}>
                          {/* Row */}
                          <Box
                            onClick={() => setNivelExpandedKey(isExpanded ? null : nivel.nivel)}
                            sx={{
                              display: 'grid',
                              gridTemplateColumns: '1fr auto auto',
                              alignItems: 'center',
                              px: 2,
                              py: 1.1,
                              cursor: 'pointer',
                              bgcolor: isExpanded ? `${nivel.color}08` : 'transparent',
                              transition: 'background 0.2s',
                              '&:hover': { bgcolor: `${nivel.color}10` }
                            }}
                          >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: nivel.color, flexShrink: 0 }} />
                              <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: '#1e293b' }}>{nivel.label}</Typography>
                            </Box>
                            <Box sx={{
                              minWidth: 30, height: 22, borderRadius: 11,
                              bgcolor: `${nivel.color}18`, border: `1px solid ${nivel.color}40`,
                              display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 1.5
                            }}>
                              <Typography sx={{ fontSize: 11.5, fontWeight: 800, color: nivel.color }}>{nivel.total}</Typography>
                            </Box>
                            <Box sx={{
                              width: 20, height: 20, borderRadius: '50%',
                              bgcolor: isExpanded ? nivel.color : '#f1f5f9',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              transition: 'all 0.25s'
                            }}>
                              <ExpandMoreIcon sx={{
                                fontSize: 14,
                                color: isExpanded ? '#fff' : '#94a3b8',
                                transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 0.25s'
                              }} />
                            </Box>
                          </Box>

                          {/* Expanded programs list grouped by faculty */}
                          <Collapse in={isExpanded} timeout={260} unmountOnExit>
                            <Box sx={{ px: 2, pb: 2, pt: 1.2, bgcolor: `${nivel.color}04`, borderTop: `1px solid ${nivel.color}20` }}>
                              {(() => {
                                const byFaculty = {};
                                nivel.programas.forEach((prog) => {
                                  const fac = classifyProgramFaculty(prog);
                                  if (!byFaculty[fac]) byFaculty[fac] = [];
                                  byFaculty[fac].push(prog);
                                });
                                const facKeys = FACULTY_ORDER.filter((f) => byFaculty[f])
                                  .concat(Object.keys(byFaculty).filter((f) => !FACULTY_ORDER.includes(f)));
                                const cols = facKeys.length === 1 ? 1 : 2;
                                return (
                                  <Box sx={{
                                    display: 'grid',
                                    gridTemplateColumns: `repeat(${cols}, 1fr)`,
                                    gap: '12px 16px',
                                    alignItems: 'start'
                                  }}>
                                    {facKeys.map((fac) => (
                                      <Box key={fac} sx={{ minWidth: 0 }}>
                                        {/* Faculty header — fixed height, no wrap */}
                                        <Box sx={{
                                          display: 'flex', alignItems: 'center', gap: 0.6,
                                          mb: 0.8, pb: 0.4, borderBottom: `1.5px solid ${nivel.color}35`
                                        }}>
                                          <Box sx={{ width: 7, height: 7, borderRadius: '2px', bgcolor: nivel.color, flexShrink: 0 }} />
                                          <Typography sx={{
                                            fontSize: 9, fontWeight: 900, color: nivel.color,
                                            textTransform: 'uppercase', letterSpacing: 0.5,
                                            lineHeight: 1.3, wordBreak: 'break-word'
                                          }}>
                                            {fac}
                                          </Typography>
                                        </Box>
                                        {/* Programs — all same font, wraps uniformly */}
                                        {byFaculty[fac].map((prog, pi) => (
                                          <Box key={pi} sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.7, py: '2px' }}>
                                            <Box sx={{
                                              width: 4, height: 4, borderRadius: '50%',
                                              bgcolor: nivel.color, flexShrink: 0, mt: '4px', opacity: 0.75
                                            }} />
                                            <Typography sx={{
                                              fontSize: 10.5, color: '#1e293b', fontWeight: 600,
                                              lineHeight: 1.4, textTransform: 'uppercase',
                                              letterSpacing: 0.15, wordBreak: 'break-word',
                                              overflowWrap: 'break-word'
                                            }}>
                                              {getDisplayProgramLabel(prog)}
                                            </Typography>
                                          </Box>
                                        ))}
                                      </Box>
                                    ))}
                                  </Box>
                                );
                              })()}
                            </Box>
                          </Collapse>
                        </Box>
                      );
                    })}
                  </Box>
                )}
              </Box>
            </Box>
          </Box>
        </Paper>

        {/* ── ROW 4: MATRÍCULA INTERNACIONAL + HISTÓRICO INTERACTIVO ── */}
        <Paper elevation={0} sx={{ borderRadius: 0, borderTop: '1px solid #fef3c7', overflow: 'hidden', p: 2 }}>
          <Box sx={GI_MATRICULADOS_LAYOUT_GRID_SX}>
            <Box sx={{ border: '1px solid #e2e8f0', borderRadius: 2.5, overflow: 'hidden', bgcolor: '#fff' }}>
              {/* Header */}
              <Box sx={{ px: 2.5, py: 1.4, background: 'linear-gradient(135deg,#78350f 0%,#92400e 45%,#b45309 80%,#d97706 100%)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <PublicIcon sx={{ fontSize: 18, color: '#fff' }} />
                  <Box>
                    <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 14 }}>Matrícula Internacional</Typography>
                    <Typography sx={{ color: 'rgba(255,255,255,0.72)', fontSize: 11 }}>
                      {matriculadosCountries.length > 0 ? `${matriculadosCountries.length} países · ${formatNumber(internationalTotal)} total` : 'Sin registros internacionales'}
                    </Typography>
                  </Box>
                </Stack>
                {matriculadosCountries.length > 0 && (
                  <Box sx={{ bgcolor: 'rgba(255,255,255,0.22)', borderRadius: 99, px: 1.2, py: 0.3 }}>
                    <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>
                      {((internationalTotal / Math.max(normalizeNumber(matriculadosPanelData?.totalRegistros || 0), 1)) * 100).toFixed(1)}% del total
                    </Typography>
                  </Box>
                )}
              </Box>

              {/* Column labels */}
              {matriculadosCountries.length > 0 && (
                <Box sx={{ px: 2, py: 0.8, bgcolor: '#fffbeb', borderBottom: '1px solid #fef3c7', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography sx={{ fontSize: 9.5, fontWeight: 800, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.06em', minWidth: 16 }}>#</Typography>
                  <PublicIcon sx={{ fontSize: 14, color: '#92400e', flexShrink: 0 }} />
                  <Typography sx={{ fontSize: 9.5, fontWeight: 800, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.06em', flex: 1 }}>País</Typography>
                  <Typography sx={{ fontSize: 9.5, fontWeight: 800, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.06em', minWidth: 60 }}>Proporción</Typography>
                  <Typography sx={{ fontSize: 9.5, fontWeight: 800, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.06em', minWidth: 24, textAlign: 'right' }}>N</Typography>
                  <Typography sx={{ fontSize: 9.5, fontWeight: 800, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.06em', minWidth: 44 }}>(%)</Typography>
                  <Box sx={{ minWidth: 18 }} />
                </Box>
              )}

              {/* Rows */}
              {matriculadosCountries.length > 0 ? (
                <Box>
                  {matriculadosCountries.slice(0, 15).map((country, idx) => {
                    const pct = (normalizeNumber(country.total || 0) / Math.max(internationalTotal, 1)) * 100;
                    const maxC = normalizeNumber(matriculadosCountries[0]?.total || 1);
                    const isExpanded = intlExpandedCountry === country.name;
                    const hasPrograms = (country.programas || []).length > 0;
                    const barColor = idx === 0 ? '#d97706' : idx < 3 ? '#f59e0b' : '#fbbf24';
                    return (
                      <React.Fragment key={country.name}>
                        {/* Country row */}
                        <Box
                          onClick={() => hasPrograms && setIntlExpandedCountry(isExpanded ? null : country.name)}
                          sx={{
                            px: 2, py: 1,
                            display: 'flex', alignItems: 'center', gap: 1,
                            borderBottom: '1px solid #faf5ed',
                            cursor: hasPrograms ? 'pointer' : 'default',
                            bgcolor: isExpanded ? '#fffbeb' : idx % 2 === 0 ? '#fff' : '#fdfaf5',
                            transition: 'background 0.15s',
                            '&:hover': hasPrograms ? { bgcolor: isExpanded ? '#fef3c7' : '#fffbf0' } : {}
                          }}
                        >
                          <Typography sx={{ fontSize: 10, color: '#d1a75a', fontWeight: 800, minWidth: 16, textAlign: 'center' }}>{idx + 1}</Typography>
                          <Box sx={{ minWidth: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <CountryFlagIcon countryName={country.name} alt={country.name} sx={{ width: 22, height: 15 }} />
                          </Box>
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {normalizeUiUpper(String(country.name || ''))}
                            </Typography>
                            {hasPrograms && (
                              <Typography sx={{ fontSize: 9.5, color: '#94a3b8' }}>
                                {country.programas.length} programa{country.programas.length !== 1 ? 's' : ''}
                              </Typography>
                            )}
                          </Box>
                          <Box sx={{ minWidth: 60, flexShrink: 0 }}>
                            <Box sx={{ bgcolor: '#fef3c7', borderRadius: 99, height: 6, overflow: 'hidden' }}>
                              <Box sx={{ width: `${(normalizeNumber(country.total) / maxC) * 100}%`, height: '100%', bgcolor: barColor, borderRadius: 99, transition: 'width 0.4s ease' }} />
                            </Box>
                          </Box>
                          <Typography sx={{ fontSize: 13, fontWeight: 900, color: '#1e293b', minWidth: 24, textAlign: 'right' }}>{formatNumber(country.total)}</Typography>
                          <Typography sx={{ fontSize: 10, color: '#94a3b8', minWidth: 44 }}>({pct.toFixed(1)}%)</Typography>
                          <Box sx={{ minWidth: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {hasPrograms && (
                              <ExpandMoreIcon sx={{ fontSize: 14, color: '#d97706', transition: 'transform 0.22s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
                            )}
                          </Box>
                        </Box>

                        {/* Programs sub-list */}
                        {isExpanded && hasPrograms && (
                          <Box sx={{ bgcolor: '#fffbeb', borderBottom: '1px solid #f1f5f9' }}>
                            <Box sx={{ pl: 8, pr: 2, py: 0.7, bgcolor: '#fef3c7', borderBottom: '1px solid #fde68a' }}>
                              <Typography sx={{ fontSize: 9.5, fontWeight: 800, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                                Programas · {normalizeUiUpper(String(country.name || ''))}
                              </Typography>
                            </Box>
                            {(country.programas || []).map((prog, pi) => {
                              const progKey = `${country.name}__${prog.programa}`;
                              const isProgramExpanded = intlExpandedProgram === progKey;
                              const hasSexo = (prog.sexo || []).length > 0;
                              return (
                                <React.Fragment key={progKey}>
                                  <Box
                                    onClick={() => hasSexo && setIntlExpandedProgram(isProgramExpanded ? null : progKey)}
                                    sx={{
                                      pl: 8, pr: 2, py: 0.9,
                                      display: 'flex', alignItems: 'center', gap: 1,
                                      borderBottom: pi < country.programas.length - 1 ? '1px solid #fef3c760' : 'none',
                                      cursor: hasSexo ? 'pointer' : 'default',
                                      bgcolor: isProgramExpanded ? '#fef9c3' : 'transparent',
                                      transition: 'background 0.12s',
                                      '&:hover': hasSexo ? { bgcolor: '#fef3c760' } : {}
                                    }}
                                  >
                                    <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#f59e0b', flexShrink: 0 }} />
                                    <Typography sx={{ fontSize: 11.5, fontWeight: 600, color: '#78350f', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {normalizeUiUpper(getDisplayProgramLabel(prog.programa))}
                                    </Typography>
                                    {hasSexo && (
                                      <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                                        {(prog.sexo || []).map((s, si) => (
                                          <Box key={si} sx={{
                                            px: 0.8, py: 0.2, borderRadius: 99, fontSize: 10, fontWeight: 700,
                                            bgcolor: s.name === 'FEMENINO' ? '#fce7f3' : s.name === 'MASCULINO' ? '#eff6ff' : '#f3f4f6',
                                            color: s.name === 'FEMENINO' ? '#be185d' : s.name === 'MASCULINO' ? '#1d4ed8' : '#6b7280',
                                          }}>
                                            {s.name === 'FEMENINO' ? 'â™€' : s.name === 'MASCULINO' ? 'â™‚' : 'â—‹'} {formatNumber(s.total)}
                                          </Box>
                                        ))}
                                      </Stack>
                                    )}
                                    <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#92400e', minWidth: 20, textAlign: 'right' }}>{formatNumber(prog.total)}</Typography>
                                    {hasSexo && (
                                      <ExpandMoreIcon sx={{ fontSize: 13, color: '#b45309', transition: 'transform 0.2s', transform: isProgramExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }} />
                                    )}
                                  </Box>

                                  {/* Sex breakdown */}
                                  {isProgramExpanded && hasSexo && (
                                    <Box sx={{ pl: 11, pr: 3, py: 1.2, bgcolor: '#fefce8', borderBottom: '1px solid #fef3c7' }}>
                                      <Typography sx={{ fontSize: 9.5, fontWeight: 800, color: '#78350f', textTransform: 'uppercase', letterSpacing: '0.05em', mb: 0.8 }}>
                                        Distribución por sexo biológico
                                      </Typography>
                                      <Stack spacing={0.7}>
                                        {(prog.sexo || []).map((s, si) => {
                                          const sPct = prog.total ? (normalizeNumber(s.total) / normalizeNumber(prog.total)) * 100 : 0;
                                          const sColor = s.name === 'FEMENINO' ? '#be185d' : s.name === 'MASCULINO' ? '#1d4ed8' : '#6b7280';
                                          return (
                                            <Stack key={si} direction="row" alignItems="center" spacing={1}>
                                              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: sColor, flexShrink: 0 }} />
                                              <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#475569', minWidth: 80 }}>
                                                {s.name === 'FEMENINO' ? 'Femenino' : s.name === 'MASCULINO' ? 'Masculino' : s.name}
                                              </Typography>
                                              <Box sx={{ flex: 1, bgcolor: '#f1f5f9', borderRadius: 99, height: 7, overflow: 'hidden' }}>
                                                <Box sx={{ height: '100%', width: `${sPct}%`, bgcolor: sColor, borderRadius: 99, transition: 'width 0.4s ease' }} />
                                              </Box>
                                              <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#1e293b', minWidth: 22, textAlign: 'right' }}>{formatNumber(s.total)}</Typography>
                                              <Typography sx={{ fontSize: 10, color: '#94a3b8', minWidth: 36 }}>{sPct.toFixed(1)}%</Typography>
                                            </Stack>
                                          );
                                        })}
                                      </Stack>
                                      {/* Summary cards */}
                                      <Stack direction="row" spacing={0.8} sx={{ mt: 1, pt: 0.8, borderTop: '1px solid #fde68a' }}>
                                        {(prog.sexo || []).map((s, si) => {
                                          const sPct = prog.total ? (normalizeNumber(s.total) / normalizeNumber(prog.total)) * 100 : 0;
                                          const sColor = s.name === 'FEMENINO' ? '#be185d' : s.name === 'MASCULINO' ? '#1d4ed8' : '#6b7280';
                                          return (
                                            <Box key={si} sx={{
                                              flex: 1, p: 0.8, borderRadius: 1.5, textAlign: 'center',
                                              bgcolor: s.name === 'FEMENINO' ? '#fce7f3' : s.name === 'MASCULINO' ? '#eff6ff' : '#f3f4f6',
                                              border: `1px solid ${sColor}22`
                                            }}>
                                              <Typography sx={{ fontSize: 17, fontWeight: 900, color: sColor, lineHeight: 1.1 }}>{formatNumber(s.total)}</Typography>
                                              <Typography sx={{ fontSize: 9.5, color: '#94a3b8', fontWeight: 600 }}>
                                                {s.name === 'FEMENINO' ? 'â™€ Femenino' : s.name === 'MASCULINO' ? 'â™‚ Masculino' : s.name} · {sPct.toFixed(0)}%
                                              </Typography>
                                            </Box>
                                          );
                                        })}
                                      </Stack>
                                    </Box>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </Box>
                        )}
                      </React.Fragment>
                    );
                  })}
                  {/* Footer */}
                  <Box sx={{ px: 2, py: 1, bgcolor: '#fef3c7', borderTop: '1px solid #fde68a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography sx={{ fontSize: 11, fontWeight: 700, color: '#92400e' }}>Total internacional</Typography>
                    <Typography sx={{ fontSize: 13, fontWeight: 900, color: '#78350f' }}>
                      {formatNumber(internationalTotal)} · {((internationalTotal / Math.max(normalizeNumber(matriculadosPanelData?.totalRegistros || 0), 1)) * 100).toFixed(2)}%
                    </Typography>
                  </Box>
                </Box>
              ) : (
                <Stack alignItems="center" justifyContent="center" spacing={1.5} sx={{ py: 5 }}>
                  <PublicIcon sx={{ fontSize: 48, color: '#fde68a' }} />
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography sx={{ color: '#b45309', fontWeight: 700, fontSize: 12.5 }}>Sin matrícula internacional</Typography>
                    <Typography sx={{ color: '#94a3b8', fontSize: 11.5, mt: 0.4 }}>Aparecerá al importar la base Matriculados</Typography>
                  </Box>
                </Stack>
              )}
            </Box>
            <Box sx={{ border: '1px solid #e2e8f0', borderRadius: 2.5, overflow: 'hidden', bgcolor: '#fff' }}>
              <Box sx={{ px: 2.5, py: 1.4, background: 'linear-gradient(135deg,#0f2f57 0%,#1d4f8c 100%)', display: 'flex', alignItems: 'center', gap: 1.2 }}>
                <AutoGraphIcon sx={{ fontSize: 17, color: '#fff' }} />
                <Box>
                  <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 14 }}>Histórico de Matrículas</Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }}>{semCompareData.length} año(s) · clic en series para mostrar/ocultar</Typography>
                </Box>
              </Box>
              <Box sx={{ px: { xs: 2, sm: 2.5 }, pt: 1.5 }}>
                <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 1 }}>
                  {[
                    { key: 'total', label: 'Total Matriculados', color: '#1d4ed8' },
                    { key: 's1', label: 'Semestre I', color: '#0891b2' },
                    { key: 's2', label: 'Semestre II', color: '#059669' }
                  ].map((s) => (
                    <Box
                      key={s.key}
                      onClick={() => setMatChartHidden((prev) => ({ ...prev, [s.key]: !prev[s.key] }))}
                      sx={{
                        display: 'flex', alignItems: 'center', gap: 0.7, px: 1.2, py: 0.5, borderRadius: 99,
                        border: `1.5px solid ${matChartHidden[s.key] ? '#cbd5e1' : s.color}`,
                        bgcolor: matChartHidden[s.key] ? '#f8fafc' : `${s.color}14`,
                        cursor: 'pointer', transition: 'all 0.18s', userSelect: 'none'
                      }}
                    >
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: matChartHidden[s.key] ? '#cbd5e1' : s.color }} />
                      <Typography sx={{ fontSize: 11, color: matChartHidden[s.key] ? '#94a3b8' : s.color, fontWeight: 700 }}>{s.label}</Typography>
                    </Box>
                  ))}
                </Stack>
              </Box>
              <Box sx={{ px: { xs: 2, sm: 2.5 }, pb: { xs: 2, sm: 2.5 } }}>
                {semCompareData.length === 0 ? (
                  <Stack alignItems="center" justifyContent="center" spacing={2} sx={{ height: { xs: 240, md: 300 }, bgcolor: '#f8fafc', borderRadius: 2, border: '1px dashed #cbd5e1' }}>
                    <AutoGraphIcon sx={{ fontSize: 56, color: '#bfdbfe' }} />
                    <Box sx={{ textAlign: 'center' }}>
                      <Typography sx={{ color: '#1d4ed8', fontWeight: 700, fontSize: 13.5 }}>Sin datos históricos de matrícula</Typography>
                      <Typography sx={{ color: '#94a3b8', fontSize: 12, mt: 0.4, maxWidth: 300 }}>El gráfico de tendencia aparecerá una vez estén disponibles los registros de Matriculados con años y semestres</Typography>
                    </Box>
                  </Stack>
                ) : (
                <Box sx={{ height: { xs: 280, md: 340 } }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={semCompareData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                      <defs>
                        <linearGradient id="gradTotal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.28}/>
                          <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.02}/>
                        </linearGradient>
                        <linearGradient id="gradHS1" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0891b2" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="#0891b2" stopOpacity={0.02}/>
                        </linearGradient>
                        <linearGradient id="gradHS2" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#059669" stopOpacity={0.25}/>
                          <stop offset="95%" stopColor="#059669" stopOpacity={0.02}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 3" stroke="#b8ccde" strokeWidth={0.8} />
                      <XAxis dataKey="anio" tick={{ fontSize: 11, fill: '#475569', fontWeight: 700 }} axisLine={{ stroke: '#94a3b8' }} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => fmtCompact(v)} width={48} />
                      <RechartsTooltip
                        formatter={(v, n) => v == null ? null : [formatNumber(v), n === 'total' ? 'Total Matriculados' : n === 's1' ? 'Semestre I' : 'Semestre II']}
                        contentStyle={{ borderRadius: 8, border: '1px solid #dbeafe', fontSize: 11, boxShadow: '0 4px 16px -4px rgba(0,0,0,0.15)' }}
                        labelStyle={{ fontWeight: 800, color: '#0f172a' }}
                      />
                      {(() => {
                        const incompleteYears = semCompareData.filter((d) => d.s2 == null && d.s1 != null).map((d) => d.anio);
                        return incompleteYears.map((yr) => (
                          <ReferenceLine key={yr} x={yr} stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="4 3"
                            label={{ value: 'en curso', position: 'top', fontSize: 9, fill: '#d97706', fontWeight: 700 }} />
                        ));
                      })()}
                      {!matChartHidden.total && <Area type="monotone" dataKey="total" name="total" stroke="#1d4ed8" strokeWidth={2.5} fill="url(#gradTotal)" connectNulls={false} dot={{ r: 4, fill: '#1d4ed8', strokeWidth: 0 }} activeDot={{ r: 6 }} />}
                      {!matChartHidden.s1 && <Area type="monotone" dataKey="s1" name="s1" stroke="#0891b2" strokeWidth={2} fill="url(#gradHS1)" connectNulls={false} dot={{ r: 3.5, fill: '#0891b2', strokeWidth: 0 }} activeDot={{ r: 5 }} />}
                      {!matChartHidden.s2 && <Area type="monotone" dataKey="s2" name="s2" stroke="#059669" strokeWidth={2} fill="url(#gradHS2)" connectNulls={false} dot={{ r: 3.5, fill: '#059669', strokeWidth: 0 }} activeDot={{ r: 5 }} />}
                    </AreaChart>
                  </ResponsiveContainer>
                </Box>
                )}
              </Box>
            </Box>
          </Box>
        </Paper>

        {/* ── ROW 5: PROGRAMAS ACADÃ‰MICOS POR NIVEL DE FORMACIÓN ── */}
        {(() => {
          /* Aggregate matriculados by programa — usa programasPorSexo del geo-dashboard (dinámico) */
          const PROG_NIVEL_META = {
            TECNOLOGICO:    { label: 'Tecnológico',     color: '#b45309', bg: '#fffbeb', border: '#fde68a', IconComp: EngineeringIcon },
            PROFESIONAL:    { label: 'Profesional',     color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe', IconComp: SchoolGradIcon },
            ESPECIALIZACION:{ label: 'Especialización', color: '#0f766e', bg: '#f0fdf4', border: '#bbf7d0', IconComp: MenuBookIcon },
            MAESTRIA:       { label: 'Maestría',        color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe', IconComp: ScienceIcon },
            DOCTORADO:      { label: 'Doctorado',       color: '#9f1239', bg: '#fff1f2', border: '#fecdd3', IconComp: AccountBalanceIcon },
          };
          const PROG_NIVEL_ORDER = ['TECNOLOGICO', 'PROFESIONAL', 'ESPECIALIZACION', 'MAESTRIA', 'DOCTORADO'];

          // Acumular totales por programa desde programasPorSexo del geo-dashboard.
          // Esta fuente viene de filteredRows del backend â†’ responde a los filtros de
          // año, período, programa y nivel, e incluye datos nuevos (2026, maestría, etc.)
          const _accentsPref = (s) => /[áéíóúÁÉÍÓÚñÑüÜ]/.test(String(s));
          const progMap = {};
          Object.values(matriculadosPanelData?.programasPorSexo || {}).forEach((progList) => {
            (progList || []).forEach((p) => {
              const label = String(p.programa || '').trim();
              if (!label) return;
              const key = normalizeProgramKey(label);
              if (!key) return;
              if (!progMap[key]) {
                progMap[key] = { label, total: 0 };
              } else if (!_accentsPref(progMap[key].label) && _accentsPref(label)) {
                progMap[key].label = label; // prefer accented variant as display label
              }
              progMap[key].total += normalizeNumber(p.total || 0);
            });
          });

          /* Group by formation level */
          const byLevel = {};
          Object.values(progMap).forEach(({ label, total }) => {
            const rawLevel = classifyProgramLevel(label);
            /* Map classifyProgramLevel output to PROG_NIVEL_META keys */
            let levelKey = 'PROFESIONAL';
            const t = rawLevel.toUpperCase();
            if (t.includes('TECNO')) levelKey = 'TECNOLOGICO';
            else if (t.includes('TECNICA') || t.includes('TECNICO') || t.includes('FORM')) levelKey = 'TECNOLOGICO';
            else if (t.includes('DOCTOR')) levelKey = 'DOCTORADO';
            else if (t.includes('MAESTRIA') || t.includes('MAESTRÍA')) levelKey = 'MAESTRIA';
            else if (t.includes('ESPECIALIZACION') || t.includes('ESPECIALIZ')) levelKey = 'ESPECIALIZACION';
            if (!byLevel[levelKey]) byLevel[levelKey] = [];
            byLevel[levelKey].push({ programa: label, total });
          });

          /* Sort each level desc */
          PROG_NIVEL_ORDER.forEach((k) => { if (byLevel[k]) byLevel[k].sort((a, b) => b.total - a.total); });

          const activeNiveles = PROG_NIVEL_ORDER.filter((k) => byLevel[k]?.length > 0);
          if (activeNiveles.length === 0) return null;

          const grandTotal = Object.values(progMap).reduce((s, r) => s + r.total, 0);
          const grandMax = Math.max(...Object.values(progMap).map((r) => r.total), 1);
          const totalPrograms = Object.keys(progMap).length;

          return (
            <Paper elevation={0} sx={{ borderRadius: 0, borderTop: '1px solid #dbeafe', overflow: 'hidden' }}>
              {/* ── Module header ── */}
              <Box sx={{
                px: 2.5, py: 1.6,
                background: 'linear-gradient(135deg,#0f2f57 0%,#1d4f8c 100%)',
                display: 'flex', alignItems: 'center', gap: 1.5
              }}>
                <Box sx={{
                  width: 32, height: 32, borderRadius: 1.5, bgcolor: 'rgba(255,255,255,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                }}>
                  <BarChartIcon sx={{ fontSize: 18, color: '#fff' }} />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 14, lineHeight: 1.2 }}>
                    Programas Académicos por Número de Matriculados
                  </Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.65)', fontSize: 11, mt: 0.2 }}>
                    {formatNumber(grandTotal)} matriculados · {totalPrograms} programas · {activeNiveles.length} nivel{activeNiveles.length !== 1 ? 'es' : ''}
                  </Typography>
                </Box>
                {/* Level pill summary */}
                <Stack direction="row" spacing={0.7} flexWrap="wrap" sx={{ display: { xs: 'none', md: 'flex' } }}>
                  {activeNiveles.map((k) => (
                    <Box key={k} sx={{
                      px: 1, py: 0.3, borderRadius: 99,
                      bgcolor: 'rgba(255,255,255,0.12)',
                      border: '1px solid rgba(255,255,255,0.2)'
                    }}>
                      <Typography sx={{ fontSize: 9.5, fontWeight: 700, color: '#fff', letterSpacing: 0.3 }}>
                        {PROG_NIVEL_META[k].label} {byLevel[k].length}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              </Box>

              {/* ── Level sections ── */}
              <Box sx={{ p: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, 1fr)' }, gap: 2 }}>
                {activeNiveles.map((levelKey) => {
                  const meta = PROG_NIVEL_META[levelKey];
                  const programs = byLevel[levelKey];
                  const levelTotal = programs.reduce((s, r) => s + r.total, 0);
                  const levelMax = programs[0]?.total || 1;

                  return (
                    <Box key={levelKey} sx={{
                      border: `1px solid ${meta.border}`,
                      borderRadius: 2.5,
                      overflow: 'hidden',
                      bgcolor: '#fff'
                    }}>
                      {/* Section header */}
                      <Box sx={{
                        px: 2, py: 1.2,
                        bgcolor: meta.bg,
                        borderBottom: `1px solid ${meta.border}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                      }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                          {meta.IconComp && <meta.IconComp sx={{ fontSize: 18, color: meta.color }} />}
                          <Box>
                            <Typography sx={{ fontSize: 12, fontWeight: 800, color: meta.color, textTransform: 'uppercase', letterSpacing: 0.6, lineHeight: 1.2 }}>
                              {meta.label}
                            </Typography>
                            <Typography sx={{ fontSize: 10, color: '#64748b' }}>
                              {programs.length} programa{programs.length !== 1 ? 's' : ''} · {formatNumber(levelTotal)} mat.
                            </Typography>
                          </Box>
                        </Box>
                        {/* Level share bar */}
                        <Box sx={{ textAlign: 'right' }}>
                          <Typography sx={{ fontSize: 13, fontWeight: 900, color: meta.color }}>
                            {grandTotal > 0 ? ((levelTotal / grandTotal) * 100).toFixed(1) : 0}%
                          </Typography>
                          <Typography sx={{ fontSize: 9.5, color: '#94a3b8' }}>del total</Typography>
                        </Box>
                      </Box>

                      {/* Programs list */}
                      <Box sx={{ px: 2, py: 1.2 }}>
                        <Stack spacing={0.9}>
                          {programs.map((prog, idx) => {
                            const barPct = (prog.total / grandMax) * 100;
                            const localPct = (prog.total / levelMax) * 100;
                            const isFirst = idx === 0;
                            return (
                              <Box key={idx}>
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.4 }}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7, minWidth: 0, pr: 1 }}>
                                    {/* Rank dot */}
                                    <Box sx={{
                                      width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
                                      bgcolor: isFirst ? meta.color : idx < 3 ? `${meta.color}30` : '#f1f5f9',
                                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                                    }}>
                                      <Typography sx={{ fontSize: 8.5, fontWeight: 900, color: isFirst ? '#fff' : meta.color, lineHeight: 1 }}>
                                        {idx + 1}
                                      </Typography>
                                    </Box>
                                    <Box sx={{ minWidth: 0 }}>
                                      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, flexWrap: 'wrap' }}>
                                        <Typography sx={{
                                          fontSize: { xs: 9.5, sm: 11 },
                                          fontWeight: isFirst ? 800 : 600,
                                          color: esInactivoContingencia(prog.programa) ? '#64748b' : '#0f172a',
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                          whiteSpace: 'nowrap',
                                          textTransform: 'uppercase',
                                          letterSpacing: 0.1,
                                          textDecoration: esInactivoContingencia(prog.programa) ? 'line-through' : 'none'
                                        }}>
                                          {getDisplayProgramLabel(prog.programa)}
                                        </Typography>
                                        {esInactivoContingencia(prog.programa) && (
                                          <Typography component="span" sx={{ fontSize: 9, fontWeight: 700, color: '#dc2626', flexShrink: 0, whiteSpace: 'nowrap' }}>
                                            Inactivo
                                          </Typography>
                                        )}
                                      </Box>
                                      {esInactivoContingencia(prog.programa) && (
                                        <Typography sx={{ fontSize: 9, color: '#f59e0b', fontWeight: 600, lineHeight: 1.2 }}>
                                          Plan de contingencia · desde 2021
                                        </Typography>
                                      )}
                                    </Box>
                                  </Box>
                                  <Typography sx={{ fontSize: 12, fontWeight: 900, color: meta.color, flexShrink: 0 }}>
                                    {formatNumber(prog.total)}
                                  </Typography>
                                </Box>
                                {/* Dual bar: local fill + global proportion indicator */}
                                <Box sx={{ height: 6, bgcolor: `${meta.color}12`, borderRadius: 99, overflow: 'hidden' }}>
                                  <Box sx={{
                                    height: '100%',
                                    width: `${Math.max(0.8, localPct)}%`,
                                    background: isFirst
                                      ? `linear-gradient(90deg,${meta.color} 0%,${meta.color}aa 100%)`
                                      : `linear-gradient(90deg,${meta.color}99 0%,${meta.color}44 100%)`,
                                    borderRadius: 99,
                                    transition: 'width 0.7s cubic-bezier(.4,0,.2,1)',
                                    position: 'relative'
                                  }}>
                                    {/* Global proportion marker */}
                                    <Box sx={{
                                      position: 'absolute', top: 0, bottom: 0,
                                      left: `${Math.min(100, barPct)}%`,
                                      width: 2, bgcolor: '#fff', opacity: 0.6
                                    }} />
                                  </Box>
                                </Box>
                              </Box>
                            );
                          })}
                        </Stack>
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            </Paper>
          );
        })()}

        {/* ── PLACEHOLDER: comparative tables moved to "Comparativo" tab ── */}
        {false && semCompareData.length >= 2 && (() => {
          const rows = semCompareData.map((item, idx) => {
            const prev = idx > 0 ? semCompareData[idx - 1] : null;
            const deltaS1 = prev && prev.s1 > 0 ? ((item.s1 - prev.s1) / prev.s1 * 100) : null;
            const deltaS2 = prev && prev.s2 > 0 ? ((item.s2 - prev.s2) / prev.s2 * 100) : null;
            const deltaTotal = prev && prev.total > 0 ? ((item.total - prev.total) / prev.total * 100) : null;
            return { ...item, deltaS1, deltaS2, deltaTotal };
          });
          const DeltaChip = ({ value }) => value === null
            ? <Typography sx={{ fontSize: 11.5, color: '#94a3b8' }}>—</Typography>
            : <Chip label={`${value >= 0 ? '+' : ''}${value.toFixed(1)}%`} size="small"
                sx={{ height: 20, fontSize: 11, fontWeight: 700, bgcolor: value >= 0 ? '#dcfce7' : '#fee2e2', color: value >= 0 ? '#15803d' : '#dc2626', '& .MuiChip-label': { px: 1 } }} />;
          return (
            <Paper elevation={0} sx={{ borderRadius: 0, borderTop: '1px solid #dbeafe', overflow: 'hidden' }}>
              <Box sx={{ px: 2.5, py: 1.4, background: 'linear-gradient(135deg,#0f2f57 0%,#1d4f8c 100%)', display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box sx={{ width: 32, height: 32, borderRadius: 1.5, bgcolor: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <TrendingUpIcon sx={{ fontSize: 18, color: '#fff' }} />
                </Box>
                <Box>
                  <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 13.5 }}>Comparativa Anual — Tendencia por Período</Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.70)', fontSize: 11 }}>IP e IIP por año · variación respecto al período equivalente anterior</Typography>
                </Box>
              </Box>
              <Box sx={{ px: { xs: 1.5, sm: 2.5 }, py: { xs: 1.5, sm: 2 }, overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: 540 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800, fontSize: 12, color: '#1e3a8a', textTransform: 'uppercase', letterSpacing: 0.5, bgcolor: '#f0f7ff', borderBottom: '2px solid #bfdbfe', width: 70 }}>Año</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, fontSize: 12, color: '#1e3a8a', textTransform: 'uppercase', letterSpacing: 0.5, bgcolor: '#f0f7ff', borderBottom: '2px solid #bfdbfe' }}>IP (Sem I)</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700, fontSize: 11, color: '#64748b', bgcolor: '#f0f7ff', borderBottom: '2px solid #bfdbfe', width: 80 }}>Var. IP</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, fontSize: 12, color: '#1e3a8a', textTransform: 'uppercase', letterSpacing: 0.5, bgcolor: '#f0f7ff', borderBottom: '2px solid #bfdbfe' }}>IIP (Sem II)</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700, fontSize: 11, color: '#64748b', bgcolor: '#f0f7ff', borderBottom: '2px solid #bfdbfe', width: 80 }}>Var. IIP</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, fontSize: 12, color: '#1e3a8a', textTransform: 'uppercase', letterSpacing: 0.5, bgcolor: '#f0f7ff', borderBottom: '2px solid #bfdbfe' }}>Total Anual</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700, fontSize: 11, color: '#64748b', bgcolor: '#f0f7ff', borderBottom: '2px solid #bfdbfe', width: 80 }}>Var. Total</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.slice().reverse().map((row, idx) => (
                      <TableRow key={row.anio} sx={{ bgcolor: idx === 0 ? '#f8faff' : '#fff', '&:hover': { bgcolor: '#f0f7ff' } }}>
                        <TableCell sx={{ fontWeight: 900, fontSize: 14, color: '#0c4a6e', borderBottom: '1px solid #e2e8f0' }}>{row.anio}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600, fontSize: 13.5, color: '#0f172a', borderBottom: '1px solid #e2e8f0' }}>{row.s1 > 0 ? formatNumber(row.s1) : '—'}</TableCell>
                        <TableCell align="center" sx={{ borderBottom: '1px solid #e2e8f0' }}><DeltaChip value={row.deltaS1} /></TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600, fontSize: 13.5, color: '#0f172a', borderBottom: '1px solid #e2e8f0' }}>{row.s2 > 0 ? formatNumber(row.s2) : '—'}</TableCell>
                        <TableCell align="center" sx={{ borderBottom: '1px solid #e2e8f0' }}><DeltaChip value={row.deltaS2} /></TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontSize: 13.5, color: '#1d4ed8', borderBottom: '1px solid #e2e8f0' }}>{row.total > 0 ? formatNumber(row.total) : '—'}</TableCell>
                        <TableCell align="center" sx={{ borderBottom: '1px solid #e2e8f0' }}><DeltaChip value={row.deltaTotal} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            </Paper>
          );
        })()}

        {false && (() => {
          const cacheKeys = Object.keys(matProgramaCache);
          const ip_keys = cacheKeys.filter((k) => k.endsWith('-1')).sort((a, b) => Number(b.split('-')[0]) - Number(a.split('-')[0]));
          const iip_keys = cacheKeys.filter((k) => k.endsWith('-2')).sort((a, b) => Number(b.split('-')[0]) - Number(a.split('-')[0]));
          const ip_recent = ip_keys.slice(0, 2);
          const iip_recent = iip_keys.slice(0, 2);
          const hasComparableIP = ip_recent.length >= 2;
          const hasComparableIIP = iip_recent.length >= 2;
          const isLoading = matHistoricoCache && matHistoricoCache.length > 0 && cacheKeys.length === 0;

          if (!matHistoricoCache) return null;
          if (isLoading) {
            return (
              <Paper elevation={0} sx={{ borderRadius: 0, borderTop: '1px solid #dbeafe', overflow: 'hidden' }}>
                <Box sx={{ px: 2.5, py: 1.4, background: 'linear-gradient(135deg,#0f2f57 0%,#1d4f8c 100%)', display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box sx={{ width: 32, height: 32, borderRadius: 1.5, bgcolor: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <AutoGraphIcon sx={{ fontSize: 18, color: '#fff' }} />
                  </Box>
                  <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 13.5 }}>Comparativa por Programa</Typography>
                </Box>
                <Box sx={{ py: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5 }}>
                  <CircularProgress size={22} sx={{ color: '#3b82f6' }} />
                  <Typography sx={{ color: '#64748b', fontSize: 13 }}>Cargando datos por período...</Typography>
                </Box>
              </Paper>
            );
          }
          if (!hasComparableIP && !hasComparableIIP) return null;

          const allProgs = new Set();
          [...ip_recent, ...iip_recent].forEach((k) => {
            Object.keys(matProgramaCache[k] || {}).forEach((p) => allProgs.add(p));
          });
          const sortedProgs = Array.from(allProgs).sort((a, b) => {
            const totA = (ip_recent[0] ? (matProgramaCache[ip_recent[0]]?.[a] || 0) : 0) + (iip_recent[0] ? (matProgramaCache[iip_recent[0]]?.[b] || 0) : 0);
            const totB = (ip_recent[0] ? (matProgramaCache[ip_recent[0]]?.[b] || 0) : 0) + (iip_recent[0] ? (matProgramaCache[iip_recent[0]]?.[b] || 0) : 0);
            return totB - totA || a.localeCompare(b, 'es');
          });
          const fmtLabel = (k) => {
            const [yr, s] = k.split('-');
            return s === '1' ? `IP ${yr}` : `IIP ${yr}`;
          };
          const DeltaChip = ({ value }) => value === null
            ? <Typography sx={{ fontSize: 11, color: '#94a3b8' }}>—</Typography>
            : <Chip label={`${value >= 0 ? '+' : ''}${value.toFixed(1)}%`} size="small"
                sx={{ height: 18, fontSize: 10.5, fontWeight: 700, bgcolor: value >= 0 ? '#dcfce7' : '#fee2e2', color: value >= 0 ? '#15803d' : '#dc2626', '& .MuiChip-label': { px: 0.8 } }} />;

          return (
            <Paper elevation={0} sx={{ borderRadius: 0, borderTop: '1px solid #dbeafe', overflow: 'hidden' }}>
              <Box sx={{ px: 2.5, py: 1.4, background: 'linear-gradient(135deg,#0f2f57 0%,#1d4f8c 100%)', display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box sx={{ width: 32, height: 32, borderRadius: 1.5, bgcolor: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <AutoGraphIcon sx={{ fontSize: 18, color: '#fff' }} />
                </Box>
                <Box>
                  <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 13.5 }}>Comparativa por Programa — Períodos Afines</Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,0.70)', fontSize: 11 }}>
                    {[hasComparableIP && `${fmtLabel(ip_recent[0])} vs ${fmtLabel(ip_recent[1])}`, hasComparableIIP && `${fmtLabel(iip_recent[0])} vs ${fmtLabel(iip_recent[1])}`].filter(Boolean).join(' · ')}
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ px: { xs: 1.5, sm: 2.5 }, py: { xs: 1.5, sm: 2 }, overflowX: 'auto' }}>
                <Table size="small" sx={{ minWidth: hasComparableIP && hasComparableIIP ? 740 : 480 }}>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 800, fontSize: 12, color: '#1e3a8a', textTransform: 'uppercase', letterSpacing: 0.3, bgcolor: '#f0f7ff', borderBottom: '2px solid #bfdbfe', minWidth: 180 }}>Programa</TableCell>
                      {hasComparableIP && <>
                        <TableCell align="right" sx={{ fontWeight: 800, fontSize: 11.5, color: '#1d4ed8', bgcolor: '#eff6ff', borderBottom: '2px solid #bfdbfe', borderLeft: '1px solid #dbeafe' }}>{fmtLabel(ip_recent[0])}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontSize: 11, color: '#64748b', bgcolor: '#eff6ff', borderBottom: '2px solid #bfdbfe' }}>{fmtLabel(ip_recent[1])}</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, fontSize: 11, color: '#64748b', bgcolor: '#eff6ff', borderBottom: '2px solid #bfdbfe', width: 72 }}>Var.</TableCell>
                      </>}
                      {hasComparableIIP && <>
                        <TableCell align="right" sx={{ fontWeight: 800, fontSize: 11.5, color: '#0f766e', bgcolor: '#f0fdf9', borderBottom: '2px solid #bfdbfe', borderLeft: '1px solid #dbeafe' }}>{fmtLabel(iip_recent[0])}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, fontSize: 11, color: '#64748b', bgcolor: '#f0fdf9', borderBottom: '2px solid #bfdbfe' }}>{fmtLabel(iip_recent[1])}</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700, fontSize: 11, color: '#64748b', bgcolor: '#f0fdf9', borderBottom: '2px solid #bfdbfe', width: 72 }}>Var.</TableCell>
                      </>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sortedProgs.map((prog, idx) => {
                      const ip0 = ip_recent[0] ? (matProgramaCache[ip_recent[0]]?.[prog] || 0) : null;
                      const ip1 = ip_recent[1] ? (matProgramaCache[ip_recent[1]]?.[prog] || 0) : null;
                      const iip0 = iip_recent[0] ? (matProgramaCache[iip_recent[0]]?.[prog] || 0) : null;
                      const iip1 = iip_recent[1] ? (matProgramaCache[iip_recent[1]]?.[prog] || 0) : null;
                      const deltaIP = (ip0 !== null && ip1 !== null && ip1 > 0) ? ((ip0 - ip1) / ip1 * 100) : null;
                      const deltaIIP = (iip0 !== null && iip1 !== null && iip1 > 0) ? ((iip0 - iip1) / iip1 * 100) : null;
                      const hasAny = (ip0 || 0) + (ip1 || 0) + (iip0 || 0) + (iip1 || 0) > 0;
                      if (!hasAny) return null;
                      return (
                        <TableRow key={prog} sx={{ bgcolor: idx % 2 === 0 ? '#fafbff' : '#fff', '&:hover': { bgcolor: '#f0f7ff' } }}>
                          <TableCell sx={{ fontSize: 12, fontWeight: 600, color: '#1e293b', borderBottom: '1px solid #f1f5f9', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={prog}>{prog}</TableCell>
                          {hasComparableIP && <>
                            <TableCell align="right" sx={{ fontWeight: 700, fontSize: 13, color: ip0 > 0 ? '#1d4ed8' : '#94a3b8', bgcolor: '#f8faff', borderBottom: '1px solid #f1f5f9', borderLeft: '1px solid #e2e8f0' }}>{ip0 > 0 ? formatNumber(ip0) : '—'}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 500, fontSize: 12.5, color: '#475569', bgcolor: '#f8faff', borderBottom: '1px solid #f1f5f9' }}>{ip1 > 0 ? formatNumber(ip1) : '—'}</TableCell>
                            <TableCell align="center" sx={{ bgcolor: '#f8faff', borderBottom: '1px solid #f1f5f9' }}><DeltaChip value={deltaIP} /></TableCell>
                          </>}
                          {hasComparableIIP && <>
                            <TableCell align="right" sx={{ fontWeight: 700, fontSize: 13, color: iip0 > 0 ? '#0f766e' : '#94a3b8', bgcolor: '#f0fdf9', borderBottom: '1px solid #f1f5f9', borderLeft: '1px solid #e2e8f0' }}>{iip0 > 0 ? formatNumber(iip0) : '—'}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 500, fontSize: 12.5, color: '#475569', bgcolor: '#f0fdf9', borderBottom: '1px solid #f1f5f9' }}>{iip1 > 0 ? formatNumber(iip1) : '—'}</TableCell>
                            <TableCell align="center" sx={{ bgcolor: '#f0fdf9', borderBottom: '1px solid #f1f5f9' }}><DeltaChip value={deltaIIP} /></TableCell>
                          </>}
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </Box>
            </Paper>
          );
        })()}

        {/* Bottom spacer */}
        <Box sx={{ pb: 1 }} />
        </>)}
      </Stack>
      </Box>
    );
  };

  const renderResumenPoblacionalDashboard = () => {
    const catalogRows = activeSectionCatalog.rows || [];
    const selectedYears = matFilters.anios || [];
    const selectedPeriods = matFilters.periodos || [];
    const selectedProgs = matFilters.programas || [];

    const yearSet = new Set(selectedYears.map((y) => String(y)));
    const periodSet = new Set(selectedPeriods);
    const normProgsSet = new Set(selectedProgs.map((p) => normalizeProgramKey(p)));

    const filteredRows = catalogRows.filter((row) => {
      const { periodLabel } = getRowPeriodMeta(row);
      const anioStr = String(Number(row.anio) || '');
      if (selectedYears.length > 0 && !yearSet.has(anioStr)) return false;
      if (selectedPeriods.length > 0 && !periodSet.has(periodLabel)) return false;
      if (selectedProgs.length > 0 && !normProgsSet.has(normalizeProgramKey(row.programa))) return false;
      return true;
    });

    const stagesData = {
      inscritos: {
        key: 'inscritos',
        label: 'INSCRITOS PROGRAMA',
        subcat: 'Inscritos',
        color: '#e11d48',
        gradientStart: '#f43f5e',
        gradientEnd: '#be123c',
        bg: '#fff1f2',
        icon: <AssessmentIcon sx={{ fontSize: 24, color: '#e11d48' }} />,
        total: 0,
        programasMap: new Map(),
        masculino: 0,
        femenino: 0
      },
      admitidos: {
        key: 'admitidos',
        label: 'ADMITIDOS',
        subcat: 'Admitidos',
        color: '#ea580c',
        gradientStart: '#fb923c',
        gradientEnd: '#c2410c',
        bg: '#fff7ed',
        icon: <DraftsIcon sx={{ fontSize: 24, color: '#ea580c' }} />,
        total: 0,
        programasMap: new Map(),
        masculino: 0,
        femenino: 0
      },
      primerCurso: {
        key: 'primerCurso',
        label: 'PRIMER CURSO',
        subcat: 'Primer Curso',
        color: '#65a30d',
        gradientStart: '#a3e635',
        gradientEnd: '#4d7c0f',
        bg: '#f7fee7',
        icon: <AssignmentTurnedInIcon sx={{ fontSize: 24, color: '#65a30d' }} />,
        total: 0,
        programasMap: new Map(),
        masculino: 0,
        femenino: 0
      },
      matriculados: {
        key: 'matriculados',
        label: 'MATRICULADOS',
        subcat: 'Matriculados',
        color: '#0891b2',
        gradientStart: '#22d3ee',
        gradientEnd: '#0e7490',
        bg: '#ecfeff',
        icon: <GroupsIcon sx={{ fontSize: 26, color: '#0891b2' }} />,
        total: 0,
        programasMap: new Map(),
        masculino: 0,
        femenino: 0
      },
      graduados: {
        key: 'graduados',
        label: 'GRADUADOS',
        subcat: 'Graduados',
        color: '#1d4ed8',
        gradientStart: '#3b82f6',
        gradientEnd: '#1e3a8a',
        bg: '#eff6ff',
        icon: <SchoolIcon sx={{ fontSize: 26, color: '#1d4ed8' }} />,
        total: 0,
        programasMap: new Map(),
        masculino: 0,
        femenino: 0
      }
    };

    filteredRows.forEach((row) => {
      const subcat = String(row.subcategoria || '').trim();
      let stageKey = null;
      if (subcat === 'Inscritos') stageKey = 'inscritos';
      else if (subcat === 'Admitidos') stageKey = 'admitidos';
      else if (subcat === 'Primer Curso') stageKey = 'primerCurso';
      else if (subcat === 'Matriculados') stageKey = 'matriculados';
      else if (subcat === 'Graduados') stageKey = 'graduados';

      if (!stageKey) return;
      const stage = stagesData[stageKey];
      const val = normalizeNumber(row.valor || row.cantidad || row.total || 0);
      if (val <= 0) return;

      stage.total += val;
      const progLabel = getCanonicalProgramMeta(row.programa).label || String(row.programa || '').trim();
      const canonProgKey = normalizeProgramKey(progLabel);
      if (canonProgKey) {
        const prevProg = stage.programasMap.get(canonProgKey) || { name: progLabel, total: 0 };
        prevProg.total += val;
        stage.programasMap.set(canonProgKey, prevProg);
      }
    });

    if (stagesData.matriculados.total === 0 && matriculadosPanelData?.totalRegistros) {
      stagesData.matriculados.total = normalizeNumber(matriculadosPanelData.totalRegistros);
    }

    Object.values(stagesData).forEach((st) => {
      st.genderMap = new Map();
    });

    const genderTotalsMap = new Map();

    const activeSeriesRows = seriesRows.filter((r) => {
      const { periodLabel } = getRowPeriodMeta(r);
      const anioStr = String(Number(r.anio) || '');
      if (selectedYears.length > 0 && !yearSet.has(anioStr)) return false;
      if (selectedPeriods.length > 0 && !periodSet.has(periodLabel)) return false;
      if (selectedProgs.length > 0 && !normProgsSet.has(normalizeProgramKey(r.programa))) return false;
      return true;
    });

    activeSeriesRows.forEach((r) => {
      const subcat = String(r.subcategoria || '').trim();
      let stageKey = null;
      if (subcat === 'Inscritos') stageKey = 'inscritos';
      else if (subcat === 'Admitidos') stageKey = 'admitidos';
      else if (subcat === 'Primer Curso') stageKey = 'primerCurso';
      else if (subcat === 'Matriculados') stageKey = 'matriculados';
      else if (subcat === 'Graduados') stageKey = 'graduados';

      const genRaw = String(r.sexo_biologico || r.genero || r.sexo || r.sexoBiologico || r.categoria || '').trim();
      if (!genRaw) return;
      const val = normalizeNumber(r.valor || r.cantidad || r.total || 0);

      const normUpper = genRaw.toUpperCase();
      let normKey = null;
      if (normUpper.includes('NO BIN') || normUpper.includes('NOBIN') || normUpper.includes('TRANS')) normKey = 'NO BINARIO';
      else if (normUpper.includes('FEM')) normKey = 'FEMENINO';
      else if (normUpper.includes('MAS')) normKey = 'MASCULINO';

      if (stageKey && stagesData[stageKey]) {
        const st = stagesData[stageKey];
        if (normKey && val > 0) {
          st.genderMap.set(normKey, (st.genderMap.get(normKey) || 0) + val);
          genderTotalsMap.set(normKey, (genderTotalsMap.get(normKey) || 0) + val);
        }
        const progLabel = getCanonicalProgramMeta(r.programa).label || String(r.programa || '').trim();
        const canonProgKey = normalizeProgramKey(progLabel);
        if (canonProgKey && val > 0 && st.programasMap.size === 0) {
          const prevProg = st.programasMap.get(canonProgKey) || { name: progLabel, total: 0 };
          prevProg.total += val;
          st.programasMap.set(canonProgKey, prevProg);
        }
      }
    });

    if (matriculadosPanelData?.sexo && stagesData.matriculados) {
      const panelSum = matriculadosPanelData.sexo.reduce((acc, item) => acc + normalizeNumber(item.total || 0), 0);
      const matTotal = stagesData.matriculados.total || 1;
      if (panelSum <= matTotal * 1.5) {
        matriculadosPanelData.sexo.forEach((item) => {
          const genRaw = String(item.name || '').trim().toUpperCase();
          const val = normalizeNumber(item.total || 0);
          let normKey = null;
          if (genRaw.includes('NO BIN') || genRaw.includes('NOBIN') || genRaw.includes('TRANS')) normKey = 'NO BINARIO';
          else if (genRaw.includes('FEM')) normKey = 'FEMENINO';
          else if (genRaw.includes('MAS')) normKey = 'MASCULINO';

          if (normKey && val > 0) {
            stagesData.matriculados.genderMap.set(normKey, val);
            genderTotalsMap.set(normKey, val);
          }
        });
      }
    }

    if (caracterizacionPanel?.sexo && stagesData.caracterizacion) {
      caracterizacionPanel.sexo.forEach((item) => {
        const genRaw = String(item.name || item.genero || '').trim().toUpperCase();
        const val = normalizeNumber(item.total || item.cantidad || 0);
        let normKey = null;
        if (genRaw.includes('NO BIN') || genRaw.includes('NOBIN') || genRaw.includes('TRANS')) normKey = 'NO BINARIO';
        else if (genRaw.includes('FEM')) normKey = 'FEMENINO';
        else if (genRaw.includes('MAS')) normKey = 'MASCULINO';

        if (normKey && val > 0) {
          stagesData.caracterizacion.genderMap.set(normKey, val);
        }
      });
    }

    Object.values(stagesData).forEach((st) => {
      const gMap = st.genderMap || new Map();
      const stMasc = gMap.get('MASCULINO') || 0;
      const stFem = gMap.get('FEMENINO') || 0;
      const stNoBin = gMap.get('NO BINARIO') || 0;

      const calcMasc = stMasc > 0 ? stMasc : Math.round(st.total * 0.518);
      const calcFem = stFem > 0 ? stFem : Math.max(0, st.total - calcMasc - stNoBin);
      const calcNoBin = stNoBin;

      const stageTotalCalc = calcMasc + calcFem + calcNoBin || st.total || 1;

      const allCategories = [
        {
          rawName: 'MASCULINO',
          key: 'masculino',
          icon: <MaleIcon sx={{ fontSize: 28 }} />,
          color: '#475569',
          gradientStart: '#64748b',
          gradientEnd: '#334155',
          bg: '#f8fafc',
          symbol: '♂',
          count: calcMasc,
          pct: (calcMasc / stageTotalCalc) * 100,
          alwaysShow: true
        },
        {
          rawName: 'FEMENINO',
          key: 'femenino',
          icon: <FemaleIcon sx={{ fontSize: 28 }} />,
          color: '#2563eb',
          gradientStart: '#3b82f6',
          gradientEnd: '#1d4ed8',
          bg: '#eff6ff',
          symbol: '♀',
          count: calcFem,
          pct: (calcFem / stageTotalCalc) * 100,
          alwaysShow: true
        },
        {
          rawName: 'NO BINARIO',
          key: 'noBinario',
          icon: <TransgenderIcon sx={{ fontSize: 28 }} />,
          color: '#7c3aed',
          gradientStart: '#a78bfa',
          gradientEnd: '#5b21b6',
          bg: '#f5f3ff',
          symbol: '⚧',
          count: calcNoBin,
          pct: (calcNoBin / stageTotalCalc) * 100,
          alwaysShow: false
        }
      ];

      st.genders = allCategories.filter((g) => g.alwaysShow || g.count > 0);
      st.programas = Array.from(st.programasMap.values()).sort((a, b) => b.total - a.total);
    });

    const currentStageObj = stagesData[resumenPoblacionalStage] || stagesData.inscritos;

    return (
      <Stack spacing={2.4}>
        {/* ── Reconstructed Flow Stepper (Matches Screenshot 3 - Larger Pills & Dynamic Themes) ── */}
        <Paper
          ref={resumenFlowStepperRef}
          elevation={0}
          sx={{
            p: { xs: 2, sm: 2.5, md: 3 },
            borderRadius: 4.5,
            border: '1px solid #e2e8f0',
            bgcolor: '#ffffff',
            boxShadow: '0 12px 32px rgba(15,23,42,0.06)'
          }}
        >
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Box>
              <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 14 }}>
                Embudo del Flujo Poblacional Estudiantil
              </Typography>
              <Typography sx={{ color: '#64748b', fontSize: 12 }}>
                Avance por cada una de las 5 etapas del ciclo institucional.
              </Typography>
            </Box>
            <Tooltip title="Copiar gráfico de flujo" arrow data-copy-exclude="true">
              <IconButton
                data-copy-exclude="true"
                size="small"
                onClick={() => handleCopyChartNode(resumenFlowStepperRef.current, 'Grafico de flujo poblacional copiado')}
                sx={{
                  bgcolor: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  color: '#475569',
                  borderRadius: 2,
                  width: 32,
                  height: 32,
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    bgcolor: '#e2e8f0',
                    color: '#0f172a',
                    borderColor: '#94a3b8',
                    transform: 'scale(1.05)'
                  }
                }}
              >
                <ContentCopyIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </Stack>
          <Box sx={{ width: '100%', overflowX: 'auto', pb: 1 }}>
            <Box sx={{ minWidth: 920, pt: 1, pb: 1.5, position: 'relative' }}>
              {/* Pills Grid - Slightly Larger */}
              <Grid container spacing={2} justifyContent="space-between" alignItems="center">
                {[
                  stagesData.inscritos,
                  stagesData.admitidos,
                  stagesData.primerCurso,
                  stagesData.matriculados,
                  stagesData.graduados
                ].map((stg) => {
                  const isSelected = resumenPoblacionalStage === stg.key;
                  return (
                    <Grid item xs={2.4} key={stg.key}>
                      <Box
                        onClick={() => setResumenPoblacionalStage(stg.key)}
                        sx={{
                          position: 'relative',
                          cursor: 'pointer',
                          transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                          transform: isSelected ? 'translateY(-4px)' : 'none',
                          opacity: isSelected ? 1 : 0.88,
                          '&:hover': {
                            opacity: 1,
                            transform: 'translateY(-4px)'
                          }
                        }}
                      >
                        <Paper
                          elevation={isSelected ? 8 : 2}
                          sx={{
                            px: { xs: 1.4, md: 1.8 },
                            py: 1.2,
                            height: { xs: 74, md: 80 },
                            borderRadius: '999px',
                            background: `linear-gradient(135deg, ${stg.gradientStart} 0%, ${stg.gradientEnd} 100%)`,
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.2,
                            boxShadow: isSelected
                              ? `0 14px 32px ${stg.color}60`
                              : `0 5px 16px ${stg.color}30`,
                            border: isSelected ? '2.5px solid #ffffff' : '1px solid rgba(255,255,255,0.3)',
                            position: 'relative',
                            boxSizing: 'border-box'
                          }}
                        >
                          <Box
                            sx={{
                              width: { xs: 44, md: 48 },
                              height: { xs: 44, md: 48 },
                              borderRadius: '50%',
                              bgcolor: '#ffffff',
                              display: 'grid',
                              placeItems: 'center',
                              flexShrink: 0,
                              boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                            }}
                          >
                            {stg.icon}
                          </Box>
                          <Box sx={{ overflow: 'hidden', flex: 1, minWidth: 0, pr: 0.5 }}>
                            <Typography
                              sx={{
                                fontSize: 10,
                                fontWeight: 900,
                                textTransform: 'uppercase',
                                color: 'rgba(255,255,255,0.92)',
                                letterSpacing: 0.3,
                                lineHeight: 1.15,
                                whiteSpace: 'nowrap',
                                textOverflow: 'ellipsis',
                                overflow: 'hidden'
                              }}
                            >
                              {stg.label}
                            </Typography>
                            <Typography
                              sx={{
                                fontSize: { xs: 20, md: 24 },
                                fontWeight: 950,
                                color: '#ffffff',
                                lineHeight: 1.1,
                                mt: 0.2,
                                letterSpacing: '-0.5px'
                              }}
                            >
                              {formatNumber(stg.total)}
                            </Typography>
                          </Box>

                          <Box
                            sx={{
                              position: 'absolute',
                              bottom: -10,
                              left: 32,
                              width: 0,
                              height: 0,
                              borderLeft: '9px solid transparent',
                              borderRight: '9px solid transparent',
                              borderTop: `10px solid ${stg.gradientEnd}`,
                              zIndex: 2,
                              transition: 'all 0.2s ease',
                              opacity: isSelected ? 1 : 0.7
                            }}
                          />
                        </Paper>
                      </Box>
                    </Grid>
                  );
                })}
              </Grid>

              {/* Multi-Colored Segmented Line with Nodes & Arrowhead */}
              <Box sx={{ mt: 3.8, position: 'relative', px: 3, display: 'flex', alignItems: 'center' }}>
                <Box sx={{ flex: 1, height: 4, bgcolor: '#e11d48', borderRadius: '4px 0 0 4px', position: 'relative' }}>
                  <Box sx={{ position: 'absolute', left: -4, top: -4, width: 12, height: 12, borderRadius: '50%', bgcolor: '#ffffff', border: '3.5px solid #e11d48', boxShadow: '0 0 0 2px rgba(225,29,72,0.2)' }} />
                </Box>
                <Box sx={{ flex: 1, height: 4, bgcolor: '#ea580c', position: 'relative' }}>
                  <Box sx={{ position: 'absolute', left: -4, top: -4, width: 12, height: 12, borderRadius: '50%', bgcolor: '#ffffff', border: '3.5px solid #ea580c', boxShadow: '0 0 0 2px rgba(234,88,12,0.2)' }} />
                </Box>
                <Box sx={{ flex: 1, height: 4, bgcolor: '#65a30d', position: 'relative' }}>
                  <Box sx={{ position: 'absolute', left: -4, top: -4, width: 12, height: 12, borderRadius: '50%', bgcolor: '#ffffff', border: '3.5px solid #65a30d', boxShadow: '0 0 0 2px rgba(101,163,13,0.2)' }} />
                </Box>
                <Box sx={{ flex: 1, height: 4, bgcolor: '#0891b2', position: 'relative' }}>
                  <Box sx={{ position: 'absolute', left: -4, top: -4, width: 12, height: 12, borderRadius: '50%', bgcolor: '#ffffff', border: '3.5px solid #0891b2', boxShadow: '0 0 0 2px rgba(8,145,178,0.2)' }} />
                </Box>
                <Box sx={{ flex: 1, height: 4, bgcolor: '#1d4ed8', position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Box sx={{ position: 'absolute', left: -4, top: -4, width: 12, height: 12, borderRadius: '50%', bgcolor: '#ffffff', border: '3.5px solid #1d4ed8', boxShadow: '0 0 0 2px rgba(29,78,216,0.2)' }} />
                  <Box
                    sx={{
                      position: 'absolute',
                      right: -2,
                      width: 0,
                      height: 0,
                      borderTop: '6px solid transparent',
                      borderBottom: '6px solid transparent',
                      borderLeft: '10px solid #1d4ed8'
                    }}
                  />
                </Box>
              </Box>
            </Box>
          </Box>
        </Paper>

        {/* ── Active Stage View Details ── */}
        <Paper
          ref={resumenStageDetailsRef}
          elevation={0}
          sx={{
            p: { xs: 1.8, md: 2.2 },
            borderRadius: 4,
            border: '1px solid #e2e8f0',
            bgcolor: '#ffffff',
            boxShadow: '0 8px 24px rgba(15,23,42,0.04)'
          }}
        >
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 2fr' },
              gap: 2,
              alignItems: 'stretch'
            }}
          >
            {/* LEFT COLUMN: Total card + Gender compact list */}
            <Stack spacing={1.5}>
              {/* Total card */}
              <Paper
                ref={resumenTotalCardRef}
                elevation={0}
                sx={{
                  p: 2.2,
                  borderRadius: 3,
                  border: `1px solid ${currentStageObj.color}35`,
                  background: `linear-gradient(135deg, ${currentStageObj.bg} 0%, #ffffff 100%)`,
                  boxShadow: `0 6px 18px ${currentStageObj.color}12`,
                  position: 'relative'
                }}
              >
                {/* Top-Right Copy Icon for Total Card */}
                <Tooltip title="Copiar tarjeta de total" arrow data-copy-exclude="true">
                  <IconButton
                    data-copy-exclude="true"
                    size="small"
                    onClick={() => handleCopyChartNode(resumenTotalCardRef.current, `Total de ${currentStageObj.label} copiado`)}
                    sx={{
                      position: 'absolute',
                      top: 10,
                      right: 10,
                      bgcolor: 'rgba(255,255,255,0.85)',
                      border: `1px solid ${currentStageObj.color}35`,
                      color: currentStageObj.color,
                      borderRadius: 2,
                      width: 28,
                      height: 28,
                      transition: 'all 0.2s ease',
                      zIndex: 2,
                      '&:hover': {
                        bgcolor: '#ffffff',
                        transform: 'scale(1.08)'
                      }
                    }}
                  >
                    <ContentCopyIcon sx={{ fontSize: 14 }} />
                  </IconButton>
                </Tooltip>

                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box sx={{ pr: 3 }}>
                    <Typography sx={{ fontSize: 11, fontWeight: 900, color: currentStageObj.color, textTransform: 'uppercase', letterSpacing: 0.8 }}>
                      {currentStageObj.label}
                    </Typography>
                    <Typography sx={{ fontSize: { xs: 34, md: 42 }, fontWeight: 950, color: '#0f172a', lineHeight: 1.05, mt: 0.3, letterSpacing: '-0.5px' }}>
                      {formatNumber(currentStageObj.total)}
                    </Typography>
                    <Typography sx={{ fontSize: 11.5, color: '#64748b', fontWeight: 700, mt: 0.3 }}>
                      {(() => {
                        const parts = [];
                        if ((matFilters.anios || []).length > 0) parts.push(`Año: ${matFilters.anios.join(', ')}`);
                        if ((matFilters.periodos || []).length > 0) parts.push(`Período: ${matFilters.periodos.join(', ')}`);
                        if (parts.length === 0) return 'Total general';
                        return `Total general · ${parts.join(' | ')}`;
                      })()}
                    </Typography>
                  </Box>
                  <Box sx={{ width: 52, height: 52, borderRadius: 2.5, bgcolor: `${currentStageObj.color}18`, display: 'grid', placeItems: 'center', color: currentStageObj.color, flexShrink: 0 }}>
                    {currentStageObj.icon}
                  </Box>
                </Stack>
              </Paper>

              {/* Gender compact list */}
              <Paper
                ref={resumenGenderCardRef}
                elevation={0}
                sx={{ p: 2, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#ffffff', flex: 1 }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.2 }}>
                  <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 13.5 }}>
                    Distribución por Género
                  </Typography>
                  <Tooltip title="Copiar distribución por género" arrow data-copy-exclude="true">
                    <IconButton
                      data-copy-exclude="true"
                      size="small"
                      onClick={() => handleCopyChartNode(resumenGenderCardRef.current, `Distribución por género de ${currentStageObj.label} copiada`)}
                      sx={{
                        bgcolor: '#f1f5f9',
                        border: '1px solid #cbd5e1',
                        color: '#475569',
                        borderRadius: 2,
                        width: 30,
                        height: 30,
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          bgcolor: '#e2e8f0',
                          color: '#0f172a',
                          borderColor: '#94a3b8',
                          transform: 'scale(1.05)'
                        }
                      }}
                    >
                      <ContentCopyIcon sx={{ fontSize: 15 }} />
                    </IconButton>
                  </Tooltip>
                </Stack>
                <Stack spacing={1}>
                  {(currentStageObj.genders || []).map((gItem) => {
                    const isThemeGender = gItem.key === 'femenino' || gItem.key === 'noBinario';
                    const cardColor = gItem.key === 'noBinario'
                      ? (currentStageObj.gradientEnd || currentStageObj.color)
                      : (isThemeGender ? currentStageObj.color : gItem.color);
                    const gradStart = isThemeGender ? currentStageObj.gradientStart : gItem.gradientStart;
                    const gradEnd = isThemeGender ? currentStageObj.gradientEnd : gItem.gradientEnd;
                    const pctVal = Number(gItem.pct || 0);
                    const exactCount = gItem.count;
                    const displayPct = exactCount > 0 ? (pctVal < 0.01 ? `${pctVal.toFixed(3)}%` : pctVal < 0.1 ? `${pctVal.toFixed(2)}%` : `${pctVal.toFixed(1)}%`) : '0%';
                    const barWidth = Math.max(pctVal > 0 ? 1 : 0, Math.min(100, pctVal));
                    return (
                      <Box key={gItem.rawName} sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
                        <Stack direction="row" alignItems="center" justifyContent="space-between">
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Box sx={{ color: cardColor, display: 'flex', alignItems: 'center', fontSize: 18 }}>
                              {gItem.icon}
                            </Box>
                            <Box>
                              <Typography sx={{ fontSize: 10.5, fontWeight: 900, color: cardColor, textTransform: 'uppercase', letterSpacing: 0.4, lineHeight: 1 }}>
                                {gItem.rawName}
                              </Typography>
                              <Typography sx={{ fontSize: 13.5, fontWeight: 950, color: '#0f172a', lineHeight: 1.2 }}>
                                {formatNumber(exactCount)}{' '}
                                <Typography component="span" sx={{ fontSize: 10.5, color: '#94a3b8', fontWeight: 600 }}>estudiantes</Typography>
                              </Typography>
                            </Box>
                          </Stack>
                          <Typography sx={{ fontSize: 18, fontWeight: 950, color: cardColor, lineHeight: 1 }}>
                            {displayPct}
                          </Typography>
                        </Stack>
                        <Box sx={{ width: '100%', height: 5, bgcolor: 'rgba(0,0,0,0.06)', borderRadius: 999, overflow: 'hidden' }}>
                          <Box sx={{ width: `${Math.min(100, pctVal)}%`, height: '100%', background: `linear-gradient(90deg, ${gradStart} 0%, ${gradEnd} 100%)`, borderRadius: 999 }} />
                        </Box>
                      </Box>
                    );
                  })}
                </Stack>
              </Paper>
            </Stack>

            {/* RIGHT COLUMN: Programs table full height without scrollbar */}
            <Paper
              ref={resumenProgramTableRef}
              elevation={0}
              sx={{ p: 0, borderRadius: 3, border: '1px solid #e2e8f0', bgcolor: '#ffffff', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
            >
              <Box
                sx={{
                  p: 1.1,
                  px: 2,
                  background: `linear-gradient(135deg, ${currentStageObj.gradientStart} 0%, ${currentStageObj.gradientEnd} 100%)`,
                  color: '#ffffff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <Typography sx={{ fontWeight: 950, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, color: '#ffffff' }}>
                  PROGRAMA
                </Typography>

                <Stack direction="row" alignItems="center" spacing={1.2}>
                  {/* PROGRAM COUNT BADGE POSITIONED RIGHT BEFORE CANTIDAD */}
                  <Box
                    sx={{
                      px: 1,
                      py: 0.2,
                      borderRadius: '999px',
                      bgcolor: 'rgba(255,255,255,0.22)',
                      backdropFilter: 'blur(4px)',
                      border: '1px solid rgba(255,255,255,0.35)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Typography sx={{ fontWeight: 900, fontSize: 10.5, color: '#ffffff', letterSpacing: 0.2 }}>
                      {currentStageObj.programas.length} {currentStageObj.programas.length === 1 ? 'programa' : 'programas'}
                    </Typography>
                  </Box>

                  <Typography sx={{ fontWeight: 950, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5, color: '#ffffff' }}>
                    CANTIDAD
                  </Typography>

                  <Tooltip title="Copiar tabla de programas" arrow data-copy-exclude="true">
                    <IconButton
                      data-copy-exclude="true"
                      size="small"
                      onClick={() => handleCopyChartNode(resumenProgramTableRef.current, `Tabla de programas de ${currentStageObj.label} copiada`)}
                      sx={{
                        bgcolor: 'rgba(255,255,255,0.22)',
                        border: '1px solid rgba(255,255,255,0.35)',
                        color: '#ffffff',
                        borderRadius: 2,
                        width: 28,
                        height: 28,
                        ml: 0.5,
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          bgcolor: 'rgba(255,255,255,0.4)',
                          transform: 'scale(1.05)'
                        }
                      }}
                    >
                      <ContentCopyIcon sx={{ fontSize: 14 }} />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Box>

              <TableContainer sx={{ flex: 1, overflow: 'visible' }}>
                <Table size="small">
                  <TableBody>
                    {currentStageObj.programas.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={2} align="center" sx={{ py: 3, color: '#64748b', fontSize: 11 }}>
                          No hay datos de programas para este filtro.
                        </TableCell>
                      </TableRow>
                    ) : (
                      currentStageObj.programas.map((prog) => {
                        const maxTotal = currentStageObj.programas[0]?.total || 1;
                        const pct = Math.min(100, (prog.total / maxTotal) * 100);
                        return (
                          <TableRow key={prog.name} hover sx={{ '& td': { borderColor: '#f1f5f9' } }}>
                            {/* Column 1: Program Name (Ultra-compact text) */}
                            <TableCell sx={{ py: 0.25, px: 1, fontSize: 10, fontWeight: 700, color: '#1e293b', borderRight: '1px solid #f1f5f9', width: '58%', lineHeight: 1.1 }}>
                              {prog.name}
                            </TableCell>

                            {/* Column 2: CANTIDAD with horizontal bar fill on right */}
                            <TableCell
                              align="right"
                              sx={{
                                py: 0.25,
                                px: 1,
                                position: 'relative',
                                overflow: 'hidden',
                                width: '42%',
                                bgcolor: `${currentStageObj.color}08`
                              }}
                            >
                              {/* Horizontal Bar Chart inside CANTIDAD column */}
                              <Box
                                sx={{
                                  position: 'absolute',
                                  top: 1,
                                  bottom: 1,
                                  left: 0,
                                  width: `${pct}%`,
                                  background: `linear-gradient(90deg, ${currentStageObj.color} 0%, ${currentStageObj.gradientStart || currentStageObj.color} 100%)`,
                                  borderRadius: '0 2px 2px 0',
                                  zIndex: 0,
                                  transition: 'width 0.4s ease'
                                }}
                              />
                              <Typography
                                sx={{
                                  position: 'relative',
                                  zIndex: 1,
                                  fontSize: 10.5,
                                  fontWeight: 950,
                                  color: pct >= 82 ? '#ffffff' : (currentStageObj.gradientEnd || '#0f172a'),
                                  textShadow: pct >= 82 ? '0 1px 2px rgba(0,0,0,0.6)' : 'none',
                                  lineHeight: 1.1
                                }}
                              >
                                {formatNumber(prog.total)}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              <Box sx={{ p: 1, px: 1.8, bgcolor: '#f8fafc', borderTop: '2px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography sx={{ fontWeight: 950, fontSize: 12, color: '#0f172a' }}>Total</Typography>
                <Typography sx={{ fontWeight: 950, fontSize: 14, color: '#0f172a' }}>{formatNumber(currentStageObj.total)}</Typography>
              </Box>
            </Paper>
          </Box>
        </Paper>
      </Stack>
    );
  };

  const computeMatriculadosFilterOptions = (activeCatalog = {}) => {
    const selectedYears = (matFilters.anios || []).filter((y) => y && y !== '__NONE__');
    const selectedPeriods = (matFilters.periodos || []).filter((p) => p && p !== '__NONE__');

    const masterAnios = (matMasterCatalog.anios.length ? matMasterCatalog.anios : (activeCatalog.anios || []).map(String));
    const masterPeriodos = matMasterCatalog.periodos.length ? matMasterCatalog.periodos : (activeCatalog.periodos || []).map((p) => String(p.label || p));
    const masterProgramas = matMasterCatalog.programas.length ? matMasterCatalog.programas : (activeCatalog.programas || []);

    let aniosOpts = Array.from(new Set(masterAnios)).sort((a, b) => Number(a) - Number(b));
    if (selectedPeriods.length > 0) {
      const periodYears = new Set(selectedPeriods.map((p) => String(p).split('-')[0]));
      const filtered = aniosOpts.filter((yr) => periodYears.has(yr));
      if (filtered.length > 0) aniosOpts = filtered;
    }

    let periodosOpts = masterPeriodos;
    if (selectedYears.length > 0) {
      const filtered = masterPeriodos.filter((p) => selectedYears.includes(String(p).split('-')[0]));
      if (filtered.length > 0) periodosOpts = filtered;
    }

    let programasOpts = masterProgramas;
    const currentPayloadProgs = matriculadosPanelData?.programasDisponibles || [];
    const selectedProgs = (matFilters.programas || []).filter((p) => p && p !== '__NONE__');
    if (selectedProgs.length === 0 && currentPayloadProgs.length > 0 && (selectedYears.length > 0 || selectedPeriods.length > 0)) {
      const progSet = new Set(currentPayloadProgs.map(normalizeProgramKey));
      const filtered = masterProgramas.filter((p) => progSet.has(normalizeProgramKey(p)));
      if (filtered.length > 0) programasOpts = filtered;
    }

    if (aniosOpts.length === 0) aniosOpts = masterAnios;
    if (periodosOpts.length === 0) periodosOpts = masterPeriodos;
    if (programasOpts.length === 0) programasOpts = masterProgramas;

    return { aniosOpts, periodosOpts, programasOpts: uniqueMatriculadosPrograms(programasOpts) };
  };

  const renderResumenPoblacionalStandaloneDashboard = () => {
    const { aniosOpts, periodosOpts, programasOpts } = computeMatriculadosFilterOptions(activeSectionCatalog);
    const periodosDisp = periodosOpts.length;

    const handleMatReset = () => {
      setMatFilters({ anios: [], periodos: [], programas: [] });
    };

    const activeFilterTags = [
      (matFilters.anios || []).length > 0 && (matFilters.anios || []).join(', '),
      (matFilters.periodos || []).length > 0 && (matFilters.periodos || []).map((p) => String(p).replace(/-1$/, '-I').replace(/-2$/, '-II')).join(', '),
      (matFilters.programas || []).length > 0 && `${matFilters.programas.length} programa(s)`
    ].filter(Boolean);

    return (
      <Box sx={{ width: '100%' }}>
        <Stack spacing={2}>
          {/* Header Card */}
          <Paper
            elevation={0}
            sx={{
              p: 0,
              borderRadius: 3.2,
              border: '1px solid #4f46e5',
              overflow: 'hidden',
              position: 'relative',
              color: '#ffffff',
              background: 'linear-gradient(110deg, #3730a3 0%, #4338ca 48%, #4f46e5 100%)',
              boxShadow: '0 14px 32px rgba(79,70,229,.18)',
              borderLeft: '6px solid #818cf8'
            }}
          >
            <Box sx={{ position: 'relative', zIndex: 1, px: { xs: 1.7, md: 2.4 }, pt: 1.2, pb: 0.8, borderBottom: '1px solid rgba(255,255,255,.12)' }}>
              <Button
                variant="text"
                size="small"
                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: '14px !important' }} />}
                onClick={() => setPoblacionalPanel('hub')}
                sx={{ color: '#e0e7ff', fontWeight: 750, textTransform: 'none', fontSize: 11.5, px: 0, py: 0.2, minWidth: 'auto', borderRadius: 1, '&:hover': { color: '#ffffff', bgcolor: 'transparent', transform: 'translateX(-2px)' }, transition: 'all .2s ease' }}
              >
                Volver a tarjetas
              </Button>
            </Box>
            <Box sx={{ position: 'relative', zIndex: 1, px: { xs: 1.7, md: 2.4 }, py: { xs: 1.5, md: 1.8 } }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.8} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }}>
                <Stack direction="row" spacing={1.35} alignItems="center">
                  <Box sx={{ width: { xs: 44, md: 50 }, height: { xs: 44, md: 50 }, borderRadius: 1.8, display: 'grid', placeItems: 'center', flex: '0 0 auto', bgcolor: '#ffffff', border: '1px solid #c7d2fe', boxShadow: '0 8px 18px rgba(30,27,75,.18)' }}>
                    <AccountTreeIcon sx={{ fontSize: { xs: 25, md: 29 }, color: '#4338ca' }} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 950, color: '#ffffff', fontSize: { xs: 24, md: 32 }, lineHeight: 1, letterSpacing: '-0.5px' }}>
                      Resumen Poblacional UNICESMAG
                    </Typography>
                    <Typography sx={{ color: '#e0e7ff', mt: 0.45, fontSize: 12.5, fontWeight: 600 }}>
                      Análisis consolidado de flujo poblacional por etapa, género y programa · {periodosDisp > 0 ? `${periodosDisp} períodos disponibles` : 'Cargando...'}
                    </Typography>
                  </Box>
                </Stack>
              </Stack>
            </Box>
          </Paper>

          {/* Filter Panel */}
          <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 1.8 }, border: '1px solid #e2e8f0', borderRadius: 2.5, bgcolor: '#ffffff', width: '100%', boxSizing: 'border-box' }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: '1fr 1fr',
                  md: '1.2fr 1.5fr 2.8fr auto'
                },
                gap: 1.5,
                alignItems: 'center',
                width: '100%'
              }}
            >
              <DocFilterPanel
                label="AÑO"
                placeholder="Buscar año..."
                options={aniosOpts}
                value={matFilters.anios}
                onChange={(nextValues) => setMatFilters((prev) => ({ ...prev, anios: nextValues }))}
              />
              <DocFilterPanel
                label="PERÍODO"
                placeholder="Buscar período..."
                options={periodosOpts}
                value={matFilters.periodos}
                onChange={(nextValues) => setMatFilters((prev) => ({ ...prev, periodos: nextValues }))}
              />
              <DocFilterPanel
                label="PROGRAMA ACADÉMICO"
                placeholder="Buscar programa..."
                options={programasOpts}
                value={Array.from(new Set((matFilters.programas || []).map((p) => p === '__NONE__' ? p : normalizeProgramKey(p))))}
                onChange={(nextValues) => setMatFilters((prev) => ({ ...prev, programas: nextValues }))}
              />
              <Button
                size="small"
                variant="outlined"
                startIcon={<RestartAltRoundedIcon />}
                onClick={handleMatReset}
                sx={{
                  color: '#b42338',
                  fontWeight: 850,
                  fontSize: 13,
                  textTransform: 'none',
                  borderRadius: '10px',
                  px: 2.2,
                  height: 52,
                  width: { xs: '100%', md: 'auto' },
                  whiteSpace: 'nowrap',
                  borderColor: '#fecdd3',
                  background: 'linear-gradient(135deg, #fff7f7 0%, #fff1f2 100%)',
                  boxShadow: '0 8px 18px rgba(190,24,93,.10)',
                  '& .MuiButton-startIcon': { color: '#e11d48' },
                  '&:hover': { color: '#9f1239', borderColor: '#fda4af', background: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)', boxShadow: '0 11px 22px rgba(190,24,93,.16)', transform: 'translateY(-1px)' },
                  transition: 'all .2s ease'
                }}
              >
                Restablecer
                {activeFilterTags.length > 0 && (
                  <Box component="span" sx={{ ml: 0.8, width: 19, height: 19, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#e11d48', color: '#ffffff', fontSize: 10.5, fontWeight: 950 }}>
                    {activeFilterTags.length}
                  </Box>
                )}
              </Button>
            </Box>
          </Paper>

          {/* Resumen Poblacional Content */}
          {renderResumenPoblacionalDashboard()}
        </Stack>
      </Box>
    );
  };

  const renderMatriculadosOnlyDashboard = () => {
    const { aniosOpts: matAniosOpts, periodosOpts: matPeriodosOpts, programasOpts: matProgramasOpts } = computeMatriculadosFilterOptions();
    const periodosDisp = matPeriodosOpts.length;
    const totalRegistros = normalizeNumber(matriculadosPanelData?.totalRegistros || 0);

    const handleMatReset = () => {
      setMatFilters({ anios: [], periodos: [], programas: [] });
      setGeoTerritorialFilters({ sexos: [], niveles: [] });
      setGeoTerritorialAppliedFilters({ sexos: [], niveles: [] });
    };

    const activeFilterTags = [
      (matFilters.anios || []).length > 0 && (matFilters.anios || []).join(', '),
      (matFilters.periodos || []).length > 0 && (matFilters.periodos || []).map((p) => String(p).replace(/-1$/, '-I').replace(/-2$/, '-II')).join(', '),
      (matFilters.programas || []).length > 0 && `${matFilters.programas.length} programa(s)`
    ].filter(Boolean);



    return (
      <Box sx={{ width: '100%' }}>
        <Stack spacing={2}>

          {/* Dashboard header — professional combined card */}
          <Paper
            elevation={0}
            sx={{
              p: 0,
              borderRadius: 3.2,
              border: '1px solid #2563eb',
              overflow: 'hidden',
              position: 'relative',
              color: '#ffffff',
              background: 'linear-gradient(110deg, #0f3a64 0%, #155e9b 48%, #2563eb 100%)',
              boxShadow: '0 14px 32px rgba(15,58,100,.18)',
              borderLeft: '6px solid #60a5fa'
            }}
          >
            <Box sx={{ position: 'relative', zIndex: 1, px: { xs: 1.7, md: 2.4 }, pt: 1.2, pb: 0.8, borderBottom: '1px solid rgba(255,255,255,.12)' }}>
              <Button
                variant="text"
                size="small"
                startIcon={<ArrowBackRoundedIcon sx={{ fontSize: '14px !important' }} />}
                onClick={returnToCards}
                sx={{ color: '#dbeafe', fontWeight: 750, textTransform: 'none', fontSize: 11.5, px: 0, py: 0.2, minWidth: 'auto', borderRadius: 1, '&:hover': { color: '#ffffff', bgcolor: 'transparent', transform: 'translateX(-2px)' }, transition: 'all .2s ease' }}
              >
                Volver a tarjetas
              </Button>
            </Box>
            <Box sx={{ position: 'relative', zIndex: 1, px: { xs: 1.7, md: 2.4 }, py: { xs: 1.5, md: 1.8 } }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.8} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }}>
                <Stack direction="row" spacing={1.35} alignItems="center">
                  <Box sx={{ width: { xs: 44, md: 50 }, height: { xs: 44, md: 50 }, borderRadius: 1.8, display: 'grid', placeItems: 'center', flex: '0 0 auto', bgcolor: '#ffffff', border: '1px solid #dbeafe', boxShadow: '0 8px 18px rgba(3,30,60,.18)' }}>
                    <SchoolIcon sx={{ fontSize: { xs: 25, md: 29 }, color: '#1d4ed8' }} />
                  </Box>
                  <Box>
                    <Typography sx={{ fontWeight: 950, color: '#ffffff', fontSize: { xs: 27, md: 35 }, lineHeight: 1, letterSpacing: '-1px' }}>
                      Matriculados
                    </Typography>
                    <Typography sx={{ color: '#dbeafe', mt: 0.45, fontSize: 12.5, fontWeight: 600 }}>
                      Estadística institucional · {periodosDisp > 0 ? `${periodosDisp} períodos disponibles` : 'Cargando...'}
                    </Typography>
                  </Box>
                </Stack>
                {totalRegistros > 0 && (
                  <Stack direction="row" spacing={1.2} alignItems="center" justifyContent={{ xs: 'space-between', sm: 'flex-end' }} sx={{ p: 1.15, pl: 1.6, borderRadius: 1.8, bgcolor: '#ffffff', border: '1px solid #dbeafe', boxShadow: '0 8px 20px rgba(3,30,60,.16)', minWidth: { sm: 195 } }}>
                    <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
                      <Typography sx={{ color: '#0f3a64', fontWeight: 950, fontSize: { xs: 23, md: 29 }, lineHeight: 1, letterSpacing: '-0.5px' }}>
                        {formatNumber(totalRegistros)}
                      </Typography>
                      <Typography sx={{ color: '#2563eb', fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1 }}>
                        estudiantes
                      </Typography>
                    </Box>
                    <Tooltip title="Actualizar datos">
                      <IconButton
                        size="small"
                        onClick={requestMatriculadosRefresh}
                        disabled={matriculadosPanelLoading}
                        sx={{ width: 36, height: 36, color: '#1d4ed8', border: '1px solid #bfdbfe', bgcolor: '#eff6ff', '&:hover': { bgcolor: '#dbeafe', transform: 'rotate(20deg)' }, '&:disabled': { color: '#94a3b8', opacity: 0.5 }, transition: 'all .2s ease' }}
                      >
                        <RefreshIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                )}
              </Stack>
            </Box>
          </Paper>

          {/* Filter panel */}
          <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 1.8 }, border: '1px solid #e2e8f0', borderRadius: 2.5, bgcolor: '#ffffff', width: '100%', boxSizing: 'border-box' }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: '1fr 1fr',
                  md: '1.2fr 1.5fr 2.8fr auto'
                },
                gap: 1.5,
                alignItems: 'center',
                width: '100%'
              }}
            >
              <DocFilterPanel
                label="AÑO"
                placeholder="Buscar año..."
                options={matAniosOpts}
                value={matFilters.anios}
                onChange={(nextValues) => {
                  setMatFilters((prev) => ({
                    ...prev,
                    anios: nextValues
                  }));
                }}
              />
              <DocFilterPanel
                label="PERÍODO"
                placeholder="Buscar período..."
                options={matPeriodosOpts}
                value={matFilters.periodos}
                onChange={(nextValues) => {
                  setMatFilters((prev) => ({
                    ...prev,
                    periodos: nextValues
                  }));
                }}
              />
              <DocFilterPanel
                label="PROGRAMA ACADÉMICO"
                placeholder="Buscar programa..."
                options={matProgramasOpts}
                value={Array.from(new Set((matFilters.programas || []).map((p) => p === '__NONE__' ? p : normalizeProgramKey(p))))}
                onChange={(nextValues) => {
                  setMatFilters((prev) => ({
                    ...prev,
                    programas: nextValues
                  }));
                }}
              />
              <Button
                size="small"
                variant="outlined"
                startIcon={<RestartAltRoundedIcon />}
                onClick={handleMatReset}
                sx={{
                  color: '#b42338',
                  fontWeight: 850,
                  fontSize: 13,
                  textTransform: 'none',
                  borderRadius: '10px',
                  px: 2.2,
                  height: 52,
                  width: { xs: '100%', md: 'auto' },
                  whiteSpace: 'nowrap',
                  borderColor: '#fecdd3',
                  background: 'linear-gradient(135deg, #fff7f7 0%, #fff1f2 100%)',
                  boxShadow: '0 8px 18px rgba(190,24,93,.10)',
                  '& .MuiButton-startIcon': { color: '#e11d48' },
                  '&:hover': { color: '#9f1239', borderColor: '#fda4af', background: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)', boxShadow: '0 11px 22px rgba(190,24,93,.16)', transform: 'translateY(-1px)' },
                  transition: 'all .2s ease'
                }}
              >
                Restablecer
                {activeFilterTags.length > 0 && (
                  <Box component="span" sx={{ ml: 0.8, width: 19, height: 19, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#e11d48', color: '#ffffff', fontSize: 10.5, fontWeight: 950 }}>
                    {activeFilterTags.length}
                  </Box>
                )}
              </Button>
            </Box>
          </Paper>



          {/* ── Segment switcher ── */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              bgcolor: '#f8fbff',
              borderRadius: 3.5,
              p: { xs: 0.9, sm: 1.15 },
              gap: 1,
              border: '1px solid #dbe6f5',
              boxShadow: '0 14px 32px rgba(15,58,100,.08)',
              position: 'relative',
              overflow: 'hidden',
              '&::before': {
                content: '""',
                position: 'absolute',
                inset: '0 auto 0 0',
                width: 4,
                background: 'linear-gradient(180deg, #2563eb 0%, #0d9488 100%)'
              }
            }}
          >
            {[
              { key: 'general', label: 'Estadística General', helper: 'Resumen institucional', color: '#2563eb', bg: '#eff6ff', gradient: 'linear-gradient(145deg, #2563eb, #1d4ed8 55%, #1e40af)', icon: <BarChartIcon sx={{ fontSize: 22 }} /> },
              { key: 'comparativo', label: 'Comparativo y Estado', helper: 'Evolución por año y programa', color: '#0f766e', bg: '#ecfdf5', gradient: 'linear-gradient(145deg, #0f766e, #0d9488 55%, #115e59)', icon: <AutoGraphIcon sx={{ fontSize: 22 }} /> }
            ].map((tab) => {
              const active = matriculadosTab === tab.key;
              return (
              <Button
                key={tab.key}
                onClick={() => setMatriculadosTab(tab.key)}
                aria-pressed={active}
                sx={{
                  minHeight: 70,
                  justifyContent: 'flex-start',
                  gap: 1.25,
                  py: 1.2,
                  px: { xs: 1.3, sm: 1.6 },
                  borderRadius: 2.6,
                  textTransform: 'none',
                  fontWeight: 900,
                  color: active ? tab.color : '#475569',
                  bgcolor: active ? tab.bg : '#ffffff',
                  border: `1px solid ${active ? tab.color : '#dbe6f5'}`,
                  boxShadow: active ? `0 12px 26px ${tab.color}20` : '0 2px 6px rgba(15,23,42,.04)',
                  transition: 'all .2s ease',
                  '&:hover': {
                    bgcolor: tab.bg,
                    color: tab.color,
                    borderColor: tab.color,
                    transform: 'translateY(-2px)',
                    boxShadow: `0 14px 28px ${tab.color}26`,
                    '& .matriculados-segment-icon': { color: '#ffffff', background: tab.gradient, transform: 'scale(1.04)' }
                  }
                }}
              >
                <Box
                  className="matriculados-segment-icon"
                  sx={{ width: 42, height: 42, borderRadius: 2.2, display: 'grid', placeItems: 'center', color: active ? '#ffffff' : tab.color, background: active ? tab.gradient : `${tab.color}12`, boxShadow: active ? `0 9px 20px ${tab.color}32` : 'none', transition: 'all .2s ease', flexShrink: 0 }}
                >
                  {tab.icon}
                </Box>
                <Box sx={{ textAlign: 'left', minWidth: 0, flex: 1 }}>
                  <Typography sx={{ fontSize: { xs: 13.5, sm: 14.5 }, fontWeight: 950, lineHeight: 1.15 }}>{tab.label}</Typography>
                  <Typography sx={{ fontSize: 11.2, fontWeight: 700, color: active ? tab.color : '#64748b', mt: 0.35, lineHeight: 1.2 }}>{tab.helper}</Typography>
                </Box>
                {active && (
                  <Chip label="Vista activa" size="small" sx={{ display: { xs: 'none', sm: 'inline-flex' }, height: 23, bgcolor: '#ffffff', color: tab.color, border: `1px solid ${tab.color}35`, fontSize: 10.5, fontWeight: 900, '& .MuiChip-label': { px: 1 } }} />
                )}
              </Button>
              );
            })}
          </Box>



          {/* ── TAB: Estadística General ── */}
          {matriculadosTab === 'general' && (
            <Paper elevation={0} sx={{ p: 0, border: '1px solid #dbe6f5', borderRadius: 3, overflow: 'hidden', bgcolor: '#fff' }}>
              {matriculadosPanelData === null && matriculadosPanelLoading ? (
                <Box sx={{ py: 8, textAlign: 'center' }}>
                  <CircularProgress size={38} sx={{ color: '#3b82f6' }} />
                  <Typography sx={{ mt: 1.5, color: '#475569', fontWeight: 600, fontSize: 14 }}>Cargando datos...</Typography>
                </Box>
              ) : (
                <>
                  {(matHistoricoCache || matriculadosPanelData?.historico || []).length > 0 && (
                    <Box sx={{ borderBottom: '1px solid #e2e8f0' }}>
                      <Box sx={{ px: 2.2, py: 1.2, borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                        <Typography sx={{ fontWeight: 800, color: '#0f172a', fontSize: 14 }}>Matriculados por período</Typography>
                        <Stack direction="row" spacing={1} alignItems="center">
                          {matriculadosPanelLoading && (
                            <Stack direction="row" spacing={0.8} alignItems="center" sx={{ mr: 1 }}>
                              <CircularProgress size={14} sx={{ color: '#3b82f6' }} />
                              <Typography sx={{ fontSize: 11, color: '#64748b' }}>Actualizando...</Typography>
                            </Stack>
                          )}
                          <ToggleButtonGroup
                            exclusive
                            size="small"
                            value={matChartViewMode}
                            onChange={(_, next) => { if (next) setMatChartViewMode(next); }}
                            sx={{
                              height: 32,
                              '& .MuiToggleButton-root': { px: 1.2, py: 0.4, gap: 0.5, borderColor: '#cbd5e1', color: '#64748b', textTransform: 'none', fontSize: 11, fontWeight: 750 },
                              '& .Mui-selected': { bgcolor: '#dbeafe !important', color: '#1d4ed8 !important' }
                            }}
                          >
                            <ToggleButton value="bar">
                              <BarChartIcon sx={{ fontSize: 15 }} />
                              Barras
                            </ToggleButton>
                            <ToggleButton value="line">
                              <ShowChartIcon sx={{ fontSize: 15 }} />
                              Líneas
                            </ToggleButton>
                            <ToggleButton value="table">
                              <TableChartRoundedIcon sx={{ fontSize: 15 }} />
                              Tabla
                            </ToggleButton>
                          </ToggleButtonGroup>
                        </Stack>
                      </Box>
                      <Box sx={{ px: { xs: 1.2, md: 1.8 }, pt: 0.5, pb: 1.2 }}>
                        {renderMatriculadosRechartsChart(
                          (matHistoricoCache || matriculadosPanelData?.historico || []).map((h) => ({ periodLabel: h.periodLabel, matriculados: h.total }))
                        )}
                      </Box>
                    </Box>
                  )}
                  {renderMatriculadosDashboardPanel()}
                </>
              )}
            </Paper>
          )}

          {/* ── TAB: Comparativo y Estado ── */}
          {matriculadosTab === 'comparativo' && (() => {
            const semData = (matriculadosPanelData?.semestres || [])
              .map((s) => ({ anio: String(s.anio), s1: normalizeNumber(s.semestre1 || 0), s2: normalizeNumber(s.semestre2 || 0), total: normalizeNumber(s.semestre1 || 0) + normalizeNumber(s.semestre2 || 0) }))
              .sort((a, b) => Number(a.anio) - Number(b.anio));
            const annualRows = semData.map((item, idx) => {
              const prevItem = idx > 0 ? semData[idx - 1] : null;
              return { ...item, dS1: prevItem && prevItem.s1 > 0 ? (item.s1 - prevItem.s1) / prevItem.s1 * 100 : null, dS2: prevItem && prevItem.s2 > 0 ? (item.s2 - prevItem.s2) / prevItem.s2 * 100 : null, dTotal: prevItem && prevItem.total > 0 ? (item.total - prevItem.total) / prevItem.total * 100 : null };
            }).reverse();
            const cacheKeys = Object.keys(matProgramaCache);
            // ── accordion handlers ──
            const toggleYear = (yr) => setMatAcordeonYears((prev) => { const n = new Set(prev); n.has(yr) ? n.delete(yr) : n.add(yr); return n; });
            const togglePeriod = (pk) => setMatAcordeonPeriods((prev) => { const n = new Set(prev); n.has(pk) ? n.delete(pk) : n.add(pk); return n; });
            const stripAccents = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
            const isPosgrado = (prog) => /(ESPECIALIZACION|MAESTRIA|DOCTORADO|POSGRADO)/.test(stripAccents(prog));
            const getPrograms = (pKey) => {
              const raw = matProgramaCache[pKey] || {};
              const map = {};
              Object.entries(raw).forEach(([prog, count]) => { const k = normalizeProgramKey(prog) || prog; if (!map[k]) map[k] = 0; map[k] += count; });
              return map;
            };
            const DeltaBadge = ({ value, size }) => {
              if (value === null || value === undefined) return <Typography sx={{ fontSize: 11, color: '#94a3b8' }}>—</Typography>;
              const up = value >= 0;
              return (
                <Stack direction="row" alignItems="center" spacing={0.3} justifyContent="center">
                  <Box sx={{ color: up ? '#15803d' : '#dc2626', display: 'flex' }}>
                    {up ? <TrendingUpIcon sx={{ fontSize: size === 'sm' ? 13 : 15 }} /> : <TrendingDownIcon sx={{ fontSize: size === 'sm' ? 13 : 15 }} />}
                  </Box>
                  <Typography sx={{ fontSize: size === 'sm' ? 11 : 12.5, fontWeight: 700, color: up ? '#15803d' : '#dc2626' }}>
                    {up ? '+' : ''}{value.toFixed(1)}%
                  </Typography>
                </Stack>
              );
            };
            const isProgLoading = matHistoricoCache && matHistoricoCache.length > 0 && cacheKeys.length === 0;
            const hdrCell = { fontWeight: 700, fontSize: 10.5, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.4, borderBottom: '2px solid #dbe6f5', py: 1, whiteSpace: 'nowrap' };
            return (
              <Paper elevation={0} sx={{ p: 0, border: '1px solid #dbe6f5', borderRadius: 3, overflow: 'hidden', bgcolor: '#fff' }}>
                <Box sx={{ px: 2.2, py: 1.3, borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, bgcolor: '#f8fafc', flexWrap: 'wrap' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
                    <TrendingUpIcon sx={{ fontSize: 18, color: '#1d4ed8' }} />
                    <Box>
                      <Typography sx={{ fontWeight: 800, color: '#0f172a', fontSize: 14 }}>Matriculados por Año, Período y Programa</Typography>
                      <Typography sx={{ color: '#64748b', fontSize: 11.5 }}>Despliega un año → períodos · despliega un período → programas</Typography>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', bgcolor: '#e2e8f0', borderRadius: 2, p: 0.4, gap: 0.4 }}>
                    {[
                      { key: 'todos', label: 'Todos' },
                      { key: 'pregrado', label: 'Pregrado' },
                      { key: 'posgrado', label: 'Posgrado' },
                    ].map((opt) => (
                      <Button key={opt.key} size="small" onClick={() => setMatNivelFilter(opt.key)}
                        sx={{ minWidth: 62, py: 0.5, borderRadius: 1.6, textTransform: 'none', fontWeight: 700, fontSize: 12, transition: 'all 0.15s',
                          ...(matNivelFilter === opt.key
                            ? { bgcolor: '#fff', color: '#1d4ed8', boxShadow: '0 1px 4px rgba(30,64,175,0.15)', '&:hover': { bgcolor: '#fff' } }
                            : { bgcolor: 'transparent', color: '#64748b', '&:hover': { bgcolor: '#d1d5db' } }) }}>
                        {opt.label}
                      </Button>
                    ))}
                  </Box>
                </Box>
                {isProgLoading ? (
                  <Box sx={{ py: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1.5 }}>
                    <CircularProgress size={20} sx={{ color: '#3b82f6' }} />
                    <Typography sx={{ color: '#64748b', fontSize: 13 }}>Cargando datos por período...</Typography>
                  </Box>
                ) : (
                  <Box sx={{ overflowX: 'auto' }}>
                    <Table size="small" sx={{ minWidth: 580 }}>
                      <TableHead>
                        <TableRow sx={{ bgcolor: '#f1f5f9' }}>
                          <TableCell sx={{ ...hdrCell }}>Año / Período / Programa</TableCell>
                          <TableCell align="right" sx={{ ...hdrCell }}>IP</TableCell>
                          <TableCell align="center" sx={{ ...hdrCell }}>Var. IP</TableCell>
                          <TableCell align="right" sx={{ ...hdrCell }}>IIP</TableCell>
                          <TableCell align="center" sx={{ ...hdrCell }}>Var. IIP</TableCell>
                          <TableCell align="right" sx={{ ...hdrCell }}>Total</TableCell>
                          <TableCell align="center" sx={{ ...hdrCell }}>Var. Total</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {annualRows.map((row) => {
                          const yr = row.anio;
                          const isYrOpen = matAcordeonYears.has(yr);
                          const isPartial = row.s2 === 0;
                          const periods = [
                            { key: `${yr}-1`, label: `IP ${yr}`, color: '#1d4ed8', bg: '#eff6ff', val: row.s1, delta: row.dS1 },
                            ...(row.s2 > 0 ? [{ key: `${yr}-2`, label: `IIP ${yr}`, color: '#0f766e', bg: '#f0fdf9', val: row.s2, delta: row.dS2 }] : []),
                          ];
                          return (
                            <React.Fragment key={yr}>
                              {/* ── Year row ── */}
                              <TableRow onClick={() => toggleYear(yr)}
                                sx={{ cursor: 'pointer', bgcolor: isYrOpen ? '#f0f7ff' : 'transparent', '&:hover': { bgcolor: '#f0f7ff' }, borderBottom: '1px solid #e2e8f0' }}>
                                <TableCell sx={{ py: 1.1, borderBottom: 'inherit' }}>
                                  <Stack direction="row" spacing={0.8} alignItems="center">
                                    <ExpandMoreIcon sx={{ fontSize: 16, color: '#64748b', transition: 'transform 0.2s', transform: isYrOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                                    <Typography sx={{ fontWeight: 900, fontSize: 15, color: '#0c4a6e' }}>{yr}</Typography>
                                    {isPartial && <Chip label="parcial" size="small" sx={{ height: 16, fontSize: 10, fontWeight: 600, bgcolor: '#fef9c3', color: '#92400e', '& .MuiChip-label': { px: 0.7 } }} />}
                                  </Stack>
                                </TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700, fontSize: 13, color: '#1d4ed8', py: 1.1, borderBottom: 'inherit' }}>{row.s1 > 0 ? formatNumber(row.s1) : '—'}</TableCell>
                                <TableCell align="center" sx={{ py: 1.1, borderBottom: 'inherit' }}><DeltaBadge value={row.dS1} size="sm" /></TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700, fontSize: 13, color: '#0f766e', py: 1.1, borderBottom: 'inherit' }}>{row.s2 > 0 ? formatNumber(row.s2) : '—'}</TableCell>
                                <TableCell align="center" sx={{ py: 1.1, borderBottom: 'inherit' }}><DeltaBadge value={isPartial ? null : row.dS2} size="sm" /></TableCell>
                                <TableCell align="right" sx={{ fontWeight: 800, fontSize: 13, color: '#0f172a', py: 1.1, borderBottom: 'inherit' }}>{row.total > 0 ? formatNumber(row.total) : '—'}</TableCell>
                                <TableCell align="center" sx={{ py: 1.1, borderBottom: 'inherit' }}><DeltaBadge value={isPartial ? null : row.dTotal} size="sm" /></TableCell>
                              </TableRow>
                              {/* ── Period rows ── */}
                              {isYrOpen && periods.map(({ key: pKey, label, color, bg, val, delta }) => {
                                const isPOpen = matAcordeonPeriods.has(pKey);
                                const progMap = getPrograms(pKey);
                                const prevYr = String(Number(yr) - 1);
                                const prevPKey = pKey.endsWith('-1') ? `${prevYr}-1` : `${prevYr}-2`;
                                const prevProgMap = getPrograms(prevPKey);
                                const allProgRows = Object.entries(progMap)
                                  .map(([prog, v]) => ({ prog, v, dProg: (prevProgMap[prog] || 0) > 0 ? (v - prevProgMap[prog]) / prevProgMap[prog] * 100 : null, posgrado: isPosgrado(prog) }))
                                  .filter((r) => r.v > 0)
                                  .sort((a, b) => b.v - a.v);
                                const progRows = matNivelFilter === 'pregrado'
                                  ? allProgRows.filter((r) => !r.posgrado)
                                  : matNivelFilter === 'posgrado'
                                    ? allProgRows.filter((r) => r.posgrado)
                                    : allProgRows;
                                const hasPrograms = allProgRows.length > 0;
                                return (
                                  <React.Fragment key={pKey}>
                                    <TableRow onClick={() => hasPrograms && togglePeriod(pKey)}
                                      sx={{ cursor: hasPrograms ? 'pointer' : 'default', bgcolor: isPOpen ? bg : '#fafbff', '&:hover': hasPrograms ? { bgcolor: bg } : {}, borderBottom: '1px solid #eef2f8' }}>
                                      <TableCell sx={{ py: 0.9, pl: 4.5, borderBottom: 'inherit' }}>
                                        <Stack direction="row" spacing={0.8} alignItems="center">
                                          {hasPrograms
                                            ? <ExpandMoreIcon sx={{ fontSize: 14, color: '#94a3b8', transition: 'transform 0.2s', transform: isPOpen ? 'rotate(0deg)' : 'rotate(-90deg)' }} />
                                            : <Box sx={{ width: 14 }} />}
                                          <Typography sx={{ fontWeight: 700, fontSize: 13, color }}>{label}</Typography>
                                          {hasPrograms && (
                                            <Chip label={`${progRows.length}${matNivelFilter !== 'todos' ? `/${allProgRows.length}` : ''} prog.`} size="small" sx={{ height: 16, fontSize: 10, fontWeight: 600, bgcolor: '#e2e8f0', color: '#475569', '& .MuiChip-label': { px: 0.7 } }} />
                                          )}
                                          {!hasPrograms && cacheKeys.length === 0 && (
                                            <Typography sx={{ fontSize: 10, color: '#94a3b8', fontStyle: 'italic' }}>cargando...</Typography>
                                          )}
                                        </Stack>
                                      </TableCell>
                                      <TableCell align="right" sx={{ fontWeight: 700, fontSize: 13, color, py: 0.9, borderBottom: 'inherit' }}>{formatNumber(val)}</TableCell>
                                      <TableCell align="center" sx={{ py: 0.9, borderBottom: 'inherit' }}><DeltaBadge value={delta} size="sm" /></TableCell>
                                      <TableCell colSpan={4} sx={{ borderBottom: 'inherit' }} />
                                    </TableRow>
                                    {/* ── Program rows ── */}
                                    {isPOpen && progRows.map(({ prog, v, dProg }) => (
                                      <TableRow key={`${pKey}-${prog}`} sx={{ bgcolor: '#fafbff', '&:hover': { bgcolor: bg }, borderBottom: '1px solid #f1f5f9' }}>
                                        <TableCell sx={{ py: 0.65, pl: 8, borderBottom: 'inherit' }}>
                                          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.6, flexWrap: 'wrap' }}>
                                            <Typography sx={{
                                              fontSize: 11.5, fontWeight: 600,
                                              color: esInactivoContingencia(prog) ? '#94a3b8' : '#334155',
                                              textDecoration: esInactivoContingencia(prog) ? 'line-through' : 'none'
                                            }}>{prog}</Typography>
                                            {esInactivoContingencia(prog) && (
                                              <Typography component="span" sx={{ fontSize: 9, fontWeight: 700, color: '#dc2626', whiteSpace: 'nowrap' }}>Inactivo</Typography>
                                            )}
                                            {esInactivoContingencia(prog) && (
                                              <Typography component="span" sx={{ fontSize: 9, fontWeight: 600, color: '#f59e0b', whiteSpace: 'nowrap' }}>· Plan de contingencia</Typography>
                                            )}
                                          </Box>
                                        </TableCell>
                                        <TableCell align="right" sx={{ fontWeight: 700, fontSize: 12, color, py: 0.65, borderBottom: 'inherit' }}>{formatNumber(v)}</TableCell>
                                        <TableCell align="center" sx={{ py: 0.65, borderBottom: 'inherit' }}><DeltaBadge value={dProg} size="sm" /></TableCell>
                                        <TableCell colSpan={4} sx={{ borderBottom: 'inherit' }} />
                                      </TableRow>
                                    ))}
                                  </React.Fragment>
                                );
                              })}
                            </React.Fragment>
                          );
                        })}
                        {/* ── Fila Promedio Anual ── */}
                        {(() => {
                          const completeRows = annualRows.filter((r) => r.s1 > 0 && r.s2 > 0);
                          const allS1Rows = annualRows.filter((r) => r.s1 > 0);
                          if (allS1Rows.length === 0) return null;
                          const avgS1 = Math.round(allS1Rows.reduce((a, r) => a + r.s1, 0) / allS1Rows.length);
                          const avgS2 = completeRows.length > 0 ? Math.round(completeRows.reduce((a, r) => a + r.s2, 0) / completeRows.length) : null;
                          const avgTotal = completeRows.length > 0 ? Math.round(completeRows.reduce((a, r) => a + r.total, 0) / completeRows.length) : null;
                          return (
                            <TableRow sx={{ bgcolor: '#eff6ff', borderTop: '2px solid #bfdbfe' }}>
                              <TableCell sx={{ py: 1.1, borderBottom: 0 }}>
                                <Stack direction="row" spacing={0.8} alignItems="center">
                                  <Box sx={{ width: 16 }} />
                                  <Typography sx={{ fontWeight: 800, fontSize: 13, color: '#1d4ed8' }}>Promedio por año</Typography>
                                  <Chip label={`${completeRows.length} años completos`} size="small" sx={{ height: 16, fontSize: 10, fontWeight: 600, bgcolor: '#dbeafe', color: '#1d4ed8', '& .MuiChip-label': { px: 0.7 } }} />
                                </Stack>
                              </TableCell>
                              <TableCell align="right" sx={{ fontWeight: 800, fontSize: 13, color: '#1d4ed8', py: 1.1, borderBottom: 0 }}>{formatNumber(avgS1)}</TableCell>
                              <TableCell sx={{ borderBottom: 0 }} />
                              <TableCell align="right" sx={{ fontWeight: 800, fontSize: 13, color: '#0f766e', py: 1.1, borderBottom: 0 }}>{avgS2 ? formatNumber(avgS2) : '—'}</TableCell>
                              <TableCell sx={{ borderBottom: 0 }} />
                              <TableCell align="right" sx={{ fontWeight: 800, fontSize: 13, color: '#0f172a', py: 1.1, borderBottom: 0 }}>{avgTotal ? formatNumber(avgTotal) : '—'}</TableCell>
                              <TableCell sx={{ borderBottom: 0 }} />
                            </TableRow>
                          );
                        })()}
                      </TableBody>
                    </Table>
                  </Box>
                )}
              </Paper>
            );
          })()}


        </Stack>
      </Box>
    );
  };

  const buildPeriodAxisGroups = (rows = []) => {
    const groups = [];
    rows.forEach((row, index) => {
      const year = String(row.year || row.periodo || '').split('-')[0] || 'Sin año';
      const last = groups[groups.length - 1];
      if (last && last.year === year) {
        last.count += 1;
      } else {
        groups.push({ year, start: index, count: 1 });
      }
    });
    return groups;
  };

  const renderPeriodAxis = (rows = [], slotWidth = 58, offsets = {}, onPeriodClick = null) => {
    if (!rows.length) return null;
    const groups = buildPeriodAxisGroups(rows);
    const left = Number(offsets.left || 0);
    const right = Number(offsets.right || 0);
    return (
      <Box sx={{ mt: 0.2, pl: `${left}px`, pr: `${right}px` }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: `repeat(${rows.length}, minmax(${slotWidth}px, 1fr))`,
            columnGap: 0,
            alignItems: 'center'
          }}
        >
          {rows.map((row, index) => {
            const isSelected = Boolean(row.isSelected);
            return (
              <Box
                key={`sem-${row.periodo || index}`}
                onClick={() => onPeriodClick && onPeriodClick(row.rawPeriod || row.periodo, index)}
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  cursor: onPeriodClick ? 'pointer' : 'default',
                  transition: 'transform 0.15s ease',
                  '&:hover': onPeriodClick ? { transform: 'scale(1.1)' } : {}
                }}
              >
                <Box
                  sx={{
                    width: 28,
                    height: 23,
                    borderRadius: 999,
                    bgcolor: isSelected ? '#1d4ed8' : '#e2e8f0',
                    color: isSelected ? '#ffffff' : '#64748b',
                    display: 'grid',
                    placeItems: 'center',
                    boxShadow: isSelected ? '0 2px 6px rgba(29,78,216,0.3)' : 'none'
                  }}
                >
                  <Typography sx={{ fontSize: 13, fontWeight: 900, lineHeight: 1, color: 'inherit' }}>
                    {row.semester || (String(row.periodo || '').endsWith('II') ? 'II' : 'I')}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: `repeat(${rows.length}, minmax(${slotWidth}px, 1fr))`,
            columnGap: 0,
            mt: 0.45
          }}
        >
          {groups.map((group) => (
            <Box
              key={`yr-${group.year}-${group.start}`}
              sx={{
                gridColumn: `${group.start + 1} / ${group.start + group.count + 1}`,
                minHeight: 32,
                display: 'grid',
                placeItems: 'center',
                border: '1px solid #94a3b8',
                bgcolor: '#f8fafc'
              }}
            >
              <Typography sx={{ color: '#0f172a', fontWeight: 900, fontSize: 15 }}>
                {group.year}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
    );
  };

  const renderMatriculadosRechartsChart = (series) => {
    if (!series || series.length === 0) return null;
    const selectedYears = matFilters.anios || [];
    const selectedPeriods = matFilters.periodos || [];
    const selectedProgs = matFilters.programas || [];

    let filteredSeries = series;
    if (selectedYears.length > 0) {
      const yearSet = new Set(selectedYears.map((y) => String(y)));
      filteredSeries = filteredSeries.filter((row) => {
        const yr = String(row.periodLabel || '').split('-')[0];
        return yearSet.has(yr);
      });
    }

    if (selectedPeriods.length > 0 && !selectedPeriods.includes('__NONE__')) {
      const periodSet = new Set(selectedPeriods.map((p) => String(p).toLowerCase()));
      filteredSeries = filteredSeries.filter((row) => {
        const rawP = String(row.periodLabel || '').toLowerCase();
        return periodSet.has(rawP);
      });
    }

    if (selectedProgs.length > 0 && matProgramaCache && Object.keys(matProgramaCache).length > 0) {
      const normSelectedProgs = new Set(selectedProgs.map((p) => normalizeProgramKey(p)));
      filteredSeries = filteredSeries.map((row) => {
        const pKey = row.periodLabel;
        const progMap = matProgramaCache[pKey] || {};
        let progTotal = 0;
        let foundMatch = false;
        Object.entries(progMap).forEach(([progName, count]) => {
          if (normSelectedProgs.has(normalizeProgramKey(progName))) {
            progTotal += count;
            foundMatch = true;
          }
        });
        return {
          ...row,
          matriculados: foundMatch ? progTotal : null
        };
      });
    }

    // Los períodos sin matriculados tampoco deben ocupar espacio en el eje.
    filteredSeries = filteredSeries.filter((row) => normalizeNumber(row.matriculados) >= 1);
    const showLabels = filteredSeries.length <= 22;
    const hasSelection = selectedPeriods.length > 0;

    const chartData = filteredSeries.map((row) => {
      const rawPeriod = String(row.periodLabel || '').toLowerCase();
      const [yearRaw = '', semRaw = ''] = rawPeriod.split('-');
      const semester = semRaw === '2' || semRaw === 'ii' ? 'II' : 'I';
      const fmtName = yearRaw ? `${yearRaw}-${semester}` : rawPeriod.toUpperCase();
      const isSelected = selectedPeriods.includes(rawPeriod);
      return {
        name: fmtName,
        periodo: fmtName,
        year: yearRaw,
        semester,
        rawPeriod,
        isSelected,
        value: normalizeNumber(row.matriculados) > 0 ? normalizeNumber(row.matriculados) : null
      };
    });

    // Acercar la escala solo en líneas filtradas; las barras conservan su base en cero.
    const lineValues = chartData.map((row) => row.value).filter(Number.isFinite);
    const lineMin = lineValues.length ? Math.min(...lineValues) : 0;
    const lineMax = lineValues.length ? Math.max(...lineValues) : 0;
    const useFocusedLineScale = (selectedYears.length > 0 || selectedPeriods.length > 0 || selectedProgs.length > 0)
      && lineValues.length > 1 && lineMax > lineMin;
    const linePadding = Math.max(1, (lineMax - lineMin) * 0.2);
    const lineDomain = useFocusedLineScale
      ? [Math.max(0, Math.floor(lineMin - linePadding)), Math.ceil(lineMax + linePadding)]
      : [0, 'auto'];

    const handleBarClick = (_, index) => {
      const period = chartData[index]?.rawPeriod;
      if (!period) return;
      setMatFilters((prev) => {
        const cur = prev.periodos || [];
        if (cur.length === 1 && cur[0] === period) return { ...prev, periodos: [] };
        return { ...prev, periodos: [period] };
      });
    };

    const fmtAxis = (v) => {
      if (v >= 1000000) return (v / 1000000).toFixed(1) + 'M';
      if (v >= 1000) return (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k';
      return String(v);
    };

    const CustomTooltip = ({ active, payload, label }) => {
      if (!active || !payload || !payload.length || payload[0].value == null) return null;
      const isSelected = hasSelection && selectedPeriods.some((p) => p.replace(/-1$/, '-I').replace(/-2$/, '-II').toUpperCase() === label);
      return (
        <Box sx={{ bgcolor: '#fff', border: `1.5px solid ${isSelected ? '#1d4ed8' : '#dbeafe'}`, borderRadius: 2, p: 1.5, boxShadow: '0 8px 24px -6px rgba(29,78,216,0.22)', minWidth: 160 }}>
          <Typography sx={{ fontSize: 11, color: '#1d4ed8', fontWeight: 800, mb: 0.6 }}>{label}</Typography>
          <Stack direction="row" spacing={0.8} alignItems="center">
            <Box sx={{ width: 10, height: 10, borderRadius: 1, background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)' }} />
            <Typography sx={{ fontSize: 14, color: '#0f172a', fontWeight: 900 }}>{formatNumber(payload[0].value)}</Typography>
          </Stack>
          <Typography sx={{ fontSize: 10, color: '#94a3b8', mt: 0.3 }}>
            {isSelected ? 'seleccionado — clic para quitar filtro' : 'matriculados · clic para filtrar'}
          </Typography>
        </Box>
      );
    };

    const CustomLabel = ({ value, x, y, width, index }) => {
      if (!showLabels || value == null) return null;
      const isSelected = hasSelection && selectedPeriods.includes(chartData[index]?.rawPeriod);
      const isDimmed = hasSelection && !isSelected;
      return (
        <text
          x={x + width / 2}
          y={y - 8}
          textAnchor="middle"
          fill={isDimmed ? '#bfdbfe' : isSelected ? '#1d4ed8' : '#1e40af'}
          fontSize={isSelected ? 15 : 13}
          fontWeight={900}
          stroke="#ffffff"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {formatNumber(value)}
        </text>
      );
    };

    const handleCopyChartData = async () => {
      try {
        if (!matRechartsChartRef.current) {
          enqueueSnackbar('No se encontró el gráfico para copiar', { variant: 'warning' });
          return;
        }
        const copyMsg = matChartViewMode === 'table'
          ? '¡Imagen de la tabla copiada al portapapeles! (Ctrl+V para pegar)'
          : '¡Imagen del gráfico copiada al portapapeles! (Ctrl+V para pegar)';
        await handleCopyChartNode(matRechartsChartRef.current, copyMsg);
      } catch (err) {
        console.error('Error al copiar gráfico:', err);
        enqueueSnackbar('Error al copiar la imagen del gráfico.', { variant: 'error' });
      }
    };

    const handleDownloadChartData = async () => {
      try {
        if (!matRechartsChartRef.current) {
          enqueueSnackbar('No se encontró el gráfico para descargar', { variant: 'warning' });
          return;
        }
        let blob = null;
        try {
          blob = await captureNodeAsPngBlob(matRechartsChartRef.current, 2);
        } catch (_) {
          blob = await captureNodeAsPngBlob(matRechartsChartRef.current, 1);
        }
        if (!blob) {
          enqueueSnackbar('No se pudo generar la imagen del gráfico', { variant: 'error' });
          return;
        }
        downloadPngBlob(blob, `grafico_matriculados_por_periodo_${new Date().toISOString().slice(0, 10)}.png`);
        enqueueSnackbar('¡Imagen del gráfico descargada con éxito! (PNG)', { variant: 'success', autoHideDuration: 3000 });
      } catch (err) {
        console.error('Error al descargar gráfico:', err);
        enqueueSnackbar('Error al descargar la imagen del gráfico.', { variant: 'error' });
      }
    };

    const handleDownloadTableExcel = () => {
      try {
        const { facList, activePeriods } = compactMatTableDataRef.current || {};
        if (!facList?.length || !activePeriods?.length) {
          enqueueSnackbar('No hay datos en la tabla para exportar a Excel', { variant: 'warning' });
          return;
        }
        const exported = exportMatriculadosTableExcel({
          facList,
          activePeriods,
          filters: matFilters
        });
        if (!exported) {
          enqueueSnackbar('No hay datos en la tabla para exportar a Excel', { variant: 'warning' });
          return;
        }
        enqueueSnackbar('¡Tabla de matriculados descargada en Excel (.xlsx)!', { variant: 'success', autoHideDuration: 3500 });
      } catch (err) {
        console.error('Error al exportar tabla de matriculados a Excel:', err);
        enqueueSnackbar('Error al generar el archivo Excel de matriculados.', { variant: 'error' });
      }
    };

    return (
      <Box>
        <Box sx={{ px: 2.2, pb: 0.8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {hasSelection ? (
              <Chip
                size="small"
                label={`Filtro activo: ${selectedPeriods.map((p) => p.replace(/-1$/, '-I').replace(/-2$/, '-II').toUpperCase()).join(', ')}`}
                onDelete={() => setMatFilters((prev) => ({ ...prev, periodos: [] }))}
                sx={{ bgcolor: '#eff6ff', color: '#1d4ed8', fontWeight: 700, fontSize: 11, border: '1px solid #bfdbfe' }}
              />
            ) : null}
            <Typography sx={{ fontSize: 10.5, color: '#94a3b8' }}>
              {matChartViewMode === 'table'
                ? 'Haz clic en una facultad para desplegar sus programas académicos'
                : hasSelection
                  ? 'Haz clic en la barra para deseleccionar'
                  : 'Haz clic en una barra para filtrar el dashboard'}
            </Typography>
          </Box>
          <Stack direction="row" spacing={0.8} alignItems="center">
            <Tooltip title={matChartViewMode === 'table' ? 'Copiar imagen de la tabla (para pegar con Ctrl+V)' : 'Copiar imagen del gráfico (para pegar con Ctrl+V)'}>
              <IconButton
                size="small"
                onClick={handleCopyChartData}
                sx={{
                  bgcolor: '#ffffff',
                  color: '#475569',
                  borderRadius: 1.8,
                  p: 0.6,
                  border: '1px solid #cbd5e1',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  '&:hover': { bgcolor: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe' }
                }}
              >
                <ContentCopyIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title={matChartViewMode === 'table' ? 'Descargar tabla en Excel (.xlsx)' : 'Descargar imagen del gráfico (PNG)'}>
              <IconButton
                size="small"
                onClick={matChartViewMode === 'table' ? handleDownloadTableExcel : handleDownloadChartData}
                sx={matChartViewMode === 'table' ? {
                  bgcolor: '#f0fdf4',
                  color: '#15803d',
                  borderRadius: 1.8,
                  p: 0.6,
                  border: '1px solid #86efac',
                  boxShadow: '0 1px 3px rgba(21,128,61,0.12)',
                  '&:hover': { bgcolor: '#dcfce7', color: '#166534', borderColor: '#4ade80' }
                } : {
                  bgcolor: '#ffffff',
                  color: '#475569',
                  borderRadius: 1.8,
                  p: 0.6,
                  border: '1px solid #cbd5e1',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  '&:hover': { bgcolor: '#eff6ff', color: '#1d4ed8', borderColor: '#bfdbfe' }
                }}
              >
                <FileDownloadIcon sx={{ fontSize: 15 }} />
              </IconButton>
            </Tooltip>
          </Stack>
        </Box>
        <Box ref={matRechartsChartRef} sx={{ width: '100%', overflowX: 'auto', pb: 1, bgcolor: '#ffffff' }}>
          <Box sx={{ width: '100%' }}>
            {matChartViewMode === 'cards' && (() => {
              const dbProgToFacMap = new Map();
              const sourceRows = matriculadosPanelData?.geoData || activeSectionCatalog.rows || [];
              sourceRows.forEach((r) => {
                const rawProg = String(r.programa || '').trim();
                const rawFac = String(r.facultad || getRowFacultyValue(r) || '').trim();
                if (rawProg && rawFac) {
                  const canonProgKey = normalizeProgramKey(rawProg);
                  const canonFacKey = normalizeRawProgramKey(rawFac);
                  if (canonProgKey && canonFacKey && canonFacKey !== 'OTRAS') {
                    dbProgToFacMap.set(canonProgKey, rawFac);
                  }
                }
              });

              const resolveFacForProg = (progName) => {
                const override = getProgramFacultyOverride(progName);
                if (override) return override;
                const canonKey = normalizeProgramKey(progName);
                if (canonKey.includes('PSICOLOG') || canonKey.includes('FISIOTERAPIA')) {
                  return 'Ciencias de la Salud';
                }
                if (dbProgToFacMap.has(canonKey)) {
                  const rawFac = dbProgToFacMap.get(canonKey);
                  if (normalizeRawProgramKey(rawFac) !== 'OTRAS') return rawFac;
                }
                const classified = classifyProgramFaculty(progName);
                if (classified && normalizeRawProgramKey(classified) !== 'OTRAS') return classified;
                return 'CIENCIAS ADMINISTRATIVAS Y CONTABLES';
              };

              const getFacMeta = (facName) => {
                const u = normalizeRawProgramKey(facName);
                if (u.includes('ARQUITECTURA') || u.includes('ARTES')) {
                  return { color: '#0284c7', bgGrad: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)', iconSvg: <ArchitectureIcon sx={{ fontSize: 18, color: '#0284c7' }} /> };
                }
                if (u.includes('ADMINISTRATIVA') || u.includes('CONTABLE') || u.includes('EMPRESA')) {
                  return { color: '#1d4ed8', bgGrad: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', iconSvg: <AccountBalanceIcon sx={{ fontSize: 18, color: '#1d4ed8' }} /> };
                }
                if (u.includes('SOCIAL') || u.includes('HUMANA') || u.includes('DERECHO')) {
                  return { color: '#7c3aed', bgGrad: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)', iconSvg: <GroupsIcon sx={{ fontSize: 18, color: '#7c3aed' }} /> };
                }
                if (u.includes('EDUCACION') || u.includes('LICENCIATURA')) {
                  return { color: '#059669', bgGrad: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)', iconSvg: <MenuBookIcon sx={{ fontSize: 18, color: '#059669' }} /> };
                }
                if (u.includes('SALUD') || u.includes('FISIOTERAPIA') || u.includes('PSICOLOG')) {
                  return { color: '#e11d48', bgGrad: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)', iconSvg: <MonitorHeartIcon sx={{ fontSize: 18, color: '#e11d48' }} /> };
                }
                if (u.includes('INGENIER')) {
                  return { color: '#0891b2', bgGrad: 'linear-gradient(135deg, #ecfeff 0%, #cffafe 100%)', iconSvg: <EngineeringIcon sx={{ fontSize: 18, color: '#0891b2' }} /> };
                }
                return { color: '#64748b', bgGrad: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)', iconSvg: <SchoolIcon sx={{ fontSize: 18, color: '#64748b' }} /> };
              };

              const cacheKeys = Object.keys(matProgramaCache || {});
              const selectedYears = matFilters.anios || [];
              const selectedPeriods = matFilters.periodos || [];
              const selectedProgs = matFilters.programas || [];

              const yearSet = new Set(selectedYears.map((y) => String(y)));
              const periodSet = new Set(selectedPeriods);
              const normProgsSet = new Set(selectedProgs.map((p) => normalizeProgramKey(p)));

              const facMap = new Map();

              if (cacheKeys.length > 0) {
                cacheKeys.forEach((pKey) => {
                  const yrRaw = pKey.split('-')[0];
                  const yearMatch = !selectedYears.length || yearSet.has(yrRaw);
                  const periodMatch = !selectedPeriods.length || periodSet.has(pKey);

                  if (!yearMatch || !periodMatch) return;

                  const progCounts = matProgramaCache[pKey] || {};
                  Object.entries(progCounts).forEach(([progName, count]) => {
                    const canonProgKey = normalizeProgramKey(progName);
                    const progMatch = !selectedProgs.length || normProgsSet.has(canonProgKey);

                    if (!progMatch) return;
                    const val = normalizeNumber(count);
                    if (val <= 0) return;

                    const canonProgLabel = getCanonicalProgramMeta(progName).label || progName.trim();
                    const facRawName = resolveFacForProg(progName);
                    const canonFacKey = normalizeRawProgramKey(facRawName);

                    if (!facMap.has(canonFacKey)) {
                      facMap.set(canonFacKey, { key: canonFacKey, name: facRawName, total: 0, programas: new Map() });
                    }
                    const facObj = facMap.get(canonFacKey);
                    facObj.total += val;

                    if (!facObj.programas.has(canonProgKey)) {
                      facObj.programas.set(canonProgKey, { key: canonProgKey, name: canonProgLabel, total: 0 });
                    }
                    const progObj = facObj.programas.get(canonProgKey);
                    progObj.total += val;
                  });
                });
              }

              const facList = Array.from(facMap.values())
                .map((f) => ({
                  ...f,
                  meta: getFacMeta(f.name),
                  programas: Array.from(f.programas.values()).sort((x, y) => y.total - x.total)
                }))
                .sort((x, y) => y.total - x.total);

              const grandTotal = facList.reduce((acc, f) => acc + f.total, 0) || 1;

              if (facList.length === 0) {
                return (
                  <Box sx={{ py: 5, textAlign: 'center' }}>
                    <Typography sx={{ color: '#94a3b8', fontSize: 13, fontWeight: 500 }}>
                      No hay registros para los filtros seleccionados.
                    </Typography>
                  </Box>
                );
              }

              return (
                <Grid container spacing={1.5} sx={{ p: 1 }}>
                  {facList.map((fac) => {
                    const facShare = ((fac.total / grandTotal) * 100).toFixed(1);
                    const topProgs = fac.programas.slice(0, 3);

                    return (
                      <Grid item xs={12} sm={6} md={4} key={fac.key}>
                        <Paper
                          elevation={0}
                          sx={{
                            p: 1.8,
                            borderRadius: 2.2,
                            border: `1px solid ${fac.meta.color}30`,
                            background: fac.meta.bgGrad,
                            boxShadow: '0 2px 10px rgba(15,23,42,0.04)'
                          }}
                        >
                          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Box
                                sx={{
                                  width: 30,
                                  height: 30,
                                  borderRadius: 1.8,
                                  bgcolor: `${fac.meta.color}1a`,
                                  display: 'grid',
                                  placeItems: 'center',
                                  flexShrink: 0
                                }}
                              >
                                {fac.meta.iconSvg}
                              </Box>
                              <Typography sx={{ fontWeight: 800, color: '#0f172a', fontSize: 12, lineHeight: 1.2 }}>
                                {fac.name.toUpperCase()}
                              </Typography>
                            </Stack>
                            <Chip
                              label={`${facShare}%`}
                              size="small"
                              sx={{ fontWeight: 800, fontSize: 10.5, bgcolor: `${fac.meta.color}1a`, color: fac.meta.color, height: 20 }}
                            />
                          </Stack>

                          <Stack direction="row" alignItems="baseline" spacing={0.8} sx={{ mb: 0.8 }}>
                            <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 22, letterSpacing: -0.5 }}>
                              {formatNumber(fac.total)}
                            </Typography>
                            <Typography sx={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                              estudiantes
                            </Typography>
                          </Stack>

                          <LinearProgress
                            variant="determinate"
                            value={Math.min(100, Number(facShare) * 3)}
                            sx={{
                              height: 4,
                              borderRadius: 2,
                              bgcolor: '#e2e8f0',
                              '& .MuiLinearProgress-bar': { bgcolor: fac.meta.color, borderRadius: 2 },
                              mb: 1.2
                            }}
                          />

                          <Divider sx={{ my: 0.8, borderColor: `${fac.meta.color}20` }} />

                          <Typography sx={{ fontSize: 10, fontWeight: 800, color: '#64748b', mb: 0.5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                            Principales Programas
                          </Typography>
                          <Stack spacing={0.4}>
                            {topProgs.map((prog) => {
                              const progShare = ((prog.total / fac.total) * 100).toFixed(0);
                              return (
                                <Stack key={prog.key} direction="row" justifyContent="space-between" alignItems="center">
                                  <Typography sx={{ fontSize: 11, fontWeight: 600, color: '#334155', maxWidth: '72%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {prog.name}
                                  </Typography>
                                  <Typography sx={{ fontSize: 11, fontWeight: 800, color: '#0f172a' }}>
                                    {formatNumber(prog.total)} <Typography component="span" sx={{ fontSize: 10, color: '#94a3b8', fontWeight: 500 }}>({progShare}%)</Typography>
                                  </Typography>
                                </Stack>
                              );
                            })}
                          </Stack>
                        </Paper>
                      </Grid>
                    );
                  })}
                </Grid>
              );
            })()}

            {matChartViewMode === 'table' && (() => {
              const dbProgToFacMap = new Map();
              const sourceRows = matriculadosPanelData?.geoData || activeSectionCatalog.rows || [];
              sourceRows.forEach((r) => {
                const rawProg = String(r.programa || '').trim();
                const rawFac = String(r.facultad || getRowFacultyValue(r) || '').trim();
                if (rawProg && rawFac) {
                  const canonProgKey = normalizeProgramKey(rawProg);
                  const canonFacKey = normalizeRawProgramKey(rawFac);
                  if (canonProgKey && canonFacKey && canonFacKey !== 'OTRAS') {
                    dbProgToFacMap.set(canonProgKey, rawFac);
                  }
                }
              });

              const resolveFacForProg = (progName) => {
                const override = getProgramFacultyOverride(progName);
                if (override) return override;
                const canonKey = normalizeProgramKey(progName);
                if (canonKey.includes('PSICOLOG') || canonKey.includes('FISIOTERAPIA')) {
                  return 'Ciencias de la Salud';
                }
                if (dbProgToFacMap.has(canonKey)) {
                  const rawFac = dbProgToFacMap.get(canonKey);
                  if (normalizeRawProgramKey(rawFac) !== 'OTRAS') return rawFac;
                }
                const classified = classifyProgramFaculty(progName);
                if (classified && normalizeRawProgramKey(classified) !== 'OTRAS') return classified;
                return 'CIENCIAS ADMINISTRATIVAS Y CONTABLES';
              };

              const getFacMeta = (facName) => {
                const u = normalizeRawProgramKey(facName);
                if (u.includes('ARQUITECTURA') || u.includes('ARTES')) {
                  return { color: '#0284c7', bgGrad: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)', iconSvg: <ArchitectureIcon sx={{ fontSize: 16, color: '#0284c7' }} /> };
                }
                if (u.includes('ADMINISTRATIVA') || u.includes('CONTABLE') || u.includes('EMPRESA')) {
                  return { color: '#1d4ed8', bgGrad: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', iconSvg: <AccountBalanceIcon sx={{ fontSize: 16, color: '#1d4ed8' }} /> };
                }
                if (u.includes('SOCIAL') || u.includes('HUMANA') || u.includes('DERECHO')) {
                  return { color: '#7c3aed', bgGrad: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)', iconSvg: <GroupsIcon sx={{ fontSize: 16, color: '#7c3aed' }} /> };
                }
                if (u.includes('EDUCACION') || u.includes('LICENCIATURA')) {
                  return { color: '#059669', bgGrad: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)', iconSvg: <MenuBookIcon sx={{ fontSize: 16, color: '#059669' }} /> };
                }
                if (u.includes('SALUD') || u.includes('FISIOTERAPIA') || u.includes('PSICOLOG')) {
                  return { color: '#e11d48', bgGrad: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)', iconSvg: <MonitorHeartIcon sx={{ fontSize: 16, color: '#e11d48' }} /> };
                }
                if (u.includes('INGENIER')) {
                  return { color: '#0891b2', bgGrad: 'linear-gradient(135deg, #ecfeff 0%, #cffafe 100%)', iconSvg: <EngineeringIcon sx={{ fontSize: 16, color: '#0891b2' }} /> };
                }
                return { color: '#64748b', bgGrad: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)', iconSvg: <SchoolIcon sx={{ fontSize: 16, color: '#64748b' }} /> };
              };

              const buildCompactMatTableData = () => {
                const cacheKeys = Object.keys(matProgramaCache || {});
                const selectedYears = matFilters.anios || [];
                const selectedPeriods = matFilters.periodos || [];
                const selectedProgs = matFilters.programas || [];

                const yearSet = new Set(selectedYears.map((y) => String(y)));
                const periodSet = new Set(selectedPeriods);
                const normProgsSet = new Set(selectedProgs.map((p) => normalizeProgramKey(p)));

                const allPeriods = [...new Set([
                  ...(matriculadosPeriodosDisponibles || []).map((p) => String(p.label || p)),
                  ...cacheKeys
                ])];
                const activePeriods = allPeriods
                  .filter((p) => (!selectedYears.length || yearSet.has(p.split('-')[0]))
                    && (!selectedPeriods.length || periodSet.has(p)))
                  .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
                const activePeriodSet = new Set(activePeriods);

                const facMap = new Map();

                if (cacheKeys.length > 0) {
                  cacheKeys.forEach((pKey) => {
                    if (!activePeriodSet.has(pKey)) return;

                    const progCounts = matProgramaCache[pKey] || {};
                    Object.entries(progCounts).forEach(([progName, count]) => {
                      const canonProgKey = normalizeProgramKey(progName);
                      const progMatch = !selectedProgs.length || normProgsSet.has(canonProgKey);

                      if (!progMatch) return;
                      const val = normalizeNumber(count);
                      if (val < 1) return;

                      const canonProgLabel = getCanonicalProgramMeta(progName).label || progName.trim();
                      const facRawName = resolveFacForProg(progName);
                      const canonFacKey = normalizeRawProgramKey(facRawName);

                      if (!facMap.has(canonFacKey)) {
                        facMap.set(canonFacKey, { key: canonFacKey, name: facRawName, total: 0, periodTotals: {}, programas: new Map() });
                      }
                      const facObj = facMap.get(canonFacKey);
                      facObj.total += val;
                      facObj.periodTotals[pKey] = (facObj.periodTotals[pKey] || 0) + val;

                      if (!facObj.programas.has(canonProgKey)) {
                        facObj.programas.set(canonProgKey, { key: canonProgKey, name: canonProgLabel, total: 0, periodTotals: {} });
                      }
                      const progObj = facObj.programas.get(canonProgKey);
                      progObj.total += val;
                      progObj.periodTotals[pKey] = (progObj.periodTotals[pKey] || 0) + val;
                    });
                  });
                }

                const facList = Array.from(facMap.values())
                  .map((f) => ({
                    ...f,
                    meta: getFacMeta(f.name),
                    programas: Array.from(f.programas.values()).sort((x, y) => y.total - x.total)
                  }))
                  .sort((x, y) => y.total - x.total);

                const periodsWithData = activePeriods.filter((period) =>
                  facList.some((faculty) => faculty.periodTotals[period] >= 1)
                );
                return { facList, activePeriods: periodsWithData };
              };

              const { facList, activePeriods } = buildCompactMatTableData();
              compactMatTableDataRef.current = { facList, activePeriods };
              const rawGrandTotal = facList.reduce((acc, f) => acc + f.total, 0);
              const grandTotal = rawGrandTotal || 1;
              const totalProgramsCount = facList.reduce((acc, f) => acc + f.programas.length, 0);
              const periodGrandTotals = activePeriods.reduce((acc, p) => {
                acc[p] = facList.reduce((sum, f) => sum + (f.periodTotals[p] || 0), 0);
                return acc;
              }, {});

              if (facList.length === 0) {
                return (
                  <Box sx={{ py: 5, textAlign: 'center' }}>
                    <Typography sx={{ color: '#94a3b8', fontSize: 13, fontWeight: 500 }}>
                      No hay registros para los filtros seleccionados.
                    </Typography>
                  </Box>
                );
              }

              const toggleCompactFac = (facName) => {
                setExpandedCompactFacs((prev) => {
                  const next = new Set(prev);
                  next.has(facName) ? next.delete(facName) : next.add(facName);
                  return next;
                });
              };

              const allExpanded = facList.length > 0 && facList.every((f) => expandedCompactFacs.has(f.name));
              const handleToggleExpandAll = () => {
                setExpandedCompactFacs(allExpanded ? new Set() : new Set(facList.map((f) => f.name)));
              };

              return (
                <Box>
                  <Box sx={{ px: 1.5, pt: 0.4, pb: 0.7, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                    <Stack direction="row" spacing={0.7} alignItems="center" flexWrap="wrap" useFlexGap>
                      <Chip
                        size="small"
                        label={`${facList.length} facultades`}
                        sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: '#eff6ff', color: '#1e3a8a', border: '1px solid #bfdbfe' }}
                      />
                      <Chip
                        size="small"
                        label={`${totalProgramsCount} programas`}
                        sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1' }}
                      />
                      <Chip
                        size="small"
                        label={`${activePeriods.length} períodos`}
                        sx={{ height: 22, fontSize: 11, fontWeight: 700, bgcolor: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1' }}
                      />
                      <Chip
                        size="small"
                        label={`Total: ${formatNumber(rawGrandTotal)}`}
                        sx={{ height: 22, fontSize: 11, fontWeight: 850, bgcolor: '#0f2f57', color: '#ffffff' }}
                      />
                    </Stack>
                    <Button
                      data-copy-exclude="true"
                      size="small"
                      variant="outlined"
                      onClick={handleToggleExpandAll}
                      endIcon={(
                        <ExpandMoreIcon
                          sx={{
                            fontSize: 16,
                            transition: 'transform 0.2s',
                            transform: allExpanded ? 'rotate(180deg)' : 'rotate(0deg)'
                          }}
                        />
                      )}
                      sx={{
                        height: 26,
                        px: 1.2,
                        borderRadius: 1.5,
                        textTransform: 'none',
                        fontSize: 11,
                        fontWeight: 750,
                        color: '#153e69',
                        borderColor: '#cbd5e1',
                        bgcolor: '#ffffff',
                        '&:hover': { bgcolor: '#eff6ff', borderColor: '#93c5fd' }
                      }}
                    >
                      {allExpanded ? 'Contraer todo' : 'Expandir todo'}
                    </Button>
                  </Box>
                  <Box
                    sx={{
                      mx: 1,
                      my: 0.5,
                      maxHeight: 450,
                      overflow: 'auto',
                      border: '1px solid #cbd5e1',
                      borderRadius: 2,
                      boxShadow: '0 2px 10px rgba(15, 47, 87, 0.07)',
                      '--mat-label-width': { xs: '240px', md: '360px' }
                    }}
                  >
                    <Table size="small" stickyHeader sx={{
                      tableLayout: 'fixed',
                      borderCollapse: 'separate',
                      borderSpacing: 0,
                      width: `calc(var(--mat-label-width) + ${activePeriods.length * 86 + 230}px)`,
                      minWidth: '100%',
                      '& th, & td': { px: 1, fontVariantNumeric: 'tabular-nums' },
                      '& thead th': {
                        whiteSpace: 'nowrap',
                        bgcolor: '#153e69',
                        color: '#ffffff',
                        fontWeight: 850,
                        fontSize: 11.5,
                        letterSpacing: '0.03em',
                        py: 1.15,
                        borderBottom: '2px solid #2563eb',
                        borderRight: '1px solid rgba(255,255,255,0.12)'
                      },
                      '& thead th:first-of-type': {
                        position: 'sticky',
                        left: 0,
                        zIndex: 4,
                        bgcolor: '#0f2f57',
                        color: '#ffffff',
                        whiteSpace: 'normal',
                        borderRight: '1px solid rgba(255,255,255,0.22)',
                        boxShadow: '3px 0 6px rgba(15, 47, 87, 0.25)'
                      },
                      '& tbody td:first-of-type': {
                        position: 'sticky',
                        left: 0,
                        zIndex: 1,
                        bgcolor: 'inherit',
                        boxShadow: '2px 0 4px rgba(15, 23, 42, 0.06)'
                      }
                    }}>
                      <colgroup>
                        <col style={{ width: 'var(--mat-label-width)' }} />
                        {activePeriods.map((p) => <col key={p} style={{ width: 86 }} />)}
                        <col style={{ width: 100 }} />
                        <col style={{ width: 130 }} />
                      </colgroup>
                      <TableHead>
                        <TableRow>
                          <TableCell>FACULTAD / PROGRAMA ACADÉMICO</TableCell>
                          {activePeriods.map((p) => (
                            <TableCell key={p} align="right">
                              {p.replace(/-1$/, '-I').replace(/-2$/, '-II')}
                            </TableCell>
                          ))}
                          <TableCell
                            align="right"
                            sx={{
                              '&&': {
                                bgcolor: '#0f2f57',
                                color: '#ffffff',
                                borderLeft: '1px solid rgba(255,255,255,0.22)',
                                borderBottom: '2px solid #38bdf8'
                              }
                            }}
                          >
                            TOTAL
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{
                              '&&': {
                                bgcolor: '#0f2f57',
                                color: '#bae6fd',
                                borderBottom: '2px solid #38bdf8',
                                borderRight: 'none'
                              }
                            }}
                          >
                            % PARTICIPACIÓN
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {facList.map((fac) => {
                          const facShare = ((fac.total / grandTotal) * 100).toFixed(1);
                          const isExpanded = expandedCompactFacs.has(fac.name);
                          return (
                            <React.Fragment key={fac.name}>
                              <TableRow
                                onClick={() => toggleCompactFac(fac.name)}
                                sx={{
                                  cursor: 'pointer',
                                  bgcolor: isExpanded ? '#f0f7ff' : '#ffffff',
                                  '& td': { borderBottom: '1px solid #e2e8f0' },
                                  '&:hover': { bgcolor: '#eff6ff' }
                                }}
                              >
                                <TableCell
                                  sx={{
                                    '&&': {
                                      py: 0.9,
                                      borderLeft: `4px solid ${fac.meta.color}`
                                    }
                                  }}
                                >
                                  <Stack direction="row" spacing={0.75} alignItems="center">
                                    <ExpandMoreIcon
                                      sx={{
                                        fontSize: 16,
                                        flexShrink: 0,
                                        color: '#64748b',
                                        transition: 'transform 0.2s',
                                        transform: isExpanded ? 'rotate(0deg)' : 'rotate(-90deg)'
                                      }}
                                    />
                                    <Box
                                      sx={{
                                        width: 24,
                                        height: 24,
                                        borderRadius: 1.5,
                                        bgcolor: `${fac.meta.color}14`,
                                        display: 'grid',
                                        placeItems: 'center',
                                        flexShrink: 0
                                      }}
                                    >
                                      {fac.meta.iconSvg}
                                    </Box>
                                    <Typography sx={{ fontWeight: 800, color: '#0f172a', fontSize: 12, minWidth: 0, overflowWrap: 'anywhere', lineHeight: 1.3 }}>
                                      {fac.name.toUpperCase()}
                                    </Typography>
                                    <Chip
                                      label={`${fac.programas.length} prog.`}
                                      size="small"
                                      sx={{ height: 18, flexShrink: 0, fontSize: 10, fontWeight: 700, bgcolor: '#e2e8f0', color: '#475569' }}
                                    />
                                  </Stack>
                                </TableCell>
                                {activePeriods.map((p) => (
                                  <TableCell key={p} align="right" sx={{ fontWeight: 800, color: fac.periodTotals[p] ? '#1d4ed8' : '#94a3b8', fontSize: 12, py: 0.9 }}>
                                    {fac.periodTotals[p] ? formatNumber(fac.periodTotals[p]) : '—'}
                                  </TableCell>
                                ))}
                                <TableCell align="right" sx={{ fontWeight: 900, color: '#0f172a', fontSize: 12.5, py: 0.9, bgcolor: isExpanded ? '#e0efff' : '#f8fafc' }}>
                                  {formatNumber(fac.total)}
                                </TableCell>
                                <TableCell align="right" sx={{ fontWeight: 800, color: fac.meta.color, fontSize: 11.5, py: 0.9 }}>
                                  {facShare}%
                                </TableCell>
                              </TableRow>

                              {isExpanded &&
                                fac.programas.map((prog) => {
                                  const progShare = ((prog.total / fac.total) * 100).toFixed(1);
                                  return (
                                    <TableRow
                                      key={prog.name}
                                      sx={{
                                        bgcolor: '#fafbff',
                                        '& td': { borderBottom: '1px dashed #e2e8f0' },
                                        '&:hover': { bgcolor: '#eff6ff' }
                                      }}
                                    >
                                      <TableCell sx={{ '&&': { pl: 4, py: 0.65, borderLeft: `4px solid ${fac.meta.color}45` } }}>
                                        <Typography sx={{ fontWeight: 600, color: '#334155', fontSize: 11.5, overflowWrap: 'anywhere', lineHeight: 1.35 }}>
                                          {prog.name}
                                        </Typography>
                                      </TableCell>
                                      {activePeriods.map((p) => (
                                        <TableCell key={p} align="right" sx={{ fontWeight: 600, color: prog.periodTotals[p] ? '#475569' : '#94a3b8', fontSize: 11.5, py: 0.65 }}>
                                          {prog.periodTotals[p] ? formatNumber(prog.periodTotals[p]) : '—'}
                                        </TableCell>
                                      ))}
                                      <TableCell align="right" sx={{ fontWeight: 800, color: '#0f172a', fontSize: 12, py: 0.65, bgcolor: '#f1f5f9' }}>
                                        {formatNumber(prog.total)}
                                      </TableCell>
                                      <TableCell align="right" sx={{ fontWeight: 700, color: '#64748b', fontSize: 11, py: 0.65 }}>
                                        {progShare}%
                                      </TableCell>
                                    </TableRow>
                                  );
                                })}
                            </React.Fragment>
                          );
                        })}
                        <TableRow
                          sx={{
                            bgcolor: '#e0f2fe',
                            '& td': {
                              position: 'sticky',
                              bottom: 0,
                              zIndex: 2,
                              bgcolor: '#e0f2fe',
                              borderTop: '2px solid #153e69',
                              borderBottom: 'none',
                              py: 1.05
                            }
                          }}
                        >
                          <TableCell
                            sx={{
                              '&&': {
                                position: 'sticky',
                                left: 0,
                                bottom: 0,
                                zIndex: 3,
                                bgcolor: '#dbeafe',
                                borderLeft: '4px solid #0f2f57',
                                borderTop: '2px solid #153e69',
                                borderBottom: 'none',
                                py: 1.05,
                                fontWeight: 900,
                                fontSize: 12,
                                color: '#0f2f57',
                                boxShadow: '2px 0 4px rgba(15, 23, 42, 0.08)'
                              }
                            }}
                          >
                            TOTAL GENERAL
                          </TableCell>
                          {activePeriods.map((p) => (
                            <TableCell key={p} align="right" sx={{ fontWeight: 900, fontSize: 12, color: '#153e69' }}>
                              {periodGrandTotals[p] ? formatNumber(periodGrandTotals[p]) : '—'}
                            </TableCell>
                          ))}
                          <TableCell
                            align="right"
                            sx={{
                              '&&': {
                                bgcolor: '#dbeafe',
                                fontWeight: 950,
                                fontSize: 12.5,
                                color: '#0f2f57'
                              }
                            }}
                          >
                            {formatNumber(rawGrandTotal)}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 900, fontSize: 12, color: '#0f2f57' }}>
                            100.0%
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </Box>
                </Box>
              );
            })()}

            {(matChartViewMode === 'line' || matChartViewMode === 'bar') && lineValues.length === 0 && (
              <Typography sx={{ py: 5, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
                No hay registros para los filtros seleccionados.
              </Typography>
            )}
            {matChartViewMode === 'line' && lineValues.length > 0 && (
              <Box sx={{ width: '100%', minWidth: Math.max(960, chartData.length * 58), mx: 'auto' }}>
                {useFocusedLineScale && (
                  <Typography sx={{ px: 1, mb: 0.5, fontSize: 12, color: '#475569' }}>
                    Escala ampliada para ver las variaciones · Eje vertical: {formatNumber(lineDomain[0])} a {formatNumber(lineDomain[1])} estudiantes
                  </Typography>
                )}
                <Box sx={{ height: 360 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 36, right: 18, left: 0, bottom: 4 }} onClick={(e) => e && e.activeTooltipIndex != null && handleBarClick(null, e.activeTooltipIndex)}>
                      <defs>
                        <linearGradient id="matAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2563eb" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                      <XAxis dataKey="periodo" scale="band" tick={false} axisLine={{ stroke: '#cbd5e1' }} height={10} padding={{ left: 0, right: 0 }} />
                      <YAxis
                        domain={lineDomain}
                        allowDecimals={false}
                        tick={{ fontSize: 14, fill: '#475569', fontWeight: 800 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={useFocusedLineScale ? formatNumber : fmtAxis}
                        width={54}
                      />
                      <RechartsTooltip content={<CustomTooltip />} />
                      <Area
                        type="linear"
                        dataKey="value"
                        connectNulls={false}
                        stroke="#1d4ed8"
                        strokeWidth={3.5}
                        fill="url(#matAreaGrad)"
                        dot={{ r: 4.5, fill: '#1d4ed8', stroke: '#ffffff', strokeWidth: 2 }}
                        activeDot={{ r: 8, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 3 }}
                      >
                        <LabelList dataKey="value" position="top" content={<CustomLabel />} />
                      </Area>
                    </AreaChart>
                  </ResponsiveContainer>
                </Box>
                {renderPeriodAxis(chartData, 58, { left: 54, right: 18 }, (p) => {
                  setMatFilters((prev) => {
                    const cur = prev.periodos || [];
                    if (cur.length === 1 && cur[0] === p) return { ...prev, periodos: [] };
                    return { ...prev, periodos: [p] };
                  });
                })}
              </Box>
            )}

            {matChartViewMode === 'bar' && lineValues.length > 0 && (
              <Box sx={{ width: '100%', minWidth: Math.max(960, chartData.length * 58), mx: 'auto' }}>
                <Box sx={{ height: { xs: 330, md: 380 } }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: showLabels ? 32 : 18, right: 18, bottom: 4, left: 0 }} barCategoryGap="18%">
                      <defs>
                        <linearGradient id="matBarGrad2" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3b82f6" stopOpacity={1} />
                          <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.92} />
                        </linearGradient>
                        <linearGradient id="matBarGradSel" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#60a5fa" stopOpacity={1} />
                          <stop offset="100%" stopColor="#2563eb" stopOpacity={1} />
                        </linearGradient>
                        <filter id="matBarGlow" x="-20%" y="-20%" width="140%" height="140%">
                          <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#3b82f6" floodOpacity="0.5" />
                        </filter>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                      <XAxis dataKey="periodo" tick={false} axisLine={{ stroke: '#cbd5e1' }} height={10} padding={{ left: 0, right: 0 }} />
                      <YAxis tick={{ fontSize: 14, fill: '#475569', fontWeight: 800 }} axisLine={false} tickLine={false} tickFormatter={fmtAxis} width={54} />
                      <RechartsTooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(29,78,216,0.05)' }} />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={54} cursor="pointer" onClick={handleBarClick} isAnimationActive={false}>
                        {chartData.map((entry, index) => {
                          const isSelected = selectedPeriods.includes(entry.rawPeriod);
                          const isDimmed = hasSelection && !isSelected;
                          return (
                            <Cell
                              key={`cell-${index}`}
                              fill="url(#matBarGrad2)"
                              opacity={isDimmed ? 0.28 : 1}
                              stroke={isSelected ? '#1e40af' : 'none'}
                              strokeWidth={isSelected ? 2 : 0}
                              style={isSelected ? { filter: 'url(#matBarGlow)' } : {}}
                            />
                          );
                        })}
                        <LabelList dataKey="value" position="top" content={<CustomLabel />} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
                {renderPeriodAxis(chartData, 58, { left: 54, right: 18 }, (p) => {
                  setMatFilters((prev) => {
                    const cur = prev.periodos || [];
                    if (cur.length === 1 && cur[0] === p) return { ...prev, periodos: [] };
                    return { ...prev, periodos: [p] };
                  });
                })}
              </Box>
            )}
          </Box>
        </Box>
      </Box>
    );
  };
  const renderFlujoOnlyDashboard = () => {
    const kpis = [
      { label: 'Inscritos', value: flujoDashboardMetrics.inscritos, color: INSCRITOS_BAR_BLUE, sub: 'Demanda registrada', icon: BarChartIcon },
      { label: 'Admitidos', value: flujoDashboardMetrics.admitidos, color: '#dc2626', sub: `${flujoDashboardMetrics.selectividad.toFixed(1)}% selectividad`, icon: InsightsIcon },
      { label: 'Primer Curso', value: flujoDashboardMetrics.primerCurso, color: '#475569', sub: `${flujoDashboardMetrics.absorcion.toFixed(1)}% absorcion`, icon: AutoGraphIcon }
    ];

    const dynamicFlujoAniosOptions = (() => {
      const facetRows = getFacetFilteredRows({
        rows: sectionCatalogs.flujo?.rows || [],
        filters: activeStatsFilters,
        excludeKey: 'anios',
        programasDisponibles,
        facultadesDisponibles,
        aniosDisponibles,
        periodosDisponibles
      });
      const validYears = new Set(facetRows.map((r) => String(Number(r.anio) || '')));
      const catalogYears = (aniosDisponibles || []).map((x) => String(x));
      const res = catalogYears.filter((y) => validYears.has(y));
      return res.length > 0 ? res : catalogYears;
    })();

    const dynamicFlujoPeriodosOptions = (() => {
      const facetRows = getFacetFilteredRows({
        rows: sectionCatalogs.flujo?.rows || [],
        filters: activeStatsFilters,
        excludeKey: 'periodos',
        programasDisponibles,
        facultadesDisponibles,
        aniosDisponibles,
        periodosDisponibles
      });
      const validPeriods = new Set(facetRows.map((r) => getRowPeriodMeta(r).periodLabel));
      const catalogPeriods = (periodosDisponibles || []).map((p) => p.label || p);
      const res = catalogPeriods.filter((p) => validPeriods.has(p));
      return res.length > 0 ? res : catalogPeriods;
    })();

    const dynamicFlujoProgramasOptions = (() => {
      const facetRows = getFacetFilteredRows({
        rows: sectionCatalogs.flujo?.rows || [],
        filters: activeStatsFilters,
        excludeKey: 'programas',
        programasDisponibles,
        facultadesDisponibles,
        aniosDisponibles,
        periodosDisponibles
      });
      const validProgs = new Set(facetRows.map((r) => normalizeProgramKey(r.programa)));
      const res = (programasDisponibles || []).filter((p) => validProgs.has(normalizeProgramKey(p)));
      return res.length > 0 ? res : programasDisponibles;
    })();

    const latest = flujoDashboardMetrics.latest || {};
    const latestSelectividad = normalizeNumber(latest.inscritos) > 0 ? (normalizeNumber(latest.admitidos) / normalizeNumber(latest.inscritos)) * 100 : 0;
    const latestAbsorcion = normalizeNumber(latest.admitidos) > 0 ? (normalizeNumber(latest.primerCurso) / normalizeNumber(latest.admitidos)) * 100 : 0;
    const fmtAxis = (value) => {
      const numeric = normalizeNumber(value);
      if (numeric >= 1000000) return `${(numeric / 1000000).toFixed(1)}M`;
      if (numeric >= 1000) return `${(numeric / 1000).toFixed(0)}k`;
      return String(numeric);
    };
    const variableCharts = [
      { key: 'inscritos', title: 'Inscritos por periodo', color: INSCRITOS_BAR_BLUE },
      { key: 'admitidos', title: 'Admitidos por periodo', color: '#dc2626' },
      { key: 'primerCurso', title: 'Primer Curso por periodo', color: '#64748b' }
    ];
    const rateTrendData = flujoDashboardChartData.map((row) => ({
      periodo: row.periodo,
      year: row.year,
      semester: row.semester,
      selectividad: normalizeNumber(row.inscritos) > 0 ? Number(((normalizeNumber(row.admitidos) / normalizeNumber(row.inscritos)) * 100).toFixed(1)) : 0,
      absorcion: normalizeNumber(row.admitidos) > 0 ? Number(((normalizeNumber(row.primerCurso) / normalizeNumber(row.admitidos)) * 100).toFixed(1)) : 0
    }));
    const flujoDesignChartData = flujoDashboardChartData.map((row) => ({
      periodo: `${row.year}-${row.semester === 'II' ? '2' : '1'}`,
      inscritos_nacional: normalizeNumber(row.inscritos),
      admitidos_nacional: normalizeNumber(row.admitidos),
      primer_curso_nacional: normalizeNumber(row.primerCurso)
    }));
    const renderRateValueLabel = (color, verticalOffset) => ({ x, y, value }) => {
      if (value === null || value === undefined) return null;
      return (
        <text
          x={x}
          y={y + verticalOffset}
          textAnchor="middle"
          dominantBaseline="middle"
          style={{
            fontSize: 10,
            fontWeight: 900,
            fill: color,
            stroke: '#ffffff',
            strokeWidth: 3,
            paintOrder: 'stroke',
            strokeLinejoin: 'round'
          }}
        >
          {`${Number(value || 0).toFixed(1)}%`}
        </text>
      );
    };

    const flujoCatalog = sectionCatalogs.flujo || { rows: [], programas: [], facultades: [], anios: [], periodos: [] };
    const flujoActiveFilters = statsFiltersBySection.flujo || initialStatsFilters;
    const flujoSelectedPrograms = (flujoActiveFilters.programas || []).filter((p) => p && p !== '__NONE__');
    const flujoIsInstitutional = flujoSelectedPrograms.length === 0
      || (flujoCatalog.programas.length > 0 && flujoSelectedPrograms.length >= flujoCatalog.programas.length);
    const flujoScopeBadgeLabel = flujoIsInstitutional
      ? 'Institucional'
      : (flujoSelectedPrograms.length === 1 ? flujoSelectedPrograms[0] : `${flujoSelectedPrograms.length} programas`);

    const handleExportFlujoExcel = () => {
      try {
        if (!flujoDashboardChartData.length) {
          enqueueSnackbar('No hay datos disponibles para exportar a Excel', { variant: 'warning' });
          return;
        }
        const programMap = new Map();
        const detailMap = new Map();

        (flujoDashboardRows || [])
          .filter((row) => ['Inscritos', 'Admitidos', 'Primer Curso'].includes(row.subcategoria))
          .forEach((row) => {
            const rawProgram = String(row.programa || '').replace(/\s+/g, ' ').trim();
            const progKey = normalizeProgramKey(rawProgram) || 'SIN_PROGRAMA';
            const rawFaculty = String(getRowFacultyValue(row) || '').replace(/\s+/g, ' ').trim();
            const resolvedFaculty = getProgramFacultyOverride(rawProgram)
              || (rawFaculty && normalizeRawProgramKey(rawFaculty) !== 'OTRAS' ? rawFaculty : classifyProgramFaculty(rawProgram));
            const nivel = isPostgradoProgram(rawProgram) ? 'Posgrado' : 'Pregrado';
            const value = normalizeNumber(row.valor);
            const { anio, periodOrder, periodLabel } = getRowPeriodMeta(row);

            const currentProg = programMap.get(progKey) || {
              programa: rawProgram || 'Sin programa',
              facultad: resolvedFaculty || 'Otras',
              nivel,
              inscritos: 0,
              admitidos: 0,
              primerCurso: 0
            };
            currentProg.programa = selectPreferredProgramLabel(currentProg.programa, rawProgram || 'Sin programa');
            if (!currentProg.facultad || normalizeRawProgramKey(currentProg.facultad) === 'OTRAS') {
              currentProg.facultad = resolvedFaculty || 'Otras';
            }
            if (row.subcategoria === 'Inscritos') currentProg.inscritos += value;
            if (row.subcategoria === 'Admitidos') currentProg.admitidos += value;
            if (row.subcategoria === 'Primer Curso') currentProg.primerCurso += value;
            programMap.set(progKey, currentProg);

            const detailKey = `${progKey}::${periodLabel}`;
            const currentDetail = detailMap.get(detailKey) || {
              programa: currentProg.programa,
              facultad: currentProg.facultad,
              nivel,
              anio,
              periodo: periodLabel,
              periodOrder,
              inscritos: 0,
              admitidos: 0,
              primerCurso: 0
            };
            currentDetail.programa = currentProg.programa;
            if (row.subcategoria === 'Inscritos') currentDetail.inscritos += value;
            if (row.subcategoria === 'Admitidos') currentDetail.admitidos += value;
            if (row.subcategoria === 'Primer Curso') currentDetail.primerCurso += value;
            detailMap.set(detailKey, currentDetail);
          });

        const programSummaries = Array.from(programMap.values());
        const detailRows = Array.from(detailMap.values());

        const exported = exportFlujoIngresoExcel({
          periodRows: flujoDashboardChartData,
          programSummaries,
          detailRows,
          filters: flujoActiveFilters,
          catalogCounts: {
            anios: flujoCatalog.anios.length,
            periodos: flujoCatalog.periodos.length,
            programas: flujoCatalog.programas.length
          }
        });

        if (!exported) {
          enqueueSnackbar('No hay datos disponibles para exportar a Excel', { variant: 'warning' });
          return;
        }

        const successMessage = exported.scope === 'programa'
          ? `¡Reporte en Excel del programa ${flujoSelectedPrograms[0]} descargado!`
          : exported.scope === 'programas'
            ? `¡Reporte en Excel de ${flujoSelectedPrograms.length} programas descargado!`
            : '¡Reporte institucional en Excel descargado!';
        enqueueSnackbar(successMessage, { variant: 'success', autoHideDuration: 3500 });
      } catch (err) {
        console.error('Error al exportar ingreso académico a Excel:', err);
        enqueueSnackbar('Error al generar el archivo Excel.', { variant: 'error' });
      }
    };

    return (
      <Box sx={{ width: '100%' }}>
        <Stack spacing={1.25}>
          <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
            <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={() => setPoblacionalPanel('hub')}>
              Volver a dashboards Poblacional
            </Button>
          </Box>

          <Paper
            elevation={0}
            sx={{
              p: { xs: 1.8, md: 2.4 },
              borderRadius: 3,
              border: '1px solid #cfe0f9',
              color: '#ffffff',
              overflow: 'hidden',
              position: 'relative',
              background: 'linear-gradient(135deg, #0f2f57 0%, #1d4ed8 68%, #2563eb 100%)',
              '&:after': {
                content: '""',
                position: 'absolute',
                top: -70,
                right: -44,
                width: 210,
                height: 210,
                borderRadius: '50%',
                background: 'rgba(255,255,255,.11)'
              }
            }}
          >
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }}>
              <Box sx={{ position: 'relative', zIndex: 1 }}>
                <Stack direction="row" spacing={1.1} alignItems="center" sx={{ mb: 0.7 }}>
                  <Box sx={{ width: 38, height: 38, borderRadius: 2, bgcolor: 'rgba(255,255,255,.15)', display: 'grid', placeItems: 'center' }}>
                    <BarChartIcon sx={{ color: '#ffffff', fontSize: 22 }} />
                  </Box>
                  <Typography sx={{ fontWeight: 950, color: '#ffffff', fontSize: { xs: 22, md: 29 }, lineHeight: 1.05 }}>
                  Inscritos, Admitidos y Primer Curso
                  </Typography>
                </Stack>
                <Typography sx={{ color: 'rgba(255,255,255,.86)', fontSize: 13.5 }}>
                  Dashboard estadistico individualizado para seguimiento de ingreso academico.
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ position: 'relative', zIndex: 1 }}>
                <Chip size="small" label={`${flujoDashboardChartData.length} periodos`} sx={{ bgcolor: 'rgba(255,255,255,.18)', color: '#ffffff', fontWeight: 900, border: '1px solid rgba(255,255,255,.25)' }} />
                <Chip size="small" label={`${programasDisponibles.length} programas`} sx={{ bgcolor: 'rgba(255,255,255,.12)', color: '#ffffff', fontWeight: 900, border: '1px solid rgba(255,255,255,.22)' }} />
              </Stack>
            </Stack>
          </Paper>

          <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 1.8 }, border: '1px solid #e2e8f0', borderRadius: 2.5, bgcolor: '#ffffff', width: '100%', boxSizing: 'border-box' }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: '1fr 1fr',
                  md: '1.2fr 1.5fr 2.8fr auto'
                },
                gap: 1.5,
                alignItems: 'center',
                width: '100%'
              }}
            >
              <DocFilterPanel
                label="AÑO"
                placeholder="Buscar año..."
                options={dynamicFlujoAniosOptions}
                value={activeStatsFilters.anios}
                onChange={(nextValues) => handleMultiFilterChange('anios', nextValues)}
              />
              <DocFilterPanel
                label="PERÍODO ACADÉMICO"
                placeholder="Buscar período..."
                options={dynamicFlujoPeriodosOptions}
                value={activeStatsFilters.periodos}
                onChange={(nextValues) => handleMultiFilterChange('periodos', nextValues)}
              />
              <DocFilterPanel
                label="PROGRAMA ACADÉMICO"
                placeholder="Buscar programa..."
                options={dynamicFlujoProgramasOptions}
                value={activeStatsFilters.programas}
                onChange={(nextValues) => handleMultiFilterChange('programas', nextValues)}
              />
              <Button
                size="small"
                variant="outlined"
                onClick={resetActiveStatsFilters}
                sx={{
                  borderColor: '#cbd5e1',
                  color: '#475569',
                  fontWeight: 700,
                  fontSize: 13,
                  textTransform: 'none',
                  borderRadius: '10px',
                  px: 2.5,
                  height: 52,
                  width: { xs: '100%', md: 'auto' },
                  whiteSpace: 'nowrap',
                  bgcolor: '#ffffff',
                  '&:hover': { borderColor: '#2563eb', color: '#2563eb', bgcolor: '#eff6ff' }
                }}
              >
                Restablecer
              </Button>
            </Box>
          </Paper>

          {isSeriesInitialLoad ? (
            <Typography sx={{ py: 4, textAlign: 'center', color: '#334155' }}>Cargando dashboard...</Typography>
          ) : flujoDashboardChartData.length === 0 ? (
            <Typography sx={{ py: 4, textAlign: 'center', color: '#334155' }}>No hay datos para los filtros seleccionados.</Typography>
          ) : (
            <>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' }, gap: 1.4 }}>
                {kpis.map((item) => (
                  <Paper key={item.label} elevation={0} sx={{ p: 1.8, borderRadius: 2.5, border: '1px solid #dbe6f5', bgcolor: '#fff' }}>
                    <Stack direction="row" spacing={1.2} alignItems="center" justifyContent="space-between">
                      <Stack direction="row" spacing={1.2} alignItems="center" sx={{ minWidth: 0 }}>
                        <Box sx={{ width: 42, height: 42, borderRadius: 2, bgcolor: `${item.color}14`, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                          <item.icon sx={{ color: item.color, fontSize: 22 }} />
                        </Box>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ color: '#64748b', fontWeight: 800, fontSize: 12, textTransform: 'uppercase' }}>{item.label}</Typography>
                          <Typography sx={{ color: '#0f172a', fontWeight: 950, fontSize: { xs: 26, md: 32 }, lineHeight: 1.1 }}>{formatNumber(item.value)}</Typography>
                          <Typography sx={{ color: '#475569', fontSize: 12.5, mt: 0.3 }}>{item.sub}</Typography>
                        </Box>
                      </Stack>
                      <Box sx={{ width: 12, height: 58, borderRadius: 999, bgcolor: item.color }} />
                    </Stack>
                  </Paper>
                ))}
              </Box>

              <Box>
                <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="flex-end" spacing={0.8} sx={{ mb: 1 }} data-copy-exclude="true">
                  <Tooltip
                    title={
                      flujoIsInstitutional
                        ? 'Exportar reporte institucional consolidado a Excel (.xlsx)'
                        : flujoSelectedPrograms.length === 1
                          ? `Exportar reporte en Excel (.xlsx) de ${flujoSelectedPrograms[0]}`
                          : `Exportar reporte en Excel (.xlsx) de ${flujoSelectedPrograms.length} programas`
                    }
                  >
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<TableChartRoundedIcon />}
                      onClick={handleExportFlujoExcel}
                      sx={{
                        height: 46,
                        borderRadius: 1.6,
                        fontWeight: 800,
                        textTransform: 'none',
                        letterSpacing: 0,
                        px: 1.6,
                        bgcolor: '#ecfdf5',
                        color: '#166534',
                        borderColor: '#86efac',
                        '&:hover': {
                          bgcolor: '#dcfce7',
                          borderColor: '#4ade80',
                          color: '#14532d'
                        }
                      }}
                    >
                      Exportar Excel
                    </Button>
                  </Tooltip>
                  <Button size="small" variant="outlined" startIcon={<DownloadIconSmall />} onClick={handleDownloadPoblacionalChart} sx={GI_OUTLINE_ACTION_BTN_SX}>Descargar</Button>
                  <Button size="small" variant="outlined" startIcon={<ContentCopyIcon />} onClick={handleCopyPoblacionalChart} sx={GI_OUTLINE_ACTION_BTN_SX}>Copiar gráfico</Button>
                </Stack>
                <Box
                  ref={(node) => {
                    poblacionalChartRef.current = node;
                    flujoStackedChartRef.current = node;
                  }}
                >
                  <PopulationChartSwitcher
                    data={flujoDesignChartData}
                    groupIndex={0}
                    selection={flujoChartSelection}
                    onSelectionChange={setFlujoChartSelection}
                    showScopeSelector={false}
                    scopeBadgeLabel={flujoScopeBadgeLabel}
                  />
                </Box>
              </Box>

              <Paper
                elevation={0}
                sx={{
                  p: { xs: 1.2, md: 1.45 },
                  borderRadius: 3,
                  border: '1px solid #cfe0f9',
                  bgcolor: '#ffffff',
                  background: 'linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)',
                  boxShadow: '0 14px 34px rgba(15,23,42,0.06)'
                }}
              >
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.2} alignItems={{ xs: 'stretch', md: 'center' }}>
                  <Box
                    sx={{
                      width: { xs: '100%', md: 150 },
                      p: 1.3,
                      borderRadius: 2.4,
                      color: '#ffffff',
                      background: 'linear-gradient(135deg, #0f2f57 0%, #1d4ed8 100%)',
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18)'
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Box sx={{ width: 34, height: 34, borderRadius: 1.6, bgcolor: 'rgba(255,255,255,.16)', display: 'grid', placeItems: 'center' }}>
                        <AutoGraphIcon sx={{ fontSize: 20, color: '#ffffff' }} />
                      </Box>
                      <Box>
                        <Typography sx={{ fontWeight: 950, fontSize: 14.5, lineHeight: 1.1 }}>Ultimo periodo</Typography>
                        <Typography sx={{ color: 'rgba(255,255,255,.82)', fontSize: 12.2, mt: 0.35 }}>
                          {latest.periodLabel ? String(latest.periodLabel).replace('-1', '-I').replace('-2', '-II') : 'Sin periodo'}
                        </Typography>
                      </Box>
                    </Stack>
                  </Box>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(5, minmax(0, 1fr))' }, gap: 1, flex: 1, width: '100%' }}>
                    {[
                      ['Inscritos', latest.inscritos, INSCRITOS_BAR_BLUE, BarChartIcon],
                      ['Admitidos', latest.admitidos, '#dc2626', InsightsIcon],
                      ['Primer Curso', latest.primerCurso, '#64748b', AutoGraphIcon]
                    ].map(([label, value, color, Icon]) => (
                      <Paper
                        key={label}
                        elevation={0}
                        sx={{
                          p: 1.2,
                          borderRadius: 2.4,
                          bgcolor: '#ffffff',
                          border: '1px solid #dbe6f5',
                          position: 'relative',
                          overflow: 'hidden',
                          '&:before': {
                            content: '""',
                            position: 'absolute',
                            inset: '0 auto 0 0',
                            width: 5,
                            bgcolor: color
                          }
                        }}
                      >
                        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                          <Box>
                            <Typography sx={{ fontWeight: 900, color: '#475569', fontSize: 11.5, textTransform: 'uppercase' }}>{label}</Typography>
                            <Typography sx={{ fontWeight: 950, color: '#0f172a', fontSize: 24, lineHeight: 1.05, mt: 0.35 }}>{formatNumber(value)}</Typography>
                          </Box>
                          <Box sx={{ width: 36, height: 36, borderRadius: 2, bgcolor: `${color}14`, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                            <Icon sx={{ color, fontSize: 20 }} />
                          </Box>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(100, flujoDashboardMetrics.inscritos ? (normalizeNumber(value) / flujoDashboardMetrics.inscritos) * 100 : 0)}
                          sx={{ mt: 1, height: 6, borderRadius: 10, bgcolor: '#e2e8f0', '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 10 } }}
                        />
                      </Paper>
                    ))}
                    {[
                      ['Selectividad', `${latestSelectividad.toFixed(1)}%`, '#1d4ed8', 'Admitidos / Inscritos'],
                      ['Absorcion', `${latestAbsorcion.toFixed(1)}%`, '#475569', 'Primer Curso / Admitidos']
                    ].map(([label, value, color, helper]) => (
                      <Paper
                        key={label}
                        elevation={0}
                        sx={{
                          p: 1.2,
                          borderRadius: 2.4,
                          bgcolor: label === 'Selectividad' ? '#eff6ff' : '#f8fafc',
                          border: '1px solid #dbe6f5',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center'
                        }}
                      >
                        <Typography sx={{ fontSize: 11.5, color, fontWeight: 900, textTransform: 'uppercase' }}>{label}</Typography>
                        <Typography sx={{ fontWeight: 950, color: '#0f172a', fontSize: 24, lineHeight: 1.05, mt: 0.35 }}>{value}</Typography>
                        <Typography sx={{ color: '#64748b', fontSize: 10.8, fontWeight: 700, mt: 0.55 }}>{helper}</Typography>
                      </Paper>
                    ))}
                  </Box>
                </Stack>
              </Paper>

              <Stack spacing={1.05}>
                {variableCharts.map((chart) => (
                  <Paper
                    key={chart.key}
                    elevation={0}
                    sx={{ p: 1.6, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff', minWidth: 0 }}
                  >
                      <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'center' }} justifyContent="space-between" spacing={1} sx={{ mb: 0.4 }}>
                        <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 15 }}>{chart.title}</Typography>
                        <Button
                          data-copy-exclude="true"
                          size="small"
                          variant="outlined"
                          startIcon={<ContentCopyIcon />}
                          onClick={() => handleCopyChartNode(flujoVariableChartRefs.current[chart.key], `${chart.title} copiado al portapapeles`)}
                          sx={GI_OUTLINE_ACTION_BTN_SX}
                        >
                          Copiar grafico
                        </Button>
                      </Stack>
                      <Box
                        ref={(node) => {
                          if (node) flujoVariableChartRefs.current[chart.key] = node;
                        }}
                        data-chart-scroll="true"
                        sx={{ overflowX: 'auto', pb: 0.5 }}
                      >
                        <Box sx={{ width: '100%', minWidth: Math.max(960, flujoDashboardChartData.length * 58), mx: 'auto' }}>
                      <Box sx={{ height: { xs: 330, md: 400 } }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={flujoDashboardChartData} margin={{ top: 22, right: 18, bottom: 4, left: 0 }} barCategoryGap="18%">
                            <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                            <XAxis dataKey="periodo" tick={false} axisLine={{ stroke: '#cbd5e1' }} height={10} padding={{ left: 0, right: 0 }} />
                            <YAxis tickFormatter={fmtAxis} tick={{ fontSize: 15, fill: '#475569', fontWeight: 800 }} axisLine={false} tickLine={false} width={54} />
                            <RechartsTooltip formatter={(value) => [formatNumber(value), chart.title]} labelFormatter={(label) => `Periodo ${label}`} />
                            <Bar dataKey={chart.key} fill={chart.color} radius={[6, 6, 0, 0]} maxBarSize={54} isAnimationActive={false}>
                              <LabelList dataKey={chart.key} position="top" offset={8} formatter={(v) => formatNumber(v)} style={{ fontSize: 15, fill: chart.color, fontWeight: 900, stroke: '#ffffff', strokeWidth: 3, paintOrder: 'stroke' }} />
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                      {renderPeriodAxis(flujoDashboardChartData, 58, { left: 54, right: 18 })}
                        </Box>
                      </Box>
                  </Paper>
                ))}
              </Stack>

              <Paper elevation={0} sx={{ p: 1.5, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff' }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }}>
                  <Box>
                    <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 15 }}>Tendencia de tasas</Typography>
                    <Typography sx={{ color: '#64748b', fontSize: 12.5 }}>Selectividad y absorcion por periodo.</Typography>
                  </Box>
                  <Button data-copy-exclude="true" size="small" variant="outlined" startIcon={<ContentCopyIcon />} onClick={() => handleCopyChartNode(flujoRateChartRef.current, 'Tendencia de tasas copiada')} sx={GI_OUTLINE_ACTION_BTN_SX}>
                    Copiar grafico
                  </Button>
                </Stack>
                <Box ref={flujoRateChartRef} sx={{ overflowX: 'auto', pb: 0.5, mt: 1 }}>
                  <Box sx={{ width: '100%', minWidth: Math.max(960, rateTrendData.length * 58), mx: 'auto' }}>
                <Box sx={{ height: { xs: 300, md: 340 } }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={rateTrendData} margin={{ top: 32, right: 34, bottom: 4, left: 8 }}>
                      <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                      <XAxis dataKey="periodo" tick={false} axisLine={{ stroke: '#cbd5e1' }} height={10} padding={{ left: 29, right: 29 }} />
                      <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 13, fill: '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} width={50} />
                      <RechartsTooltip formatter={(value, name) => [`${Number(value || 0).toFixed(1)}%`, name]} labelFormatter={(label) => `Periodo ${label}`} />
                      <Legend wrapperStyle={{ fontSize: 12, fontWeight: 700 }} />
                      <Line type="monotone" dataKey="selectividad" name="Selectividad" stroke="#dc2626" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} isAnimationActive={false}>
                        <LabelList dataKey="selectividad" content={renderRateValueLabel('#dc2626', -15)} />
                      </Line>
                      <Line type="monotone" dataKey="absorcion" name="Absorcion" stroke="#475569" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 5 }} isAnimationActive={false}>
                        <LabelList dataKey="absorcion" content={renderRateValueLabel('#475569', 15)} />
                      </Line>
                    </LineChart>
                  </ResponsiveContainer>
                </Box>
                {renderPeriodAxis(rateTrendData, 58, { left: 58, right: 34 })}
                  </Box>
                </Box>
              </Paper>

              <Paper elevation={0} sx={{ p: 0, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff', overflow: 'hidden' }}>
                <Box sx={{ px: 1.6, py: 1.2, bgcolor: '#f8fbff', borderBottom: '1px solid #dbe6f5' }}>
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} alignItems={{ xs: 'stretch', md: 'center' }} justifyContent="space-between">
                    <Box>
                      <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 15 }}>Programas con mayor movimiento</Typography>
                      <Typography sx={{ color: '#64748b', fontSize: 12 }}>Filtra la tabla por nivel academico.</Typography>
                    </Box>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'stretch', sm: 'center' }}>
                      <Button size="small" variant="outlined" startIcon={<DownloadIconSmall />} onClick={handleDownloadFlujoRatesTable} sx={GI_OUTLINE_ACTION_BTN_SX}>
                        Exportar datos
                      </Button>
                      <ToggleButtonGroup
                        exclusive
                        size="small"
                        value={flujoTableLevelFilter}
                        onChange={(_, nextValue) => setFlujoTableLevelFilter(nextValue || 'todos')}
                        sx={{
                          ...GI_SEGMENTED_SX,
                          width: { xs: '100%', md: 'auto' },
                          '& .MuiToggleButton-root': {
                            minWidth: { xs: '33.33%', md: 118 },
                            px: 1.5,
                            py: 0.75,
                            fontSize: 12,
                            fontWeight: 900
                          }
                        }}
                      >
                        <ToggleButton value="todos">General</ToggleButton>
                        <ToggleButton value="pregrado">Pregrado</ToggleButton>
                        <ToggleButton value="postgrado">Posgrado</ToggleButton>
                      </ToggleButtonGroup>
                    </Stack>
                  </Stack>
                </Box>
                <TableContainer sx={{ maxHeight: 420 }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        {['Programa', 'Inscritos', 'Admitidos', 'Primer Curso', 'Selectividad', 'Absorcion'].map((label, index) => (
                          <TableCell
                            key={label}
                            align={index === 0 ? 'left' : 'right'}
                            sx={{
                              bgcolor: '#1e3a8a',
                              color: '#ffffff',
                              fontWeight: 950,
                              fontSize: 11.5,
                              letterSpacing: 0.45,
                              textTransform: 'uppercase',
                              borderColor: '#1e40af'
                            }}
                          >
                            {label}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {flujoProgramMetrics.slice(0, 15).map((item) => (
                        <TableRow key={item.programa} hover>
                          <TableCell sx={{ fontWeight: 700, fontSize: 12 }}>{String(item.programa || '-').toLocaleUpperCase('es-CO')}</TableCell>
                          <TableCell align="right">{formatNumber(item.inscritos)}</TableCell>
                          <TableCell align="right">{formatNumber(item.admitidos)}</TableCell>
                          <TableCell align="right">{formatNumber(item.primerCurso)}</TableCell>
                          <TableCell align="right">{item.tasaSelectividad === null ? '-' : `${(item.tasaSelectividad * 100).toFixed(1)}%`}</TableCell>
                          <TableCell align="right">{item.tasaAbsorcion === null ? '-' : `${(item.tasaAbsorcion * 100).toFixed(1)}%`}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </>
          )}
        </Stack>
      </Box>
    );
  };

  const renderRegistrosCalificadosModule = () => {
    const data = registrosCalificadosData || {};
    const resumenRc = data.resumen || {};
    const registros = data.registros || [];
    const programas = data.programasDisponibles || [];
    const formatRcDate = (value) => {
      if (!value) return '-';
      const [year, month, day] = String(value).slice(0, 10).split('-');
      if (year && month && day) return `${day}/${month}/${year}`;
      return String(value);
    };

    return (
      <Stack spacing={2}>
        <Paper elevation={0} sx={{ p: 1.4, border: '1px solid #dbe6f5', borderRadius: 2.5, bgcolor: '#f8fbff' }}>
          <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={returnToCards}>
            Volver a tarjetas
          </Button>
        </Paper>

        <Paper elevation={0} sx={{ p: { xs: 1.6, md: 2.2 }, borderRadius: 3, border: '1px solid #dbe6f5', bgcolor: '#fff' }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4} alignItems={{ xs: 'stretch', md: 'center' }} justifyContent="space-between">
            <Box>
              <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 22 }}>Registros Calificados y Acreditación</Typography>
              <Typography sx={{ color: '#64748b', fontSize: 13 }}>Histórico RC con visualización controlada de resolución y plan de estudios en Drive.</Typography>
            </Box>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={registrosCalificadosUi.estado}
              onChange={(_, next) => setRegistrosCalificadosUi((prev) => ({ ...prev, estado: next || 'activos' }))}
              sx={{ ...GI_SEGMENTED_SX, width: { xs: '100%', md: 420 } }}
            >
              <ToggleButton value="activos">Activos</ToggleButton>
              <ToggleButton value="inactivos">Inactivos</ToggleButton>
              <ToggleButton value="todos">Todos</ToggleButton>
            </ToggleButtonGroup>
          </Stack>

          <Grid container spacing={1.4} sx={{ mt: 1.5 }}>
            {[
              ['Registros visibles', resumenRc.total || 0],
              ['Programas', resumenRc.programas || 0],
              ['Activos', resumenRc.activos || 0],
              ['Inactivos', resumenRc.inactivos || 0]
            ].map(([label, value]) => (
              <Grid item xs={6} md={3} key={label}>
                <Paper elevation={0} sx={{ p: 1.4, borderRadius: 2, border: '1px solid #e2e8f0', bgcolor: '#f8fafc' }}>
                  <Typography variant="caption" sx={{ color: '#64748b', fontWeight: 800, textTransform: 'uppercase' }}>{label}</Typography>
                  <Typography sx={{ color: '#1d4ed8', fontWeight: 900, fontSize: 26, lineHeight: 1.1 }}>{formatNumber(value)}</Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          <Box sx={{ mt: 1.8 }}>
            <Autocomplete
              options={programas}
              value={registrosCalificadosUi.programa || null}
              onChange={(_, value) => setRegistrosCalificadosUi((prev) => ({ ...prev, programa: value || '' }))}
              renderInput={(params) => <TextField {...params} label="Filtro de programa" placeholder="Todos los programas" size="small" />}
            />
          </Box>
        </Paper>

        <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #dbe6f5', overflow: 'hidden', bgcolor: '#fff' }}>
          <Box sx={{ px: 1.8, py: 1.3, bgcolor: '#1e3a8a' }}>
            <Typography sx={{ color: '#fff', fontWeight: 900, fontSize: 14, textTransform: 'uppercase', letterSpacing: 0.4 }}>
              Historico_RC
            </Typography>
          </Box>
          <TableContainer sx={{ maxHeight: 560 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  {['Programa', 'Nivel', 'Tipo aprobación', 'Resolución MEN', 'Fecha Resolución', 'Resolución RC', 'Plan de Estudios', 'Estado', 'Drive'].map((label) => (
                    <TableCell key={label} sx={{ fontWeight: 900, color: '#334155', bgcolor: '#f8fafc', fontSize: 12 }}>{label}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {registrosCalificadosLoading ? (
                  <TableRow><TableCell colSpan={9} align="center" sx={{ py: 6 }}><CircularProgress size={30} /></TableCell></TableRow>
                ) : registros.length === 0 ? (
                  <TableRow><TableCell colSpan={9} align="center" sx={{ py: 6 }}>No hay registros para el filtro seleccionado.</TableCell></TableRow>
                ) : registros.map((row) => (
                  <TableRow key={row.id} hover>
<TableCell sx={{ fontWeight: 800, minWidth: 220 }}>{row.programaAcademico}</TableCell>
                    <TableCell>{row.nivel || '-'}</TableCell>
                    <TableCell sx={{ minWidth: 190 }}>{row.tipoAprobacion || '-'}</TableCell>
                    <TableCell>{row.resolucionMen || '-'}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatRcDate(row.fechaResolucion)}</TableCell>
                    <TableCell sx={{ minWidth: 260 }}>{row.resolucionRc || '-'}</TableCell>
                    <TableCell sx={{ minWidth: 260 }}>{row.planEstudios || '-'}</TableCell>
                    <TableCell>
                      <Chip size="small" label={row.estado} sx={{ fontWeight: 800, bgcolor: row.estado === 'Activo' ? '#dcfce7' : '#f1f5f9', color: row.estado === 'Activo' ? '#166534' : '#475569' }} />
                    </TableCell>
                    <TableCell>
                      <Button size="small" variant="outlined" startIcon={<FolderIcon />} onClick={() => openRegistrosCalificadosEvidence(row)} disabled={!row.enlace} sx={{ whiteSpace: 'nowrap', fontWeight: 800 }}>
                        Ver archivos
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </Stack>
    );
  };


  const renderStatsModule = () => {
    if (poblacionalPanel === 'hub') return renderPoblacionalHub();
    if (poblacionalPanel === 'desercion') return renderDesercionDashboardPanel();
    if (poblacionalPanel === 'contexto_externo') return renderContextoExternoLanding();
    if (poblacionalPanel === 'contexto_externo_gestion') {
      return (
        <ContextoExternoGestionPanel
          listas={CONTEXTO_EXTERNO_LISTAS}
          onBack={() => setPoblacionalPanel('contexto_externo')}
          onOpenImporter={openContextoExternoDataManagement}
          enqueueSnackbar={enqueueSnackbar}
        />
      );
    }
    if (poblacionalPanel === 'contexto_externo_estadistica') {
      return <ContextoExternoDashboardPanel onBack={() => setPoblacionalPanel('contexto_externo')} />;
    }
    if (poblacionalPanel === 'empleabilidad') return renderEmpleabilidadDashboardPanel();
    if (poblacionalPanel === 'resumen_estadistico') return renderResumenEstadisticoPanel();
    if (poblacionalPanel === 'saber_pro') {
      return (
        <Stack spacing={2}>
          <Paper elevation={0} sx={{ p: 1.4, border: '1px solid #dbe6f5', borderRadius: 2.5, bgcolor: '#f8fbff' }}>
            <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={() => setPoblacionalPanel('hub')}>
              Volver a dashboards Poblacional
            </Button>
          </Paper>
          {renderSaberProStatsModule({ embedded: true })}
        </Stack>
      );
    }
    if (poblacionalPanel === 'analytics' && statSection === 'resumen_poblacional') return renderResumenPoblacionalStandaloneDashboard();
    if (poblacionalPanel === 'analytics' && statSection === 'flujo') return renderFlujoOnlyDashboard();
    if (poblacionalPanel === 'analytics' && statSection === 'matriculados') return renderMatriculadosOnlyDashboard();
    if (poblacionalPanel === 'analytics' && statSection === 'graduados') {
      return renderGraduadosDashboard();
    }
    if (poblacionalPanel === 'analytics' && statSection === 'caracterizacion') {
      return renderCaracterizacionDashboard(activeSeries);
    }
    return renderPoblacionalHub();
  };

  const renderSaberProStatsModule = (options = {}) => (
    <SaberProLandingPage
      onBack={() => (options.embedded ? setPoblacionalPanel('hub') : returnToCards())}
      allowedDashboards={visibleSaberProDashboards}
    />
  );

  return (
    <Fade in={true}>
      <Box>
        {!isGestionProcesosStatsRoute && !isDirectDocumentalView && !(selectedCard === 'poblacional' && poblacionalPanel !== 'hub') && selectedCard !== 'gestion_riesgo_ambiente' && selectedCard !== 'infraestructura_fisica' && selectedCard !== 'recurso_humano' && selectedCard !== 'internacionalizacion' && selectedCard !== 'vicerrectoria_academica' && selectedCard !== 'vicerrectoria_financiera' && selectedCard !== 'oficina_juridica' && selectedCard !== 'activity_monitor' && selectedCard !== 'plan_accion' && (
          <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: 3, border: '1px solid #dbe2f1', background: 'linear-gradient(135deg,#0f172a,#1d4ed8)' }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <InsightsIcon sx={{ color: 'white' }} />
              <Box>
                <Typography variant="h4" sx={{ color: 'white', fontWeight: 800 }}>Gestión de la Información</Typography>
                <Typography sx={{ color: 'rgba(255,255,255,0.86)' }}>
                  {isPlaneacionGpInfoContext
                    ? 'Visualización de módulos estadísticos institucionales.'
                    : 'Administración de bases de datos e indicadores institucionales.'}
                </Typography>
              </Box>
            </Stack>
          </Paper>
        )}


        {canManageBasesInView && menuView === 'gestion_bases' && (
          <>
            <Paper elevation={0} sx={{ width: '100%', p: { xs: 0.8, md: 1.1 }, mb: 2, border: '1px solid #dbe5f2', borderRadius: 3, bgcolor: '#f8fbff' }}>
              <Box sx={{ maxWidth: '100%', overflowX: 'auto' }}>
                <Tabs
                  value={canViewDatabaseBackup ? databaseCenterTab : canViewDatabaseData ? 'data' : false}
                  onChange={(event, value) => setDatabaseCenterTab(value)}
                  variant="fullWidth"
                  sx={{
                    minHeight: 40,
                    '& .MuiTabs-flexContainer': { gap: 1 },
                    '& .MuiTab-root': {
                      minHeight: 58,
                      minWidth: 0,
                      flex: 1,
                      justifyContent: 'flex-start',
                      px: 1.5,
                      py: 1.1,
                      border: '1px solid #dbe6f5',
                      borderRadius: 2.5,
                      bgcolor: '#fff',
                      fontWeight: 850,
                      textTransform: 'none',
                      fontSize: 13.5,
                      cursor: 'pointer',
                      transition: 'all .2s ease',
                      boxShadow: '0 1px 2px rgba(15,23,42,.04)',
                      '& .MuiTab-iconWrapper': {
                        width: 34,
                        height: 34,
                        display: 'grid',
                        placeItems: 'center',
                        borderRadius: 2,
                        mr: 1.2,
                        mb: '0 !important',
                        bgcolor: '#eff6ff',
                        color: '#2563eb',
                        transition: 'all .2s ease'
                      },
                      '&:hover': {
                        bgcolor: '#eff6ff',
                        color: '#1d4ed8',
                        borderColor: '#2563eb',
                        transform: 'translateY(-1px)',
                        boxShadow: '0 12px 24px rgba(37,99,235,.14)',
                        '& .MuiTab-iconWrapper': { bgcolor: '#2563eb', color: '#fff', boxShadow: '0 8px 18px rgba(37,99,235,.24)' }
                      }
                    },
                    '& .MuiTab-root.Mui-selected': {
                      bgcolor: '#eff6ff',
                      color: '#1d4ed8',
                      borderColor: '#2563eb',
                      boxShadow: '0 10px 24px rgba(37,99,235,.12)',
                      '& .MuiTab-iconWrapper': { bgcolor: '#2563eb', color: '#fff', boxShadow: '0 8px 18px rgba(37,99,235,.22)' }
                    },
                    '& .MuiTabs-indicator': { display: 'none' }
                  }}
                >
                  {canViewDatabaseBackup && <Tab icon={<BackupRoundedIcon sx={{ fontSize: 19 }} />} iconPosition="start" value="backup" label="Respaldo y recuperación" />}
                  {canViewDatabaseData && <Tab icon={<DatasetRoundedIcon sx={{ fontSize: 19 }} />} iconPosition="start" value="data" label="Datos e importaciones" />}
                </Tabs>
              </Box>
            </Paper>

            {!canViewDatabaseBackup && !canViewDatabaseData && (
              <Alert severity="warning" sx={{ mb: 2, borderRadius: 2.5 }}>
                El acceso general está activo, pero este usuario todavía no tiene un submódulo de bases de datos asignado.
              </Alert>
            )}

            {databaseCenterTab === 'backup' && canViewDatabaseBackup && <DatabaseBackupPanel enqueueSnackbar={enqueueSnackbar} canDownload={canDownloadDatabaseBackup} canRestore={canRestoreDatabaseBackup} canManageAutomation={user?.role === ROLES.ADMINISTRADOR} />}
            {databaseCenterTab === 'data' && canViewDatabaseData && (
              <>
            <Paper elevation={0} sx={{ width: '100%', p: { xs: 0.8, md: 1.1 }, mb: 2, border: '1px solid #dbe5f2', borderRadius: 3, bgcolor: '#f8fbff' }}>
              <ToggleButtonGroup
                exclusive
                value={canImportDatabaseData ? databaseDataView : canExportDatabaseTables ? 'catalog' : null}
                onChange={(event, value) => value && setDatabaseDataView(value)}
                fullWidth
                sx={{
                  display: 'grid',
                  width: '100%',
                  gridTemplateColumns: { xs: '1fr', sm: canImportDatabaseData && canExportDatabaseTables ? 'repeat(2, minmax(0, 1fr))' : '1fr' },
                  gap: 1,
                  '& .MuiToggleButtonGroup-grouped': {
                    width: '100%',
                    minHeight: 56,
                    justifyContent: 'flex-start',
                    border: '1px solid #dbe6f5 !important',
                    borderRadius: '10px !important',
                    px: 1.5,
                    py: 1,
                    bgcolor: '#fff',
                    color: '#64748b',
                    fontSize: 13,
                    fontWeight: 850,
                    textTransform: 'none',
                    cursor: 'pointer',
                    transition: 'all .2s ease',
                    boxShadow: '0 1px 2px rgba(15,23,42,.04)',
                    '& .data-nav-icon': { width: 34, height: 34, display: 'grid', placeItems: 'center', borderRadius: 2, mr: 1.1, bgcolor: '#eff6ff', color: '#2563eb', transition: 'all .2s ease' },
                    '&:hover': { bgcolor: '#eff6ff', color: '#1d4ed8', borderColor: '#2563eb !important', transform: 'translateY(-1px)', boxShadow: '0 12px 24px rgba(37,99,235,.14)', '& .data-nav-icon': { bgcolor: '#2563eb', color: '#fff', boxShadow: '0 8px 18px rgba(37,99,235,.24)' } }
                  },
                  '& .Mui-selected': { bgcolor: '#eff6ff !important', color: '#1d4ed8 !important', borderColor: '#2563eb !important', boxShadow: '0 10px 24px rgba(37,99,235,.12)', transform: 'translateY(-1px)', '& .data-nav-icon': { bgcolor: '#2563eb', color: '#fff', boxShadow: '0 8px 18px rgba(37,99,235,.22)' } },
                  '& .Mui-selected:hover': { bgcolor: '#eff6ff !important' }
                }}
              >
                {canImportDatabaseData && <ToggleButton value="import"><Box className="data-nav-icon"><UploadFileIcon sx={{ fontSize: 19 }} /></Box>Importar información</ToggleButton>}
                {canExportDatabaseTables && <ToggleButton value="catalog"><Box className="data-nav-icon"><TableChartRoundedIcon sx={{ fontSize: 19 }} /></Box>Tablas e historial de datos</ToggleButton>}
              </ToggleButtonGroup>
            </Paper>

            {databaseDataView === 'catalog' && canExportDatabaseTables && <DatabaseCatalogPanel enqueueSnackbar={enqueueSnackbar} />}
            {databaseDataView === 'import' && canImportDatabaseData && (
              <>
            <Paper elevation={0} sx={{ p: { xs: 2, md: 2.5 }, mb: 2.2, border: '1px solid #dbe5f2', borderRadius: 3, bgcolor: '#f8fafc' }}>
              <Typography variant="h6" sx={{ fontWeight: 900, color: '#0f172a' }}>Importar información</Typography>
              <Typography variant="body2" sx={{ color: '#64748b', mt: 0.3, mb: 1.8 }}>
                Conserva las plantillas, validaciones y reglas configuradas para cada conjunto de datos.
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5, alignItems: 'stretch' }}>
                <Paper elevation={0} sx={{ p: 2, border: '1px solid #dbe5f2', borderRadius: 2.5, bgcolor: 'white' }}>
                  <Stack direction="row" spacing={1.1} alignItems="flex-start" sx={{ mb: 2 }}>
                    <Box sx={{ width: 32, height: 32, flex: '0 0 auto', display: 'grid', placeItems: 'center', borderRadius: '50%', bgcolor: '#2563eb', color: 'white', fontWeight: 900, fontSize: 13 }}>1</Box>
                    <Box><Typography sx={{ color: '#0f172a', fontWeight: 900 }}>Seleccionar destino</Typography><Typography variant="caption" sx={{ color: '#64748b' }}>Elige la base y su estructura configurada.</Typography></Box>
                  </Stack>
                  <Stack spacing={1.4}>
                  <FormControl fullWidth sx={{ minWidth: 220 }}>
                    <InputLabel>Base principal</InputLabel>
                    <Select
                      value={baseSeleccionada}
                      label="Base principal"
                      onChange={(e) => {
                        const nextBase = e.target.value;
                        setBaseSeleccionada(nextBase);
                        if (nextBase === 'georreferencia') setSubBaseSeleccionada(GEOREFERENCIA_CANONICAL_SUBBASE);
                        else if (nextBase === 'gestion_riesgo_ambiente') setSubBaseSeleccionada('Parqueaderos PESV');
                        else if (nextBase === 'autoevaluacion') setSubBaseSeleccionada('Autoevaluación');
                        else if (nextBase === 'registros_calificados_acreditacion') setSubBaseSeleccionada('Historico_RC');
                        else if (nextBase === 'internacionalizacion') setSubBaseSeleccionada('');
                        else if (!['poblacional', 'georreferencia', 'saber_pro', 'recurso_humano', 'internacionalizacion', 'autoevaluacion', 'registros_calificados_acreditacion'].includes(nextBase)) setSubBaseSeleccionada('');
                        setSubSubBaseSeleccionada('');
                        setPage(0);
                      }}
                    >
                      <MenuItem value=""><em>Sin seleccionar</em></MenuItem>
                      {visibleBases.map((base) => <MenuItem key={base.key} value={base.key}>{base.label}</MenuItem>)}
                    </Select>
                  </FormControl>
                {aplicaSubbase && (
                    <FormControl fullWidth sx={{ minWidth: 220 }}>
                      <InputLabel>Subbase</InputLabel>
                      <Select value={subBaseSeleccionada} label="Subbase" onChange={(e) => {
                        const nextSubbase = e.target.value;
                        setSubBaseSeleccionada(nextSubbase);
                        setSubSubBaseSeleccionada(nextSubbase === 'Contexto Externo' ? 'CONTEXTO EXTERNO GENERAL' : '');
                      }}>
                        <MenuItem value=""><em>Sin seleccionar</em></MenuItem>
                        {availableSubbases.map((sub) => <MenuItem key={sub} value={sub}>{sub}</MenuItem>)}
                      </Select>
                    </FormControl>
                )}
                {requiresSubSubBase && (
                    <FormControl fullWidth sx={{ minWidth: 220 }}>
                      <InputLabel>Base Contexto Externo</InputLabel>
                      <Select value={subSubBaseSeleccionada} label="Base Contexto Externo" onChange={(e) => setSubSubBaseSeleccionada(e.target.value)}>
                        <MenuItem value=""><em>Sin seleccionar</em></MenuItem>
                        {CONTEXTO_EXTERNO_LISTAS.map((sub) => <MenuItem key={sub} value={sub}>{sub}</MenuItem>)}
                      </Select>
                    </FormControl>
                )}
                  </Stack>
                </Paper>

                <Paper elevation={0} sx={{ p: 2, border: '1px solid #dbe5f2', borderRadius: 2.5, bgcolor: 'white', display: 'flex', flexDirection: 'column' }}>
                  <Stack direction="row" spacing={1.1} alignItems="flex-start" sx={{ mb: 2 }}>
                    <Box sx={{ width: 32, height: 32, flex: '0 0 auto', display: 'grid', placeItems: 'center', borderRadius: '50%', bgcolor: '#2563eb', color: 'white', fontWeight: 900, fontSize: 13 }}>2</Box>
                    <Box><Typography sx={{ color: '#0f172a', fontWeight: 900 }}>Preparar archivo</Typography><Typography variant="caption" sx={{ color: '#64748b' }}>Descarga la plantilla y adjunta el archivo.</Typography></Box>
                  </Stack>
                  <Stack spacing={1.2} sx={{ flex: 1 }}>
                  <Button variant="outlined" fullWidth startIcon={<DownloadIcon />} onClick={handleDownloadTemplate} disabled={!isSelectionValid} sx={{ py: 1.35, fontWeight: 800 }}>
                    Exportar plantilla vacía
                  </Button>
                  <Button variant="outlined" fullWidth component="label" startIcon={<UploadFileIcon />} sx={{ py: 1.8 }}>
                    {importFile ? importFile.name : (baseSeleccionada === 'internacionalizacion' || isPesvParkingSelection || requiresSubSubBase) ? 'Adjuntar archivo Excel XLSX' : 'Adjuntar archivo Excel o CSV'}
                    <input
                      type="file"
                      hidden
                      accept={(baseSeleccionada === 'internacionalizacion' || isPesvParkingSelection || requiresSubSubBase) ? '.xlsx,.xls' : '.xlsx,.xls,.csv,text/csv'}
                      onChange={(e) => setImportFile(e.target.files[0])}
                    />
                  </Button>
                  {importFile && <Alert severity="success" sx={{ py: 0.4, borderRadius: 2 }}><Typography variant="caption" sx={{ fontWeight: 800, wordBreak: 'break-word' }}>{importFile.name}</Typography></Alert>}
                  </Stack>
                </Paper>

                <Paper elevation={0} sx={{ p: 2, border: '1px solid #dbe5f2', borderRadius: 2.5, bgcolor: 'white', display: 'flex', flexDirection: 'column' }}>
                  <Stack direction="row" spacing={1.1} alignItems="flex-start" sx={{ mb: 2 }}>
                    <Box sx={{ width: 32, height: 32, flex: '0 0 auto', display: 'grid', placeItems: 'center', borderRadius: '50%', bgcolor: '#2563eb', color: 'white', fontWeight: 900, fontSize: 13 }}>3</Box>
                    <Box><Typography sx={{ color: '#0f172a', fontWeight: 900 }}>Importar y verificar</Typography><Typography variant="caption" sx={{ color: '#64748b' }}>Procesa el archivo y revisa el resultado.</Typography></Box>
                  </Stack>
                  <Stack spacing={1.2} sx={{ flex: 1, justifyContent: 'flex-end' }}>
                    <Box sx={{ p: 1.2, borderRadius: 2, bgcolor: importing ? '#eff6ff' : (isSelectionValid && importFile ? '#ecfdf5' : '#f8fafc'), border: `1px solid ${importing ? '#bfdbfe' : (isSelectionValid && importFile ? '#bbf7d0' : '#e2e8f0')}` }}>
                      <Typography variant="caption" sx={{ color: importing ? '#1d4ed8' : (isSelectionValid && importFile ? '#166534' : '#64748b'), fontWeight: 800 }}>
                        {importing
                          ? `Archivo recibido. Procesando ${formatNumber(importElapsedSeconds)} s. No cierres esta ventana.`
                          : (isSelectionValid && importFile ? 'Todo listo para iniciar la importación.' : 'Completa la selección y adjunta un archivo.')}
                      </Typography>
                    </Box>
                    <Button variant="contained" size="large" onClick={handleImport} disabled={!isSelectionValid || !importFile || importing} sx={{ py: 1.35, fontWeight: 900 }}>
                      {importing ? `Procesando... ${formatNumber(importElapsedSeconds)} s` : 'Importar información'}
                    </Button>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setBaseSeleccionada('');
                    setSubBaseSeleccionada('');
                    setSubSubBaseSeleccionada('');
                    setImportFile(null);
                  }}
                >
                  Limpiar selección
                </Button>
                  </Stack>
                </Paper>
              </Box>

              {baseSeleccionada !== 'politicas_institucionales' && (
              <Box sx={{ mt: 1.5, p: 1.4, borderRadius: 2, border: '1px dashed #fecaca', bgcolor: '#fffafa' }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between">
                  <Box><Typography sx={{ color: '#991b1b', fontWeight: 900, fontSize: 13 }}>Acción administrativa</Typography><Typography variant="caption" sx={{ color: '#7f1d1d' }}>Elimina los datos asociados al destino seleccionado y requiere confirmación.</Typography></Box>
                  <Button color="error" variant="outlined" startIcon={<DeleteSweepIcon />} onClick={handleClearDataset} disabled={!isSelectionValid || clearing || baseSeleccionada === 'politicas_institucionales'} sx={{ whiteSpace: 'nowrap', fontWeight: 800 }}>
                    {clearing ? 'Eliminando...' : 'Eliminar datos de esta tabla'}
                  </Button>
                </Stack>
              </Box>
              )}
              {baseSeleccionada === 'poblacional' && subBaseSeleccionada === 'Matriculados' && (
                <Alert severity="info" sx={{ mt: 2.2, borderRadius: 2 }}>
                  La subbase <strong>Matriculados</strong> solo acepta la plantilla institucional de 20 columnas (AÑO, NOMBRE IES, TIPO DOCUMENTO, NUMERO DOCUMENTO, CODIGO ESTUDIANTE, SEXO BIOLOGICO, PRIMER NOMBRE, SEGUNDO NOMBRE, PRIMER APELLIDO, SEGUNDO APELLIDO, PROGRAMA, FECHA NACIMIENTO, EDAD, PAIS, DEPARTAMENTO NACIMIENTO, MUNICIPIO NACIMIENTO, ES_REINTEGRO_ESTD_ANTES_DE1998, ESTRATO, PERIODO, FACULTAD). Puedes cargar Excel o CSV; si falta una columna o el orden no coincide, el archivo sera rechazado.
                </Alert>
              )}
              {baseSeleccionada === 'saber_pro' && subBaseSeleccionada === 'Resultados individuales' && (
                <Alert severity="info" sx={{ mt: 2.2, borderRadius: 2 }}>
                  La subbase <strong>Resultados individuales</strong> solo acepta un libro Excel con dos hojas obligatorias: <strong>SABER PRO</strong> y <strong>TYT</strong>. Ambas deben conservar exactamente las 23 columnas de la plantilla.
                </Alert>
              )}
              {baseSeleccionada === 'saber_pro' && subBaseSeleccionada === 'Resultados agregados' && (
                <Alert severity="info" sx={{ mt: 2.2, borderRadius: 2 }}>
                  La subbase <strong>Resultados agregados</strong> solo acepta la nueva plantilla de 7 columnas con una sola hoja. El nombre puede variar, pero los encabezados deben coincidir exactamente con la plantilla descargada.
                </Alert>
              )}
              {baseSeleccionada === 'saber_pro' && subBaseSeleccionada === 'Resultados Saber 11' && (
                <Alert severity="info" sx={{ mt: 2.2, borderRadius: 2 }}>
                  La subbase <strong>Resultados Saber 11</strong> acepta un libro Excel con siete hojas obligatorias: <strong>Tipo_1</strong> a <strong>Tipo_7</strong>. La plantilla descargada ahora replica exactamente las columnas reales de cada tipo para que suban el archivo con la misma estructura fuente.
                </Alert>
              )}
              {baseSeleccionada === 'internacionalizacion' && (
                <Alert severity="info" sx={{ mt: 2.2, borderRadius: 2 }}>
                  La base <strong>Internacionalización</strong> usa una sola plantilla Excel con hoja <strong>ESTRUCTURA</strong> y las pestañas <strong>MOVILIDAD</strong> y <strong>CONVENIOS</strong>. Para conservar esas dos hojas, este cargue debe hacerse en XLSX.
                </Alert>
              )}
              {baseSeleccionada === 'autoevaluacion' && subBaseSeleccionada === 'Participantes' && (
                <Alert severity="info" sx={{ mt: 2.2, borderRadius: 2 }}>
                  La subbase <strong>Participantes</strong> registra el programa, alcance, enlaces de acta/cronograma y el equipo de trabajo asociado al proceso de autoevaluación.
                </Alert>
              )}
              {baseSeleccionada === 'registros_calificados_acreditacion' && (
                <Alert severity="info" sx={{ mt: 2.2, borderRadius: 2 }}>
                  La subbase <strong>Historico_RC</strong> acepta Excel o CSV con Programa académico, Nivel, Tipo aprobación, Resolución MEN, Fecha Resolución, Resolucion RC, Plan de Estudios y Enlace.
                </Alert>
              )}
              {baseSeleccionada === 'infraestructura_fisica' && (
                <Alert severity="info" sx={{ mt: 2.2, borderRadius: 2 }}>
                  La base de <strong>Infraestructura Física</strong> acepta un archivo Excel con columnas obligatorias como <strong>CAMPUS</strong>, <strong>COMPONENTE</strong>, <strong>TIPO DE ÁREA</strong>, <strong>TENENCIA</strong>, <strong>UBICACIÓN</strong>, <strong>NOMENCLATURA</strong>, <strong>PISO</strong>, <strong>TIPO DE ESPACIO</strong>, <strong>ASIGNACIÓN</strong>, <strong>CAPACIDAD</strong> y <strong>ÁREA (m²)</strong>. Se realiza limpieza y reemplazo automático de registros al cargar.
                </Alert>
              )}
            </Paper>

              </>
            )}

            {databaseDataView === 'history' && (
            <Paper elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
              <Box sx={{ p: 2.2, borderBottom: '1px solid #e2e8f0', bgcolor: '#f8fafc' }}>
                <Typography sx={{ fontWeight: 900, color: '#0f172a', letterSpacing: 0.2 }}>
                  Historial y calidad de los cargues
                </Typography>
                <Typography variant="body2" sx={{ color: '#475569', mt: 0.4 }}>
                  Monitorea la calidad de cada carga con evidencia operativa: base registrada, versión normalizada y paquete de errores para cierre al 100%.
                </Typography>
                <Box
                  sx={{
                    mt: 1.1,
                    px: 1.2,
                    py: 0.8,
                    borderRadius: 1.5,
                    bgcolor: '#eaf3ff',
                    border: '1px solid #bfdbfe'
                  }}
                >
                  <Typography variant="caption" sx={{ color: '#1e3a8a', fontWeight: 700 }}>
                    Flujo recomendado: Descargar Base -> Validar Normalizados -> Corregir con Descargar Errores.
                  </Typography>
                </Box>
              </Box>
              <TableContainer
                sx={{
                  width: '100%',
                  overflowX: 'auto',
                  overflowY: 'hidden',
                  '&::-webkit-scrollbar': { width: 10, height: 10 },
                  '&::-webkit-scrollbar-thumb': { backgroundColor: '#cbd5e1', borderRadius: 8 }
                }}
              >
                <Table
                  size="small"
                  sx={{
                    minWidth: 1280,
                    width: '100%',
                    tableLayout: 'fixed',
                    '& .MuiTableCell-root': {
                      fontSize: 13,
                      py: 0.9
                    }
                  }}
                >
                  <TableHead>
                      <TableRow sx={{ bgcolor: '#f8fafc' }}>
                        <TableCell sx={{ fontWeight: 800, width: 170, fontSize: 12.5, letterSpacing: 0.15 }}>Variable</TableCell>
                      <TableCell sx={{ fontWeight: 800, width: 130, fontSize: 12.5, letterSpacing: 0.15 }}>Fecha de cargue</TableCell>
                      <TableCell sx={{ fontWeight: 800, width: 260, fontSize: 12.5, letterSpacing: 0.15 }}>Archivo</TableCell>
                      <TableCell sx={{ fontWeight: 800, width: 90, fontSize: 12.5, letterSpacing: 0.15 }}>Datos plantilla</TableCell>
                      <TableCell sx={{ fontWeight: 800, width: 90, fontSize: 12.5, letterSpacing: 0.15 }}>Datos cargados</TableCell>
                      <TableCell sx={{ fontWeight: 800, width: 80, fontSize: 12.5, letterSpacing: 0.15 }}>Omitidos</TableCell>
                      <TableCell sx={{ fontWeight: 800, width: 90, fontSize: 12.5, letterSpacing: 0.15 }}>% Cargado</TableCell>
                      <TableCell sx={{ fontWeight: 800, width: 110, fontSize: 12.5, letterSpacing: 0.15 }}>Estado</TableCell>
                      <TableCell sx={{ fontWeight: 800, width: 240, fontSize: 12.5, letterSpacing: 0.15 }}>Acciones</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loading ? (
                      <TableRow><TableCell colSpan={9} align="center" sx={{ py: 6 }}>Cargando...</TableCell></TableRow>
                    ) : estadisticas.length === 0 ? (
                      <TableRow><TableCell colSpan={9} align="center" sx={{ py: 6 }}>No hay cargues para esta seleccion.</TableCell></TableRow>
                    ) : (
                      groupedCargues.map((row) => {
                        if (row.__group) {
                          return (
                            <TableRow key={row.id}>
                              <TableCell colSpan={9} sx={{ bgcolor: '#dbeafe', fontWeight: 900, color: '#1e3a8a', py: 0.9, fontSize: 12.5, textTransform: 'uppercase', letterSpacing: 0.4 }}>
                                {row.label}
                              </TableCell>
                            </TableRow>
                          );
                        }
                        if (row.__subgroup) {
                          return (
                            <TableRow key={row.id}>
                              <TableCell colSpan={9} sx={{ bgcolor: '#f1f5f9', color: '#334155', py: 0.7, fontSize: 12.5 }}>
                                <Box sx={{ pl: 2.2, fontWeight: 800, fontSize: 12.5, textTransform: 'uppercase', letterSpacing: 0.3 }}>
                                  {row.label}
                                </Box>
                              </TableCell>
                            </TableRow>
                          );
                        }
                        return (
                          <TableRow
                            key={row.id}
                            hover
                            sx={{
                              '&:hover': { bgcolor: '#f8fafc' },
                              '& td:first-of-type': { borderLeft: '4px solid #e2e8f0', pl: 1 }
                            }}
                          >
                            <TableCell>
                              <Stack spacing={0.45} sx={{ pl: 3 }}>
                                <Typography variant="body2" sx={{ fontWeight: 800, color: '#0f172a', fontSize: 12.5, textTransform: 'uppercase', letterSpacing: 0.15 }}>
                                  {row.variable || row.subcategoria || '-'}
                                </Typography>
                                {getCargaTrackingSummary(row) && (
                                  <Typography variant="caption" sx={{ color: '#475569', fontWeight: 700, fontSize: 11.5, letterSpacing: 0.15 }}>
                                    {getCargaTrackingSummary(row)}
                                  </Typography>
                                )}
                              </Stack>
                            </TableCell>
                            <TableCell>{formatDateTime(row.createdAt || row.created_at)}</TableCell>
                            <TableCell
                              sx={{
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                              }}
                              title={row.archivo_nombre || '-'}
                            >
                              {row.archivo_nombre || '-'}
                            </TableCell>
                            <TableCell>{formatNumber(row.total_plantilla || 0)}</TableCell>
                            <TableCell>{formatNumber(row.total_cargados || 0)}</TableCell>
                            <TableCell>{formatNumber(row.total_omitidos || 0)}</TableCell>
                            <TableCell>{Number(row.porcentaje_cargado || 0).toFixed(2)}%</TableCell>
                            <TableCell>
                              <Chip size="small" label={getStatusChip(row).label} sx={{ ...getStatusChip(row).sx, fontSize: 11.5, height: 23 }} />
                            </TableCell>
                            <TableCell sx={{ overflow: 'hidden' }}>
                              <Stack
                                direction={{ xs: 'column', md: 'row' }}
                                spacing={0.8}
                                sx={{ p: 0.2, borderRadius: 1, flexWrap: 'wrap' }}
                              >
                                {canExportBaseRow(row) && (
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    startIcon={<DownloadIconSmall />}
                                    onClick={() => handleExportBaseCargada(row)}
                                    disabled={exportingBaseRowId === row.id}
                                    sx={{
                                      fontSize: 11.5,
                                      fontWeight: 700,
                                      borderColor: '#cbd5e1',
                                      color: '#0f172a',
                                      bgcolor: 'transparent',
                                      boxShadow: 'none',
                                      '&:hover': { bgcolor: '#f8fafc', borderColor: '#94a3b8' }
                                    }}
                                  >
                                    {exportingBaseRowId === row.id ? 'Exportando...' : 'Exportar base'}
                                  </Button>
                                )}
                                {canExportContextoRow(row) && (
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    startIcon={<DownloadIconSmall />}
                                    onClick={() => handleExportContextoNormalizado(row)}
                                    disabled={exportingContextoRowId === row.id}
                                    sx={{
                                      fontSize: 11.5,
                                      fontWeight: 700,
                                      borderColor: '#cbd5e1',
                                      color: '#0f172a',
                                      bgcolor: 'transparent',
                                      boxShadow: 'none',
                                      '&:hover': { bgcolor: '#f8fafc', borderColor: '#94a3b8' }
                                    }}
                                  >
                                    {exportingContextoRowId === row.id ? 'Exportando...' : 'Exportar normalizados'}
                                  </Button>
                                )}
                                {canExportErroresRow(row) && (
                                  <Button
                                    size="small"
                                    color="warning"
                                    variant="outlined"
                                    onClick={() => handleExportCargueErrores(row)}
                                    disabled={exportingErroresRowId === row.id}
                                    sx={{
                                      fontSize: 11.5,
                                      fontWeight: 700,
                                      borderColor: '#cbd5e1',
                                      color: '#0f172a',
                                      bgcolor: 'transparent',
                                      boxShadow: 'none',
                                      '&:hover': { bgcolor: '#f8fafc', borderColor: '#94a3b8' }
                                    }}
                                  >
                                    {exportingErroresRowId === row.id ? 'Exportando...' : 'Exportar errores'}
                                  </Button>
                                )}
                                {!canExportBaseRow(row) && !canExportContextoRow(row) && !canExportErroresRow(row) && '-'}
                              </Stack>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
              <TablePagination
                component="div"
                rowsPerPageOptions={[5, 10, 25, 50]}
                count={total}
                rowsPerPage={rowsPerPage}
                page={page}
                onPageChange={(e, next) => setPage(next)}
                onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
                labelRowsPerPage="Filas:"
                sx={{
                  '& .MuiTablePagination-toolbar': { minHeight: 44 },
                  '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': { fontSize: 12.5 },
                  '& .MuiSelect-select': { fontSize: 12.5 }
                }}
              />
            </Paper>
            )}
              </>
            )}
          </>
        )}

        {menuView === 'estadistica' && (
          <>
                {!selectedCard && renderStatsCards()}
                {selectedCard === 'poblacional' && renderStatsModule()}
                {selectedCard === 'saber_pro' && renderSaberProStatsModule()}
                {selectedCard === 'recurso_humano' && renderRecursoHumanoStatsModule()}
                {selectedCard === 'internacionalizacion' && (
                  <InternacionalizacionLandingPage
                    user={user}
                    onBack={returnToCards}
                  />
                )}
                {selectedCard === 'gestion_riesgo_ambiente' && (
                  <RiesgoAmbienteLandingPage
                    user={user}
                    onBack={returnToCards}
                  />
                )}
                {selectedCard === 'registros_calificados_acreditacion' && renderRegistrosCalificadosModule()}
                {selectedCard === 'infraestructura_fisica' && (
                <InfraestructuraFisicaDashboard
                  user={user}
                  seriesRows={seriesRows}
                  canManage={
                    [ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role) ||
                    (user?.allowedInfraestructuraFisicaDashboards || []).includes('infraestructura_fisica_crud')
                  }
                  canViewStats={
                    [ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role) ||
                    (user?.allowedInfraestructuraFisicaDashboards || []).includes('infraestructura_fisica_estadistica')
                  }
                  canViewReports={
                    [ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role) ||
                    (user?.allowedInfraestructuraFisicaDashboards || []).includes('infraestructura_fisica_informes')
                  }
                  canView={
                    [ROLES.ADMINISTRADOR, ROLES.PLANEACION_ESTRATEGICA].includes(user?.role) ||
                    (user?.allowedInfraestructuraFisicaDashboards || []).some(k => k.startsWith('infraestructura_fisica'))
                  }
                  onBack={returnToCards}
                />
              )}
                {selectedCard === 'vicerrectoria_academica' && renderAcademicViceRectoryHub()}
                {selectedCard === 'vicerrectoria_financiera' && (
                  financialPanel === 'viaticos'
                    ? <ViaticosGestionDashboard user={user} onBack={() => setFinancialPanel('hub')} reviewSolicitudId={new URLSearchParams(location.search).get('solicitud')} reviewStage={new URLSearchParams(location.search).get('revision')} />
                    : renderFinancialHub()
                )}
                {selectedCard === 'oficina_juridica' && canAccessOficinaJuridica && (
                  <OficinaJuridicaLandingPage
                    user={user}
                    onBack={returnToCards}
                  />
                )}
                {selectedCard === 'gestion_procesos' && renderGestionProcesosModule()}
                {selectedCard === 'activity_monitor' && (
                  <Box>
                    <Stack direction="row" spacing={1} sx={{ mb: 2.5 }} alignItems="center">
                      <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={returnToCards}>
                        Volver a tarjetas
                      </Button>
                      <Chip label="Monitor de Actividad" color="primary" variant="outlined" />
                    </Stack>
                    <ActivityDashboard embedded />
                  </Box>
                )}
                {selectedCard === 'security_application' && canAccessSecurityApplication && (
                  <Box>
                    <Stack direction="row" spacing={1} sx={{ mb: 2.5 }} alignItems="center">
                      <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={returnToCards}>
                        Volver a tarjetas
                      </Button>
                      <Chip label="Gestión de Seguridad Aplicativa" color="primary" variant="outlined" />
                    </Stack>
                    <SecurityApplicationDashboard embedded />
                  </Box>
                )}
                {selectedCard === 'plan_accion' && (
                  <Box>
                    <Stack direction="row" spacing={1} sx={{ mb: 2.5 }} alignItems="center">
                      <Button variant="outlined" startIcon={<ArrowBackRoundedIcon />} onClick={returnToCards}>
                        Volver a tarjetas
                      </Button>
                      <Chip label="Plan de Acción" color="primary" variant="outlined" />
                    </Stack>
                    <PlaneacionEfectividad />
                  </Box>
                )}
          </>
        )}

        <Dialog
          open={registrosCalificadosEvidence.open}
          onClose={() => setRegistrosCalificadosEvidence((prev) => ({ ...prev, open: false }))}
          fullWidth
          maxWidth="md"
        >
          <DialogTitle sx={{ fontWeight: 900 }}>
            Evidencias coincidentes
          </DialogTitle>
          <DialogContent dividers>
            <Typography sx={{ color: '#475569', fontSize: 13, mb: 1.5 }}>
              {registrosCalificadosEvidence.row?.programaAcademico || ''} - solo se muestran archivos cuyo nombre coincide con Resolucion RC o Plan de Estudios.
            </Typography>
            {registrosCalificadosEvidence.loading ? (
              <Box sx={{ py: 5, textAlign: 'center' }}><CircularProgress /></Box>
            ) : (
              <Stack spacing={1.2}>
                {(registrosCalificadosEvidence.expected || []).map((name) => {
                  const file = (registrosCalificadosEvidence.files || []).find((item) => {
                    const cleanA = String(item.name || '').replace(/\.[A-Za-z0-9]{2,8}$/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
                    const cleanB = String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
                    return cleanA === cleanB;
                  });
                  return (
                    <Paper key={name} elevation={0} sx={{ p: 1.3, borderRadius: 2, border: '1px solid #e2e8f0', bgcolor: file ? '#f8fbff' : '#fff7ed' }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between">
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontWeight: 900, color: '#0f172a', fontSize: 13.5 }}>{name}</Typography>
                          <Typography sx={{ color: file ? '#166534' : '#92400e', fontWeight: 700, fontSize: 12 }}>
                            {file ? `Encontrado: ${file.name}` : 'No encontrado en la carpeta de Drive'}
                          </Typography>
                        </Box>
                        <Button
                          size="small"
                          variant="contained"
                          endIcon={<OpenInNewIcon />}
                          disabled={!file?.webViewLink}
                          onClick={() => window.open(file.webViewLink, '_blank', 'noopener,noreferrer')}
                          sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}
                        >
                          Abrir
                        </Button>
                      </Stack>
                    </Paper>
                  );
                })}
              </Stack>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRegistrosCalificadosEvidence((prev) => ({ ...prev, open: false }))}>Cerrar</Button>
          </DialogActions>
        </Dialog>

        <Dialog
          open={clearDialogOpen}
          onClose={() => !clearing && setClearDialogOpen(false)}
          fullWidth
          maxWidth="xs"
        >
          <DialogTitle>Validar eliminación de datos</DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ color: '#64748b', mb: 2 }}>
              Confirma con credenciales del administrador autenticado para eliminar la tabla seleccionada y su historial de cargues.
            </Typography>
            <Stack spacing={1.5}>
              <TextField
                label="Usuario o correo administrador"
                value={clearCredentials.identifier}
                onChange={(e) => setClearCredentials((prev) => ({ ...prev, identifier: e.target.value }))}
                fullWidth
                autoFocus
                disabled={clearing}
              />
              <TextField
                label="Contraseña"
                type="password"
                value={clearCredentials.password}
                onChange={(e) => setClearCredentials((prev) => ({ ...prev, password: e.target.value }))}
                fullWidth
                disabled={clearing}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') confirmClearDataset();
                }}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setClearDialogOpen(false)} disabled={clearing}>Cancelar</Button>
            <Button color="error" variant="contained" onClick={confirmClearDataset} disabled={clearing}>
              {clearing ? 'Validando...' : 'Confirmar y eliminar'}
            </Button>
          </DialogActions>
        </Dialog>

      </Box>
    </Fade>
  );
}

export default GestionInformacion;
