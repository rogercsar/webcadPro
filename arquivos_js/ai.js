// ==========================================
// VARIÁVEIS GLOBAIS DA IA
// ==========================================
let recognition;
let isListening = false;
let isThinking = false;

// ==========================================
// 1. HELPERS E TRADUÇÃO
// ==========================================
function getLang() { return localStorage.getItem('webcad_lang') || 'pt'; }

function getTxt(key) { 
    // Tenta pegar a tradução do lang.js, se falhar retorna a chave
    if(typeof translations !== 'undefined' && translations[getLang()]) {
        return translations[getLang()][key];
    }
    return key; 
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// ==========================================
// 2. CONFIGURAÇÃO DE VOZ (Web Speech API)
// ==========================================
if ('webkitSpeechRecognition' in window) {
    recognition = new webkitSpeechRecognition();
    recognition.continuous = false; // Para ao terminar de falar
    recognition.interimResults = false;
    recognition.lang = getLang() === 'pt' ? 'pt-BR' : 'en-US';

    recognition.onstart = function() {
        isListening = true;
        const btn = document.getElementById('mic-btn');
        if(btn) btn.classList.add('listening');
    };

    recognition.onend = function() {
        isListening = false;
        const btn = document.getElementById('mic-btn');
        if(btn) btn.classList.remove('listening');
    };

    recognition.onresult = function(event) {
        const transcript = event.results[0][0].transcript;
        addMessage(transcript, 'user');
        showTyping();
        // Delay para simular "pensamento"
        setTimeout(() => processCommand(transcript), 600);
    };
} else {
    console.warn("Navegador sem suporte a Web Speech API");
}

// ==========================================
// 3. INTERFACE DE USUÁRIO (CHAT)
// ==========================================
function toggleAI() { 
    const win = document.getElementById('ai-window'); 
    win.classList.toggle('open'); 
    if(win.classList.contains('open')) {
        setTimeout(() => {
            const input = document.getElementById('ai-text');
            if(input) input.focus();
        }, 300);
    }
}

function startListening() {
    if(!recognition) { alert("Navegador sem suporte a voz. Use Chrome/Edge."); return; }
    // Atualiza idioma caso o usuário tenha trocado
    recognition.lang = getLang() === 'pt' ? 'pt-BR' : 'en-US';
    
    if (isListening) recognition.stop();
    else recognition.start();
}

function handleEnter(e) { 
    if (e.key === 'Enter') sendText(); 
}

function sendText() {
    const input = document.getElementById('ai-text');
    const text = input.value.trim();
    if (text) {
        addMessage(text, 'user');
        input.value = '';
        showTyping();
        setTimeout(() => processCommand(text), 600);
    }
}

function addMessage(text, sender) {
    const container = document.getElementById('ai-msgs');
    if(!container) return;
    
    const div = document.createElement('div');
    div.className = `msg ${sender}`;
    div.innerText = text;
    
    // Insere antes do indicador de "digitando" se ele existir
    const typing = document.getElementById('ai-typing');
    if (typing && typing.parentNode === container) {
        container.insertBefore(div, typing);
    } else {
        container.appendChild(div);
    }
    
    container.scrollTop = container.scrollHeight;
}

function showTyping() {
    const typing = document.getElementById('ai-typing');
    if(typing) {
        typing.style.display = 'block';
        const container = document.getElementById('ai-msgs');
        container.scrollTop = container.scrollHeight;
    }
}

function hideTyping() { 
    const typing = document.getElementById('ai-typing');
    if(typing) typing.style.display = 'none'; 
}

// ==========================================
// 4. CÉREBRO DA IA (PROCESSAMENTO)
// ==========================================
function processCommand(text) {
    hideTyping();
    const lower = text.toLowerCase();
    
    // --- 1. MODO GERADOR DE CASA (Multi-Rooms) ---
    // Regex poderosa: Captura Nome + Largura + Separador + Altura
    // Ex: "Sala 4x5", "Cozinha de 3 por 3", "Quarto 3.5 x 4"
    const listPattern = /(sala|quarto|cozinha|banheiro|varanda|suíte|corredor|living|kitchen|bedroom|bath|room|garagem|escritório)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)[\s\x]+(?:por|by)?\s*(\d+(?:[.,]\d+)?)/gi;
    
    const allMatches = [...lower.matchAll(listPattern)];

    if (allMatches.length > 1) {
        // Se encontrou mais de um cômodo na frase
        addMessage("Gerando planta completa...", 'ai');
        
        const center = getCenterScreenWorld();
        // Posição inicial do cursor de desenho
        let cursorX = center.x - 5;
        let cursorY = center.y + 5;
        let maxHeightInRow = 0;
        let roomsInRow = 0;

        if(typeof recordAction === 'function') recordAction();

        allMatches.forEach(match => {
            const name = match[1];
            const w = parseFloat(match[2].replace(',', '.'));
            const h = parseFloat(match[3].replace(',', '.'));
            
            // Define piso baseado no nome
            let type = 'WOOD';
            if (name.includes('banheiro') || name.includes('cozinha') || name.includes('bath') || name.includes('kitchen') || name.includes('varanda')) {
                type = 'TILE';
            }

            // Desenha retângulo + Legenda
            drawRectDirect(w, h, cursorX, cursorY, type, capitalize(name));

            // Lógica de Grid Simples (Quebra linha se ficar muito largo)
            cursorX += w;
            if (h > maxHeightInRow) maxHeightInRow = h;
            roomsInRow++;

            // A cada 2 quartos ou se ficar muito longe, desce uma linha
            if (roomsInRow >= 2 || cursorX > center.x + 10) {
                cursorX = center.x - 5;
                cursorY -= maxHeightInRow;
                maxHeightInRow = 0;
                roomsInRow = 0;
            }
        });

        saveLocal();
        if(typeof draw === 'function') draw();
        
        reply("Casa gerada com sucesso!");
        return;
    }

    // --- 2. CÔMODO ÚNICO ---
    const singlePattern = /(sala|quarto|cozinha|banheiro|varanda|suíte|corredor|living|kitchen|bedroom|bath|room|garagem)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)[\s\x]+(?:por|by)?\s*(\d+(?:[.,]\d+)?)/;
    const matchRoom = lower.match(singlePattern);
    
    if (matchRoom) { 
        const name = matchRoom[1];
        const w = parseFloat(matchRoom[2].replace(',', '.'));
        const h = parseFloat(matchRoom[3].replace(',', '.'));
        drawRectAI(w, h, capitalize(name)); 
        reply(getTxt('ai_room_created')); 
        return; 
    }

    // --- 3. PAREDE AVULSA ---
    const matchWall = lower.match(/(?:parede|wall)\s+(?:de|of\s+)?(\d+(?:[.,]\d+)?)/);
    if (matchWall) { 
        drawWallAI(parseFloat(matchWall[1].replace(',', '.'))); 
        reply(getTxt('ai_wall_created')); 
        return; 
    }

    // --- 4. MOBILIÁRIO (Palavras-chave) ---
    const furnitureMap = {
        'cama': 'BED', 'bed': 'BED',
        'sofá': 'SOFA', 'sofa': 'SOFA', 'couch': 'SOFA',
        'mesa': 'TABLE', 'table': 'TABLE',
        'vaso': 'TOILET', 'privada': 'TOILET', 'toilet': 'TOILET',
        'geladeira': 'FRIDGE', 'refrigerador': 'FRIDGE', 'fridge': 'FRIDGE',
        'fogão': 'STOVE', 'stove': 'STOVE', 'cooktop': 'STOVE',
        'tv': 'TV', 'televisão': 'TV', 'television': 'TV',
        'armário': 'WARDROBE', 'guarda roupa': 'WARDROBE', 'wardrobe': 'WARDROBE',
        'pia': 'SINK_KITCHEN', 'kitchen sink': 'SINK_KITCHEN',
        'lavatório': 'SINK_BATH', 'bathroom sink': 'SINK_BATH',
        'chuveiro': 'SHOWER', 'box': 'SHOWER', 'shower': 'SHOWER',
        'máquina': 'WASHER', 'lavadora': 'WASHER'
    };

    for (const [key, type] of Object.entries(furnitureMap)) {
        if (lower.includes(key)) {
            addItemAI(type);
            reply(getTxt('ai_item_added'));
            return;
        }
    }

    // --- 5. ESTRUTURA (Portas/Janelas) ---
    if (lower.includes('porta') || lower.includes('door')) { addHostedAI('DOOR'); reply(getTxt('ai_hosted_added')); return; }
    if (lower.includes('janela') || lower.includes('window')) { addHostedAI('WINDOW'); reply(getTxt('ai_hosted_added')); return; }
    if (lower.includes('tomada') || lower.includes('outlet')) { addHostedAI('OUTLET'); reply(getTxt('ai_hosted_added')); return; }
    if (lower.includes('vão') || lower.includes('abertura')) { addHostedAI('ARCH'); reply("Vão livre criado."); return; }

    // --- 6. COMANDOS GERAIS ---
    if (lower.includes('limpar') || lower.includes('clear') || lower.includes('apagar tudo')) { 
        if(typeof clearProject === 'function') { clearProject(); reply(getTxt('ai_cleaned')); } 
        return; 
    }
    
    if (lower.includes('3d') || lower.includes('três d')) { 
        if(typeof open3D === 'function') { open3D(); reply(getTxt('ai_3d_opened')); } 
        return; 
    }
    
    if (lower.includes('2d') || lower.includes('planta')) {
        if(typeof close3D === 'function') { close3D(); reply("Voltando para 2D."); }
        return;
    }

    if (lower.includes('girar') || lower.includes('rotacionar') || lower.includes('rotate')) { 
        rotateSelection(); reply("Girado."); return; 
    }
    
    if (lower.includes('desfazer') || lower.includes('undo')) { undo(); reply("Desfeito."); return; }
    if (lower.includes('refazer') || lower.includes('redo')) { redo(); reply("Refeito."); return; }

    if (lower.includes('apagar') || lower.includes('deletar') || lower.includes('delete')) { 
        // Remove item selecionado ou o último criado
        if (selectedItemIndex !== -1) { 
            items.splice(selectedItemIndex, 1); selectedItemIndex=-1; 
            saveLocal(); draw(); reply("Apagado."); 
        } else if (items.length > 0) { 
            items.pop(); saveLocal(); draw(); reply("Último item removido."); 
        } else { 
            setTool('ERASER'); reply("Borracha ativa."); 
        }
        return;
    }

    // Se não entendeu nada
    reply(getTxt('ai_confused'));
}

function reply(text) { addMessage(text, 'ai'); }

// ==========================================
// 5. FUNÇÕES DE DESENHO (API INTERNA)
// ==========================================

function getCenterScreenWorld() {
    if (typeof camera === 'undefined') return { x: 0, y: 0 };
    const cx = -camera.x / camera.zoom;
    const cy = -camera.y / camera.zoom;
    return { x: cx, y: cy };
}

// Função Avançada: Desenha Retângulo + Piso + Texto
function drawRectDirect(w, h, startX, startY, floorType, label) {
    // 1. Paredes
    const newChain = [
        {x: startX, y: startY},
        {x: startX + w, y: startY},
        {x: startX + w, y: startY - h},
        {x: startX, y: startY - h},
        {x: startX, y: startY}
    ];
    chains.push(newChain);
    
    // 2. Piso
    floors.push({ x1: startX, y1: startY, x2: startX + w, y2: startY - h, type: floorType });

    // 3. Legenda (NOVO)
    if(label && typeof texts !== 'undefined') {
        texts.push({
            x: startX + (w / 2),
            y: startY - (h / 2),
            content: label
        });
    }
}

// Wrappers para comandos simples
function drawRectAI(w, h, label) {
    if(typeof recordAction === 'function') recordAction();
    const center = getCenterScreenWorld();
    let type = 'WOOD';
    // Lógica simples de piso
    if(label && (label.toLowerCase().includes('banheiro') || label.toLowerCase().includes('cozinha'))) type = 'TILE';
    
    drawRectDirect(w, h, center.x - (w/2), center.y + (h/2), type, label);
    saveLocal(); 
    if(typeof draw === 'function') draw();
}

function drawWallAI(len) {
    if(typeof recordAction === 'function') recordAction();
    let start;
    if (chains.length > 0) { 
        const lastChain = chains[chains.length-1]; 
        start = lastChain[lastChain.length-1]; 
    } else { 
        start = getCenterScreenWorld(); 
        chains.push([start]); 
    }
    const end = { x: start.x + len, y: start.y };
    if(chains.length > 0) chains[chains.length-1].push(end);
    saveLocal(); if(typeof draw === 'function') draw();
}

function addItemAI(type) {
    if(typeof recordAction === 'function') recordAction();
    const center = getCenterScreenWorld();
    items.push({ type: type, x: center.x, y: center.y, rotation: 0 });
    if(typeof activeTool !== 'undefined') activeTool = 'SELECT';
    selectedItemIndex = items.length - 1;
    saveLocal(); if(typeof draw === 'function') draw();
}

function addHostedAI(type) {
    if(chains.length === 0) { reply(getTxt('ai_need_walls')); return; }
    if(typeof recordAction === 'function') recordAction();
    const lastChainIdx = chains.length - 1;
    const lastChain = chains[lastChainIdx];
    const lastSegIdx = Math.max(0, lastChain.length - 2);
    hostedObjs.push({ type: type, chainIdx: lastChainIdx, segIdx: lastSegIdx, t: 0.5, isFlipped: false });
    saveLocal(); if(typeof draw === 'function') draw();
}