import ActionPlanDraftDialog from './meetingMinute/ActionPlanDraftDialog';
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Box, Drawer, AppBar, Toolbar, List, Typography, IconButton, ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem, Avatar, Chip, Divider, Tooltip, Collapse, Badge, useMediaQuery, useTheme } from '@mui/material';
import {
  Menu as MenuIcon, DashboardCustomize as DashboardIcon,
  Verified as CheckIcon, Logout as LogoutIcon, Settings as SettingsIcon,
  GroupOutlined as PeopleIcon, ManageSearch as ExploreIcon,
  Insights as InsightsIcon, Timeline as TimelineIcon, FactCheck as FactCheckIcon,
  ExpandLess as ExpandLessIcon, ExpandMore as ExpandMoreIcon,
  Storage as StorageIcon, QueryStats as QueryStatsIcon,
  Hub as HubIcon,
  Favorite as FavoriteIcon,
  AssignmentTurnedIn as AssignmentTurnedInIcon,
  ReceiptLong as ReceiptLongIcon,
  ChevronLeft as ChevronLeftIcon,
  MenuOpen as MenuOpenIcon,
  Gavel as GavelIcon
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS, ROLES } from '../constants/roles';
import VigiladaMineducacion from './VigiladaMineducacion';
import planAccionWorkflowService from '../services/planAccionWorkflowService';
import planMejoramientoService from '../services/planMejoramientoService';
import strategicPlanningService from '../services/strategicPlanningService';
import reporteSalidaService from '../services/reporteSalidaService';
import { getEstadoLegalizacion } from '../services/legalizacionViaticosService';
import oficinaJuridicaService from '../services/oficinaJuridicaService';
import NotificationBell from './NotificationBell';
import { isPlanWithinActiveSchedule } from '../utils/strategicPlanSchedule';

const FIXED_SECTION_ORDER = [
  'planeacion_estrategica',
  'gestion_informacion',
  'gestion_procesos',
  'administracion_sistema'
];

function DashboardLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, refreshProfile } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const [sidebarCollapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('siac_sidebar_collapsed') === 'true';
    } catch (_) {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem('siac_sidebar_collapsed', String(next)); } catch (_) {}
      return next;
    });
  };

  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
  const collapsed = isDesktop && sidebarCollapsed;
  const currentDrawerWidth = collapsed ? 72 : 280;

  useEffect(() => { setMobileOpen(false); }, [location.pathname, location.search, isDesktop]);
  const [openPlaneacionEstrategica, setOpenPlaneacionEstrategica] = useState(false);
  const [openGestionInformacion, setOpenGestionInformacion] = useState(false);
  const [openGestionProcesos, setOpenGestionProcesos] = useState(false);
  const [openAdministracionSistema, setOpenAdministracionSistema] = useState(false);
  const [planAccionPendientes, setPlanAccionPendientes] = useState(0);
  const [hasPlanAccionModulo, setHasPlanAccionModulo] = useState(false);
  const [executionPlanAccess, setExecutionPlanAccess] = useState(null);
  const [reposicionBadge, setReposicionBadge] = useState(null);
  const [legalizacionesPendientes, setLegalizacionesPendientes] = useState(0);
  const [juridicaBadge, setJuridicaBadge] = useState(0);
  const [juridicaForbidden, setJuridicaForbidden] = useState(false);

  const refrescarBadgeJuridica = useCallback(async () => {
    if (!user) return;
    const perms = [
      ...(Array.isArray(user?.allowedModules) ? user.allowedModules : []),
      ...(Array.isArray(user?.modulos_autorizados) ? user.modulos_autorizados : []),
      ...(Array.isArray(user?.modulePermissions) ? user.modulePermissions : []),
      ...(Array.isArray(user?.menuPermissions) ? user.menuPermissions : []),
      ...(Array.isArray(user?.permisosModulos) ? user.permisosModulos : []),
      ...(Array.isArray(user?.modules) ? user.modules : [])
    ].map((item) => typeof item === 'string' ? item : item?.module_key || item?.moduleKey || item?.key || '').filter(Boolean);

    if (!perms.some((k) => k === 'oficina_juridica' || k.startsWith('oficina_juridica.'))) {
      setJuridicaBadge(0);
      return;
    }

    try {
      const resp = await oficinaJuridicaService.stats();
      setJuridicaForbidden(false);
      if (resp?.success && resp?.data) {
        const count = Number(resp.data.vencidos || 0) + Number(resp.data.por_vencer || 0);
        setJuridicaBadge(count > 0 ? count : 0);
      }
    } catch (err) {
      setJuridicaBadge(0);
      if (err?.response?.status === 403) {
        setJuridicaForbidden(true);
        if (typeof refreshProfile === 'function') {
          refreshProfile();
        }
      }
    }
  }, [user, refreshProfile]);

  const refrescarBadgePlanAccion = useCallback(async () => {
    if (!user) return;
    try {
      let peiCount = 0;
      let hasPeiPlan = false;
      try {
        const peiResp = await strategicPlanningService.getMyActionPlans();
        const myPlans = Array.isArray(peiResp?.data) ? peiResp.data : (Array.isArray(peiResp) ? peiResp : []);
        const visiblePlans = myPlans.filter((p) =>
          ['owner_validation', 'active', 'monitoring'].includes(p.status) &&
          (p.is_within_schedule !== undefined ? p.is_within_schedule : isPlanWithinActiveSchedule(p))
        );
        hasPeiPlan = visiblePlans.length > 0;
        peiCount = visiblePlans.filter((p) => p.status === 'owner_validation').length;
      } catch (_) {}

      const totalBadge = peiCount;
      setPlanAccionPendientes(totalBadge);
      setHasPlanAccionModulo(hasPeiPlan);
    } catch (err) {
      setPlanAccionPendientes(0);
      setHasPlanAccionModulo(false);
    }
  }, [user]);

  const refrescarEjecucionAutoevaluacion = useCallback(async () => {
    if (!user) return;
    try { setExecutionPlanAccess(await planMejoramientoService.executionBadge()); }
    catch (_) { setExecutionPlanAccess(null); }
  }, [user]);

  const refrescarBadgeReposicion = useCallback(async () => {
    if (!user) return;
    try {
      const resp = await reporteSalidaService.getSeguimientoBadge();
      setReposicionBadge(resp?.data?.access || null);
    } catch (err) {
      setReposicionBadge(null);
    }
  }, [user]);

  const refrescarLegalizaciones = useCallback(async () => {
    if (!user) return;
    try {
      const response = await getEstadoLegalizacion();
      setLegalizacionesPendientes(Number(response?.active || 0));
    } catch (_) {
      setLegalizacionesPendientes(0);
    }
  }, [user]);

  useEffect(() => {
    refrescarBadgePlanAccion();
    refrescarEjecucionAutoevaluacion();
    refrescarBadgeReposicion();
    refrescarLegalizaciones();
    refrescarBadgeJuridica();
  }, [refrescarBadgePlanAccion, refrescarEjecucionAutoevaluacion, refrescarBadgeReposicion, refrescarLegalizaciones, refrescarBadgeJuridica, location.pathname]);

  useEffect(() => {
    const handleReposicionUpdated = () => refrescarBadgeReposicion();
    window.addEventListener('reposicion:updated', handleReposicionUpdated);
    return () => window.removeEventListener('reposicion:updated', handleReposicionUpdated);
  }, [refrescarBadgeReposicion]);

  useEffect(() => {
    const handlePlanAccionUpdated = () => refrescarBadgePlanAccion();
    window.addEventListener('plan_accion:updated', handlePlanAccionUpdated);
    window.addEventListener('focus', handlePlanAccionUpdated);
    return () => {
      window.removeEventListener('plan_accion:updated', handlePlanAccionUpdated);
      window.removeEventListener('focus', handlePlanAccionUpdated);
    };
  }, [refrescarBadgePlanAccion]);

  useEffect(() => {
    const handleLegalizacionUpdated = () => refrescarLegalizaciones();
    window.addEventListener('legalizacion:updated', handleLegalizacionUpdated);
    window.addEventListener('focus', handleLegalizacionUpdated);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refrescarLegalizaciones();
    }, 60000);
    return () => {
      window.removeEventListener('legalizacion:updated', handleLegalizacionUpdated);
      window.removeEventListener('focus', handleLegalizacionUpdated);
      window.clearInterval(timer);
    };
  }, [refrescarLegalizaciones]);

  useEffect(() => {
    const handleJuridicaPermsUpdated = async () => {
      setJuridicaForbidden(false);
      if (typeof refreshProfile === 'function') {
        await refreshProfile();
      }
      refrescarBadgeJuridica();
    };
    window.addEventListener('juridica:permissions-updated', handleJuridicaPermsUpdated);
    return () => {
      window.removeEventListener('juridica:permissions-updated', handleJuridicaPermsUpdated);
    };
  }, [refreshProfile, refrescarBadgeJuridica]);

  useEffect(() => {
    if (!user) return undefined;
    const timer = window.setInterval(refrescarEjecucionAutoevaluacion, 30000);
    return () => window.clearInterval(timer);
  }, [user, refrescarEjecucionAutoevaluacion]);

  useEffect(() => {
    if (!user) return undefined;
    const timer = window.setInterval(refrescarBadgeReposicion, 30000);
    return () => window.clearInterval(timer);
  }, [user, refrescarBadgeReposicion]);

  const normalizeMenuByBlocks = (items) => {
    if (!Array.isArray(items)) return [];
    const dashboardItems = items.filter((item) => !item.section && item.key === 'dashboard');
    const pinnedTopItems = items.filter((item) => !item.section && item.key !== 'dashboard' && item.pinnedTop);
    const nonDashboardTopItems = items.filter((item) => !item.section && item.key !== 'dashboard' && !item.pinnedTop);
    const sections = items.filter((item) => item.section);

    const rankSection = (section) => {
      const idx = FIXED_SECTION_ORDER.indexOf(section?.openKey);
      return idx === -1 ? FIXED_SECTION_ORDER.length : idx;
    };

    const orderedSections = [...sections].sort((a, b) => {
      const rankDiff = rankSection(a) - rankSection(b);
      if (rankDiff !== 0) return rankDiff;
      return String(a.section || '').localeCompare(String(b.section || ''));
    });

    return [...dashboardItems, ...pinnedTopItems, ...orderedSections, ...nonDashboardTopItems];
  };

  const handleLogout = () => {
    setAnchorEl(null);
    logout();
    navigate('/login');
  };

  const navigateFromMenu = (path) => {
    if (!path) return;
    setMobileOpen(false);
    window.location.assign(path);
  };

  const isActive = (path) => {
    const target = String(path || '');
    const [pathname, query] = target.split('?');
    if (location.pathname !== pathname) return false;
    if (!query) return true;
    const currentQuery = new URLSearchParams(location.search || '');
    const targetQuery = new URLSearchParams(query);
    return currentQuery.toString() === targetQuery.toString();
  };

  const isContextualActive = (item = {}) => {
    const path = String(item?.path || '');
    if (!path) return false;
    if (isActive(path)) return true;

    const currentParams = new URLSearchParams(location.search || '');
    const source = currentParams.get('source');
    const pathname = location.pathname;

    const isPlaneacionGpInfoParent = path.includes('/dashboard/planeacion-estrategica?view=gestion-procesos-informacion');
    const openedFromPlaneacionGpInfo =
      source === 'planeacion_gpinfo' || (source === 'planeacion' && pathname === '/dashboard/buscar-documentos');

    if (isPlaneacionGpInfoParent && openedFromPlaneacionGpInfo) {
      return true;
    }

    if (item.key === 'gestion_juridica') {
      if (pathname === '/dashboard/gestion-juridica' || pathname === '/dashboard/oficina-juridica') return true;
      if (pathname === '/dashboard/gestion-informacion' && currentParams.get('card') === 'oficina_juridica') return true;
    }

    return false;
  };

  const planeacionSectionItems = [
    {
      key: 'planeacion_efectividad',
      path: '/dashboard/planeacion-estrategica?view=planeacion-efectividad',
      label: 'Planeación y Efectividad',
      icon: <TimelineIcon />
    },
    {
      key: 'autoevaluacion',
      path: '/dashboard/planeacion-estrategica?view=autoevaluacion',
      label: 'Autoevaluación',
      icon: <FactCheckIcon />
    },
    {
      key: 'registros_calificados',
      path: '/dashboard/planeacion-estrategica?view=registros-calificados',
      label: 'Registros Calificados y Acreditación',
      icon: <CheckIcon />
    },
    {
      key: 'gestion_informacion',
      path: '/dashboard/planeacion-estrategica?view=gestion-procesos-informacion',
      label: 'Gestión por Procesos y la Información',
      icon: <HubIcon />
    }
  ];

  const adminMenuItems = [
    { key: 'dashboard', path: '/dashboard', label: 'Inicio', icon: <DashboardIcon /> },
    {
      section: 'Planeación Estratégica',
      collapsible: true,
      openKey: 'planeacion_estrategica',
      items: planeacionSectionItems
    },
    {
      section: 'Gestión de la Información',
      collapsible: true,
      openKey: 'gestion_informacion',
      items: [
        { key: 'gestion_informacion', path: '/dashboard/gestion-informacion?tab=gestion_bases', label: 'Gestión de Bases de Datos', icon: <StorageIcon /> },
        { key: 'gestion_informacion', path: '/dashboard/gestion-informacion?tab=estadistica', label: 'Tableros estadísticos', icon: <QueryStatsIcon /> }
      ]
    },
    {
      section: 'Administración del Sistema',
      collapsible: true,
      openKey: 'administracion_sistema',
      items: [
        { key: 'gestion_usuarios', path: '/dashboard/gestion-usuarios', label: 'Gestión de Usuarios', icon: <PeopleIcon /> }
      ]
    },
    {
      section: 'Gestión por Procesos',
      collapsible: true,
      openKey: 'gestion_procesos',
      items: [
        { key: 'aseguramiento_calidad', path: '/dashboard/aseguramiento-calidad', label: 'Administración del Sistema Documental', icon: <CheckIcon /> },
        { key: 'buscar_documentos', path: '/dashboard/buscar-documentos', label: 'Consulta de documentos', icon: <ExploreIcon /> }
      ]
    }
  ];

  const consultaMenuItems = [
    { key: 'dashboard', path: '/dashboard', label: 'Inicio', icon: <DashboardIcon /> },
    { key: 'buscar_documentos', path: '/dashboard/buscar-documentos', label: 'Consulta de documentos', icon: <ExploreIcon /> },
    { key: 'favoritos', path: '/dashboard/favoritos', label: 'Documentos Favoritos', icon: <FavoriteIcon /> }
  ];

  const planeacionMenuItems = [
    { key: 'dashboard', path: '/dashboard', label: 'Inicio', icon: <DashboardIcon /> },
    {
      section: 'Planeación Estratégica',
      collapsible: true,
      openKey: 'planeacion_estrategica',
      items: planeacionSectionItems
    },
    { key: 'buscar_documentos', path: '/dashboard/buscar-documentos', label: 'Consulta de documentos', icon: <ExploreIcon /> },
    { key: 'favoritos', path: '/dashboard?section=favoritos', label: 'Documentos Favoritos', icon: <FavoriteIcon /> }
  ];

  const planeacionEfectividadMenuItems = [
    { key: 'dashboard', path: '/dashboard', label: 'Inicio', icon: <DashboardIcon /> },
    { key: 'planeacion_efectividad', path: '/dashboard/planeacion-efectividad', label: 'Planeación y Efectividad', icon: <TimelineIcon /> },
    { key: 'buscar_documentos', path: '/dashboard/buscar-documentos', label: 'Consulta de documentos', icon: <ExploreIcon /> },
    { key: 'favoritos', path: '/dashboard?section=favoritos', label: 'Documentos Favoritos', icon: <FavoriteIcon /> }
  ];

  const autoevaluacionMenuItems = [
    { key: 'dashboard', path: '/dashboard', label: 'Inicio', icon: <DashboardIcon /> },
    { key: 'autoevaluacion', path: '/dashboard/autoevaluacion', label: 'Autoevaluación', icon: <FactCheckIcon /> },
    { key: 'buscar_documentos', path: '/dashboard/buscar-documentos', label: 'Consulta de documentos', icon: <ExploreIcon /> },
    { key: 'favoritos', path: '/dashboard?section=favoritos', label: 'Documentos Favoritos', icon: <FavoriteIcon /> }
  ];

  const registrosCalificadosMenuItems = [
    { key: 'dashboard', path: '/dashboard', label: 'Inicio', icon: <DashboardIcon /> },
    { key: 'registros_calificados', path: '/dashboard/planeacion-estrategica?view=registros-calificados', label: 'Registros Calificados y Acreditación', icon: <CheckIcon /> },
    { key: 'buscar_documentos', path: '/dashboard/buscar-documentos', label: 'Consulta de documentos', icon: <ExploreIcon /> },
    { key: 'favoritos', path: '/dashboard?section=favoritos', label: 'Documentos Favoritos', icon: <FavoriteIcon /> }
  ];

  const gestionInformacionMenuItems = [
    { key: 'dashboard', path: '/dashboard', label: 'Inicio', icon: <DashboardIcon /> },
    { key: 'gestion_informacion', path: '/dashboard/gestion-informacion', label: 'Gestión de la Información', icon: <InsightsIcon /> },
    { key: 'buscar_documentos', path: '/dashboard/buscar-documentos', label: 'Consulta de documentos', icon: <ExploreIcon /> },
    { key: 'favoritos', path: '/dashboard?section=favoritos', label: 'Documentos Favoritos', icon: <FavoriteIcon /> }
  ];

  const gestionProcesosMenuItems = [
    { key: 'dashboard', path: '/dashboard', label: 'Inicio', icon: <DashboardIcon /> },
    {
      section: 'Gestión por Procesos',
      collapsible: true,
      openKey: 'gestion_procesos',
      items: [
        { key: 'estadistica_documental', path: '/dashboard/gestion-informacion?tab=estadistica&module=gestion_procesos&panel=estadistica_documental', label: 'Estadística Documental', icon: <InsightsIcon /> },
        { key: 'estadisticas_formatos', path: '/dashboard/gestion-informacion?tab=estadistica&module=gestion_procesos&panel=estadisticas_formatos', label: 'Estadísticas de formatos', icon: <InsightsIcon /> },
        { key: 'aseguramiento_calidad', path: '/dashboard/aseguramiento-calidad', label: 'Administración del Sistema Documental', icon: <CheckIcon /> },
        { key: 'buscar_documentos', path: '/dashboard/buscar-documentos', label: 'Consulta de documentos', icon: <ExploreIcon /> },
        { key: 'gestion_usuarios', path: '/dashboard/gestion-usuarios', label: 'Gestión de Usuarios', icon: <PeopleIcon /> }
      ]
    }
  ];

  const assignedGestionInfoModules = Array.isArray(user?.allowedModules)
    ? user.allowedModules.map((key) => String(key || '').trim()).filter(Boolean)
    : [];
  const hasDatabaseCenterPermission = assignedGestionInfoModules.some((key) => key === 'gestion_bases_datos' || key.startsWith('gestion_bases_datos.'));
  const hasOtherGestionInfoPermission = assignedGestionInfoModules.some((key) => key !== 'gestion_bases_datos' && !key.startsWith('gestion_bases_datos.'));

  const menuCatalog = [
    { key: 'dashboard', path: '/dashboard', label: 'Inicio', icon: <DashboardIcon /> },
    { key: 'planeacion_estrategica', path: '/dashboard/planeacion-estrategica', label: 'Planeación Estratégica', icon: <InsightsIcon /> },
    { key: 'registros_calificados', path: '/dashboard/planeacion-estrategica?view=registros-calificados', label: 'Registros Calificados y Acreditación', icon: <CheckIcon /> },
    { key: 'aseguramiento_calidad', path: '/dashboard/aseguramiento-calidad', label: 'Administración del Sistema Documental', icon: <CheckIcon /> },
    {
      key: 'gestion_informacion',
      path: hasDatabaseCenterPermission && !hasOtherGestionInfoPermission
        ? '/dashboard/gestion-informacion?tab=gestion_bases'
        : '/dashboard/gestion-informacion',
      label: hasDatabaseCenterPermission && !hasOtherGestionInfoPermission
        ? 'Gestión de Bases de Datos'
        : 'Gestión de la Información',
      icon: hasDatabaseCenterPermission && !hasOtherGestionInfoPermission ? <StorageIcon /> : <InsightsIcon />
    },
    { key: 'planeacion_efectividad', path: '/dashboard/planeacion-efectividad', label: 'Planeación y Efectividad', icon: <TimelineIcon /> },
    { key: 'autoevaluacion', path: '/dashboard/autoevaluacion', label: 'Autoevaluación', icon: <FactCheckIcon /> },
    { key: 'gestion_usuarios', path: '/dashboard/gestion-usuarios', label: 'Gestión de Usuarios', icon: <PeopleIcon /> },
    { key: 'buscar_documentos', path: '/dashboard/buscar-documentos', label: 'Consulta de documentos', icon: <ExploreIcon /> },
    { key: 'favoritos', path: '/dashboard?section=favoritos', label: 'Documentos Favoritos', icon: <FavoriteIcon /> }
  ];

  let menuItems = consultaMenuItems;
  if (user?.role === ROLES.ADMINISTRADOR) menuItems = adminMenuItems;
  if (user?.role === ROLES.PLANEACION_ESTRATEGICA) menuItems = planeacionMenuItems;
  if (user?.role === ROLES.PLANEACION_EFECTIVIDAD) menuItems = planeacionEfectividadMenuItems;
  if (user?.role === ROLES.AUTOEVALUACION) menuItems = autoevaluacionMenuItems;
  if (user?.role === ROLES.REGISTROS_CALIFICADOS) menuItems = registrosCalificadosMenuItems;
  if (user?.role === ROLES.GESTION_INFORMACION) menuItems = gestionInformacionMenuItems;
  if (user?.role === ROLES.GESTION_PROCESOS) menuItems = gestionProcesosMenuItems;

  const explicitMenuPermissions = useMemo(() => {
    if (!Array.isArray(user?.menuPermissions)) return [];
    return user.menuPermissions.map((k) => String(k || '').trim()).filter(Boolean);
  }, [user?.menuPermissions]);

  const explicitProcesosDashboards = useMemo(() => {
    if (!Array.isArray(user?.allowedGestionProcesosDashboards)) return [];
    return user.allowedGestionProcesosDashboards.map((k) => String(k || '').trim()).filter(Boolean);
  }, [user?.allowedGestionProcesosDashboards]);

  if (explicitMenuPermissions.length > 0 && user?.role !== ROLES.ADMINISTRADOR) {
    const hasUserMgmt = explicitMenuPermissions.includes('gestion_usuarios') ||
      explicitProcesosDashboards.some((k) => k.startsWith('gestion_usuarios'));

    const otherAllowedModules = (Array.isArray(user?.allowedModules) ? user.allowedModules : [])
      .filter((k) => k !== 'oficina_juridica' && !k.startsWith('oficina_juridica.'));

    const hasRealGIModules = otherAllowedModules.length > 0 ||
      (Array.isArray(user?.allowedPoblacionalDashboards) && user.allowedPoblacionalDashboards.length > 0) ||
      (Array.isArray(user?.allowedSaberProDashboards) && user.allowedSaberProDashboards.length > 0) ||
      (Array.isArray(user?.allowedRecursoHumanoDashboards) && user.allowedRecursoHumanoDashboards.length > 0) ||
      (Array.isArray(user?.allowedInfraestructuraFisicaDashboards) && user.allowedInfraestructuraFisicaDashboards.length > 0) ||
      (Array.isArray(user?.allowedPlanAccionDashboards) && user.allowedPlanAccionDashboards.length > 0) ||
      (Array.isArray(user?.allowedInternacionalizacionDashboards) && user.allowedInternacionalizacionDashboards.length > 0) ||
      explicitProcesosDashboards.some((k) => !k.startsWith('gestion_usuarios'));

    const gestionProcesosBaseMenu = ['dashboard', 'aseguramiento_calidad', 'buscar_documentos', 'favoritos', 'gestion_usuarios'];
    let effectiveMenuPermissions = user?.role === ROLES.GESTION_PROCESOS
      ? [...new Set([...gestionProcesosBaseMenu, ...explicitMenuPermissions])]
      : [...explicitMenuPermissions];

    if (hasUserMgmt && !effectiveMenuPermissions.includes('gestion_usuarios')) {
      effectiveMenuPermissions.push('gestion_usuarios');
    }

    if (!hasRealGIModules) {
      effectiveMenuPermissions = effectiveMenuPermissions.filter((k) => k !== 'gestion_informacion');
    }

    menuItems = menuCatalog.filter((item) => effectiveMenuPermissions.includes(item.key));

    if (
      effectiveMenuPermissions.includes('gestion_informacion')
      && hasDatabaseCenterPermission
      && hasOtherGestionInfoPermission
    ) {
      const gestionInformacionIndex = menuItems.findIndex((item) => item.key === 'gestion_informacion');
      if (gestionInformacionIndex >= 0) {
        menuItems = [
          ...menuItems.slice(0, gestionInformacionIndex + 1),
          {
            key: 'gestion_bases_datos',
            path: '/dashboard/gestion-informacion?tab=gestion_bases',
            label: 'Gestión de Bases de Datos',
            icon: <StorageIcon />
          },
          ...menuItems.slice(gestionInformacionIndex + 1)
        ];
      }
    }

    if (user?.role === ROLES.ADMINISTRADOR) {
      const procesosKeys = ['aseguramiento_calidad', 'buscar_documentos'];
      const planeacionKeys = ['planeacion_estrategica', 'planeacion_efectividad', 'autoevaluacion', 'registros_calificados', 'gestion_informacion'];
      const adminSistemaKeys = ['gestion_usuarios'];
      const visibleChildren = adminMenuItems
        .filter((item) => item.section && item.openKey === 'gestion_procesos')
        .flatMap((section) => section.items)
        .filter((child) => explicitMenuPermissions.includes(child.key));
      const adminSistemaChildren = [
        { key: 'gestion_usuarios', path: '/dashboard/gestion-usuarios', label: 'Gestión de Usuarios', icon: <PeopleIcon /> }
      ].filter((child) => explicitMenuPermissions.includes(child.key));
      const planeacionChildren = planeacionSectionItems.filter((child) => effectiveMenuPermissions.includes(child.key));
      const giChildren = [
        { key: 'gestion_informacion', path: '/dashboard/gestion-informacion?tab=gestion_bases', label: 'Gestión de Bases de Datos', icon: <StorageIcon /> },
        { key: 'gestion_informacion', path: '/dashboard/gestion-informacion?tab=estadistica', label: 'Tableros estadísticos', icon: <QueryStatsIcon /> }
      ].filter((child) => explicitMenuPermissions.includes(child.key));

      menuItems = [
        ...menuItems.filter((item) => !procesosKeys.includes(item.key) && !planeacionKeys.includes(item.key) && !adminSistemaKeys.includes(item.key)),
        ...(planeacionChildren.length > 0
          ? [{
              section: 'Planeación Estratégica',
              collapsible: true,
              openKey: 'planeacion_estrategica',
              items: planeacionChildren
            }]
          : []),
        ...(adminSistemaChildren.length > 0
          ? [{
              section: 'Administración del Sistema',
              collapsible: true,
              openKey: 'administracion_sistema',
              items: adminSistemaChildren
            }]
          : []),
        ...(giChildren.length > 0
          ? [{
              section: 'Gestión de la Información',
              collapsible: true,
              openKey: 'gestion_informacion',
              items: giChildren
            }]
          : []),
        ...(visibleChildren.length > 0
          ? [{
              section: 'Gestión por Procesos',
              collapsible: true,
              openKey: 'gestion_procesos',
              items: visibleChildren
            }]
          : [])
      ];
    }

    if (user?.role === ROLES.PLANEACION_ESTRATEGICA) {
      const groupedKeys = ['planeacion_estrategica', 'planeacion_efectividad', 'autoevaluacion', 'registros_calificados', 'gestion_informacion'];
      const planeacionChildren = planeacionSectionItems.filter((child) => explicitMenuPermissions.includes(child.key));
      menuItems = [
        ...menuItems.filter((item) => !groupedKeys.includes(item.key)),
        ...(planeacionChildren.length > 0
          ? [{
              section: 'Planeación Estratégica',
              collapsible: true,
              openKey: 'planeacion_estrategica',
              items: planeacionChildren
            }]
          : [])
      ];
    }

    const actualProcesosDashboards = explicitProcesosDashboards.filter((k) => !k.startsWith('gestion_usuarios'));
    if (user?.role === ROLES.GESTION_PROCESOS || (user?.role === ROLES.CONSULTA && actualProcesosDashboards.length > 0)) {
      const procesosKeys = ['estadistica_documental', 'estadisticas_formatos', 'aseguramiento_calidad', 'buscar_documentos'];
      const visibleChildren = gestionProcesosMenuItems
        .filter((item) => item.section)
        .flatMap((section) => section.items)
        .filter((child) => (
          ['estadistica_documental', 'estadisticas_formatos'].includes(child.key)
            ? actualProcesosDashboards.includes(child.key) || user?.role === ROLES.GESTION_PROCESOS
            : child.key !== 'gestion_usuarios' && effectiveMenuPermissions.includes(child.key)
        ));

      menuItems = [
        ...menuItems.filter((item) => !procesosKeys.includes(item.key)),
        ...(visibleChildren.length > 0
          ? [{
              section: 'Gestión por Procesos',
              collapsible: true,
              openKey: 'gestion_procesos',
              items: visibleChildren
            }]
          : [])
      ];
    }
  }

  // === Inyección dinámica del módulo "Gestión Jurídica" ===
  const userPermList = [
    ...(Array.isArray(user?.allowedModules) ? user.allowedModules : []),
    ...(Array.isArray(user?.modulos_autorizados) ? user.modulos_autorizados : []),
    ...(Array.isArray(user?.modulePermissions) ? user.modulePermissions : []),
    ...(Array.isArray(user?.menuPermissions) ? user.menuPermissions : []),
    ...(Array.isArray(user?.permisosModulos) ? user.permisosModulos : []),
    ...(Array.isArray(user?.modules) ? user.modules : [])
  ].map((item) => typeof item === 'string' ? item : item?.module_key || item?.moduleKey || item?.key || '').filter(Boolean);

  const hasExplicitJuridicaPerm = userPermList.some((k) => k === 'oficina_juridica' || k.startsWith('oficina_juridica.'));

  // Control 100% estricto: SOLO se muestra el módulo si tiene el permiso activo en Gestión de Usuarios
  const canAccessJuridica = hasExplicitJuridicaPerm && !juridicaForbidden;

  if (canAccessJuridica) {
    const juridicaMenuItem = {
      key: 'gestion_juridica',
      path: '/dashboard/gestion-juridica',
      label: 'Gestión Jurídica',
      icon: <GavelIcon />,
      badge: juridicaBadge > 0 ? juridicaBadge : undefined
    };

    if (!menuItems.some((it) => it.key === 'gestion_juridica')) {
      const giIdx = menuItems.findIndex((it) => it.key === 'gestion_informacion' || (it.section && it.openKey === 'gestion_informacion'));
      if (giIdx >= 0) {
        menuItems = [
          ...menuItems.slice(0, giIdx + 1),
          juridicaMenuItem,
          ...menuItems.slice(giIdx + 1)
        ];
      } else {
        const inicioIdx = menuItems.findIndex((it) => it.key === 'dashboard');
        menuItems = inicioIdx >= 0
          ? [...menuItems.slice(0, inicioIdx + 1), juridicaMenuItem, ...menuItems.slice(inicioIdx + 1)]
          : [juridicaMenuItem, ...menuItems];
      }
    }
  }



  if (executionPlanAccess?.access && executionPlanAccess?.executionOnly) {
    const executionItem = {
      key: 'autoevaluacion_ejecucion',
      path: '/dashboard/autoevaluacion-ejecucion',
      label: executionPlanAccess.collaboratorOnly ? 'Tareas de Autoevaluación' : 'Ejecución Autoevaluación',
      icon: <AssignmentTurnedInIcon />,
      pinnedTop: true,
      badge: executionPlanAccess.pending > 0 ? executionPlanAccess.pending : undefined
    };
    const inicioIdx = menuItems.findIndex((item) => item.key === 'dashboard');
    menuItems = inicioIdx >= 0
      ? [...menuItems.slice(0, inicioIdx + 1), executionItem, ...menuItems.slice(inicioIdx + 1)]
      : [executionItem, ...menuItems];
  }

  if (legalizacionesPendientes > 0) {
    const item = {
      key: 'legalizacion_viaticos',
      path: '/dashboard/legalizacion-viaticos',
      label: 'Legalización de viáticos',
      icon: <ReceiptLongIcon />,
      badge: legalizacionesPendientes
    };
    const inicioIdx = menuItems.findIndex((entry) => entry.key === 'dashboard');
    menuItems = inicioIdx >= 0
      ? [...menuItems.slice(0, inicioIdx + 1), item, ...menuItems.slice(inicioIdx + 1)]
      : [item, ...menuItems];
  }

  // Para Planeación Estratégica: reemplazar "Planeación y Efectividad" (constructor de PyE)
  // por "Planes de Acción" (bandeja propia), siempre visible, con badge si hay pendientes.
  if (user?.role === ROLES.PLANEACION_ESTRATEGICA) {
    menuItems = menuItems.map((item) => {
      if (item.section && item.openKey === 'planeacion_estrategica') {
        const sinConstructor = item.items.filter(
          (c) => c.key !== 'planeacion_efectividad' && c.key !== 'plan_accion_revision'
        );
        return {
          ...item,
          items: [
            {
              key: 'planes_accion_revision',
              path: '/dashboard/plan-accion-revision',
              label: 'Planes de Acción',
              icon: <AssignmentTurnedInIcon />,
              badge: planAccionPendientes > 0 ? planAccionPendientes : undefined
            },
            ...sinConstructor
          ]
        };
      }
      return item;
    });
  }

  menuItems = normalizeMenuByBlocks(menuItems);

  // "Documentos Favoritos" se activa automáticamente cuando el usuario tiene "Consulta de documentos"
  const tieneBuscarDocs = menuItems.some(
    (it) => it.key === 'buscar_documentos' ||
    (Array.isArray(it.items) && it.items.some((c) => c.key === 'buscar_documentos'))
  );
  const yaTieneFavorito = menuItems.some(
    (it) => it.key === 'favoritos' ||
    (Array.isArray(it.items) && it.items.some((c) => c.key === 'favoritos'))
  );
  if (tieneBuscarDocs && !yaTieneFavorito) {
    menuItems = [...menuItems, { key: 'favoritos', path: '/dashboard?section=favoritos', label: 'Documentos Favoritos', icon: <FavoriteIcon /> }];
  }

  const mostrarReposicion = Boolean(reposicionBadge?.canViewReposicionModule);
  const vistaGlobalReposicion = Boolean(reposicionBadge?.canViewAllReposiciones);
  const totalReposiciones = vistaGlobalReposicion
    ? Number(reposicionBadge?.counts?.institutionalPending || 0)
    : Number(reposicionBadge?.counts?.ownPending || 0)
      + Number(reposicionBadge?.counts?.bossPending || 0);

  if (mostrarReposicion && totalReposiciones > 0) {
    const reposicionItem = { 
      key: 'tiempo_reponer', 
      path: '/dashboard/tiempo-reponer', 
      label: 'Tiempo por reponer', 
      icon: <AssignmentTurnedInIcon />,
      badge: totalReposiciones > 0 ? totalReposiciones : undefined
    };
    
    // Insert before Favoritos if it exists
    const favoritosIdx = menuItems.findIndex(it => it.key === 'favoritos');
    if (favoritosIdx >= 0) {
      menuItems = [
        ...menuItems.slice(0, favoritosIdx),
        reposicionItem,
        ...menuItems.slice(favoritosIdx)
      ];
    } else {
      menuItems = [...menuItems, reposicionItem];
    }
  }

  const hasExplicitMovilidadPerm = Boolean(
    (Array.isArray(user?.allowedModules) && user.allowedModules.includes('practica_integral_movilidad')) ||
    (Array.isArray(user?.modulos_autorizados) && user.modulos_autorizados.includes('practica_integral_movilidad')) ||
    (Array.isArray(user?.permissions) && user.permissions.includes('practica_integral_movilidad')) ||
    (Array.isArray(explicitMenuPermissions) && explicitMenuPermissions.includes('practica_integral_movilidad'))
  );

  const isMovilidadAuthorizedRole = Boolean(
    user?.role === ROLES.ADMINISTRADOR ||
    user?.role === ROLES.PLANEACION_ESTRATEGICA
  );

  const canAccessMovilidad = hasExplicitMovilidadPerm || isMovilidadAuthorizedRole;

  if (canAccessMovilidad) {
    const movilidadItem = {
      key: 'practica_integral_movilidad',
      path: '/dashboard/practica-integral-movilidad',
      label: 'Práctica Integral de Movilidad',
      icon: <AssignmentTurnedInIcon />
    };
    if (!menuItems.some((it) => it.key === 'practica_integral_movilidad')) {
      menuItems = [...menuItems, movilidadItem];
    }
  }

  // === Inyección dinámica del módulo "Plan de Acción" según rol y vigencia activa ===
  // Ubicado al final del menú (en el bloque de módulos individuales/solos, debajo de Práctica Integral de Movilidad)
  if (hasPlanAccionModulo) {
    if (user?.role !== ROLES.PLANEACION_ESTRATEGICA && user?.role !== ROLES.PLANEACION_EFECTIVIDAD) {
      const planAccionItem = {
        key: 'plan_accion_consulta',
        path: '/dashboard/plan-accion-mi-plan',
        label: 'Plan de Acción',
        icon: <AssignmentTurnedInIcon />,
        badge: planAccionPendientes > 0 ? planAccionPendientes : undefined
      };
      if (!menuItems.some((it) => it.key === 'plan_accion_consulta')) {
        menuItems = [...menuItems, planAccionItem];
      }
    }
  }

  const drawer = (
    <Box sx={{ height: '100dvh', display: 'flex', flexDirection: 'column', bgcolor: '#0f1f3a', overflow: 'hidden', transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}>
      <Toolbar
        sx={{
          bgcolor: '#0b1730',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: collapsed ? 0.5 : 1.1,
          px: collapsed ? 1 : 2,
          py: collapsed ? 1.5 : 2,
          minHeight: collapsed ? 80 : 228,
          height: collapsed ? 80 : 228,
          flexShrink: 0,
          boxSizing: 'border-box',
          position: 'relative',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
        }}
      >

        {!collapsed && (
          <>
            <Box
              sx={{
                width: 118,
                height: 118,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                mt: 1
              }}
            >
              <Box
                component="img"
                src="/Logo Universidad CESMAG.png"
                alt="Logo Universidad CESMAG"
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  display: 'block'
                }}
              />
            </Box>
            <Box sx={{ textAlign: 'center', lineHeight: 1.25, width: '100%' }}>
              <Typography
                component="div"
                sx={{
                  color: '#ffffff',
                  fontWeight: 800,
                  lineHeight: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  position: 'relative',
                  pt: 0.2
                }}
              >
                <Box sx={{
                  minWidth: 122,
                  px: 1.6,
                  py: 0.95,
                  borderRadius: 3,
                  border: '1px solid rgba(147,197,253,0.22)',
                  background: 'linear-gradient(180deg, rgba(15,32,64,0.86), rgba(8,18,39,0.34))',
                  boxShadow: '0 12px 30px rgba(2,8,23,0.24), inset 0 1px 0 rgba(255,255,255,0.07)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center'
                }}>
                  <Box component="span" sx={{
                    fontSize: 19,
                    letterSpacing: 1.5,
                    lineHeight: 1,
                    textTransform: 'uppercase',
                    color: '#ffffff',
                    textShadow: '0 2px 14px rgba(96,165,250,0.35)'
                  }}>
                    SIAC
                  </Box>
                  <Box component="span" sx={{
                    display: 'block',
                    mt: 0.75,
                    fontSize: 12,
                    fontWeight: 800,
                    letterSpacing: 1.8,
                    color: '#bfdbfe',
                    textTransform: 'uppercase'
                  }}>
                    UNICESMAG
                  </Box>
                  <Box sx={{
                    width: 54,
                    height: 2,
                    mt: 0.9,
                    borderRadius: 999,
                    background: 'linear-gradient(90deg, rgba(96,165,250,0), #93c5fd, rgba(96,165,250,0))'
                  }} />
                </Box>
              </Typography>
            </Box>
          </>
        )}

        {collapsed && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              mt: 3.5
            }}
          >
            <Box
              component="img"
              src="/Logo Universidad CESMAG.png"
              alt="Logo Universidad CESMAG"
              sx={{
                width: 32,
                height: 32,
                objectFit: 'contain'
              }}
            />
          </Box>
        )}
      </Toolbar>
      
      <Divider sx={{ borderColor: '#27406b', flexShrink: 0 }} />
      
      <List
        sx={{
          px: collapsed ? 1 : 2,
          py: 2,
          flex: '1 1 auto',
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          bgcolor: '#0f1f3a',
          scrollbarWidth: 'auto',
          scrollbarColor: 'auto',
          '@supports not selector(::-webkit-scrollbar)': { scrollbarWidth: 'auto', scrollbarColor: '#94a3b8 #0f1f3a' },
          '&::-webkit-scrollbar': { width: 10, height: 10 },
          '&::-webkit-scrollbar-track': { bgcolor: '#0f1f3a' },
          '&::-webkit-scrollbar-thumb': { bgcolor: '#94a3b8', borderRadius: 6, border: '2px solid #0f1f3a', '&:hover': { bgcolor: '#cbd5e1' } }
        }}
      >
        {menuItems.map((item) => {
          if (item.section) {
            const isSectionActive = Array.isArray(item.items) && item.items.some((child) => isContextualActive(child));
            const sectionOpen = item.openKey === 'gestion_procesos'
              ? openGestionProcesos
              : item.openKey === 'administracion_sistema'
                ? openAdministracionSistema
              : item.openKey === 'planeacion_estrategica'
                ? openPlaneacionEstrategica
              : item.openKey === 'gestion_informacion'
                ? openGestionInformacion
                : true;
            const sectionHighlighted = isSectionActive;

            if (collapsed) {
              return (
                <Box key={item.section} sx={{ my: 1.5 }}>
                  <Divider sx={{ borderColor: 'rgba(147,197,253,0.15)', mb: 1 }} />
                  {item.items.map((child) => {
                    const childActive = isContextualActive(child);
                    return (
                      <Tooltip key={child.path} title={`${item.section} • ${child.label}`} placement="right" arrow>
                        <ListItemButton
                          onClick={() => navigateFromMenu(child.path)}
                          disabled={Boolean(child.disabled)}
                          sx={{
                            mb: 1,
                            p: 0,
                            width: 48,
                            height: 48,
                            mx: 'auto',
                            borderRadius: 2.5,
                            justifyContent: 'center',
                            alignItems: 'center',
                            color: childActive ? '#ffffff' : '#d7e2f1',
                            background: childActive ? 'linear-gradient(135deg, #2563eb, #3b82f6)' : 'transparent',
                            boxShadow: childActive ? '0 4px 14px rgba(37,99,235,0.45)' : 'none',
                            transition: 'all 0.2s',
                            '&:hover': {
                              bgcolor: childActive ? '#2563eb' : '#1f3358',
                              transform: 'scale(1.08)'
                            }
                          }}
                        >
                          <ListItemIcon sx={{ color: 'inherit', minWidth: 0, justifyContent: 'center' }}>
                            {child.badge ? (
                              <Badge badgeContent={child.badge} color="error" overlap="circular" sx={{ '& .MuiBadge-badge': { fontSize: 9, minWidth: 14, height: 14, fontWeight: 800 } }}>
                                {child.icon}
                              </Badge>
                            ) : child.icon}
                          </ListItemIcon>
                        </ListItemButton>
                      </Tooltip>
                    );
                  })}
                </Box>
              );
            }

            return (
              <Box key={item.section} sx={{ mt: 1 }}>
                <ListItemButton
                  onClick={() => {
                    if (item.openKey === 'gestion_procesos') setOpenGestionProcesos((prev) => !prev);
                    if (item.openKey === 'gestion_informacion') setOpenGestionInformacion((prev) => !prev);
                    if (item.openKey === 'planeacion_estrategica') setOpenPlaneacionEstrategica((prev) => !prev);
                    if (item.openKey === 'administracion_sistema') setOpenAdministracionSistema((prev) => !prev);
                  }}
                  sx={{
                    borderRadius: 2,
                    color: sectionHighlighted ? 'white' : '#d7e2f1',
                    background: sectionHighlighted ? 'linear-gradient(90deg, rgba(37,99,235,0.28), rgba(59,130,246,0.16))' : 'transparent',
                    transition: 'all 0.2s',
                    '&:hover': { bgcolor: '#1f3358' }
                  }}
                >
                  <ListItemText
                    primary={item.section}
                    primaryTypographyProps={{
                      fontSize: 12,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: 0.8,
                      color: sectionHighlighted ? '#e2e8f0' : '#93a7c6'
                    }}
                  />
                  {item.collapsible ? (sectionOpen ? <ExpandLessIcon sx={{ color: '#93a7c6' }} /> : <ExpandMoreIcon sx={{ color: '#93a7c6' }} />) : null}
                </ListItemButton>
                <Collapse in={sectionOpen} timeout="auto" unmountOnExit>
                  <Box sx={{ mt: 1, bgcolor: '#0f1f3a' }}>
                    {item.items.map((child) => {
                      const childActive = isContextualActive(child);
                      return (
                        <ListItemButton
                          key={child.path}
                          onClick={() => navigateFromMenu(child.path)}
                          disabled={Boolean(child.disabled)}
                          sx={{
                            mb: 1,
                            borderRadius: 2,
                            color: childActive ? '#f8fafc' : '#d7e2f1',
                            background: childActive ? 'linear-gradient(90deg, rgba(37,99,235,0.35), rgba(59,130,246,0.22))' : 'transparent',
                            '&.Mui-disabled': {
                              opacity: 1,
                              color: '#8fa5c7',
                              background: 'transparent'
                            },
                            transition: 'all 0.2s',
                            '&:hover': {
                              bgcolor: childActive ? 'rgba(37,99,235,0.32)' : '#1f3358',
                              transform: 'translateX(4px)'
                            }
                          }}
                        >
                          <ListItemIcon sx={{ color: childActive ? '#e2e8f0' : '#9fb5d6', minWidth: 40 }}>
                            {child.badge ? (
                              <Badge badgeContent={child.badge} color="error" overlap="circular" sx={{ '& .MuiBadge-badge': { fontSize: 10, minWidth: 16, height: 16, fontWeight: 800 } }}>
                                {child.icon}
                              </Badge>
                            ) : child.icon}
                          </ListItemIcon>
                          <ListItemText
                            primary={child.label}
                            primaryTypographyProps={{ fontSize: 14, fontWeight: childActive ? 700 : 400 }}
                          />
                        </ListItemButton>
                      );
                    })}
                  </Box>
                </Collapse>
              </Box>
            );
          }

          if (collapsed) {
            const itemActive = isContextualActive(item);
            return (
              <Tooltip key={item.path} title={item.label} placement="right" arrow>
                <ListItemButton
                  onClick={() => navigateFromMenu(item.path)}
                  disabled={Boolean(item.disabled)}
                  sx={{
                    mb: 1,
                    p: 0,
                    width: 48,
                    height: 48,
                    mx: 'auto',
                    borderRadius: 2.5,
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: itemActive ? '#ffffff' : '#d7e2f1',
                    background: itemActive ? 'linear-gradient(135deg, #2563eb, #3b82f6)' : 'transparent',
                    boxShadow: itemActive ? '0 4px 14px rgba(37,99,235,0.45)' : 'none',
                    transition: 'all 0.2s',
                    '&:hover': {
                      bgcolor: itemActive ? '#2563eb' : '#1f3358',
                      transform: 'scale(1.08)'
                    }
                  }}
                >
                  <ListItemIcon sx={{ color: 'inherit', minWidth: 0, justifyContent: 'center' }}>
                    {item.badge ? (
                      <Badge badgeContent={item.badge} color="error" overlap="circular" sx={{ '& .MuiBadge-badge': { fontSize: 9, minWidth: 14, height: 14, fontWeight: 800 } }}>
                        {item.icon}
                      </Badge>
                    ) : item.icon}
                  </ListItemIcon>
                </ListItemButton>
              </Tooltip>
            );
          }

          return (
            <ListItemButton
              key={item.path}
              onClick={() => navigateFromMenu(item.path)}
              disabled={Boolean(item.disabled)}
              sx={{
                mb: 1,
                borderRadius: 2,
                color: isContextualActive(item) ? '#f8fafc' : '#d7e2f1',
                background: isContextualActive(item) ? 'linear-gradient(90deg, rgba(37,99,235,0.35), rgba(59,130,246,0.22))' : 'transparent',
                '&.Mui-disabled': {
                  opacity: 1,
                  color: '#8fa5c7',
                  background: 'transparent'
                },
                transition: 'all 0.2s',
                '&:hover': {
                  bgcolor: isContextualActive(item) ? 'rgba(37,99,235,0.32)' : '#1f3358',
                  transform: 'translateX(4px)'
                }
              }}
            >
              <ListItemIcon sx={{ color: isContextualActive(item) ? '#e2e8f0' : '#9fb5d6', minWidth: 40 }}>
                {item.badge ? (
                  <Badge badgeContent={item.badge} color="error" overlap="circular" sx={{ '& .MuiBadge-badge': { fontSize: 10, minWidth: 16, height: 16, fontWeight: 800 } }}>
                    {item.icon}
                  </Badge>
                ) : item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontSize: 14, fontWeight: isContextualActive(item) ? 700 : 400 }}
              />
            </ListItemButton>
          );
        })}
      </List>

      <Divider sx={{ borderColor: '#27406b', flexShrink: 0 }} />
      
      <Box sx={{ p: collapsed ? 1 : 2, flexShrink: 0 }}>
        {!collapsed ? (
          <Box sx={{ bgcolor: '#081227', borderRadius: 2, p: 2, border: '1px solid #1f3358' }}>
            <Typography variant="caption" sx={{ color: '#9fb5d6', display: 'block', mb: 1 }}>Usuario activo</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Avatar sx={{ width: 32, height: 32, bgcolor: '#3b82f6', fontSize: 14 }}>
                {user?.nombre?.charAt(0) || 'U'}
              </Avatar>
              <Box sx={{ flexGrow: 1 }}>
                <Typography sx={{ color: 'white', fontSize: 13, fontWeight: 500 }}>{user?.nombre}</Typography>
                <Chip 
                  label={ROLE_LABELS[user?.role] || user?.role || 'Sin rol'}
                  size="small" 
                  sx={{ height: 18, fontSize: 10, bgcolor: user?.role === 'administrador' ? '#10b981' : '#6366f1', color: 'white' }} 
                />
              </Box>
            </Box>
          </Box>
        ) : (
          <Tooltip title={`${user?.nombre || 'Usuario'} • ${ROLE_LABELS[user?.role] || user?.role || 'Sin rol'}`} placement="right" arrow>
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 0.5 }}>
              <Avatar sx={{ width: 36, height: 36, bgcolor: '#3b82f6', fontSize: 14, border: '2px solid #1f3358' }}>
                {user?.nombre?.charAt(0) || 'U'}
              </Avatar>
            </Box>
          </Tooltip>
        )}
      </Box>

      {/* Sello Vigilada MINEDUCACIÓN */}
      {!collapsed && (
        <Box sx={{ pb: 1.8, pt: 0.5, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
          <VigiladaMineducacion variant="dark" size="sm" />
        </Box>
      )}
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', width: '100%', minWidth: 0 }}>
      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: { lg: `calc(100% - ${currentDrawerWidth}px)` },
          ml: { lg: `${currentDrawerWidth}px` },
          bgcolor: 'white',
          borderBottom: '1px solid #e2e8f0',
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1), margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
        }}
      >
        <Toolbar variant="dense" sx={{ minHeight: 56 }}>
          <IconButton color="primary" edge="start" onClick={() => setMobileOpen(!mobileOpen)} sx={{ mr: 2, display: { xs: 'flex', lg: 'none' } }}>
            <MenuIcon />
          </IconButton>

          <Tooltip title={collapsed ? "Expandir menú lateral" : "Encoger menú lateral"} placement="bottom" arrow>
            <IconButton
              onClick={toggleCollapsed}
              sx={{
                display: { xs: 'none', lg: 'inline-flex' },
                mr: 2,
                color: '#1e3a8a',
                bgcolor: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: 2,
                p: 0.85,
                boxShadow: '0 2px 6px rgba(37,99,235,0.12)',
                '&:hover': {
                  bgcolor: '#dbeafe',
                  borderColor: '#93c5fd',
                  color: '#1d4ed8',
                  transform: 'scale(1.05)'
                },
                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
              }}
              size="small"
            >
              {collapsed ? <MenuOpenIcon fontSize="small" /> : <ChevronLeftIcon fontSize="small" />}
            </IconButton>
          </Tooltip>

          <Box sx={{ flexGrow: 1 }} />
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <NotificationBell />
            <Tooltip title="Configuración">
              <IconButton size="small" sx={{ color: '#64748b' }}>
                <SettingsIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Mi cuenta">
              <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ p: 0 }}>
                <Avatar sx={{ width: 36, height: 36, bgcolor: '#3b82f6' }}>
                  {user?.nombre?.charAt(0) || 'U'}
                </Avatar>
              </IconButton>
            </Tooltip>
          </Box>
          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)} transformOrigin={{ horizontal: 'right', vertical: 'top' }} anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}>
            <MenuItem disabled>
              <Box>
                <Typography variant="subtitle2">{user?.nombre}</Typography>
                <Typography variant="caption" color="text.secondary">{user?.email}</Typography>
              </Box>
            </MenuItem>
            <Divider />
            <MenuItem onClick={handleLogout}>
              <LogoutIcon sx={{ mr: 1, fontSize: 20 }} />
              Cerrar Sesión
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      
      <Box component="nav" sx={{ width: { lg: currentDrawerWidth }, flexShrink: { lg: 0 }, transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(!mobileOpen)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', lg: 'none' },
            '& .MuiDrawer-paper': { width: 280, maxWidth: 'calc(100vw - 24px)', border: 'none', bgcolor: '#0f1f3a' }
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', lg: 'block' },
            '& .MuiDrawer-paper': {
              width: currentDrawerWidth,
              border: 'none',
              bgcolor: '#0f1f3a',
              overflowX: 'hidden',
              transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
            }
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      
      <Box
        component="main"
        sx={{
          flex: '1 1 0%',
          minWidth: 0,
          maxWidth: '100%',
          p: { xs: 1.5, sm: 2, md: 2.5, lg: 3 },
          width: { lg: `calc(100% - ${currentDrawerWidth}px)` },
          bgcolor: '#f8fafc',
          minHeight: '100vh',
          boxSizing: 'border-box',
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
        }}
      >
        <Toolbar variant="dense" />
        <Outlet />
        <ActionPlanDraftDialog />
      </Box>
    </Box>
  );
}

export default DashboardLayout;
