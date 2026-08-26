import { RoomInput, RoomZone } from '../lib/types';
import { generateZonedLayout, convertZonedLayoutToCADData } from './zoningEngine';
import { CadCanvasEngine } from './cadCanvasEngine';

export interface AiCommandResult {
  message: string;
  actionTaken?: 'ZONED_HOUSE_CREATED' | 'ROOM_CREATED' | 'ITEM_ADDED' | 'CLEAR' | 'HELP';
}

/**
 * Natural Language Processor & Voice AI Assistant Engine
 * Parses natural Portuguese & English requests for rooms, zoned houses, furniture, and vegetation.
 */
export function processAiPrompt(
  prompt: string,
  engine: CadCanvasEngine
): AiCommandResult {
  const text = prompt.toLowerCase().trim();

  // Pattern: "Sala 4x5, Quarto 3x4, Cozinha 3x3"
  const multiRoomPattern = /(sala|quarto|cozinha|banheiro|varanda|suíte|corredor|living|kitchen|bedroom|bath|room|garagem|escritório)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)[\s|x|X]+(?:por|by)?\s*(\d+(?:[.,]\d+)?)/gi;

  const matches = [...text.matchAll(multiRoomPattern)];

  if (matches.length > 1) {
    const roomInputs: RoomInput[] = matches.map((m, idx) => {
      const rawName = m[1].toLowerCase();
      const w = parseFloat(m[2].replace(',', '.'));
      const h = parseFloat(m[3].replace(',', '.'));

      let zone: RoomZone = 'social';
      if (['quarto', 'bedroom', 'suíte', 'escritório'].includes(rawName)) {
        zone = 'private';
      } else if (['cozinha', 'banheiro', 'bath', 'kitchen', 'garagem'].includes(rawName)) {
        zone = 'service';
      }

      return {
        id: `rm-${idx}`,
        name: m[1].charAt(0).toUpperCase() + m[1].slice(1),
        width: w,
        height: h,
        zone
      };
    });

    // Run Intelligent Room Zoning Engine!
    const layout = generateZonedLayout(roomInputs);
    const cadData = convertZonedLayoutToCADData(layout);

    engine.loadProjectData({
      chains: cadData.chains,
      floors: cadData.floors
    });

    return {
      message: `Planta inteligente gerada com sucesso! ${roomInputs.length} cômodos organizados por zonas (Social -> Privada -> Serviço).`,
      actionTaken: 'ZONED_HOUSE_CREATED'
    };
  }

  // Single Room check
  const singleRoomMatch = text.match(/(sala|quarto|cozinha|banheiro|varanda|suíte)\s+(?:de\s+)?(\d+(?:[.,]\d+)?)[\s|x|X]+(?:por|by)?\s*(\d+(?:[.,]\d+)?)/i);
  if (singleRoomMatch) {
    const name = singleRoomMatch[1];
    const w = parseFloat(singleRoomMatch[2].replace(',', '.'));
    const h = parseFloat(singleRoomMatch[3].replace(',', '.'));

    let zone: RoomZone = 'social';
    if (['quarto', 'suíte'].includes(name.toLowerCase())) zone = 'private';
    if (['cozinha', 'banheiro'].includes(name.toLowerCase())) zone = 'service';

    const layout = generateZonedLayout([{ name, width: w, height: h, zone }]);
    const cadData = convertZonedLayoutToCADData(layout);

    engine.chains.push(...cadData.chains);
    engine.floors.push(...cadData.floors);
    engine.saveStateToHistory();
    engine.render();

    return {
      message: `Cômodo ${name} (${w}x${h}m) criado e adicionado à planta.`,
      actionTaken: 'ROOM_CREATED'
    };
  }

  // Check Vegetation placement request
  if (text.includes('árvore') || text.includes('arvore') || text.includes('tree')) {
    engine.items.push({
      id: `veg-${Date.now()}`,
      type: 'TREE',
      x: 0,
      y: 0,
      rotation: 0
    });
    engine.saveStateToHistory();
    engine.render();
    return {
      message: 'Árvore 3D adicionada ao projeto.',
      actionTaken: 'ITEM_ADDED'
    };
  }

  if (text.includes('flor') || text.includes('planta') || text.includes('flower')) {
    engine.items.push({
      id: `veg-${Date.now()}`,
      type: 'FLOWER',
      x: 0,
      y: 0,
      rotation: 0
    });
    engine.saveStateToHistory();
    engine.render();
    return {
      message: 'Vaso de Flores 3D adicionado ao projeto.',
      actionTaken: 'ITEM_ADDED'
    };
  }

  // Clear command
  if (text.includes('limpar') || text.includes('clear')) {
    engine.chains = [];
    engine.floors = [];
    engine.items = [];
    engine.saveStateToHistory();
    engine.render();
    return {
      message: 'Projeto limpo.',
      actionTaken: 'CLEAR'
    };
  }

  return {
    message: 'Não consegui entender a instrução. Experimente: "Planta com Sala 5x4, Quarto 4x3, Cozinha 3x3" ou "Adicionar Árvore".',
    actionTaken: 'HELP'
  };
}
