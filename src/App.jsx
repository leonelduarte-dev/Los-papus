import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  TextField,
  Toolbar,
} from '@mui/material';
import AddLocationAltOutlinedIcon from '@mui/icons-material/AddLocationAltOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import ConstructionRoundedIcon from '@mui/icons-material/ConstructionRounded';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import FmdGoodOutlinedIcon from '@mui/icons-material/FmdGoodOutlined';
import ImageOutlinedIcon from '@mui/icons-material/ImageOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import MyLocationRoundedIcon from '@mui/icons-material/MyLocationRounded';
import PendingActionsRoundedIcon from '@mui/icons-material/PendingActionsRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { createComment, createReport, fetchReports } from './api.js';

const communities = [
  'Angostura Centro', 'Alhuey', 'La Reforma', 'Gato de Lara', 'Palmitas',
  'Batury', 'Chinitos', 'Campo Plata', 'Otra comunidad',
];

function getCoordinates(report) {
  const latitude = Number(report.latitude);
  const longitude = Number(report.longitude);
  if (report.latitude !== null && report.latitude !== undefined
    && report.longitude !== null && report.longitude !== undefined
    && String(report.latitude).trim() !== '' && String(report.longitude).trim() !== ''
    && Number.isFinite(latitude) && Number.isFinite(longitude)
    && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180) {
    return { latitude, longitude };
  }
  const match = String(report.location || '').match(/^\s*(-?\d+(?:\.\d+)?)\s*°?\s*([NS])?\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*°?\s*([EWO])?\s*$/i);
  if (!match) return null;
  let parsedLatitude = Number(match[1]);
  let parsedLongitude = Number(match[3]);
  if (match[2]?.toUpperCase() === 'S') parsedLatitude = -Math.abs(parsedLatitude);
  if (['W', 'O'].includes(match[4]?.toUpperCase())) parsedLongitude = -Math.abs(parsedLongitude);
  if (parsedLatitude < -90 || parsedLatitude > 90 || parsedLongitude < -180 || parsedLongitude > 180) return null;
  return { latitude: parsedLatitude, longitude: parsedLongitude };
}

function scrollTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function Brand({ compact = false }) {
  return (
    <a className={`brand ${compact ? 'brand-compact' : ''}`} href="#inicio" aria-label="Bache Report Angostura, inicio">
      <span className="brand-mark"><FmdGoodOutlinedIcon /></span>
      <span className="brand-name">Bache<span>Report</span><small>ANGOSTURA · SINALOA</small></span>
    </a>
  );
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const links = [['#reportes', 'Reportes'], ['#mapa', 'Mapa'], ['#estadisticas', 'Estadísticas'], ['#informacion', 'Nosotros']];
  return (
    <AppBar position="sticky" elevation={0} className="topbar">
      <Container maxWidth="lg">
        <Toolbar disableGutters className="toolbar">
          <Brand />
          <nav className={`nav-links ${menuOpen ? 'nav-open' : ''}`} aria-label="Navegación principal">
            {links.map(([href, label]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
          </nav>
          <Button className="nav-cta" variant="contained" onClick={() => { scrollTo('reportar'); setMenuOpen(false); }}>
            <AddLocationAltOutlinedIcon /> Reportar bache
          </Button>
          <IconButton className="menu-toggle" aria-label="Abrir menú" onClick={() => setMenuOpen(!menuOpen)}><MenuRoundedIcon /></IconButton>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

function Hero({ reports }) {
  return (
    <section className="hero-section" id="inicio">
      <Container maxWidth="lg" className="hero-container">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> UNA COMUNIDAD QUE SE MUEVE</div>
          <h1>Calles más seguras,<br /><span>comunidad más fuerte.</span></h1>
          <p>Tu reporte hace la diferencia. Ayúdanos a identificar los baches de Angostura y dar seguimiento a cada mejora.</p>
          <div className="hero-actions">
            <Button className="hero-button" variant="contained" onClick={() => scrollTo('reportar')}>Reportar un bache <ArrowForwardRoundedIcon /></Button>
            <Button className="text-button" onClick={() => scrollTo('reportes')}>Ver reportes <VisibilityOutlinedIcon /></Button>
          </div>
          <div className="hero-note">
            <div className="avatar-stack"><Avatar>👋</Avatar><Avatar>🚗</Avatar><Avatar>🌵</Avatar></div>
            <span><strong>{reports.length} reportes comunitarios</strong><br />Cada aviso ayuda a mejorar el camino.</span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-photo">
            <div className="photo-shade" />
            <div className="photo-caption"><span className="caption-pin"><FmdGoodOutlinedIcon /></span><span><b>Angostura, Sinaloa</b><small>La comunidad en acción</small></span></div>
            <div className="floating-card"><span className="float-icon"><CheckCircleOutlineRoundedIcon /></span><span><b>Tu voz cuenta</b><small>Reportar toma menos de 2 min</small></span></div>
          </div>
          <div className="hero-stamp"><span>JUNTOS</span><b>HACEMOS</b><span>CAMINO</span><small>ANGOSTURA · SINALOA</small></div>
        </div>
      </Container>
      <div className="hero-bottom-line" />
    </section>
  );
}

function SectionHeading({ eyebrow, title, highlight, description, action }) {
  return (
    <div className="section-heading">
      <div><span className="section-eyebrow">{eyebrow}</span><h2>{title} <em>{highlight}</em></h2>{description && <p>{description}</p>}</div>
      {action}
    </div>
  );
}

function ReportForm({ onSubmit, notify }) {
  const [form, setForm] = useState({ street: '', community: '', description: '', location: '' });
  const [image, setImage] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);
  const setField = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };
  const useLocation = () => {
    if (!navigator.geolocation) {
      notify('Este navegador no permite obtener la ubicación. Puedes escribirla manualmente.', 'warning');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setForm((current) => ({ ...current, location: `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}` })),
      () => notify('No se pudo obtener tu ubicación. Revisa los permisos o escríbela manualmente.', 'error'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };
  const chooseImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Selecciona un archivo de imagen válido.', 'error');
      event.target.value = '';
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      notify('La fotografía debe estar en formato JPG, PNG o WebP.', 'error');
      event.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      notify('La fotografía debe pesar menos de 2 MB.', 'warning');
      event.target.value = '';
      return;
    }
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
    setFileName(file.name);
  };
  const submit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.street.trim()) nextErrors.street = 'Escribe el nombre de la calle.';
    if (!form.community) nextErrors.community = 'Selecciona una colonia o comunidad.';
    if (form.description.trim().length < 10) nextErrors.description = 'Cuéntanos un poco más (mínimo 10 caracteres).';
    if (!getCoordinates({ location: form.location })) nextErrors.location = 'Usa tu ubicación actual o escribe latitud y longitud válidas.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      notify('Revisa los campos marcados para poder enviar el reporte.', 'error');
      return;
    }
    setBusy(true);
    try {
      const coordinates = getCoordinates({ location: form.location });
      const saved = await onSubmit({ ...form, ...coordinates, street: form.street.trim(), description: form.description.trim(), image });
      if (!saved) return;
      setForm({ street: '', community: '', description: '', location: '' });
      setImage('');
      setImagePreview('');
      setFileName('');
      event.target.reset();
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="report-section anchor-section" id="reportar">
      <Container maxWidth="lg">
        <div className="form-layout">
          <div className="form-intro">
            <span className="section-eyebrow">TU REPORTE IMPORTA</span>
            <h2>Ayúdanos a<br /><em>mejorar el camino.</em></h2>
            <p>Comparte los detalles del bache para registrarlo y que la comunidad pueda consultar su seguimiento.</p>
            <div className="privacy-note"><ShieldOutlinedIcon /><span><b>Tu información, protegida</b><small>Solo pedimos los datos necesarios para ubicar el problema.</small></span></div>
            <div className="steps-note"><span>01</span><span>Describe</span><i /><span>02</span><span>Ubica</span><i /><span>03</span><span>Comparte</span></div>
          </div>
          <Card className="form-card" elevation={0}>
            <CardContent>
              <div className="form-card-title"><span className="form-icon"><AddLocationAltOutlinedIcon /></span><div><h3>Nuevo reporte</h3><p>Los campos con * son obligatorios</p></div></div>
              <form onSubmit={submit} noValidate>
                <TextField fullWidth label="Calle o avenida *" placeholder="Ej. Blvd. 16 de Septiembre" value={form.street} onChange={setField('street')} error={Boolean(errors.street)} helperText={errors.street} />
                <FormControl fullWidth error={Boolean(errors.community)}>
                  <InputLabel id="community-label">Colonia o comunidad *</InputLabel>
                  <Select labelId="community-label" label="Colonia o comunidad *" value={form.community} onChange={setField('community')} displayEmpty>
                    <MenuItem value="" disabled>Selecciona una comunidad</MenuItem>
                    {communities.map((community) => <MenuItem value={community} key={community}>{community}</MenuItem>)}
                  </Select>
                  {errors.community && <span className="field-error">{errors.community}</span>}
                </FormControl>
                <TextField fullWidth multiline minRows={3} label="¿Qué sucede? *" placeholder="Describe el tamaño, ubicación exacta o algún punto de referencia..." value={form.description} onChange={setField('description')} error={Boolean(errors.description)} helperText={errors.description || 'Incluye detalles que ayuden a encontrar el bache.'} />
                <div className="location-row">
                  <TextField fullWidth label="Coordenadas *" placeholder="Ej. 25.365, -108.155" value={form.location} onChange={setField('location')} error={Boolean(errors.location)} helperText={errors.location || 'Usa latitud, longitud o tu ubicación GPS para colocar el reporte en el mapa.'} InputProps={{ startAdornment: <InputAdornment position="start"><FmdGoodOutlinedIcon className="input-pin" /></InputAdornment> }} />
                  <Button className="location-button" onClick={useLocation} aria-label="Usar mi ubicación"><MyLocationRoundedIcon /></Button>
                </div>
                <input id="photo-upload" className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} />
                <label className={`upload-box ${image ? 'has-image' : ''}`} htmlFor="photo-upload">
                  {imagePreview ? <img src={imagePreview} alt="Vista previa del bache" /> : <span className="upload-icon"><ImageOutlinedIcon /></span>}
                  <span className="upload-copy"><b>{fileName || 'Agrega una fotografía'}</b><small>{image ? 'Toca para cambiar la foto' : 'Una imagen ayuda a dimensionar el problema · Opcional'}</small></span>
                  {image && <IconButton className="remove-photo" aria-label="Quitar fotografía" onClick={(event) => { event.preventDefault(); setImage(''); setImagePreview(''); setFileName(''); document.getElementById('photo-upload').value = ''; }}><CloseRoundedIcon /></IconButton>}
                </label>
                <Button type="submit" fullWidth className="submit-button" variant="contained" disabled={busy}>{busy ? 'Enviando...' : 'Enviar reporte'} <SendRoundedIcon /></Button>
                <div className="form-footnote"><ShieldOutlinedIcon /> Reporte comunitario · Datos compartidos</div>
              </form>
            </CardContent>
          </Card>
        </div>
      </Container>
    </section>
  );
}

function StatusChip({ status }) {
  const className = status === 'Reparado' || status === 'Atendido' ? 'status-done'
    : status === 'En revisión' ? 'status-review' : 'status-pending';
  return <Chip className={`status-chip ${className}`} label={<><span className="status-dot" />{status}</>} size="small" />;
}

function ReportCard({ report, onComment }) {
  const [author, setAuthor] = useState('');
  const [comment, setComment] = useState('');
  const date = new Date(report.createdAt).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
  const comments = Array.isArray(report.comments) ? report.comments : [];
  const submitComment = async (event) => {
    event.preventDefault();
    if (!comment.trim()) return;
    if (await onComment(report.id, { author: author.trim() || 'Vecino/a', text: comment.trim() })) {
      setAuthor('');
      setComment('');
    }
  };
  return (
    <Card className="report-card" elevation={0}>
      <div className="report-image" style={report.image ? { backgroundImage: `url("${report.image}")` } : undefined}>
        {!report.image && <div className="image-placeholder"><FmdGoodOutlinedIcon /><span>Angostura, Sinaloa</span></div>}
        <StatusChip status={report.status} />
      </div>
      <CardContent className="report-card-content">
        <div className="report-meta"><span>{report.code || `BA-${String(report.id).padStart(6, '0')}`}</span><span>{date}</span></div>
        <h3>{report.street}</h3>
        <div className="report-place"><FmdGoodOutlinedIcon />{report.community}</div>
        <p>{report.description}</p>
        <Divider />
        <div className="report-location"><AddLocationAltOutlinedIcon /><span>{report.location}</span></div>
        <div className="report-comments">
          <h4><ChatBubbleOutlineRoundedIcon /> Opiniones <span>{comments.length}</span></h4>
          {comments.length
            ? <div className="comment-list">{comments.map((item) => (
              <div className="comment-item" key={item.id}>
                <b>{item.author}</b>
                <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })}</time>
                <p>{item.text}</p>
              </div>
            ))}</div>
            : <p className="no-comments">Todavía no hay opiniones. ¡Sé la primera persona en comentar!</p>}
          <form className="comment-form" onSubmit={submitComment}>
            <TextField fullWidth size="small" label="Tu nombre (opcional)" value={author} onChange={(event) => setAuthor(event.target.value)} inputProps={{ maxLength: 60 }} />
            <TextField fullWidth size="small" multiline minRows={2} label="Comparte tu opinión *" value={comment} onChange={(event) => setComment(event.target.value)} inputProps={{ maxLength: 500 }} required />
            <Button type="submit" className="comment-submit" disabled={!comment.trim()}><SendRoundedIcon /> Comentar</Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
}

function Reports({ reports, onComment }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('Todos');
  const filtered = useMemo(() => reports.filter((report) => {
    const matchesText = `${report.street} ${report.community} ${report.description}`.toLowerCase().includes(query.toLowerCase());
    return matchesText && (status === 'Todos' || report.status === status);
  }), [reports, query, status]);
  return (
    <section className="reports-section anchor-section" id="reportes">
      <Container maxWidth="lg">
        <SectionHeading eyebrow="EN NUESTRAS CALLES" title="Reportes de la" highlight="comunidad" description="Consulta los reportes compartidos y conoce su estado." action={<Button className="outline-button" onClick={() => scrollTo('reportar')}> <AddLocationAltOutlinedIcon /> Nuevo reporte</Button>} />
        <div className="report-filters">
          <TextField value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por calle, colonia..." aria-label="Buscar reportes" InputProps={{ startAdornment: <InputAdornment position="start"><SearchRoundedIcon /></InputAdornment> }} />
          <FormControl className="filter-select"><InputLabel id="filter-status-label">Estado</InputLabel><Select labelId="filter-status-label" value={status} label="Estado" onChange={(event) => setStatus(event.target.value)}>{['Todos', 'Pendiente', 'En revisión', 'En proceso', 'Reparado'].map((value) => <MenuItem value={value} key={value}>{value}</MenuItem>)}</Select></FormControl>
        </div>
        {filtered.length ? <div className="reports-grid">{filtered.map((report) => <ReportCard key={report.id} report={report} onComment={onComment} />)}</div> : <div className="empty-state"><SearchRoundedIcon /><b>No encontramos reportes</b><span>Prueba con otra búsqueda o cambia el filtro.</span></div>}
        <div className="results-note">Mostrando {filtered.length} de {reports.length} reportes · Información compartida con el servidor</div>
      </Container>
    </section>
  );
}

function MapSection({ reports }) {
  const mapElement = useRef(null);
  const mapInstance = useRef(null);
  const markersLayer = useRef(null);

  useEffect(() => {
    const map = L.map(mapElement.current).setView([25.365, -108.155], 10);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    markersLayer.current = L.layerGroup().addTo(map);
    mapInstance.current = map;
    return () => {
      map.remove();
      mapInstance.current = null;
      markersLayer.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstance.current;
    const layer = markersLayer.current;
    if (!map || !layer) return;
    layer.clearLayers();
    const locatedReports = reports.map((report) => ({ report, coordinates: getCoordinates(report) })).filter(({ coordinates }) => coordinates);
    locatedReports.forEach(({ report, coordinates }) => {
      const markerColor = report.status === 'Reparado' || report.status === 'Atendido' ? '#63a884' : report.status === 'En revisión' ? '#9c83c0' : '#e4ac54';
      const marker = L.circleMarker([coordinates.latitude, coordinates.longitude], {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: markerColor,
        fillOpacity: 1,
      }).addTo(layer);
      const popup = document.createElement('div');
      const title = document.createElement('b');
      title.textContent = report.street;
      const community = document.createElement('p');
      community.textContent = report.community;
      const status = document.createElement('span');
      status.textContent = `${report.status} · ${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`;
      popup.append(title, community, status);
      marker.bindPopup(popup);
    });
    if (locatedReports.length === 1) {
      const { latitude, longitude } = locatedReports[0].coordinates;
      map.setView([latitude, longitude], 15);
    } else if (locatedReports.length > 1) {
      const bounds = L.latLngBounds(locatedReports.map(({ coordinates }) => [coordinates.latitude, coordinates.longitude]));
      map.fitBounds(bounds, { padding: [35, 35], maxZoom: 13 });
    }
  }, [reports]);

  return (
    <section className="map-section anchor-section" id="mapa">
      <Container maxWidth="lg">
        <SectionHeading eyebrow="UBICACIÓN DE REPORTES" title="Cada punto" highlight="cuenta." description="Explora las ubicaciones de los reportes sobre un mapa real." />
        <div className="map-layout">
          <div ref={mapElement} className="map-canvas real-map" role="application" aria-label="Mapa interactivo con ubicaciones de reportes de baches" />
          <aside className="map-aside">
            <span className="section-eyebrow">ANGOSTURA Y SUS COMUNIDADES</span>
            <h3>La información<br />nos une.</h3>
            <p>El mapa usa OpenStreetMap. Cada marcador se coloca con las coordenadas del reporte; selecciona un punto para ver su calle, estado y ubicación.</p>
            <div className="map-legend"><span><i className="legend-pending" />Pendiente</span><span><i className="legend-review" />En revisión</span><span><i className="legend-done" />Reparado</span></div>
            <Button className="map-link" onClick={() => scrollTo('reportes')}>Explorar reportes <ArrowForwardRoundedIcon /></Button>
          </aside>
        </div>
      </Container>
    </section>
  );
}

function Statistics({ reports }) {
  const counts = [
    { title: 'Reportes recibidos', value: reports.length, icon: <TrendingUpRoundedIcon />, tone: 'blue' },
    { title: 'Pendientes', value: reports.filter((r) => r.status === 'Pendiente').length, icon: <PendingActionsRoundedIcon />, tone: 'orange' },
    { title: 'En revisión', value: reports.filter((r) => r.status === 'En revisión').length, icon: <VisibilityOutlinedIcon />, tone: 'purple' },
    { title: 'Reparados', value: reports.filter((r) => r.status === 'Reparado' || r.status === 'Atendido').length, icon: <CheckCircleOutlineRoundedIcon />, tone: 'green' },
  ];
  return (
    <section className="stats-section anchor-section" id="estadisticas">
      <Container maxWidth="lg">
        <SectionHeading eyebrow="TRANSPARENCIA COMUNITARIA" title="Cada reporte" highlight="suma." description="Seguimiento claro para que la comunidad conozca el avance." />
        <div className="stats-grid">{counts.map((item) => <Card className={`stat-card ${item.tone}`} elevation={0} key={item.title}><div className="stat-top"><span className="stat-icon">{item.icon}</span><span className="stat-trend">EN TOTAL</span></div><b className="stat-number">{item.value.toString().padStart(2, '0')}</b><span className="stat-title">{item.title}</span></Card>)}</div>
        <p className="stats-footnote"><InfoOutlinedIcon /> Estadísticas calculadas a partir de los datos guardados en este navegador.</p>
      </Container>
    </section>
  );
}

function About() {
  return (
    <section className="about-section anchor-section" id="informacion">
      <Container maxWidth="lg">
        <div className="about-panel">
          <div className="about-icon"><FavoriteBorderRoundedIcon /></div>
          <div className="about-copy"><span className="section-eyebrow">HECHO PARA NUESTRA COMUNIDAD</span><h2>Una calle mejor<br />empieza <em>contigo.</em></h2><p>Bache Report Angostura es una iniciativa comunitaria para registrar y consultar problemas en las calles. Facilita compartir información y dar visibilidad a cada reporte.</p><div className="about-features"><span><CheckCircleOutlineRoundedIcon />Registro fácil</span><span><CheckCircleOutlineRoundedIcon />Seguimiento visible</span><span><CheckCircleOutlineRoundedIcon />Datos compartidos</span></div></div>
          <div className="about-note"><ConstructionRoundedIcon /><b>Importante</b><span>Esta aplicación es una demostración independiente. No es un canal oficial ni envía reportes al Ayuntamiento.</span></div>
        </div>
      </Container>
    </section>
  );
}

function Footer() {
  return <footer className="footer"><Container maxWidth="lg"><div className="footer-main"><Brand compact /><span>Una iniciativa comunitaria para imaginar mejores caminos.</span><a href="#inicio">Volver arriba ↑</a></div><Divider /><div className="footer-bottom"><span>© 2026 Bache Report Angostura</span><span>Demo frontend · Sin conexión con el Ayuntamiento</span></div></Container></footer>;
}

export default function App() {
  const [reports, setReports] = useState([]);
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });
  const theme = useTheme();
  const isSmall = useMediaQuery(theme.breakpoints.down('sm'));
  const notify = (message, severity = 'success') => setToast({ open: true, message, severity });
  useEffect(() => {
    let active = true;
    fetchReports()
      .then((items) => { if (active) setReports(items); })
      .catch((error) => { if (active) notify(`No se pudieron cargar los reportes: ${error.message}`, 'error'); });
    return () => { active = false; };
  }, []);
  const addReport = async (details) => {
    try {
      const report = await createReport(details);
      setReports((current) => [report, ...current]);
      notify('¡Reporte registrado! Ya puedes consultarlo en la lista de reportes.');
      setTimeout(() => scrollTo('reportes'), 450);
      return true;
    } catch (error) {
      notify(`No se pudo registrar el reporte: ${error.message}`, 'error');
      return false;
    }
  };
  const addComment = async (reportId, details) => {
    try {
      const comment = await createComment(reportId, details);
      setReports((current) => current.map((report) => report.id === reportId
        ? { ...report, comments: [...(Array.isArray(report.comments) ? report.comments : []), comment] }
        : report));
      notify('Tu opinión se agregó al reporte.');
      return true;
    } catch (error) {
      notify(`No se pudo agregar tu opinión: ${error.message}`, 'error');
      return false;
    }
  };
  return (
    <Box className="app-shell">
      <Header />
      <main>
        <Hero reports={reports} />
        <div className="trust-strip"><Container maxWidth="lg"><span><CheckCircleOutlineRoundedIcon /> Reporte ciudadano</span><i /><span><ShieldOutlinedIcon /> Datos protegidos</span><i /><span><FavoriteBorderRoundedIcon /> Construido en comunidad</span></Container></div>
        <ReportForm onSubmit={addReport} notify={notify} />
        <Reports reports={reports} onComment={addComment} />
        <MapSection reports={reports} />
        <Statistics reports={reports} />
        <About />
      </main>
      <Footer />
      <Snackbar open={toast.open} autoHideDuration={5000} onClose={() => setToast({ ...toast, open: false })} anchorOrigin={{ vertical: isSmall ? 'top' : 'bottom', horizontal: 'center' }}>
        <Alert onClose={() => setToast({ ...toast, open: false })} severity={toast.severity} variant="filled" className="toast-alert">{toast.message}</Alert>
      </Snackbar>
    </Box>
  );
}
