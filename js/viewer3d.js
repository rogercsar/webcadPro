// Variáveis do Three.js
let scene, camera3D, renderer, controls, animationId, composer, ambientLight, planeHelper, stencilBackMat, stencilFrontMat, stencilCapMat, stencilCapMesh, sceneCap, isScanning = false, scanDirection = -1;
const WALL_H = 2.8; // Altura padrão da parede

// Define o plano de corte global (inicia no eixo Y, altura 0)
const globalPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);

// --- LOADER DE TEXTURA ---
const textureLoader = new THREE.TextureLoader();
const woodFloorTexture = textureLoader.load('./textures/wood_floor.jpg'); // Crie uma pasta 'textures' e adicione a imagem
woodFloorTexture.wrapS = THREE.RepeatWrapping;
woodFloorTexture.wrapT = THREE.RepeatWrapping;

const waterNormalMap = textureLoader.load('./textures/water_normal.jpg'); // Textura para ondulações da água
waterNormalMap.wrapS = THREE.RepeatWrapping;
waterNormalMap.wrapT = THREE.RepeatWrapping;
// --- MATERIAIS ---
const MAT = {
    whiteWall: new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.9 }),
    floorWood: new THREE.MeshStandardMaterial({ color: 0x8d6e63, roughness: 0.6 }),
    floorTile: new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.3 }),

    // Móveis e Detalhes
    ceramic: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.1 }),
    ceramicDark: new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.9 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.8 }),
    woodLight: new THREE.MeshStandardMaterial({ color: 0xdeb887, roughness: 0.7 }),
    fabricGrey: new THREE.MeshStandardMaterial({ color: 0x708090, roughness: 1.0 }),
    fabricDark: new THREE.MeshStandardMaterial({ color: 0x4a5a6a, roughness: 1.0 }), // Para almofadas
    mattress: new THREE.MeshStandardMaterial({ color: 0xfffff0, roughness: 0.9 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xaaaaaa, roughness: 0.1, metalness: 0.9 }),
    // --- MATERIAL DE ÁGUA APRIMORADO ---
    water: new THREE.MeshPhysicalMaterial({
        color: 0x55aaff,
        transmission: 1.0,
        roughness: 0.1,
        metalness: 0.0,
        transparent: true,
        normalMap: waterNormalMap, // Adiciona o efeito de ondulação
        normalScale: new THREE.Vector2(0.2, 0.2)
    }),
    // --- MATERIAL DE VIDRO APRIMORADO ---
    // Trocado para MeshPhysicalMaterial para um efeito de vidro mais realista.
    glass: new THREE.MeshPhysicalMaterial({
        color: 0xffffff,       // Cor base branca para reflexos nítidos
        metalness: 0.5,        // Aumenta o reflexo para parecer mais com vidro
        roughness: 0.1,        // Um pouco de rugosidade para um reflexo mais natural
        transmission: 0.9,     // 90% de transmissão de luz (translúcido)
        ior: 1.5,              // Índice de refração do vidro
        transparent: true,     // Habilita transparência
        depthWrite: false      // Importante para renderização correta de múltiplos objetos transparentes
    }),

    glassBlack: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.0, metalness: 0.5 }),
    blackPlastic: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.8 }),
    // NOVOS MATERIAIS PARA FIOS E TUBULAÇÕES
    wire: new THREE.MeshStandardMaterial({ color: 0xFFD700, roughness: 0.5, clippingPlanes: [globalPlane], clipShadows: true }), // Amarelo Dourado para fiação
    pipe: new THREE.MeshStandardMaterial({ color: 0x00BFFF, roughness: 0.5, clippingPlanes: [globalPlane], clipShadows: true }) // Azul para tubulação
};

/**
 * Retorna um ponto em uma curva Bezier quadrática.
 * Copiado de cad_main.js para uso no 3D.
 * @param {object} p0 - Ponto inicial.
 * @param {object} p1 - Ponto de controle.
 * @param {object} p2 - Ponto final.
 * @param {number} t - Parâmetro de 0 a 1.
 */
function getQuadraticBezierPoint(p0, p1, p2, t) { const x = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x; const y = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y; return { x, y }; }

/**
 * Exporta o modelo 3D atual da cena para o formato GLB (GLTF binário).
 * Requer a inclusão da biblioteca GLTFExporter.js.
 */
function export3DModel() {
    if (!scene) {
        showToast("Nenhum modelo 3D para exportar. Abra a visualização 3D primeiro.", false);
        return;
    }

    const exporter = new THREE.GLTFExporter();
    const options = {
        trs: false, // Exporta posição, rotação, escala
        onlyVisible: true, // Exporta apenas objetos visíveis
        binary: true, // Exporta como GLB (GLTF binário)
        maxTextureSize: 4096 // Tamanho máximo da textura para texturas incorporadas
    };

    exporter.parse(scene, function (result) {
        const blob = new Blob([result], { type: 'model/gltf-binary' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'webcad_model.glb'; // Nome do arquivo
        link.click();
        showToast("Modelo 3D exportado como GLB!", true);
    }, function (error) {
        console.error('Erro ao exportar GLTF:', error);
        showToast("Erro ao exportar modelo 3D.", false);
    }, options);
}

function open3D() {
    // Oculta o botão de logout principal para não sobrepor o modal 3D
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) logoutBtn.style.display = 'none';

    document.getElementById('modal-3d').style.display = 'block';
    setTimeout(initThreeJS, 50);
}

function close3D() {
    document.getElementById('modal-3d').style.display = 'none';
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) logoutBtn.style.display = 'flex'; // Restaura a visibilidade do botão
    if (renderer) {
        cancelAnimationFrame(animationId);
        renderer.dispose();
        document.getElementById('canvas-3d-container').innerHTML = '';
        renderer = null;
    }
}

function initThreeJS() {
    const container = document.getElementById('canvas-3d-container');
    if (!container) return;
    container.innerHTML = '';

    const width = window.innerWidth;
    const height = window.innerHeight;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x202020);

    // --- SKYBOX E ENVIRONMENT MAP ---
    // O mapa de ambiente é crucial para que materiais com 'transmission' (vidro) funcionem corretamente.
    const cubeTextureLoader = new THREE.CubeTextureLoader();
    cubeTextureLoader.setPath('https://cdn.jsdelivr.net/gh/mrdoob/three.js@r128/examples/textures/cube/pisa/');
    const cubeTexture = cubeTextureLoader.load([
        'px.png', 'nx.png', 'py.png', 'ny.png', 'pz.png', 'nz.png'
    ]);
    scene.environment = cubeTexture; // Aplica o mapa de ambiente para reflexos e refrações.

    camera3D = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera3D.position.set(-8, -15, 15);
    camera3D.up.set(0, 0, 1);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true, // Habilita o canal alfa para a transparência do canvas
        powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = false; // Inicialmente desativado

    // Configura o plano de corte nos materiais globais
    for (const key in MAT) {
        MAT[key].clippingPlanes = [globalPlane];
        MAT[key].clipShadows = true;
    }
    container.appendChild(renderer.domElement);

    ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
    dirLight.position.set(20, -30, 50);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    scene.add(dirLight);

    // Helper para visualizar o Plano de Corte
    // Tamanho 15 para cobrir boa parte da casa, cor amarela (0xffff00)
    planeHelper = new THREE.PlaneHelper(globalPlane, 15, 0xffff00);
    planeHelper.visible = false;
    scene.add(planeHelper);
    
    // --- CONFIGURAÇÃO DO STENCIL (PREENCHIMENTO DE CORTE) ---
    // Materiais invisíveis que apenas escrevem no Stencil Buffer
    stencilBackMat = new THREE.MeshBasicMaterial({
        depthWrite: false,
        depthTest: true,
        colorWrite: false,
        side: THREE.BackSide,
        clippingPlanes: [globalPlane],
        stencilWrite: true,
        stencilFunc: THREE.AlwaysStencilFunc,
        stencilFail: THREE.IncrementWrapStencilOp,
        stencilZFail: THREE.IncrementWrapStencilOp,
        stencilZPass: THREE.IncrementWrapStencilOp
    });

    stencilFrontMat = new THREE.MeshBasicMaterial({
        depthWrite: false,
        depthTest: true,
        colorWrite: false,
        side: THREE.FrontSide,
        clippingPlanes: [globalPlane],
        stencilWrite: true,
        stencilFunc: THREE.AlwaysStencilFunc,
        stencilFail: THREE.DecrementWrapStencilOp,
        stencilZFail: THREE.DecrementWrapStencilOp,
        stencilZPass: THREE.DecrementWrapStencilOp
    });

    // Material da "tampa" (o preenchimento sólido)
    stencilCapMat = new THREE.MeshBasicMaterial({
        color: 0xff0000, // Cor do preenchimento (Vermelho)
        stencilWrite: true,
        stencilRef: 0,
        stencilFunc: THREE.NotEqualStencilFunc, // Desenha apenas onde o stencil != 0
        side: THREE.DoubleSide,
        depthWrite: false
    });

    sceneCap = new THREE.Scene();
    stencilCapMesh = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), stencilCapMat);
    sceneCap.add(stencilCapMesh);

    // --- PÓS-PROCESSAMENTO ---
    // O composer é necessário para renderizar a cena com transparência corretamente.
    // É crucial criar um RenderTarget com o formato RGBA para que a transparência (alpha) funcione.
    const renderTarget = new THREE.WebGLRenderTarget(width, height, {
        format: THREE.RGBAFormat,
        stencilBuffer: true // Necessário para o efeito de corte sólido
    });
    composer = new THREE.EffectComposer(renderer, renderTarget);
    composer.setPixelRatio(window.devicePixelRatio);
    composer.setSize(width, height);
    const renderPass = new THREE.RenderPass(scene, camera3D);
    composer.addPass(renderPass);
    // Adicionar outros passes aqui se necessário (ex: Bloom, etc.)

    controls = new THREE.OrbitControls(camera3D, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.1;

    generate3DWorld();
    animate();
}

function generate3DWorld() {
    // 1. Chão
    const grid = new THREE.GridHelper(100, 100, 0x444444, 0x222222);
    grid.rotation.x = Math.PI / 2;
    scene.add(grid);

    // 2. Pisos
    if (typeof floors !== 'undefined') {
        floors.forEach(f => {
            if (!isLayerVisible(f.layerId || '0')) return; // Verifica visibilidade da camada
            const w = Math.abs(f.x2 - f.x1);
            const h = Math.abs(f.y2 - f.y1);
            const geo = new THREE.BoxGeometry(w, h, 0.1);

            // Aplica a textura de madeira
            woodFloorTexture.repeat.set(w / 2, h / 2); // Ajusta a repetição da textura ao tamanho do piso
            const mat = f.type === 'TILE' ? MAT.floorTile : new THREE.MeshStandardMaterial({ map: woodFloorTexture, roughness: 0.7 });
            mat.clippingPlanes = [globalPlane];
            mat.clipShadows = true;

            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.set((f.x1 + f.x2) / 2, (f.y1 + f.y2) / 2, -0.05);
            mesh.receiveShadow = true;
            mesh.castShadow = true; // Pisos também podem projetar sombra (ex: em objetos baixos)
            scene.add(mesh);
        });
    }

    // 2.5. Telhados (Roofs)
    if (typeof roofs !== 'undefined') {
        roofs.forEach(r => {
            if (!isLayerVisible(r.layerId || '0')) return;

            const x_min = Math.min(r.x1, r.x2);
            const y_min = Math.min(r.y1, r.y2);
            const x_max = Math.max(r.x1, r.x2);
            const y_max = Math.max(r.y1, r.y2);

            const width = x_max - x_min;
            const depth = y_max - y_min;

            const pitch = r.pitch || 30; // Default 30 degrees
            const roofHeight = (Math.min(width, depth) / 2) * Math.tan(pitch * Math.PI / 180);
            const wallHeight = WALL_H;

            const geometry = new THREE.BufferGeometry();
            let vertices;

            if (width > depth) { // Ridge along X axis
                vertices = new Float32Array([
                    // Base
                    x_min, y_min, wallHeight, // 0
                    x_max, y_min, wallHeight, // 1
                    x_max, y_max, wallHeight, // 2
                    x_min, y_max, wallHeight, // 3
                    // Ridge
                    x_min, (y_min + y_max) / 2, wallHeight + roofHeight, // 4
                    x_max, (y_min + y_max) / 2, wallHeight + roofHeight  // 5
                ]);
                geometry.setIndex([
                    // Faces
                    0, 3, 4, // Gable end 1
                    1, 5, 2, // Gable end 2
                    0, 1, 5, 0, 5, 4, // Roof plane 1
                    3, 2, 5, 3, 5, 4  // Roof plane 2
                ]);
            } else { // Ridge along Y axis
                vertices = new Float32Array([
                    // Base
                    x_min, y_min, wallHeight, // 0
                    x_max, y_min, wallHeight, // 1
                    x_max, y_max, wallHeight, // 2
                    x_min, y_max, wallHeight, // 3
                    // Ridge
                    (x_min + x_max) / 2, y_min, wallHeight + roofHeight, // 4
                    (x_min + x_max) / 2, y_max, wallHeight + roofHeight  // 5
                ]);
                geometry.setIndex([
                     // Faces
                    0, 1, 4, // Gable end 1
                    3, 5, 2, // Gable end 2
                    0, 3, 5, 0, 5, 4, // Roof plane 1
                    1, 2, 5, 1, 5, 4  // Roof plane 2
                ]);
            }

            geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
            geometry.computeVertexNormals();

            const roofMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513, side: THREE.DoubleSide });
            roofMaterial.clippingPlanes = [globalPlane];
            roofMaterial.clipShadows = true;
            const roofMesh = new THREE.Mesh(geometry, roofMaterial);
            roofMesh.castShadow = true;
            roofMesh.receiveShadow = true;
            scene.add(roofMesh);
        });
    }

    // 3. Paredes (Com furos para Janelas/Portas)
    if (typeof chains !== 'undefined') {
        chains.forEach((chain, cIdx) => {
            if (!isLayerVisible(chain.layerId || '0')) return; // Verifica visibilidade da camada
            // Find hosted objects for this chain
            const chainHosts = (typeof hostedObjs !== 'undefined') ? hostedObjs.filter(o => o.chainIdx === cIdx) : [];

            // Refactored helper to draw a straight wall piece
            const drawStraightWallSegment = (segmentP1, segmentP2, chainType, tStart = 0, tEnd = 1, isFullHeight = true, hStart = 0, hEnd = WALL_H) => {
                const dx = segmentP2.x - segmentP1.x;
                const dy = segmentP2.y - segmentP1.y;
                const len = Math.hypot(dx, dy);
                const angle = Math.atan2(dy, dx);

                if (Math.abs(tEnd - tStart) < 0.01) return;

                let segmentThickness = 0.2; // Default for WALL
                let segmentHeight = WALL_H;
                let segmentMaterial = MAT.whiteWall;
                let yOffset = 0; // Vertical offset from floor

                if (chainType === 'WIRE') {
                    segmentThickness = 0.02; // 2cm
                    segmentHeight = 0.02; // 2cm
                    segmentMaterial = MAT.wire;
                    yOffset = 1.8; // Wires usually run higher, near the ceiling. Or maybe flat on the floor for now.
                                   // Let's place it at a reasonable height.
                } else if (chainType === 'PIPE') {
                    segmentThickness = 0.05; // 5cm
                    segmentHeight = 0.05; // 5cm
                    segmentMaterial = MAT.pipe;
                    yOffset = 0.8; // Pipes could be higher or lower. Let's put them at a medium height.
                }

                // Adjust default height for walls if not full height (e.g., above/below door/window)
                if (!isFullHeight) segmentHeight = hEnd - hStart;

                let extendStart = 0;
                let extendEnd = 0;
                
                // Only extend if it's a full segment (t=0 to t=1) to avoid extending sub-segments of a curve
                // Or if it's the very start/end of a main straight wall segment
                // Extend logic only applies to WALLS to avoid making wires/pipes look chunky
                if (chainType === 'WALL') {
                    if (tStart <= 0.01 && isFullHeight) extendStart = segmentThickness / 2;
                    if (tEnd >= 0.99 && isFullHeight) extendEnd = segmentThickness / 2;
                }

                const coreLen = (tEnd - tStart) * len;
                const totalLen = coreLen + extendStart + extendEnd;

                if (totalLen <= 0.01) return;

                const geo = new THREE.BoxGeometry(totalLen, segmentThickness, segmentHeight);
                const mesh = new THREE.Mesh(geo, segmentMaterial);

                const tMid = (tStart + tEnd) / 2;
                let cX = segmentP1.x + dx * tMid;
                let cY = segmentP1.y + dy * tMid;

                const dirX = dx / len;
                const dirY = dy / len;

                const shift = (extendEnd - extendStart) / 2;
                cX += dirX * shift;
                cY += dirY * shift;
                
                // For walls, it's vertical. For wires/pipes, it's at the calculated yOffset.
                let zPos = segmentHeight / 2;
                if (chainType === 'WIRE' || chainType === 'PIPE') {
                    zPos = yOffset + segmentHeight / 2;
                } else {
                    zPos = (hStart + hEnd) / 2; // Wall specific vertical positioning
                }


                mesh.position.set(cX, cY, zPos);
                mesh.rotation.z = angle;
                mesh.castShadow = true; mesh.receiveShadow = true;
                scene.add(mesh);
            };

            for (let i = 0; i < chain.length - 1; i++) {
                const p1 = chain[i];
                const p2 = chain[i + 1];

                // Hosted objects for this segment (still based on the chord for now)
                const segHosts = chainHosts.filter(o => o.segIdx === i).sort((a, b) => a.t - b.t);

                if (p2.arcControl) { // Segmento é uma curva
                    const controlPoint = p2.arcControl;
                    const chordLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
                    const thick = 0.2;

                    const drawCurvedRibbon = (ta, tb, yBottom, yTop) => {
                        const hSub = yTop - yBottom;
                        if (hSub <= 0.001 || tb - ta <= 0.0001) return;
                        const numSteps = Math.max(8, Math.ceil(36 * (tb - ta)));
                        const outerPoints = [];
                        const innerPoints = [];

                        for (let k = 0; k <= numSteps; k++) {
                            const t = ta + (tb - ta) * (k / numSteps);
                            const pt = {
                                x: (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * controlPoint.x + t * t * p2.x,
                                y: (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * controlPoint.y + t * t * p2.y
                            };
                            let dx = 2 * (1 - t) * (controlPoint.x - p1.x) + 2 * t * (p2.x - controlPoint.x);
                            let dy = 2 * (1 - t) * (controlPoint.y - p1.y) + 2 * t * (p2.y - controlPoint.y);
                            let len = Math.hypot(dx, dy);
                            if (len < 0.00001) {
                                dx = p2.x - p1.x;
                                dy = p2.y - p1.y;
                                len = Math.hypot(dx, dy) || 1;
                            }
                            const nx = -dy / len;
                            const ny = dx / len;
                            outerPoints.push({ x: pt.x + (thick / 2) * nx, y: pt.y + (thick / 2) * ny });
                            innerPoints.push({ x: pt.x - (thick / 2) * nx, y: pt.y - (thick / 2) * ny });
                        }

                        const shape = new THREE.Shape();
                        shape.moveTo(outerPoints[0].x, outerPoints[0].y);
                        for (let k = 1; k < outerPoints.length; k++) {
                            shape.lineTo(outerPoints[k].x, outerPoints[k].y);
                        }
                        for (let k = innerPoints.length - 1; k >= 0; k--) {
                            shape.lineTo(innerPoints[k].x, innerPoints[k].y);
                        }
                        shape.closePath();

                        const geo = new THREE.ExtrudeGeometry(shape, { depth: hSub, bevelEnabled: false });
                        if (yBottom !== 0) geo.translate(0, 0, yBottom);

                        const mesh = new THREE.Mesh(geo, MAT.whiteWall);
                        mesh.castShadow = true;
                        mesh.receiveShadow = true;
                        scene.add(mesh);
                    };

                    if (segHosts.length === 0) {
                        drawCurvedRibbon(0, 1, 0, WALL_H);
                    } else {
                        let currT = 0;
                        segHosts.forEach(host => {
                            const hostW = host.type === 'DOOR' ? 0.9 : (host.type === 'WINDOW' ? 1.2 : 0.0);
                            const tW = chordLen > 0 ? (hostW / chordLen) : 0.1;
                            const tStart = Math.max(0, host.t - tW / 2);
                            const tEnd = Math.min(1, host.t + tW / 2);

                            if (tStart > currT) {
                                drawCurvedRibbon(currT, tStart, 0, WALL_H);
                            }
                            const headH = host.type === 'DOOR' ? 2.1 : (host.type === 'WINDOW' ? 2.1 : 0);
                            if (headH < WALL_H) {
                                drawCurvedRibbon(tStart, tEnd, headH, WALL_H);
                            }
                            if (host.type === 'WINDOW') {
                                drawCurvedRibbon(tStart, tEnd, 0, 1.0);
                            }
                            currT = Math.max(currT, tEnd);
                        });
                        if (currT < 1) {
                            drawCurvedRibbon(currT, 1, 0, WALL_H);
                        }
                    }
                } else { // Segmento é uma linha reta
                    const dx = p2.x - p1.x;
                    const dy = p2.y - p1.y;
                    const len = Math.hypot(dx, dy);

                    let currentT = 0;
                    segHosts.forEach(host => {
                        const hostW = host.type === 'DOOR' ? 0.9 : (host.type === 'WINDOW' ? 1.2 : 0.0);
                        const tW = hostW / len;
                        const tStart = host.t - tW / 2;
                        const tEnd = host.t + tW / 2;

                        // Only draw wall segments if the chainType is 'WALL'
                        if (chain.type === 'WALL') {
                            drawStraightWallSegment(p1, p2, chain.type, currentT, Math.max(currentT, tStart), true, 0, WALL_H);

                            const headH = host.type === 'DOOR' ? 2.1 : (host.type === 'WINDOW' ? 2.1 : 0);
                            drawStraightWallSegment(p1, p2, chain.type, Math.max(currentT, tStart), Math.min(1, tEnd), false, headH, WALL_H);

                            if (host.type === 'WINDOW') {
                                drawStraightWallSegment(p1, p2, chain.type, Math.max(currentT, tStart), Math.min(1, tEnd), false, 0, 1.0); // Desenha o peitoril abaixo da janela
                            }
                        }
                        currentT = tEnd;
                    });
                    // Draw remaining segment (or full segment if no hosts)
                    if (chain.type === 'WALL') {
                        drawStraightWallSegment(p1, p2, chain.type, currentT, 1.0);
                    } else { // For WIRE/PIPE, draw the whole segment at once
                        drawStraightWallSegment(p1, p2, chain.type, 0, 1.0);
                    }
                }
            }

        });
    }

    // 4. Portas/Janelas (Instancing)
    if (typeof hostedObjs !== 'undefined') {
        hostedObjs.forEach(o => {
            if (!isLayerVisible(o.layerId || '0')) return; // Verifica visibilidade da camada
            const ch = chains[o.chainIdx];
            if (!ch || !ch[o.segIdx] || !ch[o.segIdx + 1]) return;
            const p1 = ch[o.segIdx]; const p2 = ch[o.segIdx + 1];

            let posX, posY, wallAngle;
            if (p2.arcControl) {
                const pt = getQuadraticBezierPoint(p1, p2.arcControl, p2, o.t);
                posX = pt.x;
                posY = pt.y;
                const tangentX = 2 * (1 - o.t) * (p2.arcControl.x - p1.x) + 2 * o.t * (p2.x - p2.arcControl.x);
                const tangentY = 2 * (1 - o.t) * (p2.arcControl.y - p1.y) + 2 * o.t * (p2.y - p2.arcControl.y);
                wallAngle = Math.atan2(tangentY, tangentX);
            } else {
                const dx = p2.x - p1.x; const dy = p2.y - p1.y;
                wallAngle = Math.atan2(dy, dx);
                posX = p1.x + (dx * o.t);
                posY = p1.y + (dy * o.t);
            }

            const group = new THREE.Group();
            group.position.set(posX, posY, 0);
            group.rotation.z = wallAngle;

            if (o.type === 'DOOR') {
                const fL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 2.1), MAT.frame); fL.position.set(-0.45, 0, 1.05); group.add(fL);
                const fR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 2.1), MAT.frame); fR.position.set(0.45, 0, 1.05); group.add(fR);
                const fT = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.05), MAT.frame); fT.position.set(0, 0, 2.1); group.add(fT);

                // Door Leaf - Pivot Fix
                const leafGroup = new THREE.Group();
                leafGroup.position.set(-0.45, 0, 0); // Pivot at hinge
                const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 2.05), MAT.woodLight);
                leaf.position.set(0.45, 0, 1.025); // Leaf geometry offset from pivot
                leafGroup.add(leaf);

                leafGroup.rotation.z = o.isFlipped ? -0.5 : 0.5; // Open angle
                group.add(leafGroup);
            }
            else if (o.type === 'WINDOW') {
                const glassWidth = 1.2;
                const glassHeight = 1.1;
                const frameThickness = 0.05;

                // Adiciona a moldura ao redor do vidro
                const frameBottom = new THREE.Mesh(new THREE.BoxGeometry(glassWidth, frameThickness, frameThickness), MAT.frame); frameBottom.position.set(0, 0, 1.0 + frameThickness / 2); group.add(frameBottom);
                const frameTop = new THREE.Mesh(new THREE.BoxGeometry(glassWidth, frameThickness, frameThickness), MAT.frame); frameTop.position.set(0, 0, 2.1 - frameThickness / 2); group.add(frameTop);
                const frameLeft = new THREE.Mesh(new THREE.BoxGeometry(frameThickness, frameThickness, glassHeight - frameThickness), MAT.frame); frameLeft.position.set(-glassWidth / 2 + frameThickness / 2, 0, 1.55); group.add(frameLeft);
                const frameRight = new THREE.Mesh(new THREE.BoxGeometry(frameThickness, frameThickness, glassHeight - frameThickness), MAT.frame); frameRight.position.set(glassWidth / 2 - frameThickness / 2, 0, 1.55); group.add(frameRight);

                const glass = new THREE.Mesh(new THREE.BoxGeometry(glassWidth - frameThickness, 0.02, glassHeight - frameThickness), MAT.glass); glass.position.z = 1.55; group.add(glass);
            }
            else if (o.type === 'SWITCH') {
                const switchBox = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.12), MAT.whiteWall); // Espessura de 0.02
                switchBox.position.set(0, 0.1, 1.1); // Posição Y = 0.1 (metade da espessura da parede)
                group.add(switchBox);
                const switchToggle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 0.05), MAT.blackPlastic);
                switchToggle.position.set(0, 0.11, 1.1); // Posição Y > 0.1 para ficar na superfície
                group.add(switchToggle);
            }
            else if (o.type === 'SOCKET') {
                const socketBox = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.08), MAT.whiteWall);
                socketBox.position.set(0, 0.1, 0.3); // Posição Y = 0.1 (metade da espessura da parede)
                group.add(socketBox);
            }
            scene.add(group);
        });
    }

    // 5. MÓVEIS
    if (typeof items !== 'undefined') {
        items.forEach(item => {
            if (!isLayerVisible(item.layerId || '1')) return; // Verifica visibilidade da camada
            const group = new THREE.Group();

            // Helpers
            const box = (w, d, h, mat, x = 0, y = 0, z = 0, rz = 0, rx = 0) => {
                const m = new THREE.Mesh(new THREE.BoxGeometry(w, d, h), mat);
                m.position.set(x, y, z + h / 2);
                if (rz) m.rotation.z = rz;
                if (rx) m.rotation.x = rx;
                m.castShadow = true; m.receiveShadow = true; return m;
            };
            const cyl = (r, h, mat, x = 0, y = 0, z = 0, rx = 0) => {
                const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), mat);
                m.position.set(x, y, z + h / 2); if (rx) m.rotation.x = rx;
                m.castShadow = true; return m;
            };

            if (item.type === 'TOILET') {
                group.add(box(0.45, 0.2, 0.5, MAT.ceramic, 0, 0.3, 0.4)); // Caixa
                group.add(cyl(0.18, 0.4, MAT.ceramic, 0, 0, 0)); // Base
                const seatGeo = new THREE.TorusGeometry(0.18, 0.04, 16, 32);
                const seat = new THREE.Mesh(seatGeo, MAT.ceramic); seat.castShadow = true; seat.rotation.x = Math.PI / 2;
                seat.position.set(0, -0.05, 0.42); group.add(seat);
                group.add(cyl(0.15, 0.01, MAT.water, 0, -0.05, 0.35)); // Água
                const lid = box(0.4, 0.03, 0.45, MAT.ceramic, 0, 0.25, 0.45); lid.rotation.x = -0.2; lid.castShadow = true; group.add(lid);
            }
            else if (item.type === 'SOFA') {
                // Base
                group.add(box(2.2, 0.8, 0.3, MAT.fabricGrey, 0, 0, 0.1));
                // Encosto
                group.add(box(2.2, 0.2, 0.6, MAT.fabricGrey, 0, 0.4, 0.25));
                // Braços
                group.add(box(0.25, 0.8, 0.5, MAT.fabricGrey, -1.05, 0, 0.15));
                group.add(box(0.25, 0.8, 0.5, MAT.fabricGrey, 1.05, 0, 0.15));
                // Almofadas de Encosto (Decorativas e inclinadas)
                const pillowL = box(0.6, 0.15, 0.4, MAT.fabricDark, -0.6, 0.25, 0.4);
                pillowL.rotation.x = -0.2; // Inclinada para trás
                group.add(pillowL);
                const pillowR = box(0.6, 0.15, 0.4, MAT.fabricDark, 0.6, 0.25, 0.4);
                pillowR.rotation.x = -0.2;
                group.add(pillowR);
                // Almofadas de Assento
                group.add(box(0.8, 0.7, 0.1, MAT.fabricDark, -0.5, -0.05, 0.4));
                group.add(box(0.8, 0.7, 0.1, MAT.fabricDark, 0.5, -0.05, 0.4));
            }
            else if (item.type === 'SHOWER') {
                // Box Vidro
                group.add(box(0.9, 0.02, 2.0, MAT.glass, 0, -0.45, 0.05));
                group.add(box(0.02, 0.9, 2.0, MAT.glass, -0.45, 0, 0.05));

                // Suporte curto na parede (sem canos longos)
                const mount = box(0.1, 0.1, 0.05, MAT.chrome, 0, 0.25, 2.05); // Base na parede
                group.add(mount);

                // Cabeça do Chuveiro (Disco grande e plano)
                // Usando Cilindro muito achatado.
                const head = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32), MAT.chrome);
                // Posição: um pouco a frente da parede, alto.
                head.position.set(0, 0.0, 2.0);
                // Rotação: Cilindro padrão é vertical (em pé no Y). Para ficar deitado (água caindo em Z), rodamos 90 graus no X.
                head.rotation.x = Math.PI / 2;
                group.add(head);
            }
            else if (item.type.includes('SINK')) {
                group.add(box(0.9, 0.55, 0.85, MAT.woodDark, 0, 0, 0)); // Gabinete
                group.add(box(0.95, 0.6, 0.05, MAT.ceramic, 0, 0, 0.85)); // Tampo
                // Bordas da Cuba
                group.add(box(0.15, 0.4, 0.02, MAT.ceramic, -0.3, 0, 0.9));
                group.add(box(0.15, 0.4, 0.02, MAT.ceramic, 0.3, 0, 0.9));
                group.add(box(0.5, 0.1, 0.02, MAT.ceramic, 0, -0.15, 0.9));
                group.add(box(0.5, 0.1, 0.02, MAT.ceramic, 0, 0.15, 0.9));
                group.add(box(0.4, 0.3, 0.01, MAT.water, 0, 0, 0.88)); // Fundo com água
                // Torneira
                group.add(cyl(0.03, 0.15, MAT.chrome, 0, 0.2, 0.95));
                const spout = cyl(0.02, 0.2, MAT.chrome, 0, 0.12, 1.05); spout.rotation.x = Math.PI / 2;
                group.add(spout);
            }
            else if (item.type === 'BED') {
                group.add(box(1.4, 1.9, 0.4, MAT.mattress)); // Colchão
                group.add(box(1.4, 0.1, 0.8, MAT.woodDark, 0, 0.95, 0)); // Cabeceira
                // Travesseiros (Abaixados: Z estava 0.5, baixei para 0.35 para tocar o colchão)
                const p1 = cyl(0.15, 0.6, MAT.mattress, -0.35, 0.75, 0.35); p1.rotation.z = Math.PI / 2;
                const p2 = cyl(0.15, 0.6, MAT.mattress, 0.35, 0.75, 0.35); p2.rotation.z = Math.PI / 2;
                group.add(p1); group.add(p2);
                group.add(box(1.42, 1.0, 0.41, MAT.fabricBlue, 0, -0.4, 0)); // Lençol
            }
            else if (item.type === 'TABLE' || item.type === 'table') {
                const glassTop = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.02, 32), MAT.glass); // Tampo de vidro
                glassTop.position.set(0, 0, 0.75); glassTop.rotation.x = Math.PI / 2; // Rotação para deixar o tampo na horizontal
                group.add(glassTop);
                const leg1 = box(0.05, 0.05, 0.75, MAT.chrome, -0.3, -0.3, 0); leg1.rotation.x = 0.2; leg1.rotation.y = -0.2;
                const leg2 = box(0.05, 0.05, 0.75, MAT.chrome, 0.3, -0.3, 0); leg2.rotation.x = 0.2; leg2.rotation.y = 0.2;
                const leg3 = box(0.05, 0.05, 0.75, MAT.chrome, -0.3, 0.3, 0); leg3.rotation.x = -0.2; leg3.rotation.y = -0.2;
                const leg4 = box(0.05, 0.05, 0.75, MAT.chrome, 0.3, 0.3, 0); leg4.rotation.x = -0.2; leg4.rotation.y = 0.2;
                group.add(leg1); group.add(leg2); group.add(leg3); group.add(leg4);
            }
            else if (item.type === 'STOVE') {
                group.add(box(0.6, 0.6, 0.85, MAT.ceramic, 0, 0, 0));
                group.add(box(0.5, 0.02, 0.4, MAT.glassBlack, 0, -0.3, 0.3)); // Vidro
                group.add(box(0.6, 0.6, 0.02, MAT.blackPlastic, 0, 0, 0.85)); // Tampo
                const burner = (x, y) => group.add(cyl(0.08, 0.02, MAT.frame, x, y, 0.87));
                burner(-0.15, -0.15); burner(0.15, -0.15); burner(-0.15, 0.15); burner(0.15, 0.15);
            }
            else if (item.type === 'FRIDGE') {
                group.add(box(0.7, 0.7, 1.8, MAT.white, 0, 0, 0));
                group.add(box(0.7, 0.02, 0.02, MAT.frame, 0, -0.36, 1.1)); // Divisor
                group.add(box(0.03, 0.05, 0.4, MAT.chrome, -0.2, -0.38, 1.3));
                group.add(box(0.03, 0.05, 0.4, MAT.chrome, -0.2, -0.38, 0.8));
            }
            else if (item.type === 'WARDROBE') {
                group.add(box(1.8, 0.6, 2.2, MAT.woodLight));
                group.add(box(0.02, 0.62, 2.2, MAT.frame, 0, 0, 0));
                group.add(box(0.02, 0.04, 0.2, MAT.chrome, -0.1, -0.3, 1.0));
                group.add(box(0.02, 0.04, 0.2, MAT.chrome, 0.1, -0.3, 1.0));
            }
            else if (item.type === 'TV') {
                group.add(box(1.6, 0.4, 0.5, MAT.woodLight));
                group.add(box(1.2, 0.03, 0.7, MAT.blackPlastic, 0, 0, 0.5));
                group.add(box(1.1, 0.01, 0.6, MAT.glassBlack, 0, -0.02, 0.5));
            }
            else if (item.type === 'WASHER') {
                group.add(box(0.65, 0.65, 0.85, MAT.white));
                const door = cyl(0.25, 0.05, MAT.glassBlack, 0, -0.33, 0.5); door.rotation.x = Math.PI / 2;
                group.add(door);
                group.add(box(0.65, 0.05, 0.15, MAT.chrome, 0, -0.3, 0.75));
            }
            else if (item.type === 'LAMP') {
                // Ponto de luz no teto
                const emissiveMaterial = new THREE.MeshStandardMaterial({
                    emissive: 0xffffdd, // Cor amarelada da luz
                    emissiveIntensity: 1,
                    color: 0xffffff
                });
                emissiveMaterial.clippingPlanes = [globalPlane];

                const lampBase = cyl(0.1, 0.05, MAT.whiteWall, 0, 0, WALL_H - 0.05);
                const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 32, 32), emissiveMaterial);
                bulb.position.set(0, 0, WALL_H - 0.1);

                const pointLight = new THREE.PointLight(0xffffdd, 0.8, 6, 2); // Cor, Intensidade, Distância, Decaimento
                pointLight.position.set(0, 0, WALL_H - 0.1);
                pointLight.castShadow = true;
                group.add(lampBase);
                group.add(bulb);
                group.add(pointLight);
            }
            else {
                const fallbackMat = new THREE.MeshStandardMaterial({ color: 0xff0000 });
                fallbackMat.clippingPlanes = [globalPlane];
                group.add(box(0.5, 0.5, 0.5, fallbackMat));
            }

            group.position.set(item.x, item.y, 0);
            group.rotation.z = item.rotation;
            scene.add(group);
        });
    }
}

function animate() {
    animationId = requestAnimationFrame(animate);
    if (controls) controls.update();

    // --- LÓGICA DE ANIMAÇÃO DO SCAN ---
    if (isScanning && renderer.localClippingEnabled) {
        const speed = 0.02; // Velocidade do scan
        globalPlane.constant += speed * scanDirection;

        // Limites do scan (ajustado para altura típica de uma casa: 0 a 3.5m)
        if (globalPlane.constant > 3.5) {
            globalPlane.constant = 3.5;
            scanDirection = -1; // Inverte para descer
        } else if (globalPlane.constant < 0.0) {
            globalPlane.constant = 0.0;
            scanDirection = 1; // Inverte para subir
        }

        // Atualiza o slider na interface para feedback visual
        const slider = document.getElementById('section-slider');
        if (slider) slider.value = globalPlane.constant * 10;
    }

    if (renderer.localClippingEnabled) {
        // --- LÓGICA DE RENDERIZAÇÃO COM STENCIL (CORTE SÓLIDO) ---
        
        // 1. Atualiza a posição do plano de preenchimento para acompanhar o corte
        const coplanarPoint = globalPlane.normal.clone().multiplyScalar(-globalPlane.constant);
        const focalPoint = coplanarPoint.clone().add(globalPlane.normal);
        stencilCapMesh.position.copy(coplanarPoint);
        stencilCapMesh.lookAt(focalPoint);

        renderer.autoClear = false;
        renderer.clear();

        // 2. Renderiza a cena normal (Cor e Profundidade)
        // Nota: Desativamos o composer temporariamente durante o corte para garantir que o stencil funcione no buffer principal
        renderer.render(scene, camera3D);

        // 3. Passos de Stencil (Incrementa/Decrementa baseado nas faces)
        renderer.clearStencil();
        
        const originalOverride = scene.overrideMaterial;

        // Passo A: Faces Traseiras (Incrementa)
        scene.overrideMaterial = stencilBackMat;
        renderer.render(scene, camera3D);

        // Passo B: Faces Dianteiras (Decrementa)
        scene.overrideMaterial = stencilFrontMat;
        renderer.render(scene, camera3D);

        scene.overrideMaterial = originalOverride;

        // 4. Renderiza a Tampa (Cap) onde o Stencil != 0
        renderer.render(sceneCap, camera3D);

    } else {
        // --- RENDERIZAÇÃO PADRÃO ---
        renderer.autoClear = true;
        // Se o composer estiver em uso, renderiza através dele. Caso contrário, usa o renderer diretamente.
        // Usar o composer é essencial para a transparência funcionar com o `alpha:true` no renderer.
        if (composer) composer.render();
        else if (renderer) renderer.render(scene, camera3D);
    }
}

window.addEventListener('resize', () => {
    if (camera3D && renderer && composer) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        camera3D.aspect = w / h;
        camera3D.updateProjectionMatrix();
        renderer.setSize(w, h);
        composer.setSize(w, h); // Redimensiona o composer também
    }
});

/**
 * Ajusta a intensidade da luz ambiente na cena 3D.
 * @param {number} intensity - O novo valor de intensidade da luz (0.1 a 2.0).
 */
window.adjustSceneLight = function(intensity) {
    if (ambientLight) {
        ambientLight.intensity = intensity;
    }
}

// Funções de Controle do Plano de Corte
window.setSectionPlaneActive = function(active) {
    if (renderer) renderer.localClippingEnabled = active;
    if (planeHelper) planeHelper.visible = active;
};

window.setSectionPlaneAxis = function(axis) {
    if (axis === 'x') globalPlane.normal.set(-1, 0, 0);
    if (axis === 'y') globalPlane.normal.set(0, -1, 0);
    if (axis === 'z') globalPlane.normal.set(0, 0, -1);
};

window.invertSectionPlane = function() {
    globalPlane.normal.negate();
};

window.setSectionPlaneConstant = function(value) {
    // Ajusta a sensibilidade do slider (divide por 10 para converter range +/-500 em +/-50m)
    globalPlane.constant = value / 10.0;
};

// Função para alterar a cor do preenchimento dinamicamente
window.setSectionFillColor = function(color) {
    if (stencilCapMat) stencilCapMat.color.set(color);
};

// Função para resetar o plano de corte
window.resetSectionPlane = function() {
    globalPlane.normal.set(0, -1, 0);
    globalPlane.constant = 0;
};

// Função para ativar/desativar o efeito de Scan
window.toggleSectionScan = function() {
    isScanning = !isScanning;
    if (isScanning) {
        // Força o eixo Z (vertical) para o efeito de scan fazer sentido
        window.setSectionPlaneAxis('z');
        // Se estiver muito baixo, começa de cima
        if (globalPlane.constant < 0.5) globalPlane.constant = 3.5;
        scanDirection = -1; // Começa descendo
    }
};