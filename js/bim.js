// Funções para manipulação de dados BIM
console.log("Módulo BIM carregado.");

/**
 * Analisa a estrutura do projeto, identificando elementos estruturais.
 * Esta é uma implementação inicial.
 */
function analyzeStructure(objects) {
    if (typeof objects === 'undefined') {
        showToast("Erro: A lista de objetos do projeto não foi encontrada.", true);
        return;
    }

    showToast("Iniciando análise estrutural...");

    const walls = objects.filter(obj => obj.type === 'WALL');
    const unsupportedWalls = [];

    walls.forEach(wall => {
        if (!checkWallSupport(wall, walls)) {
            unsupportedWalls.push(wall);
        }
    });

    if (unsupportedWalls.length > 0) {
        let message = "Paredes sem suporte encontradas: \n";
        unsupportedWalls.forEach(wall => {
            message += `- Parede ID: ${wall.id}\n`;
        });
        showToast(message, true);
    } else {
        showToast("Análise concluída. Nenhuma parede sem suporte encontrada.", true);
    }
}

function checkWallSupport(wall, allWalls) {
    for (let otherWall of allWalls) {
        if (wall === otherWall) continue;
        if (checkIntersection(wall, otherWall)) {
            return true;
        }
    }
    return false;
}

function checkIntersection(wall1, wall2) {
    for (let i = 0; i < wall1.length - 1; i++) {
        for (let j = 0; j < wall2.length - 1; j++) {
            const p1 = wall1[i];
            const p2 = wall1[i + 1];
            const p3 = wall2[j];
            const p4 = wall2[j + 1];

            const denominator = ((p4.y - p3.y) * (p2.x - p1.x)) - ((p4.x - p3.x) * (p2.y - p1.y));
            if (denominator === 0) continue;

            const ua = (((p4.x - p3.x) * (p1.y - p3.y)) - ((p4.y - p3.y) * (p1.x - p3.x))) / denominator;
            const ub = (((p2.x - p1.x) * (p1.y - p3.y)) - ((p2.y - p1.y) * (p1.x - p3.x))) / denominator;

            if (ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1) {
                return true;
            }
        }
    }
    return false;
}

/**
 * Gera o Relatório Quantitativo e exibe no modal.
 */
function generateBIMReport(chains, chainProperties, hostedObjs, floors, items) {
    const contentDiv = document.getElementById('bim-report-content');
    const modal = document.getElementById('modal-bim-report');
    if (!contentDiv || !modal) return;

    let html = '<table style="width:100%; border-collapse: collapse; font-size:13px;">';
    html += '<thead style="background:#333; color:#fff;"><tr><th style="padding:8px; text-align:left;">Elemento</th><th style="padding:8px; text-align:left;">Tipo IFC</th><th style="padding:8px; text-align:left;">Material</th><th style="padding:8px; text-align:right;">Qtd/Área</th><th style="padding:8px; text-align:right;">Custo Unit.</th><th style="padding:8px; text-align:right;">Total (R$)</th></tr></thead><tbody>';

    let totalProjectCost = 0;

    // 1. PAREDES (Alvenaria)
    chains.forEach((chain, i) => {
        let len = 0;
        for(let j=0; j<chain.length-1; j++) {
            len += Math.hypot(chain[j+1].x - chain[j].x, chain[j+1].y - chain[j].y);
        }

        let openingsArea = 0;
        if (typeof hostedObjs !== 'undefined') {
            hostedObjs.forEach(obj => {
                if (obj.chainIdx === i) {
                    if (obj.type === 'DOOR') openingsArea += 0.9 * 2.1;
                    else if (obj.type === 'WINDOW') openingsArea += 1.2 * 1.1;
                    else if (obj.type === 'ARCH') openingsArea += 0.9 * 2.1;
                }
            });
        }

        const props = (typeof chainProperties !== 'undefined' && chainProperties[i]) ? chainProperties[i] : { height: 2.8, thickness: 0.2 };
        const height = props.height || 2.8;
        const thickness = props.thickness || 0.2;
        const grossArea = len * height;
        const area = Math.max(0, grossArea - openingsArea);
        const bim = chain.bimData || {};
        const costUnit = bim.cost || 0;
        const cost = area * costUnit;
        totalProjectCost += cost;

        if (cost > 0 || bim.material) {
             html += `<tr style="border-bottom:1px solid #444;">
                <td style="padding:8px;">Parede (ID ${i})</td>
                <td style="padding:8px;">${bim.ifcType || 'IfcWallStandardCase'}</td>
                <td style="padding:8px;">${bim.material || 'Padrão'}</td>
                <td style="padding:8px; text-align:right;">${area.toFixed(2)} m²</td>
                <td style="padding:8px; text-align:right;">${costUnit.toFixed(2)}</td>
                <td style="padding:8px; text-align:right;">${cost.toFixed(2)}</td>
            </tr>`;
        }
    });

    // 2. PISOS
    floors.forEach((f, i) => {
        const w = Math.abs(f.x2 - f.x1);
        const h = Math.abs(f.y2 - f.y1);
        const area = w * h;
        const bim = f.bimData || {};
        const costUnit = bim.cost || 0;
        const cost = area * costUnit;
        totalProjectCost += cost;

        html += `<tr style="border-bottom:1px solid #444;">
            <td style="padding:8px;">Piso (${f.type})</td>
            <td style="padding:8px;">${bim.ifcType || 'IfcSlab'}</td>
            <td style="padding:8px;">${bim.material || f.type}</td>
            <td style="padding:8px; text-align:right;">${area.toFixed(2)} m²</td>
            <td style="padding:8px; text-align:right;">${costUnit.toFixed(2)}</td>
            <td style="padding:8px; text-align:right;">${cost.toFixed(2)}</td>
        </tr>`;
    });

    // 3. MOBILIÁRIO E ITENS
    const itemGroups = {};
    items.forEach(it => {
        const type = it.type;
        if(!itemGroups[type]) itemGroups[type] = { count: 0, cost: 0, material: '', ifcType: '' };
        const bim = it.bimData || {};
        itemGroups[type].count++;
        itemGroups[type].cost += (bim.cost || 0);
        if(bim.material) itemGroups[type].material = bim.material;
        if(bim.ifcType) itemGroups[type].ifcType = bim.ifcType;
    });

    for (const [type, data] of Object.entries(itemGroups)) {
        totalProjectCost += data.cost;
        html += `<tr style="border-bottom:1px solid #444;">
            <td style="padding:8px;">Item: ${type}</td>
            <td style="padding:8px;">${data.ifcType || 'IfcFurnishingElement'}</td>
            <td style="padding:8px;">${data.material || '-'}</td>
            <td style="padding:8px; text-align:right;">${data.count} un</td>
            <td style="padding:8px; text-align:right;">-</td>
            <td style="padding:8px; text-align:right;">${data.cost.toFixed(2)}</td>
        </tr>`;
    }

    // TOTAL GERAL
    html += `<tr style="background:#007acc; color:white; font-weight:bold; font-size:1.1em;">
        <td style="padding:10px;" colspan="5">CUSTO TOTAL ESTIMADO</td>
        <td style="padding:10px; text-align:right;">R$ ${totalProjectCost.toFixed(2)}</td>
    </tr>`;

    html += '</tbody></table>';
    contentDiv.innerHTML = html;
    modal.style.display = 'flex';
}

function printBIMReport() {
    const content = document.getElementById('bim-report-content').innerHTML;
    const win = window.open('', '', 'width=800,height=600');
    win.document.write('<html><head><title>Relatório BIM</title>');
    win.document.write('<style>body{font-family:sans-serif;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #ccc;padding:8px;} th{background:#eee;}</style>');
    win.document.write('</head><body>');
    win.document.write('<h2>Relatório Quantitativo - WebCAD</h2>');
    win.document.write(content);
    win.document.write('</body></html>');
    win.document.close();
    win.print();
}

function exportBIMCSV(chains, chainProperties, hostedObjs, floors, items) {
    let csvContent = "Elemento;Tipo IFC;Material;Qtd/Area;Custo Unit.;Total (R$);Descrição;Fabricante;Modelo;Resistência ao Fogo;Isolamento Acústico\n";
    let totalProjectCost = 0;

    // 1. PAREDES
    chains.forEach((chain, i) => {
        let len = 0;
        for(let j=0; j<chain.length-1; j++) {
            len += Math.hypot(chain[j+1].x - chain[j].x, chain[j+1].y - chain[j].y);
        }

        let openingsArea = 0;
        if (typeof hostedObjs !== 'undefined') {
            hostedObjs.forEach(obj => {
                if (obj.chainIdx === i) {
                    if (obj.type === 'DOOR') openingsArea += 0.9 * 2.1;
                    else if (obj.type === 'WINDOW') openingsArea += 1.2 * 1.1;
                    else if (obj.type === 'ARCH') openingsArea += 0.9 * 2.1;
                }
            });
        }

        const props = (typeof chainProperties !== 'undefined' && chainProperties[i]) ? chainProperties[i] : { height: 2.8, thickness: 0.2 };
        const height = props.height || 2.8;
        const thickness = props.thickness || 0.2;
        const grossArea = len * height;
        const area = Math.max(0, grossArea - openingsArea);
        const bim = chain.bimData || {};
        const costUnit = bim.cost || 0;
        const cost = area * costUnit;
        totalProjectCost += cost;

        if (cost > 0 || bim.material) {
            csvContent += `Parede (ID ${i});${bim.ifcType || 'IfcWallStandardCase'};${bim.material || 'Padrão'};${area.toFixed(2).replace('.',',')};${costUnit.toFixed(2).replace('.',',')};${cost.toFixed(2).replace('.',',')};${bim.description || ''};${bim.manufacturer || ''};${bim.model || ''};${bim.fireRating || ''};${bim.acousticRating || ''}\n`;
        }
    });

    // 2. PISOS
    floors.forEach((f, i) => {
        const w = Math.abs(f.x2 - f.x1);
        const h = Math.abs(f.y2 - f.y1);
        const area = w * h;
        const bim = f.bimData || {};
        const costUnit = bim.cost || 0;
        const cost = area * costUnit;
        totalProjectCost += cost;
        
        csvContent += `Piso (${f.type});${bim.ifcType || 'IfcSlab'};${bim.material || f.type};${area.toFixed(2).replace('.',',')};${costUnit.toFixed(2).replace('.',',')};${cost.toFixed(2).replace('.',',')};${bim.description || ''};${bim.manufacturer || ''};${bim.model || ''};${bim.fireRating || ''};${bim.acousticRating || ''}\n`;
    });

    // 3. ITENS
    const itemGroups = {};
    items.forEach(it => {
        const type = it.type;
        if(!itemGroups[type]) itemGroups[type] = { count: 0, cost: 0, material: '', ifcType: '', description: '', manufacturer: '', model: '', fireRating: '', acousticRating: '' };
        const bim = it.bimData || {};
        itemGroups[type].count++;
        itemGroups[type].cost += (bim.cost || 0);
        if(bim.material) itemGroups[type].material = bim.material;
        if(bim.ifcType) itemGroups[type].ifcType = bim.ifcType;
        if(bim.description) itemGroups[type].description = bim.description;
        if(bim.manufacturer) itemGroups[type].manufacturer = bim.manufacturer;
        if(bim.model) itemGroups[type].model = bim.model;
        if(bim.fireRating) itemGroups[type].fireRating = bim.fireRating;
        if(bim.acousticRating) itemGroups[type].acousticRating = bim.acousticRating;
    });

    for (const [type, data] of Object.entries(itemGroups)) {
        totalProjectCost += data.cost;
        csvContent += `Item: ${type};${data.ifcType || 'IfcFurnishingElement'};${data.material || '-'};${data.count};-;-;${data.cost.toFixed(2).replace('.',',')};${data.description || ''};${data.manufacturer || ''};${data.model || ''};${data.fireRating || ''};${data.acousticRating || ''}\n`;
    }

    // Linha de Total
    csvContent += `TOTAL GERAL;;;;;;;;;;\n`;

    // Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "relatorio_bim.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function detectClashes(objects) {
    const walls = objects.filter(obj => obj.type === 'WALL');
    const pipes = objects.filter(obj => obj.type === 'PIPE');
    const clashes = [];

    walls.forEach(wall => {
        pipes.forEach(pipe => {
            if (checkIntersection(wall, pipe)) {
                clashes.push({ wall: wall, pipe: pipe });
            }
        });
    });

    if (clashes.length > 0) {
        let message = "Conflitos encontrados: \n";
        clashes.forEach(clash => {
            message += `- Parede ID: ${clash.wall.id} colide com Tubo ID: ${clash.pipe.id}\n`;
        });
        showToast(message, true);
    } else {
        showToast("Nenhum conflito encontrado.", true);
    }
}

// Expor globalmente
window.generateBIMReport = generateBIMReport;
window.printBIMReport = printBIMReport;
window.exportBIMCSV = exportBIMCSV;
window.detectClashes = detectClashes;
