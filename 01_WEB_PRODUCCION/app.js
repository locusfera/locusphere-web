import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { initMapPlanModule, isDesktopStudioDevice } from './map-plan.js?v=45';

/**
 * Locusphere.org — Registro abierto de volúmenes arquitectónicos y patrimonio a escala real (v=45)
 */

const SUPABASE_URL = 'https://jxcmvmgorxtnuucwhtlk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_t7H3N_svBg-CekLbGO95qg_KrD-su5U';
const STORAGE_BUCKET = 'obras-3d';

// Límites técnicos de nube gratuita (BYOS supera este límite sin coste de nube)
const MAX_HOSTED_RAW_BYTES = 8 * 1024 * 1024;
const MAX_HOSTED_STRIPPED_BYTES = 3 * 1024 * 1024;
const MODEL_FETCH_TIMEOUT_MS = 18000;
const CAMERA_EYE_HEIGHT_M = 1.60;

const supabaseClient = (window.supabase && SUPABASE_URL.startsWith('https://'))
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const SOUL_PALETTE = {
    memoria:   { hex: 0x3B7A82, labelEs: 'Memoria',   labelEn: 'Memory' },
    vision:    { hex: 0xD4942A, labelEs: 'Visión',    labelEn: 'Vision' },
    comercial: { hex: 0xE86A58, labelEs: 'Comercial', labelEn: 'Commercial' }
};

const I18N = {
    es: {
        wake_camera: 'Activar cámara',
        support_banner: 'Apunta al suelo y pulsa Anclar',
        depth_toggle: 'Volumen',
        depth_solid: 'Sólido',
        untitled: 'Lugar sin título',
        no_votes_yet: 'Sin votos',
        rate_btn: 'Valorar',
        rate_prompt: 'Puntuación',
        adjust: 'Ajustar',
        anchor_btn: 'Anclar',
        anchored_state: 'Anclado',
        share: 'Compartir',
        hud_hint: 'Mueve el móvil o 1 dedo en suelo · 2 dedos: escala y giro',
        cancel: 'Cancelar',
        classify_title: 'Publicar lugar',
        cat_memoria: 'Memoria',
        cat_memoria_desc: 'Patrimonio histórico (requiere Mapa GPS)',
        cat_vision: 'Visión',
        cat_vision_desc: 'Nueva creación',
        cat_comercial: 'Comercial',
        cat_comercial_desc: 'Plazo garantizado',
        duration_label: 'Plazo:',
        days_30: '30 días',
        year_1: '1 año',
        commercial_beta_note: 'Fase piloto · Sin coste temporal',
        optional_meta: 'Título, enlace o servidor externo (opcional)',
        byos_hint: 'Alojamiento externo (.glb) · Conserva texturas sin coste de nube',
        publish_share: 'Publicar y compartir',
        radar_title: 'Esfera cercana',
        radar_locating: 'Buscando GPS...',
        radar_ready: 'GPS activo · Radio 200 m',
        radar_denied: 'Activa el GPS para ver lugares cercanos',
        radar_empty: 'Aún no hay lugares cerca. Pulsa + para crear el primero.',
        refresh: 'Actualizar',
        org_tagline: '«La esfera abierta de los lugares»',
        org_desc: 'Registro abierto de volúmenes arquitectónicos y patrimonio a escala real en el espacio físico.',
        copy_email: 'Copiar',
        email_copied: 'Correo copiado',
        legend_memoria: 'Patrimonio',
        legend_vision: 'Nueva creación',
        legend_comercial: 'Plazo patrocinado',
        explore: 'Explorar',
        status_camera_denied: 'Cámara no disponible · Vista espacial activa',
        status_camera_error: 'No se pudo iniciar la cámara en este navegador',
        status_camera_tap: 'Toca «Activar cámara» si no ves imagen detrás',
        status_xr_active: 'Modo espacial 6DoF activo',
        status_adjust_mode: 'Ajuste en suelo · Mueve el móvil o desliza con 1 dedo',
        status_anchored_ok: 'Anclado en el suelo · Puedes girar y rodearlo',
        status_loading_model: 'Cargando volumen 3D...',
        status_model_ready: 'Sitúa el punto de apoyo en el suelo y pulsa Anclar',
        status_invalid_glb: 'El archivo seleccionado no es un .glb válido',
        status_byos_invalid: 'El enlace externo debe apuntar a un archivo .glb válido',
        status_file_too_heavy: 'Archivo demasiado pesado (> 8 MB) · Usa enlace externo BYOS',
        status_stripping: 'Optimizando geometría para nube abierta...',
        status_publishing: 'Publicando lugar...',
        status_published: 'Publicado y enlace copiado',
        status_copied: 'Enlace copiado',
        status_voted: 'Valoración registrada',
        status_vote_error: 'No se pudo registrar el voto',
        status_memoria_scaled: 'Escala alterada: clasificado como Visión',
        status_not_found: 'Lugar no encontrado o expirado',
        status_load_error: 'No se pudo cargar el modelo 3D',
        status_report_saved: 'Aviso registrado · Gracias por cuidar la esfera',
        status_report_removed: 'Aviso retirado',
        status_report_error: 'No se pudo actualizar el aviso',
        report_prompt: 'Avisos de la comunidad',
        done_btn: 'Volver',
        report_reason_inappropriate: 'Contenido inapropiado u ofensivo',
        report_reason_accuracy: 'Ubicación o rigor histórico incorrecto',
        report_reason_copyright: 'Problemas de derechos o spam comercial',
        ar_compat_notice: 'Este dispositivo o navegador no dispone de WebXR / ARCore completo. Puedes explorar y anclar el volumen con los sensores del móvil.',
        day_singular: 'día',
        days_plural: 'días',
        votes_singular: 'voto',
        votes_plural: 'votos'
    },
    en: {
        wake_camera: 'Enable camera',
        support_banner: 'Aim at the ground and tap Anchor',
        depth_toggle: 'Volume',
        depth_solid: 'Solid',
        untitled: 'Untitled place',
        no_votes_yet: 'No votes yet',
        rate_btn: 'Rate',
        rate_prompt: 'Rating',
        adjust: 'Adjust',
        anchor_btn: 'Anchor',
        anchored_state: 'Anchored',
        share: 'Share',
        hud_hint: 'Move phone or 1 finger on ground · 2 fingers: scale & rotate',
        cancel: 'Cancel',
        classify_title: 'Publish place',
        cat_memoria: 'Memory',
        cat_memoria_desc: 'Historical heritage (requires GPS Map)',
        cat_vision: 'Vision',
        cat_vision_desc: 'New creation',
        cat_comercial: 'Commercial',
        cat_comercial_desc: 'Guaranteed term',
        duration_label: 'Term:',
        days_30: '30 days',
        year_1: '1 year',
        commercial_beta_note: 'Pilot phase · No temporary fee',
        optional_meta: 'Title, link or external host (optional)',
        byos_hint: 'External .glb host · Preserves textures with zero cloud cost',
        publish_share: 'Publish & share',
        radar_title: 'Nearby sphere',
        radar_locating: 'Locating GPS...',
        radar_ready: 'GPS active · 200 m radius',
        radar_denied: 'Enable GPS to discover nearby places',
        radar_empty: 'No places nearby yet. Tap + to create the first one.',
        refresh: 'Refresh',
        org_tagline: '«The open sphere of places»',
        org_desc: 'Open registry of architectural volumes and heritage at real scale in physical space.',
        copy_email: 'Copy',
        email_copied: 'Email copied',
        legend_memoria: 'Heritage',
        legend_vision: 'New creation',
        legend_comercial: 'Sponsored term',
        explore: 'Explore',
        status_camera_denied: 'Camera unavailable · Spatial view active',
        status_camera_error: 'Could not start camera in this browser',
        status_camera_tap: 'Tap «Enable camera» if background is dark',
        status_xr_active: '6DoF spatial mode active',
        status_adjust_mode: 'Ground adjust · Move phone or slide with 1 finger',
        status_anchored_ok: 'Anchored to ground · Walk and look around freely',
        status_loading_model: 'Loading 3D volume...',
        status_model_ready: 'Place support point on the ground and tap Anchor',
        status_invalid_glb: 'Selected file is not a valid .glb',
        status_byos_invalid: 'External link must point to a valid .glb file',
        status_file_too_heavy: 'File too large (> 8 MB) · Use external BYOS link',
        status_stripping: 'Optimizing geometry for open cloud...',
        status_publishing: 'Publishing place...',
        status_published: 'Published & link copied',
        status_copied: 'Link copied',
        status_voted: 'Rating recorded',
        status_vote_error: 'Could not save rating',
        status_memoria_scaled: 'Scale altered: classified as Vision',
        status_not_found: 'Place not found or expired',
        status_load_error: 'Could not load 3D model',
        status_report_saved: 'Report recorded · Thank you for caring for the sphere',
        status_report_removed: 'Report removed',
        status_report_error: 'Could not update report',
        report_prompt: 'Community notices',
        done_btn: 'Back',
        report_reason_inappropriate: 'Inappropriate or offensive content',
        report_reason_accuracy: 'Incorrect location or historical accuracy',
        report_reason_copyright: 'Copyright issues or commercial spam',
        ar_compat_notice: 'This device or browser lacks full WebXR / ARCore. You can explore and anchor the volume using device sensors.',
        day_singular: 'day',
        days_plural: 'days',
        votes_singular: 'vote',
        votes_plural: 'votes'
    }
};

const state = {
    lang: 'es',
    mode: 'explore', // 'explore' | 'adjust' | 'walk'
    isSolid: false,
    selectedCategory: 'vision',
    commercialDays: 30,
    pendingFile: null,
    activeAnchor: null,
    plannedGeo: null,
    scaleMultiplier: 1.0,
    baseModelSize: new THREE.Vector3(1, 1, 1),
    dimensionFadeAlpha: 0,
    dimensionFadeTimeout: null,
    scaleGestureActive: false,
    userTouchedFloor: false,
    isDraggingFinger: false,
    userVotes: {},
    userReports: {},
    ratingDrawerOpen: false,
    reportDrawerOpen: false,
    deviceId: '',
    gps: { lat: 0, lng: 0, ready: false, error: null },
    headingRad: 0,
    hasGyroData: false,
    fullscreenRequested: false,
    cameraStream: null,
    cameraReady: false,
    xrSupported: false,
    xrSession: null,
    xrRefSpace: null,
    xrViewerSpace: null,
    xrHitTestSource: null,
    xrHasHitPose: false,
    xrNomadAnchor: null,
    xrPendingNomadAnchor: false,
    pendingXRHandoff: null,
    anchorPose: {
        lat: 0,
        lng: 0,
        alt: 0,
        azimut: 0,
        scale: 1.0,
        offsetX: 0,
        offsetY: 0,
        offsetZ: -2.4,
        rotY: 0,
        worldPos: new THREE.Vector3(0, 0, -2.4),
        isWorldLocked: false
    }
};

let scene, camera, renderer, anchorPivot, supportReticle, groundAnchorCircle, currentModelWrapper = null;
let statusTimeout = null;
let arCompatTimer = null;
let mapPlan = null;

// Vectores auxiliares para orientación 3DoF y proyección sobre el suelo (Y = 0)
const targetCameraQuat = new THREE.Quaternion();
const _deviceEuler = new THREE.Euler();
const _screenQuat = new THREE.Quaternion();
const _worldTransformQuat = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); // -PI/2 en X
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _camWorldPos = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _centerNdc = new THREE.Vector2(0, 0);
const _floorHitTarget = new THREE.Vector3();

function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.es[key] || key;
}

function getOrCreateDeviceId() {
    let id = localStorage.getItem('locusphere_device_id');
    if (!id) {
        id = (crypto && crypto.randomUUID)
            ? crypto.randomUUID()
            : 'dev-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem('locusphere_device_id', id);
    }
    return id;
}

function loadUserVotes() {
    try {
        const raw = localStorage.getItem('locusphere_votes_v1');
        state.userVotes = raw ? JSON.parse(raw) : {};
    } catch (_) {
        state.userVotes = {};
    }
}

function saveUserVote(anchorId, stars) {
    state.userVotes[anchorId] = stars;
    try {
        localStorage.setItem('locusphere_votes_v1', JSON.stringify(state.userVotes));
    } catch (_) {}
}

function loadUserReports() {
    try {
        const raw = localStorage.getItem('locusphere_reports_v2');
        state.userReports = raw ? JSON.parse(raw) : {};
    } catch (_) {
        state.userReports = {};
    }
}

function saveUserReportReason(anchorId, reason) {
    if (!anchorId) return;
    if (reason) {
        state.userReports[anchorId] = reason;
    } else {
        delete state.userReports[anchorId];
    }
    try {
        localStorage.setItem('locusphere_reports_v2', JSON.stringify(state.userReports));
    } catch (_) {}
}

function showStatus(msg, duration = 4000) {
    const pill = document.getElementById('statusPill');
    if (!pill) return;
    const isError = typeof msg === 'string' && /error|fallo|no se pudo|failed|invalid|heavy|pesado/i.test(msg);
    const effectiveDuration = isError ? Math.max(duration || 0, 7000) : Math.max(duration || 0, 4000);
    pill.textContent = msg;
    pill.classList.remove('hidden');
    pill.style.opacity = '1';
    clearTimeout(statusTimeout);
    statusTimeout = setTimeout(() => {
        pill.style.opacity = '0';
        setTimeout(() => pill.classList.add('hidden'), 360);
    }, effectiveDuration);
}

function update6DofIndicator() {
    const pill = document.getElementById('sixDofPill');
    if (!pill) return;
    if (isDesktopStudioDevice()) {
        pill.classList.add('hidden');
        return;
    }
    pill.classList.remove('hidden');
    pill.style.bottom = state.mode === 'adjust' ? '138px' : '24px';
    if (state.xrSession) {
        pill.textContent = '6DOF';
        pill.style.color = '#34D399';
        pill.style.borderColor = 'rgba(52,211,153,0.5)';
    } else {
        pill.textContent = state.lang === 'en' ? 'No 6DOF' : 'Sin 6DOF';
        pill.style.color = '#F59E0B';
        pill.style.borderColor = 'rgba(245,158,11,0.45)';
    }
}

/* =========================================================
   AVISO DE COMPATIBILIDAD WEBXR / ARCORE (NO INTRUSIVO)
   ========================================================= */

async function checkAndShowArCompatNotice() {
    if (isDesktopStudioDevice()) return;

    if (navigator.xr && typeof navigator.xr.isSessionSupported === 'function') {
        try {
            state.xrSupported = await navigator.xr.isSessionSupported('immersive-ar');
        } catch (_) {
            state.xrSupported = false;
        }
    }
    update6DofIndicator();
    if (!state.xrSupported) {
        showStatus(
            state.lang === 'en'
                ? 'This device does not support 6DOF spatial anchoring'
                : 'Este dispositivo no soporta anclaje espacial 6DOF',
            7000
        );
    }

    if (state.xrSupported) return;

    const banner = document.getElementById('arCompatBanner');
    if (!banner) return;

    try {
        if (sessionStorage.getItem('locusphere_ar_notice_dismissed') === '1') return;
    } catch (_) {}

    const textEl = document.getElementById('arCompatText');
    if (textEl) textEl.textContent = t('ar_compat_notice');

    banner.classList.remove('hidden');

    clearTimeout(arCompatTimer);
    arCompatTimer = setTimeout(() => {
        banner.classList.add('hidden');
    }, 8500);
}

function dismissArCompatNotice() {
    const banner = document.getElementById('arCompatBanner');
    if (banner) banner.classList.add('hidden');
    clearTimeout(arCompatTimer);
    try {
        sessionStorage.setItem('locusphere_ar_notice_dismissed', '1');
    } catch (_) {}
}

/* =========================================================
   GESTIÓN DE ORIENTACIÓN (SOLO MÓVIL APAISADO INMERSIVO)
   ========================================================= */

function syncOrientationLayout() {
    const isLandscape = window.innerWidth > window.innerHeight;
    const isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const isShortScreen = window.innerHeight <= 500;
    const isMobileLandscape = isLandscape && isCoarsePointer && isShortScreen;

    document.body.classList.toggle('immersive-landscape', isMobileLandscape);

    if (isMobileLandscape) {
        ['classifyModal', 'radarModal', 'infoModal', 'aiLauncherModal'].forEach((id) => {
            document.getElementById(id)?.classList.add('hidden');
        });
    }
}

/* =========================================================
   CÁMARA TRASERA SIEMPRE ACTIVA (SOLO EN MÓVIL, NUNCA EN PC)
   ========================================================= */

async function startCameraStream() {
    if (isDesktopStudioDevice()) {
        const videoEl = document.getElementById('bg-camera');
        if (videoEl) {
            videoEl.pause();
            videoEl.srcObject = null;
        }
        return false;
    }

    const videoEl = document.getElementById('bg-camera');
    const fallbackEl = document.getElementById('cameraFallback');
    const wakeBtn = document.getElementById('btnWakeCamera');

    if (state.xrSession) return true;

    if (state.cameraStream && state.cameraStream.active) {
        if (videoEl && videoEl.paused) {
            try { await videoEl.play(); } catch (_) {}
        }
        return true;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        fallbackEl?.classList.remove('hidden');
        showStatus(t('status_camera_denied'), 3200);
        return false;
    }

    const constraintsList = [
        { video: { facingMode: { exact: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false },
        { video: { facingMode: { ideal: 'environment' } }, audio: false },
        { video: true, audio: false }
    ];

    let stream = null;
    for (const constraints of constraintsList) {
        try {
            stream = await navigator.mediaDevices.getUserMedia(constraints);
            if (stream) break;
        } catch (_) {}
    }

    if (!stream) {
        fallbackEl?.classList.remove('hidden');
        showStatus(t('status_camera_denied'), 3200);
        return false;
    }

    if (isDesktopStudioDevice()) {
        stream.getTracks().forEach((tr) => tr.stop());
        return false;
    }

    state.cameraStream = stream;
    if (videoEl) {
        videoEl.srcObject = stream;
        videoEl.setAttribute('playsinline', '');
        videoEl.setAttribute('webkit-playsinline', '');
        videoEl.muted = true;
        try {
            await videoEl.play();
            state.cameraReady = true;
            fallbackEl?.classList.add('hidden');
            wakeBtn?.classList.add('hidden');
            return true;
        } catch (_) {
            wakeBtn?.classList.remove('hidden');
            showStatus(t('status_camera_tap'), 1600);
            return false;
        }
    }
    return false;
}

/* =========================================================
   ESCENA THREE.JS + FUSIÓN 3DOF + SUELO EN Y = 0
   ========================================================= */

function initThreeScene() {
    const container = document.getElementById('canvas-container');
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.05, 500);
    camera.position.set(0, CAMERA_EYE_HEIGHT_M, 0);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.xr.enabled = true;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xF6FAFF, 0x3A4A5A, 1.15);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xFFFDF8, 1.0);
    dirLight.position.set(5, 12, 7);
    scene.add(dirLight);

    anchorPivot = new THREE.Group();
    scene.add(anchorPivot);

    supportReticle = buildGroundSupportReticle();
    supportReticle.visible = false;
    anchorPivot.add(supportReticle);

    groundAnchorCircle = buildGroundAnchorCircle();
    groundAnchorCircle.visible = false;
    anchorPivot.add(groundAnchorCircle);

    syncPivotFromTopographicPose();

    window.addEventListener('resize', () => {
        if (!renderer.xr.isPresenting) {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        }
        syncOrientationLayout();
    });

    window.addEventListener('orientationchange', () => {
        setTimeout(() => {
            if (!renderer.xr.isPresenting) {
                camera.aspect = window.innerWidth / window.innerHeight;
                camera.updateProjectionMatrix();
                renderer.setSize(window.innerWidth, window.innerHeight);
            }
            syncOrientationLayout();
        }, 120);
    });

    const handleAppResume = () => {
        if (isDesktopStudioDevice() || state.xrSession) return;
        const videoEl = document.getElementById('bg-camera');
        const stream = videoEl && videoEl.srcObject;
        const hasLiveTrack = Boolean(
            stream &&
            typeof stream.getVideoTracks === 'function' &&
            stream.getVideoTracks().some((tr) => tr.readyState === 'live')
        );
        if (!hasLiveTrack || (videoEl && videoEl.paused)) {
            startCameraStream();
        }
        if (state.xrSupported && currentModelWrapper) {
            const wakeBtn = document.getElementById('btnWakeCamera');
            if (wakeBtn) {
                wakeBtn.textContent = state.lang === 'en' ? 'Enable 6DOF AR' : 'Activar AR 6DOF';
                wakeBtn.classList.remove('hidden');
            }
        }
        update6DofIndicator();
    };

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            handleAppResume();
        }
    });
    window.addEventListener('pageshow', handleAppResume);

    renderer.setAnimationLoop(renderLoop);
}

function getActiveCameraObject() {
    if (renderer && renderer.xr && renderer.xr.isPresenting) {
        return renderer.xr.getCamera();
    }
    return camera;
}

function getCameraHorizontalBasis() {
    const activeCam = getActiveCameraObject();
    activeCam.getWorldDirection(_forwardVec);
    _forwardVec.y = 0;
    if (_forwardVec.lengthSq() < 1e-4) {
        _forwardVec.set(0, 0, -1);
    } else {
        _forwardVec.normalize();
    }
    _rightVec.crossVectors(_forwardVec, _upAxis).normalize();
    return { forward: _forwardVec.clone(), right: _rightVec.clone() };
}

function placeModelOnFloorInFrontOfCamera(distance = 2.4) {
    if (!anchorPivot) return;
    const activeCam = getActiveCameraObject();
    activeCam.getWorldPosition(_camWorldPos);
    const { forward } = getCameraHorizontalBasis();

    const floorY = state.xrSession && state.anchorPose.isWorldLocked
        ? state.anchorPose.worldPos.y
        : 0;

    const targetX = _camWorldPos.x + forward.x * distance;
    const targetZ = _camWorldPos.z + forward.z * distance;

    state.anchorPose.offsetX = targetX;
    state.anchorPose.offsetY = floorY;
    state.anchorPose.offsetZ = targetZ;
    state.anchorPose.worldPos.set(targetX, floorY, targetZ);

    anchorPivot.position.set(targetX, floorY, targetZ);
}

function updateAutoFloorPlacementFromGaze() {
    if (!anchorPivot || !currentModelWrapper || state.mode !== 'adjust') return;
    if (state.userTouchedFloor || state.isDraggingFinger || state.xrSession) return;

    const activeCam = getActiveCameraObject();
    _raycaster.setFromCamera(_centerNdc, activeCam);
    const dirY = _raycaster.ray.direction.y;

    // Solo proyectamos en el suelo (Y = 0) cuando el usuario apunta hacia abajo
    if (dirY < -0.06) {
        const tHit = -_raycaster.ray.origin.y / dirY;
        const clampedDist = Math.min(12.0, Math.max(1.2, tHit));
        _floorHitTarget.set(
            _raycaster.ray.origin.x + _raycaster.ray.direction.x * clampedDist,
            0,
            _raycaster.ray.origin.z + _raycaster.ray.direction.z * clampedDist
        );

        anchorPivot.position.lerp(_floorHitTarget, 0.16);
        anchorPivot.position.y = 0;
        state.anchorPose.offsetX = anchorPivot.position.x;
        state.anchorPose.offsetY = 0;
        state.anchorPose.offsetZ = anchorPivot.position.z;
    }
}

function buildGroundSupportReticle() {
    const group = new THREE.Group();

    const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.46, 0.50, 64),
        new THREE.MeshBasicMaterial({
            color: 0xFFFFFF,
            transparent: true,
            opacity: 0.78,
            side: THREE.DoubleSide
        })
    );
    outerRing.rotation.x = -Math.PI / 2;

    const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.14, 0.165, 48),
        new THREE.MeshBasicMaterial({
            color: 0x5EEAD4,
            transparent: true,
            opacity: 0.90,
            side: THREE.DoubleSide
        })
    );
    innerRing.rotation.x = -Math.PI / 2;

    const crossMat = new THREE.LineBasicMaterial({
        color: 0xFFFFFF,
        transparent: true,
        opacity: 0.72
    });
    const crossPoints = [
        new THREE.Vector3(-0.34, 0.004, 0),
        new THREE.Vector3(0.34, 0.004, 0),
        new THREE.Vector3(0, 0.004, -0.34),
        new THREE.Vector3(0, 0.004, 0.34)
    ];
    const crossGeom = new THREE.BufferGeometry().setFromPoints(crossPoints);
    const crossLines = new THREE.LineSegments(crossGeom, crossMat);

    group.add(outerRing, innerRing, crossLines);
    return group;
}

function buildGroundAnchorCircle() {
    const group = new THREE.Group();

    const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.985, 1.015, 72),
        new THREE.MeshBasicMaterial({
            color: SOUL_PALETTE.vision.hex,
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            depthWrite: false
        })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.004;

    const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.905, 0.922, 72),
        new THREE.MeshBasicMaterial({
            color: 0xFFFFFF,
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            depthWrite: false
        })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.005;

    group.userData = {
        outerMat: outerRing.material,
        innerMat: innerRing.material,
        fadeAlpha: 0,
        lastActiveTime: 0
    };

    group.add(outerRing, innerRing);
    return group;
}

function updateGroundAnchorCircleGeometry() {
    if (!groundAnchorCircle || !currentModelWrapper) return;
    const baseRadius = Math.max(
        0.55,
        Math.hypot(state.baseModelSize.x, state.baseModelSize.z) * 0.56
    );
    groundAnchorCircle.scale.set(baseRadius, 1, baseRadius);
}

function pulseGroundAnchorCircle(category) {
    if (!groundAnchorCircle || !currentModelWrapper) return;
    const catKey = category || state.selectedCategory || 'vision';
    const palette = SOUL_PALETTE[catKey] || SOUL_PALETTE.vision;
    const ud = groundAnchorCircle.userData;

    ud.outerMat.color.setHex(palette.hex);
    ud.lastActiveTime = performance.now();
    ud.fadeAlpha = 1.0;
    groundAnchorCircle.visible = true;
}

function updateGroundAnchorCircleFade(now) {
    if (!groundAnchorCircle || !groundAnchorCircle.visible) return;
    const ud = groundAnchorCircle.userData;
    const elapsed = (now - ud.lastActiveTime) / 1000;

    if (state.mode === 'adjust') {
        ud.fadeAlpha = 1.0;
    } else if (elapsed > 3.2) {
        ud.fadeAlpha = Math.max(0, 1 - (elapsed - 3.2) / 1.8);
    }

    ud.outerMat.opacity = 0.62 * ud.fadeAlpha;
    ud.innerMat.opacity = 0.34 * ud.fadeAlpha;

    if (ud.fadeAlpha <= 0.005 && state.mode !== 'adjust') {
        groundAnchorCircle.visible = false;
    }
}

/* =========================================================
   COTAS LUMINOSAS INTEGRALES (EMERGEN SOLO AL ESCALAR)
   ========================================================= */

function formatMetricMeters(meters) {
    const val = Math.max(0.01, Number(meters) || 0);
    if (val >= 10) return `${val.toFixed(1)} m`;
    return `${val.toFixed(2)} m`;
}

function triggerScaleDimensions(category) {
    if (!currentModelWrapper) return;
    const layer = document.getElementById('dimensionLabelsLayer');
    if (!layer) return;

    const catKey = category || state.selectedCategory || 'vision';
    ['dimBadgeW', 'dimBadgeD', 'dimBadgeH'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.dataset.category = catKey;
    });

    state.dimensionFadeAlpha = 1;
    layer.classList.remove('hidden');
    requestAnimationFrame(() => {
        layer.classList.add('is-visible');
    });

    clearTimeout(state.dimensionFadeTimeout);
    if (!state.scaleGestureActive) {
        state.dimensionFadeTimeout = setTimeout(() => {
            fadeOutScaleDimensions();
        }, 2000);
    }
}

function fadeOutScaleDimensions() {
    const layer = document.getElementById('dimensionLabelsLayer');
    if (!layer) return;
    layer.classList.remove('is-visible');
    state.dimensionFadeAlpha = 0;
    clearTimeout(state.dimensionFadeTimeout);
    state.dimensionFadeTimeout = setTimeout(() => {
        if (state.dimensionFadeAlpha === 0) {
            layer.classList.add('hidden');
        }
    }, 360);
}

function projectWorldPointToScreen(worldVec, activeCam) {
    const projected = worldVec.clone().project(activeCam);
    if (projected.z > 1) return null;
    const x = (projected.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-projected.y * 0.5 + 0.5) * window.innerHeight;
    return { x, y };
}

function updateScaleDimensionsFrame(activeCam) {
    const layer = document.getElementById('dimensionLabelsLayer');
    if (!layer || layer.classList.contains('hidden') || !currentModelWrapper || !anchorPivot) return;

    const s = state.scaleMultiplier;
    const w = state.baseModelSize.x * s;
    const h = state.baseModelSize.y * s;
    const d = state.baseModelSize.z * s;

    const badgeW = document.getElementById('dimBadgeW');
    const badgeD = document.getElementById('dimBadgeD');
    const badgeH = document.getElementById('dimBadgeH');
    if (!badgeW || !badgeD || !badgeH) return;

    badgeW.textContent = formatMetricMeters(w);
    badgeD.textContent = formatMetricMeters(d);
    badgeH.textContent = formatMetricMeters(h);

    const halfW = state.baseModelSize.x * 0.5;
    const halfD = state.baseModelSize.z * 0.5;
    const fullH = state.baseModelSize.y;

    const localW = new THREE.Vector3(0, 0.03, halfD + 0.08);
    const localD = new THREE.Vector3(halfW + 0.08, 0.03, 0);
    const localH = new THREE.Vector3(halfW + 0.08, fullH * 0.52, halfD + 0.04);

    anchorPivot.updateMatrixWorld(true);
    const screenW = projectWorldPointToScreen(localW.applyMatrix4(anchorPivot.matrixWorld), activeCam);
    const screenD = projectWorldPointToScreen(localD.applyMatrix4(anchorPivot.matrixWorld), activeCam);
    const screenH = projectWorldPointToScreen(localH.applyMatrix4(anchorPivot.matrixWorld), activeCam);

    const marginX = 48;
    const marginTop = 76;
    const marginBottom = 168;

    const placeBadge = (el, pt) => {
        if (!pt) {
            el.style.opacity = '0';
            return;
        }
        const cx = Math.max(marginX, Math.min(window.innerWidth - marginX, pt.x));
        const cy = Math.max(marginTop, Math.min(window.innerHeight - marginBottom, pt.y));
        el.style.opacity = '1';
        el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    };

    placeBadge(badgeW, screenW);
    placeBadge(badgeD, screenD);
    placeBadge(badgeH, screenH);
}

/* =========================================================
   WEBXR 6DOF + HIT-TEST AUTOMÁTICO EN EL SUELO
   ========================================================= */

async function startWebXRSessionIfSupported() {
    if (isDesktopStudioDevice()) return false;
    if (state.xrSession || !navigator.xr || !navigator.xr.isSessionSupported) return false;

    try {
        const supported = await navigator.xr.isSessionSupported('immersive-ar');
        state.xrSupported = supported;
        if (!supported) return false;

        const overlayRoot = document.getElementById('xr-overlay-root') || document.body;
        const session = await navigator.xr.requestSession('immersive-ar', {
            requiredFeatures: ['local'],
            optionalFeatures: ['hit-test', 'dom-overlay', 'anchors', 'local-floor'],
            domOverlay: { root: overlayRoot }
        });

        state.xrSession = session;
        document.body.classList.add('xr-session-active');

        if (state.cameraStream) {
            state.cameraStream.getTracks().forEach((tr) => tr.stop());
            state.cameraStream = null;
        }

        try {
            state.xrRefSpace = await session.requestReferenceSpace('local-floor');
            renderer.xr.setReferenceSpaceType('local-floor');
        } catch (_) {
            state.xrRefSpace = await session.requestReferenceSpace('local');
            renderer.xr.setReferenceSpaceType('local');
        }
        await renderer.xr.setSession(session);

        state.xrViewerSpace = await session.requestReferenceSpace('viewer');
        update6DofIndicator();

        if (session.requestHitTestSource) {
            try {
                state.xrHitTestSource = await session.requestHitTestSource({ space: state.xrViewerSpace });
            } catch (_) {
                state.xrHitTestSource = null;
            }
        }

        session.addEventListener('end', () => {
            state.xrEndedWhileViewing = Boolean(currentModelWrapper);
            clearNomadXRAnchor();
            state.xrSession = null;
            state.xrRefSpace = null;
            state.xrViewerSpace = null;
            state.xrHitTestSource = null;
            state.xrHasHitPose = false;
            document.body.classList.remove('xr-session-active');
            if (currentModelWrapper && anchorPivot) {
                syncPivotFromTopographicPose();
            }
            if (state.mode !== 'adjust') {
                if (supportReticle) supportReticle.visible = false;
                fadeOutScaleDimensions();
            }
            update6DofIndicator();
            startCameraStream();
            if (state.xrEndedWhileViewing && state.xrSupported && !isDesktopStudioDevice()) {
                const wakeBtn = document.getElementById('btnWakeCamera');
                if (wakeBtn) {
                    wakeBtn.textContent = state.lang === 'en' ? 'Enable 6DOF AR' : 'Activar AR 6DOF';
                    wakeBtn.classList.remove('hidden');
                }
            }
        });

        showStatus(t('status_xr_active'), 1600);
        return true;
    } catch (err) {
        console.error('WebXR start error:', err);
        showStatus('Error WebXR: ' + (err?.message || 'no disponible'), 7000);
        return false;
    }
}

function isNomadObject() {
    const plannedGeo = mapPlan?.getPlannedGeo?.() || null;
    if (plannedGeo) return false;
    if (state.activeAnchor) {
        const lat = Number(state.activeAnchor.lat) || 0;
        const lng = Number(state.activeAnchor.lng) || 0;
        if (Math.abs(lat) > 0.00001 || Math.abs(lng) > 0.00001) return false;
    }
    return true;
}

function clearNomadXRAnchor() {
    state.xrPendingNomadAnchor = false;
    if (state.xrNomadAnchor) {
        try {
            state.xrNomadAnchor.delete?.();
        } catch (_) {}
        state.xrNomadAnchor = null;
    }
}

function getHorizontalYawFromForward(forwardVec) {
    return Math.atan2(forwardVec.x, forwardVec.z);
}

function capturePendingXRHandoff() {
    if (!anchorPivot || !camera) {
        state.pendingXRHandoff = null;
        return;
    }
    camera.updateMatrixWorld(true);
    const localPos = camera.worldToLocal(anchorPivot.position.clone());
    const camForward = new THREE.Vector3();
    camera.getWorldDirection(camForward);
    const camYaw = getHorizontalYawFromForward(camForward);
    const relYaw = anchorPivot.rotation.y - camYaw;
    state.pendingXRHandoff = { localPos, relYaw };
}

function syncPivotFromTopographicPose() {
    if (!anchorPivot) return;
    if (state.xrSession && state.anchorPose.isWorldLocked) {
        anchorPivot.position.copy(state.anchorPose.worldPos);
    } else if (!state.xrSession) {
        anchorPivot.position.set(
            state.anchorPose.offsetX,
            state.anchorPose.offsetY,
            state.anchorPose.offsetZ
        );
    }
    anchorPivot.rotation.y = state.anchorPose.rotY;
    anchorPivot.scale.setScalar(state.scaleMultiplier);
}

function renderLoop(timestamp, frame) {
    if (frame && state.xrSession && state.xrRefSpace) {
        if (state.pendingXRHandoff && anchorPivot) {
            const viewerPose = frame.getViewerPose(state.xrRefSpace);
            if (viewerPose) {
                const vp = viewerPose.transform.position;
                const vq = viewerPose.transform.orientation;
                const xrCamPos = new THREE.Vector3(vp.x, vp.y, vp.z);
                const xrCamQuat = new THREE.Quaternion(vq.x, vq.y, vq.z, vq.w);

                const worldPos = state.pendingXRHandoff.localPos
                    .clone()
                    .applyQuaternion(xrCamQuat)
                    .add(xrCamPos);

                const xrForward = new THREE.Vector3(0, 0, -1).applyQuaternion(xrCamQuat);
                const xrYaw = getHorizontalYawFromForward(xrForward);
                const newRotY = xrYaw + state.pendingXRHandoff.relYaw;

                anchorPivot.position.copy(worldPos);
                anchorPivot.rotation.set(0, newRotY, 0);

                state.anchorPose.worldPos.copy(worldPos);
                state.anchorPose.offsetX = worldPos.x;
                state.anchorPose.offsetY = worldPos.y;
                state.anchorPose.offsetZ = worldPos.z;
                state.anchorPose.rotY = newRotY;
                state.anchorPose.isWorldLocked = true;

                state.pendingXRHandoff = null;
                if (isNomadObject()) {
                    state.xrPendingNomadAnchor = true;
                }
            }
        }

        if (!state.xrNomadAnchor && !state.xrPendingNomadAnchor && (state.mode !== 'adjust' || state.userTouchedFloor) && anchorPivot) {
            state.xrPendingNomadAnchor = true;
            state.anchorPose.isWorldLocked = true;
        }

        if (state.xrPendingNomadAnchor && anchorPivot) {
            state.xrPendingNomadAnchor = false;
            if (typeof frame.createAnchor === 'function') {
                clearNomadXRAnchor();
                try {
                    const p = anchorPivot.position;
                    const q = anchorPivot.quaternion;
                    const rigid = new XRRigidTransform(
                        { x: p.x, y: p.y, z: p.z, w: 1 },
                        { x: q.x, y: q.y, z: q.z, w: q.w }
                    );
                    frame.createAnchor(rigid, state.xrRefSpace)
                        .then((xrAnchor) => {
                            if (state.xrSession && state.anchorPose.isWorldLocked) {
                                clearNomadXRAnchor();
                                state.xrNomadAnchor = xrAnchor;
                            } else {
                                xrAnchor?.delete?.();
                            }
                        })
                        .catch(() => {});
                } catch (_) {}
            }
        }

        if (state.xrNomadAnchor && anchorPivot) {
            const anchorPose = frame.getPose(state.xrNomadAnchor.anchorSpace, state.xrRefSpace);
            if (anchorPose) {
                const p = anchorPose.transform.position;
                const q = anchorPose.transform.orientation;
                state.anchorPose.worldPos.set(p.x, p.y, p.z);
                anchorPivot.position.set(p.x, p.y, p.z);
                anchorPivot.quaternion.set(q.x, q.y, q.z, q.w);
            }
        } else if (state.mode === 'adjust' && state.xrHitTestSource && !state.userTouchedFloor) {
            const hitResults = frame.getHitTestResults(state.xrHitTestSource);
            if (hitResults && hitResults.length > 0) {
                const hitPose = hitResults[0].getPose(state.xrRefSpace);
                if (hitPose) {
                    const p = hitPose.transform.position;
                    state.anchorPose.worldPos.set(p.x, p.y, p.z);
                    state.anchorPose.isWorldLocked = true;
                    state.xrHasHitPose = true;
                    anchorPivot.position.copy(state.anchorPose.worldPos);
                }
            }
        }
    } else if (!state.xrSession && !isDesktopStudioDevice()) {
        if (state.hasGyroData) {
            camera.quaternion.slerp(targetCameraQuat, 0.35);
        }
        if (state.mode === 'adjust') {
            updateAutoFloorPlacementFromGaze();
        }
    }

    if (state.mode === 'adjust') {
        if (groundAnchorCircle) groundAnchorCircle.visible = false;
    } else {
        if (supportReticle) supportReticle.visible = false;
    }

    if (supportReticle && supportReticle.visible) {
        const pulse = 1 + Math.sin((timestamp || 0) * 0.005) * 0.04;
        supportReticle.scale.set(pulse, 1, pulse);
    }

    updateGroundAnchorCircleFade(timestamp || performance.now());

    if (state.mode === 'adjust') {
        const activeCam = getActiveCameraObject();
        updateScaleDimensionsFrame(activeCam);
    }

    renderer.render(scene, camera);
}

/* =========================================================
   MOTOR DE APOYO EN EL SUELO (Y = 0) Y MATERIALIDAD
   ========================================================= */

function prepareModelAtGroundOrigin(modelScene) {
    const wrapper = new THREE.Group();
    wrapper.add(modelScene);

    modelScene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(modelScene);

    if (!box.isEmpty()) {
        const center = new THREE.Vector3();
        box.getCenter(center);

        modelScene.position.x -= center.x;
        modelScene.position.z -= center.z;
        modelScene.position.y -= box.min.y;
    }

    modelScene.updateMatrixWorld(true);
    const normalizedBox = new THREE.Box3().setFromObject(modelScene);
    const size = new THREE.Vector3();
    normalizedBox.getSize(size);
    state.baseModelSize.set(
        Math.max(0.05, size.x),
        Math.max(0.05, size.y),
        Math.max(0.05, size.z)
    );

    return wrapper;
}

function applyMaterialSoul(rootObject, category, solid) {
    const palette = SOUL_PALETTE[category] || SOUL_PALETTE.vision;
    rootObject.traverse((node) => {
        if (!node.isMesh || !node.material) return;
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        materials.forEach((mat) => {
            if (!mat.userData.originalSaved) {
                mat.userData.origColor = mat.color ? mat.color.clone() : new THREE.Color(0xffffff);
                mat.userData.origOpacity = mat.opacity !== undefined ? mat.opacity : 1;
                mat.userData.origTransparent = Boolean(mat.transparent);
                mat.userData.origEmissive = mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000);
                mat.userData.originalSaved = true;
            }

            if (solid) {
                mat.color.copy(mat.userData.origColor);
                mat.transparent = mat.userData.origTransparent;
                mat.opacity = mat.userData.origOpacity;
                if (mat.emissive) mat.emissive.copy(mat.userData.origEmissive);
                mat.depthWrite = true;
            } else {
                mat.color.setHex(palette.hex).lerp(new THREE.Color(0xFFFFFF), 0.16);
                mat.transparent = true;
                mat.opacity = 0.64;
                if (mat.emissive) {
                    mat.emissive.setHex(palette.hex);
                    mat.emissiveIntensity = 0.22;
                }
                mat.depthWrite = false;
            }
            mat.needsUpdate = true;
        });
    });
}

function mountModelInScene(gltfScene, category, solid = false) {
    if (currentModelWrapper) {
        anchorPivot.remove(currentModelWrapper);
    }
    currentModelWrapper = prepareModelAtGroundOrigin(gltfScene);
    applyMaterialSoul(currentModelWrapper, category, solid);
    anchorPivot.add(currentModelWrapper);
    updateGroundAnchorCircleGeometry();
    pulseGroundAnchorCircle(category);
    mapPlan?.rebuildPlanMesh();
}

function updateScaleBadgeUI() {
    const scaleBadge = document.getElementById('anchorScaleBadge');
    if (!scaleBadge) return;
    if (Math.abs(state.scaleMultiplier - 1.0) <= 0.04) {
        scaleBadge.textContent = '1:1';
        scaleBadge.classList.remove('hidden');
    } else {
        scaleBadge.textContent = `×${state.scaleMultiplier.toFixed(1)}`;
        scaleBadge.classList.remove('hidden');
    }
}

/* =========================================================
   FLUJO ÚNICO: INSERCIÓN -> AJUSTE EN SUELO -> ANCLAR
   ========================================================= */

function enterGroundAdjustMode() {
    state.mode = 'adjust';
    state.userTouchedFloor = false;
    document.body.classList.add('is-exploring');

    if (!isDesktopStudioDevice()) {
        placeModelOnFloorInFrontOfCamera(2.4);
    }

    if (supportReticle) supportReticle.visible = true;
    pulseGroundAnchorCircle(state.selectedCategory);
    document.getElementById('supportReticleBadge')?.classList.remove('hidden');
    document.getElementById('tactileHud')?.classList.remove('hidden');
    document.getElementById('fabContainer')?.classList.add('hidden');
    document.getElementById('anchorCard')?.classList.add('hidden');

    mapPlan?.syncBadges();
    showStatus(t('status_adjust_mode'), 1600);
}

function lockSupportAndEnterWalkMode() {
    state.mode = 'walk';
    document.body.classList.add('is-exploring');

    // Fijamos la posición actual en el suelo del mundo real (Y = 0 o hit-test XR)
    if (anchorPivot) {
        state.anchorPose.offsetX = anchorPivot.position.x;
        state.anchorPose.offsetY = anchorPivot.position.y;
        state.anchorPose.offsetZ = anchorPivot.position.z;
        state.anchorPose.worldPos.copy(anchorPivot.position);
        state.anchorPose.isWorldLocked = true;
        if (isNomadObject()) {
            state.anchorPose.lat = 0;
            state.anchorPose.lng = 0;
            state.anchorPose.azimut = 0;
            state.xrPendingNomadAnchor = Boolean(state.xrSession);
        } else {
            clearNomadXRAnchor();
        }
    }

    if (supportReticle) supportReticle.visible = false;
    fadeOutScaleDimensions();
    pulseGroundAnchorCircle(state.selectedCategory);
    update6DofIndicator();
    document.getElementById('supportReticleBadge')?.classList.add('hidden');
    document.getElementById('tactileHud')?.classList.add('hidden');
    document.getElementById('fabContainer')?.classList.remove('hidden');

    const card = document.getElementById('anchorCard');
    if (card) {
        card.classList.remove('hidden');
        card.dataset.category = state.activeAnchor?.categoria || state.selectedCategory;
    }

    const cardAnchorBtn = document.getElementById('btnCardAnchor');
    if (cardAnchorBtn) {
        cardAnchorBtn.textContent = t('anchored_state');
        cardAnchorBtn.classList.add('chip-btn-anchored');
    }

    if (!state.activeAnchor && state.pendingFile) {
        const titleEl = document.getElementById('anchorTitle');
        if (titleEl) {
            titleEl.textContent = state.pendingFile.name.replace(/\.glb$/i, '') || t('untitled');
        }
        const badge = document.getElementById('anchorCategoryBadge');
        if (badge) {
            const pal = SOUL_PALETTE[state.selectedCategory] || SOUL_PALETTE.vision;
            badge.textContent = state.lang === 'en' ? pal.labelEn : pal.labelEs;
        }
        updateScaleBadgeUI();
        renderAnchorRatingUI(null);
        renderAnchorReportUI(null);
    }

    mapPlan?.syncBadges();
    showStatus(t('status_anchored_ok'), 1600);
}

function closeAnchorAndReset() {
    if (currentModelWrapper) {
        anchorPivot.remove(currentModelWrapper);
        currentModelWrapper = null;
    }
    if (supportReticle) supportReticle.visible = false;
    if (groundAnchorCircle) groundAnchorCircle.visible = false;

    fadeOutScaleDimensions();

    state.mode = 'explore';
    state.pendingFile = null;
    state.activeAnchor = null;
    state.scaleMultiplier = 1.0;
    state.userTouchedFloor = false;
    state.ratingDrawerOpen = false;
    state.reportDrawerOpen = false;
    clearNomadXRAnchor();
    state.pendingXRHandoff = null;
    state.anchorPose.isWorldLocked = false;
    state.anchorPose.offsetX = 0;
    state.anchorPose.offsetY = 0;
    state.anchorPose.offsetZ = -2.4;
    state.anchorPose.rotY = 0;
    syncPivotFromTopographicPose();

    mapPlan?.resetGeo();
    document.body.classList.remove('is-exploring');
    document.getElementById('anchorCard')?.classList.add('hidden');
    document.getElementById('ratingPickerDrawer')?.classList.add('hidden');
    document.getElementById('reportPickerDrawer')?.classList.add('hidden');
    document.getElementById('tactileHud')?.classList.add('hidden');
    document.getElementById('supportReticleBadge')?.classList.add('hidden');
    document.getElementById('fabContainer')?.classList.remove('hidden');
}

/* =========================================================
   CONTROLES TÁCTILES SOBRE EL PLANO DEL SUELO
   ========================================================= */

function initTactileControls() {
    const container = document.getElementById('canvas-container');
    let lastX = 0, lastY = 0;
    let initialPinchDist = 0;
    let initialScale = 1.0;
    let initialPinchAngle = 0;
    let initialRotY = 0;

    container.addEventListener('touchstart', (e) => {
        if (!currentModelWrapper || state.mode !== 'adjust') return;
        if (e.touches.length === 1) {
            state.isDraggingFinger = true;
            state.userTouchedFloor = true;
            state.scaleGestureActive = false;
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;
        } else if (e.touches.length === 2) {
            state.isDraggingFinger = false;
            state.userTouchedFloor = true;
            state.scaleGestureActive = true;
            const dx = e.touches[1].clientX - e.touches[0].clientX;
            const dy = e.touches[1].clientY - e.touches[0].clientY;
            initialPinchDist = Math.hypot(dx, dy);
            initialScale = state.scaleMultiplier;
            initialPinchAngle = Math.atan2(dy, dx);
            initialRotY = state.anchorPose.rotY;
            triggerScaleDimensions();
        }
    }, { passive: true });

    container.addEventListener('touchmove', (e) => {
        if (!currentModelWrapper || state.mode !== 'adjust') return;

        if (e.touches.length === 1 && state.isDraggingFinger) {
            const dx = e.touches[0].clientX - lastX;
            const dy = e.touches[0].clientY - lastY;
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;

            // Desplazamiento sobre el suelo relativo a hacia dónde mira el usuario
            const { forward, right } = getCameraHorizontalBasis();
            const speed = 0.0055;
            const moveX = (right.x * dx - forward.x * dy) * speed;
            const moveZ = (right.z * dx - forward.z * dy) * speed;

            if (state.xrSession && state.anchorPose.isWorldLocked) {
                if (isNomadObject()) clearNomadXRAnchor();
                state.anchorPose.worldPos.x += moveX;
                state.anchorPose.worldPos.z += moveZ;
                anchorPivot.position.copy(state.anchorPose.worldPos);
            } else {
                state.anchorPose.offsetX += moveX;
                state.anchorPose.offsetZ += moveZ;
                syncPivotFromTopographicPose();
            }
        } else if (e.touches.length === 2 && initialPinchDist > 0) {
            const dx = e.touches[1].clientX - e.touches[0].clientX;
            const dy = e.touches[1].clientY - e.touches[0].clientY;
            const dist = Math.hypot(dx, dy);
            const ratio = dist / initialPinchDist;

            state.scaleMultiplier = Math.min(8.0, Math.max(0.2, initialScale * ratio));
            const angle = Math.atan2(dy, dx);
            state.anchorPose.rotY = initialRotY + (angle - initialPinchAngle);
            if (isNomadObject() && state.anchorPose.isWorldLocked) clearNomadXRAnchor();

            anchorPivot.rotation.y = state.anchorPose.rotY;
            anchorPivot.scale.setScalar(state.scaleMultiplier);
            updateScaleBadgeUI();
            triggerScaleDimensions();
            pulseGroundAnchorCircle(state.selectedCategory);
        }
    }, { passive: true });

    container.addEventListener('touchend', () => {
        state.isDraggingFinger = false;
        initialPinchDist = 0;
        if (state.scaleGestureActive) {
            state.scaleGestureActive = false;
            triggerScaleDimensions();
        }
    });
}

/* =========================================================
   INSERCIÓN DE VOLUMEN (.GLB) CON VALIDACIÓN DE INTEGRIDAD
   ========================================================= */

function isValidGlbBinary(arrayBuffer) {
    if (!arrayBuffer || arrayBuffer.byteLength < 20) return false;
    const view = new DataView(arrayBuffer);
    const magic = view.getUint32(0, true);
    const version = view.getUint32(4, true);
    return magic === 0x46546C67 && version === 2;
}

async function requestIOSGyroPermissionIfNeeded() {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
            await DeviceOrientationEvent.requestPermission();
        } catch (_) {}
    }
}

function handleGlbSelection(file) {
    if (!file) return;

    requestIOSGyroPermissionIfNeeded();

    if (!file.name.toLowerCase().endsWith('.glb')) {
        showStatus(t('status_invalid_glb'));
        return;
    }

    if (file.size > MAX_HOSTED_RAW_BYTES) {
        showStatus(t('status_file_too_heavy'), 3800);
    }

    state.pendingFile = file;
    state.activeAnchor = null;
    state.isSolid = false;
    state.scaleMultiplier = 1.0;

    mapPlan?.resetGeo();

    const reader = new FileReader();
    reader.onload = () => {
        const buffer = reader.result;
        if (!isValidGlbBinary(buffer)) {
            state.pendingFile = null;
            showStatus(t('status_invalid_glb'));
            return;
        }

        const loader = new GLTFLoader();
        loader.parse(buffer, '', (gltf) => {
            mountModelInScene(gltf.scene, state.selectedCategory, false);
            if (isDesktopStudioDevice()) {
                mapPlan?.open();
                showStatus('Archivo cargado · Encaja la planta sobre el mapa y fija su ubicación', 1600);
            } else {
                enterGroundAdjustMode();
                showStatus(t('status_model_ready'), 1600);
            }
        }, () => {
            state.pendingFile = null;
            showStatus(t('status_invalid_glb'));
        });
    };
    reader.readAsArrayBuffer(file);
}

/* =========================================================
   OPTIMIZADOR DE NUBE ABIERTA Y SUPABASE
   ========================================================= */

function exportStrippedGlbBlob(rootObject) {
    return new Promise((resolve, reject) => {
        const clone = rootObject.clone(true);
        clone.traverse((node) => {
            if (!node.isMesh) return;
            node.material = new THREE.MeshStandardMaterial({
                color: 0xDDE5ED,
                roughness: 0.72,
                metalness: 0.08
            });
        });

        const exporter = new GLTFExporter();
        exporter.parse(
            clone,
            (result) => {
                if (result instanceof ArrayBuffer) {
                    resolve(new Blob([result], { type: 'model/gltf-binary' }));
                } else {
                    reject(new Error('GLB export failed'));
                }
            },
            (err) => reject(err),
            { binary: true, onlyVisible: true }
        );
    });
}

function isValidExternalByosUrl(rawUrl) {
    if (!rawUrl) return false;
    try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== 'https:') return false;
        return /\.glb(\?.*)?$/i.test(parsed.pathname + parsed.search);
    } catch (_) {
        return false;
    }
}

let pendingShareUrl = null;
let pendingShareTitle = 'Locusphere.org';

function normalizeCategory(cat) {
    const normalized = String(cat || '').trim().toLowerCase();
    if (normalized === 'memoria' || normalized === 'vision' || normalized === 'comercial') {
        return normalized;
    }
    return 'vision';
}

function resetPublishButton() {
    pendingShareUrl = null;
    pendingShareTitle = 'Locusphere.org';
    const publishBtn = document.getElementById('btnPublishAnchor');
    if (publishBtn) {
        publishBtn.disabled = false;
        publishBtn.textContent = t('publish_share');
    }
}

async function handlePublishOrShareClick() {
    if (pendingShareUrl) {
        let shared = false;
        if (navigator.share) {
            try {
                await navigator.share({
                    title: pendingShareTitle,
                    url: pendingShareUrl
                });
                shared = true;
            } catch (_) {}
        }
        if (!shared) {
            await copyTextSilent(pendingShareUrl);
            showStatus(state.lang === 'en' ? 'Link copied to clipboard' : 'Enlace copiado al portapapeles', 4000);
        }
        return;
    }
    await publishAnchorToCloud();
}

async function publishAnchorToCloud() {
    if (!supabaseClient) {
        showStatus('Configura SUPABASE_URL y SUPABASE_ANON_KEY en app.js', 3500);
        return;
    }

    const publishBtn = document.getElementById('btnPublishAnchor');
    const titleVal = document.getElementById('inputTitle').value.trim();
    const descVal = document.getElementById('inputDesc').value.trim();
    const linkVal = document.getElementById('inputLink').value.trim();
    const byosVal = document.getElementById('inputByosUrl').value.trim();

    const finalCategory = normalizeCategory(state.selectedCategory);

    const plannedGeo = mapPlan?.getPlannedGeo() || null;
    const existingHasCoords = Boolean(
        state.activeAnchor &&
        (Math.abs(Number(state.activeAnchor.lat) || 0) > 0.00001 ||
         Math.abs(Number(state.activeAnchor.lng) || 0) > 0.00001)
    );
    const isTerritorial = Boolean(plannedGeo || existingHasCoords);

    if (byosVal && !isValidExternalByosUrl(byosVal)) {
        showStatus(t('status_byos_invalid'), 3200);
        return;
    }

    publishBtn.disabled = true;

    try {
        let modelUrl = byosVal || (state.activeAnchor && state.activeAnchor.modelo_url) || '';
        let storageMode = byosVal ? 'external_byos' : ((state.activeAnchor && state.activeAnchor.storage_mode) || 'hosted_stripped');

        if (!byosVal && state.pendingFile && currentModelWrapper) {
            if (state.pendingFile.size > MAX_HOSTED_RAW_BYTES) {
                throw new Error('FILE_TOO_HEAVY');
            }

            showStatus(t('status_stripping'), 1600);
            const strippedBlob = await exportStrippedGlbBlob(currentModelWrapper);

            if (strippedBlob.size > MAX_HOSTED_STRIPPED_BYTES) {
                throw new Error('FILE_TOO_HEAVY');
            }

            showStatus(t('status_publishing'), 1600);
            const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.glb`;
            const { error: uploadError } = await supabaseClient.storage
                .from(STORAGE_BUCKET)
                .upload(safeName, strippedBlob, {
                    contentType: 'model/gltf-binary',
                    upsert: false
                });

            if (uploadError) throw uploadError;

            const { data: pubData } = supabaseClient.storage
                .from(STORAGE_BUCKET)
                .getPublicUrl(safeName);
            modelUrl = pubData.publicUrl;
            storageMode = 'hosted_stripped';
        }

        const expiraEn = finalCategory === 'comercial'
            ? new Date(Date.now() + state.commercialDays * 86400000).toISOString()
            : null;

        // Solo se persiste la verdad geográfica fijada en el mapa (nunca ajustes manuales de calle)
        const finalLat = plannedGeo
            ? plannedGeo.lat
            : (existingHasCoords ? Number(state.activeAnchor.lat) : 0);
        const finalLng = plannedGeo
            ? plannedGeo.lng
            : (existingHasCoords ? Number(state.activeAnchor.lng) : 0);
        const finalAzimut = plannedGeo
            ? plannedGeo.azimut
            : (existingHasCoords ? Number(state.activeAnchor.azimut) || 0 : 0);

        const payload = {
            titulo: titleVal || (state.activeAnchor?.titulo) || '',
            descripcion: descVal || (state.activeAnchor?.descripcion) || '',
            enlace_url: linkVal || (state.activeAnchor?.enlace_url) || '',
            categoria: finalCategory,
            lat: finalLat,
            lng: finalLng,
            alt: 0,
            azimut: finalAzimut,
            escala: isTerritorial ? 1.0 : Number(state.scaleMultiplier.toFixed(3)),
            pos_x: 0,
            pos_y: 0,
            pos_z: 0,
            modelo_url: modelUrl,
            url_modelo: modelUrl,
            storage_mode: storageMode,
            expira_en: expiraEn
        };

        const { data: inserted, error: insertError } = await supabaseClient
            .from('locus_anchors')
            .insert([payload])
            .select()
            .single();

        if (insertError) throw insertError;

        state.activeAnchor = inserted;
        state.pendingFile = null;
        if (currentModelWrapper) {
            applyMaterialSoul(currentModelWrapper, finalCategory, state.isSolid);
            pulseGroundAnchorCircle(finalCategory);
        }

        mapPlan?.setFromAnchor(inserted);
        renderAnchorCard(inserted);
        lockSupportAndEnterWalkMode();

        const shareUrl = `${window.location.origin}${window.location.pathname}?id=${inserted.id}`;
        window.history.replaceState(null, '', `?id=${inserted.id}`);
        try {
            sessionStorage.setItem('locusphere_last_published_id', String(inserted.id));
        } catch (_) {}
        await copyTextSilent(shareUrl);
        pendingShareUrl = shareUrl;
        pendingShareTitle = payload.titulo || 'Locusphere.org';
        publishBtn.textContent = state.lang === 'en' ? 'Share link' : 'Compartir enlace';
        showStatus(t('status_published'), 4000);

        supabaseClient.rpc('purgar_por_presupuesto').then(() => {}).catch(() => {});
    } catch (err) {
        console.error(err);
        if (err && err.message === 'FILE_TOO_HEAVY') {
            showStatus(t('status_file_too_heavy'), 7000);
        } else {
            showStatus(`Error al publicar (cat: ${finalCategory}): ${err.message || 'revisa Supabase'}`, 7000);
        }
    } finally {
        publishBtn.disabled = false;
    }
}

/* =========================================================
   SISTEMA DE VALORACIÓN Y AVISOS DE LA COMUNIDAD
   ========================================================= */

function renderAnchorRatingUI(anchor) {
    const starsDisplay = document.getElementById('ratingStarsDisplay');
    const summaryEl = document.getElementById('ratingSummary');
    const triggerBtn = document.getElementById('btnTriggerRate');
    const pickerDrawer = document.getElementById('ratingPickerDrawer');
    if (!starsDisplay || !summaryEl || !triggerBtn) return;

    const totalVotes = Number(anchor?.votos_totales) || 0;
    const avgRating = Number(anchor?.valoracion_media) || 0;
    const myVote = anchor?.id ? Number(state.userVotes[anchor.id] || 0) : 0;

    const roundedStars = totalVotes > 0 ? Math.round(avgRating) : 0;
    starsDisplay.querySelectorAll('.passive-star').forEach((starEl) => {
        const starVal = Number(starEl.dataset.star);
        starEl.classList.toggle('filled', starVal <= roundedStars);
    });

    if (totalVotes === 0) {
        summaryEl.textContent = t('no_votes_yet');
    } else {
        const unit = totalVotes === 1 ? t('votes_singular') : t('votes_plural');
        summaryEl.textContent = `${avgRating.toFixed(1)} (${totalVotes} ${unit})`;
    }

    if (!anchor?.id) {
        triggerBtn.classList.add('hidden');
        pickerDrawer?.classList.add('hidden');
        state.ratingDrawerOpen = false;
        return;
    }

    triggerBtn.classList.remove('hidden');
    if (myVote > 0) {
        triggerBtn.textContent = `${myVote} ★`;
        triggerBtn.classList.remove('has-halo');
        triggerBtn.classList.add('is-voted');
    } else {
        triggerBtn.textContent = t('rate_btn');
        triggerBtn.classList.add('has-halo');
        triggerBtn.classList.remove('is-voted');
    }

    document.querySelectorAll('#ratingPickerStars .picker-star-btn').forEach((btn) => {
        const starVal = Number(btn.dataset.star);
        btn.classList.toggle('selected', starVal === myVote);
    });
}

async function submitStarVote(stars) {
    const anchor = state.activeAnchor;
    if (!anchor || !anchor.id || !supabaseClient) return;

    const prevVotes = Number(anchor.votos_totales) || 0;
    const prevAvg = Number(anchor.valoracion_media) || 0;
    const prevMyVote = Number(state.userVotes[anchor.id] || 0);

    let newVotes = prevVotes;
    let newAvg = prevAvg;
    if (prevMyVote > 0) {
        newAvg = prevVotes > 0 ? ((prevAvg * prevVotes) - prevMyVote + stars) / prevVotes : stars;
    } else {
        newVotes = prevVotes + 1;
        newAvg = ((prevAvg * prevVotes) + stars) / newVotes;
    }

    anchor.votos_totales = newVotes;
    anchor.valoracion_media = Number(newAvg.toFixed(2));
    saveUserVote(anchor.id, stars);

    state.ratingDrawerOpen = false;
    document.getElementById('ratingPickerDrawer')?.classList.add('hidden');
    renderAnchorRatingUI(anchor);
    showStatus(t('status_voted'), 1600);

    try {
        const { data, error } = await supabaseClient.rpc('votar_ancla', {
            p_ancla_id: anchor.id,
            p_device_id: state.deviceId,
            p_estrellas: stars
        });
        if (error) throw error;
        if (data && data.length > 0) {
            anchor.votos_totales = data[0].votos_totales;
            anchor.valoracion_media = data[0].valoracion_media;
            renderAnchorRatingUI(anchor);
        }
    } catch (err) {
        console.error(err);
        anchor.votos_totales = prevVotes;
        anchor.valoracion_media = prevAvg;
        if (prevMyVote > 0) saveUserVote(anchor.id, prevMyVote);
        else delete state.userVotes[anchor.id];
        renderAnchorRatingUI(anchor);
        showStatus(t('status_vote_error'), 2400);
    }
}

function renderAnchorReportUI(anchor) {
    const reportBtn = document.getElementById('btnReportAnchor');
    const reportDrawer = document.getElementById('reportPickerDrawer');
    if (!reportBtn || !reportDrawer) return;

    if (!anchor || !anchor.id) {
        reportBtn.classList.add('hidden');
        reportDrawer.classList.add('hidden');
        state.reportDrawerOpen = false;
        return;
    }

    reportBtn.classList.remove('hidden');
    const myReason = state.userReports[anchor.id] || '';
    reportBtn.classList.toggle('is-reported', Boolean(myReason));
    reportBtn.classList.toggle('is-open', state.reportDrawerOpen);

    const counts = {
        inappropriate: Number(anchor.reportes_inapropiado) || 0,
        historical_accuracy: Number(anchor.reportes_rigor) || 0,
        copyright_spam: Number(anchor.reportes_spam) || 0
    };

    reportDrawer.querySelectorAll('.report-reason-btn').forEach((btn) => {
        const reason = btn.dataset.reason;
        btn.classList.toggle('selected', reason === myReason);
        const countBadge = btn.querySelector('[data-count-reason]');
        if (countBadge) {
            countBadge.textContent = String(counts[reason] || 0);
        }
    });
}

async function toggleReportReason(reason) {
    const anchor = state.activeAnchor;
    if (!anchor || !anchor.id || !supabaseClient) return;

    const prevReason = state.userReports[anchor.id] || '';
    const isRemoving = prevReason === reason;
    const nextReason = isRemoving ? '' : reason;

    const reasonToField = {
        inappropriate: 'reportes_inapropiado',
        historical_accuracy: 'reportes_rigor',
        copyright_spam: 'reportes_spam'
    };

    const prevSnapshot = {
        reportes_inapropiado: Number(anchor.reportes_inapropiado) || 0,
        reportes_rigor: Number(anchor.reportes_rigor) || 0,
        reportes_spam: Number(anchor.reportes_spam) || 0,
        reportes_count: Number(anchor.reportes_count) || 0
    };

    if (prevReason && reasonToField[prevReason]) {
        const prevField = reasonToField[prevReason];
        anchor[prevField] = Math.max(0, (Number(anchor[prevField]) || 0) - 1);
    }
    if (nextReason && reasonToField[nextReason]) {
        const nextField = reasonToField[nextReason];
        anchor[nextField] = (Number(anchor[nextField]) || 0) + 1;
    }
    anchor.reportes_count =
        (Number(anchor.reportes_inapropiado) || 0) +
        (Number(anchor.reportes_rigor) || 0) +
        (Number(anchor.reportes_spam) || 0);

    saveUserReportReason(anchor.id, nextReason);
    renderAnchorReportUI(anchor);
    showStatus(isRemoving ? t('status_report_removed') : t('status_report_saved'), 1600);

    try {
        const { data, error } = await supabaseClient.rpc('gestionar_reporte_ancla', {
            p_ancla_id: anchor.id,
            p_device_id: state.deviceId,
            p_motivo: reason
        });
        if (error) throw error;
        if (data && data.length > 0) {
            const row = data[0];
            anchor.reportes_inapropiado = Number(row.reportes_inapropiado) || 0;
            anchor.reportes_rigor = Number(row.reportes_rigor) || 0;
            anchor.reportes_spam = Number(row.reportes_spam) || 0;
            anchor.reportes_count = Number(row.reportes_count) || 0;
            if (!row.mi_motivo) saveUserReportReason(anchor.id, '');
            else saveUserReportReason(anchor.id, row.mi_motivo);
            renderAnchorReportUI(anchor);
        }
    } catch (err) {
        console.error(err);
        Object.assign(anchor, prevSnapshot);
        saveUserReportReason(anchor.id, prevReason);
        renderAnchorReportUI(anchor);
        showStatus(t('status_report_error'), 2400);
    }
}

/* =========================================================
   TARJETA DE ANCLA (LÁMINA MINIMALISTA)
   ========================================================= */

function renderAnchorCard(anchor) {
    const card = document.getElementById('anchorCard');
    const badge = document.getElementById('anchorCategoryBadge');
    const scaleBadge = document.getElementById('anchorScaleBadge');
    const countdown = document.getElementById('anchorCountdown');
    const title = document.getElementById('anchorTitle');
    const metaRow = document.getElementById('anchorMetaRow');
    const desc = document.getElementById('anchorDesc');
    const link = document.getElementById('anchorLink');

    const cat = anchor.categoria || 'vision';
    const pal = SOUL_PALETTE[cat] || SOUL_PALETTE.vision;

    card.dataset.category = cat;
    badge.textContent = state.lang === 'en' ? pal.labelEn : pal.labelEs;
    title.textContent = anchor.titulo || t('untitled');

    const sc = Number(anchor.escala) || 1.0;
    if (Math.abs(sc - 1.0) <= 0.04) {
        scaleBadge.textContent = '1:1';
    } else {
        scaleBadge.textContent = `×${sc.toFixed(1)}`;
    }
    scaleBadge.classList.remove('hidden');

    mapPlan?.syncBadges();

    const hasDesc = Boolean(anchor.descripcion && anchor.descripcion.trim());
    const hasLink = Boolean(anchor.enlace_url && anchor.enlace_url.trim());

    if (hasDesc) {
        desc.textContent = anchor.descripcion.trim();
        desc.classList.remove('hidden');
    } else {
        desc.classList.add('hidden');
    }

    if (hasLink) {
        const cleanUrl = anchor.enlace_url.trim();
        link.href = cleanUrl;
        try {
            link.textContent = new URL(cleanUrl).hostname.replace(/^www\./, '');
        } catch (_) {
            link.textContent = 'Enlace';
        }
        link.classList.remove('hidden');
    } else {
        link.classList.add('hidden');
    }

    metaRow.classList.toggle('hidden', !hasDesc && !hasLink);

    if (cat === 'comercial' && anchor.expira_en) {
        const daysLeft = Math.max(0, Math.ceil((new Date(anchor.expira_en).getTime() - Date.now()) / 86400000));
        const unit = daysLeft === 1 ? t('day_singular') : t('days_plural');
        countdown.textContent = `${daysLeft} ${unit}`;
        countdown.classList.remove('hidden');
    } else {
        countdown.classList.add('hidden');
    }

    state.ratingDrawerOpen = false;
    state.reportDrawerOpen = false;
    document.getElementById('ratingPickerDrawer')?.classList.add('hidden');
    document.getElementById('reportPickerDrawer')?.classList.add('hidden');
    renderAnchorRatingUI(anchor);
    renderAnchorReportUI(anchor);

    const cardAnchorBtn = document.getElementById('btnCardAnchor');
    if (cardAnchorBtn) {
        cardAnchorBtn.textContent = t('anchored_state');
        cardAnchorBtn.classList.add('chip-btn-anchored');
    }

    card.classList.remove('hidden');
}

async function fetchWithTimeout(url, timeoutMs = MODEL_FETCH_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, { signal: controller.signal });
        return response;
    } finally {
        clearTimeout(timer);
    }
}

async function openAnchorInScene(anchor) {
    state.activeAnchor = anchor;
    state.pendingFile = null;
    state.selectedCategory = anchor.categoria || 'vision';
    state.isSolid = false;
    state.scaleMultiplier = Number(anchor.escala) || 1.0;

    state.anchorPose.offsetX = Number(anchor.pos_x) || 0;
    state.anchorPose.offsetY = 0;
    state.anchorPose.offsetZ = Number(anchor.pos_z) || -2.4;
    state.anchorPose.rotY = 0;
    syncPivotFromTopographicPose();

    mapPlan?.setFromAnchor(anchor);

    const solidityBtn = document.getElementById('btnToggleSolidity');
    if (solidityBtn) {
        solidityBtn.textContent = t('depth_toggle');
        solidityBtn.classList.remove('chip-btn-active');
    }

    renderAnchorCard(anchor);
    if (!isDesktopStudioDevice()) {
        placeModelOnFloorInFrontOfCamera(2.4);
    }
    lockSupportAndEnterWalkMode();

    if (anchor.modelo_url) {
        showStatus(t('status_loading_model'), 1600);
        try {
            const resp = await fetchWithTimeout(anchor.modelo_url);
            if (!resp.ok) throw new Error('HTTP_' + resp.status);
            const buffer = await resp.arrayBuffer();
            if (!isValidGlbBinary(buffer)) throw new Error('INVALID_GLB_REMOTE');

            const loader = new GLTFLoader();
            loader.parse(buffer, '', (gltf) => {
                mountModelInScene(gltf.scene, anchor.categoria || 'vision', false);
                showStatus(t('status_anchored_ok'), 1600);
            }, () => {
                showStatus(t('status_load_error'), 3200);
            });
        } catch (_) {
            showStatus(t('status_load_error'), 3200);
        }
    }
}

/* =========================================================
   GPS, BRÚJULA Y GIROSCOPIO 3DOF
   ========================================================= */

function handleDeviceOrientation(e) {
    if (isDesktopStudioDevice()) return;
    if (typeof e.alpha !== 'number' || typeof e.beta !== 'number' || typeof e.gamma !== 'number') return;

    const alpha = THREE.MathUtils.degToRad(e.alpha);
    const beta = THREE.MathUtils.degToRad(e.beta);
    const gamma = THREE.MathUtils.degToRad(e.gamma);
    const orient = window.screen?.orientation?.angle
        ? THREE.MathUtils.degToRad(window.screen.orientation.angle)
        : 0;

    _deviceEuler.set(beta, alpha, -gamma, 'YXZ');
    targetCameraQuat.setFromEuler(_deviceEuler);
    targetCameraQuat.multiply(_worldTransformQuat);
    _screenQuat.setFromAxisAngle(_upAxis, -orient);
    targetCameraQuat.multiply(_screenQuat);

    if (!state.hasGyroData) {
        state.hasGyroData = true;
        camera.quaternion.copy(targetCameraQuat);
        if (state.mode === 'adjust' && currentModelWrapper && !state.userTouchedFloor) {
            placeModelOnFloorInFrontOfCamera(2.4);
        }
    }

    if (isNomadObject() && state.anchorPose.isWorldLocked) return;

    if (typeof e.webkitCompassHeading === 'number') {
        state.headingRad = THREE.MathUtils.degToRad(e.webkitCompassHeading);
    } else {
        state.headingRad = THREE.MathUtils.degToRad(360 - e.alpha);
    }
}

function initGpsAndCompass() {
    if ('geolocation' in navigator) {
        navigator.geolocation.watchPosition(
            (pos) => {
                state.gps.lat = pos.coords.latitude;
                state.gps.lng = pos.coords.longitude;
                state.gps.ready = true;
                state.gps.error = null;
                updateRadarStatusText();
            },
            (err) => {
                state.gps.error = err.code;
                updateRadarStatusText();
            },
            { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 }
        );
    }

    if (!isDesktopStudioDevice()) {
        window.addEventListener('deviceorientation', handleDeviceOrientation);
    }
}

function updateRadarStatusText() {
    const statusEl = document.getElementById('radarGpsStatus');
    if (!statusEl) return;
    if (state.gps.ready) {
        statusEl.textContent = `${t('radar_ready')} · ${state.gps.lat.toFixed(5)}, ${state.gps.lng.toFixed(5)}`;
    } else if (state.gps.error) {
        statusEl.textContent = t('radar_denied');
    } else {
        statusEl.textContent = t('radar_locating');
    }
}

async function loadNearbyAnchors() {
    const list = document.getElementById('radarList');
    if (!list) return;
    updateRadarStatusText();

    if (!supabaseClient) {
        list.innerHTML = `<div class="radar-empty">Conecta Supabase en app.js para listar anclas.</div>`;
        return;
    }

    if (!state.gps.ready) {
        list.innerHTML = `<div class="radar-empty">${t('radar_locating')}</div>`;
        return;
    }

    const { data, error } = await supabaseClient.rpc('buscar_anclas_cercanas', {
        lat_usuario: state.gps.lat,
        lng_usuario: state.gps.lng,
        radio_metros: 200
    });

    if (error || !data || data.length === 0) {
        list.innerHTML = `<div class="radar-empty">${t('radar_empty')}</div>`;
        return;
    }

    list.innerHTML = '';
    data.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'radar-item';
        const distText = item.distancia_metros !== undefined ? `${Math.round(item.distancia_metros)} m` : '';
        const votesText = Number(item.votos_totales) > 0
            ? `★ ${Number(item.valoracion_media).toFixed(1)} (${item.votos_totales})`
            : '';

        btn.innerHTML = `
            <div class="radar-item-left">
                <span class="cat-dot dot-${item.categoria || 'vision'}"></span>
                <div>
                    <div class="radar-item-title">${escapeHtml(item.titulo || t('untitled'))}</div>
                    <div class="radar-item-meta">${[distText, votesText].filter(Boolean).join(' · ')}</div>
                </div>
            </div>
            <span>→</span>
        `;
        btn.addEventListener('click', () => {
            document.getElementById('radarModal').classList.add('hidden');
            openAnchorInScene(item);
        });
        list.appendChild(btn);
    });
}

async function checkDirectUrlAnchor() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id || !supabaseClient) return false;

    const { data, error } = await supabaseClient
        .from('locus_anchors')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !data) {
        showStatus(t('status_not_found'), 3200);
        return false;
    }

    if (data.categoria === 'comercial' && data.expira_en && new Date(data.expira_en).getTime() < Date.now()) {
        showStatus(t('status_not_found'), 3200);
        return false;
    }

    await openAnchorInScene(data);
    return true;
}

/* =========================================================
   UTILIDADES E IDIOMA
   ========================================================= */

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[m]));
}

async function copyTextSilent(text) {
    try {
        await navigator.clipboard.writeText(text);
    } catch (_) {
        const tmp = document.createElement('input');
        tmp.value = text;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        document.body.removeChild(tmp);
    }
}

function setLanguage(lang) {
    state.lang = lang === 'en' ? 'en' : 'es';
    document.documentElement.lang = state.lang;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        el.textContent = t(key);
    });

    const solidityBtn = document.getElementById('btnToggleSolidity');
    if (solidityBtn) {
        solidityBtn.textContent = state.isSolid ? t('depth_solid') : t('depth_toggle');
    }

    document.getElementById('langEs').classList.toggle('active', state.lang === 'es');
    document.getElementById('langEn').classList.toggle('active', state.lang === 'en');

    if (state.activeAnchor) {
        renderAnchorCard(state.activeAnchor);
    }
}

/* =========================================================
   LANZADOR DE IAs POR PULSACIÓN LARGA EN (+)
   ========================================================= */

const AI_PROVIDERS = [
    {
        id: 'claude',
        name: 'Claude',
        badge: 'MCP · Voz directo',
        active: true,
        url: 'https://claude.ai/new'
    },
    {
        id: 'chatgpt',
        name: 'ChatGPT',
        badge: 'Actions · Voz directo',
        active: true,
        url: 'https://chatgpt.com/'
    },
    {
        id: 'gemini',
        name: 'Gemini',
        badge: 'Próximamente',
        active: false,
        url: 'https://gemini.google.com/app'
    }
];

function openAiLauncherModal() {
    const modal = document.getElementById('aiLauncherModal');
    const list = document.getElementById('aiLauncherList');
    const gpsBadge = document.getElementById('aiLauncherGpsBadge');
    if (!modal || !list) return;

    const hasGps = state.gps && state.gps.ready && (state.gps.lat !== 0 || state.gps.lng !== 0);
    if (gpsBadge) {
        gpsBadge.textContent = hasGps
            ? `GPS listo · ${state.gps.lat.toFixed(5)}, ${state.gps.lng.toFixed(5)}`
            : 'Sin GPS · Objeto portátil';
    }

    list.innerHTML = AI_PROVIDERS.map((ai) => `
        <button type="button" class="ai-provider-btn" data-ai-id="${ai.id}">
            <span class="ai-provider-left">
                <span class="cat-dot ${ai.active ? 'dot-memoria' : 'dot-vision'}"></span>
                <span>${ai.name}</span>
            </span>
            <span class="ai-provider-badge ${ai.active ? 'is-active' : ''}">${ai.badge}</span>
        </button>
    `).join('');

    list.querySelectorAll('.ai-provider-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const ai = AI_PROVIDERS.find((item) => item.id === btn.dataset.aiId);
            if (!ai) return;

            if (hasGps && navigator.clipboard) {
                const coords = `${state.gps.lat.toFixed(6)}, ${state.gps.lng.toFixed(6)}`;
                navigator.clipboard.writeText(coords).catch(() => {});
                showStatus(`Coordenadas copiadas (${coords}) · Abre el micro en ${ai.name}`, 1600);
            } else {
                showStatus(`Abriendo ${ai.name} · Pulsa el micrófono para dictar`, 1600);
            }

            modal.classList.add('hidden');
            window.open(ai.url, '_blank', 'noopener');
        });
    });

    modal.classList.remove('hidden');
}

function setupAddButtonLongPress() {
    const addBtn = document.getElementById('btnAddVolume');
    if (!addBtn) return;

    let pressTimer = null;
    let longPressTriggered = false;

    const startPress = () => {
        longPressTriggered = false;
        clearTimeout(pressTimer);
        pressTimer = setTimeout(() => {
            longPressTriggered = true;
            if (navigator.vibrate) navigator.vibrate(25);
            openAiLauncherModal();
        }, 450);
    };

    const cancelPress = () => {
        clearTimeout(pressTimer);
    };

    addBtn.addEventListener('pointerdown', startPress);
    addBtn.addEventListener('pointerup', cancelPress);
    addBtn.addEventListener('pointerleave', cancelPress);
    addBtn.addEventListener('pointercancel', cancelPress);
    addBtn.addEventListener('contextmenu', (e) => e.preventDefault());

    addBtn.addEventListener('click', (e) => {
        if (longPressTriggered) {
            e.preventDefault();
            e.stopPropagation();
            longPressTriggered = false;
        }
    });

    document.getElementById('btnCloseAiLauncher')?.addEventListener('click', () => {
        document.getElementById('aiLauncherModal')?.classList.add('hidden');
    });
}

/* =========================================================
   INICIALIZACIÓN Y EVENTOS
   ========================================================= */

function bindEvents() {
    document.getElementById('btnWakeCamera')?.addEventListener('click', async () => {
        if (state.xrSupported && !state.xrSession && !isDesktopStudioDevice()) {
            if (currentModelWrapper) capturePendingXRHandoff();
            const wakeBtn = document.getElementById('btnWakeCamera');
            if (wakeBtn) wakeBtn.classList.add('hidden');
            const started = await startWebXRSessionIfSupported();
            if (!started) {
                state.pendingXRHandoff = null;
                startCameraStream();
            }
            return;
        }
        startCameraStream();
    });

    document.getElementById('btnDismissArCompat')?.addEventListener('click', () => {
        dismissArCompatNotice();
    });

    document.getElementById('glbInput').addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (file) handleGlbSelection(file);
        e.target.value = '';
    });

    document.getElementById('btnConfirmPlace').addEventListener('click', async () => {
        if (state.xrSupported && !state.xrSession && !isDesktopStudioDevice()) {
            capturePendingXRHandoff();
            const started = await startWebXRSessionIfSupported();
            if (!started) state.pendingXRHandoff = null;
        }
        lockSupportAndEnterWalkMode();
    });

    document.getElementById('btnCancelAdjust').addEventListener('click', () => {
        if (state.activeAnchor) {
            lockSupportAndEnterWalkMode();
        } else {
            closeAnchorAndReset();
        }
    });

    document.getElementById('btnVisitorAdjust').addEventListener('click', () => {
        if (isDesktopStudioDevice()) {
            mapPlan?.open();
        } else {
            enterGroundAdjustMode();
        }
    });

    document.getElementById('btnCardAnchor').addEventListener('click', async () => {
        if (state.xrSupported && !state.xrSession && !isDesktopStudioDevice()) {
            capturePendingXRHandoff();
            const started = await startWebXRSessionIfSupported();
            if (!started) state.pendingXRHandoff = null;
        }
        lockSupportAndEnterWalkMode();
    });

    document.getElementById('btnShareAnchor').addEventListener('click', async () => {
        if (state.activeAnchor && state.activeAnchor.id) {
            const shareUrl = `${window.location.origin}${window.location.pathname}?id=${state.activeAnchor.id}`;
            await copyTextSilent(shareUrl);
            if (navigator.share) {
                try {
                    await navigator.share({
                        title: state.activeAnchor.titulo || 'Locusphere.org',
                        url: shareUrl
                    });
                    return;
                } catch (_) {}
            }
            showStatus(t('status_copied'), 1600);
        } else {
            mapPlan?.syncBadges();
            const hasGeo = Boolean(mapPlan?.getPlannedGeo?.()) || Boolean(
                state.activeAnchor &&
                (Math.abs(Number(state.activeAnchor.lat) || 0) > 0.00001 ||
                 Math.abs(Number(state.activeAnchor.lng) || 0) > 0.00001)
            );
            const geoMsg = hasGeo
                ? (state.lang === 'en'
                    ? 'Territorial Mode · Map-anchored (1:1 scale)'
                    : 'Modo Territorial · Ubicado en el mapa (escala 1:1)')
                : (state.lang === 'en'
                    ? 'Nomad Mode · Free scale & placement'
                    : 'Modo Nómada · Escala y ubicación libres');
            const geoStatusEl = document.getElementById('classifyGeoStatus');
            if (geoStatusEl) geoStatusEl.textContent = geoMsg;
            resetPublishButton();
            document.getElementById('classifyModal').classList.remove('hidden');
        }
    });

    document.getElementById('btnTriggerRate').addEventListener('click', () => {
        if (!state.activeAnchor || !state.activeAnchor.id) return;
        state.ratingDrawerOpen = !state.ratingDrawerOpen;
        document.getElementById('ratingPickerDrawer').classList.toggle('hidden', !state.ratingDrawerOpen);
        if (state.ratingDrawerOpen && state.reportDrawerOpen) {
            state.reportDrawerOpen = false;
            document.getElementById('reportPickerDrawer')?.classList.add('hidden');
            renderAnchorReportUI(state.activeAnchor);
        }
    });

    document.querySelectorAll('#ratingPickerStars .picker-star-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const stars = Number(btn.dataset.star);
            if (stars >= 1 && stars <= 5) {
                submitStarVote(stars);
            }
        });
    });

    document.getElementById('btnReportAnchor')?.addEventListener('click', () => {
        if (!state.activeAnchor || !state.activeAnchor.id) return;
        state.reportDrawerOpen = !state.reportDrawerOpen;
        document.getElementById('reportPickerDrawer')?.classList.toggle('hidden', !state.reportDrawerOpen);
        if (state.reportDrawerOpen && state.ratingDrawerOpen) {
            state.ratingDrawerOpen = false;
            document.getElementById('ratingPickerDrawer')?.classList.add('hidden');
        }
        renderAnchorReportUI(state.activeAnchor);
    });

    document.getElementById('btnCloseReportDrawer')?.addEventListener('click', () => {
        state.reportDrawerOpen = false;
        document.getElementById('reportPickerDrawer')?.classList.add('hidden');
        renderAnchorReportUI(state.activeAnchor);
    });

    document.querySelectorAll('#reportReasonsList .report-reason-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            const reason = btn.dataset.reason;
            if (reason) toggleReportReason(reason);
        });
    });

    document.getElementById('btnToggleSolidity').addEventListener('click', () => {
        if (!currentModelWrapper) return;
        state.isSolid = !state.isSolid;
        const cat = state.activeAnchor?.categoria || state.selectedCategory;
        applyMaterialSoul(currentModelWrapper, cat, state.isSolid);
        const btn = document.getElementById('btnToggleSolidity');
        btn.textContent = state.isSolid ? t('depth_solid') : t('depth_toggle');
        btn.classList.toggle('chip-btn-active', state.isSolid);
    });

    document.getElementById('btnCloseAnchor').addEventListener('click', () => {
        closeAnchorAndReset();
        if (isDesktopStudioDevice()) {
            mapPlan?.open({ pcStudioStartup: true });
        }
    });

    document.getElementById('btnInfo').addEventListener('click', () => {
        document.getElementById('infoModal').classList.remove('hidden');
    });

    document.getElementById('btnExplore')?.addEventListener('click', () => {
        document.getElementById('infoModal').classList.add('hidden');
        document.getElementById('radarModal').classList.remove('hidden');
        loadNearbyAnchors();
    });

    document.getElementById('btnCopyEmail')?.addEventListener('click', async () => {
        await copyTextSilent('locusphere@proton.me');
        showStatus(t('email_copied'), 1600);
    });

    document.getElementById('btnRetryGps')?.addEventListener('click', () => {
        updateRadarStatusText();
        loadNearbyAnchors();
    });

    document.querySelectorAll('#categorySelector .cat-option').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#categorySelector .cat-option').forEach((b) => b.classList.remove('selected'));
            btn.classList.add('selected');
            state.selectedCategory = btn.dataset.cat;
            document.getElementById('commercialDurationBox').classList.toggle('hidden', state.selectedCategory !== 'comercial');
            if (currentModelWrapper) {
                applyMaterialSoul(currentModelWrapper, state.selectedCategory, state.isSolid);
                pulseGroundAnchorCircle(state.selectedCategory);
                mapPlan?.rebuildPlanMesh();
            }
        });
    });

    document.querySelectorAll('.dur-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.dur-btn').forEach((b) => b.classList.remove('selected'));
            btn.classList.add('selected');
            state.commercialDays = Number(btn.dataset.days) || 30;
        });
    });

    document.getElementById('btnPublishAnchor').addEventListener('click', handlePublishOrShareClick);

    document.getElementById('btnCloseClassify').addEventListener('click', () => {
        resetPublishButton();
        document.getElementById('classifyModal').classList.add('hidden');
    });
    document.getElementById('btnCloseRadar').addEventListener('click', () => {
        document.getElementById('radarModal').classList.add('hidden');
    });
    document.getElementById('btnCloseInfo').addEventListener('click', () => {
        document.getElementById('infoModal').classList.add('hidden');
    });

    document.getElementById('langEs').addEventListener('click', () => setLanguage('es'));
    document.getElementById('langEn').addEventListener('click', () => setLanguage('en'));
}

window.LocusphereEngine = {
    version: '1.3.1-plan-studio',
    setOpticalSeeThrough(enabled) {
        document.body.classList.toggle('optical-see-through', Boolean(enabled));
    },
    startWebXR: startWebXRSessionIfSupported,
    recenterInFront(distance = 2.4) {
        placeModelOnFloorInFrontOfCamera(distance);
    },
    getAnchorPose() {
        return {
            lat: state.plannedGeo?.lat ?? state.anchorPose.lat,
            lng: state.plannedGeo?.lng ?? state.anchorPose.lng,
            alt: state.anchorPose.alt,
            azimut: state.plannedGeo?.azimut ?? state.anchorPose.azimut,
            scale: state.scaleMultiplier,
            isWorldLocked: state.anchorPose.isWorldLocked
        };
    }
};

document.addEventListener('DOMContentLoaded', async () => {
    state.deviceId = getOrCreateDeviceId();
    loadUserVotes();
    loadUserReports();
    syncOrientationLayout();
    initThreeScene();
    initTactileControls();
    initGpsAndCompass();

    mapPlan = initMapPlanModule({
        THREE,
        state,
        SOUL_PALETTE,
        getCurrentModelWrapper: () => currentModelWrapper,
        getAnchorPivot: () => anchorPivot,
        getCamera: () => camera,
        getRenderer: () => renderer,
        syncPivotFromTopographicPose,
        handleGlbSelection,
        lockSupportAndEnterWalkMode,
        showStatus,
        updateScaleBadgeUI
    });

    bindEvents();
    setupAddButtonLongPress();

    const browserLang = (navigator.language || 'es').toLowerCase().startsWith('en') ? 'en' : 'es';
    setLanguage(browserLang);

    if (isDesktopStudioDevice()) {
        document.body.classList.add('pc-studio-active');
    } else {
        startCameraStream();
        checkAndShowArCompatNotice();
    }

    const openedDirect = await checkDirectUrlAnchor();
    if (!openedDirect && isDesktopStudioDevice()) {
        mapPlan.open({ pcStudioStartup: true });
    }
});