import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const SUPABASE_URL = 'https://jxcmvmgorxtnuucwhtlk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_t7H3N_svBg-CekLbGO95qg_KrD-su5U';

const supabaseClient = (SUPABASE_URL.startsWith('http') && window.supabase)
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const IN_SITU_RADIUS_METERS = 80;
const STORAGE_BUCKET = 'obras-3d';
const VOTED_STORAGE_KEY = 'locusphere_voted_anchors_v2';
const REPORTED_STORAGE_KEY = 'locusphere_reported_anchors_v3';
const LANG_STORAGE_KEY = 'locusphere_lang_v1';
const MIN_VOTES_FOR_FULL_VITALITY = 3;
const DEFAULT_FLOOR_DROP_METERS = 1.35;
const CONTACT_EMAIL = 'locusphere@proton.me';

const MAX_HOSTED_RAW_BYTES = 8 * 1024 * 1024;
const MAX_HOSTED_STRIPPED_BYTES = 3 * 1024 * 1024;

const REASON_COLUMN_MAP = {
    inappropriate: 'reportes_inappropriate',
    historical_accuracy: 'reportes_accuracy',
    copyright_spam: 'reportes_copyright'
};

const I18N = {
    es: {
        explore: 'Explorar',
        depth_toggle: 'Volumen',
        adjust: 'Ajustar',
        anchor_btn: 'Anclar',
        share: 'Compartir',
        cancel: 'Cancelar',
        done_btn: 'Volver',
        refresh: 'Actualizar',
        copy_email: 'Copiar',
        wake_camera: 'Activar cámara',
        untitled: 'Lugar sin título',
        rate_btn: 'Valorar',
        rated_btn: 'Valorado',
        rate_prompt: 'Puntuación',
        no_votes_yet: 'Sin votos',
        report_tooltip: 'Avisos de la comunidad',
        report_prompt: 'Avisos de la comunidad',
        report_reason_inappropriate: 'Contenido inapropiado u ofensivo',
        report_reason_accuracy: 'Ubicación o rigor histórico incorrecto',
        report_reason_copyright: 'Problemas de derechos o spam comercial',
        support_banner: 'Apunta al suelo y pulsa Anclar',
        ar_compat_notice: 'Este dispositivo o navegador no dispone de WebXR / ARCore, necesarios para la inmersión espacial 3D completa. Puedes explorar el volumen en pantalla.',
        hud_hint: 'Mueve el móvil o 1 dedo en suelo · 2 dedos: escala y giro',
        classify_title: 'Publicar lugar',
        cat_memoria: 'Memoria',
        cat_memoria_desc: 'Patrimonio histórico',
        cat_vision: 'Visión',
        cat_vision_desc: 'Nueva creación',
        cat_comercial: 'Comercial',
        cat_comercial_desc: 'Plazo garantizado',
        legend_memoria: 'Patrimonio',
        legend_vision: 'Nueva creación',
        legend_comercial: 'Plazo patrocinado',
        duration_label: 'Plazo:',
        days_30: '30 días',
        year_1: '1 año',
        commercial_beta_note: 'Fase piloto · Sin coste temporal',
        optional_meta: 'Título, enlace o servidor externo (opcional)',
        byos_hint: 'Alojamiento externo (.glb) · Conserva texturas sin coste de nube',
        publish_share: 'Publicar y compartir',
        radar_title: 'Esfera cercana',
        radar_empty: 'Sin volúmenes cercanos. Pulsa + para situar uno.',
        radar_no_db: 'Base de datos no conectada.',
        radar_locating: 'Buscando GPS...',
        org_tagline: '«La esfera abierta de los lugares»',
        org_desc: 'Registro abierto de volúmenes arquitectónicos y patrimonio a escala real en el espacio físico.',
        status_loaded: 'Apunta al suelo y pulsa Anclar',
        status_place_support: 'Apunta al suelo y pulsa Anclar',
        status_support_locked: 'Anclado en el suelo · Camina alrededor',
        status_landscape_immersive: 'Vista inmersiva · Gira a vertical para ficha',
        status_camera_denied: 'Cámara bloqueada',
        status_publishing: 'Publicando...',
        status_published: 'Publicado y enlace copiado',
        status_copied: 'Enlace copiado',
        status_maquette_converted: 'Convertido a maqueta portátil · Visión (Ámbar)',
        status_maquette_shared: 'Enlace de maqueta portátil copiado',
        status_email_copied: 'Correo copiado',
        status_voted: 'Valoración guardada',
        status_vote_updated: 'Valoración actualizada',
        status_reported: 'Aviso registrado',
        status_report_updated: 'Aviso actualizado',
        status_report_removed: 'Aviso retirado',
        status_reclassified_vision: 'Reclasificado a Visión por consenso comunitario',
        status_hidden_by_community: 'Retirado del radar por consenso comunitario',
        status_file_too_large: 'Archivo demasiado pesado (máx. 8 MB)',
        status_invalid_glb: 'Archivo .glb no válido',
        status_invalid_byos: 'Enlace BYOS debe ser https://.../*.glb',
        status_load_error: 'Error al cargar .glb',
        status_save_error: 'Error al guardar',
        status_solid_on: 'Volumen sólido',
        status_solid_off: 'Alma translúcida',
        status_real_textures: 'Materia real (BYOS)',
        placeholder_title: 'Título',
        placeholder_desc: 'Contexto breve',
        placeholder_link: 'https://es.wikipedia.org/wiki/...',
        placeholder_byos: 'BYOS: https://tu-servidor.org/modelo.glb'
    },
    en: {
        explore: 'Explore',
        depth_toggle: 'Volume',
        adjust: 'Adjust',
        anchor_btn: 'Anchor',
        share: 'Share',
        cancel: 'Cancel',
        done_btn: 'Back',
        refresh: 'Refresh',
        copy_email: 'Copy',
        wake_camera: 'Enable camera',
        untitled: 'Untitled place',
        rate_btn: 'Rate',
        rated_btn: 'Rated',
        rate_prompt: 'Rating',
        no_votes_yet: 'No ratings',
        report_tooltip: 'Community notices',
        report_prompt: 'Community notices',
        report_reason_inappropriate: 'Inappropriate or offensive content',
        report_reason_accuracy: 'Incorrect location or historical accuracy',
        report_reason_copyright: 'Copyright issues or commercial spam',
        support_banner: 'Aim at the floor and tap Anchor',
        ar_compat_notice: 'This device or browser lacks WebXR / ARCore (Google Play Services for AR), required for full 3D spatial immersion. You can still explore the volume on screen.',
        hud_hint: 'Move phone or 1 finger on floor · 2 fingers: scale & rotate',
        classify_title: 'Publish place',
        cat_memoria: 'Memory',
        cat_memoria_desc: 'Historical heritage',
        cat_vision: 'Vision',
        cat_vision_desc: 'New creation',
        cat_comercial: 'Commercial',
        cat_comercial_desc: 'Guaranteed term',
        legend_memoria: 'Heritage',
        legend_vision: 'New creation',
        legend_comercial: 'Sponsored term',
        duration_label: 'Term:',
        days_30: '30 days',
        year_1: '1 year',
        commercial_beta_note: 'Pilot phase · Temporarily free',
        optional_meta: 'Title, link or external host (optional)',
        byos_hint: 'External .glb host · Preserves textures at zero cloud cost',
        publish_share: 'Publish & share',
        radar_title: 'Nearby sphere',
        radar_empty: 'No nearby volumes. Tap + to place one.',
        radar_no_db: 'Database not connected.',
        radar_locating: 'Locating GPS...',
        org_tagline: '“The open sphere of places”',
        org_desc: 'Open spatial registry of architectural volumes and heritage at real scale in the physical world.',
        status_loaded: 'Aim at the floor and tap Anchor',
        status_place_support: 'Aim at the floor and tap Anchor',
        status_support_locked: 'Anchored on floor · Walk around',
        status_landscape_immersive: 'Immersive view · Rotate upright for card',
        status_camera_denied: 'Camera blocked',
        status_publishing: 'Publishing...',
        status_published: 'Published & link copied',
        status_copied: 'Link copied',
        status_maquette_converted: 'Converted to portable maquette · Vision (Amber)',
        status_maquette_shared: 'Portable maquette link copied',
        status_email_copied: 'Email copied',
        status_voted: 'Rating saved',
        status_vote_updated: 'Rating updated',
        status_reported: 'Notice recorded',
        status_report_updated: 'Notice updated',
        status_report_removed: 'Notice removed',
        status_reclassified_vision: 'Reclassified to Vision by community consensus',
        status_hidden_by_community: 'Removed from radar by community consensus',
        status_file_too_large: 'File too large (max 8 MB)',
        status_invalid_glb: 'Invalid .glb file',
        status_invalid_byos: 'BYOS URL must be https://.../*.glb',
        status_load_error: 'Failed to load .glb',
        status_save_error: 'Save error',
        status_solid_on: 'Solid volume',
        status_solid_off: 'Translucent soul',
        status_real_textures: 'Real materials (BYOS)',
        placeholder_title: 'Title',
        placeholder_desc: 'Brief context',
        placeholder_link: 'https://en.wikipedia.org/wiki/...',
        placeholder_byos: 'BYOS: https://your-server.org/model.glb'
    }
};

function detectInitialLanguage() {
    try {
        const saved = localStorage.getItem(LANG_STORAGE_KEY);
        if (saved === 'es' || saved === 'en') return saved;
    } catch (_) {}

    const navLang = (navigator.languages?.[0] || navigator.language || 'en').toLowerCase();
    return navLang.startsWith('es') ? 'es' : 'en';
}

const state = {
    lang: detectInitialLanguage(),
    mode: 'idle', // 'idle' | 'placing_new' | 'placing_support' | 'viewing'
    pendingFile: null,
    pendingBlobUrl: null,
    localDraftAnchor: null,
    activeAnchor: null,
    initialScaleOnOpen: 1.0,
    scaleModifiedByUser: false,
    convertedFromMemoriaToMaquette: false,
    isCreatorPreview: false,
    selectedCategory: 'vision',
    commercialDays: 30,
    solidDepthMode: false,
    supportLocked: false,
    floorAimLocked: false,
    detectedFloorY: null,
    snapToNextDetectedFloor: false,
    cameraStream: null,
    cameraPermissionDenied: false,
    xrSupported: false,
    xrActive: false,
    xrSession: null,
    userDisabledXr: false,
    xrInterruptedBySystem: false,
    needsRelocalization: false,
    lastCameraRelDistance: 2.4,
    isLandscapeImmersive: false,
    isScalingGesture: false,
    gps: { lat: 37.1773, lng: -3.5986, alt: 0, accuracy: null, ready: false },
    smoothedGps: null,
    pose: {
        x: 0,
        y: 2.5,
        z: -DEFAULT_FLOOR_DROP_METERS,
        azimut: 0,
        scale: 1.0
    },
    worldOriginGps: null,
    userLocalOffset: { east: 0, north: 0, up: 0 },
    manualWalkOffset: { east: 0, north: 0, up: 0 },
    manualCameraYaw: 0,
    hasGyroData: false,
    arNoticeDismissed: false
};

const SOUL_PALETTE = {
    memoria: {
        coreHex: 0xCCE6EB,
        solidHex: 0x89B6C0,
        edgeHex: 0x132E36,
        emissiveHex: 0x1D3B44,
        ringHex: 0x2F6F78,
        dimLineHex: 0x9CE7F0
    },
    vision: {
        coreHex: 0xF9EED8,
        solidHex: 0xD8B474,
        edgeHex: 0x3D2D10,
        emissiveHex: 0x3A2C12,
        ringHex: 0xC98821,
        dimLineHex: 0xFBE094
    },
    comercial: {
        coreHex: 0xF9DDD7,
        solidHex: 0xDC8B7E,
        edgeHex: 0x4A1B14,
        emissiveHex: 0x421A13,
        ringHex: 0xD95B49,
        dimLineHex: 0xFFB7AB
    }
};

function formatArchitecturalScaleRatio(scaleValue) {
    if (!Number.isFinite(scaleValue) || scaleValue <= 0) return '1:1';
    if (Math.abs(scaleValue - 1) < 0.03) return '1:1';
    if (scaleValue < 1) {
        const denom = Math.max(2, Math.round(1 / scaleValue));
        return `1:${denom}`;
    }
    const mult = scaleValue < 10 ? Number(scaleValue.toFixed(1)) : Math.round(scaleValue);
    return `${mult}:1`;
}

function updateScaleBadgeUI() {
    const scaleBadge = document.getElementById('anchorScaleBadge');
    if (!scaleBadge) return;
    const ratio = formatArchitecturalScaleRatio(state.pose.scale);
    if (ratio === '1:1') {
        scaleBadge.classList.add('hidden');
    } else {
        scaleBadge.textContent = ratio;
        scaleBadge.classList.remove('hidden');
    }
}

function handleUserScaleMutation() {
    const base = state.initialScaleOnOpen || 1.0;
    const relChange = Math.abs(state.pose.scale - base) / Math.max(0.0001, base);
    if (relChange < 0.03) return;

    state.scaleModifiedByUser = true;

    // Si es un volumen de Memoria (Azul 1:1) y el usuario cambia su escala,
    // se convierte automáticamente en una Maqueta Portátil de capa Visión (Ámbar) sin ubicación fija.
    if (state.activeAnchor && state.activeAnchor.categoria === 'memoria') {
        state.activeAnchor.categoria = 'vision';
        state.activeAnchor.lat = 0;
        state.activeAnchor.lng = 0;
        state.convertedFromMemoriaToMaquette = true;

        if (currentModelWrapper) {
            applyTranslucentSoulStyle(
                currentModelWrapper,
                'vision',
                state.activeAnchor,
                isExternalByosAnchor(state.activeAnchor)
            );
        }
        populateAnchorCardUI(state.activeAnchor, false);
        showStatus(I18N[state.lang].status_maquette_converted);
    } else if (state.localDraftAnchor && state.selectedCategory === 'memoria') {
        state.selectedCategory = 'vision';
        state.localDraftAnchor.categoria = 'vision';
        document.querySelectorAll('.cat-option').forEach((o) => {
            o.classList.toggle('selected', o.dataset.cat === 'vision');
        });
        if (currentModelWrapper) {
            applyTranslucentSoulStyle(currentModelWrapper, 'vision', 1.0, false);
        }
        populateAnchorCardUI(state.localDraftAnchor, true);
        showStatus(I18N[state.lang].status_maquette_converted);
    }

    updateScaleBadgeUI();
}

function hasActiveModelInScene() {
    return Boolean(currentModelWrapper || state.activeAnchor || state.localDraftAnchor);
}

function syncHeaderLayoutState() {
    const exploring = state.mode !== 'idle' || Boolean(state.activeAnchor || state.localDraftAnchor);
    document.body.classList.toggle('is-exploring', exploring);
}

function setImmersiveLandscape(active) {
    const next = Boolean(active);
    if (state.isLandscapeImmersive === next) return;
    state.isLandscapeImmersive = next;
    document.body.classList.toggle('immersive-landscape', next);

    if (next) {
        closeRatingPickerDrawer();
        closeReportPickerDrawer();
        hideDimensionsImmediately();
        if (state.mode === 'viewing' && (state.activeAnchor || state.localDraftAnchor)) {
            showStatus(I18N[state.lang].status_landscape_immersive);
        }
    }
    updateArCompatibilityNotice();
}

function updateArCompatibilityNotice() {
    const banner = document.getElementById('arCompatBanner');
    if (!banner) return;

    if (state.arNoticeDismissed || state.isLandscapeImmersive || state.xrActive) {
        banner.classList.add('hidden');
        return;
    }

    if (!state.xrSupported) {
        banner.classList.remove('hidden');
    } else {
        banner.classList.add('hidden');
    }
}

/* ==========================================
   VALIDACIÓN BINARIA .GLB Y BYOS EXTERNO
   ========================================== */

async function validateGlbFile(file) {
    if (!file) return { ok: false, reason: 'invalid' };
    if (!file.name.toLowerCase().endsWith('.glb')) {
        return { ok: false, reason: 'invalid' };
    }
    if (file.size > MAX_HOSTED_RAW_BYTES) {
        return { ok: false, reason: 'too_large' };
    }
    try {
        const headerBuf = await file.slice(0, 4).arrayBuffer();
        const view = new DataView(headerBuf);
        if (view.byteLength < 4 || view.getUint32(0, true) !== 0x46546C67) {
            return { ok: false, reason: 'invalid' };
        }
    } catch (_) {
        return { ok: false, reason: 'invalid' };
    }
    return { ok: true };
}

function isValidHttpsGlbUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    try {
        const parsed = new URL(rawUrl.trim());
        if (parsed.protocol !== 'https:') return false;
        return parsed.pathname.toLowerCase().endsWith('.glb');
    } catch (_) {
        return false;
    }
}

function isExternalByosAnchor(anchor) {
    if (!anchor) return false;
    if (anchor.es_externo === true) return true;
    if (typeof anchor.url_modelo === 'string' && !anchor.url_modelo.includes(SUPABASE_URL)) {
        return true;
    }
    return false;
}

/* ==========================================
   VITALIDAD Y OCLUSIÓN DE PROFUNDIDAD 3D
   ========================================== */

function computeVitalFactor(anchor) {
    if (!anchor) return 1.0;

    if (anchor.expira_en) {
        const expMs = new Date(anchor.expira_en).getTime();
        if (!Number.isNaN(expMs)) {
            const msLeft = Math.max(0, expMs - Date.now());
            const inferredDays = anchor.duracion_dias || (msLeft > 31 * 86400000 ? 365 : 30);
            const totalMs = Math.max(1, inferredDays * 24 * 60 * 60 * 1000);
            const remainingRatio = Math.min(1, msLeft / totalMs);
            if (remainingRatio > 0.30) {
                const t = (remainingRatio - 0.30) / 0.70;
                return 0.82 + 0.18 * t;
            }
            const t = remainingRatio / 0.30;
            return 0.25 + 0.57 * Math.pow(t, 1.25);
        }
    }

    const votes = Math.max(0, anchor.estrellas_votos || 0);
    if (votes === 0) {
        return 0.72;
    }

    const avg = Math.min(5, Math.max(1, (anchor.estrellas_suma || 0) / votes));
    const qualityFactor = 0.68 + 0.32 * ((avg - 1) / 4);
    const consensusWeight = Math.min(1, votes / MIN_VOTES_FOR_FULL_VITALITY);
    return 0.70 + (qualityFactor - 0.70) * (0.45 + 0.55 * consensusWeight);
}

function createSoulCoreMaterial(category, vitalFactor = 1.0, solidMode = false) {
    const pal = SOUL_PALETTE[category] || SOUL_PALETTE.vision;
    const v = Math.min(1, Math.max(0.30, vitalFactor));

    return new THREE.ShaderMaterial({
        transparent: true,
        depthTest: true,
        depthWrite: true,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
        side: THREE.FrontSide,
        uniforms: {
            uCoreColor: { value: new THREE.Color(solidMode ? pal.solidHex : pal.coreHex) },
            uEdgeColor: { value: new THREE.Color(pal.edgeHex) },
            uEmissiveColor: { value: new THREE.Color(pal.emissiveHex) },
            uLightDir: { value: new THREE.Vector3(0.45, 0.82, 0.35).normalize() },
            uVital: { value: v },
            uSolidMode: { value: solidMode ? 1.0 : 0.0 }
        },
        vertexShader: /* glsl */ `
            varying vec3 vNormalView;
            varying vec3 vNormalWorld;
            varying vec3 vViewPosition;
            void main() {
                vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                vViewPosition = -mvPosition.xyz;
                vNormalView = normalize(normalMatrix * normal);
                vNormalWorld = normalize(mat3(modelMatrix) * normal);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: /* glsl */ `
            uniform vec3 uCoreColor;
            uniform vec3 uEdgeColor;
            uniform vec3 uEmissiveColor;
            uniform vec3 uLightDir;
            uniform float uVital;
            uniform float uSolidMode;
            varying vec3 vNormalView;
            varying vec3 vNormalWorld;
            varying vec3 vViewPosition;

            void main() {
                vec3 normalV = normalize(vNormalView);
                vec3 normalW = normalize(vNormalWorld);
                vec3 viewDir = normalize(vViewPosition);

                float sun = clamp(dot(normalW, uLightDir), 0.0, 1.0);
                float hemi = 0.5 + 0.5 * normalW.y;
                float shade = mix(0.62, 1.14, sun * 0.65 + hemi * 0.35);

                float ndotv = clamp(abs(dot(normalV, viewDir)), 0.0, 1.0);
                float fresnel = pow(1.0 - ndotv, 1.85);

                vec3 litColor = uCoreColor * shade;
                vec3 baseTint = mix(litColor, uEdgeColor, fresnel * 0.30) + uEmissiveColor * 0.10;

                float alphaTranslucent = mix(0.46, 0.84, fresnel) * uVital;
                float alphaSolid = mix(0.88, 0.98, fresnel);
                float alpha = mix(alphaTranslucent, alphaSolid, uSolidMode);

                gl_FragColor = vec4(baseTint, clamp(alpha, 0.28, 0.98));
            }
        `
    });
}

function buildFineDarkEdgeGroup(geometry, colorHex, opacity) {
    const group = new THREE.Group();
    group.userData.isSoulEdge = true;

    const edgesGeo = new THREE.EdgesGeometry(geometry, 20);
    const matPrimary = new THREE.LineBasicMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity,
        depthTest: true,
        depthWrite: false
    });

    const mainLine = new THREE.LineSegments(edgesGeo, matPrimary);
    mainLine.userData.isSoulEdge = true;
    mainLine.renderOrder = 2;
    group.add(mainLine);

    return group;
}

/* ==========================================
   RETÍCULA DE SUELO (DESVANECE TRAS ANCLAR)
   ========================================== */

let groundCircleRig = null;
let groundCircleFadeTimer = null;
let groundCircleTargetAlpha = 1;
let groundCircleFadeProgress = 1;

function buildGroundAnchorCircle(radius = 1.25, category = 'vision') {
    const pal = SOUL_PALETTE[category] || SOUL_PALETTE.vision;
    const group = new THREE.Group();
    group.userData.isGroundCircle = true;

    const ringGeo = new THREE.RingGeometry(radius * 0.94, radius, 72);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
        color: pal.ringHex,
        transparent: true,
        opacity: 0.90,
        side: THREE.DoubleSide,
        depthTest: true,
        depthWrite: false
    });
    const outerRing = new THREE.Mesh(ringGeo, ringMat);
    outerRing.position.y = 0.008;
    outerRing.userData.isGroundCircle = true;
    outerRing.userData.maxOpacity = 0.90;
    group.add(outerRing);

    const innerRingGeo = new THREE.RingGeometry(radius * 0.32, radius * 0.35, 48);
    innerRingGeo.rotateX(-Math.PI / 2);
    const innerRingMat = new THREE.MeshBasicMaterial({
        color: pal.ringHex,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthTest: true,
        depthWrite: false
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.position.y = 0.009;
    innerRing.userData.isGroundCircle = true;
    innerRing.userData.maxOpacity = 0.78;
    group.add(innerRing);

    const discGeo = new THREE.CircleGeometry(radius * 0.94, 72);
    discGeo.rotateX(-Math.PI / 2);
    const discMat = new THREE.MeshBasicMaterial({
        color: pal.ringHex,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthTest: true,
        depthWrite: false
    });
    const innerDisc = new THREE.Mesh(discGeo, discMat);
    innerDisc.position.y = 0.005;
    innerDisc.userData.isGroundCircle = true;
    innerDisc.userData.maxOpacity = 0.16;
    group.add(innerDisc);

    const crossPts = [
        new THREE.Vector3(-radius * 0.45, 0.011, 0),
        new THREE.Vector3(radius * 0.45, 0.011, 0),
        new THREE.Vector3(0, 0.011, -radius * 0.45),
        new THREE.Vector3(0, 0.011, radius * 0.45)
    ];
    const crossGeo = new THREE.BufferGeometry().setFromPoints(crossPts);
    const crossMat = new THREE.LineBasicMaterial({
        color: pal.ringHex,
        transparent: true,
        opacity: 0.88,
        depthTest: true,
        depthWrite: false
    });
    const cross = new THREE.LineSegments(crossGeo, crossMat);
    cross.userData.isGroundCircle = true;
    cross.userData.maxOpacity = 0.88;
    group.add(cross);

    return group;
}

function showGroundCircleImmediately() {
    clearTimeout(groundCircleFadeTimer);
    groundCircleTargetAlpha = 1;
    groundCircleFadeProgress = 1;

    if (!groundCircleRig) return;
    groundCircleRig.visible = true;
    groundCircleRig.traverse((obj) => {
        if (obj.userData?.isGroundCircle && obj.material) {
            obj.material.opacity = obj.userData.maxOpacity ?? 0.85;
        }
    });
}

function scheduleGroundCircleFadeOut(delayMs = 1800) {
    clearTimeout(groundCircleFadeTimer);
    groundCircleFadeTimer = setTimeout(() => {
        groundCircleTargetAlpha = 0;
    }, delayMs);
}

function updateGroundCircleOverlay() {
    if (!currentModelWrapper || !groundCircleRig) return;

    groundCircleFadeProgress += (groundCircleTargetAlpha - groundCircleFadeProgress) * 0.075;
    if (Math.abs(groundCircleTargetAlpha - groundCircleFadeProgress) < 0.005) {
        groundCircleFadeProgress = groundCircleTargetAlpha;
    }

    if (groundCircleFadeProgress <= 0.005 && groundCircleTargetAlpha === 0) {
        if (groundCircleRig.visible) groundCircleRig.visible = false;
        return;
    }

    groundCircleRig.visible = true;
    groundCircleRig.traverse((obj) => {
        if (obj.userData?.isGroundCircle && obj.material) {
            const maxOp = obj.userData.maxOpacity ?? 0.85;
            obj.material.opacity = maxOp * groundCircleFadeProgress;
        }
    });
}

/* ==========================================
   COTAS LUMINOSAS EN METROS (APARICIÓN AL ESCALAR)
   ========================================== */

let dimensionRig = null;
let dimensionFadeTimer = null;
let dimensionHideTimer = null;
let dimensionFadeProgress = 0;
let dimensionTargetAlpha = 0;

const _dimWorldPt = new THREE.Vector3();
const _dimProjPt = new THREE.Vector3();

function buildDimensionRig(size, category = 'vision') {
    const pal = SOUL_PALETTE[category] || SOUL_PALETTE.vision;
    const group = new THREE.Group();
    group.userData.isDimensionRig = true;

    const halfX = Math.max(0.02, size.x * 0.5);
    const halfZ = Math.max(0.02, size.z * 0.5);
    const heightY = Math.max(0.02, size.y);

    const pad = Math.max(0.14, Math.min(0.36, Math.max(size.x, size.z) * 0.12));
    const tick = Math.max(0.045, Math.min(0.13, pad * 0.42));
    const yGround = 0.018;

    const zFront = halfZ + pad;
    const xRight = halfX + pad;

    const mainPts = [
        // Cota Ancho (X)
        new THREE.Vector3(-halfX, yGround, zFront),
        new THREE.Vector3(halfX, yGround, zFront),
        new THREE.Vector3(-halfX, yGround, zFront - tick),
        new THREE.Vector3(-halfX, yGround, zFront + tick),
        new THREE.Vector3(halfX, yGround, zFront - tick),
        new THREE.Vector3(halfX, yGround, zFront + tick),

        // Cota Fondo (Z)
        new THREE.Vector3(xRight, yGround, -halfZ),
        new THREE.Vector3(xRight, yGround, halfZ),
        new THREE.Vector3(xRight - tick, yGround, -halfZ),
        new THREE.Vector3(xRight + tick, yGround, -halfZ),
        new THREE.Vector3(xRight - tick, yGround, halfZ),
        new THREE.Vector3(xRight + tick, yGround, halfZ),

        // Cota Alto (Y)
        new THREE.Vector3(xRight, yGround, zFront),
        new THREE.Vector3(xRight, heightY, zFront),
        new THREE.Vector3(xRight - tick * 0.85, yGround, zFront),
        new THREE.Vector3(xRight + tick * 0.85, yGround, zFront),
        new THREE.Vector3(xRight - tick * 0.85, heightY, zFront),
        new THREE.Vector3(xRight + tick * 0.85, heightY, zFront)
    ];

    const mainGeo = new THREE.BufferGeometry().setFromPoints(mainPts);
    const mainMat = new THREE.LineBasicMaterial({
        color: pal.dimLineHex,
        transparent: true,
        opacity: 0,
        depthTest: true,
        depthWrite: false
    });
    const mainLines = new THREE.LineSegments(mainGeo, mainMat);
    mainLines.userData.isDimensionRig = true;
    mainLines.userData.isDimMain = true;
    mainLines.userData.maxOpacity = 0.94;
    mainLines.renderOrder = 4;
    group.add(mainLines);

    const witnessPts = [
        new THREE.Vector3(-halfX, yGround, halfZ),
        new THREE.Vector3(-halfX, yGround, zFront),
        new THREE.Vector3(halfX, yGround, halfZ),
        new THREE.Vector3(halfX, yGround, zFront),

        new THREE.Vector3(halfX, yGround, -halfZ),
        new THREE.Vector3(xRight, yGround, -halfZ),
        new THREE.Vector3(halfX, yGround, halfZ),
        new THREE.Vector3(xRight, yGround, halfZ),

        new THREE.Vector3(halfX, heightY, halfZ),
        new THREE.Vector3(xRight, heightY, zFront)
    ];

    const witnessGeo = new THREE.BufferGeometry().setFromPoints(witnessPts);
    const witnessMat = new THREE.LineBasicMaterial({
        color: pal.dimLineHex,
        transparent: true,
        opacity: 0,
        depthTest: true,
        depthWrite: false
    });
    const witnessLines = new THREE.LineSegments(witnessGeo, witnessMat);
    witnessLines.userData.isDimensionRig = true;
    witnessLines.userData.isDimWitness = true;
    witnessLines.userData.maxOpacity = 0.38;
    witnessLines.renderOrder = 3;
    group.add(witnessLines);

    group.userData.baseSize = { x: size.x, y: size.y, z: size.z };
    group.userData.anchorsLocal = {
        w: new THREE.Vector3(0, yGround + 0.025, zFront),
        d: new THREE.Vector3(xRight, yGround + 0.025, 0),
        h: new THREE.Vector3(xRight, heightY * 0.5, zFront)
    };

    return group;
}

function triggerScalingDimensions(autoFadeAfterMs = 0) {
    if (!currentModelWrapper || !dimensionRig || state.isLandscapeImmersive) return;
    if (!isAdjustingMode()) return;

    clearTimeout(dimensionFadeTimer);
    clearTimeout(dimensionHideTimer);

    state.isScalingGesture = true;
    dimensionTargetAlpha = 1;
    dimensionRig.visible = true;

    const layer = document.getElementById('dimensionLabelsLayer');
    if (layer) {
        layer.classList.remove('hidden');
        requestAnimationFrame(() => layer.classList.add('is-visible'));
    }

    if (autoFadeAfterMs > 0) {
        scheduleDimensionsFadeOut(autoFadeAfterMs);
    }
}

function scheduleDimensionsFadeOut(delayMs = 750) {
    clearTimeout(dimensionFadeTimer);
    clearTimeout(dimensionHideTimer);

    dimensionFadeTimer = setTimeout(() => {
        state.isScalingGesture = false;
        dimensionTargetAlpha = 0;

        const layer = document.getElementById('dimensionLabelsLayer');
        layer?.classList.remove('is-visible');

        dimensionHideTimer = setTimeout(() => {
            if (!state.isScalingGesture) {
                layer?.classList.add('hidden');
                if (dimensionRig) dimensionRig.visible = false;
            }
        }, 380);
    }, delayMs);
}

function hideDimensionsImmediately() {
    clearTimeout(dimensionFadeTimer);
    clearTimeout(dimensionHideTimer);
    state.isScalingGesture = false;
    dimensionTargetAlpha = 0;
    dimensionFadeProgress = 0;

    if (dimensionRig) {
        dimensionRig.visible = false;
        dimensionRig.traverse((obj) => {
            if (obj.userData?.isDimensionRig && obj.material) {
                obj.material.opacity = 0;
            }
        });
    }

    const layer = document.getElementById('dimensionLabelsLayer');
    if (layer) {
        layer.classList.remove('is-visible');
        layer.classList.add('hidden');
    }
}

function updateDimensionCategory(category) {
    const resolved = SOUL_PALETTE[category] ? category : 'vision';
    const pal = SOUL_PALETTE[resolved];

    if (dimensionRig) {
        dimensionRig.traverse((obj) => {
            if (obj.userData?.isDimensionRig && obj.material?.color) {
                obj.material.color.setHex(pal.dimLineHex);
            }
        });
    }

    ['dimBadgeW', 'dimBadgeD', 'dimBadgeH'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.dataset.category = resolved;
    });
}

function formatDimensionMeters(meters) {
    if (!Number.isFinite(meters) || meters < 0) return '0.00 m';
    if (meters < 10) return `${meters.toFixed(2)} m`;
    if (meters < 100) return `${meters.toFixed(1)} m`;
    return `${Math.round(meters)} m`;
}

function updateDimensionOverlay() {
    if (!currentModelWrapper || !dimensionRig) return;

    dimensionFadeProgress += (dimensionTargetAlpha - dimensionFadeProgress) * 0.22;
    if (Math.abs(dimensionTargetAlpha - dimensionFadeProgress) < 0.01) {
        dimensionFadeProgress = dimensionTargetAlpha;
    }

    if (dimensionFadeProgress <= 0.005 && !state.isScalingGesture) {
        if (dimensionRig.visible) dimensionRig.visible = false;
        return;
    }

    dimensionRig.visible = true;
    dimensionRig.traverse((obj) => {
        if (obj.userData?.isDimensionRig && obj.material) {
            const maxOp = obj.userData.maxOpacity ?? 0.92;
            obj.material.opacity = maxOp * dimensionFadeProgress;
        }
    });

    const layer = document.getElementById('dimensionLabelsLayer');
    if (!layer || layer.classList.contains('hidden')) return;

    const baseSize = dimensionRig.userData.baseSize;
    const anchorsLocal = dimensionRig.userData.anchorsLocal;
    if (!baseSize || !anchorsLocal) return;

    const s = state.pose.scale || 1;
    const scaleTag = formatArchitecturalScaleRatio(s);
    const items = [
        {
            el: document.getElementById('dimBadgeW'),
            localPt: anchorsLocal.w,
            label: formatDimensionMeters(baseSize.x * s)
        },
        {
            el: document.getElementById('dimBadgeD'),
            localPt: anchorsLocal.d,
            label: formatDimensionMeters(baseSize.z * s)
        },
        {
            el: document.getElementById('dimBadgeH'),
            localPt: anchorsLocal.h,
            label: scaleTag === '1:1'
                ? formatDimensionMeters(baseSize.y * s)
                : `${formatDimensionMeters(baseSize.y * s)} · ${scaleTag}`
        }
    ];

    anchorPivot.updateMatrixWorld(true);
    const activeCam = getActiveCameraObject();
    const projCam = (activeCam.isArrayCamera && activeCam.cameras?.length > 0)
        ? activeCam.cameras[0]
        : activeCam;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    items.forEach(({ el, localPt, label }) => {
        if (!el) return;
        if (el.textContent !== label) {
            el.textContent = label;
        }

        _dimWorldPt.copy(localPt);
        anchorPivot.localToWorld(_dimWorldPt);
        _dimProjPt.copy(_dimWorldPt).project(projCam);

        const inFront = _dimProjPt.z >= -1 && _dimProjPt.z <= 1;
        const sx = (_dimProjPt.x * 0.5 + 0.5) * vw;
        const sy = (-_dimProjPt.y * 0.5 + 0.5) * vh;
        const onScreen = sx >= -30 && sx <= vw + 30 && sy >= -30 && sy <= vh + 30;

        if (!inFront || !onScreen) {
            el.style.opacity = '0';
            el.style.transform = 'translate3d(-9999px, -9999px, 0)';
            return;
        }

        el.style.opacity = '1';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    });
}

function updateGroundAnchorColor(rootObject, category) {
    if (!rootObject) return;
    const pal = SOUL_PALETTE[category] || SOUL_PALETTE.vision;
    rootObject.traverse((obj) => {
        if (obj.userData?.isGroundCircle && obj.material?.color) {
            obj.material.color.setHex(pal.ringHex);
        }
    });
    updateDimensionCategory(category);
}

function applyTranslucentSoulStyle(rootObject, category, anchorOrVital = 1.0, preserveExternalMaterials = false) {
    if (!rootObject) return;

    const existingEdges = [];
    rootObject.traverse((obj) => {
        if (obj.userData && obj.userData.isSoulEdge) {
            existingEdges.push(obj);
        }
    });
    existingEdges.forEach((edgeObj) => {
        if (edgeObj.parent) edgeObj.parent.remove(edgeObj);
        disposeObject3D(edgeObj);
    });

    const meshesToProcess = [];
    rootObject.traverse((obj) => {
        if (obj.isMesh && !obj.userData?.isSoulEdge && !obj.userData?.isGroundCircle && !obj.userData?.isDimensionRig) {
            meshesToProcess.push(obj);
        }
    });

    if (preserveExternalMaterials && !state.solidDepthMode) {
        meshesToProcess.forEach((mesh) => {
            if (mesh.userData.originalMaterial) {
                mesh.material = mesh.userData.originalMaterial;
            }
        });
        updateGroundAnchorColor(rootObject, category);
        return;
    }

    const vitalFactor = typeof anchorOrVital === 'number'
        ? anchorOrVital
        : computeVitalFactor(anchorOrVital);

    const pal = SOUL_PALETTE[category] || SOUL_PALETTE.vision;
    const v = Math.min(1, Math.max(0.30, vitalFactor));

    const edgeOpacity = state.solidDepthMode
        ? 0.94
        : Math.min(0.95, Math.max(0.45, 0.86 * v));

    meshesToProcess.forEach((mesh) => {
        if (!mesh.userData.originalMaterial && mesh.material) {
            mesh.userData.originalMaterial = mesh.material;
        }
        if (mesh.material && mesh.material !== mesh.userData.originalMaterial) {
            disposeMaterial(mesh.material);
        }
        mesh.material = createSoulCoreMaterial(category, v, state.solidDepthMode);
        mesh.renderOrder = 1;

        if (mesh.geometry) {
            const edgeGroup = buildFineDarkEdgeGroup(mesh.geometry, pal.edgeHex, edgeOpacity);
            mesh.add(edgeGroup);
        }
    });

    updateGroundAnchorColor(rootObject, category);
}

/* ==========================================
   LIMPIEZA DE MEMORIA Y EXPORTACIÓN LIGERA
   ========================================== */

function disposeMaterial(matOrList) {
    if (!matOrList) return;
    const mats = Array.isArray(matOrList) ? matOrList : [matOrList];
    const texKeys = [
        'map', 'emissiveMap', 'bumpMap', 'normalMap', 'roughnessMap',
        'metalnessMap', 'aoMap', 'alphaMap', 'lightMap', 'clearcoatMap',
        'clearcoatRoughnessMap', 'clearcoatNormalMap', 'sheenColorMap',
        'sheenRoughnessMap', 'transmissionMap', 'thicknessMap',
        'specularIntensityMap', 'specularColorMap'
    ];
    mats.forEach((mat) => {
        if (!mat) return;
        texKeys.forEach((k) => {
            if (mat[k]) {
                mat[k].dispose?.();
                mat[k] = null;
            }
        });
        mat.dispose?.();
    });
}

function disposeObject3D(root) {
    if (!root) return;
    root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose?.();
        if (obj.userData?.originalMaterial) {
            disposeMaterial(obj.userData.originalMaterial);
            obj.userData.originalMaterial = null;
        }
        if (obj.material) disposeMaterial(obj.material);
    });
}

function clearPivotModels() {
    clearTimeout(groundCircleFadeTimer);
    hideDimensionsImmediately();
    if (!anchorPivot) return;
    for (let i = anchorPivot.children.length - 1; i >= 0; i--) {
        const child = anchorPivot.children[i];
        anchorPivot.remove(child);
        disposeObject3D(child);
    }
    currentModelWrapper = null;
    groundCircleRig = null;
    dimensionRig = null;
}

function exportStrippedGlbBlob(object3D) {
    return new Promise((resolve, reject) => {
        const clone = object3D.clone(true);
        const toRemove = [];
        clone.traverse((child) => {
            if (
                child.userData &&
                (child.userData.isSoulEdge || child.userData.isGroundCircle || child.userData.isDimensionRig)
            ) {
                toRemove.push(child);
            }
        });
        toRemove.forEach((e) => e.parent?.remove(e));

        const neutralMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.88,
            metalness: 0.0
        });

        clone.traverse((obj) => {
            if (obj.isMesh) {
                obj.material = neutralMat;
            }
        });

        const exporter = new GLTFExporter();
        exporter.parse(
            clone,
            (result) => {
                neutralMat.dispose();
                if (result instanceof ArrayBuffer) {
                    resolve(new Blob([result], { type: 'model/gltf-binary' }));
                } else {
                    resolve(new Blob([JSON.stringify(result)], { type: 'model/gltf+json' }));
                }
            },
            (err) => {
                neutralMat.dispose();
                reject(err);
            },
            { binary: true }
        );
    });
}

/* ==========================================
   MOTOR THREE.JS + WEBXR 6DOF + HIT-TEST SUELO
   ========================================== */

let scene, camera, renderer, anchorPivot, currentModelWrapper = null;
let xrHitTestSource = null;
let xrHitTestRequested = false;
let isEnteringXrSession = false;

const loader = new GLTFLoader();
const targetCameraQuat = new THREE.Quaternion();
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _camWorldPos = new THREE.Vector3();
const _xrCamQuat = new THREE.Quaternion();
const _xrUpVec = new THREE.Vector3();
const _xrRightVec = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

function initThree() {
    const container = document.getElementById('canvas-container');
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.05, 500);
    camera.position.set(0, 0, 0);
    targetCameraQuat.copy(camera.quaternion);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.sortObjects = true;

    renderer.xr.enabled = true;
    renderer.xr.setReferenceSpaceType('local');

    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0xfffdf8, 0x3b4248, 1.45);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
    dirLight.position.set(6, 12, 8);
    scene.add(dirLight);

    anchorPivot = new THREE.Group();
    scene.add(anchorPivot);

    handleViewportResize();

    window.addEventListener('resize', handleViewportResize);
    window.addEventListener('orientationchange', () => setTimeout(handleViewportResize, 120));
    if (window.screen?.orientation?.addEventListener) {
        window.screen.orientation.addEventListener('change', () => setTimeout(handleViewportResize, 120));
    }

    animate();
}

function handleViewportResize() {
    if (camera && renderer && !state.xrActive) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }

    if (!state.xrActive) {
        const viewportIsLandscape = window.innerWidth > window.innerHeight && window.innerHeight <= 620;
        setImmersiveLandscape(viewportIsLandscape);
    }
}

function stopFallbackCameraStream() {
    const video = document.getElementById('bg-camera');
    if (video) {
        video.pause();
        video.srcObject = null;
    }
    if (state.cameraStream) {
        state.cameraStream.getTracks().forEach((t) => t.stop());
        state.cameraStream = null;
    }
}

async function detectWebXRSupport() {
    if (!navigator.xr || typeof navigator.xr.isSessionSupported !== 'function') {
        state.xrSupported = false;
        updateArCompatibilityNotice();
        return false;
    }
    try {
        const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(false), 1500));
        state.xrSupported = await Promise.race([
            navigator.xr.isSessionSupported('immersive-ar'),
            timeoutPromise
        ]);
    } catch (_) {
        state.xrSupported = false;
    }
    updateArCompatibilityNotice();
    return state.xrSupported;
}

async function enterWebXRSession(silentIfUnsupported = true) {
    if (state.xrActive || isEnteringXrSession || !state.xrSupported || !navigator.xr) return false;
    isEnteringXrSession = true;

    const overlayRoot = document.getElementById('xr-overlay-root') || document.body;

    try {
        const session = await navigator.xr.requestSession('immersive-ar', {
            requiredFeatures: ['local'],
            optionalFeatures: ['dom-overlay', 'hit-test'],
            domOverlay: { root: overlayRoot }
        });

        xrHitTestSource = null;
        xrHitTestRequested = false;
        state.detectedFloorY = null;

        const wasRelocalizing = state.needsRelocalization;
        state.needsRelocalization = false;
        state.xrInterruptedBySystem = false;
        state.userDisabledXr = false;

        if (!wasRelocalizing && anchorPivot && camera) {
            const { forward } = getCameraHorizontalBasis();
            const camYawRad = Math.atan2(-forward.x, -forward.z);
            const camYawDeg = (THREE.MathUtils.radToDeg(camYawRad) + 360) % 360;

            const qInvYaw = new THREE.Quaternion().setFromAxisAngle(_upAxis, -camYawRad);
            const horizontalAlignedPos = anchorPivot.position.clone().applyQuaternion(qInvYaw);

            state.pose.x = horizontalAlignedPos.x;
            state.pose.y = -horizontalAlignedPos.z;
            state.pose.z = anchorPivot.position.y;
            state.pose.azimut = (state.pose.azimut - camYawDeg + 360) % 360;
        }

        state.userLocalOffset = { east: 0, north: 0, up: 0 };
        state.manualWalkOffset = { east: 0, north: 0, up: 0 };
        state.manualCameraYaw = 0;

        state.xrSession = session;
        state.xrActive = true;
        document.body.classList.add('xr-session-active');
        document.getElementById('btnWakeCamera')?.classList.add('hidden');
        document.getElementById('cameraFallback')?.classList.add('hidden');
        updateArCompatibilityNotice();

        session.addEventListener('end', () => {
            const endedByManualToggle = state.userDisabledXr;
            state.xrActive = false;
            state.xrSession = null;
            xrHitTestSource = null;
            xrHitTestRequested = false;
            state.detectedFloorY = null;
            document.body.classList.remove('xr-session-active');
            camera.position.set(0, 0, 0);

            const hasModel = hasActiveModelInScene();

            if (!endedByManualToggle && hasModel) {
                state.xrInterruptedBySystem = true;
                state.needsRelocalization = true;
            } else {
                state.xrInterruptedBySystem = false;
            }

            if (!state.cameraPermissionDenied) {
                startCameraStream(true);
            }

            syncPivotFromTopographicPose();
            updateArCompatibilityNotice();
        });

        await renderer.xr.setSession(session);
        stopFallbackCameraStream();

        if (wasRelocalizing && hasActiveModelInScene()) {
            const keepDist = Math.max(0.9, Math.min(12, state.lastCameraRelDistance || 2.4));
            placeOnFloorInFrontOfCamera(keepDist, true);
        } else {
            syncPivotFromTopographicPose();
        }

        return true;
    } catch (err) {
        console.warn('WebXR immersive-ar pending user gesture or fallback:', err);
        updateArCompatibilityNotice();
        if (!silentIfUnsupported && !state.cameraPermissionDenied) {
            startCameraStream();
        }
        return false;
    } finally {
        isEnteringXrSession = false;
    }
}

async function exitWebXRSession() {
    if (state.xrSession) {
        try {
            await state.xrSession.end();
        } catch (_) {}
    }
}

function getActiveCameraObject() {
    if (state.xrActive && renderer?.xr?.isPresenting) {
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
    return {
        forward: _forwardVec.clone(),
        right: _rightVec.clone()
    };
}

function getObserverTopographicOffset() {
    if (state.xrActive) {
        const activeCam = getActiveCameraObject();
        activeCam.getWorldPosition(_camWorldPos);
        return {
            east: _camWorldPos.x,
            north: -_camWorldPos.z,
            up: _camWorldPos.y
        };
    }

    return {
        east: (state.userLocalOffset?.east || 0) + (state.manualWalkOffset?.east || 0),
        north: (state.userLocalOffset?.north || 0) + (state.manualWalkOffset?.north || 0),
        up: (state.userLocalOffset?.up || 0) + (state.manualWalkOffset?.up || 0)
    };
}

function getEffectiveFloorHeight() {
    const observer = getObserverTopographicOffset();
    if (state.xrActive && typeof state.detectedFloorY === 'number') {
        return state.detectedFloorY;
    }
    return observer.up - DEFAULT_FLOOR_DROP_METERS;
}

function placeOnFloorInFrontOfCamera(distance = 2.4, keepScale = true) {
    const { forward } = getCameraHorizontalBasis();
    const observer = getObserverTopographicOffset();
    const floorY = getEffectiveFloorHeight();

    const targetEast = observer.east + forward.x * distance;
    const targetNorth = observer.north + (-forward.z) * distance;

    const yawRad = Math.atan2(-forward.x, -forward.z);
    const azimutDeg = (THREE.MathUtils.radToDeg(yawRad) + 360) % 360;

    state.lastCameraRelDistance = distance;

    window.LocusphereEngine.setAbsoluteTransform({
        x: targetEast,
        y: targetNorth,
        z: floorY,
        azimut: azimutDeg,
        scale: keepScale ? state.pose.scale : 1.0
    });
}

function updateAutoFloorPlacement(xrFrame) {
    if (!currentModelWrapper || !isAdjustingMode() || state.floorAimLocked) return;

    if (state.xrActive && xrFrame && xrHitTestSource) {
        try {
            const refSpace = renderer.xr.getReferenceSpace();
            const hits = xrFrame.getHitTestResults(xrHitTestSource);
            if (refSpace && hits && hits.length > 0) {
                const hitPose = hits[0].getPose(refSpace);
                if (hitPose) {
                    const p = hitPose.transform.position;
                    state.detectedFloorY = p.y;

                    const targetX = p.x;
                    const targetY = -p.z;

                    state.pose.x += (targetX - state.pose.x) * 0.35;
                    state.pose.y += (targetY - state.pose.y) * 0.35;
                    state.pose.z = p.y;
                    syncPivotFromTopographicPose();
                    return;
                }
            }
        } catch (_) {}
    }

    const activeCam = getActiveCameraObject();
    activeCam.getWorldPosition(_camWorldPos);
    activeCam.getWorldDirection(_rayDir);

    if (_rayDir.y >= -0.06) return;

    const observer = getObserverTopographicOffset();
    const floorY = getEffectiveFloorHeight();
    const rawT = (floorY - _camWorldPos.y) / _rayDir.y;
    const t = THREE.MathUtils.clamp(rawT, 0.70, 9.5);

    const hitWorldX = _camWorldPos.x + _rayDir.x * t;
    const hitWorldZ = _camWorldPos.z + _rayDir.z * t;

    const targetX = state.xrActive ? hitWorldX : (observer.east + hitWorldX);
    const targetY = state.xrActive ? (-hitWorldZ) : (observer.north + (-hitWorldZ));

    state.pose.x += (targetX - state.pose.x) * 0.32;
    state.pose.y += (targetY - state.pose.y) * 0.32;
    state.pose.z = floorY;
    syncPivotFromTopographicPose();
}

function haversineMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function gpsDeltaMeters(lat1, lng1, lat2, lng2) {
    const metersPerLat = 111320;
    const metersPerLng = 111320 * Math.cos((lat1 * Math.PI) / 180);
    return {
        east: (lng2 - lng1) * metersPerLng,
        north: (lat2 - lat1) * metersPerLat
    };
}

function establishWalkOrigin(lat, lng, alt = 0) {
    state.worldOriginGps = { lat, lng, alt };

    if (state.xrActive) {
        state.userLocalOffset = { east: 0, north: 0, up: 0 };
        state.manualWalkOffset = { east: 0, north: 0, up: 0 };
        return;
    }

    const currentWalk = getObserverTopographicOffset();
    state.userLocalOffset = { east: 0, north: 0, up: 0 };
    state.manualWalkOffset = {
        east: currentWalk.east,
        north: currentWalk.north,
        up: currentWalk.up
    };
}

function updateUserWalkOffsetFromGps(lat, lng, alt = 0, accuracy = null) {
    if (state.xrActive) return;
    if (!state.worldOriginGps) return;
    if (typeof accuracy !== 'number' || accuracy > 10) return;

    const { east, north } = gpsDeltaMeters(
        state.worldOriginGps.lat,
        state.worldOriginGps.lng,
        lat,
        lng
    );

    const prevEast = state.userLocalOffset.east;
    const prevNorth = state.userLocalOffset.north;
    const deltaStep = Math.hypot(east - prevEast, north - prevNorth);

    if (deltaStep < 2.2) return;
    if (deltaStep > 35) return;

    const alpha = 0.22;
    state.userLocalOffset = {
        east: prevEast + (east - prevEast) * alpha,
        north: prevNorth + (north - prevNorth) * alpha,
        up: state.userLocalOffset.up
    };
    syncPivotFromTopographicPose();
}

function syncPivotFromTopographicPose() {
    if (!anchorPivot) return;

    if (state.xrActive) {
        anchorPivot.position.set(
            state.pose.x,
            state.pose.z,
            -state.pose.y
        );
    } else {
        const walk = getObserverTopographicOffset();
        anchorPivot.position.set(
            state.pose.x - walk.east,
            state.pose.z - walk.up,
            -(state.pose.y - walk.north)
        );
    }

    anchorPivot.rotation.set(0, THREE.MathUtils.degToRad(state.pose.azimut), 0);
    anchorPivot.scale.setScalar(state.pose.scale);

    const horizDist = Math.hypot(anchorPivot.position.x, anchorPivot.position.z);
    if (Number.isFinite(horizDist) && horizDist > 0.3) {
        state.lastCameraRelDistance = horizDist;
    }
}

function loadGlbIntoPivot(url, options = {}) {
    const category = options.category || state.selectedCategory || 'vision';
    const anchorOrVital = options.anchorOrVital ?? 1.0;
    const autoFitNew = Boolean(options.autoFitNew);
    const preserveExternalMaterials = Boolean(options.preserveExternalMaterials);

    return new Promise((resolve, reject) => {
        clearPivotModels();

        loader.load(
            url,
            (gltf) => {
                const model = gltf.scene;
                const box = new THREE.Box3().setFromObject(model);
                const center = box.getCenter(new THREE.Vector3());
                const size = box.getSize(new THREE.Vector3());

                // Base exacta en Y = 0 para que apoye siempre en el suelo
                model.position.x = -center.x;
                model.position.y = -box.min.y;
                model.position.z = -center.z;

                applyTranslucentSoulStyle(model, category, anchorOrVital, preserveExternalMaterials);

                const wrapper = new THREE.Group();
                wrapper.add(model);

                const maxSpan = Math.max(size.x, size.z, 0.8);
                const maxDim = Math.max(size.x, size.y, size.z, 0.001);
                groundCircleRig = buildGroundAnchorCircle(Math.max(0.75, maxSpan * 0.62), category);
                wrapper.add(groundCircleRig);
                showGroundCircleImmediately();

                dimensionRig = buildDimensionRig(size, category);
                dimensionRig.visible = false;
                wrapper.add(dimensionRig);
                updateDimensionCategory(category);

                if (autoFitNew && (maxDim < 0.25 || maxDim > 4.2)) {
                    state.pose.scale = Math.min(25, Math.max(0.02, 1.55 / maxDim));
                }

                currentModelWrapper = wrapper;
                anchorPivot.add(wrapper);
                syncPivotFromTopographicPose();
                updateScaleBadgeUI();
                resolve(wrapper);
            },
            undefined,
            (err) => reject(err)
        );
    });
}

/* ==========================================
   API ESPACIAL PÚBLICA (OGC GeoPose / IA)
   ========================================== */

window.LocusphereEngine = {
    applyDeltaTransform({ dx = 0, dy = 0, dz = 0, dAzimut = 0, scaleFactor = 1 } = {}) {
        state.pose.x += dx;
        state.pose.y += dy;
        state.pose.z += dz;
        state.pose.azimut = (state.pose.azimut + dAzimut + 360) % 360;
        if (scaleFactor !== 1) {
            state.pose.scale = Math.min(30, Math.max(0.005, state.pose.scale * scaleFactor));
            handleUserScaleMutation();
        }
        syncPivotFromTopographicPose();
    },
    setAbsoluteTransform({ x, y, z, azimut, scale } = {}) {
        if (typeof x === 'number') state.pose.x = x;
        if (typeof y === 'number') state.pose.y = y;
        if (typeof z === 'number') state.pose.z = z;
        if (typeof azimut === 'number') state.pose.azimut = (azimut + 360) % 360;
        if (typeof scale === 'number') state.pose.scale = Math.min(30, Math.max(0.005, scale));
        syncPivotFromTopographicPose();
    },
    recenterInFrontOfCamera(distance = 2.4) {
        placeOnFloorInFrontOfCamera(distance, true);
    },
    setOpticalSeeThroughMode(enabled) {
        document.body.classList.toggle('optical-see-through', Boolean(enabled));
    },
    getCurrentGeoPose() {
        return {
            lat: state.gps.lat,
            lng: state.gps.lng,
            alt: state.gps.alt + state.pose.z,
            localOffset: { x: state.pose.x, y: state.pose.y, z: state.pose.z },
            yaw: state.pose.azimut,
            scale: state.pose.scale,
            supportLocked: state.supportLocked,
            trackingMode: state.xrActive ? 'WebXR-6DOF' : 'SensorFusion-3DOF',
            standard: 'OGC-GeoPose-Compatible-v1'
        };
    }
};

/* ==========================================
   CONTROLADOR MULTITÁCTIL SOBRE EL SUELO
   (1 dedo: deslizar en el suelo · 2 dedos: escala y giro, SIN elevación)
   ========================================== */

function isAdjustingMode() {
    return !state.supportLocked && (state.mode === 'placing_new' || state.mode === 'placing_support');
}

function normalizeAngleDelta(rad) {
    let d = rad;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
}

function isInteractiveUiTarget(target) {
    if (!target || !(target instanceof Element)) return false;
    return Boolean(target.closest(
        'button, input, textarea, select, label, a, summary, .anchor-card, .tactile-hud, .top-header, .editorial-sheet, .ar-compat-banner, .modal-backdrop:not(.hidden)'
    ));
}

function getDistanceFromActiveCameraToModel() {
    if (!anchorPivot) return 2.4;
    const activeCam = getActiveCameraObject();
    activeCam.getWorldPosition(_camWorldPos);
    return anchorPivot.position.distanceTo(_camWorldPos);
}

function initTactileGestures() {
    const surface = document.getElementById('xr-overlay-root') || renderer.domElement;
    const activePointers = new Map();

    let twoFingerState = null;

    const computeTwoFingerMetrics = () => {
        const pts = Array.from(activePointers.values());
        if (pts.length < 2) return null;
        const dx = pts[1].x - pts[0].x;
        const dy = pts[1].y - pts[0].y;
        return {
            dist: Math.hypot(dx, dy),
            angle: Math.atan2(dy, dx)
        };
    };

    surface.addEventListener('pointerdown', (e) => {
        if (isInteractiveUiTarget(e.target)) return;

        const isAdjusting = isAdjustingMode();
        const isWalkingAnchored = !state.xrActive && state.mode === 'viewing' && state.supportLocked;
        if (!isAdjusting && !isWalkingAnchored) return;

        surface.setPointerCapture?.(e.pointerId);
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (activePointers.size >= 2) {
            twoFingerState = computeTwoFingerMetrics();
            if (isAdjusting) {
                state.floorAimLocked = true;
                triggerScalingDimensions(0);
            }
        } else if (isAdjusting && activePointers.size === 1) {
            twoFingerState = null;
        }
    });

    surface.addEventListener('pointermove', (e) => {
        if (!activePointers.has(e.pointerId)) return;

        const isAdjusting = isAdjustingMode();
        const isWalkingAnchored = !state.xrActive && state.mode === 'viewing' && state.supportLocked;
        if (!isAdjusting && !isWalkingAnchored) return;

        const prev = activePointers.get(e.pointerId);
        const dxPx = e.clientX - prev.x;
        const dyPx = e.clientY - prev.y;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

        if (isWalkingAnchored) {
            if (activePointers.size === 1) {
                const { forward } = getCameraHorizontalBasis();
                const walkSpeed = 0.015;
                const forwardStep = -dyPx * walkSpeed;

                state.manualWalkOffset.east += forward.x * forwardStep;
                state.manualWalkOffset.north += (-forward.z) * forwardStep;
                state.manualCameraYaw += -dxPx * 0.0042;

                if (!state.hasGyroData) {
                    const qYaw = new THREE.Quaternion().setFromAxisAngle(_upAxis, state.manualCameraYaw);
                    camera.quaternion.copy(qYaw);
                }
                syncPivotFromTopographicPose();
            }
            return;
        }

        // 2 DEDOS: Exclusivamente Escala + Giro sobre el suelo
        if (activePointers.size >= 2) {
            state.floorAimLocked = true;
            const current = computeTwoFingerMetrics();
            if (!current || !twoFingerState) {
                twoFingerState = current;
                return;
            }

            if (!state.isScalingGesture) {
                triggerScalingDimensions(0);
            }

            let dScale = 1;
            let dAzimutDeg = 0;

            const distDelta = current.dist - twoFingerState.dist;
            if (twoFingerState.dist > 14 && Math.abs(distDelta) > 1.5) {
                const rawFactor = current.dist / twoFingerState.dist;
                if (Number.isFinite(rawFactor) && rawFactor > 0.72 && rawFactor < 1.32) {
                    dScale = rawFactor;
                }
                twoFingerState.dist = current.dist;
            }

            const rawAngleDelta = normalizeAngleDelta(current.angle - twoFingerState.angle);
            if (Math.abs(rawAngleDelta) > 0.012) {
                dAzimutDeg = -THREE.MathUtils.radToDeg(rawAngleDelta) * 1.15;
                twoFingerState.angle = current.angle;
            }

            if (dScale !== 1 || dAzimutDeg !== 0) {
                window.LocusphereEngine.applyDeltaTransform({
                    dz: 0,
                    dAzimut: dAzimutDeg,
                    scaleFactor: dScale
                });
            }
            return;
        }

        // 1 DEDO: Deslizar el círculo y el objeto por el plano del suelo
        if (Math.hypot(dxPx, dyPx) > 1.5) {
            state.floorAimLocked = true;
        }

        const dist = Math.max(0.7, getDistanceFromActiveCameraToModel());
        const speed = dist * 0.0023;
        const { forward, right } = getCameraHorizontalBasis();

        const side = dxPx * speed;
        const depth = -dyPx * speed;

        window.LocusphereEngine.applyDeltaTransform({
            dx: right.x * side + forward.x * depth,
            dy: (-right.z) * side + (-forward.z) * depth,
            dz: 0
        });
    });

    const releasePointer = (e) => {
        activePointers.delete(e.pointerId);
        if (activePointers.size < 2) {
            twoFingerState = null;
            if (state.isScalingGesture) {
                scheduleDimensionsFadeOut(750);
            }
        }
    };

    surface.addEventListener('pointerup', releasePointer);
    surface.addEventListener('pointercancel', releasePointer);
    surface.addEventListener('lostpointercapture', releasePointer);

    surface.addEventListener('wheel', (e) => {
        const isAdjusting = isAdjustingMode();
        const isWalkingAnchored = !state.xrActive && state.mode === 'viewing' && state.supportLocked;
        if (!isAdjusting && !isWalkingAnchored) return;

        e.preventDefault();
        if (isWalkingAnchored) {
            const { forward } = getCameraHorizontalBasis();
            const step = e.deltaY < 0 ? 0.35 : -0.35;
            state.manualWalkOffset.east += forward.x * step;
            state.manualWalkOffset.north += (-forward.z) * step;
            syncPivotFromTopographicPose();
        } else {
            state.floorAimLocked = true;
            triggerScalingDimensions(850);
            const factor = e.deltaY < 0 ? 1.07 : 0.93;
            window.LocusphereEngine.applyDeltaTransform({ scaleFactor: factor });
        }
    }, { passive: false });
}

/* ==========================================
   ARRANQUE DE CÁMARA SIEMPRE VIVA, GPS Y SENSORES
   ========================================== */

let gpsWatchId = null;

function revealCameraFeed() {
    document.getElementById('cameraFallback')?.classList.add('hidden');
    document.getElementById('btnWakeCamera')?.classList.add('hidden');
}

function showWakeCameraButton() {
    if (state.xrActive) return;
    document.getElementById('btnWakeCamera')?.classList.remove('hidden');
}

async function ensureVideoPlayback(video) {
    if (!video || !video.srcObject || state.xrActive) return false;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('muted', '');

    try {
        await video.play();
        if (video.videoWidth > 0 || video.readyState >= 2 || !video.paused) {
            revealCameraFeed();
            return true;
        }
        showWakeCameraButton();
        return false;
    } catch (_) {
        showWakeCameraButton();
        return false;
    }
}

async function startCameraStream(forceRetry = false) {
    if (state.xrActive) return true;

    const video = document.getElementById('bg-camera');
    const fallback = document.getElementById('cameraFallback');
    if (!video) return false;

    if (forceRetry) {
        state.cameraPermissionDenied = false;
    }

    if (state.cameraStream) {
        const videoTracks = state.cameraStream.getVideoTracks();
        const hasLiveTrack = state.cameraStream.active && videoTracks.some((t) => t.readyState === 'live');
        if (hasLiveTrack) {
            if (video.srcObject !== state.cameraStream) {
                video.srcObject = state.cameraStream;
            }
            return ensureVideoPlayback(video);
        }
        videoTracks.forEach((t) => t.stop());
        state.cameraStream = null;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        fallback?.classList.remove('hidden');
        showWakeCameraButton();
        return false;
    }

    const onFramesReady = () => revealCameraFeed();
    video.addEventListener('loadeddata', onFramesReady, { once: true });
    video.addEventListener('canplay', onFramesReady, { once: true });
    video.addEventListener('playing', onFramesReady, { once: true });

    try {
        let stream = null;

        try {
            stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { exact: 'environment' } },
                audio: false
            });
        } catch (exactErr) {
            if (exactErr && (exactErr.name === 'NotAllowedError' || exactErr.name === 'PermissionDeniedError')) {
                throw exactErr;
            }

            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                const videoInputs = devices.filter((d) => d.kind === 'videoinput');
                const rearCam = videoInputs.find((d) =>
                    /back|rear|environment|trasera|arrière|rück/i.test(d.label)
                ) || (videoInputs.length > 1 ? videoInputs[videoInputs.length - 1] : null);

                if (rearCam && rearCam.deviceId) {
                    stream = await navigator.mediaDevices.getUserMedia({
                        video: { deviceId: { exact: rearCam.deviceId } },
                        audio: false
                    });
                }
            } catch (_) {}

            if (!stream) {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'environment' },
                    audio: false
                });
            }
        }

        if (state.xrActive) {
            stream.getTracks().forEach((t) => t.stop());
            return true;
        }

        state.cameraStream = stream;
        state.cameraPermissionDenied = false;
        video.srcObject = stream;

        const playing = await ensureVideoPlayback(video);
        if (playing) {
            revealCameraFeed();
        }
        return playing;
    } catch (err) {
        console.warn('Camera fallback:', err);
        fallback?.classList.remove('hidden');
        showWakeCameraButton();

        if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
            state.cameraPermissionDenied = true;
            showStatus(I18N[state.lang].status_camera_denied);
        }
        return false;
    }
}

function installZeroFrictionRecovery() {
    const video = document.getElementById('bg-camera');

    const handleUserGestureRecovery = async () => {
        if (
            state.xrSupported &&
            !state.xrActive &&
            !state.userDisabledXr &&
            state.xrInterruptedBySystem &&
            hasActiveModelInScene()
        ) {
            const resumed = await enterWebXRSession(true);
            if (resumed) return;
        }

        if (!state.xrActive && !state.cameraPermissionDenied) {
            if (state.cameraStream) {
                const live = state.cameraStream.active &&
                    state.cameraStream.getVideoTracks().some((t) => t.readyState === 'live');
                if (live && video && (video.paused || video.readyState < 2)) {
                    await ensureVideoPlayback(video);
                } else if (live && video && video.videoWidth > 0) {
                    revealCameraFeed();
                } else if (!live) {
                    await startCameraStream(true);
                }
            } else {
                await startCameraStream(true);
            }
        }
    };

    window.addEventListener('pointerdown', handleUserGestureRecovery, { passive: true });
    window.addEventListener('pointerup', handleUserGestureRecovery, { passive: true });

    const resumeLiveCameraOnReturn = async () => {
        if (!state.xrActive && !state.cameraPermissionDenied) {
            await startCameraStream(true);
        }
    };

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            resumeLiveCameraOnReturn();
        }
    });
    window.addEventListener('focus', resumeLiveCameraOnReturn);
}

async function initCameraAndSensors() {
    await detectWebXRSupport();
    installZeroFrictionRecovery();

    await startCameraStream();

    startGpsWatch();
    window.addEventListener('deviceorientation', handleDeviceOrientation);
}

function startGpsWatch() {
    if (!('geolocation' in navigator)) return;
    if (gpsWatchId !== null) {
        navigator.geolocation.clearWatch(gpsWatchId);
    }

    gpsWatchId = navigator.geolocation.watchPosition(
        (pos) => {
            const rawLat = pos.coords.latitude;
            const rawLng = pos.coords.longitude;
            const rawAlt = pos.coords.altitude || 0;
            const acc = pos.coords.accuracy || null;

            if (!state.smoothedGps) {
                state.smoothedGps = { lat: rawLat, lng: rawLng, alt: rawAlt };
            } else {
                state.smoothedGps.lat = state.smoothedGps.lat * 0.72 + rawLat * 0.28;
                state.smoothedGps.lng = state.smoothedGps.lng * 0.72 + rawLng * 0.28;
                state.smoothedGps.alt = state.smoothedGps.alt * 0.80 + rawAlt * 0.20;
            }

            state.gps.lat = state.smoothedGps.lat;
            state.gps.lng = state.smoothedGps.lng;
            state.gps.alt = state.smoothedGps.alt;
            state.gps.accuracy = acc;
            state.gps.ready = true;

            if (!state.xrActive && state.mode === 'viewing' && state.supportLocked && state.worldOriginGps) {
                updateUserWalkOffsetFromGps(state.gps.lat, state.gps.lng, state.gps.alt, acc);
            }
        },
        (err) => console.warn('GPS pending:', err.message),
        { enableHighAccuracy: true, maximumAge: 1500 }
    );
}

function handleDeviceOrientation(e) {
    if (state.xrActive) return;
    if (e.alpha === null || e.beta === null || e.gamma === null) return;
    state.hasGyroData = true;

    const deg2rad = Math.PI / 180;
    const alpha = e.alpha * deg2rad;
    const beta = e.beta * deg2rad;
    const gamma = e.gamma * deg2rad;

    const rawAngle = (window.screen.orientation && typeof window.screen.orientation.angle === 'number')
        ? window.screen.orientation.angle
        : (typeof window.orientation === 'number' ? window.orientation : 0);
    const orient = rawAngle * deg2rad;

    const viewportLandscape = window.innerWidth > window.innerHeight;
    const sensorSideways = Math.abs(e.gamma) > 54 && Math.abs(e.beta) < 42;
    const sensorUpright = Math.abs(e.gamma) < 38 || Math.abs(e.beta) > 52;
    if (viewportLandscape || sensorSideways) {
        setImmersiveLandscape(true);
    } else if (!viewportLandscape && sensorUpright) {
        setImmersiveLandscape(false);
    }

    const euler = new THREE.Euler(beta, alpha, -gamma, 'YXZ');
    const q = new THREE.Quaternion().setFromEuler(euler);
    const q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
    q.multiply(q1);
    const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -orient);
    q.multiply(q2);

    if (state.manualCameraYaw !== 0) {
        const qManual = new THREE.Quaternion().setFromAxisAngle(_upAxis, state.manualCameraYaw);
        q.premultiply(qManual);
    }
    targetCameraQuat.copy(q);
}

async function requestIOSGyroPermissionIfNeeded() {
    if (state.xrSupported) return;
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        try {
            await DeviceOrientationEvent.requestPermission();
        } catch (_) {}
    }
}

function updateXrPhysicalOrientation() {
    if (!state.xrActive || !renderer?.xr?.isPresenting) return;
    const xrCam = renderer.xr.getCamera();
    xrCam.getWorldQuaternion(_xrCamQuat);

    _xrUpVec.set(0, 1, 0).applyQuaternion(_xrCamQuat);
    _xrRightVec.set(1, 0, 0).applyQuaternion(_xrCamQuat);

    const upVertical = Math.abs(_xrUpVec.y);
    const rightVertical = Math.abs(_xrRightVec.y);

    if (!state.isLandscapeImmersive && rightVertical > 0.72 && upVertical < 0.48) {
        setImmersiveLandscape(true);
    } else if (state.isLandscapeImmersive && upVertical > 0.65 && rightVertical < 0.52) {
        setImmersiveLandscape(false);
    }
}

function animate() {
    renderer.setAnimationLoop((timestamp, frame) => {
        if (state.xrActive) {
            updateXrPhysicalOrientation();

            const needsAutoFloor = isAdjustingMode() && !state.floorAimLocked;
            const needsInitialFloorSnap = state.snapToNextDetectedFloor;

            if (needsAutoFloor || needsInitialFloorSnap) {
                if (!xrHitTestRequested && state.xrSession && typeof state.xrSession.requestHitTestSource === 'function') {
                    xrHitTestRequested = true;
                    state.xrSession.requestReferenceSpace('viewer').then((viewerSpace) => {
                        if (!state.xrSession) return null;
                        return state.xrSession.requestHitTestSource({ space: viewerSpace });
                    }).then((source) => {
                        if (source && state.xrActive) {
                            xrHitTestSource = source;
                        }
                    }).catch(() => {});
                }

                if (needsInitialFloorSnap && frame && xrHitTestSource) {
                    try {
                        const refSpace = renderer.xr.getReferenceSpace();
                        const hits = frame.getHitTestResults(xrHitTestSource);
                        if (refSpace && hits && hits.length > 0) {
                            const hitPose = hits[0].getPose(refSpace);
                            if (hitPose) {
                                state.detectedFloorY = hitPose.transform.position.y;
                                state.pose.z = state.detectedFloorY;
                                state.snapToNextDetectedFloor = false;
                                syncPivotFromTopographicPose();
                            }
                        }
                    } catch (_) {}
                } else if (needsAutoFloor) {
                    updateAutoFloorPlacement(frame);
                }
            }
        } else {
            if (state.hasGyroData) {
                camera.quaternion.slerp(targetCameraQuat, 0.35);
            }
            if (isAdjustingMode() && !state.floorAimLocked) {
                updateAutoFloorPlacement(null);
            }
        }

        renderer.render(scene, camera);
        updateGroundCircleOverlay();
        updateDimensionOverlay();
    });
}

/* ==========================================
   SISTEMA DE VALORACIÓN Y CURADURÍA REVERSIBLE
   ========================================== */

function getVotedAnchorsMap() {
    try {
        const raw = localStorage.getItem(VOTED_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            const migrated = {};
            parsed.forEach((id) => { migrated[id] = 5; });
            return migrated;
        }
        return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (_) {
        return {};
    }
}

function getDeviceVoteForAnchor(anchorId) {
    if (!anchorId) return null;
    const map = getVotedAnchorsMap();
    const score = Number(map[anchorId]);
    return Number.isFinite(score) && score >= 1 && score <= 5 ? score : null;
}

function saveDeviceVoteForAnchor(anchorId, score) {
    if (!anchorId) return;
    try {
        const map = getVotedAnchorsMap();
        map[anchorId] = score;
        localStorage.setItem(VOTED_STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
}

function getReportedAnchorsMap() {
    try {
        const raw = localStorage.getItem(REPORTED_STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    } catch (_) {
        return {};
    }
}

function getDeviceReportForAnchor(anchorId) {
    if (!anchorId) return null;
    const map = getReportedAnchorsMap();
    const reason = map[anchorId];
    return REASON_COLUMN_MAP[reason] ? reason : null;
}

function setDeviceReportForAnchor(anchorId, reasonOrNull) {
    if (!anchorId) return;
    try {
        const map = getReportedAnchorsMap();
        if (reasonOrNull && REASON_COLUMN_MAP[reasonOrNull]) {
            map[anchorId] = reasonOrNull;
        } else {
            delete map[anchorId];
        }
        localStorage.setItem(REPORTED_STORAGE_KEY, JSON.stringify(map));
    } catch (_) {}
}

function renderReportUI(anchor) {
    const reportBtn = document.getElementById('btnReportAnchor');
    if (!anchor) return;

    const myReason = getDeviceReportForAnchor(anchor.id);

    if (reportBtn) {
        reportBtn.classList.toggle('is-reported', Boolean(myReason));
    }

    document.querySelectorAll('#reportReasonsList .report-reason-btn').forEach((btn) => {
        const reason = btn.dataset.reason;
        const col = REASON_COLUMN_MAP[reason];
        const count = Math.max(0, Number(anchor[col]) || 0);
        const countEl = btn.querySelector('.report-reason-count');
        if (countEl) {
            countEl.textContent = String(count);
        }
        btn.classList.toggle('selected', myReason === reason);
    });
}

function closeReportPickerDrawer() {
    document.getElementById('reportPickerDrawer')?.classList.add('hidden');
    document.getElementById('btnReportAnchor')?.classList.remove('is-open');
}

function toggleReportPickerDrawer() {
    if (!state.activeAnchor || state.isCreatorPreview) return;

    const drawer = document.getElementById('reportPickerDrawer');
    const btn = document.getElementById('btnReportAnchor');
    if (!drawer) return;

    renderReportUI(state.activeAnchor);

    const willOpen = drawer.classList.contains('hidden');
    closeRatingPickerDrawer();
    drawer.classList.toggle('hidden', !willOpen);
    btn?.classList.toggle('is-open', willOpen);
}

async function handleAnchorReportSelection(reason) {
    if (!state.activeAnchor || state.isCreatorPreview || !REASON_COLUMN_MAP[reason]) return;
    const anchor = state.activeAnchor;
    const previousReason = getDeviceReportForAnchor(anchor.id);

    let newReason = null;
    let statusMessage = '';

    if (previousReason === reason) {
        const col = REASON_COLUMN_MAP[reason];
        anchor[col] = Math.max(0, (Number(anchor[col]) || 0) - 1);
        newReason = null;
        setDeviceReportForAnchor(anchor.id, null);
        statusMessage = I18N[state.lang].status_report_removed;
    } else if (previousReason) {
        const oldCol = REASON_COLUMN_MAP[previousReason];
        const newCol = REASON_COLUMN_MAP[reason];
        anchor[oldCol] = Math.max(0, (Number(anchor[oldCol]) || 0) - 1);
        anchor[newCol] = (Number(anchor[newCol]) || 0) + 1;
        newReason = reason;
        setDeviceReportForAnchor(anchor.id, reason);
        statusMessage = I18N[state.lang].status_report_updated;
    } else {
        const newCol = REASON_COLUMN_MAP[reason];
        anchor[newCol] = (Number(anchor[newCol]) || 0) + 1;
        newReason = reason;
        setDeviceReportForAnchor(anchor.id, reason);
        statusMessage = I18N[state.lang].status_reported;
    }

    renderReportUI(anchor);
    showStatus(statusMessage);

    if (supabaseClient) {
        const { data, error } = await supabaseClient.rpc('gestionar_reporte_ancla', {
            p_anchor_id: anchor.id,
            p_nuevo_motivo: newReason,
            p_motivo_anterior: previousReason
        });

        if (!error && data && data.ok) {
            if (typeof data.reportes_inappropriate === 'number') anchor.reportes_inappropriate = data.reportes_inappropriate;
            if (typeof data.reportes_accuracy === 'number') anchor.reportes_accuracy = data.reportes_accuracy;
            if (typeof data.reportes_copyright === 'number') anchor.reportes_copyright = data.reportes_copyright;

            const prevCat = anchor.categoria;
            if (data.categoria && data.categoria !== prevCat) {
                anchor.categoria = data.categoria;
                populateAnchorCardUI(anchor, false);
                if (currentModelWrapper) {
                    applyTranslucentSoulStyle(
                        currentModelWrapper,
                        anchor.categoria,
                        anchor,
                        isExternalByosAnchor(anchor)
                    );
                }
                if (anchor.categoria === 'vision') {
                    showStatus(I18N[state.lang].status_reclassified_vision);
                }
            } else {
                renderReportUI(anchor);
            }

            if (data.oculto === true) {
                showStatus(I18N[state.lang].status_hidden_by_community);
            }
        }
    }
}

function closeRatingPickerDrawer() {
    document.getElementById('ratingPickerDrawer')?.classList.add('hidden');
}

function renderRatingUI(anchor, isLocalDraft = false) {
    const ratingSection = document.getElementById('ratingSection');
    const rateBtn = document.getElementById('btnTriggerRate');
    const summaryEl = document.getElementById('ratingSummary');
    if (!ratingSection || !rateBtn || !summaryEl) return;

    closeRatingPickerDrawer();

    const isCommercial = anchor?.categoria === 'comercial';
    if (isLocalDraft || state.isCreatorPreview || isCommercial || !anchor) {
        ratingSection.classList.add('hidden');
        return;
    }

    ratingSection.classList.remove('hidden');

    const votes = Math.max(0, anchor.estrellas_votos || 0);
    const sum = Math.max(0, anchor.estrellas_suma || 0);
    const avg = votes > 0 ? (sum / votes) : 0;
    const rounded = Math.round(avg);

    document.querySelectorAll('#ratingStarsDisplay .passive-star').forEach((star) => {
        const val = Number(star.dataset.star);
        star.classList.toggle('filled', votes > 0 && val <= rounded);
    });

    summaryEl.textContent = votes > 0
        ? `${avg.toFixed(1)} (${votes})`
        : I18N[state.lang].no_votes_yet;

    const myPreviousScore = getDeviceVoteForAnchor(anchor.id);
    const hasVoted = myPreviousScore !== null;

    rateBtn.classList.toggle('has-halo', !hasVoted);
    rateBtn.classList.toggle('is-voted', hasVoted);
    rateBtn.textContent = hasVoted
        ? I18N[state.lang].rated_btn
        : I18N[state.lang].rate_btn;

    document.querySelectorAll('#ratingPickerStars .picker-star-btn').forEach((btn) => {
        const val = Number(btn.dataset.star);
        btn.classList.toggle('selected', hasVoted && val === myPreviousScore);
    });
}

async function submitAnchorRating(score) {
    if (!state.activeAnchor) return;
    const anchor = state.activeAnchor;
    const previousScore = getDeviceVoteForAnchor(anchor.id);
    const preserveExt = isExternalByosAnchor(anchor);

    if (previousScore !== null) {
        if (previousScore === score) {
            closeRatingPickerDrawer();
            return;
        }
        const diff = score - previousScore;
        anchor.estrellas_suma = Math.max(1, (anchor.estrellas_suma || previousScore) + diff);
        saveDeviceVoteForAnchor(anchor.id, score);
        renderRatingUI(anchor, false);
        showStatus(I18N[state.lang].status_vote_updated);

        if (currentModelWrapper) {
            applyTranslucentSoulStyle(currentModelWrapper, anchor.categoria || 'vision', anchor, preserveExt);
        }

        if (supabaseClient) {
            await supabaseClient.rpc('votar_ancla', {
                anchor_id: anchor.id,
                puntuacion: diff
            });
        }
        return;
    }

    anchor.estrellas_suma = (anchor.estrellas_suma || 0) + score;
    anchor.estrellas_votos = (anchor.estrellas_votos || 0) + 1;
    saveDeviceVoteForAnchor(anchor.id, score);
    renderRatingUI(anchor, false);
    showStatus(I18N[state.lang].status_voted);

    if (currentModelWrapper) {
        applyTranslucentSoulStyle(currentModelWrapper, anchor.categoria || 'vision', anchor, preserveExt);
    }

    if (supabaseClient) {
        await supabaseClient.rpc('votar_ancla', {
            anchor_id: anchor.id,
            puntuacion: score
        });
    }
}

/* ==========================================
   FLUJO UNIFICADO: AJUSTAR · ANCLAR · COMPARTIR
   ========================================== */

function showStatus(text) {
    const pill = document.getElementById('statusPill');
    if (!pill) return;
    pill.textContent = text;
    pill.classList.remove('hidden');
    pill.style.opacity = '1';
    clearTimeout(pill._timer);
    clearTimeout(pill._hideTimer);
    pill._timer = setTimeout(() => {
        pill.style.opacity = '0';
        pill._hideTimer = setTimeout(() => pill.classList.add('hidden'), 400);
    }, 3400);
}

function populateAnchorCardUI(anchor, isLocalDraft = false) {
    const card = document.getElementById('anchorCard');
    if (!card || !anchor) return;

    const category = anchor.categoria || 'vision';
    card.dataset.category = category;
    updateDimensionCategory(category);
    updateScaleBadgeUI();

    const titleEl = document.getElementById('anchorTitle');
    if (titleEl) titleEl.textContent = anchor.titulo || I18N[state.lang].untitled;

    const catLabels = {
        memoria: I18N[state.lang].cat_memoria,
        vision: I18N[state.lang].cat_vision,
        comercial: I18N[state.lang].cat_comercial
    };
    const badgeEl = document.getElementById('anchorCategoryBadge');
    if (badgeEl) badgeEl.textContent = catLabels[category] || catLabels.vision;

    const countdownEl = document.getElementById('anchorCountdown');
    if (countdownEl) {
        if (category === 'comercial' && anchor.expira_en) {
            const msLeft = Math.max(0, new Date(anchor.expira_en) - Date.now());
            const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
            countdownEl.textContent = `${daysLeft}d`;
            countdownEl.classList.remove('hidden');
        } else {
            countdownEl.classList.add('hidden');
        }
    }

    renderRatingUI(anchor, isLocalDraft);
    closeReportPickerDrawer();

    const reportBtn = document.getElementById('btnReportAnchor');
    const canReport = !isLocalDraft && !state.isCreatorPreview && Boolean(anchor.id);
    if (reportBtn) {
        if (canReport) {
            renderReportUI(anchor);
            reportBtn.title = I18N[state.lang].report_tooltip;
            reportBtn.setAttribute('aria-label', I18N[state.lang].report_tooltip);
            reportBtn.classList.remove('hidden');
        } else {
            reportBtn.classList.add('hidden');
        }
    }

    const metaRow = document.getElementById('anchorMetaRow');
    const descEl = document.getElementById('anchorDesc');
    const linkEl = document.getElementById('anchorLink');

    if (anchor.descripcion && descEl) {
        descEl.textContent = anchor.descripcion;
        descEl.classList.remove('hidden');
    } else if (descEl) {
        descEl.textContent = '';
        descEl.classList.add('hidden');
    }

    let hasValidLink = false;
    if (anchor.enlace_verificado && linkEl) {
        try {
            linkEl.href = anchor.enlace_verificado;
            linkEl.textContent = `↗ ${new URL(anchor.enlace_verificado).hostname}`;
            linkEl.classList.remove('hidden');
            hasValidLink = true;
        } catch (_) {
            linkEl.classList.add('hidden');
        }
    } else {
        linkEl?.classList.add('hidden');
    }

    if (metaRow) {
        metaRow.classList.toggle('hidden', !anchor.descripcion && !hasValidLink);
    }
}

function enterAdjustmentMode(mode) {
    state.mode = mode;
    state.supportLocked = false;
    state.floorAimLocked = false;
    syncHeaderLayoutState();
    closeRatingPickerDrawer();
    closeReportPickerDrawer();
    hideDimensionsImmediately();
    showGroundCircleImmediately();

    const activeCat = state.activeAnchor?.categoria || state.localDraftAnchor?.categoria || state.selectedCategory || 'vision';
    updateDimensionCategory(activeCat);

    document.getElementById('fabContainer')?.classList.add('hidden');
    document.getElementById('anchorCard')?.classList.add('hidden');
    document.getElementById('tactileHud')?.classList.remove('hidden');

    const supportBanner = document.getElementById('supportReticleBadge');
    const hintEl = document.getElementById('hudHintText');
    const confirmBtn = document.getElementById('btnConfirmPlace');

    supportBanner?.classList.remove('hidden');

    if (confirmBtn) confirmBtn.textContent = I18N[state.lang].anchor_btn;
    if (hintEl) hintEl.textContent = I18N[state.lang].hud_hint;
}

function lockSupportAndEnterWalkMode(announce = true) {
    state.supportLocked = true;
    state.floorAimLocked = true;
    state.needsRelocalization = false;
    state.mode = 'viewing';
    syncHeaderLayoutState();
    hideDimensionsImmediately();
    scheduleGroundCircleFadeOut(1800);

    establishWalkOrigin(state.gps.lat, state.gps.lng, state.gps.alt);
    syncPivotFromTopographicPose();

    document.getElementById('tactileHud')?.classList.add('hidden');
    document.getElementById('supportReticleBadge')?.classList.add('hidden');
    document.getElementById('fabContainer')?.classList.remove('hidden');

    if (!state.activeAnchor && state.pendingFile) {
        state.localDraftAnchor = {
            id: 'DRAFT_' + Date.now(),
            titulo: state.pendingFile.name.replace(/\.glb$/i, ''),
            categoria: state.selectedCategory || 'vision',
            estrellas_suma: 0,
            estrellas_votos: 0,
            isLocalDraft: true
        };
        populateAnchorCardUI(state.localDraftAnchor, true);
    } else if (state.activeAnchor) {
        populateAnchorCardUI(state.activeAnchor, false);
    }

    if (state.activeAnchor || state.localDraftAnchor) {
        document.getElementById('anchorCard')?.classList.remove('hidden');
    }

    if (announce) {
        showStatus(I18N[state.lang].status_support_locked);
    }
}

function exitAdjustmentMode() {
    hideDimensionsImmediately();
    document.getElementById('tactileHud')?.classList.add('hidden');
    document.getElementById('supportReticleBadge')?.classList.add('hidden');
    document.getElementById('fabContainer')?.classList.remove('hidden');

    if (state.activeAnchor || state.localDraftAnchor) {
        lockSupportAndEnterWalkMode(false);
    } else {
        state.mode = 'idle';
        state.supportLocked = false;
        state.floorAimLocked = false;
        syncHeaderLayoutState();
    }
}

async function handleGlbSelection(file) {
    if (!file) return;

    if (!state.xrActive && !state.cameraPermissionDenied) {
        startCameraStream(true);
    }

    const check = await validateGlbFile(file);
    if (!check.ok) {
        showStatus(check.reason === 'too_large'
            ? I18N[state.lang].status_file_too_large
            : I18N[state.lang].status_invalid_glb);
        return;
    }

    await requestIOSGyroPermissionIfNeeded();
    if (state.xrSupported && !state.xrActive && !state.userDisabledXr) {
        const started = await enterWebXRSession(true);
        if (!started) {
            state.xrInterruptedBySystem = true;
            if (!state.cameraPermissionDenied) {
                startCameraStream(true);
            }
        }
    } else if (!state.xrActive && !state.cameraPermissionDenied) {
        startCameraStream(true);
    }

    if (state.pendingBlobUrl) {
        URL.revokeObjectURL(state.pendingBlobUrl);
    }

    state.activeAnchor = null;
    state.localDraftAnchor = null;
    state.isCreatorPreview = true;
    state.solidDepthMode = false;
    state.needsRelocalization = false;
    state.snapToNextDetectedFloor = false;
    document.getElementById('btnToggleSolidity')?.classList.remove('chip-btn-active');

    state.pendingFile = file;
    state.pendingBlobUrl = URL.createObjectURL(file);

    state.worldOriginGps = null;
    state.userLocalOffset = { east: 0, north: 0, up: 0 };
    state.manualWalkOffset = { east: 0, north: 0, up: 0 };
    state.pose.scale = 1.0;

    placeOnFloorInFrontOfCamera(2.4, false);

    try {
        await loadGlbIntoPivot(state.pendingBlobUrl, {
            category: state.selectedCategory,
            anchorOrVital: 1.0,
            autoFitNew: true,
            preserveExternalMaterials: false
        });
        state.initialScaleOnOpen = state.pose.scale;
        state.scaleModifiedByUser = false;
        state.convertedFromMemoriaToMaquette = false;
        enterAdjustmentMode('placing_new');
        showStatus(I18N[state.lang].status_loaded);
    } catch (err) {
        console.error('GLB load error:', err);
        state.pendingFile = null;
        syncHeaderLayoutState();
        showStatus(I18N[state.lang].status_load_error);
    }
}

async function publishAnchorToCloud() {
    const byosInputEl = document.getElementById('inputByosUrl');
    const byosRaw = byosInputEl ? byosInputEl.value.trim() : '';
    const isByos = byosRaw.length > 0;

    if (!state.pendingFile && !isByos) {
        showStatus(I18N[state.lang].status_load_error);
        return;
    }
    if (isByos && !isValidHttpsGlbUrl(byosRaw)) {
        showStatus(I18N[state.lang].status_invalid_byos);
        return;
    }
    if (!supabaseClient) {
        showStatus(I18N[state.lang].radar_no_db);
        return;
    }

    const btn = document.getElementById('btnPublishAnchor');
    if (btn) btn.disabled = true;
    showStatus(I18N[state.lang].status_publishing);

    try {
        const uniqueId = 'LOC_' + Date.now();
        let publicUrl = '';
        let storedBytes = 0;

        if (isByos) {
            publicUrl = byosRaw;
            storedBytes = 0;
        } else {
            const safeName = state.pendingFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
            const storagePath = `${uniqueId}_${safeName}`;

            let uploadBlob = state.pendingFile;
            if (currentModelWrapper) {
                try {
                    uploadBlob = await exportStrippedGlbBlob(currentModelWrapper);
                } catch (stripErr) {
                    console.warn('Re-export fallback to original:', stripErr);
                }
            }

            if (uploadBlob.size > MAX_HOSTED_STRIPPED_BYTES) {
                showStatus(I18N[state.lang].status_file_too_large);
                return;
            }

            const uploadFile = new File([uploadBlob], storagePath, { type: 'model/gltf-binary' });

            const { error: uploadErr } = await supabaseClient.storage
                .from(STORAGE_BUCKET)
                .upload(storagePath, uploadFile, {
                    contentType: 'model/gltf-binary',
                    upsert: true
                });
            if (uploadErr) throw uploadErr;

            const { data: pubData } = supabaseClient.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);
            publicUrl = pubData.publicUrl;
            storedBytes = uploadBlob.size;
        }

        // La capa Memoria siempre se publica a escala real 1:1
        const finalCategory = state.selectedCategory;
        const finalScale = finalCategory === 'memoria' ? 1.0 : state.pose.scale;

        let expiraEn = null;
        if (finalCategory === 'comercial') {
            const expDate = new Date(Date.now() + state.commercialDays * 24 * 60 * 60 * 1000);
            expiraEn = expDate.toISOString();
        } else if (isByos) {
            const pilotExp = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
            expiraEn = pilotExp.toISOString();
        }

        const titleEl = document.getElementById('inputTitle');
        const descEl = document.getElementById('inputDesc');
        const linkEl = document.getElementById('inputLink');
        const titleInput = titleEl ? titleEl.value.trim() : '';
        const descInput = descEl ? descEl.value.trim() : '';
        const linkInput = linkEl ? linkEl.value.trim() : '';

        const fallbackName = isByos
            ? decodeURIComponent(byosRaw.split('/').pop()?.split('?')[0] || 'BYOS').replace(/\.glb$/i, '')
            : state.pendingFile.name.replace(/\.glb$/i, '');

        const observer = getObserverTopographicOffset();
        const relX = state.pose.x - observer.east;
        const relY = state.pose.y - observer.north;
        const relZ = state.pose.z - observer.up;

        const baseRecord = {
            id: uniqueId,
            titulo: titleInput || fallbackName,
            descripcion: descInput || null,
            enlace_verificado: linkInput.startsWith('https://') ? linkInput : null,
            categoria: finalCategory,
            url_modelo: publicUrl,
            lat: state.gps.lat,
            lng: state.gps.lng,
            alt: state.gps.alt,
            pos_x: relX,
            pos_y: relY,
            pos_z: relZ,
            azimut: state.pose.azimut,
            escala: finalScale,
            estrellas_suma: 0,
            estrellas_votos: 0,
            expira_en: expiraEn
        };

        const fullRecord = {
            ...baseRecord,
            tamano_bytes: storedBytes,
            es_externo: isByos
        };

        let savedRecord = fullRecord;
        let { error: dbErr } = await supabaseClient.from('locus_anchors').insert([fullRecord]);

        if (dbErr) {
            const fallbackInsert = await supabaseClient.from('locus_anchors').insert([baseRecord]);
            if (fallbackInsert.error) throw fallbackInsert.error;
            savedRecord = baseRecord;
        }

        supabaseClient.rpc('purgar_por_presupuesto').then(() => {}).catch(() => {});

        if (titleEl) titleEl.value = '';
        if (descEl) descEl.value = '';
        if (linkEl) linkEl.value = '';
        if (byosInputEl) byosInputEl.value = '';
        if (state.pendingBlobUrl) {
            URL.revokeObjectURL(state.pendingBlobUrl);
            state.pendingBlobUrl = null;
        }

        document.getElementById('classifyModal')?.classList.add('hidden');
        state.pendingFile = null;
        state.localDraftAnchor = null;

        if (isByos && !currentModelWrapper) {
            await openAnchorInScene(savedRecord, 0, {
                requireSupportPlacement: false,
                keepCurrentPose: false,
                isCreatorPreview: true
            });
        } else {
            state.activeAnchor = savedRecord;
            state.initialScaleOnOpen = savedRecord.escala || 1.0;
            state.scaleModifiedByUser = false;
            state.isCreatorPreview = true;
            lockSupportAndEnterWalkMode(false);
        }

        const shareUrl = `${window.location.origin}${window.location.pathname}?id=${uniqueId}`;
        window.history.replaceState({}, '', `?id=${uniqueId}`);

        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(shareUrl).catch(() => {});
        }
        showStatus(I18N[state.lang].status_published);
        shareUrlNative(savedRecord.titulo, shareUrl);
    } catch (err) {
        console.error('Publish error:', err);
        const detail = err?.message ? ` (${err.message.slice(0, 42)})` : '';
        showStatus(`${I18N[state.lang].status_save_error}${detail}`);
    } finally {
        if (btn) btn.disabled = false;
    }
}

async function openAnchorInScene(anchor, distanceMeters = null, options = {}) {
    const requireSupportPlacement = options.requireSupportPlacement !== false;
    const showCardImmediately = Boolean(options.showCardImmediately);
    const keepCurrentPose = Boolean(options.keepCurrentPose);

    state.activeAnchor = anchor;
    state.localDraftAnchor = null;
    state.isCreatorPreview = Boolean(options.isCreatorPreview);
    state.solidDepthMode = false;
    state.needsRelocalization = false;
    state.scaleModifiedByUser = false;
    state.convertedFromMemoriaToMaquette = false;
    document.getElementById('btnToggleSolidity')?.classList.remove('chip-btn-active');
    syncHeaderLayoutState();

    if (!state.xrActive && !state.cameraPermissionDenied) {
        startCameraStream(true);
    }

    if (!keepCurrentPose) {
        state.manualWalkOffset = { east: 0, north: 0, up: 0 };
        establishWalkOrigin(state.gps.lat, state.gps.lng, state.gps.alt);

        let effectiveDist = distanceMeters;
        if (effectiveDist === null && state.gps.ready && typeof anchor.lat === 'number' && typeof anchor.lng === 'number') {
            effectiveDist = haversineMeters(state.gps.lat, state.gps.lng, anchor.lat, anchor.lng);
        }
        const isInSitu = typeof effectiveDist === 'number' && effectiveDist <= IN_SITU_RADIUS_METERS;

        state.pose.scale = anchor.escala || 1.0;

        if (isInSitu && !requireSupportPlacement) {
            const observer = getObserverTopographicOffset();
            const initialFloorZ = typeof anchor.pos_z === 'number'
                ? observer.up + anchor.pos_z
                : getEffectiveFloorHeight();

            window.LocusphereEngine.setAbsoluteTransform({
                x: observer.east + (anchor.pos_x ?? 0),
                y: observer.north + (anchor.pos_y ?? 2.4),
                z: initialFloorZ,
                azimut: anchor.azimut ?? 0,
                scale: state.pose.scale
            });
            state.snapToNextDetectedFloor = true;
        } else {
            placeOnFloorInFrontOfCamera(2.4, true);
            state.snapToNextDetectedFloor = true;
        }
    }

    state.initialScaleOnOpen = state.pose.scale;

    const preserveExt = isExternalByosAnchor(anchor);

    try {
        await loadGlbIntoPivot(anchor.url_modelo, {
            category: anchor.categoria || 'vision',
            anchorOrVital: anchor,
            autoFitNew: false,
            preserveExternalMaterials: preserveExt
        });
    } catch (err) {
        console.error('Error opening model:', err);
        showStatus(I18N[state.lang].status_load_error);
        return;
    }

    populateAnchorCardUI(anchor, false);

    if (showCardImmediately) {
        lockSupportAndEnterWalkMode(false);
        showStatus(I18N[state.lang].status_place_support);
    } else if (requireSupportPlacement) {
        enterAdjustmentMode('placing_support');
        showStatus(I18N[state.lang].status_place_support);
    } else {
        lockSupportAndEnterWalkMode(false);
    }
}

async function openNearbyRadar() {
    await requestIOSGyroPermissionIfNeeded();
    document.getElementById('infoModal')?.classList.add('hidden');

    const modal = document.getElementById('radarModal');
    const list = document.getElementById('radarList');
    const status = document.getElementById('radarGpsStatus');
    if (!modal || !list || !status) return;

    modal.classList.remove('hidden');
    list.innerHTML = '';

    if (!supabaseClient) {
        status.textContent = I18N[state.lang].radar_no_db;
        return;
    }

    status.textContent = state.gps.ready
        ? `${state.gps.lat.toFixed(5)}, ${state.gps.lng.toFixed(5)}`
        : I18N[state.lang].radar_locating;

    const { data, error } = await supabaseClient.rpc('buscar_anclas_cercanas', {
        user_lat: state.gps.lat,
        user_lng: state.gps.lng,
        limite: 20
    });

    if (error || !data || data.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'radar-empty';
        empty.textContent = I18N[state.lang].radar_empty;
        list.appendChild(empty);
        return;
    }

    data.forEach((item) => {
        if (item.oculto === true) return;

        const dist = Math.round(item.distancia_metros || 0);
        const distLabel = dist < 1000 ? `${dist} m` : `${(dist / 1000).toFixed(1)} km`;
        const votes = Math.max(0, item.estrellas_votos || 0);
        const scaleLabel = formatArchitecturalScaleRatio(item.escala || 1.0);
        const ratingLabel = votes > 0
            ? `L ★ ${(item.estrellas_suma / votes).toFixed(1)}`
            : `L · ${I18N[state.lang].no_votes_yet}`;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'radar-item';

        const left = document.createElement('div');
        left.className = 'radar-item-left';

        const dot = document.createElement('span');
        dot.className = `cat-dot dot-${item.categoria || 'vision'}`;

        const textWrap = document.createElement('div');
        const titleDiv = document.createElement('div');
        titleDiv.className = 'radar-item-title';
        titleDiv.textContent = item.titulo || I18N[state.lang].untitled;

        const metaDiv = document.createElement('div');
        metaDiv.className = 'radar-item-meta';
        metaDiv.textContent = `${distLabel} · ${scaleLabel} · ${ratingLabel}`;

        textWrap.append(titleDiv, metaDiv);
        left.append(dot, textWrap);

        const arrow = document.createElement('span');
        arrow.textContent = '→';
        arrow.setAttribute('aria-hidden', 'true');

        btn.append(left, arrow);
        btn.addEventListener('click', async () => {
            modal.classList.add('hidden');
            if (state.xrSupported && !state.xrActive && !state.userDisabledXr) {
                await enterWebXRSession(true);
            }
            openAnchorInScene(item, dist, {
                requireSupportPlacement: true,
                showCardImmediately: false,
                isCreatorPreview: false
            });
        });
        list.appendChild(btn);
    });
}

async function shareScaledOrOriginalAnchor(anchor) {
    if (!anchor) return;

    // Si el usuario escaló el objeto (ej. redujo un monumento Memoria 1:1 a maqueta Ámbar 1:50
    // o encogió un castillo Visión para ponerlo en una habitación), guardamos una copia ligera
    // portátil (lat: 0, lng: 0) con esa escala exacta para compartirla por enlace.
    if (state.scaleModifiedByUser && supabaseClient) {
        const scaleRatio = formatArchitecturalScaleRatio(state.pose.scale);
        const maquetteId = 'LOC_' + Date.now();
        const maquetteCat = anchor.categoria === 'memoria' ? 'vision' : (anchor.categoria || 'vision');
        const expDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString();

        const baseTitle = (anchor.titulo || I18N[state.lang].untitled).replace(/\s*\([^)]*:\d+\)\s*$/, '');
        const maquetteTitle = scaleRatio === '1:1' ? baseTitle : `${baseTitle} (${scaleRatio})`;

        const maquetteRecord = {
            id: maquetteId,
            titulo: maquetteTitle,
            descripcion: anchor.descripcion || null,
            enlace_verificado: anchor.enlace_verificado || null,
            categoria: maquetteCat,
            url_modelo: anchor.url_modelo,
            lat: 0,
            lng: 0,
            alt: 0,
            pos_x: 0,
            pos_y: 2.0,
            pos_z: -DEFAULT_FLOOR_DROP_METERS,
            azimut: state.pose.azimut,
            escala: state.pose.scale,
            estrellas_suma: 0,
            estrellas_votos: 0,
            expira_en: anchor.categoria === 'comercial' ? (anchor.expira_en || expDate) : expDate
        };

        try {
            const { error } = await supabaseClient.from('locus_anchors').insert([maquetteRecord]);
            if (!error) {
                state.activeAnchor = maquetteRecord;
                state.initialScaleOnOpen = maquetteRecord.escala;
                state.scaleModifiedByUser = false;
                populateAnchorCardUI(maquetteRecord, false);

                const maquetteUrl = `${window.location.origin}${window.location.pathname}?id=${maquetteId}`;
                window.history.replaceState({}, '', `?id=${maquetteId}`);
                if (navigator.clipboard?.writeText) {
                    navigator.clipboard.writeText(maquetteUrl).catch(() => {});
                }
                showStatus(I18N[state.lang].status_maquette_shared);
                shareUrlNative(maquetteTitle, maquetteUrl);
                return;
            }
        } catch (err) {
            console.warn('Maquette share fallback to original URL:', err);
        }
    }

    const url = `${window.location.origin}${window.location.pathname}?id=${anchor.id}`;
    shareUrlNative(anchor.titulo, url);
}

function shareUrlNative(title, url) {
    if (navigator.share) {
        navigator.share({ title: `Locusphere · ${title}`, url }).catch(() => {
            if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(url).then(() => {
                    showStatus(I18N[state.lang].status_copied);
                }).catch(() => {});
            }
        });
    } else if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(() => {
            showStatus(I18N[state.lang].status_copied);
        }).catch(() => {});
    }
}

function applyLanguage(lang, persistChoice = false) {
    const resolved = lang === 'es' ? 'es' : 'en';
    state.lang = resolved;
    document.documentElement.lang = resolved;

    if (persistChoice) {
        try {
            localStorage.setItem(LANG_STORAGE_KEY, resolved);
        } catch (_) {}
    }

    document.getElementById('langEs')?.classList.toggle('active', resolved === 'es');
    document.getElementById('langEn')?.classList.toggle('active', resolved === 'en');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.dataset.i18n;
        if (I18N[resolved][key]) el.textContent = I18N[resolved][key];
    });

    const inputTitle = document.getElementById('inputTitle');
    const inputDesc = document.getElementById('inputDesc');
    const inputLink = document.getElementById('inputLink');
    const inputByos = document.getElementById('inputByosUrl');
    if (inputTitle) inputTitle.placeholder = I18N[resolved].placeholder_title;
    if (inputDesc) inputDesc.placeholder = I18N[resolved].placeholder_desc;
    if (inputLink) inputLink.placeholder = I18N[resolved].placeholder_link;
    if (inputByos) inputByos.placeholder = I18N[resolved].placeholder_byos;

    const currentItem = state.activeAnchor || state.localDraftAnchor;
    if (currentItem) {
        const titleEl = document.getElementById('anchorTitle');
        if (titleEl && !currentItem.titulo) {
            titleEl.textContent = I18N[resolved].untitled;
        }
        const catLabels = {
            memoria: I18N[resolved].cat_memoria,
            vision: I18N[resolved].cat_vision,
            comercial: I18N[resolved].cat_comercial
        };
        const badgeEl = document.getElementById('anchorCategoryBadge');
        if (badgeEl) {
            badgeEl.textContent = catLabels[currentItem.categoria] || catLabels.vision;
        }
        renderRatingUI(currentItem, Boolean(state.localDraftAnchor));

        const reportBtn = document.getElementById('btnReportAnchor');
        if (reportBtn) {
            reportBtn.title = I18N[resolved].report_tooltip;
            reportBtn.setAttribute('aria-label', I18N[resolved].report_tooltip);
        }
    }
}

function on(id, event, handler) {
    const el = document.getElementById(id);
    if (el) el.addEventListener(event, handler);
}

function bindUIEvents() {
    on('btnDismissArCompat', 'click', () => {
        state.arNoticeDismissed = true;
        document.getElementById('arCompatBanner')?.classList.add('hidden');
    });

    on('btnWakeCamera', 'click', async () => {
        await requestIOSGyroPermissionIfNeeded();
        const ok = await startCameraStream(true);
        if (!ok) {
            showStatus(I18N[state.lang].status_camera_denied);
        }
    });

    on('glbInput', 'change', (e) => {
        if (e.target.files?.[0]) {
            handleGlbSelection(e.target.files[0]);
            e.target.value = '';
        }
    });

    on('btnCancelAdjust', 'click', () => {
        if (state.mode === 'placing_new') {
            state.pendingFile = null;
            state.localDraftAnchor = null;
            state.isCreatorPreview = false;
            if (state.pendingBlobUrl) {
                URL.revokeObjectURL(state.pendingBlobUrl);
                state.pendingBlobUrl = null;
            }
            clearPivotModels();
        }
        exitAdjustmentMode();
    });

    on('btnConfirmPlace', 'click', async () => {
        if (state.xrSupported && !state.xrActive && !state.userDisabledXr) {
            await enterWebXRSession(true);
        }
        await requestIOSGyroPermissionIfNeeded();
        lockSupportAndEnterWalkMode(true);
    });

    on('btnCardAnchor', 'click', async () => {
        if (state.xrSupported && !state.xrActive && !state.userDisabledXr) {
            await enterWebXRSession(true);
        }
        await requestIOSGyroPermissionIfNeeded();
        lockSupportAndEnterWalkMode(true);
    });

    document.querySelectorAll('.cat-option').forEach((opt) => {
        opt.addEventListener('click', () => {
            document.querySelectorAll('.cat-option').forEach((o) => o.classList.remove('selected'));
            opt.classList.add('selected');
            state.selectedCategory = opt.dataset.cat;
            document.getElementById('commercialDurationBox')
                ?.classList.toggle('hidden', state.selectedCategory !== 'comercial');

            // Si elige Memoria, restituimos escala 1:1 para preservar rigor patrimonial
            if (state.selectedCategory === 'memoria' && state.pose.scale !== 1.0) {
                state.pose.scale = 1.0;
                state.scaleModifiedByUser = false;
                syncPivotFromTopographicPose();
                updateScaleBadgeUI();
            }

            if (state.localDraftAnchor) {
                state.localDraftAnchor.categoria = state.selectedCategory;
                populateAnchorCardUI(state.localDraftAnchor, true);
            }

            updateDimensionCategory(state.selectedCategory);

            if (currentModelWrapper) {
                applyTranslucentSoulStyle(currentModelWrapper, state.selectedCategory, 1.0, false);
            }
        });
    });

    document.querySelectorAll('.dur-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.dur-btn').forEach((b) => b.classList.remove('selected'));
            btn.classList.add('selected');
            state.commercialDays = Number(btn.dataset.days);
        });
    });

    on('btnPublishAnchor', 'click', publishAnchorToCloud);
    on('btnCloseClassify', 'click', () => {
        document.getElementById('classifyModal')?.classList.add('hidden');
    });

    on('btnCloseAnchor', 'click', () => {
        state.activeAnchor = null;
        state.localDraftAnchor = null;
        state.pendingFile = null;
        state.isCreatorPreview = false;
        state.needsRelocalization = false;
        state.snapToNextDetectedFloor = false;
        state.scaleModifiedByUser = false;
        state.convertedFromMemoriaToMaquette = false;
        closeRatingPickerDrawer();
        closeReportPickerDrawer();
        if (state.pendingBlobUrl) {
            URL.revokeObjectURL(state.pendingBlobUrl);
            state.pendingBlobUrl = null;
        }
        state.mode = 'idle';
        state.supportLocked = false;
        state.floorAimLocked = false;
        state.worldOriginGps = null;
        state.userLocalOffset = { east: 0, north: 0, up: 0 };
        state.manualWalkOffset = { east: 0, north: 0, up: 0 };
        syncHeaderLayoutState();
        document.getElementById('anchorCard')?.classList.add('hidden');
        document.getElementById('supportReticleBadge')?.classList.add('hidden');
        clearPivotModels();
    });

    on('btnVisitorAdjust', 'click', async () => {
        if (state.xrSupported && !state.xrActive && !state.userDisabledXr) {
            await enterWebXRSession(true);
        }
        await requestIOSGyroPermissionIfNeeded();
        enterAdjustmentMode('placing_support');
        showStatus(I18N[state.lang].status_place_support);
    });

    on('btnToggleSolidity', 'click', () => {
        state.solidDepthMode = !state.solidDepthMode;
        const btn = document.getElementById('btnToggleSolidity');
        btn?.classList.toggle('chip-btn-active', state.solidDepthMode);

        const targetAnchor = state.activeAnchor || state.localDraftAnchor;
        const preserveExt = isExternalByosAnchor(state.activeAnchor);

        if (currentModelWrapper && targetAnchor) {
            applyTranslucentSoulStyle(
                currentModelWrapper,
                targetAnchor.categoria || 'vision',
                state.activeAnchor || 1.0,
                preserveExt
            );
        }

        if (preserveExt) {
            showStatus(state.solidDepthMode ? I18N[state.lang].status_solid_off : I18N[state.lang].status_real_textures);
        } else {
            showStatus(state.solidDepthMode ? I18N[state.lang].status_solid_on : I18N[state.lang].status_solid_off);
        }
    });

    on('btnReportAnchor', 'click', toggleReportPickerDrawer);
    on('btnCloseReportDrawer', 'click', closeReportPickerDrawer);

    document.querySelectorAll('#reportReasonsList .report-reason-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const reason = btn.dataset.reason || 'historical_accuracy';
            await handleAnchorReportSelection(reason);
        });
    });

    on('btnShareAnchor', 'click', async () => {
        if (state.activeAnchor) {
            await shareScaledOrOriginalAnchor(state.activeAnchor);
        } else if (state.pendingFile) {
            document.getElementById('classifyModal')?.classList.remove('hidden');
        }
    });

    on('btnTriggerRate', 'click', () => {
        if (!state.activeAnchor || state.isCreatorPreview) return;
        closeReportPickerDrawer();
        const drawer = document.getElementById('ratingPickerDrawer');
        drawer?.classList.toggle('hidden');
    });

    document.querySelectorAll('#ratingPickerStars .picker-star-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const score = Number(btn.dataset.star);
            await submitAnchorRating(score);
        });
    });

    on('btnExplore', 'click', openNearbyRadar);
    on('btnRetryGps', 'click', () => {
        startGpsWatch();
        openNearbyRadar();
    });
    on('btnCloseRadar', 'click', () => {
        document.getElementById('radarModal')?.classList.add('hidden');
    });

    on('btnInfo', 'click', async () => {
        await requestIOSGyroPermissionIfNeeded();
        document.getElementById('infoModal')?.classList.remove('hidden');
    });
    on('btnCloseInfo', 'click', () => {
        document.getElementById('infoModal')?.classList.add('hidden');
    });

    on('btnCopyEmail', 'click', () => {
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(CONTACT_EMAIL).then(() => {
                showStatus(I18N[state.lang].status_email_copied);
            }).catch(() => {});
        }
    });

    ['classifyModal', 'radarModal', 'infoModal'].forEach((modalId) => {
        const backdrop = document.getElementById(modalId);
        if (backdrop) {
            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) backdrop.classList.add('hidden');
            });
        }
    });

    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            ['classifyModal', 'radarModal', 'infoModal'].forEach((id) => {
                document.getElementById(id)?.classList.add('hidden');
            });
            closeRatingPickerDrawer();
            closeReportPickerDrawer();
        }
    });

    on('langEs', 'click', () => applyLanguage('es', true));
    on('langEn', 'click', () => applyLanguage('en', true));
}

async function waitBrieflyForGps(timeoutMs = 1800) {
    if (state.gps.ready) return;
    const start = Date.now();
    while (!state.gps.ready && Date.now() - start < timeoutMs) {
        await new Promise((r) => setTimeout(r, 150));
    }
}

async function checkDirectLinkParam() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id || !supabaseClient) return;

    const { data, error } = await supabaseClient
        .from('locus_anchors')
        .select('*')
        .eq('id', id)
        .single();

    if (error || !data) return;

    await waitBrieflyForGps(1800);
    const dist = (state.gps.ready && typeof data.lat === 'number' && typeof data.lng === 'number')
        ? haversineMeters(state.gps.lat, state.gps.lng, data.lat, data.lng)
        : null;

    await openAnchorInScene(data, dist, {
        requireSupportPlacement: true,
        showCardImmediately: false,
        isCreatorPreview: false
    });
}

window.addEventListener('DOMContentLoaded', async () => {
    applyLanguage(state.lang, false);
    initThree();
    initTactileGestures();
    bindUIEvents();
    await initCameraAndSensors();
    await checkDirectLinkParam();
});

/* ==========================================
   LANZADOR DE IAs POR PULSACIÓN LARGA EN (+)
   ========================================== */
const AI_PROVIDERS = [
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    badge: 'Próximamente',
    active: false,
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M12 2C12 7.52 16.48 12 22 12C16.48 12 12 16.48 12 22C12 16.48 7.52 12 2 12C7.52 12 12 7.52 12 2Z" fill="#60A5FA"/></svg>`
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    badge: 'Próximamente',
    active: false,
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#34D399" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M8.5 10.5L12 7l3.5 3.5M8.5 13.5L12 17l3.5-3.5"/></svg>`
  },
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/new',
    badge: 'MCP Listo',
    active: true,
    icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FBBF24" stroke-width="2"><path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9"/></svg>`
  }
];

function shuffleAiProviders(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function openAiLauncherModal() {
  const modal = document.getElementById('aiLauncherModal');
  const listEl = document.getElementById('aiLauncherList');
  const gpsBadge = document.getElementById('aiLauncherGpsBadge');
  if (!modal || !listEl) return;

  if (navigator.vibrate) navigator.vibrate(25);

  if (state?.gps?.ready && (state.gps.lat !== 0 || state.gps.lng !== 0)) {
    const coords = `${state.gps.lat.toFixed(5)}, ${state.gps.lng.toFixed(5)}`;
    navigator.clipboard?.writeText(coords).catch(() => {});
    if (gpsBadge) gpsBadge.textContent = `GPS listo · ${coords}`;
  } else if (gpsBadge) {
    gpsBadge.textContent = 'Sin GPS · Objeto portátil';
  }

  listEl.innerHTML = '';
  shuffleAiProviders(AI_PROVIDERS).forEach((ai) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ai-provider-btn';
    btn.innerHTML = `
      <span class="ai-provider-left">${ai.icon}<span class="notranslate" translate="no">${ai.name}</span></span>
      <span class="ai-provider-badge ${ai.active ? 'is-active' : ''}">${ai.badge}</span>
    `;
    btn.addEventListener('click', () => {
      window.open(ai.url, '_blank', 'noopener,noreferrer');
      modal.classList.add('hidden');
    });
    listEl.appendChild(btn);
  });

  modal.classList.remove('hidden');
}

(function setupAddVolumeLongPress() {
  const btnAdd = document.getElementById('btnAddVolume');
  const glbInput = document.getElementById('glbInput');
  const modal = document.getElementById('aiLauncherModal');
  const btnClose = document.getElementById('btnCloseAiLauncher');
  if (!btnAdd || !modal) return;

  let timer = null;
  let didLongPress = false;

  const start = () => {
    didLongPress = false;
    timer = setTimeout(() => {
      didLongPress = true;
      openAiLauncherModal();
    }, 450);
  };

  const cancel = () => clearTimeout(timer);

  btnAdd.addEventListener('pointerdown', start);
  btnAdd.addEventListener('pointerup', cancel);
  btnAdd.addEventListener('pointerleave', cancel);
  btnAdd.addEventListener('pointercancel', cancel);
  btnAdd.addEventListener('contextmenu', (e) => e.preventDefault());

  btnAdd.addEventListener('click', (e) => {
    if (didLongPress) {
      e.preventDefault();
      e.stopImmediatePropagation();
      didLongPress = false;
    }
  }, true);

  glbInput?.addEventListener('click', (e) => {
    if (didLongPress) {
      e.preventDefault();
      didLongPress = false;
    }
  }, true);

  btnClose?.addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
})();