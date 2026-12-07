/**
 * Locusphere.org — Módulo independiente de Implantación en Planta (Mapa GPS 1:1 + Modo Estudio PC)
 * Archivo: map-plan.js (v=45)
 */

export function isDesktopStudioDevice() {
    const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const coarseOnly = window.matchMedia && window.matchMedia('(pointer: coarse)').matches && !finePointer;
    return Boolean(finePointer && !coarseOnly && window.innerWidth >= 768);
}

export function initMapPlanModule(deps) {
    const {
        THREE,
        state,
        SOUL_PALETTE,
        getCurrentModelWrapper,
        getAnchorPivot,
        getCamera,
        getRenderer,
        syncPivotFromTopographicPose,
        handleGlbSelection,
        lockSupportAndEnterWalkMode,
        showStatus,
        updateScaleBadgeUI
    } = deps;

    const DEFAULT_FALLBACK_LAT = 37.17730; // Granada / Alhambra (referencia neutral)
    const DEFAULT_FALLBACK_LNG = -3.59860;

    const mapPlanState = {
        isOpen: false,
        map: null,
        baseLayer: 'satellite',
        orthoRenderer: null,
        orthoScene: null,
        orthoCamera: null,
        planRootGroup: null,
        planModelClone: null,
        geolocated: false,
        lat: 0,
        lng: 0,
        azimut: 0,
        touchTwoFingerAngle: null,
        pc3dPreview: false,
        pcOrbitDragging: false,
        pcOrbitLastX: 0,
        pcOrbitLastY: 0,
        pcOrbitYaw: 0.65,
        pcOrbitPitch: 0.52,
        pcOrbitDist: 6,
        tileLoadingTimer: null,
        isLoadingTiles: false
    };

    function getModelHorizontalSpanMeters() {
        const currentModelWrapper = getCurrentModelWrapper();
        if (!currentModelWrapper) return 0;
        const box = new THREE.Box3().setFromObject(currentModelWrapper);
        if (box.isEmpty()) return 0;
        const size = new THREE.Vector3();
        box.getSize(size);
        // Diámetro envolvente horizontal para que al rotar 360° nunca se salga de 1/3 del lado menor
        return Math.max(1.5, Math.hypot(size.x, size.z));
    }

    function computeIdealPlanZoom(lat) {
        const latRad = ((lat || DEFAULT_FALLBACK_LAT) * Math.PI) / 180;
        const spanMeters = getModelHorizontalSpanMeters();

        // Si aún no hay modelo cargado, abrir a escala de manzana urbana nítida (~260 m de ancho)
        if (!spanMeters) {
            const targetWorldWidth = 260;
            const metersPerPx = targetWorldWidth / Math.max(360, window.innerWidth);
            const overviewZoom = Math.log2((156543.03392 * Math.cos(latRad)) / metersPerPx);
            return Math.max(15.5, Math.min(18.0, overviewZoom));
        }

        const minViewportPx = Math.max(280, Math.min(window.innerWidth, window.innerHeight));
        const targetScreenPx = minViewportPx / 3;
        // Mínimo 45 m de ventana visible para absorber el margen GPS inicial
        const effectiveSpanMeters = Math.max(spanMeters, 45 / 3);
        const metersPerPx = effectiveSpanMeters / targetScreenPx;
        const zoom = Math.log2((156543.03392 * Math.cos(latRad)) / metersPerPx);
        return Math.max(3, Math.min(19.5, zoom));
    }

    function createMapLibreStyle(layerType) {
        if (layerType === 'osm') {
            return {
                version: 8,
                sources: {
                    osm: {
                        type: 'raster',
                        tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
                        tileSize: 256,
                        minzoom: 0,
                        maxzoom: 19,
                        attribution: '© OpenStreetMap'
                    }
                },
                layers: [
                    {
                        id: 'osm-bg',
                        type: 'background',
                        paint: { 'background-color': '#E8ECEF' }
                    },
                    {
                        id: 'osm-layer',
                        type: 'raster',
                        source: 'osm',
                        paint: { 'raster-fade-duration': 180 }
                    }
                ]
            };
        }
        return {
            version: 8,
            sources: {
                esri: {
                    type: 'raster',
                    tiles: [
                        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
                    ],
                    tileSize: 256,
                    minzoom: 0,
                    maxzoom: 19,
                    attribution: '© Esri World Imagery'
                }
            },
            layers: [
                {
                    id: 'esri-bg',
                    type: 'background',
                    paint: { 'background-color': '#18222C' }
                },
                {
                    id: 'esri-sat-layer',
                    type: 'raster',
                    source: 'esri',
                    paint: { 'raster-fade-duration': 180 }
                }
            ]
        };
    }

    function setMapLoadingIndicator(loading) {
        if (loading) {
            if (mapPlanState.isLoadingTiles) return;
            clearTimeout(mapPlanState.tileLoadingTimer);
            mapPlanState.tileLoadingTimer = setTimeout(() => {
                if (mapPlanState.isOpen && mapPlanState.map && !mapPlanState.map.areTilesLoaded()) {
                    mapPlanState.isLoadingTiles = true;
                    showStatus('Cargando cartografía...', 4000);
                }
            }, 450);
        } else {
            clearTimeout(mapPlanState.tileLoadingTimer);
            mapPlanState.isLoadingTiles = false;
        }
    }

    function ensureOrthoPlanRenderer() {
        const canvas = document.getElementById('planOrthoCanvas');
        if (!canvas) return;
        if (!mapPlanState.orthoRenderer) {
            mapPlanState.orthoRenderer = new THREE.WebGLRenderer({
                canvas,
                alpha: true,
                antialias: true
            });
            mapPlanState.orthoRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
            mapPlanState.orthoRenderer.outputColorSpace = THREE.SRGBColorSpace;

            mapPlanState.orthoScene = new THREE.Scene();
            const ambient = new THREE.AmbientLight(0xffffff, 1.35);
            const dir = new THREE.DirectionalLight(0xffffff, 0.85);
            dir.position.set(10, 40, 15);
            mapPlanState.orthoScene.add(ambient, dir);

            mapPlanState.orthoCamera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 2000);
            mapPlanState.orthoCamera.position.set(0, 500, 0);
            mapPlanState.orthoCamera.up.set(0, 0, -1); // Norte arriba
            mapPlanState.orthoCamera.lookAt(0, 0, 0);

            mapPlanState.planRootGroup = new THREE.Group();
            mapPlanState.orthoScene.add(mapPlanState.planRootGroup);
        }
        mapPlanState.orthoRenderer.setSize(window.innerWidth, window.innerHeight, false);
    }

    function rebuildPlanCloneMesh() {
        ensureOrthoPlanRenderer();
        if (!mapPlanState.planRootGroup) return;

        while (mapPlanState.planRootGroup.children.length > 0) {
            const child = mapPlanState.planRootGroup.children[0];
            mapPlanState.planRootGroup.remove(child);
        }
        mapPlanState.planModelClone = null;

        const currentModelWrapper = getCurrentModelWrapper();
        if (!currentModelWrapper) return;

        const palette = SOUL_PALETTE[state.selectedCategory] || SOUL_PALETTE.vision;
        const clone = currentModelWrapper.clone(true);
        clone.position.set(0, 0, 0);
        clone.rotation.set(0, 0, 0);

        clone.traverse((node) => {
            if (!node.isMesh) return;
            const prevMats = Array.isArray(node.material) ? node.material : [node.material];
            const newMats = prevMats.map((m) => {
                const mat = m ? m.clone() : new THREE.MeshStandardMaterial();
                mat.color = new THREE.Color(palette.hex);
                mat.transparent = true;
                mat.opacity = 0.30; // Efecto papel cebolla translúcido
                mat.depthWrite = false;
                mat.side = THREE.DoubleSide;
                return mat;
            });
            node.material = Array.isArray(node.material) ? newMats : newMats[0];

            // Aristas nítidas en planta 1:1
            try {
                const edgesGeom = new THREE.EdgesGeometry(node.geometry, 28);
                const edgesMat = new THREE.LineBasicMaterial({
                    color: 0xffffff,
                    transparent: true,
                    opacity: 0.72
                });
                const edges = new THREE.LineSegments(edgesGeom, edgesMat);
                node.add(edges);
            } catch (_) {}
        });

        const box = new THREE.Box3().setFromObject(clone);
        const size = new THREE.Vector3();
        box.getSize(size);
        const radius = Math.max(1.2, Math.hypot(size.x, size.z) * 0.56);

        // Doble anillo de anclaje topográfico
        const outerRing = new THREE.Mesh(
            new THREE.RingGeometry(radius * 0.985, radius * 1.015, 72),
            new THREE.MeshBasicMaterial({
                color: palette.hex,
                transparent: true,
                opacity: 0.88,
                side: THREE.DoubleSide
            })
        );
        outerRing.rotation.x = -Math.PI / 2;
        outerRing.position.y = 0.02;

        const innerRing = new THREE.Mesh(
            new THREE.RingGeometry(radius * 0.905, radius * 0.922, 72),
            new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0.55,
                side: THREE.DoubleSide
            })
        );
        innerRing.rotation.x = -Math.PI / 2;
        innerRing.position.y = 0.02;

        // Cruceta central + indicador frontal (Azimut 0°)
        const crossArm = Math.min(radius * 0.24, 3.5);
        const crossMat = new THREE.LineBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.88
        });
        const crossPts = [
            new THREE.Vector3(-crossArm, 0.04, 0),
            new THREE.Vector3(crossArm, 0.04, 0),
            new THREE.Vector3(0, 0.04, -crossArm),
            new THREE.Vector3(0, 0.04, crossArm)
        ];
        const crossGeom = new THREE.BufferGeometry().setFromPoints(crossPts);
        const crossLines = new THREE.LineSegments(crossGeom, crossMat);

        // Flecha de orientación (fachada / Norte del modelo)
        const arrowPts = [
            new THREE.Vector3(0, 0.05, -radius * 0.92),
            new THREE.Vector3(0, 0.05, -radius * 1.16),
            new THREE.Vector3(-radius * 0.07, 0.05, -radius * 1.06),
            new THREE.Vector3(0, 0.05, -radius * 1.16),
            new THREE.Vector3(radius * 0.07, 0.05, -radius * 1.06),
            new THREE.Vector3(0, 0.05, -radius * 1.16)
        ];
        const arrowGeom = new THREE.BufferGeometry().setFromPoints(arrowPts);
        const arrowLines = new THREE.LineSegments(
            arrowGeom,
            new THREE.LineBasicMaterial({ color: palette.hex, transparent: true, opacity: 0.95 })
        );

        mapPlanState.planModelClone = clone;
        mapPlanState.planRootGroup.add(clone, outerRing, innerRing, crossLines, arrowLines);
        syncOrthoPlanScene();
    }

    function syncOrthoPlanScene() {
        if (!mapPlanState.isOpen || !mapPlanState.map || !mapPlanState.orthoRenderer) return;
        const center = mapPlanState.map.getCenter();
        const zoom = mapPlanState.map.getZoom();

        mapPlanState.lat = center.lat;
        mapPlanState.lng = center.lng;

        const w = window.innerWidth;
        const h = window.innerHeight;
        const latRad = (center.lat * Math.PI) / 180;
        const metersPerPixel = (156543.03392 * Math.cos(latRad)) / Math.pow(2, zoom);

        const halfWidthMeters = (w * metersPerPixel) / 2;
        const halfHeightMeters = (h * metersPerPixel) / 2;

        mapPlanState.orthoCamera.left = -halfWidthMeters;
        mapPlanState.orthoCamera.right = halfWidthMeters;
        mapPlanState.orthoCamera.top = halfHeightMeters;
        mapPlanState.orthoCamera.bottom = -halfHeightMeters;
        mapPlanState.orthoCamera.updateProjectionMatrix();

        if (mapPlanState.planRootGroup) {
            // Azimut horario desde el Norte -> rotación Y negativa en Three.js
            mapPlanState.planRootGroup.rotation.y = -(mapPlanState.azimut * Math.PI) / 180;
        }

        mapPlanState.orthoRenderer.render(mapPlanState.orthoScene, mapPlanState.orthoCamera);

        const coordsEl = document.getElementById('mapCoordsText');
        const azimutEl = document.getElementById('mapAzimutText');
        const scaleEl = document.getElementById('mapScaleRatioText');
        if (coordsEl) coordsEl.textContent = `${center.lat.toFixed(5)}, ${center.lng.toFixed(5)}`;
        if (azimutEl) azimutEl.textContent = `${Math.round(mapPlanState.azimut)}°`;
        if (scaleEl) scaleEl.textContent = `1:1 · ${Math.round(w * metersPerPixel)} m ancho`;
    }

    function setMapAzimuth(deg) {
        const normalized = ((Math.round(deg) % 360) + 360) % 360;
        mapPlanState.azimut = normalized;
        const slider = document.getElementById('mapAzimuthSlider');
        if (slider) slider.value = String(normalized);
        syncOrthoPlanScene();
    }

    function syncBadges() {
        const mapBtn = document.getElementById('btnOpenMapPlan');
        const mapDot = document.getElementById('mapBtnStatusDot');
        const pubGeoLabel = document.getElementById('publishGeoLabel');
        const anchorGeoBadge = document.getElementById('anchorGeoBadge');

        const activeAnchorHasCoords = Boolean(
            state.activeAnchor &&
            (Math.abs(Number(state.activeAnchor.lat) || 0) > 0.00001 ||
             Math.abs(Number(state.activeAnchor.lng) || 0) > 0.00001)
        );

        const hasCoords = mapPlanState.geolocated || activeAnchorHasCoords;
        const lat = mapPlanState.geolocated
            ? mapPlanState.lat
            : (activeAnchorHasCoords ? Number(state.activeAnchor.lat) : 0);
        const lng = mapPlanState.geolocated
            ? mapPlanState.lng
            : (activeAnchorHasCoords ? Number(state.activeAnchor.lng) : 0);
        const azimut = mapPlanState.geolocated
            ? mapPlanState.azimut
            : (activeAnchorHasCoords ? Math.round(Number(state.activeAnchor.azimut) || 0) : 0);

        if (mapBtn) mapBtn.classList.toggle('is-geolocated', hasCoords);
        if (mapDot) mapDot.classList.toggle('hidden', !hasCoords);

        if (pubGeoLabel) {
            pubGeoLabel.textContent = hasCoords
                ? `GPS fijado · ${lat.toFixed(5)}, ${lng.toFixed(5)} · ${azimut}°`
                : 'Objeto Nómada · Sin coordenadas fijas';
        }

        if (anchorGeoBadge) {
            anchorGeoBadge.textContent = hasCoords
                ? `${lat.toFixed(4)}, ${lng.toFixed(4)}`
                : 'Nómada';
        }
    }

    function togglePc3DPreview(forceState) {
        const currentModelWrapper = getCurrentModelWrapper();
        const anchorPivot = getAnchorPivot();
        const camera = getCamera();
        const overlay = document.getElementById('mapPlanOverlay');
        const next = typeof forceState === 'boolean' ? forceState : !mapPlanState.pc3dPreview;

        if (next && !currentModelWrapper) {
            showStatus('Carga o arrastra primero un archivo .glb');
            return;
        }

        mapPlanState.pc3dPreview = next;
        document.body.classList.toggle('pc-3d-preview', next);
        if (overlay) overlay.classList.toggle('is-pc-3d', next);

        const toggleBtn = document.getElementById('btnPcToggle3D');
        if (toggleBtn) {
            toggleBtn.textContent = next ? 'Planta 2D' : 'Vista 3D';
            toggleBtn.classList.toggle('active', next);
        }

        if (next && currentModelWrapper && anchorPivot && camera) {
            const box = new THREE.Box3().setFromObject(currentModelWrapper);
            const size = new THREE.Vector3();
            box.getSize(size);
            const span = Math.max(2, Math.hypot(size.x, size.z), size.y);
            mapPlanState.pcOrbitDist = span * 1.9;
            anchorPivot.position.set(0, 0, 0);
            anchorPivot.rotation.set(0, -(mapPlanState.azimut * Math.PI) / 180, 0);
            updatePc3DCameraOrbit();
            showStatus('Vista 3D · Arrastra para orbitar · Rueda para acercar');
        } else if (!next && mapPlanState.map) {
            mapPlanState.map.resize();
            syncOrthoPlanScene();
        }
    }

    function updatePc3DCameraOrbit() {
        const camera = getCamera();
        const currentModelWrapper = getCurrentModelWrapper();
        if (!camera || !currentModelWrapper) return;
        const box = new THREE.Box3().setFromObject(currentModelWrapper);
        const centerY = box.isEmpty() ? 1 : (box.max.y - box.min.y) * 0.42;
        const d = mapPlanState.pcOrbitDist;
        const yaw = mapPlanState.pcOrbitYaw;
        const pitch = mapPlanState.pcOrbitPitch;

        camera.position.set(
            Math.sin(yaw) * Math.cos(pitch) * d,
            centerY + Math.sin(pitch) * d,
            Math.cos(yaw) * Math.cos(pitch) * d
        );
        camera.lookAt(0, centerY, 0);
    }

    function open(options = {}) {
        const overlay = document.getElementById('mapPlanOverlay');
        if (!overlay) return;

        if (mapPlanState.pc3dPreview) {
            togglePc3DPreview(false);
        }

        overlay.classList.remove('hidden');
        document.body.classList.add('map-plan-open');
        if (isDesktopStudioDevice()) {
            document.body.classList.add('pc-studio-active');
        }
        mapPlanState.isOpen = true;

        const currentModelWrapper = getCurrentModelWrapper();
        const hasModel = Boolean(currentModelWrapper);

        const emptyHint = document.getElementById('pcEmptyDropHint');
        const bottomPanel = document.getElementById('mapPlanBottomPanel');
        const toggle3dBtn = document.getElementById('btnPcToggle3D');

        if (emptyHint) emptyHint.classList.toggle('hidden', hasModel);
        if (bottomPanel) bottomPanel.classList.toggle('hidden', !hasModel && Boolean(options.pcStudioStartup));
        if (toggle3dBtn) toggle3dBtn.classList.toggle('hidden', !hasModel);

        // Prioridad de apertura: 1) Coordenadas fijadas en mapa, 2) Coordenadas del ancla activa, 3) GPS actual, 4) Fallback
        let startLat = DEFAULT_FALLBACK_LAT;
        let startLng = DEFAULT_FALLBACK_LNG;
        let startAzimut = mapPlanState.azimut || 0;

        if (mapPlanState.geolocated && (mapPlanState.lat !== 0 || mapPlanState.lng !== 0)) {
            startLat = mapPlanState.lat;
            startLng = mapPlanState.lng;
        } else if (state.activeAnchor && (Math.abs(state.activeAnchor.lat) > 0.00001 || Math.abs(state.activeAnchor.lng) > 0.00001)) {
            startLat = Number(state.activeAnchor.lat);
            startLng = Number(state.activeAnchor.lng);
            startAzimut = Math.round(Number(state.activeAnchor.azimut) || 0);
        } else if (state.gps.ready && (state.gps.lat !== 0 || state.gps.lng !== 0)) {
            startLat = state.gps.lat;
            startLng = state.gps.lng;
        }

        const startZoom = computeIdealPlanZoom(startLat);

        if (!mapPlanState.map && window.maplibregl) {
            mapPlanState.map = new window.maplibregl.Map({
                container: 'mapLibreCanvas',
                style: createMapLibreStyle(mapPlanState.baseLayer),
                center: [startLng, startLat],
                zoom: startZoom,
                maxZoom: 21,
                pitch: 0,
                bearing: 0,
                dragRotate: false,
                pitchWithRotate: false,
                attributionControl: false
            });

            mapPlanState.map.on('move', syncOrthoPlanScene);
            mapPlanState.map.on('zoom', syncOrthoPlanScene);
            mapPlanState.map.on('resize', syncOrthoPlanScene);
            mapPlanState.map.on('dataloading', () => setMapLoadingIndicator(true));
            mapPlanState.map.on('idle', () => setMapLoadingIndicator(false));
            mapPlanState.map.on('error', () => setMapLoadingIndicator(false));
        } else if (mapPlanState.map) {
            mapPlanState.map.resize();
            mapPlanState.map.jumpTo({
                center: [startLng, startLat],
                zoom: startZoom,
                bearing: 0,
                pitch: 0
            });
        }

        setMapAzimuth(startAzimut);
        rebuildPlanCloneMesh();
    }

    function close() {
        const overlay = document.getElementById('mapPlanOverlay');
        if (!overlay) return;
        setMapLoadingIndicator(false);
        if (mapPlanState.pc3dPreview) {
            togglePc3DPreview(false);
        }
        overlay.classList.add('hidden');
        document.body.classList.remove('map-plan-open');
        mapPlanState.isOpen = false;
    }

    async function handlePcSearchSubmit(e) {
        e.preventDefault();
        const input = document.getElementById('pcMapSearchInput');
        if (!input || !mapPlanState.map) return;
        const query = input.value.trim();
        if (!query) return;

        // 1. Detectar si el usuario pegó coordenadas directas: "37.1773, -3.5986"
        const coordMatch = query.match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/);
        if (coordMatch) {
            const lat = parseFloat(coordMatch[1]);
            const lng = parseFloat(coordMatch[2]);
            if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
                mapPlanState.map.flyTo({
                    center: [lng, lat],
                    zoom: computeIdealPlanZoom(lat),
                    essential: true
                });
                return;
            }
        }

        // 2. Geocodificación gratuita vía Nominatim (OpenStreetMap)
        showStatus('Buscando ubicación...');
        try {
            const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
            const res = await fetch(url, { headers: { 'Accept-Language': 'es,en' } });
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
                const lat = parseFloat(data[0].lat);
                const lng = parseFloat(data[0].lon);
                mapPlanState.map.flyTo({
                    center: [lng, lat],
                    zoom: computeIdealPlanZoom(lat),
                    essential: true
                });
                showStatus(data[0].display_name.split(',').slice(0, 2).join(','));
            } else {
                showStatus('Ubicación no encontrada');
            }
        } catch (_) {
            showStatus('Error de conexión al buscar lugar');
        }
    }

    function bindEvents() {
        document.getElementById('btnOpenMapPlan')?.addEventListener('click', () => open());
        document.getElementById('btnClassifyOpenMap')?.addEventListener('click', () => {
            document.getElementById('classifyModal')?.classList.add('hidden');
            open();
        });

        // Regla de rigor histórico para Memoria: requiere ubicación fijada en el mapa
        document.querySelectorAll('#categorySelector .cat-option').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                if (btn.dataset.cat !== 'memoria') return;
                const activeAnchorHasCoords = Boolean(
                    state.activeAnchor &&
                    (Math.abs(Number(state.activeAnchor.lat) || 0) > 0.00001 ||
                     Math.abs(Number(state.activeAnchor.lng) || 0) > 0.00001)
                );
                if (!mapPlanState.geolocated && !activeAnchorHasCoords) {
                    e.stopImmediatePropagation();
                    document.getElementById('classifyModal')?.classList.add('hidden');
                    showStatus('Memoria requiere ubicación real · Sitúa el edificio en el Mapa GPS');
                    open();
                }
            }, true);
        });

        document.getElementById('btnMapLayerSat')?.addEventListener('click', () => {
            if (!mapPlanState.map || mapPlanState.baseLayer === 'satellite') return;
            mapPlanState.baseLayer = 'satellite';
            setMapLoadingIndicator(true);
            mapPlanState.map.setStyle(createMapLibreStyle('satellite'));
            document.getElementById('btnMapLayerSat')?.classList.add('active');
            document.getElementById('btnMapLayerOsm')?.classList.remove('active');
        });

        document.getElementById('btnMapLayerOsm')?.addEventListener('click', () => {
            if (!mapPlanState.map || mapPlanState.baseLayer === 'osm') return;
            mapPlanState.baseLayer = 'osm';
            setMapLoadingIndicator(true);
            mapPlanState.map.setStyle(createMapLibreStyle('osm'));
            document.getElementById('btnMapLayerOsm')?.classList.add('active');
            document.getElementById('btnMapLayerSat')?.classList.remove('active');
        });

        document.getElementById('btnMapRecenterGps')?.addEventListener('click', () => {
            if (!mapPlanState.map) return;
            if (state.gps.ready && (state.gps.lat !== 0 || state.gps.lng !== 0)) {
                mapPlanState.map.flyTo({
                    center: [state.gps.lng, state.gps.lat],
                    zoom: computeIdealPlanZoom(state.gps.lat),
                    essential: true
                });
            } else {
                showStatus('GPS aún localizando señal...');
            }
        });

        document.getElementById('btnPcToggle3D')?.addEventListener('click', () => togglePc3DPreview());
        document.getElementById('pcMapSearchForm')?.addEventListener('submit', handlePcSearchSubmit);

        // Deslizador y pasos de 1° para azimut
        document.getElementById('mapAzimuthSlider')?.addEventListener('input', (e) => {
            setMapAzimuth(Number(e.target.value));
        });
        document.getElementById('btnAzimuthMinus')?.addEventListener('click', () => {
            setMapAzimuth(mapPlanState.azimut - 1);
        });
        document.getElementById('btnAzimuthPlus')?.addEventListener('click', () => {
            setMapAzimuth(mapPlanState.azimut + 1);
        });

        // Confirmar ubicación geográfica (Verdad Geográfica 1:1)
        document.getElementById('btnMapConfirmLocation')?.addEventListener('click', () => {
            if (!mapPlanState.map) return;
            const center = mapPlanState.map.getCenter();
            mapPlanState.geolocated = true;
            mapPlanState.lat = Number(center.lat.toFixed(6));
            mapPlanState.lng = Number(center.lng.toFixed(6));
            state.plannedGeo = {
                lat: mapPlanState.lat,
                lng: mapPlanState.lng,
                azimut: mapPlanState.azimut
            };

            if (state.activeAnchor) {
                state.activeAnchor.lat = mapPlanState.lat;
                state.activeAnchor.lng = mapPlanState.lng;
                state.activeAnchor.azimut = mapPlanState.azimut;
            }

            syncBadges();
            updateScaleBadgeUI();
            close();

            if (isDesktopStudioDevice()) {
                lockSupportAndEnterWalkMode();
            } else {
                syncPivotFromTopographicPose();
            }
            showStatus(`Ubicación fijada · ${mapPlanState.lat.toFixed(5)}, ${mapPlanState.lng.toFixed(5)}`);
        });

        // Convertir a Objeto Nómada (sin coordenadas fijas)
        document.getElementById('btnMapSetNomadic')?.addEventListener('click', () => {
            mapPlanState.geolocated = false;
            mapPlanState.lat = 0;
            mapPlanState.lng = 0;
            state.plannedGeo = null;

            if (state.activeAnchor) {
                state.activeAnchor.lat = 0;
                state.activeAnchor.lng = 0;
            }

            syncBadges();
            close();
            if (isDesktopStudioDevice()) {
                lockSupportAndEnterWalkMode();
            }
            showStatus('Modo Nómada · Sin coordenadas fijas');
        });

        // Volver sin perder cambios previos
        document.getElementById('btnMapCloseCancel')?.addEventListener('click', () => {
            close();
            if (isDesktopStudioDevice() && getCurrentModelWrapper() && state.mode === 'adjust') {
                lockSupportAndEnterWalkMode();
            }
        });

        // Gesto táctil de rotación con 2 dedos sobre el mapa
        const mapEl = document.getElementById('mapLibreCanvas');
        if (mapEl) {
            mapEl.addEventListener('touchstart', (e) => {
                if (e.touches.length === 2) {
                    const dx = e.touches[1].clientX - e.touches[0].clientX;
                    const dy = e.touches[1].clientY - e.touches[0].clientY;
                    mapPlanState.touchTwoFingerAngle = Math.atan2(dy, dx);
                }
            }, { passive: true });

            mapEl.addEventListener('touchmove', (e) => {
                if (e.touches.length === 2 && mapPlanState.touchTwoFingerAngle !== null) {
                    const dx = e.touches[1].clientX - e.touches[0].clientX;
                    const dy = e.touches[1].clientY - e.touches[0].clientY;
                    const angle = Math.atan2(dy, dx);
                    const deltaDeg = ((angle - mapPlanState.touchTwoFingerAngle) * 180) / Math.PI;
                    mapPlanState.touchTwoFingerAngle = angle;
                    setMapAzimuth(mapPlanState.azimut + deltaDeg);
                }
            }, { passive: true });

            mapEl.addEventListener('touchend', () => {
                mapPlanState.touchTwoFingerAngle = null;
            }, { passive: true });
        }

        // Arrastrar y soltar .glb en PC Estudio
        window.addEventListener('dragover', (e) => {
            if (!isDesktopStudioDevice()) return;
            e.preventDefault();
            document.body.classList.add('pc-drag-over');
        });

        window.addEventListener('dragleave', (e) => {
            if (!e.relatedTarget) {
                document.body.classList.remove('pc-drag-over');
            }
        });

        window.addEventListener('drop', (e) => {
            if (!isDesktopStudioDevice()) return;
            e.preventDefault();
            document.body.classList.remove('pc-drag-over');
            const file = e.dataTransfer?.files?.[0];
            if (file && file.name.toLowerCase().endsWith('.glb')) {
                handleGlbSelection(file);
            } else if (file) {
                showStatus('Formato no válido · Usa un archivo .glb');
            }
        });

        // Órbita con ratón cuando se está en Vista 3D en PC
        const canvasContainer = document.getElementById('canvas-container');
        if (canvasContainer) {
            canvasContainer.addEventListener('mousedown', (e) => {
                if (!mapPlanState.pc3dPreview) return;
                mapPlanState.pcOrbitDragging = true;
                mapPlanState.pcOrbitLastX = e.clientX;
                mapPlanState.pcOrbitLastY = e.clientY;
            });

            window.addEventListener('mousemove', (e) => {
                if (!mapPlanState.pcOrbitDragging || !mapPlanState.pc3dPreview) return;
                const dx = e.clientX - mapPlanState.pcOrbitLastX;
                const dy = e.clientY - mapPlanState.pcOrbitLastY;
                mapPlanState.pcOrbitLastX = e.clientX;
                mapPlanState.pcOrbitLastY = e.clientY;
                mapPlanState.pcOrbitYaw -= dx * 0.008;
                mapPlanState.pcOrbitPitch = Math.max(0.08, Math.min(1.42, mapPlanState.pcOrbitPitch + dy * 0.008));
                updatePc3DCameraOrbit();
            });

            window.addEventListener('mouseup', () => {
                mapPlanState.pcOrbitDragging = false;
            });

            canvasContainer.addEventListener('wheel', (e) => {
                if (!mapPlanState.pc3dPreview) return;
                e.preventDefault();
                mapPlanState.pcOrbitDist = Math.max(1.2, Math.min(250, mapPlanState.pcOrbitDist * (1 + e.deltaY * 0.001)));
                updatePc3DCameraOrbit();
            }, { passive: false });
        }

        window.addEventListener('resize', () => {
            if (mapPlanState.isOpen && mapPlanState.orthoRenderer) {
                mapPlanState.orthoRenderer.setSize(window.innerWidth, window.innerHeight, false);
                syncOrthoPlanScene();
            }
        });
    }

    bindEvents();

    const api = {
        open,
        close,
        isOpen: () => mapPlanState.isOpen,
        isGeolocated: () => mapPlanState.geolocated,
        getPlannedGeo: () => (
            mapPlanState.geolocated
                ? { lat: mapPlanState.lat, lng: mapPlanState.lng, azimut: mapPlanState.azimut }
                : null
        ),
        setFromAnchor(anchor) {
            const lat = Number(anchor?.lat) || 0;
            const lng = Number(anchor?.lng) || 0;
            const azimut = Math.round(Number(anchor?.azimut) || 0);
            if (Math.abs(lat) > 0.00001 || Math.abs(lng) > 0.00001) {
                mapPlanState.geolocated = true;
                mapPlanState.lat = lat;
                mapPlanState.lng = lng;
                mapPlanState.azimut = azimut;
                state.plannedGeo = { lat, lng, azimut };
            } else {
                mapPlanState.geolocated = false;
                mapPlanState.lat = 0;
                mapPlanState.lng = 0;
                mapPlanState.azimut = 0;
                state.plannedGeo = null;
            }
            syncBadges();
        },
        resetGeo() {
            mapPlanState.geolocated = false;
            mapPlanState.lat = 0;
            mapPlanState.lng = 0;
            mapPlanState.azimut = 0;
            state.plannedGeo = null;
            syncBadges();
        },
        rebuildPlanMesh: rebuildPlanCloneMesh,
        syncBadges
    };

    window.LocusphereMapPlan = api;
    return api;
}