// ==========================================
// 1. ESTADO GLOBAL & VARIÁVEIS
// ==========================================
// Estrutura de Camadas
// Estrutura de Camadas
let layers = [
    { id: '0', name: 'Alvenaria', color: '#999999', visible: true, locked: false, type: 'WALL' },
    { id: '1', name: 'Mobiliário', color: '#A5C9FF', visible: true, locked: false, type: 'ITEM' },
    { id: '2', name: 'Texto', color: '#FFFFFF', visible: true, locked: false, type: 'TEXT' },
    { id: '3', name: 'Cotas', color: '#888888', visible: true, locked: false, type: 'DIM' },
    { id: '4', name: 'Elétrica', color: '#FFD700', visible: true, locked: false, type: 'ELEC' },
    { id: '5', name: 'Hidráulica', color: '#00BFFF', visible: true, locked: false, type: 'HYDRO' }
];
let activeLayerId = '0';

// Objetos do Desenho
let chains = [], chainProperties = [], hostedObjs = [], texts = [], items = [], floors = [], roofs = [];
let objects = []; // Array unificado para análise
let canvas, ctx, uiStatus, width, height, camera = { x: 0, y: 0, zoom: 50, angle: 0, tilt: 1.0 };

// Ferramentas
let activeTool = 'SELECT';
let activeItemType = null;
let activeFloorType = null;
let activeChain = null;
let activeFloorRect = null;
let activeRoofRect = null;
let itemRotation = 0;
let rulerPoints = []; // Para a ferramenta de medida

// Mouse & Interação
let mouse = { scX: 0, scY: 0, wX: 0, wY: 0 };
let isDragging = false;
let lastMouse = { x: 0, y: 0 };
let boxStart = null;

// Snaps & Guias
let activeSnap = null;
let guideLines = [];

// SELEÇÃO MÚLTIPLA
let selection = [], groups = [];
let clipboard = []; // Para a funcionalidade de copiar/colar
let isMovingSelection = false;

// Histórico (Undo/Redo)
let historyStack = [];
let futureStack = [];

// ID do Projeto
let currentProjectId = null;

// Configurações Visuais
const keys = { Shift: false, Alt: false, Control: false };
const WALL_THICKNESS = 0.20;
const SNAP_PIXELS = 15;
const COLORS = {
    bg: '#1e1e1e',
    grid: '#2a2a2a',
    wallSel: '#007acc',
    selectionBox: 'rgba(0, 122, 204, 0.1)',
    selectionBorder: '#007acc',
    guide: '#FFD700',
    textSel: '#00d2ff', // Cyan for Text Selection
    snap: '#00FF00', // Green for Snap points
    smartGuide: '#FF00FF' // Magenta for Smart Guides
};
let options = { grid: true, dims: true, snaps: true };
let patterns = {};
let isCADInitialized = false;

// ==========================================
// 2. INICIALIZAÇÃO
// ==========================================
window.onload = function () {
    if (!localStorage.getItem('webcad_user')) { window.location.href = 'login.html'; return; }
    currentProjectId = sessionStorage.getItem('currentProjectId');
    if (!currentProjectId) { window.location.href = 'projects.html'; return; }
    initCAD();
}

function initCAD() {
    canvas = document.getElementById('cadCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    uiStatus = document.getElementById('statusBadge');

    createPatterns();
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    if (!isCADInitialized) {
        loadLocal();
        setupCADEvents();
        draw();
        isCADInitialized = true;
    }
    updateUI(activeTool);
    updateLayerUI();
}

function resizeCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    console.log("Canvas Resized:", width, "x", height);
    draw();
}

function createPatterns() {
    const cWood = document.createElement('canvas'); cWood.width = 64; cWood.height = 64;
    const ctxW = cWood.getContext('2d'); ctxW.fillStyle = '#4a3b2a'; ctxW.fillRect(0, 0, 64, 64); ctxW.strokeStyle = '#5c4a35'; ctxW.beginPath();
    for (let i = 0; i < 64; i += 8) { ctxW.moveTo(0, i); ctxW.lineTo(64, i); } ctxW.stroke();
    patterns.WOOD = ctx.createPattern(cWood, 'repeat');

    const cTile = document.createElement('canvas'); cTile.width = 40; cTile.height = 40;
    const ctxT = cTile.getContext('2d'); ctxT.fillStyle = '#333'; ctxT.fillRect(0, 0, 40, 40); ctxT.strokeStyle = '#444'; ctxT.strokeRect(0, 0, 40, 40);
    patterns.TILE = ctx.createPattern(cTile, 'repeat');
}

// ==========================================
// 3. CAMADAS (LAYERS)
// ==========================================
function getLayer(id) { return layers.find(l => l.id === id) || layers[0]; }
function isLayerVisible(id) { const l = getLayer(id); return l && l.visible; }
function isLayerLocked(id) { const l = getLayer(id); return l && l.locked; }

function getObjectLayerId(type, index) {
    if (type === 'ITEM' && items[index]) return items[index].layerId || '1';
    if (type === 'TEXT' && texts[index]) return texts[index].layerId || '2';
    if (type === 'WALL' && chains[index]) return chains[index].layerId || '0';
    if (type === 'HOSTED' && hostedObjs[index]) return hostedObjs[index].layerId || '0';
    if (type === 'FLOOR' && floors[index]) return floors[index].layerId || '0';
    if (type === 'ROOF' && roofs[index]) return roofs[index].layerId || '0';
    if (type === 'ARC_CONTROL' && chains[index]) return chains[index].layerId || '0';
    return '0';
}

function isObjectLocked(type, index) {
    const layerId = getObjectLayerId(type, index);
    if (isLayerLocked(layerId)) return true;
    if (type === 'HOSTED' && hostedObjs[index]) {
        const parentChain = chains[hostedObjs[index].chainIdx];
        if (parentChain && isLayerLocked(parentChain.layerId || '0')) return true;
    }
    return false;
}

function toggleLayerPanel() {
    const p = document.getElementById('layer-panel');
    if (p) {
        p.style.display = p.style.display === 'none' ? 'block' : 'none';
        if (p.style.display === 'block') updateLayerUI();
    }
}

function updateLayerUI() {
    const list = document.getElementById('layer-list');
    if (!list) return;
    list.innerHTML = '';

    layers.forEach(l => {
        const row = document.createElement('div');
        row.style.display = 'flex';
        row.style.alignItems = 'center';
        row.style.marginBottom = '5px';
        row.style.padding = '4px';
        row.style.background = activeLayerId === l.id ? '#333' : 'transparent';
        row.style.border = activeLayerId === l.id ? '1px solid #007acc' : '1px solid transparent';

        const vis = document.createElement('span');
        vis.className = 'material-icons';
        vis.style.fontSize = '16px';
        vis.style.cursor = 'pointer';
        vis.style.marginRight = '5px';
        vis.style.color = l.visible ? '#fff' : '#555';
        vis.innerText = l.visible ? 'visibility' : 'visibility_off';
        vis.onclick = (e) => { e.stopPropagation(); l.visible = !l.visible; saveLocal(); draw(); updateLayerUI(); };

        const lock = document.createElement('span');
        lock.className = 'material-icons';
        lock.style.fontSize = '16px';
        lock.style.cursor = 'pointer';
        lock.style.marginRight = '5px';
        lock.style.color = l.locked ? '#d13438' : '#555';
        lock.innerText = l.locked ? 'lock' : 'lock_open';
        lock.onclick = (e) => { e.stopPropagation(); l.locked = !l.locked; saveLocal(); updateLayerUI(); };

        const color = document.createElement('input');
        color.type = 'color';
        color.value = l.color;
        color.style.width = '20px'; color.style.height = '20px'; color.style.border = 'none'; color.style.marginRight = '5px';
        color.onchange = (e) => { l.color = e.target.value; saveLocal(); draw(); };

        const name = document.createElement('span');
        name.innerText = l.name;
        name.style.flex = '1'; name.style.color = '#fff'; name.style.fontSize = '12px'; name.style.cursor = 'pointer';
        name.onclick = () => { activeLayerId = l.id; updateLayerUI(); };

        row.appendChild(vis); row.appendChild(lock); row.appendChild(color); row.appendChild(name);
        list.appendChild(row);
    });
}

function addLayer() {
    const name = prompt("Nome da Camada:", "Nova Camada");
    if (name) {
        layers.push({ id: Date.now().toString(), name, color: '#FFFFFF', visible: true, locked: false });
        saveLocal();
        updateLayerUI();
    }
}

// ==========================================
// 4. ARQUIVOS (SAVE/LOAD)
// ==========================================
/**
 * Garante que todos os arrays essenciais do projeto estejam devidamente inicializados
 * para evitar exceções de tipo 'undefined' ao mover, selecionar ou carregar elementos.
 */
function sanitizeProjectArrays() {
    if (!Array.isArray(chains)) chains = [];
    if (!Array.isArray(chainProperties)) chainProperties = [];
    if (!Array.isArray(hostedObjs)) hostedObjs = [];
    if (!Array.isArray(texts)) texts = [];
    if (!Array.isArray(items)) items = [];
    if (!Array.isArray(floors)) floors = [];
    if (!Array.isArray(roofs)) roofs = [];
    if (!Array.isArray(groups)) groups = [];
    if (!Array.isArray(selection)) selection = [];
    if (!Array.isArray(clipboard)) clipboard = [];

    // Sanitiza hostedObjs individuais para remover referências inconsistentes a cadeias inexistentes
    hostedObjs = hostedObjs.filter(h => {
        if (!h || typeof h !== 'object') return false;
        if (h.chainIdx === undefined || h.segIdx === undefined) return false;
        if (h.chainIdx < 0 || h.chainIdx >= chains.length) return false;
        const ch = chains[h.chainIdx];
        if (!Array.isArray(ch) || h.segIdx < 0 || h.segIdx >= ch.length - 1) return false;
        if (h.t === undefined || isNaN(h.t)) h.t = 0.5;
        return true;
    });

    syncChainProperties();
}

/**
 * Sincroniza perfeitamente o array 'chainProperties' com o array 'chains'.
 * Garante que ambos compartilhem exatamente o mesmo tamanho e recebam os metadados padrão necessários.
 */
function syncChainProperties() {
    if (!Array.isArray(chains)) chains = [];
    if (!Array.isArray(chainProperties)) chainProperties = [];

    chainProperties = chains.map((ch, i) => {
        const existing = chainProperties[i] || {};
        const chType = (ch && ch.type) || existing.type || 'WALL';
        const chLayer = (ch && ch.layerId) || existing.layerId || (typeof activeLayerId !== 'undefined' ? activeLayerId : '0');
        const chBim = (ch && ch.bimData) || existing.bimData || {};
        const chHeight = existing.height !== undefined ? existing.height : (ch && ch.height !== undefined ? ch.height : 2.8);
        const chThickness = existing.thickness !== undefined ? existing.thickness : (ch && ch.thickness !== undefined ? ch.thickness : (typeof WALL_THICKNESS !== 'undefined' ? WALL_THICKNESS : 0.20));

        if (ch) {
            ch.type = chType;
            ch.layerId = chLayer;
            ch.bimData = chBim;
        }

        return {
            type: chType,
            layerId: chLayer,
            height: chHeight,
            thickness: chThickness,
            bimData: chBim
        };
    });
}

function saveLocal() {
    if (!currentProjectId) return;
    sanitizeProjectArrays();

    const elProj = document.getElementById('tb-project');
    const elAuth = document.getElementById('tb-author');
    const elDate = document.getElementById('tb-date');
    const elContent = document.getElementById('tb-content');
    const elScale = document.getElementById('tb-scale');
    const elSheet = document.getElementById('tb-sheet');
    
    const titleBlock = {
        project: elProj ? elProj.value : '',
        author: elAuth ? elAuth.value : '',
        date: elDate ? elDate.value : '',
        content: elContent ? elContent.value : '',
        scale: elScale ? elScale.value : '',
        sheet: elSheet ? elSheet.value : ''
    };
    const projectData = { chains, chainProperties, hostedObjs, texts, items, floors, roofs, layers, camera, titleBlock, groups };

    let projects = JSON.parse(localStorage.getItem('webcad_projects') || '[]');
    const index = projects.findIndex(p => p.id === currentProjectId);
    if (index !== -1) {
        projects[index].data = projectData;
        projects[index].lastModified = new Date().toISOString();
        if (titleBlock.project) projects[index].name = titleBlock.project;
    } else {
        projects.push({ id: currentProjectId, name: titleBlock.project || "Novo", lastModified: new Date().toISOString(), data: projectData });
    }
    localStorage.setItem('webcad_projects', JSON.stringify(projects));
}

function loadLocal() {
    let projects = JSON.parse(localStorage.getItem('webcad_projects') || '[]');
    const project = projects.find(p => p.id === currentProjectId);
    if (project && project.data) {
        const d = project.data;
        chains = d.chains || [];
        chainProperties = d.chainProperties || [];
        hostedObjs = d.hostedObjs || [];
        texts = d.texts || [];
        items = d.items || [];
        floors = d.floors || [];
        roofs = d.roofs || [];
        groups = (d.groups && Array.isArray(d.groups)) ? d.groups : [];

        if (d.layers && Array.isArray(d.layers)) layers = d.layers;
        else layers = [
            { id: '0', name: 'Alvenaria', color: '#999999', visible: true, locked: false, type: 'WALL' },
            { id: '1', name: 'Mobiliário', color: '#A5C9FF', visible: true, locked: false, type: 'ITEM' },
            { id: '2', name: 'Texto', color: '#FFFFFF', visible: true, locked: false, type: 'TEXT' },
            { id: '3', name: 'Cotas', color: '#888888', visible: true, locked: false, type: 'DIM' },
            { id: '4', name: 'Elétrica', color: '#FFD700', visible: true, locked: false, type: 'ELEC' },
            { id: '5', name: 'Hidráulica', color: '#00BFFF', visible: true, locked: false, type: 'HYDRO' }
        ];
        if (d.camera) camera = d.camera;
        if (d.titleBlock) { if (document.getElementById('tb-project')) document.getElementById('tb-project').value = d.titleBlock.project || ''; }
    }
    sanitizeProjectArrays();
}

function loadProject(input) {
    const file = input.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const imp = JSON.parse(e.target.result); let d = imp.data ? imp.data : imp;
            if (d) {
                recordAction();
                chains = d.chains || [];
                chainProperties = d.chainProperties || [];
                hostedObjs = d.hostedObjs || [];
                texts = d.texts || [];
                items = d.items || [];
                floors = d.floors || [];
                roofs = d.roofs || [];
                groups = (d.groups && Array.isArray(d.groups)) ? d.groups : [];
                if (d.layers && Array.isArray(d.layers)) layers = d.layers;
                if (d.camera) camera = d.camera;
                sanitizeProjectArrays();
                saveLocal(); showToast("Carregado!", true); draw(); updateLayerUI();
            }
        } catch (err) { alert("Erro ao ler arquivo."); }
    }; reader.readAsText(file); input.value = '';
}

function saveProject() { saveLocal(); showToast("Salvo!", true); }
function clearProject() { if (confirm("Limpar tudo?")) { recordAction(); chains = []; chainProperties = []; hostedObjs = []; items = []; floors = []; roofs = []; texts = []; selection = []; groups = []; sanitizeProjectArrays(); saveLocal(); showToast("Limpo"); draw(); } }
function printProject() { window.print(); }
function exportDXF() {
    let dxf = "0\nSECTION\n2\nENTITIES\n";
    chains.forEach(c => { for (let i = 0; i < c.length - 1; i++) { dxf += `0\nLINE\n8\nWALL\n10\n${c[i].x}\n20\n${c[i].y}\n30\n0\n11\n${c[i + 1].x}\n21\n${c[i + 1].y}\n31\n0\n`; } });
    items.forEach(it => { dxf += `0\nCIRCLE\n8\nITEM\n10\n${it.x}\n20\n${it.y}\n30\n0\n40\n0.5\n`; });
    dxf += "0\nENDSEC\n0\nEOF";
    const b = new Blob([dxf], { type: 'application/dxf' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'planta.dxf'; a.click(); showToast("DXF Gerado!", true);
}

/**
 * Copia os objetos atualmente selecionados para a área de transferência (clipboard).
 */
function copySelection() {
    if (selection.length === 0) {
        showToast("Nenhum objeto selecionado para copiar.", false);
        return;
    }

    clipboard = []; // Limpa o clipboard anterior
    selection.forEach(sel => {
        let originalObject;
        if (sel.type === 'ITEM') originalObject = items[sel.index];
        else if (sel.type === 'TEXT') originalObject = texts[sel.index];
        else if (sel.type === 'WALL') originalObject = chains[sel.index];
        else if (sel.type === 'FLOOR') originalObject = floors[sel.index];
        // Hosted objects são mais complexos de copiar/colar, ignorados por enquanto.

        if (originalObject) {
            // Cria uma cópia profunda do objeto para evitar problemas de referência
            const newObject = JSON.parse(JSON.stringify(originalObject));
            clipboard.push({ type: sel.type, data: newObject });
        }
    });

    if (clipboard.length > 0) {
        showToast(`${clipboard.length} objeto(s) copiado(s)!`, true);
    }
}

/**
 * Cola os objetos da área de transferência (clipboard) na posição atual do mouse.
 */
function pasteFromClipboard() {
    if (clipboard.length === 0) return;

    recordAction();
    selection = []; // Limpa a seleção atual para selecionar os novos objetos

    clipboard.forEach(clip => {
        const newObj = JSON.parse(JSON.stringify(clip.data));
        if (newObj.x !== undefined) newObj.x = mouse.wX;
        if (newObj.y !== undefined) newObj.y = mouse.wY;
        if (clip.type === 'ITEM') { items.push(newObj); selection.push({ type: 'ITEM', index: items.length - 1 }); }
    });

    saveLocal();
    draw();
    showToast("Objeto(s) colado(s)!", true);
}
/**
 * Agrupa os objetos atualmente selecionados.
 */
function groupSelection() {
    if (selection.length < 2) {
        showToast("Selecione 2 ou mais objetos para agrupar.", false);
        return;
    }
    recordAction();
    groups.push([...selection]); // Adiciona uma cópia da seleção atual como um novo grupo
    showToast("Objetos agrupados! (Ctrl+Shift+G para desagrupar)", true);
    // A seleção é mantida para que o usuário veja o que foi agrupado.
    saveLocal();
    draw();
}

/**
 * Desagrupa os objetos selecionados.
 */
function ungroupSelection() {
    if (selection.length === 0) return;
    recordAction();
    // Encontra e remove qualquer grupo que contenha todos os itens da seleção
    groups = groups.filter(group =>
        !selection.every(selItem =>
            group.some(groupItem => groupItem.type === selItem.type && groupItem.index === selItem.index)
        )
    );
    showToast("Objetos desagrupados!", true);
    saveLocal();
    draw();
}

/**
 * Alinha os objetos selecionados.
 * @param {string} mode - O modo de alinhamento ('left', 'right', 'top', 'bottom', 'h-center', 'v-center').
 */
function alignSelection(mode) {
    if (selection.length < 2) {
        showToast("Selecione pelo menos 2 objetos para alinhar.", false);
        return;
    }

    recordAction();

    // 1. Obtém os objetos e suas caixas delimitadoras (bounding boxes)
    const selectedObjects = selection.map(sel => {
        if (sel.type === 'ITEM' || sel.type === 'TEXT') {
            const obj = sel.type === 'ITEM' ? items[sel.index] : texts[sel.index];
            // Para objetos simples, a caixa é apenas o ponto
            return { obj, minX: obj.x, maxX: obj.x, minY: obj.y, maxY: obj.y };
        }
        return null;
    }).filter(Boolean);

    if (selectedObjects.length < 2) {
        showToast("Alinhamento só é suportado para itens e textos no momento.", false);
        return;
    }

    // 2. Encontra os limites extremos da seleção
    const bounds = selectedObjects.reduce((acc, s) => ({
        minX: Math.min(acc.minX, s.minX),
        maxX: Math.max(acc.maxX, s.maxX),
        minY: Math.min(acc.minY, s.minY),
        maxY: Math.max(acc.maxY, s.maxY)
    }), { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });

    const hCenter = (bounds.minX + bounds.maxX) / 2;
    const vCenter = (bounds.minY + bounds.maxY) / 2;

    // 3. Aplica o alinhamento a cada objeto
    selectedObjects.forEach(s => {
        switch (mode) {
            case 'left': s.obj.x = bounds.minX; break;
            case 'right': s.obj.x = bounds.maxX; break;
            case 'top': s.obj.y = bounds.minY; break;
            case 'bottom': s.obj.y = bounds.maxY; break;
            case 'h-center': s.obj.x = hCenter; break;
            case 'v-center': s.obj.y = vCenter; break;
        }
    });

    saveLocal();
    draw();
    showToast("Objetos alinhados!", true);
}

/**
 * Alterna a visibilidade da barra de ferramentas de objetos.
 */
function toggleObjectBar() {
    const library = document.getElementById('library');
    const icon = document.getElementById('obj-bar-vis-icon');
    if (library && icon) {
        const isVisible = library.style.display !== 'none';
        library.style.display = isVisible ? 'none' : 'flex';
        // Atualiza o ícone de acordo com a nova visibilidade
        icon.innerText = isVisible ? 'visibility_off' : 'visibility';
    }
}

// ==========================================
// 5. UI
// ==========================================
function openLogoutModal() { document.getElementById('modal-overlay').classList.add('open'); }
function closeModal() { document.getElementById('modal-overlay').classList.remove('open'); }
function confirmLogout() { closeModal(); window.location.href = 'projects.html'; }
function showToast(msg, isSuccess = false) {
    const t = document.getElementById('toast'); if (!t) return;
    document.getElementById('toast-msg').innerText = msg; t.className = isSuccess ? 'success' : ''; t.classList.add('visible');
    setTimeout(() => t.classList.remove('visible'), 3000);
}

function updateUI(activeId) {
    document.querySelectorAll('.btn').forEach(b => b.classList.remove('active'));
    let btnId = '';
    const map = { 'SELECT': 'btnSelect', 'WALL': 'btnWall', 'TEXT': 'btnText', 'ERASER': 'btnEraser', 'SPLIT': 'btnSplit', 'EXTEND': 'btnExtend', 'TRIM': 'btnTrim', 'CURVE': 'btnCurve', 'RULER': 'btnRuler', 'AREA': 'btnArea' };
    if (map[activeId]) btnId = map[activeId];
    const btn = document.getElementById(btnId) || document.getElementById('btn' + activeId.charAt(0) + activeId.slice(1).toLowerCase());
    if (btn) btn.classList.add('active'); else if (activeId === 'SELECT') document.getElementById('btnSelect').classList.add('active');

    // Adiciona verificação para evitar erro se os botões não existirem mais na UI principal
    const btnGrid = document.getElementById('btnGrid');
    if (options.grid && btnGrid) btnGrid.classList.add('active');
    const btnDims = document.getElementById('btnDims');
    if (options.dims && btnDims) btnDims.classList.add('active');

    if (!uiStatus) uiStatus = document.getElementById('statusBadge');
    if (uiStatus) { uiStatus.innerText = `Modo: ${activeId}`; uiStatus.style.background = activeId === 'ERASER' ? '#d13438' : '#007acc'; }
}

// ==========================================
// 6. HISTÓRICO
// ==========================================
function getCurrentState() { return JSON.stringify({ chains, chainProperties, hostedObjs, texts, items, floors, roofs, layers, groups }); }
function recordAction() { if (historyStack.length > 30) historyStack.shift(); historyStack.push(getCurrentState()); futureStack = []; }
function undo() { if (historyStack.length === 0) return; futureStack.push(getCurrentState()); const prev = JSON.parse(historyStack.pop()); applyState(prev); }
function redo() { if (futureStack.length === 0) return; historyStack.push(getCurrentState()); const next = JSON.parse(futureStack.pop()); applyState(next); }
function applyState(s) {
    if (!s) return;
    chains = s.chains || [];
    chainProperties = s.chainProperties || [];
    hostedObjs = s.hostedObjs || [];
    texts = s.texts || [];
    items = s.items || [];
    floors = s.floors || [];
    roofs = s.roofs || [];
    if (s.layers && Array.isArray(s.layers)) layers = s.layers;
    if (s.groups && Array.isArray(s.groups)) groups = s.groups; else groups = [];
    selection = [];
    sanitizeProjectArrays();
    saveLocal();
    draw();
    updateLayerUI();
}

// ==========================================
// 7. FERRAMENTAS E COMANDOS
// ==========================================
function setTool(name) {
    activeTool = name;
    activeChain = null; activeItemType = null; activeFloorType = null; activeRoofRect = null; selection = [];
    if (name !== 'RULER') rulerPoints = []; // Reseta a régua se trocar para outra ferramenta
    updateUI(name);
}
function setItemTool(type) { activeTool = 'ITEM'; activeItemType = type; itemRotation = 0; updateUI(type); selection = []; }
function setFloorTool(type) { activeTool = 'FLOOR'; activeFloorType = type; activeFloorRect = null; updateUI(type); selection = []; }
function setRoofTool(type) { activeTool = 'ROOF'; activeRoofRect = null; updateUI('ROOF'); selection = []; }
function toggleOption(opt) { options[opt] = !options[opt]; draw(); }

function deleteSelection() { // Can be called by button or 'Delete' key
    if (selection.length === 0) return;

    const activeSelection = selection.filter(sel => !isObjectLocked(sel.type, sel.type === 'ARC_CONTROL' ? sel.chainIdx : sel.index));
    if (activeSelection.length === 0) {
        showToast("Os objetos selecionados estão em camadas bloqueadas.", false);
        return;
    }

    recordAction();
    const del = (arr, type) => {
        const idxs = activeSelection.filter(s => s.type === type).map(s => s.index);
        return arr.filter((_, i) => !idxs.includes(i));
    };
    items = del(items, 'ITEM');
    floors = del(floors, 'FLOOR');
    roofs = del(roofs, 'ROOF');
    texts = del(texts, 'TEXT');
    hostedObjs = del(hostedObjs, 'HOSTED');

    const chainsDel = activeSelection.filter(s => s.type === 'WALL').map(s => s.index);
    if (chainsDel.length > 0) {
        const sortedChainsDel = chainsDel.sort((a, b) => b - a); // Sort descending to avoid index shifting issues
        chains = chains.filter((_, i) => !chainsDel.includes(i));
        chainProperties = chainProperties.filter((_, i) => !chainsDel.includes(i));
        // Update hostedObjs indices
        hostedObjs.forEach(h => {
            const removedBefore = sortedChainsDel.filter(i => i < h.chainIdx).length;
            h.chainIdx -= removedBefore;
        });
        hostedObjs = hostedObjs.filter(h => !chainsDel.includes(h.chainIdx) && h.chainIdx >= 0 && h.chainIdx < chains.length);
    }
    sanitizeProjectArrays();
    selection = selection.filter(sel => isObjectLocked(sel.type, sel.type === 'ARC_CONTROL' ? sel.chainIdx : sel.index));
    saveLocal(); draw(); showToast("Seleção apagada");
}

function rotateSelection() {
	showToast("Rotacionando...", true);
    if (activeTool === 'ITEM') { itemRotation += Math.PI / 2; return; }
    if (selection.length === 0) { showToast("Nada selecionado", false); return; }
	showToast("Seleção detectada.", true);

    recordAction();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, count = 0;
    const check = (x, y) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; count++; };

    selection.forEach(sel => {
        if (sel.type === 'ITEM') check(items[sel.index].x, items[sel.index].y);
        else if (sel.type === 'TEXT') check(texts[sel.index].x, texts[sel.index].y);
        else if (sel.type === 'WALL') chains[sel.index].forEach(p => check(p.x, p.y));
        else if (sel.type === 'FLOOR') { check(floors[sel.index].x1, floors[sel.index].y1); check(floors[sel.index].x2, floors[sel.index].y2); }
        else if (sel.type === 'ROOF') { check(roofs[sel.index].x1, roofs[sel.index].y1); check(roofs[sel.index].x2, roofs[sel.index].y2); }
    });

    if (count === 0) return;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    selection.forEach(sel => {
        if (isObjectLocked(sel.type, sel.type === 'ARC_CONTROL' ? sel.chainIdx : sel.index)) return;
        if (sel.type === 'ITEM') {
            const p = items[sel.index]; const r = rotatePoint(p.x, p.y, cx, cy, Math.PI / 2); p.x = r.x; p.y = r.y; p.rotation += Math.PI / 2;
        }
        else if (sel.type === 'TEXT') {
            const p = texts[sel.index]; const r = rotatePoint(p.x, p.y, cx, cy, Math.PI / 2); p.x = r.x; p.y = r.y;
        }
        else if (sel.type === 'WALL' && chains[sel.index]) {
            chains[sel.index].forEach(p => { const r = rotatePoint(p.x, p.y, cx, cy, Math.PI / 2); p.x = r.x; p.y = r.y; });
        }
        else if (sel.type === 'FLOOR') {
            const f = floors[sel.index]; const r1 = rotatePoint(f.x1, f.y1, cx, cy, Math.PI / 2); const r2 = rotatePoint(f.x2, f.y2, cx, cy, Math.PI / 2);
            f.x1 = Math.min(r1.x, r2.x); f.y1 = Math.min(r1.y, r2.y); f.x2 = Math.max(r1.x, r2.x); f.y2 = Math.max(r1.y, r2.y);
        }
        else if (sel.type === 'ROOF') {
            const r = roofs[sel.index]; const r1 = rotatePoint(r.x1, r.y1, cx, cy, Math.PI / 2); const r2 = rotatePoint(r.x2, r.y2, cx, cy, Math.PI / 2);
            r.x1 = Math.min(r1.x, r2.x); r.y1 = Math.min(r1.y, r2.y); r.x2 = Math.max(r1.x, r2.x); r.y2 = Math.max(r1.y, r2.y);
        }
        else if (sel.type === 'HOSTED') { hostedObjs[sel.index].isFlipped = !hostedObjs[sel.index].isFlipped; }
    });
    saveLocal(); draw(); showToast("Rotação Concluída");
}

function camAction(action) {
    if (action === 'left') camera.angle += 0.1; if (action === 'right') camera.angle -= 0.1;
    if (action === 'up') camera.tilt = Math.max(0.1, camera.tilt - 0.1); if (action === 'down') camera.tilt = Math.min(1.0, camera.tilt + 0.1);
    if (action === 'reset') { camera.angle = 0; camera.tilt = 1.0; camera.zoom = 50; camera.x = 0; camera.y = 0; }
    draw();
}

/**
 * Quebra um segmento de parede em um ponto específico.
 * @param {number} chainIdx - O índice da cadeia de paredes (chain).
 * @param {number} segIdx - O índice do segmento a ser quebrado.
 * @param {number} t - O parâmetro (0 a 1) onde a quebra deve ocorrer no segmento.
 */
function splitWall(chainIdx, segIdx, t) {
    if (chainIdx === undefined || segIdx === undefined || isNaN(t)) return;
    if (!Array.isArray(chains) || chainIdx < 0 || chainIdx >= chains.length) return;
    if (isLayerLocked(chains[chainIdx]?.layerId || '0')) { showToast("A camada desta parede está bloqueada.", false); return; }
    const chain = chains[chainIdx];
    if (!chain || !Array.isArray(chain) || segIdx < 0 || segIdx >= chain.length - 1) return;

    const p1 = chain[segIdx];
    const p2 = chain[segIdx + 1];
    if (!p1 || !p2 || p1.x === undefined || p1.y === undefined || p2.x === undefined || p2.y === undefined || isNaN(p1.x) || isNaN(p1.y) || isNaN(p2.x) || isNaN(p2.y)) return;

    if (t < 0.05 || t > 0.95) return; // Evita quebras muito próximas aos cantos

    recordAction();

    // 1. Calcula e insere o novo ponto na cadeia
    const newPoint = {
        x: p1.x + (p2.x - p1.x) * t,
        y: p1.y + (p2.y - p1.y) * t
    };
    chain.splice(segIdx + 1, 0, newPoint);

    // 2. Atualiza os objetos hospedados (portas/janelas)
    hostedObjs.forEach(h => {
        if (h && h.chainIdx === chainIdx) {
            if (h.segIdx > segIdx) {
                h.segIdx++;
            } else if (h.segIdx === segIdx && h.t > t) {
                h.segIdx++;
                h.t = (h.t - t) / (1 - t);
            }
        }
    });

    syncChainProperties();
    showToast("Parede quebrada!", true);
    saveLocal();
    draw();
}

/**
 * Encontra o ponto de interseção entre uma linha (p1-p2) e um segmento de linha (p3-p4).
 * Retorna o ponto de interseção e o parâmetro uA (posição na linha p1-p2),
 * ou null se as linhas são paralelas ou a interseção não ocorre no segmento p3-p4.
 * @param {object} p1 - Primeiro ponto da linha a ser estendida.
 * @param {object} p2 - Segundo ponto da linha a ser estendida (define a direção).
 * @param {object} p3 - Primeiro ponto do segmento alvo.
 * @param {object} p4 - Segundo ponto do segmento alvo.
 * @returns {object|null} Objeto {x, y, uA} ou null.
 */
function getLineSegmentIntersection(p1, p2, p3, p4) {
    if (!p1 || !p2 || !p3 || !p4 ||
        p1.x === undefined || p1.y === undefined ||
        p2.x === undefined || p2.y === undefined ||
        p3.x === undefined || p3.y === undefined ||
        p4.x === undefined || p4.y === undefined ||
        isNaN(p1.x) || isNaN(p1.y) || isNaN(p2.x) || isNaN(p2.y) ||
        isNaN(p3.x) || isNaN(p3.y) || isNaN(p4.x) || isNaN(p4.y)) {
        return null;
    }

    const s1_x = p2.x - p1.x;
    const s1_y = p2.y - p1.y;
    const s2_x = p4.x - p3.x;
    const s2_y = p4.y - p3.y;

    const denominator = (-s2_x * s1_y + s1_x * s2_y);
    if (denominator === 0 || isNaN(denominator)) {
        return null;
    }

    const uA = (-s2_x * (p1.y - p3.y) + s2_y * (p1.x - p3.x)) / denominator;
    const uB = (s1_x * (p1.y - p3.y) - s1_y * (p1.x - p3.x)) / denominator;

    if (!isNaN(uA) && !isNaN(uB) && uB >= 0 && uB <= 1) {
        return {
            x: p1.x + (uA * s1_x),
            y: p1.y + (uA * s1_y),
            uA: uA
        };
    }

    return null;
}

/**
 * Estende uma parede selecionada até encontrar outra parede.
 * @param {number} chainIdx - O índice da cadeia de paredes (chain) da parede a ser estendida.
 * @param {number} segIdx - O índice do segmento da parede a ser estendida.
 * @param {object} clickPoint - O ponto onde o usuário clicou, para determinar qual extremidade estender.
 */
function extendWall(chainIdx, segIdx, clickPoint) {
    if (chainIdx === undefined || segIdx === undefined || !clickPoint || clickPoint.x === undefined || clickPoint.y === undefined) return;
    if (!Array.isArray(chains) || chainIdx < 0 || chainIdx >= chains.length) return;
    if (isLayerLocked(chains[chainIdx]?.layerId || '0')) { showToast("A camada desta parede está bloqueada.", false); return; }
    const chain = chains[chainIdx];
    if (!chain || !Array.isArray(chain) || segIdx < 0 || segIdx >= chain.length - 1) return;

    const p1 = chain[segIdx];
    const p2 = chain[segIdx + 1];
    if (!p1 || !p2 || p1.x === undefined || p1.y === undefined || p2.x === undefined || p2.y === undefined) return;

    if (p2.arcControl) {
        showToast("Não é possível estender paredes curvas.", false);
        return;
    }

    recordAction();

    let endToExtendIndex;
    let fixedPoint;
    let directionPoint;

    if (dist(clickPoint, p1) < dist(clickPoint, p2)) {
        endToExtendIndex = segIdx;
        fixedPoint = p2;
        directionPoint = p1;
    } else {
        endToExtendIndex = segIdx + 1;
        fixedPoint = p1;
        directionPoint = p2;
    }

    let closestIntersection = null;
    let minDistance = Infinity;

    const extendLineP1 = fixedPoint;
    const extendLineP2 = directionPoint;

    chains.forEach((targetChain, targetChainIdx) => {
        if (targetChainIdx === chainIdx || !Array.isArray(targetChain)) return;

        for (let i = 0; i < targetChain.length - 1; i++) {
            const tp1 = targetChain[i];
            const tp2 = targetChain[i + 1];
            if (!tp1 || !tp2 || tp1.x === undefined || tp1.y === undefined || tp2.x === undefined || tp2.y === undefined) continue;

            if (tp2.arcControl) continue;

            const intersection = getLineSegmentIntersection(extendLineP1, extendLineP2, tp1, tp2);

            if (intersection && intersection.uA > 1.01) {
                const currentDistance = dist(extendLineP2, intersection);
                if (currentDistance < minDistance) {
                    minDistance = currentDistance;
                    closestIntersection = intersection;
                }
            }
        }
    });

    if (closestIntersection) {
        chain[endToExtendIndex] = { x: closestIntersection.x, y: closestIntersection.y };
        showToast("Parede estendida!", true);
    } else {
        showToast("Nenhuma parede para estender nesta direção.", false);
    }

    saveLocal();
    draw();
}

/**
 * Apara um segmento de parede em sua interseção mais próxima com outra parede.
 * @param {number} chainIdx - O índice da cadeia da parede a ser aparada.
 * @param {number} segIdx - O índice do segmento da parede a ser aparado.
 * @param {object} clickPoint - O ponto onde o usuário clicou no segmento.
 */
function trimWall(chainIdx, segIdx, clickPoint) {
    if (chainIdx === undefined || segIdx === undefined || !clickPoint || clickPoint.x === undefined || clickPoint.y === undefined) return;
    if (!Array.isArray(chains) || chainIdx < 0 || chainIdx >= chains.length) return;
    if (isLayerLocked(chains[chainIdx]?.layerId || '0')) { showToast("A camada desta parede está bloqueada.", false); return; }
    const chain = chains[chainIdx];
    if (!chain || !Array.isArray(chain) || segIdx < 0 || segIdx >= chain.length - 1) return;

    const p1 = chain[segIdx];
    const p2 = chain[segIdx + 1];
    if (!p1 || !p2 || p1.x === undefined || p1.y === undefined || p2.x === undefined || p2.y === undefined) return;

    if (p2.arcControl) {
        showToast("Não é possível aparar paredes curvas.", false);
        return;
    }

    recordAction();

    let closestIntersection = null;
    let minDistance = Infinity;

    chains.forEach((targetChain, targetChainIdx) => {
        if (!Array.isArray(targetChain)) return;
        for (let i = 0; i < targetChain.length - 1; i++) {
            if (targetChainIdx === chainIdx && (i === segIdx || i === segIdx - 1 || i === segIdx + 1)) {
                continue;
            }

            const tp1 = targetChain[i];
            const tp2 = targetChain[i + 1];
            if (!tp1 || !tp2 || tp1.x === undefined || tp1.y === undefined || tp2.x === undefined || tp2.y === undefined) continue;

            if (tp2.arcControl) continue;

            const intersection = getLineSegmentIntersection(p1, p2, tp1, tp2);

            if (intersection && intersection.uA > 0.01 && intersection.uA < 0.99) {
                const distToClick = dist(clickPoint, intersection);
                if (distToClick < minDistance) {
                    minDistance = distToClick;
                    closestIntersection = intersection;
                }
            }
        }
    });

    if (closestIntersection) {
        if (dist(clickPoint, p1) < dist(clickPoint, p2)) {
            chain[segIdx] = { x: closestIntersection.x, y: closestIntersection.y };
        } else {
            chain[segIdx + 1] = { x: closestIntersection.x, y: closestIntersection.y };
        }
        showToast("Parede aparada!", true);
    } else {
        showToast("Nenhuma interseção encontrada para aparar.", false);
    }

    saveLocal();
    draw();
}


/**
 * Calcula a área de um polígono usando a fórmula Shoelace.
 * @param {Array<object>} vertices - Array de pontos {x, y}.
 * @returns {number} A área do polígono.
 */
function calculatePolygonArea(vertices) {
    let area = 0;
    let n = vertices.length;
    for (let i = 0; i < n; i++) {
        let j = (i + 1) % n;
        area += vertices[i].x * vertices[j].y;
        area -= vertices[j].x * vertices[i].y;
    }
    return Math.abs(area / 2.0);
}

/**
 * Encontra o centroide (centro geométrico) de um polígono.
 * @param {Array<object>} vertices - Array de pontos {x, y}.
 * @returns {object} O ponto {x, y} do centroide.
 */
function getPolygonCentroid(vertices) {
    let centroid = { x: 0, y: 0 };
    let signedArea = 0;
    let n = vertices.length;
    for (let i = 0; i < n; i++) {
        const p1 = vertices[i];
        const p2 = vertices[(i + 1) % n];
        const a = p1.x * p2.y - p2.x * p1.y;
        signedArea += a;
        centroid.x += (p1.x + p2.x) * a;
        centroid.y += (p1.y + p2.y) * a;
    }
    signedArea *= 0.5;
    centroid.x /= (6.0 * signedArea);
    centroid.y /= (6.0 * signedArea);
    return centroid;
}

/**
 * Tenta encontrar um ambiente fechado (polígono) a partir de um ponto de clique.
 * Usa um algoritmo de "flood fill" simplificado no grafo de paredes.
 * @param {object} startPoint - Ponto {x, y} onde o usuário clicou.
 */
function findAndCalcArea(startPoint) {
    // 1. Construir um grafo de todos os segmentos de parede
    const segments = [];
    chains.forEach(chain => {
        for (let i = 0; i < chain.length - 1; i++) {
            segments.push({ p1: chain[i], p2: chain[i + 1] });
        }
    });

    // 2. Encontrar o polígono de piso mais próximo que contém o ponto
    // Esta é uma heurística: assumimos que o usuário clica dentro de uma área de piso definida.
    // Se não houver pisos, a função não fará nada.
    let targetFloor = null;
    for (const floor of floors) {
        if (startPoint.x > Math.min(floor.x1, floor.x2) && startPoint.x < Math.max(floor.x1, floor.x2) &&
            startPoint.y > Math.min(floor.y1, floor.y2) && startPoint.y < Math.max(floor.y1, floor.y2)) {
            targetFloor = floor;
            break;
        }
    }

    if (!targetFloor) {
        showToast("Clique dentro de uma área com piso definido.", false);
        return;
    }

    // 3. Os vértices do piso formam nosso polígono
    const vertices = [
        { x: targetFloor.x1, y: targetFloor.y1 },
        { x: targetFloor.x2, y: targetFloor.y1 },
        { x: targetFloor.x2, y: targetFloor.y2 },
        { x: targetFloor.x1, y: targetFloor.y2 }
    ];

    // 4. Calcular área e centroide
    const area = calculatePolygonArea(vertices);
    const centroid = getPolygonCentroid(vertices);

    if (area > 0.1) {
        recordAction();
        // Adiciona um novo texto com a área
        texts.push({
            x: centroid.x, y: centroid.y,
            content: `${area.toFixed(2)} m²`,
            layerId: activeLayerId // Adiciona na camada ativa
        });
        saveLocal();
        draw();
        showToast(`Área calculada: ${area.toFixed(2)} m²`, true);
    } else {
        showToast("Não foi possível calcular a área.", false);
    }
}

// ==========================================
// 8. MATH & SNAPS
// ==========================================
function rotatePoint(px, py, cx, cy, a) { const c = Math.cos(a), s = Math.sin(a); return { x: cx + (px - cx) * c - (py - cy) * s, y: cy + (px - cx) * s + (py - cy) * c }; }
function toScreen(wx, wy) { const cx = width / 2, cy = height / 2, x = (wx * camera.zoom) + camera.x + cx, y = (wy * camera.zoom) + camera.y + cy, r = rotatePoint(x, y, cx, cy, camera.angle); return { x: r.x, y: cy + (r.y - cy) * camera.tilt }; }
function toWorld(sx, sy) { const cx = width / 2, cy = height / 2, uy = cy + (sy - cy) / camera.tilt, r = rotatePoint(sx, uy, cx, cy, -camera.angle); return { x: (r.x - cx - camera.x) / camera.zoom, y: (r.y - cy - camera.y) / camera.zoom }; }
function dist(p1, p2) {
    if (!p1 || !p2 || p1.x === undefined || p1.y === undefined || p2.x === undefined || p2.y === undefined || isNaN(p1.x) || isNaN(p1.y) || isNaN(p2.x) || isNaN(p2.y)) {
        return Infinity;
    }
    return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}
/**
 * Retorna um ponto em uma curva Bezier quadrática.
 * @param {object} p0 - Ponto inicial.
 * @param {object} p1 - Ponto de controle.
 * @param {object} p2 - Ponto final.
 * @param {number} t - Parâmetro de 0 a 1.
 */
function getQuadraticBezierPoint(p0, p1, p2, t) { const x = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x; const y = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y; return { x, y }; }
function applyOrtho(p1, p2) { return Math.abs(p2.x - p1.x) > Math.abs(p2.y - p1.y) ? { x: p2.x, y: p1.y } : { x: p1.x, y: p2.y }; }
function getClosestWall(wx, wy) {
    if (!Array.isArray(chains) || wx === undefined || wy === undefined || isNaN(wx) || isNaN(wy)) return null;
    let best = null, min = 0.5;
    chains.forEach((ch, ci) => {
        if (!Array.isArray(ch)) return;
        for (let i = 0; i < ch.length - 1; i++) {
            const p1 = ch[i], p2 = ch[i + 1];
            if (!p1 || !p2 || p1.x === undefined || p1.y === undefined || p2.x === undefined || p2.y === undefined) continue;
            const dx = p2.x - p1.x, dy = p2.y - p1.y, l2 = dx * dx + dy * dy;
            if (l2 === 0 || isNaN(l2)) continue;
            let t = ((wx - p1.x) * dx + (wy - p1.y) * dy) / l2;
            t = Math.max(0, Math.min(1, isNaN(t) ? 0.5 : t));
            const d = dist({ x: wx, y: wy }, { x: p1.x + t * dx, y: p1.y + t * dy });
            if (d < min) {
                min = d;
                best = { chainIdx: ci, segIdx: i, t: t, p1, p2 };
            }
        }
    });
    return best;
}

// Snaps Melhorados
function getSnapPoint(wx, wy, skipGuides = false) {
    if (!options.snaps) return { x: wx, y: wy, type: null };

    let best = { x: wx, y: wy };
    let min = SNAP_PIXELS / camera.zoom;
    let foundType = null;
    guideLines = [];

    const snapCandidates = [];
    const lastActivePoint = (activeChain && activeChain.length > 0) ? activeChain[activeChain.length - 1] : null;

    const isLastActivePoint = (p) => {
        if (!lastActivePoint) return false;
        // Compara por coordenadas para evitar problemas de referência de objeto
        return p.x === lastActivePoint.x && p.y === lastActivePoint.y;
    };

    // Coleta pontos de paredes finalizadas e itens
    chains.forEach(ch => {
        ch.forEach(p => snapCandidates.push({ p, type: 'END' }));
        for (let i = 0; i < ch.length - 1; i++) {
            if (!ch[i+1].arcControl) {
                snapCandidates.push({ p: { x: (ch[i].x + ch[i+1].x) / 2, y: (ch[i].y + ch[i+1].y) / 2 }, type: 'MID' });
            }
        }
    });
    items.forEach(it => snapCandidates.push({ p: { x: it.x, y: it.y }, type: 'CENTER' }));

    // Coleta pontos da parede ativa
    if (activeChain) {
        activeChain.forEach(p => {
            // Chave da correção: Não faz snap para o ponto DE ONDE você está desenhando.
            if (isLastActivePoint(p)) return;
            snapCandidates.push({ p, type: 'END' });
        });
        // Adiciona pontos médios para a parede ativa
        for (let i = 0; i < activeChain.length - 1; i++) {
            if (!activeChain[i+1].arcControl) {
                snapCandidates.push({ p: { x: (activeChain[i].x + activeChain[i+1].x) / 2, y: (activeChain[i].y + activeChain[i+1].y) / 2 }, type: 'MID' });
            }
        }
    }

    // Encontra o ponto de snap mais próximo
    for (const { p, type } of snapCandidates) {
        const d = dist({ x: wx, y: wy }, p);
        if (d < min) {
            min = d;
            best = { x: p.x, y: p.y };
            foundType = type;
        }
    }

    // Guias Inteligentes (Alinhamento)
    if (!skipGuides) {
        let alignX = null, alignY = null;
        const tol = (SNAP_PIXELS / camera.zoom);
        
        const checkAlign = (p) => {
            // Também exclui o último ponto ativo das guias de alinhamento
            if (isLastActivePoint(p)) return;
            
            if (alignX === null && Math.abs(p.x - wx) < tol) {
                alignX = p.x; best.x = p.x; guideLines.push({ type: 'V', val: p.x, from: p.y, to: wy });
            }
            if (alignY === null && Math.abs(p.y - wy) < tol) {
                alignY = p.y; best.y = p.y; guideLines.push({ type: 'H', val: p.y, from: p.x, to: wx });
            }
        };

        chains.forEach(ch => ch.forEach(p => checkAlign(p)));
        if(activeChain) activeChain.forEach(p => checkAlign(p));
        items.forEach(it => checkAlign({ x: it.x, y: it.y }));
    }

    activeSnap = foundType ? { x: best.x, y: best.y, type: foundType } : null;
    return best;
}

// O restante do código permanece inalterado

function checkSelection(wx, wy) {
    for (let i = 0; i < texts.length; i++) {
        if (isLayerLocked(texts[i].layerId || '2')) continue;
        if (dist({ x: wx, y: wy }, texts[i]) < 0.8) return { type: 'TEXT', index: i };
    }
    for (let i = 0; i < items.length; i++) {
        if (isLayerLocked(items[i].layerId || '1')) continue;
        if (dist({ x: wx, y: wy }, items[i]) < 0.5) return { type: 'ITEM', index: i };
    }
    for (let c = 0; c < chains.length; c++) {
        const ch = chains[c];
        if (isLayerLocked(ch.layerId || '0')) continue;
        for (let i = 0; i < ch.length - 1; i++) {
            const p1 = ch[i], p2 = ch[i + 1];
            const dx = p2.x - p1.x, dy = p2.y - p1.y, l2 = dx * dx + dy * dy;
            let t = ((wx - p1.x) * dx + (wy - p1.y) * dy) / l2; t = Math.max(0, Math.min(1, t));
            const d = dist({ x: wx, y: wy }, { x: p1.x + t * dx, y: p1.y + t * dy });
            if (d < 0.3) return { type: 'WALL', index: c };
        }
    }
    // Hosted Objs Selection
    for (let i = 0; i < hostedObjs.length; i++) {
        const h = hostedObjs[i];
        if (isLayerLocked(h.layerId || '0')) continue;
        const ch = chains[h.chainIdx];
        if (ch) {
            if (isLayerLocked(ch.layerId || '0')) continue;
            const p1 = ch[h.segIdx], p2 = ch[h.segIdx + 1];
            const dx = p2.x - p1.x, dy = p2.y - p1.y;
            const hx = p1.x + dx * h.t, hy = p1.y + dy * h.t;
            if (dist({ x: wx, y: wy }, { x: hx, y: hy }) < 0.5) return { type: 'HOSTED', index: i };
        }
    }

    for (let i = 0; i < floors.length; i++) {
        const f = floors[i];
        if (isLayerLocked(f.layerId || '0')) continue;
        if (wx >= Math.min(f.x1, f.x2) && wx <= Math.max(f.x1, f.x2) && wy >= Math.min(f.y1, f.y2) && wy <= Math.max(f.y1, f.y2)) return { type: 'FLOOR', index: i };
    }
    for (let i = 0; i < roofs.length; i++) {
        const r = roofs[i];
        if (isLayerLocked(r.layerId || '0')) continue;
        if (wx >= Math.min(r.x1, r.x2) && wx <= Math.max(r.x1, r.x2) && wy >= Math.min(r.y1, r.y2) && wy <= Math.max(r.y1, r.y2)) return { type: 'ROOF', index: i };
    }
    return null;
}

function selectBox(x1, y1, x2, y2) {
    const minX = Math.min(x1, x2), maxX = Math.max(x1, x2), minY = Math.min(y1, y2), maxY = Math.max(y1, y2);
    items.forEach((it, i) => { if (!isLayerLocked(it.layerId || '1') && it.x >= minX && it.x <= maxX && it.y >= minY && it.y <= maxY) selection.push({ type: 'ITEM', index: i }); });
    texts.forEach((t, i) => { if (!isLayerLocked(t.layerId || '2') && t.x >= minX && t.x <= maxX && t.y >= minY && t.y <= maxY) selection.push({ type: 'TEXT', index: i }); });
    floors.forEach((f, i) => {
        if (isLayerLocked(f.layerId || '0')) return;
        const fx = (f.x1 + f.x2) / 2, fy = (f.y1 + f.y2) / 2;
        if (fx >= minX && fx <= maxX && fy >= minY && fy <= maxY) selection.push({ type: 'FLOOR', index: i });
    });
    roofs.forEach((r, i) => {
        if (isLayerLocked(r.layerId || '0')) return;
        const rx = (r.x1 + r.x2) / 2, ry = (r.y1 + r.y2) / 2;
        if (rx >= minX && rx <= maxX && ry >= minY && ry <= maxY) selection.push({ type: 'ROOF', index: i });
    });
    chains.forEach((ch, i) => {
        if (isLayerLocked(ch.layerId || '0')) return;
        for (let p of ch) { if (p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY) { selection.push({ type: 'WALL', index: i }); break; } }
    });
}

function setupCADEvents() {
    canvas.addEventListener('mousedown', e => {
        isDragging = true; lastMouse = { x: e.clientX, y: e.clientY };
        if (e.altKey || e.button === 1) return; if (e.button !== 0) return;
        const worldPos = toWorld(e.clientX, e.clientY);

        if (activeTool === 'SELECT') {
            const hit = checkSelection(worldPos.x, worldPos.y);
            if (hit) {
                // Verifica se o item clicado pertence a um grupo
                const parentGroup = groups.find(g => g.some(member => member.type === hit.type && member.index === hit.index));

                const isSelected = selection.some(s => s.type === hit.type && s.index === hit.index);

                if (parentGroup) {
                    // Se pertence a um grupo, seleciona o grupo inteiro
                    if (!keys.Shift) { // A menos que Shift esteja pressionado
                        selection = [...parentGroup];
                    }
                } else {
                    // Comportamento normal de seleção
                    if (!isSelected) { if (!keys.Shift) selection = []; selection.push(hit); }
                }

                isMovingSelection = true; recordAction();
            } else { if (!keys.Shift) selection = []; boxStart = worldPos; }
            return;
        }

        // --- CORREÇÃO DA CADEIA DE IF/ELSE IF ---
        if (activeTool === 'CURVE') {
            const wall = getClosestWall(worldPos.x, worldPos.y);
            if (wall && wall.chainIdx !== undefined && wall.segIdx !== undefined) {
                if (isLayerLocked(chains[wall.chainIdx]?.layerId || '0')) { showToast("A camada desta parede está bloqueada.", false); return; }
                const chain = chains[wall.chainIdx];
                if (chain && Array.isArray(chain) && chain[wall.segIdx] && chain[wall.segIdx + 1]) {
                    const p1 = chain[wall.segIdx];
                    const p2 = chain[wall.segIdx + 1];
                    if (p1 && p2 && p1.x !== undefined && p1.y !== undefined && p2.x !== undefined && p2.y !== undefined) {
                        recordAction();
                        if (wall.isControlPoint) {
                            selection = [{ type: 'ARC_CONTROL', chainIdx: wall.chainIdx, segIdx: wall.segIdx }];
                        } else if (p2.arcControl) {
                            selection = [{ type: 'ARC_CONTROL', chainIdx: wall.chainIdx, segIdx: wall.segIdx }];
                        } else {
                            const midX = (p1.x + p2.x) / 2;
                            const midY = (p1.y + p2.y) / 2;
                            const dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy);
                            if (len > 0.001) {
                                const nx = -dy / len, ny = dx / len;
                                p2.arcControl = { x: midX + nx * 0.5, y: midY + ny * 0.5 };
                                selection = [{ type: 'ARC_CONTROL', chainIdx: wall.chainIdx, segIdx: wall.segIdx }];
                            }
                        }
                        isMovingSelection = true;
                    }
                }
            } else { showToast("Clique em um segmento de parede para curvar.", false); }
            return;
        } else if (activeTool === 'AREA') {
            findAndCalcArea(worldPos);
            setTool('SELECT'); // Volta para a ferramenta de seleção após o cálculo
            return;
        } else if (activeTool === 'RULER') {
            const snapPos = getSnapPoint(worldPos.x, worldPos.y);
            if (rulerPoints.length === 1) {
                rulerPoints.push(snapPos); // Segundo clique: finaliza a medição atual
            } else {
                rulerPoints = [snapPos]; // Primeiro clique (ou novo clique): inicia uma nova medição
            }
            return;
        } else if (activeTool === 'TRIM') {
            const wall = getClosestWall(worldPos.x, worldPos.y);
            if (wall) { trimWall(wall.chainIdx, wall.segIdx, worldPos); }
            else { showToast("Clique na parte da parede que deseja remover.", false); }
            return;
        } else if (activeTool === 'EXTEND') {
            const wall = getClosestWall(worldPos.x, worldPos.y);
            if (wall) { extendWall(wall.chainIdx, wall.segIdx, worldPos); }
            else { showToast("Clique em uma parede para estender.", false); }
            return;
        } else if (activeTool === 'SPLIT') {
            const wall = getClosestWall(worldPos.x, worldPos.y);
            if (wall) { splitWall(wall.chainIdx, wall.segIdx, wall.t); }
            return;
        } else if (activeTool === 'ERASER') { const sel = checkSelection(worldPos.x, worldPos.y); if (sel) { selection = [sel]; deleteSelection(); } return; }
        else if (activeTool === 'FLOOR') { if (isLayerLocked(activeLayerId)) { showToast("A camada ativa está bloqueada.", false); return; } recordAction(); activeFloorRect = { x1: worldPos.x, y1: worldPos.y, x2: worldPos.x, y2: worldPos.y, type: activeFloorType, layerId: activeLayerId }; return; }
        else if (activeTool === 'ROOF') { if (isLayerLocked(activeLayerId)) { showToast("A camada ativa está bloqueada.", false); return; } recordAction(); activeRoofRect = { x1: worldPos.x, y1: worldPos.y, x2: worldPos.x, y2: worldPos.y, type: 'GABLE', pitch: 30, layerId: activeLayerId }; return; }
        else if (activeTool === 'ITEM' && activeItemType) { if (isLayerLocked(activeLayerId)) { showToast("A camada ativa está bloqueada.", false); return; } recordAction(); items.push({ type: activeItemType, x: worldPos.x, y: worldPos.y, rotation: itemRotation, layerId: activeLayerId }); saveLocal(); return; } else if (['DOOR', 'WINDOW', 'ARCH', 'OUTLET', 'SWITCH', 'SOCKET'].includes(activeTool)) {
            if (isLayerLocked(activeLayerId)) { showToast("A camada ativa está bloqueada.", false); return; }
            const wall = getClosestWall(worldPos.x, worldPos.y);
            if (wall && wall.chainIdx !== undefined && wall.segIdx !== undefined) {
                if (isLayerLocked(chains[wall.chainIdx]?.layerId || '0')) { showToast("A camada desta parede está bloqueada.", false); return; }
                const ch = chains[wall.chainIdx];
                if (ch && Array.isArray(ch) && ch[wall.segIdx] && ch[wall.segIdx + 1]) {
                    recordAction();
                    const safeT = Math.max(0.01, Math.min(0.99, isNaN(wall.t) ? 0.5 : wall.t));
                    hostedObjs.push({ type: activeTool, chainIdx: wall.chainIdx, segIdx: wall.segIdx, t: safeT, isFlipped: false, layerId: activeLayerId });
                    saveLocal();
                }
            }
            return;
        } else if (['WALL', 'WIRE', 'PIPE'].includes(activeTool)) {
            if (isLayerLocked(activeLayerId)) { showToast("A camada ativa está bloqueada.", false); return; }
            if (!activeChain) recordAction();
            let p = getSnapPoint(worldPos.x, worldPos.y);
            if (keys.Shift && activeChain) p = applyOrtho(activeChain[activeChain.length - 1], p);
            if (!activeChain) { activeChain = [p]; activeChain.type = activeTool; activeChain.layerId = activeLayerId; }
            else activeChain.push(p);
            return;
        } else if (activeTool === 'TEXT') {
            if (isLayerLocked(activeLayerId)) { showToast("A camada ativa está bloqueada.", false); return; }
            recordAction(); const t = prompt("Texto:", "Sala"); if (t) { texts.push({ x: worldPos.x, y: worldPos.y, content: t, layerId: activeLayerId }); saveLocal(); }
            return;
        }
    });

    canvas.addEventListener('mousemove', e => {
        mouse.scX = e.clientX; mouse.scY = e.clientY; mouse.wX = toWorld(e.clientX, e.clientY).x; mouse.wY = toWorld(e.clientX, e.clientY).y;
        if (isDragging && (e.altKey || e.button === 1)) { camera.x += e.clientX - lastMouse.x; camera.y += e.clientY - lastMouse.y; lastMouse = { x: e.clientX, y: e.clientY }; return; }

        const currW = toWorld(e.clientX, e.clientY);
        const prevW = toWorld(lastMouse.x, lastMouse.y);
        const diffX = currW.x - prevW.x;
        const diffY = currW.y - prevW.y;

        if (activeTool === 'SELECT' && isMovingSelection && selection.length > 0) {
            selection.forEach(sel => {
                if (isObjectLocked(sel.type, sel.type === 'ARC_CONTROL' ? sel.chainIdx : sel.index)) return;
                if (sel.type === 'ITEM') { items[sel.index].x += diffX; items[sel.index].y += diffY; }
                else if (sel.type === 'TEXT') { texts[sel.index].x += diffX; texts[sel.index].y += diffY; }
                else if (sel.type === 'WALL' && chains[sel.index]) {
                    chains[sel.index].forEach(p => {
                        p.x += diffX;
                        p.y += diffY;
                        if (p.arcControl) {
                            p.arcControl.x += diffX;
                            p.arcControl.y += diffY;
                        }
                    });
                }
                else if (sel.type === 'FLOOR') { const f = floors[sel.index]; f.x1 += diffX; f.x2 += diffX; f.y1 += diffY; f.y2 += diffY; }
                else if (sel.type === 'ROOF') { const r = roofs[sel.index]; r.x1 += diffX; r.x2 += diffX; r.y1 += diffY; r.y2 += diffY; }
                else if (sel.type === 'HOSTED') {
                    const h = hostedObjs[sel.index];
                    const ch = chains[h.chainIdx];
                    if (ch) {
                        const p1 = ch[h.segIdx], p2 = ch[h.segIdx + 1];
                        const dx = p2.x - p1.x, dy = p2.y - p1.y;
                        const len2 = dx * dx + dy * dy;
                        if (len2 > 0) {
                            let newT = ((mouse.wX - p1.x) * dx + (mouse.wY - p1.y) * dy) / len2;
                            h.t = Math.max(0.1, Math.min(0.9, newT));
                        }
                    }
                }
                else if (sel.type === 'ARC_CONTROL') {
                    const chain = chains[sel.chainIdx];
                    if (chain && chain[sel.segIdx + 1]) {
                        const controlPoint = chain[sel.segIdx + 1].arcControl;
                        if (controlPoint) { controlPoint.x += diffX; controlPoint.y += diffY; }
                    }
                }
            });
        }
        if (isDragging && activeTool === 'FLOOR' && activeFloorRect) { let p = getSnapPoint(mouse.wX, mouse.wY); activeFloorRect.x2 = p.x; activeFloorRect.y2 = p.y; }
        if (isDragging && activeTool === 'ROOF' && activeRoofRect) { let p = getSnapPoint(mouse.wX, mouse.wY); activeRoofRect.x2 = p.x; activeRoofRect.y2 = p.y; }
        if (!isDragging) getSnapPoint(mouse.wX, mouse.wY); // Update snap points on hover
        lastMouse = { x: e.clientX, y: e.clientY };
    });

    canvas.addEventListener('mouseup', () => {
        if (activeTool === 'SELECT' && boxStart) { selectBox(boxStart.x, boxStart.y, mouse.wX, mouse.wY); boxStart = null; }
        if (activeTool === 'FLOOR' && activeFloorRect) { if (Math.abs(activeFloorRect.x1 - activeFloorRect.x2) > 0.1) { floors.push(activeFloorRect); saveLocal(); } activeFloorRect = null; }
        if (activeTool === 'ROOF' && activeRoofRect) { if (Math.abs(activeRoofRect.x1 - activeRoofRect.x2) > 0.1) { roofs.push(activeRoofRect); saveLocal(); } activeRoofRect = null; }
        
        // Se foi um movimento (drag), salva o estado. A seleção não deve ser limpa aqui.
        if (isMovingSelection) {
            saveLocal();
        }

        isMovingSelection = false; boxStart = null; isDragging = false;
    });
    // ... Keydown ...
    window.addEventListener('keydown', e => {
        // Impede atalhos de funcionarem ao digitar em inputs
        if (e.target.tagName.toLowerCase() === 'input') return;

        keys[e.key] = true; // Registra a tecla pressionada

        // Move a seleção com as setas do teclado
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            if (selection.length > 0) {
                e.preventDefault(); // Impede o scroll da página
                recordAction();

                const increment = e.shiftKey ? 0.01 : 0.1; // Incremento menor com Shift
                let dx = 0, dy = 0;

                switch (e.key) {
                    case 'ArrowUp': dy = -increment; break;
                    case 'ArrowDown': dy = increment; break;
                    case 'ArrowLeft': dx = -increment; break;
                    case 'ArrowRight': dx = increment; break;
                }

                selection.forEach(sel => {
                    if (isObjectLocked(sel.type, sel.type === 'ARC_CONTROL' ? sel.chainIdx : sel.index)) return;
                    if (sel.type === 'ITEM') { items[sel.index].x += dx; items[sel.index].y += dy; }
                    else if (sel.type === 'TEXT') { texts[sel.index].x += dx; texts[sel.index].y += dy; }
                    else if (sel.type === 'WALL' && chains[sel.index]) {
                        chains[sel.index].forEach(p => {
                            p.x += dx; p.y += dy;
                            if (p.arcControl) { p.arcControl.x += dx; p.arcControl.y += dy; }
                        });
                    }
                    else if (sel.type === 'FLOOR') { const f = floors[sel.index]; f.x1 += dx; f.x2 += dx; f.y1 += dy; f.y2 += dy; }
                    else if (sel.type === 'ROOF') { const r = roofs[sel.index]; r.x1 += dx; r.x2 += dx; r.y1 += dy; r.y2 += dy; }
                });

                saveLocal();
                draw();
                return; // Finaliza para não acionar outros atalhos
            }
        }

        // Atalhos com a tecla Ctrl (Salvar, Desfazer, Refazer)
        if (e.ctrlKey) {
            switch (e.key.toLowerCase()) {
                case 's': // Salvar Projeto
                    e.preventDefault(); // Impede a ação padrão do navegador (Salvar Página)
                    saveProject();
                    break;
                case 'z': // Desfazer
                    e.preventDefault();
                    undo();
                    break;
                case 'y': // Refazer
                    e.preventDefault();
                    redo();
                    break;
                case 'c': // Copiar
                    e.preventDefault();
                    copySelection();
                    window.copySelection();
                    break;
                case 'v': // Colar
                    e.preventDefault();
                    pasteFromClipboard();
                    window.pasteFromClipboard();
                    break;
                case 'g': // Agrupar
                    if (e.shiftKey) { // Desagrupar
                        e.preventDefault();
                        ungroupSelection();
                    } else { // Agrupar
                        e.preventDefault();
                        groupSelection();
                    }
                    break;
            }
        }

        if (e.key.toLowerCase() === 'b' && !e.ctrlKey && !e.metaKey) { // 'B' para alternar a Barra de Objetos
            e.preventDefault();
            toggleObjectBar();
        }

        if (e.key === 'Escape') {
            if (activeChain) {
                chains.push(activeChain);
                syncChainProperties();
                saveLocal();
            }
            activeChain = null;
            activeFloorRect = null;
            activeRoofRect = null; 
            setTool('SELECT');
        }
        if (e.key.toLowerCase() === 'r') {
            if (selection.length === 1 && selection[0].type === 'ARC_CONTROL') {
                showToast("Não é possível girar pontos de controle de arco diretamente.", false);
            } else {
                rotateSelection();
            }
        }
        if (e.key.toLowerCase() === 'w') setTool('WALL');
        if (e.key === 'Delete' || e.key === 'Backspace') { deleteSelection(); }
    });
    window.addEventListener('keyup', e => { keys[e.key] = false; });
    canvas.addEventListener('wheel', e => { e.preventDefault(); camera.zoom *= Math.exp(e.deltaY < 0 ? 0.1 : -0.1); });
}

// ==========================================
// 10. RENDER LOOP
// ==========================================
function isSelected(type, index) {
    return selection.some(s => s.type === type && s.index === index);
}

function draw() {
    if (!ctx) return;
    ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, width, height);
    if (options.grid) drawGrid();

    floors.forEach((f, i) => { if (isLayerVisible(f.layerId || '0')) drawRectObject(f, isSelected('FLOOR', i), 'FLOOR'); });
    if (activeTool === 'FLOOR' && activeFloorRect) drawRectObject(activeFloorRect, true, 'FLOOR');

    roofs.forEach((r, i) => { if (isLayerVisible(r.layerId || '0')) drawRectObject(r, isSelected('ROOF', i), 'ROOF'); });
    if (activeTool === 'ROOF' && activeRoofRect) drawRectObject(activeRoofRect, true, 'ROOF');

    chains.forEach((c, i) => { if (isLayerVisible(c.layerId || '0')) drawChainFill(c, isSelected('WALL', i)); });
    // O activeChain não tem layerId até ser finalizado, então não verificamos visibilidade aqui
    if (activeChain) {
        let snap = getSnapPoint(mouse.wX, mouse.wY); if (keys.Shift && activeChain.length > 0) snap = applyOrtho(activeChain[activeChain.length - 1], snap);
        drawChainFill([...activeChain, snap], true, activeTool);
    }

    hostedObjs.forEach((o, i) => drawHosted(o, isSelected('HOSTED', i)));

    if (['DOOR', 'WINDOW', 'ARCH', 'OUTLET', 'SWITCH', 'SOCKET'].includes(activeTool)) {
        const wall = getClosestWall(mouse.wX, mouse.wY);
        if (wall) {
            drawHosted({ type: activeTool, chainIdx: null, p1: wall.p1, p2: wall.p2, t: wall.t, isPreview: true }, false);
        }
    }

    items.forEach((it, i) => { if (isLayerVisible(it.layerId || '1')) drawItem(it, isSelected('ITEM', i)); });
    if (activeTool === 'ITEM' && activeItemType) { drawItem({ type: activeItemType, x: mouse.wX, y: mouse.wY, rotation: itemRotation, isPreview: true }, false); }

    if (options.dims && isLayerVisible('3')) { // Verifica se a camada de Cotas (ID 3) está visível
        chains.forEach(c => { if (isLayerVisible(c.layerId || '0')) drawChainDimensions(c); });
        if (['WALL', 'WIRE', 'PIPE'].includes(activeTool) && activeChain && activeChain.length > 0) {
            const pLast = activeChain[activeChain.length - 1];
            const pNext = getSnapPoint(mouse.wX, mouse.wY);
            if (keys.Shift) { const o = applyOrtho(pLast, pNext); drawDimensionLine(pLast, o, true); }
            else {
                drawDimensionLine(pLast, pNext, true);

                // ANGLE DISPLAY
                const dx = pNext.x - pLast.x;
                const dy = pNext.y - pLast.y;
                if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
                    let angleDeg = Math.atan2(dy, dx) * 180 / Math.PI;

                    // If we have a previous segment, calculate relative angle
                    if (activeChain.length >= 2) {
                        const pPrev = activeChain[activeChain.length - 2];
                        const dxPrev = pLast.x - pPrev.x;
                        const dyPrev = pLast.y - pPrev.y;
                        const anglePrev = Math.atan2(dyPrev, dxPrev) * 180 / Math.PI;
                        let diff = angleDeg - anglePrev;
                        // Normalize to -180..180
                        while (diff <= -180) diff += 360;
                        while (diff > 180) diff -= 360;
                        angleDeg = diff; // Show deviation from straight line
                    }

                    // Draw Angle Text
                    const midX = (pLast.x + pNext.x) / 2;
                    const midY = (pLast.y + pNext.y) / 2;
                    const s = toScreen(midX, midY);

                    ctx.fillStyle = COLORS.guide; // Gold color for angle
                    ctx.font = "bold 12px monospace";
                    ctx.strokeStyle = "rgba(0,0,0,0.8)";
                    ctx.lineWidth = 3;
                    const txt = Math.abs(angleDeg).toFixed(1) + "°";
                    ctx.strokeText(txt, s.x + 10, s.y - 20); // Offset slightly from dimension
                    ctx.fillText(txt, s.x + 10, s.y - 20);
                }
            }
        }
    }

    texts.forEach((t, i) => { if (isLayerVisible(t.layerId || '2')) drawText(t, isSelected('TEXT', i)); });

    // Desenha a ferramenta de medida (régua)
    if (activeTool === 'RULER' && rulerPoints.length > 0) {
        const startPoint = rulerPoints[0];
        const endPoint = rulerPoints.length === 2 ? rulerPoints[1] : getSnapPoint(mouse.wX, mouse.wY);
        drawDimensionLine(startPoint, endPoint, true);
    }

    drawOverlay();
    requestAnimationFrame(draw);
}

function drawChainFill(p, isSel, toolType) {
    if (p.length < 2) return;
    const s = p.map(x => toScreen(x.x, x.y));
    const type = p.type || toolType || 'WALL';

    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = (type === 'WALL' ? WALL_THICKNESS : (type === 'PIPE' ? 0.05 : 0.02)) * camera.zoom;

    const l = getLayer(p.layerId || '0');
    ctx.strokeStyle = isSel ? COLORS.wallSel : l.color;

    ctx.beginPath();
    ctx.moveTo(s[0].x, s[0].y);
    for (let k = 1; k < p.length; k++) {
        const pPrev = p[k - 1];
        const pCurr = p[k];
        if (pCurr.arcControl) {
            const scControl = toScreen(pCurr.arcControl.x, pCurr.arcControl.y);
            ctx.quadraticCurveTo(scControl.x, scControl.y, s[k].x, s[k].y);
        } else {
            ctx.lineTo(s[k].x, s[k].y);
        }
    }
    ctx.stroke();

    // Desenha o ponto de controle do arco se estiver selecionado
    const selArcControl = selection.find(s => s.type === 'ARC_CONTROL');
    if (selArcControl && selArcControl.chainIdx === p.chainIdx && p[selArcControl.segIdx + 1].arcControl) {
        drawArcControlPoint(p[selArcControl.segIdx], p[selArcControl.segIdx + 1], selArcControl.segIdx);
    }

}

function drawChainDimensions(points) { for (let i = 0; i < points.length - 1; i++) drawDimensionLine(points[i], points[i + 1]); }
function drawDimensionLine(p1, p2, isPreview = false) {
    const d = dist(p1, p2); if (d < 0.1) return;
    const scP1 = toScreen(p1.x, p1.y), scP2 = toScreen(p2.x, p2.y);
    const mid = { x: (scP1.x + scP2.x) / 2, y: (scP1.y + scP2.y) / 2 };
    ctx.save(); ctx.strokeStyle = isPreview ? '#00d2ff' : COLORS.guide; ctx.fillStyle = isPreview ? '#00d2ff' : COLORS.guide; ctx.lineWidth = 1;
    const angle = Math.atan2(scP2.y - scP1.y, scP2.x - scP1.x);
    ctx.translate(mid.x, mid.y); ctx.rotate(angle); if (Math.abs(angle) > Math.PI / 2) ctx.rotate(Math.PI);
    ctx.translate(0, -15);
    ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(d.toFixed(2) + 'm', 0, 0); ctx.restore();
}

function drawArcControlPoint(p1, p2, segIdx) {
    const control = p2.arcControl;
    if (!control) return;

    const scControl = toScreen(control.x, control.y);
    ctx.fillStyle = COLORS.smartGuide; // Cor para o ponto de controle
    ctx.beginPath();
    ctx.arc(scControl.x, scControl.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.selectionBorder;
    ctx.lineWidth = 1;
    ctx.stroke();
    // Linhas de guia para o ponto de controle
    const scP1 = toScreen(p1.x, p1.y);
    const scP2 = toScreen(p2.x, p2.y);
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(scP1.x, scP1.y);
    ctx.lineTo(scControl.x, scControl.y);
    ctx.lineTo(scP2.x, scP2.y);
    ctx.stroke();
    ctx.setLineDash([]);
}

function drawOverlay() {
    if (activeSnap && options.snaps) {
        const s = toScreen(activeSnap.x, activeSnap.y);
        ctx.strokeStyle = COLORS.snap; ctx.lineWidth = 2; ctx.beginPath();
        if (activeSnap.type === 'MID') { ctx.moveTo(s.x - 5, s.y + 5); ctx.lineTo(s.x, s.y - 5); ctx.lineTo(s.x + 5, s.y + 5); ctx.closePath(); }
        else { ctx.strokeRect(s.x - 5, s.y - 5, 10, 10); }
        ctx.stroke();
    }
    if (activeTool === 'SELECT' && boxStart && isDragging) {
        const s = toScreen(boxStart.x, boxStart.y); const e = toScreen(mouse.wX, mouse.wY);
        // Adicionado verificação de visibilidade para a caixa de seleção
        ctx.fillStyle = COLORS.selectionBox; ctx.strokeStyle = COLORS.selectionBorder;
        ctx.fillRect(s.x, s.y, e.x - s.x, e.y - s.y); ctx.strokeRect(s.x, s.y, e.x - s.x, e.y - s.y);
    }

    // Draw Smart Guides
    if (guideLines.length > 0) {
        ctx.strokeStyle = COLORS.smartGuide; ctx.lineWidth = 1; ctx.setLineDash([5, 5]); ctx.beginPath();
        guideLines.forEach(g => {
            if (g.type === 'V') { // Vertical
                const s1 = toScreen(g.val, g.from); const s2 = toScreen(g.val, g.to);
                ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y);
            } else {
                const s1 = toScreen(g.from, g.val); const s2 = toScreen(g.to, g.val);
                ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y);
            }
        });
        ctx.stroke(); ctx.setLineDash([]);
    }
}
function drawRectObject(r, isSel, objectType = 'FLOOR') {
    const w = [{ x: r.x1, y: r.y1 }, { x: r.x2, y: r.y1 }, { x: r.x2, y: r.y2 }, { x: r.x1, y: r.y2 }];
    const sc = w.map(p => toScreen(p.x, p.y));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sc[0].x, sc[0].y);
    ctx.lineTo(sc[1].x, sc[1].y);
    ctx.lineTo(sc[2].x, sc[2].y);
    ctx.lineTo(sc[3].x, sc[3].y);
    ctx.closePath();

    if (objectType === 'FLOOR') {
        if (patterns[r.type]) { ctx.fillStyle = patterns[r.type]; } else { ctx.fillStyle = 'rgba(100, 100, 100, 0.5)'; }
        ctx.fill();
    } else if (objectType === 'ROOF') {
        ctx.fillStyle = 'rgba(128, 0, 128, 0.3)'; // Purple for roof area
        ctx.fill();
        // Draw a dashed line to indicate ridge direction (for gable roof)
        const midY1 = toScreen(r.x1, (r.y1 + r.y2) / 2);
        const midY2 = toScreen(r.x2, (r.y1 + r.y2) / 2);
        ctx.beginPath();
        ctx.setLineDash([5, 5]);
        ctx.moveTo(midY1.x, midY1.y);
        ctx.lineTo(midY2.x, midY2.y);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
    }

    ctx.lineWidth = isSel ? 2 : 1;
    ctx.strokeStyle = isSel ? '#007acc' : 'rgba(255,255,255,0.2)';
    ctx.stroke();
    ctx.restore();
}
function drawText(t, isSel) {
    const sc = toScreen(t.x, t.y); ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = isSel ? COLORS.textSel : '#fff'; ctx.fillText(t.content, sc.x, sc.y);
}
function drawHosted(o, sel) {
    if (!o) return;
    if (o.layerId && !isLayerVisible(o.layerId)) return;
    let p1, p2, t; const size = o.type === 'DOOR' ? 0.9 : (o.type === 'WINDOW' ? 1.2 : 0.2);

    if (o.isPreview) { p1 = o.p1; p2 = o.p2; t = o.t; } else {
        if (o.chainIdx === undefined || o.segIdx === undefined) return;
        const ch = chains[o.chainIdx];
        if (!ch || !Array.isArray(ch) || o.segIdx < 0 || o.segIdx >= ch.length - 1) return;
        p1 = ch[o.segIdx]; p2 = ch[o.segIdx + 1]; t = o.t;
    }

    if (!p1 || !p2 || p1.x === undefined || p1.y === undefined || p2.x === undefined || p2.y === undefined || isNaN(p1.x) || isNaN(p1.y) || isNaN(p2.x) || isNaN(p2.y)) return;
    if (t === undefined || isNaN(t)) t = 0.5;

    let cx, cy, ux, uy;
    if (p2.arcControl) {
        const pt = getQuadraticBezierPoint(p1, p2.arcControl, p2, t);
        cx = pt.x; cy = pt.y;
        const tangentX = 2 * (1 - t) * (p2.arcControl.x - p1.x) + 2 * t * (p2.x - p2.arcControl.x);
        const tangentY = 2 * (1 - t) * (p2.arcControl.y - p1.y) + 2 * t * (p2.y - p2.arcControl.y);
        const tLen = Math.hypot(tangentX, tangentY);
        if (tLen > 0) { ux = tangentX / tLen; uy = tangentY / tLen; }
        else { ux = 1; uy = 0; }
    } else {
        cx = p1.x + (p2.x - p1.x) * t; cy = p1.y + (p2.y - p1.y) * t;
        const dx = p2.x - p1.x, dy = p2.y - p1.y, len = Math.hypot(dx, dy);
        if (len === 0 || isNaN(len)) return;
        ux = dx / len; uy = dy / len;
    }
    let nx = -uy, ny = ux; if (o.isFlipped) { nx = -nx; ny = -ny; }
    const halfSize = size / 2;
    const scS = toScreen(cx - ux * halfSize, cy - uy * halfSize), scE = toScreen(cx + ux * halfSize, cy + uy * halfSize);
    const strokeColor = sel ? COLORS.wallSel : (o.isPreview ? 'lime' : 'gold');

    if (o.type !== 'OUTLET') { ctx.beginPath(); ctx.moveTo(scS.x, scS.y); ctx.lineTo(scE.x, scE.y); ctx.lineWidth = (WALL_THICKNESS * camera.zoom) + 2; ctx.strokeStyle = COLORS.bg; ctx.stroke(); }

    if (o.type === 'DOOR') {
        const tip = { x: cx - ux * 0.5 + nx, y: cy - uy * 0.5 + ny }, scTip = toScreen(tip.x, tip.y);
        ctx.beginPath(); ctx.moveTo(scS.x, scS.y); ctx.lineTo(scTip.x, scTip.y); ctx.lineWidth = 3; ctx.strokeStyle = strokeColor; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(scTip.x, scTip.y);
        const mid = toScreen(cx - ux * halfSize + (nx + ux) * 0.7, cy - uy * halfSize + (ny + uy) * 0.7);
        ctx.quadraticCurveTo(mid.x, mid.y, scE.x, scE.y); ctx.lineWidth = 1; ctx.strokeStyle = '#fff'; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
    }
    else if (o.type === 'WINDOW') { ctx.beginPath(); ctx.moveTo(scS.x, scS.y); ctx.lineTo(scE.x, scE.y); ctx.lineWidth = 6; ctx.strokeStyle = '#87CEEB'; ctx.stroke(); }
    else if (o.type === 'OUTLET') {
        const scOff = toScreen(cx + nx * (WALL_THICKNESS / 2), cy + ny * (WALL_THICKNESS / 2));
        ctx.fillStyle = o.isPreview ? 'lime' : '#FFD700'; ctx.beginPath(); ctx.arc(scOff.x, scOff.y, 4, 0, Math.PI * 2); ctx.fill();
    }
}

function drawItem(it, isSelected) {
    const sc = toScreen(it.x, it.y); ctx.save(); ctx.translate(sc.x, sc.y); ctx.rotate(it.rotation + camera.angle); ctx.scale(1, camera.tilt);

    const line = it.isPreview ? '#0f0' : (isSelected ? '#007acc' : '#fff');
    ctx.fillStyle = '#333'; ctx.strokeStyle = line; ctx.lineWidth = isSelected ? 2.5 : 1.5; const z = camera.zoom;

    // Helper para desenhar um X dentro de um círculo (para lâmpadas)
    const drawLampSymbol = (radius) => {
        ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-radius * 0.7, -radius * 0.7); ctx.lineTo(radius * 0.7, radius * 0.7); ctx.moveTo(radius * 0.7, -radius * 0.7); ctx.lineTo(-radius * 0.7, radius * 0.7); ctx.stroke();
    };
    const box = (w, h) => { ctx.fillRect(-w / 2 * z, -h / 2 * z, w * z, h * z); ctx.strokeRect(-w / 2 * z, -h / 2 * z, w * z, h * z); };

    if (it.type === 'SWITCH') {
        ctx.beginPath(); ctx.arc(0, 0, 0.15 * z, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
    } else if (it.type === 'SOCKET') {
        ctx.beginPath(); ctx.arc(0, 0, 0.1 * z, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-0.05 * z, 0); ctx.lineTo(0.05 * z, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -0.05 * z); ctx.lineTo(0, 0.05 * z); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 0.2 * z, 0, Math.PI * 2); ctx.stroke();
    } else if (it.type === 'VALVE') {
        ctx.beginPath(); ctx.moveTo(-0.2 * z, -0.1 * z); ctx.lineTo(0.2 * z, 0.1 * z); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-0.2 * z, 0.1 * z); ctx.lineTo(0.2 * z, -0.1 * z); ctx.stroke();
    } else if (it.type === 'TAP') {
        ctx.fillStyle = '#00BFFF'; ctx.fillRect(-0.1 * z, -0.1 * z, 0.2 * z, 0.2 * z);
    } else if (it.type === 'LAMP') {
        drawLampSymbol(0.2 * z);
    }
    // Furniture
    else if (it.type === 'BED') { box(1.4, 1.9); ctx.beginPath(); ctx.moveTo(-0.7 * z, -0.5 * z); ctx.lineTo(0.7 * z, -0.5 * z); ctx.stroke(); }
    else if (it.type === 'sofa' || it.type === 'SOFA') { box(2.2, 0.8); ctx.strokeRect(-1.1 * z, -0.4 * z, 2.2 * z, 0.6 * z); }
    else if (it.type === 'TABLE') { ctx.beginPath(); ctx.arc(0, 0, 0.6 * z, 0, Math.PI * 2); ctx.stroke(); }
    else if (it.type === 'TOILET') { box(0.45, 0.7); ctx.beginPath(); ctx.arc(0, 0.1 * z, 0.18 * z, 0, Math.PI * 2); ctx.stroke(); }
    else if (it.type === 'SHOWER') { box(0.9, 0.9); ctx.beginPath(); ctx.moveTo(-0.45 * z, -0.45 * z); ctx.lineTo(0.45 * z, 0.45 * z); ctx.stroke(); }
    else if (it.type === 'WARDROBE') { box(1.5, 0.6); ctx.beginPath(); ctx.moveTo(0, -0.3 * z); ctx.lineTo(0, 0.3 * z); ctx.stroke(); }
    else if (it.type === 'TV') { box(1.2, 0.1); }
    else if (it.type === 'STOVE') { box(0.6, 0.6); ctx.beginPath(); ctx.arc(-0.15 * z, -0.15 * z, 0.1 * z, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0.15 * z, 0.15 * z, 0.1 * z, 0, Math.PI * 2); ctx.stroke(); }
    else if (it.type === 'FRIDGE') { box(0.7, 0.7); ctx.beginPath(); ctx.moveTo(-0.35 * z, 0); ctx.lineTo(0.35 * z, 0); ctx.stroke(); }
    else if (it.type.includes('SINK')) { box(1.2, 0.6); ctx.strokeRect(-0.4 * z, -0.2 * z, 0.8 * z, 0.4 * z); }

    else {
        ctx.fillRect(-0.5 * z, -0.5 * z, z, z); ctx.strokeRect(-0.5 * z, -0.5 * z, z, z);
    }
    ctx.restore();
}

function drawGrid() {
    const cx = width / 2, cy = height / 2, range = Math.ceil(width / camera.zoom / 2) + 2;
    const cw = toWorld(cx, cy);
    const sx = Math.floor(cw.x - range), ex = Math.floor(cw.x + range), sy = Math.floor(cw.y - range), ey = Math.floor(cw.y + range);
    ctx.lineWidth = 1; ctx.strokeStyle = COLORS.grid; ctx.beginPath();
    for (let x = sx; x <= ex; x++) { const p1 = toScreen(x, sy), p2 = toScreen(x, ey); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); }
    for (let y = sy; y <= ey; y++) { const p1 = toScreen(sx, y), p2 = toScreen(ex, y); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); }
    ctx.stroke();
}

// ==========================================
// 11. PAINEL DE PROPRIEDADES
// ==========================================
function updatePropertiesPanel() {
    const p = document.getElementById('properties-panel');
    const c = document.getElementById('prop-content');
    if (!p || !c) return;

    if (selection.length !== 1) { p.style.display = 'none'; return; }
    c.innerHTML = '';

    const sel = selection[0];
    const selIdx = sel.type === 'ARC_CONTROL' ? sel.chainIdx : sel.index;
    if (isObjectLocked(sel.type, selIdx)) { p.style.display = 'none'; return; }
    let obj = null;

    // Helper para input
    const addInput = (label, value, onChange, type = 'text') => {
        const row = document.createElement('div');
        row.style.display = 'flex'; row.style.flexDirection = 'column'; row.style.marginBottom = '5px';
        const lbl = document.createElement('label'); lbl.innerText = label; lbl.style.color = '#888'; lbl.style.marginBottom = '2px';
        const inp = document.createElement('input');
        inp.type = type; inp.value = value; inp.style.width = 'calc(100% - 10px)'; inp.style.background = 'rgba(0,0,0,0.2)';
        inp.style.border = '1px solid #444'; inp.style.color = 'white'; inp.style.padding = '4px'; inp.style.borderRadius = '4px';
        inp.onchange = (e) => onChange(e.target.value);
        row.appendChild(lbl); row.appendChild(inp); c.appendChild(row);
    };

    // Helper para Select
    const addSelect = (label, value, options, onChange) => {
        const row = document.createElement('div');
        row.style.display = 'flex'; row.style.flexDirection = 'column'; row.style.marginBottom = '5px';
        const lbl = document.createElement('label'); lbl.innerText = label; lbl.style.color = '#888'; lbl.style.marginBottom = '2px';
        const selBox = document.createElement('select');
        selBox.style.width = '100%'; selBox.style.background = 'rgba(0,0,0,0.2)'; selBox.style.border = '1px solid #444'; selBox.style.color = 'white'; selBox.style.padding = '4px'; selBox.style.borderRadius = '4px';

        options.forEach(opt => {
            const option = document.createElement('option');
            option.value = opt.value; option.innerText = opt.label;
            if (opt.value === value) option.selected = true;
            selBox.appendChild(option);
        });
        selBox.onchange = (e) => onChange(e.target.value);
        row.appendChild(lbl); row.appendChild(selBox); c.appendChild(row);
    };

    // Helper para Select de Layers
    const addLayerSelect = (currentId, onChange) => {
        const options = layers.map(l => ({ value: l.id, label: l.name }));
        addSelect("Camada", currentId, options, onChange);
    };

    const addSeparator = () => {
        const sep = document.createElement('hr');
        sep.style.borderColor = '#444';
        sep.style.margin = '10px 0';
        c.appendChild(sep);
    }

    const addBimInputs = (bimObject) => {
        if (!bimObject) return;
        addSeparator();
        const bimHeader = document.createElement('div');
        bimHeader.innerText = "Dados BIM";
        bimHeader.style.fontWeight = 'bold';
        bimHeader.style.color = '#ccc';
        bimHeader.style.marginBottom = '8px';
        c.appendChild(bimHeader);

        const ifcTypes = [
            { value: 'IfcWallStandardCase', label: 'IfcWallStandardCase' },
            { value: 'IfcBeam', label: 'IfcBeam' },
            { value: 'IfcSlab', label: 'IfcSlab' },
            { value: 'IfcFurnishingElement', label: 'IfcFurnishingElement' },
            { value: 'IfcDoor', label: 'IfcDoor' },
            { value: 'IfcWindow', label: 'IfcWindow' },
        ];

        addSelect("Tipo IFC", bimObject.ifcType || '', ifcTypes, (v) => { bimObject.ifcType = v; saveLocal(); });
        addInput("Material", bimObject.material || '', (v) => { bimObject.material = v; saveLocal(); });
        addInput("Custo (R$)", bimObject.cost || 0, (v) => { bimObject.cost = parseFloat(v) || 0; saveLocal(); }, 'number');
        addInput("Descrição", bimObject.description || '', (v) => { bimObject.description = v; saveLocal(); });
        addInput("Fabricante", bimObject.manufacturer || '', (v) => { bimObject.manufacturer = v; saveLocal(); });
        addInput("Modelo", bimObject.model || '', (v) => { bimObject.model = v; saveLocal(); });
        addInput("Resistência ao Fogo", bimObject.fireRating || '', (v) => { bimObject.fireRating = v; saveLocal(); });
        addInput("Isolamento Acústico", bimObject.acousticRating || '', (v) => { bimObject.acousticRating = v; saveLocal(); });
    }

    if (sel.type === 'ITEM') {
        obj = items[sel.index];
        if (!obj) { p.style.display = 'none'; return; }
        if (!obj.bimData) obj.bimData = {};
        addInput("Tipo", obj.type, (v) => { obj.type = v; saveLocal(); draw(); });
        addInput("Rotação (rad)", obj.rotation.toFixed(2), (v) => { obj.rotation = parseFloat(v); saveLocal(); draw(); });
        addLayerSelect(obj.layerId || '1', (v) => { obj.layerId = v; saveLocal(); draw(); });
        addBimInputs(obj.bimData);
    }
    else if (sel.type === 'ARC_CONTROL') {
        obj = chains[sel.chainIdx][sel.segIdx + 1].arcControl;
        addInput("X do Controle", obj.x.toFixed(2), (v) => { obj.x = parseFloat(v); saveLocal(); draw(); });
        addInput("Y do Controle", obj.y.toFixed(2), (v) => { obj.y = parseFloat(v); saveLocal(); draw(); });
    }
    else if (sel.type === 'TEXT') {
        obj = texts[sel.index];
        addInput("Conteúdo", obj.content, (v) => { obj.content = v; saveLocal(); draw(); });
        addLayerSelect(obj.layerId || '2', (v) => { obj.layerId = v; saveLocal(); draw(); updatePropertiesPanel(); });
    }
    else if (sel.type === 'WALL') {
        const chain = chains[sel.index];
        if (!chain.bimData) chain.bimData = {};
        addLayerSelect(chain.layerId || '0', (v) => { chain.layerId = v; saveLocal(); draw(); updatePropertiesPanel(); });
        addInput("Tipo (WALL/WIRE/PIPE)", chain.type || 'WALL', (v) => { chain.type = v; saveLocal(); draw(); });
        addBimInputs(chain.bimData);
    }
    else if (sel.type === 'FLOOR') {
        obj = floors[sel.index];
        if (!obj.bimData) obj.bimData = {};
        addInput("Tipo", obj.type, (v) => { obj.type = v; saveLocal(); draw(); });
        addLayerSelect(obj.layerId || '0', (v) => { obj.layerId = v; saveLocal(); draw(); updatePropertiesPanel(); });
        addBimInputs(obj.bimData);
    }
    else if (sel.type === 'HOSTED') {
        obj = hostedObjs[sel.index];
        if (!obj.bimData) obj.bimData = {};
        addInput("Invertido?", obj.isFlipped, (v) => { obj.isFlipped = (v === 'true'); saveLocal(); draw(); }, 'checkbox');
        addLayerSelect(obj.layerId || '0', (v) => { obj.layerId = v; saveLocal(); draw(); updatePropertiesPanel(); });
        addBimInputs(obj.bimData);
    } else {
        p.style.display = 'none';
        return;
    }

    p.style.display = 'block';
}

let lastSelHash = "";
function updatePropertiesPanelVisibility() {
    const hash = selection.map(s => s.type + s.index).join(',');
    if (hash !== lastSelHash) {
        lastSelHash = hash;
        updatePropertiesPanel();
    }
}

const originalDraw = draw;
draw = function () {
    originalDraw(); // Call the original draw function
    updatePropertiesPanelVisibility(); // Update properties panel on each draw cycle
};

// Global exposure


// Expose functions globally to ensure HTML access (outside draw loop)
window.setTool = setTool;
window.setItemTool = setItemTool;
window.setFloorTool = setFloorTool;
window.setRoofTool = setRoofTool;
window.toggleOption = toggleOption;
window.rotateSelection = rotateSelection;
window.toggleLayerPanel = toggleLayerPanel;
window.addLayer = addLayer;
window.saveProject = saveProject;
window.undo = undo;
window.redo = redo;
window.exportDXF = exportDXF;
window.toggleObjectBar = toggleObjectBar;
window.alignSelection = alignSelection;
window.printProject = printProject;
window.clearProject = clearProject;
window.camAction = camAction;
window.openLogoutModal = openLogoutModal;
window.loadProject = loadProject; // Make it accessible from HTML onchange

window.copySelection = copySelection;
window.pasteFromClipboard = pasteFromClipboard;

console.log("WebCAD Main Logic Loaded");