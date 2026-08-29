import {
  ToolType,
  WallChain,
  HostedObject,
  FloorPolygon,
  ItemObject,
  WireOrPipe,
  Point2D,
  FloorType,
  Layer,
  RoofPolygon,
  RoofType,
  ProjectType,
  BimMetadata,
  CadLine,
  CadPolyline,
  CadCircle,
  CadArc,
  CadEllipse,
  CadHatch,
  CadDimension,
  CadAnnotation,
  SheetLayout,
  Viewport,
  OsnapSnapPoint,
  OsnapType,
  HatchPattern,
  PaperSize,
  PaperOrientation
} from '../lib/types';
import { getCustomItemsFromDB } from '../lib/storage';

export interface TextObject {
  id: string;
  x: number;
  y: number;
  label: string;
  layerId?: string;
  fontSize?: number;
  rotation?: number;
}

export interface CanvasState {
  currentTool: ToolType;
  gridVisible: boolean;
  dimsVisible: boolean;
  snapToGrid: boolean;
  orthoEnabled: boolean;
  osnapEnabled: boolean;
  activeSpace: 'MODEL' | 'PAPER';
  activeSheetId: string;
  activeViewportId: string | null;
  isLibraryVisible: boolean;
  isLayerPanelVisible: boolean;
  activeLayerId: string;
  gridSize: number; // in meters (Model) or mm (Paper)
  zoom: number; // scale factor
  pan: Point2D;
  paperZoom: number;
  paperPan: Point2D;
  selectedItemIndex: number;
  selectedChainIndex: number;
  selectedFloorIndex: number;
  selectedRoofIndex: number;
  selectedTextIndex: number;
  selectedHostedIndex: number;
  selectedLineIndex: number;
  selectedPolylineIndex: number;
  selectedCircleIndex: number;
  selectedArcIndex: number;
  selectedHatchIndex: number;
  selectedDimIndex: number;
  selectedAnnotationIndex: number;
  selectedViewportIndex: number;
  selectedItemIndices: number[];
  selectedChainIndices: number[];
  selectedTextIndices: number[];
  selectedLineIndices: number[];
  clipboardItem?: ItemObject;
  history: Array<any>;
  historyIndex: number;
}

// Paper format dimensions in millimeters
export const PAPER_SIZES_MM: Record<PaperSize, { width: number; height: number }> = {
  A0: { width: 1189, height: 841 },
  A1: { width: 841, height: 594 },
  A2: { width: 594, height: 420 },
  A3: { width: 420, height: 297 },
  A4: { width: 210, height: 297 }
};

export class CadCanvasEngine {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;

  // Architectural Model Space Entities
  public chains: WallChain[] = [];
  public chainProperties: Record<number, { height: number; thickness: number; texture?: string }> = {};
  public hostedObjs: HostedObject[] = [];
  public floors: FloorPolygon[] = [];
  public items: ItemObject[] = [];
  public wiresPipes: WireOrPipe[] = [];
  public texts: TextObject[] = [];
  public roofs: RoofPolygon[] = [];

  // AutoCAD 2D Drafting Entities
  public lines: CadLine[] = [];
  public polylines: CadPolyline[] = [];
  public circles: CadCircle[] = [];
  public arcs: CadArc[] = [];
  public ellipses: CadEllipse[] = [];
  public hatches: CadHatch[] = [];
  public dimensions: CadDimension[] = [];
  public annotations: CadAnnotation[] = [];

  // Paper Space & Sheet Layouts
  public sheetLayouts: SheetLayout[] = [
    {
      id: 'sheet-default-1',
      name: 'Prancha 01 - Plantas & Detalhes',
      size: 'A1',
      orientation: 'LANDSCAPE',
      margins: { top: 10, bottom: 10, left: 25, right: 10 },
      viewports: [
        {
          id: 'vp-1',
          type: '2D_PLAN',
          x: 35,
          y: 20,
          width: 520,
          height: 380,
          scaleRatio: 50,
          scaleName: '1:50',
          targetPoint: { x: 5, y: 5 },
          locked: false,
          active: false
        },
        {
          id: 'vp-2',
          type: '2D_PLAN',
          x: 570,
          y: 20,
          width: 250,
          height: 220,
          scaleRatio: 100,
          scaleName: '1:100',
          targetPoint: { x: 5, y: 5 },
          locked: false,
          active: false
        }
      ],
      titleBlockData: {
        projectTitle: 'Projeto Arquitetônico Residencial',
        clientName: 'Cliente Padrão',
        authorName: 'Arquiteto / Eng. Responsável',
        technicalReg: 'CAU/CREA 123456-D',
        date: new Date().toLocaleDateString('pt-BR'),
        scaleText: '1:50 / 1:100',
        sheetNumber: '01',
        sheetTotal: '01',
        contentDescription: 'Planta Baixa Pavimento Térreo e Esquemas Técnicos'
      }
    }
  ];

  // Standard AutoCAD Layers
  public layers: Layer[] = [
    { id: 'layer-alvenaria', name: 'Alvenaria / Paredes', visible: true, locked: false, color: '#e4e4e7' },
    { id: 'layer-esquadrias', name: 'Esquadrias', visible: true, locked: false, color: '#38bdf8' },
    { id: 'layer-linhas', name: 'Linhas 2D', visible: true, locked: false, color: '#a1a1aa' },
    { id: 'layer-cotas', name: 'Cotas & Dimensões', visible: true, locked: false, color: '#f59e0b' },
    { id: 'layer-texto', name: 'Textos & Anotações', visible: true, locked: false, color: '#06b6d4' },
    { id: 'layer-hachuras', name: 'Hachuras', visible: true, locked: false, color: '#71717a' },
    { id: 'layer-mobiliario', name: 'Mobiliário', visible: true, locked: false, color: '#10b981' },
    { id: 'layer-eletrica', name: 'Inst. Elétrica', visible: true, locked: false, color: '#eab308' },
    { id: 'layer-hidraulica', name: 'Inst. Hidráulica', visible: true, locked: false, color: '#3b82f6' },
    { id: 'layer-vegetacao', name: 'Vegetação & Terreno', visible: true, locked: false, color: '#22c55e' }
  ];

  public state: CanvasState = {
    currentTool: 'SELECT',
    gridVisible: true,
    dimsVisible: true,
    snapToGrid: true,
    orthoEnabled: false,
    osnapEnabled: true,
    activeSpace: 'MODEL',
    activeSheetId: 'sheet-default-1',
    activeViewportId: null,
    isLibraryVisible: true,
    isLayerPanelVisible: false,
    activeLayerId: 'layer-alvenaria',
    gridSize: 0.5,
    zoom: 40,
    pan: { x: 450, y: 320 },
    paperZoom: 1.2,
    paperPan: { x: 300, y: 150 },
    selectedItemIndex: -1,
    selectedChainIndex: -1,
    selectedFloorIndex: -1,
    selectedRoofIndex: -1,
    selectedTextIndex: -1,
    selectedHostedIndex: -1,
    selectedLineIndex: -1,
    selectedPolylineIndex: -1,
    selectedCircleIndex: -1,
    selectedArcIndex: -1,
    selectedHatchIndex: -1,
    selectedDimIndex: -1,
    selectedAnnotationIndex: -1,
    selectedViewportIndex: -1,
    selectedItemIndices: [],
    selectedChainIndices: [],
    selectedTextIndices: [],
    selectedLineIndices: [],
    history: [],
    historyIndex: -1
  };

  // Live Drawing State
  public currentDrawingPoints: Point2D[] = [];
  public mouseWorldPos: Point2D = { x: 0, y: 0 };
  public currentOsnap: OsnapSnapPoint | null = null;
  public commandPromptText: string = 'Comando: Digite um comando ou atalho (L, REC, C, TRIM, DIM...)';
  public commandHistory: string[] = [];

  // Interaction tracking
  private isPanning = false;
  private isDraggingItem = false;
  private isDraggingText = false;
  private isDraggingFloor = false;
  private isDraggingRoof = false;
  private isDraggingHosted = false;
  private isDraggingLine = false;
  private isDraggingViewport = false;
  private isSelectingBox = false;
  private selectionBoxStart: Point2D | null = null;
  private selectionBoxEnd: Point2D | null = null;
  private dragOffset: Point2D = { x: 0, y: 0 };
  private lastMousePos: Point2D = { x: 0, y: 0 };
  private activeWireOrPipePoints: Point2D[] = [];
  public rulerPoints: Point2D[] = [];

  // Modify Tool Temporary State
  public modifyPickState: {
    sourceEntity?: any;
    sourceType?: string;
    targetEntity?: any;
    basePoint?: Point2D;
    step?: number;
    distance?: number;
  } = {};

  // Custom Callbacks
  public onPromptRequest?: (title: string, message: string, defaultVal: string, cb: (val: string) => void) => void;
  public onAlertRequest?: (title: string, message: string) => void;
  private onStateChangeCallback?: () => void;

  constructor(canvas: HTMLCanvasElement, onStateChange?: () => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onStateChangeCallback = onStateChange;

    this.saveStateToHistory();
    this.render();
  }

  private notifyStateChange() {
    if (this.onStateChangeCallback) {
      this.onStateChangeCallback();
    }
  }

  public toggleLayerVisibility(layerId: string) {
    const layer = this.layers.find((l) => l.id === layerId);
    if (layer) {
      layer.visible = !layer.visible;
      this.notifyStateChange();
      this.render();
    }
  }

  public toggleLayerLock(layerId: string) {
    const layer = this.layers.find((l) => l.id === layerId);
    if (layer) {
      layer.locked = !layer.locked;
      this.notifyStateChange();
      this.render();
    }
  }

  public setLayerColor(layerId: string, color: string) {
    const layer = this.layers.find((l) => l.id === layerId);
    if (layer) {
      layer.color = color;
      this.notifyStateChange();
      this.render();
    }
  }

  public addLayer(name?: string) {
    const newId = `layer-${Date.now()}`;
    this.layers.push({
      id: newId,
      name: name || `Camada ${this.layers.length + 1}`,
      visible: true,
      locked: false,
      color: '#06b6d4'
    });
    this.state.activeLayerId = newId;
    this.notifyStateChange();
    this.render();
  }

  public injectVectorizedChains(newChains: WallChain[], clearExisting: boolean = false) {
    if (clearExisting) {
      this.chains = [];
      this.chainProperties = {};
      this.hostedObjs = [];
    }
    newChains.forEach((chain) => {
      const idx = this.chains.length;
      this.chains.push(chain);
      this.chainProperties[idx] = { height: 2.8, thickness: 0.2 };
    });
    this.saveStateToHistory();
    this.render();
    this.notifyStateChange();
  }

  public addRoofOverBuilding(type: RoofType = 'HIPPED', pitch: number = 30, overhang: number = 0.5) {
    if (this.chains.length === 0) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    this.chains.forEach((ch) => {
      ch.forEach((pt) => {
        minX = Math.min(minX, pt.x);
        minY = Math.min(minY, pt.y);
        maxX = Math.max(maxX, pt.x);
        maxY = Math.max(maxY, pt.y);
      });
    });

    if (minX !== Infinity && maxX !== -Infinity) {
      this.roofs.push({
        id: `roof-${Date.now()}`,
        x1: minX - overhang,
        y1: minY - overhang,
        x2: maxX + overhang,
        y2: maxY + overhang,
        roofType: type,
        pitch,
        overhang
      });
      this.saveStateToHistory();
      this.render();
      this.notifyStateChange();
    }
  }

  public alignSelection(alignType: 'left' | 'right' | 'top' | 'bottom' | 'h-center' | 'v-center') {
    if (this.state.selectedItemIndices.length < 2) return;
    const selectedItems = this.state.selectedItemIndices.map((i) => this.items[i]).filter(Boolean);
    if (selectedItems.length === 0) return;

    if (alignType === 'left') {
      const minX = Math.min(...selectedItems.map((it) => it.x));
      selectedItems.forEach((it) => (it.x = minX));
    } else if (alignType === 'right') {
      const maxX = Math.max(...selectedItems.map((it) => it.x));
      selectedItems.forEach((it) => (it.x = maxX));
    } else if (alignType === 'top') {
      const minY = Math.min(...selectedItems.map((it) => it.y));
      selectedItems.forEach((it) => (it.y = minY));
    } else if (alignType === 'bottom') {
      const maxY = Math.max(...selectedItems.map((it) => it.y));
      selectedItems.forEach((it) => (it.y = maxY));
    }
    this.saveStateToHistory();
    this.notifyStateChange();
    this.render();
  }

  public toggleOption(opt: 'grid' | 'dims') {
    if (opt === 'grid') this.toggleGrid();
    if (opt === 'dims') this.toggleDims();
  }

  // ==========================================
  // SPACE & SHEET SWITCHING
  // ==========================================
  public setSpace(space: 'MODEL' | 'PAPER', sheetId?: string) {
    this.state.activeSpace = space;
    if (sheetId) {
      this.state.activeSheetId = sheetId;
    }
    this.state.activeViewportId = null;
    this.currentDrawingPoints = [];
    this.notifyStateChange();
    this.render();
  }

  public getActiveSheet(): SheetLayout | undefined {
    return this.sheetLayouts.find((s) => s.id === this.state.activeSheetId) || this.sheetLayouts[0];
  }

  public addSheet(name?: string, size: PaperSize = 'A1', orientation: PaperOrientation = 'LANDSCAPE') {
    const num = this.sheetLayouts.length + 1;
    const newSheet: SheetLayout = {
      id: `sheet-${Date.now()}`,
      name: name || `Prancha 0${num}`,
      size,
      orientation,
      margins: { top: 10, bottom: 10, left: 25, right: 10 },
      viewports: [
        {
          id: `vp-${Date.now()}`,
          type: '2D_PLAN',
          x: 35,
          y: 20,
          width: 520,
          height: 380,
          scaleRatio: 50,
          scaleName: '1:50',
          targetPoint: { x: 5, y: 5 },
          locked: false,
          active: false
        }
      ],
      titleBlockData: {
        projectTitle: 'Projeto Arquitetônico',
        clientName: 'Cliente',
        authorName: 'Autor do Projeto',
        technicalReg: 'CAU/CREA',
        date: new Date().toLocaleDateString('pt-BR'),
        scaleText: '1:50',
        sheetNumber: `0${num}`,
        sheetTotal: `0${Math.max(num, 1)}`,
        contentDescription: 'Plantas, Cortes e Detalhes Construtivos'
      }
    };
    this.sheetLayouts.push(newSheet);
    this.setSpace('PAPER', newSheet.id);
  }

  public removeSheet(sheetId: string) {
    if (this.sheetLayouts.length <= 1) {
      if (this.onAlertRequest) this.onAlertRequest('Aviso', 'O projeto deve conter pelo menos uma prancha.');
      return;
    }
    this.sheetLayouts = this.sheetLayouts.filter((s) => s.id !== sheetId);
    this.state.activeSheetId = this.sheetLayouts[0].id;
    this.notifyStateChange();
    this.render();
  }

  public addViewportToCurrentSheet(scaleRatio: number = 50, width: number = 300, height: number = 200) {
    const sheet = this.getActiveSheet();
    if (!sheet) return;
    const newVp: Viewport = {
      id: `vp-${Date.now()}`,
      type: '2D_PLAN',
      x: 40 + (sheet.viewports.length * 20) % 200,
      y: 30 + (sheet.viewports.length * 20) % 150,
      width,
      height,
      scaleRatio,
      scaleName: `1:${scaleRatio}`,
      targetPoint: { x: 0, y: 0 },
      locked: false,
      active: false
    };
    sheet.viewports.push(newVp);
    this.saveStateToHistory();
    this.notifyStateChange();
    this.render();
  }

  public setViewportScale(viewportId: string, scaleRatio: number) {
    const sheet = this.getActiveSheet();
    if (!sheet) return;
    const vp = sheet.viewports.find((v) => v.id === viewportId);
    if (vp) {
      vp.scaleRatio = scaleRatio;
      vp.scaleName = `1:${scaleRatio}`;
      this.saveStateToHistory();
      this.notifyStateChange();
      this.render();
    }
  }

  // ==========================================
  // TOOL & OPTIONS MANAGEMENT
  // ==========================================
  public setTool(tool: ToolType) {
    this.state.currentTool = tool;
    this.currentDrawingPoints = [];
    this.activeWireOrPipePoints = [];
    this.rulerPoints = [];
    this.isSelectingBox = false;
    this.modifyPickState = {};

    // Update command line prompt based on tool
    this.updateCommandPromptForTool(tool);

    this.notifyStateChange();
    this.render();
  }

  public cancelCurrentTool() {
    this.state.currentTool = 'SELECT';
    this.currentDrawingPoints = [];
    this.activeWireOrPipePoints = [];
    this.rulerPoints = [];
    this.isSelectingBox = false;
    this.modifyPickState = {};
    this.state.activeViewportId = null;
    this.commandPromptText = 'Comando: Digite um comando ou atalho (L, REC, C, TRIM, DIM...)';
    this.notifyStateChange();
    this.render();
  }

  public toggleOrtho() {
    this.state.orthoEnabled = !this.state.orthoEnabled;
    this.notifyStateChange();
    this.render();
  }

  public toggleOsnap() {
    this.state.osnapEnabled = !this.state.osnapEnabled;
    this.notifyStateChange();
    this.render();
  }

  public toggleGrid() {
    this.state.gridVisible = !this.state.gridVisible;
    this.notifyStateChange();
    this.render();
  }

  public toggleDims() {
    this.state.dimsVisible = !this.state.dimsVisible;
    this.notifyStateChange();
    this.render();
  }

  public toggleSnapToGrid() {
    this.state.snapToGrid = !this.state.snapToGrid;
    this.notifyStateChange();
    this.render();
  }

  public toggleLibraryVisibility() {
    this.state.isLibraryVisible = !this.state.isLibraryVisible;
    this.notifyStateChange();
  }

  public toggleLayerPanelVisibility() {
    this.state.isLayerPanelVisible = !this.state.isLayerPanelVisible;
    this.notifyStateChange();
  }

  // ==========================================
  // AUTOCAD COMMAND LINE SYSTEM
  // ==========================================
  public executeCommand(input: string) {
    const trimmed = input.trim();
    if (!trimmed) return;

    this.commandHistory.push(trimmed);
    const parts = trimmed.split(' ');
    const cmd = parts[0].toUpperCase();
    const arg = parts[1];

    // 1. Direct Numeric Distance Input during Line / Wall drawing
    const numericDistance = parseFloat(trimmed);
    if (!isNaN(numericDistance) && numericDistance > 0 && this.currentDrawingPoints.length > 0) {
      const p1 = this.currentDrawingPoints[this.currentDrawingPoints.length - 1];
      const pCurrent = this.mouseWorldPos;
      const angle = Math.atan2(pCurrent.y - p1.y, pCurrent.x - p1.x);
      let targetX = p1.x + Math.cos(angle) * numericDistance;
      let targetY = p1.y + Math.sin(angle) * numericDistance;

      if (this.state.orthoEnabled) {
        const dx = pCurrent.x - p1.x;
        const dy = pCurrent.y - p1.y;
        if (Math.abs(dx) >= Math.abs(dy)) {
          targetX = p1.x + (dx >= 0 ? numericDistance : -numericDistance);
          targetY = p1.y;
        } else {
          targetX = p1.x;
          targetY = p1.y + (dy >= 0 ? numericDistance : -numericDistance);
        }
      }

      this.completePointInput({ x: targetX, y: targetY });
      this.commandPromptText = `Distância ${numericDistance}m aplicada. Próximo ponto ou Enter para finalizar:`;
      this.notifyStateChange();
      this.render();
      return;
    }

    // 2. AutoCAD Shortcuts
    switch (cmd) {
      // Drawing Tools
      case 'L':
      case 'LINE':
      case 'LINHA':
        this.setTool('LINE');
        break;
      case 'PL':
      case 'PLINE':
      case 'POL':
      case 'POLILINHA':
        this.setTool('POLYLINE');
        break;
      case 'REC':
      case 'RECTANG':
      case 'RECTANGLE':
      case 'RET':
        this.setTool('RECTANGLE');
        break;
      case 'C':
      case 'CIRCLE':
      case 'CIRCULO':
        this.setTool('CIRCLE');
        break;
      case 'A':
      case 'ARC':
      case 'ARCO':
        this.setTool('ARC');
        break;
      case 'EL':
      case 'ELLIPSE':
      case 'ELIPSE':
        this.setTool('ELLIPSE');
        break;
      case 'H':
      case 'HATCH':
      case 'HACHURA':
        this.setTool('HATCH');
        break;
      case 'W':
      case 'WALL':
      case 'PAREDE':
        this.setTool('WALL');
        break;
      case 'D':
      case 'DIM':
      case 'DIMLINEAR':
      case 'COTA':
        this.setTool('DIMENSION_LINEAR');
        break;
      case 'DIMALIGNED':
      case 'COTAALINHADA':
        this.setTool('DIMENSION_ALIGNED');
        break;
      case 'LEAD':
      case 'LEADER':
      case 'CHAMADA':
        this.setTool('LEADER');
        break;
      case 'T':
      case 'TEXT':
      case 'MTEXT':
      case 'TEXTO':
        this.setTool('TEXT');
        break;
      case 'NIVEL':
      case 'LEVEL':
        this.setTool('LEVEL_PLAN');
        break;
      case 'CORTE':
      case 'SECTION':
        this.setTool('SECTION_LINE');
        break;
      case 'TITULO':
      case 'TITLE':
        this.setTool('DRAWING_TITLE');
        break;

      // Modify Tools
      case 'TR':
      case 'TRIM':
      case 'APARAR':
        this.setTool('TRIM');
        break;
      case 'EX':
      case 'EXTEND':
      case 'ESTENDER':
        this.setTool('EXTEND');
        break;
      case 'O':
      case 'OFFSET':
      case 'DESLOC':
        if (arg && !isNaN(parseFloat(arg))) {
          this.modifyPickState.distance = parseFloat(arg);
        }
        this.setTool('OFFSET');
        break;
      case 'F':
      case 'FILLET':
      case 'CONCORD':
        this.setTool('FILLET');
        break;
      case 'CHA':
      case 'CHAMFER':
      case 'CHANFRO':
        this.setTool('CHAMFER');
        break;
      case 'BR':
      case 'BREAK':
      case 'QUEBRAR':
        this.setTool('BREAK');
        break;
      case 'M':
      case 'MOVE':
      case 'MOVER':
        this.setTool('MOVE');
        break;
      case 'CO':
      case 'CP':
      case 'COPY':
      case 'COPIAR':
        this.setTool('COPY');
        break;
      case 'RO':
      case 'ROTATE':
      case 'GIRAR':
        this.rotateSelection();
        break;
      case 'SC':
      case 'SCALE':
      case 'ESCALA':
        this.setTool('SCALE_TOOL');
        break;
      case 'MI':
      case 'MIRROR':
      case 'ESPELHAR':
        this.setTool('MIRROR');
        break;
      case 'X':
      case 'EXPLODE':
      case 'EXPLODIR':
        this.explodeSelection();
        break;
      case 'E':
      case 'DEL':
      case 'ERASE':
      case 'APAGAR':
        this.deleteSelection();
        break;
      case 'U':
      case 'UNDO':
        this.undo();
        break;
      case 'REDO':
        this.redo();
        break;

      // Drafting Settings & Views
      case 'ORTHO':
      case 'ORTO':
        this.toggleOrtho();
        this.commandPromptText = `Modo Ortogonal: ${this.state.orthoEnabled ? 'ATIVADO <F8>' : 'DESATIVADO'}`;
        break;
      case 'OSNAP':
        this.toggleOsnap();
        this.commandPromptText = `Snaps Magnéticos OSNAP: ${this.state.osnapEnabled ? 'ATIVADO <F3>' : 'DESATIVADO'}`;
        break;
      case 'GRID':
        this.toggleGrid();
        break;
      case 'MODEL':
      case 'MODELO':
        this.setSpace('MODEL');
        break;
      case 'LAYOUT':
      case 'PRANCHA':
      case 'PAPER':
        this.setSpace('PAPER');
        break;
      case 'VP':
      case 'VIEWPORT':
      case 'JANELA':
        this.addViewportToCurrentSheet(50);
        break;
      case 'Z':
      case 'ZOOM':
        if (arg?.toUpperCase() === 'E' || arg?.toUpperCase() === 'EXTENTS') {
          this.zoomExtents();
        } else {
          this.commandPromptText = 'Zoom: Use a roda do mouse ou digite Z E para enquadrar todo o projeto.';
        }
        break;
      default:
        this.commandPromptText = `Comando desconhecido "${cmd}". Digite L (Linha), REC, C, TRIM, OFFSET, DIM, PRANCHA...`;
        break;
    }
    this.notifyStateChange();
    this.render();
  }

  private updateCommandPromptForTool(tool: ToolType) {
    switch (tool) {
      case 'LINE':
        this.commandPromptText = 'LINHA: Clique para definir o primeiro ponto (ou digite uma medida e pressione Enter)';
        break;
      case 'POLYLINE':
        this.commandPromptText = 'POLILINHA: Clique para adicionar vértices contínuos. Duplo-clique ou Enter para fechar.';
        break;
      case 'RECTANGLE':
        this.commandPromptText = 'RETÂNGULO: Clique no primeiro canto e arraste/clique no canto oposto.';
        break;
      case 'CIRCLE':
        this.commandPromptText = 'CÍRCULO: Clique no centro e em seguida defina o raio.';
        break;
      case 'ARC':
        this.commandPromptText = 'ARCO: Clique em 3 pontos (Início, Ponto de Curvatura e Fim).';
        break;
      case 'ELLIPSE':
        this.commandPromptText = 'ELIPSE: Clique no centro e defina os eixos maior e menor.';
        break;
      case 'HATCH':
        this.commandPromptText = 'HACHURA: Clique dentro de um ambiente, parede ou polígono para preencher.';
        break;
      case 'DIMENSION_LINEAR':
      case 'DIMENSION_ALIGNED':
        this.commandPromptText = 'COTA: Clique no primeiro ponto, no segundo ponto e posicione a linha de cota.';
        break;
      case 'LEADER':
        this.commandPromptText = 'LINHA DE CHAMADA: Clique na origem da seta e no ponto do texto explicativo.';
        break;
      case 'TRIM':
        this.commandPromptText = 'APARAR (TRIM): Clique no segmento de linha ou parede que deseja cortar.';
        break;
      case 'EXTEND':
        this.commandPromptText = 'ESTENDER (EXTEND): Clique na linha que deseja prolongar até a próxima fronteira.';
        break;
      case 'OFFSET':
        this.commandPromptText = `DESLOCAMENTO (OFFSET): Distância atual: ${this.modifyPickState.distance || 0.15}m. Clique no elemento e no lado para deslocar.`;
        break;
      case 'FILLET':
        this.commandPromptText = 'CONCORDÂNCIA (FILLET): Selecione a primeira e a segunda linha para arredondar/unir.';
        break;
      case 'CHAMFER':
        this.commandPromptText = 'CHANFRO (CHAMFER): Selecione a primeira e a segunda linha para chanfrar o canto.';
        break;
      case 'BREAK':
        this.commandPromptText = 'QUEBRAR (BREAK): Clique em dois pontos para abrir um vão ou recortar o elemento.';
        break;
      default:
        this.commandPromptText = 'Comando: Selecione uma ferramenta ou digite um comando (L, REC, C, TRIM, DIM...)';
        break;
    }
  }

  // ==========================================
  // OSNAP & PRECISION SNAPPING ENGINE
  // ==========================================
  public calculateOsnap(worldPoint: Point2D, snapTolerance: number = 0.4): OsnapSnapPoint | null {
    if (!this.state.osnapEnabled) return null;

    let closestSnap: OsnapSnapPoint | null = null;
    let minDist = snapTolerance;

    const checkPoint = (pt: Point2D, type: OsnapType, label: string) => {
      const dist = Math.hypot(pt.x - worldPoint.x, pt.y - worldPoint.y);
      if (dist < minDist) {
        minDist = dist;
        closestSnap = { point: { x: pt.x, y: pt.y }, type, label };
      }
    };

    // 1. Wall Nodes & Midpoints
    this.chains.forEach((chain) => {
      chain.forEach((pt) => checkPoint(pt, 'ENDPOINT', 'Extremidade'));
      for (let i = 0; i < chain.length - 1; i++) {
        const mid = { x: (chain[i].x + chain[i + 1].x) / 2, y: (chain[i].y + chain[i + 1].y) / 2 };
        checkPoint(mid, 'MIDPOINT', 'Ponto Médio');
      }
    });

    // 2. Lines & Polylines
    this.lines.forEach((l) => {
      checkPoint({ x: l.x1, y: l.y1 }, 'ENDPOINT', 'Extremidade');
      checkPoint({ x: l.x2, y: l.y2 }, 'ENDPOINT', 'Extremidade');
      checkPoint({ x: (l.x1 + l.x2) / 2, y: (l.y1 + l.y2) / 2 }, 'MIDPOINT', 'Ponto Médio');
    });

    this.polylines.forEach((pl) => {
      pl.points.forEach((pt) => checkPoint(pt, 'ENDPOINT', 'Vértice'));
      for (let i = 0; i < pl.points.length - 1; i++) {
        const mid = { x: (pl.points[i].x + pl.points[i + 1].x) / 2, y: (pl.points[i].y + pl.points[i + 1].y) / 2 };
        checkPoint(mid, 'MIDPOINT', 'Ponto Médio');
      }
    });

    // 3. Circles & Arcs Center
    this.circles.forEach((c) => {
      checkPoint({ x: c.cx, y: c.cy }, 'CENTER', 'Centro');
      // 4 Quadrants
      checkPoint({ x: c.cx + c.radius, y: c.cy }, 'ENDPOINT', 'Quadrante 0°');
      checkPoint({ x: c.cx, y: c.cy + c.radius }, 'ENDPOINT', 'Quadrante 90°');
      checkPoint({ x: c.cx - c.radius, y: c.cy }, 'ENDPOINT', 'Quadrante 180°');
      checkPoint({ x: c.cx, y: c.cy - c.radius }, 'ENDPOINT', 'Quadrante 270°');
    });

    this.arcs.forEach((a) => {
      checkPoint({ x: a.cx, y: a.cy }, 'CENTER', 'Centro');
      const startP = { x: a.cx + Math.cos(a.startAngle) * a.radius, y: a.cy + Math.sin(a.startAngle) * a.radius };
      const endP = { x: a.cx + Math.cos(a.endAngle) * a.radius, y: a.cy + Math.sin(a.endAngle) * a.radius };
      checkPoint(startP, 'ENDPOINT', 'Início do Arco');
      checkPoint(endP, 'ENDPOINT', 'Fim do Arco');
    });

    // 4. Line Intersections
    for (let i = 0; i < this.lines.length; i++) {
      for (let j = i + 1; j < this.lines.length; j++) {
        const inter = this.getLineIntersection(
          { x: this.lines[i].x1, y: this.lines[i].y1 },
          { x: this.lines[i].x2, y: this.lines[i].y2 },
          { x: this.lines[j].x1, y: this.lines[j].y1 },
          { x: this.lines[j].x2, y: this.lines[j].y2 }
        );
        if (inter) checkPoint(inter, 'INTERSECTION', 'Interseção');
      }
    }

    return closestSnap;
  }

  public isShiftOrthoActive = false;

  private applyOrthoLock(pStart: Point2D, pCurrent: Point2D, isShiftPressed: boolean = false): Point2D {
    if (!this.state.orthoEnabled && !isShiftPressed && !this.isShiftOrthoActive) return pCurrent;
    const dx = pCurrent.x - pStart.x;
    const dy = pCurrent.y - pStart.y;
    const dist = Math.hypot(dx, dy);
    if (dist === 0) return pCurrent;

    const angle = Math.atan2(dy, dx);
    // Snap to nearest 45-degree angle (0°, 45°, 90°, 135°, 180°, -135°, -90°, -45°)
    const snapAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
    return {
      x: pStart.x + Math.cos(snapAngle) * dist,
      y: pStart.y + Math.sin(snapAngle) * dist
    };
  }

  // ==========================================
  // COORDINATE TRANSFORMATIONS
  // ==========================================
  public screenToWorld(pt: Point2D): Point2D {
    return {
      x: (pt.x - this.state.pan.x) / this.state.zoom,
      y: (pt.y - this.state.pan.y) / this.state.zoom
    };
  }

  public worldToScreen(pt: Point2D): Point2D {
    return {
      x: pt.x * this.state.zoom + this.state.pan.x,
      y: pt.y * this.state.zoom + this.state.pan.y
    };
  }

  public screenToPaper(pt: Point2D): Point2D {
    return {
      x: (pt.x - this.state.paperPan.x) / this.state.paperZoom,
      y: (pt.y - this.state.paperPan.y) / this.state.paperZoom
    };
  }

  public paperToScreen(pt: Point2D): Point2D {
    return {
      x: pt.x * this.state.paperZoom + this.state.paperPan.x,
      y: pt.y * this.state.paperZoom + this.state.paperPan.y
    };
  }

  // ==========================================
  // MOUSE & INTERACTION EVENT HANDLERS
  // ==========================================
  public handleMouseDown(e: MouseEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const mousePx = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    // Pan with middle click (button 1) or right click (button 2)
    if (e.button === 1 || e.button === 2) {
      this.isPanning = true;
      this.lastMousePos = mousePx;
      return;
    }

    if (this.state.activeSpace === 'PAPER') {
      this.handlePaperMouseDown(mousePx, e);
      return;
    }

    // Model Space Mouse Down
    let worldP = this.screenToWorld(mousePx);

    // Apply OSNAP if detected
    if (this.currentOsnap) {
      worldP = { ...this.currentOsnap.point };
    }

    // Apply Grid Snap if active and no OSNAP
    if (this.state.snapToGrid && !this.currentOsnap) {
      worldP.x = Math.round(worldP.x / this.state.gridSize) * this.state.gridSize;
      worldP.y = Math.round(worldP.y / this.state.gridSize) * this.state.gridSize;
    }

    this.mouseWorldPos = worldP;

    // Handle Tool Interactions
    this.handleModelToolMouseDown(worldP, mousePx, e);
  }

  private handleModelToolMouseDown(worldP: Point2D, mousePx: Point2D, e: MouseEvent) {
    const tool = this.state.currentTool;

    // 1. SELECT TOOL
    if (tool === 'SELECT') {
      if (!e.shiftKey && !e.ctrlKey) {
        this.clearSelections();
      }

      // Check 2D Lines
      const hitLineIdx = this.lines.findIndex((l) => this.isPointNearSegment(worldP, { x: l.x1, y: l.y1 }, { x: l.x2, y: l.y2 }, 0.4));
      if (hitLineIdx !== -1) {
        this.state.selectedLineIndex = hitLineIdx;
        if (!this.state.selectedLineIndices.includes(hitLineIdx)) {
          this.state.selectedLineIndices.push(hitLineIdx);
        }
        this.isDraggingLine = true;
        this.notifyStateChange();
        this.render();
        return;
      }

      // Check Circles
      const hitCircleIdx = this.circles.findIndex((c) => Math.abs(Math.hypot(c.cx - worldP.x, c.cy - worldP.y) - c.radius) < 0.4);
      if (hitCircleIdx !== -1) {
        this.state.selectedCircleIndex = hitCircleIdx;
        this.notifyStateChange();
        this.render();
        return;
      }

      // Check Walls
      const hitChainIdx = this.chains.findIndex((chain) => {
        for (let i = 0; i < chain.length - 1; i++) {
          if (this.isPointNearSegment(worldP, chain[i], chain[i + 1], 0.4)) return true;
        }
        return false;
      });
      if (hitChainIdx !== -1) {
        this.state.selectedChainIndex = hitChainIdx;
        this.notifyStateChange();
        this.render();
        return;
      }

      // Check Items (furniture, terrain, blocks, etc. with Grouping support)
      const hitItemIdx = this.items.findIndex((it) => {
        const w = it.bimData?.width || 2.0;
        const d = it.bimData?.depth || 2.0;
        const halfW = Math.max(1.2, w / 2);
        const halfD = Math.max(1.2, d / 2);
        return Math.abs(it.x - worldP.x) <= halfW && Math.abs(it.y - worldP.y) <= halfD;
      });
      if (hitItemIdx !== -1) {
        const hitItem = this.items[hitItemIdx];
        this.state.selectedItemIndex = hitItemIdx;
        this.isDraggingItem = true;
        this.dragOffset = { x: worldP.x - hitItem.x, y: worldP.y - hitItem.y };

        // If item belongs to a group, select the entire group
        if (hitItem.groupId) {
          const groupMembers: number[] = [];
          this.items.forEach((it, idx) => {
            if (it.groupId === hitItem.groupId) groupMembers.push(idx);
          });
          this.state.selectedItemIndices = groupMembers;
        } else {
          if (e.shiftKey || e.ctrlKey) {
            if (!this.state.selectedItemIndices.includes(hitItemIdx)) {
              this.state.selectedItemIndices.push(hitItemIdx);
            }
          } else {
            this.state.selectedItemIndices = [hitItemIdx];
          }
        }

        this.notifyStateChange();
        this.render();
        return;
      }

      // Check Roofs
      const hitRoofIdx = this.roofs.findIndex((rf) => {
        const minX = Math.min(rf.x1, rf.x2);
        const maxX = Math.max(rf.x1, rf.x2);
        const minY = Math.min(rf.y1, rf.y2);
        const maxY = Math.max(rf.y1, rf.y2);
        return worldP.x >= minX - 0.3 && worldP.x <= maxX + 0.3 && worldP.y >= minY - 0.3 && worldP.y <= maxY + 0.3;
      });
      if (hitRoofIdx !== -1) {
        this.state.selectedRoofIndex = hitRoofIdx;
        this.isDraggingRoof = true;
        this.dragOffset = { x: worldP.x, y: worldP.y };
        this.notifyStateChange();
        this.render();
        return;
      }

      // Check Floors / Chão Base
      const hitFloorIdx = this.floors.findIndex((fl) => {
        const minX = Math.min(fl.x1, fl.x2);
        const maxX = Math.max(fl.x1, fl.x2);
        const minY = Math.min(fl.y1, fl.y2);
        const maxY = Math.max(fl.y1, fl.y2);
        return worldP.x >= minX && worldP.x <= maxX && worldP.y >= minY && worldP.y <= maxY;
      });
      if (hitFloorIdx !== -1) {
        this.state.selectedFloorIndex = hitFloorIdx;
        this.isDraggingFloor = true;
        this.dragOffset = { x: worldP.x, y: worldP.y };
        this.notifyStateChange();
        this.render();
        return;
      }

      // Check Dimensions
      const hitDimIdx = this.dimensions.findIndex((d) => this.isPointNearSegment(worldP, d.p1, d.p2, 0.5));
      if (hitDimIdx !== -1) {
        this.state.selectedDimIndex = hitDimIdx;
        this.notifyStateChange();
        this.render();
        return;
      }

      // Start Box Selection
      this.isSelectingBox = true;
      this.selectionBoxStart = worldP;
      this.selectionBoxEnd = worldP;
      return;
    }

    // 2. LINE TOOL (AutoCAD Line)
    if (tool === 'LINE') {
      if (this.currentDrawingPoints.length === 0) {
        this.currentDrawingPoints.push(worldP);
        this.commandPromptText = 'LINHA: Especifique o próximo ponto ou digite a distância:';
      } else {
        const p1 = this.currentDrawingPoints[0];
        const p2 = this.state.orthoEnabled ? this.applyOrthoLock(p1, worldP) : worldP;
        this.lines.push({
          id: `line-${Date.now()}`,
          x1: p1.x,
          y1: p1.y,
          x2: p2.x,
          y2: p2.y,
          layerId: this.state.activeLayerId || 'layer-linhas',
          color: this.getLayerColor(this.state.activeLayerId),
          lineWidth: 1.5
        });
        // Continue chain like AutoCAD
        this.currentDrawingPoints = [p2];
        this.saveStateToHistory();
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // 3. POLYLINE TOOL
    if (tool === 'POLYLINE') {
      const pNext = this.currentDrawingPoints.length > 0 && this.state.orthoEnabled
        ? this.applyOrthoLock(this.currentDrawingPoints[this.currentDrawingPoints.length - 1], worldP)
        : worldP;
      this.currentDrawingPoints.push(pNext);
      this.commandPromptText = `POLILINHA: Vértice ${this.currentDrawingPoints.length} adicionado. Duplo clique para encerrar.`;
      this.notifyStateChange();
      this.render();
      return;
    }

    // 4. RECTANGLE TOOL
    if (tool === 'RECTANGLE') {
      if (this.currentDrawingPoints.length === 0) {
        this.currentDrawingPoints.push(worldP);
        this.commandPromptText = 'RETÂNGULO: Especifique o canto oposto:';
      } else {
        const p1 = this.currentDrawingPoints[0];
        const p2 = worldP;
        // Create as a closed polyline of 4 segments
        this.polylines.push({
          id: `rect-${Date.now()}`,
          points: [
            { x: p1.x, y: p1.y },
            { x: p2.x, y: p1.y },
            { x: p2.x, y: p2.y },
            { x: p1.x, y: p2.y }
          ],
          closed: true,
          layerId: this.state.activeLayerId || 'layer-linhas',
          color: this.getLayerColor(this.state.activeLayerId),
          lineWidth: 1.5
        });
        this.currentDrawingPoints = [];
        this.saveStateToHistory();
        this.commandPromptText = 'Retângulo criado. Selecione outro comando ou clique para novo retângulo.';
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // 5. CIRCLE TOOL
    if (tool === 'CIRCLE') {
      if (this.currentDrawingPoints.length === 0) {
        this.currentDrawingPoints.push(worldP);
        this.commandPromptText = 'CÍRCULO: Especifique o raio do círculo:';
      } else {
        const center = this.currentDrawingPoints[0];
        const radius = Math.hypot(worldP.x - center.x, worldP.y - center.y);
        if (radius > 0.05) {
          this.circles.push({
            id: `circle-${Date.now()}`,
            cx: center.x,
            cy: center.y,
            radius,
            layerId: this.state.activeLayerId || 'layer-linhas',
            color: this.getLayerColor(this.state.activeLayerId),
            lineWidth: 1.5
          });
          this.saveStateToHistory();
        }
        this.currentDrawingPoints = [];
        this.commandPromptText = `Círculo criado (Raio: ${radius.toFixed(2)}m).`;
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // 6. ARC TOOL (3-point arc)
    if (tool === 'ARC') {
      this.currentDrawingPoints.push(worldP);
      if (this.currentDrawingPoints.length === 3) {
        const [p1, p2, p3] = this.currentDrawingPoints;
        const arcData = this.calculate3PointArc(p1, p2, p3);
        if (arcData) {
          this.arcs.push({
            id: `arc-${Date.now()}`,
            cx: arcData.cx,
            cy: arcData.cy,
            radius: arcData.radius,
            startAngle: arcData.startAngle,
            endAngle: arcData.endAngle,
            counterClockwise: arcData.counterClockwise,
            layerId: this.state.activeLayerId || 'layer-linhas',
            color: this.getLayerColor(this.state.activeLayerId),
            lineWidth: 1.5
          });
          this.saveStateToHistory();
        }
        this.currentDrawingPoints = [];
        this.commandPromptText = 'Arco de 3 pontos criado.';
      } else {
        this.commandPromptText = `ARCO: Ponto ${this.currentDrawingPoints.length + 1} de 3 especificado.`;
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // 7. HATCH TOOL
    if (tool === 'HATCH') {
      // Prompt pattern and apply to clicked room/floor or area
      const patterns: HatchPattern[] = ['ANSI31', 'ANSI37', 'CONCRETE', 'BRICK', 'WOOD', 'SOLID'];
      const currentPattern: HatchPattern = 'ANSI31';
      // Find room boundary or floor at worldP
      const clickedFloor = this.floors.find((f) => worldP.x >= Math.min(f.x1, f.x2) && worldP.x <= Math.max(f.x1, f.x2) && worldP.y >= Math.min(f.y1, f.y2) && worldP.y <= Math.max(f.y1, f.y2));
      if (clickedFloor) {
        this.hatches.push({
          id: `hatch-${Date.now()}`,
          points: [
            { x: clickedFloor.x1, y: clickedFloor.y1 },
            { x: clickedFloor.x2, y: clickedFloor.y1 },
            { x: clickedFloor.x2, y: clickedFloor.y2 },
            { x: clickedFloor.x1, y: clickedFloor.y2 }
          ],
          pattern: currentPattern,
          scale: 0.5,
          angle: 45,
          color: '#71717a',
          layerId: 'layer-hachuras'
        });
        this.saveStateToHistory();
        this.commandPromptText = `Hachura ${currentPattern} aplicada no ambiente.`;
        this.notifyStateChange();
        this.render();
        return;
      }
      // If polyline clicked
      const clickedPoly = this.polylines.find((pl) => pl.closed && this.isPointInsidePolygon(worldP, pl.points));
      if (clickedPoly) {
        this.hatches.push({
          id: `hatch-${Date.now()}`,
          points: [...clickedPoly.points],
          pattern: currentPattern,
          scale: 0.5,
          angle: 45,
          color: '#71717a',
          layerId: 'layer-hachuras'
        });
        this.saveStateToHistory();
        this.commandPromptText = `Hachura ${currentPattern} aplicada na polilinha.`;
        this.notifyStateChange();
        this.render();
        return;
      }
      this.commandPromptText = 'HACHURA: Clique dentro de um ambiente, retângulo ou polilinha fechada.';
      return;
    }

    // 8. DIMENSION TOOLS (Linear / Aligned)
    if (tool === 'DIMENSION_LINEAR' || tool === 'DIMENSION_ALIGNED') {
      this.currentDrawingPoints.push(worldP);
      if (this.currentDrawingPoints.length === 1) {
        this.commandPromptText = 'COTA: Especifique a segunda extremidade da cota:';
      } else if (this.currentDrawingPoints.length === 2) {
        this.commandPromptText = 'COTA: Especifique a posição da linha de cota:';
      } else if (this.currentDrawingPoints.length === 3) {
        const [p1, p2, p3] = this.currentDrawingPoints;
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        this.dimensions.push({
          id: `dim-${Date.now()}`,
          type: tool === 'DIMENSION_LINEAR' ? 'LINEAR' : 'ALIGNED',
          p1,
          p2,
          p3,
          text: `${dist.toFixed(2)} m`,
          tickType: 'TICK_45',
          layerId: 'layer-cotas',
          color: '#f59e0b'
        });
        this.currentDrawingPoints = [];
        this.saveStateToHistory();
        this.commandPromptText = `Cota arquitetônica criada (${dist.toFixed(2)}m).`;
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // 9. LEADER TOOL
    if (tool === 'LEADER') {
      this.currentDrawingPoints.push(worldP);
      if (this.currentDrawingPoints.length === 1) {
        this.commandPromptText = 'LINHA DE CHAMADA: Especifique o ponto da anotação:';
      } else if (this.currentDrawingPoints.length === 2) {
        const [p1, p2] = this.currentDrawingPoints;
        if (this.onPromptRequest) {
          this.onPromptRequest('Nota de Chamada', 'Digite o texto da linha de chamada:', 'Especificação Técnica', (val) => {
            if (val) {
              this.annotations.push({
                id: `leader-${Date.now()}`,
                type: 'LEADER_NOTE',
                x: p2.x,
                y: p2.y,
                p2: p1,
                text: val,
                layerId: 'layer-texto',
                color: '#06b6d4'
              });
              this.saveStateToHistory();
              this.render();
            }
          });
        } else {
          this.annotations.push({
            id: `leader-${Date.now()}`,
            type: 'LEADER_NOTE',
            x: p2.x,
            y: p2.y,
            p2: p1,
            text: 'Detalhe Construtivo',
            layerId: 'layer-texto',
            color: '#06b6d4'
          });
          this.saveStateToHistory();
        }
        this.currentDrawingPoints = [];
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // 10. LEVEL PLAN MARKER (Cota de Nível em Planta)
    if (tool === 'LEVEL_PLAN') {
      if (this.onPromptRequest) {
        this.onPromptRequest('Cota de Nível', 'Informe o valor do nível em planta (ex: +0.15):', '+0.15', (val) => {
          if (val) {
            this.annotations.push({
              id: `level-${Date.now()}`,
              type: 'LEVEL_PLAN',
              x: worldP.x,
              y: worldP.y,
              text: val,
              layerId: 'layer-cotas',
              color: '#f59e0b'
            });
            this.saveStateToHistory();
            this.render();
          }
        });
      }
      return;
    }

    // 11. SECTION CUT MARKER (Símbolo de Corte A-A)
    if (tool === 'SECTION_LINE') {
      this.currentDrawingPoints.push(worldP);
      if (this.currentDrawingPoints.length === 1) {
        this.commandPromptText = 'CORTE: Especifique o ponto final da linha de corte:';
      } else if (this.currentDrawingPoints.length === 2) {
        const [p1, p2] = this.currentDrawingPoints;
        this.annotations.push({
          id: `sec-${Date.now()}`,
          type: 'SECTION_LINE',
          x: p1.x,
          y: p1.y,
          p2,
          text: 'A',
          text2: 'A',
          layerId: 'layer-cotas',
          color: '#38bdf8'
        });
        this.currentDrawingPoints = [];
        this.saveStateToHistory();
        this.commandPromptText = 'Linha de Corte A-A adicionada.';
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // 12. DRAWING TITLE WITH SCALE
    if (tool === 'DRAWING_TITLE') {
      if (this.onPromptRequest) {
        this.onPromptRequest('Título do Desenho', 'Informe o título do desenho e escala (ex: PLANTA BAIXA | 1:50):', 'PLANTA BAIXA - ESCALA 1:50', (val) => {
          if (val) {
            this.annotations.push({
              id: `title-${Date.now()}`,
              type: 'DRAWING_TITLE',
              x: worldP.x,
              y: worldP.y,
              text: val,
              scaleText: '1:50',
              layerId: 'layer-texto',
              color: '#ffffff'
            });
            this.saveStateToHistory();
            this.render();
          }
        });
      }
      return;
    }

    // 13. WALL TOOL (Architectural Walls)
    if (tool === 'WALL') {
      const pNext = this.currentDrawingPoints.length > 0 && this.state.orthoEnabled
        ? this.applyOrthoLock(this.currentDrawingPoints[this.currentDrawingPoints.length - 1], worldP)
        : worldP;

      this.currentDrawingPoints.push(pNext);
      if (this.currentDrawingPoints.length === 2) {
        const newChain = [...this.currentDrawingPoints];
        const newIdx = this.chains.length;
        this.chains.push(newChain);
        this.chainProperties[newIdx] = { height: 2.8, thickness: 0.2 };
        this.currentDrawingPoints = [pNext]; // continue chain
        this.saveStateToHistory();
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // 14. TRIM TOOL (AutoCAD Trim)
    if (tool === 'TRIM') {
      this.executeTrimAtPoint(worldP);
      return;
    }

    // 15. EXTEND TOOL (AutoCAD Extend)
    if (tool === 'EXTEND') {
      this.executeExtendAtPoint(worldP);
      return;
    }

    // 16. OFFSET TOOL (AutoCAD Offset)
    if (tool === 'OFFSET') {
      this.executeOffsetAtPoint(worldP);
      return;
    }

    // 17. FILLET TOOL (AutoCAD Fillet)
    if (tool === 'FILLET') {
      this.executeFilletAtPoint(worldP);
      return;
    }

    // 18. BREAK TOOL (AutoCAD Break)
    if (tool === 'BREAK') {
      this.executeBreakAtPoint(worldP);
      return;
    }

    // 19. TEXT TOOL
    if (tool === 'TEXT') {
      if (this.onPromptRequest) {
        this.onPromptRequest('Inserir Texto', 'Digite o texto a ser inserido:', 'SALA DE ESTAR\nA = 18.50 m²', (val) => {
          if (val) {
            this.texts.push({
              id: `text-${Date.now()}`,
              x: worldP.x,
              y: worldP.y,
              label: val,
              layerId: 'layer-texto'
            });
            this.saveStateToHistory();
            this.render();
          }
        });
      }
      return;
    }

    // 20. ROOF TOOLS (Coberturas 3D / Telhados)
    if (tool.startsWith('ROOF')) {
      if (this.currentDrawingPoints.length === 0) {
        this.currentDrawingPoints.push(worldP);
        this.commandPromptText = 'TELHADO: Clique no canto oposto para definir a área de cobertura:';
      } else {
        const p1 = this.currentDrawingPoints[0];
        const p2 = worldP;
        if (Math.abs(p2.x - p1.x) > 0.4 && Math.abs(p2.y - p1.y) > 0.4) {
          const rTypeRaw = tool.replace('ROOF_', '');
          const rType: RoofType = ['CAIXOTE', 'HIPPED', 'GABLE', 'SHED', 'GLASS', 'MANSARD'].includes(rTypeRaw)
            ? (rTypeRaw as RoofType)
            : 'HIPPED';
          this.roofs.push({
            id: `roof-${Date.now()}`,
            x1: Math.min(p1.x, p2.x),
            y1: Math.min(p1.y, p2.y),
            x2: Math.max(p1.x, p2.x),
            y2: Math.max(p1.y, p2.y),
            roofType: rType,
            pitch: 30,
            overhang: 0.5,
            texture: 'ceramic_tile'
          });
          this.saveStateToHistory();
          this.commandPromptText = `Telhado ${rType} criado (${Math.abs(p2.x - p1.x).toFixed(1)}m × ${Math.abs(p2.y - p1.y).toFixed(1)}m).`;
        }
        this.currentDrawingPoints = [];
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // 21. FLOOR / ROOM / SLAB TOOLS (Piso / Chão Base / Cômodo)
    if (tool === 'FLOOR' || tool === 'ROOM' || tool === 'SLAB' || tool.startsWith('FLOOR_')) {
      if (this.currentDrawingPoints.length === 0) {
        this.currentDrawingPoints.push(worldP);
        this.commandPromptText = 'PISO / CHÃO BASE: Clique no canto oposto do ambiente:';
      } else {
        const p1 = this.currentDrawingPoints[0];
        const p2 = worldP;
        if (Math.abs(p2.x - p1.x) > 0.4 && Math.abs(p2.y - p1.y) > 0.4) {
          const floorType: FloorType = tool === 'FLOOR_WOOD' ? 'WOOD' : tool === 'FLOOR_CONCRETE' ? 'CONCRETE' : 'TILE';
          this.floors.push({
            id: `floor-${Date.now()}`,
            x1: Math.min(p1.x, p2.x),
            y1: Math.min(p1.y, p2.y),
            x2: Math.max(p1.x, p2.x),
            y2: Math.max(p1.y, p2.y),
            type: floorType,
            label: 'Cômodo',
            zone: 'social'
          });
          this.saveStateToHistory();
          this.commandPromptText = `Piso/Cômodo criado (${Math.abs(p2.x - p1.x).toFixed(1)}m × ${Math.abs(p2.y - p1.y).toFixed(1)}m).`;
        }
        this.currentDrawingPoints = [];
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // 22. MEP WIRES & PIPES (Fiação Elétrica & Tubulações Hidráulicas)
    if (tool === 'WIRE' || tool === 'PIPE') {
      const isWire = tool === 'WIRE';
      const pNext = this.currentDrawingPoints.length > 0 && this.state.orthoEnabled
        ? this.applyOrthoLock(this.currentDrawingPoints[this.currentDrawingPoints.length - 1], worldP)
        : worldP;
      this.currentDrawingPoints.push(pNext);

      if (this.currentDrawingPoints.length >= 2) {
        const pStart = this.currentDrawingPoints[this.currentDrawingPoints.length - 2];
        const pEnd = this.currentDrawingPoints[this.currentDrawingPoints.length - 1];
        this.lines.push({
          id: `${isWire ? 'wire' : 'pipe'}-${Date.now()}`,
          x1: pStart.x,
          y1: pStart.y,
          x2: pEnd.x,
          y2: pEnd.y,
          layerId: isWire ? 'layer-eletrica' : 'layer-hidraulica',
          color: isWire ? '#f59e0b' : '#38bdf8',
          lineWidth: 2,
          lineType: isWire ? 'DASHED' : 'CONTINUOUS'
        });
        this.saveStateToHistory();
        this.commandPromptText = `${isWire ? 'Fiação Elétrica' : 'Tubulação Hidráulica'}: Segmento criado. Clique para continuar trajeto.`;
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // 23. HOSTED OBJECTS (Portas e Janelas vinculadas a paredes)
    if (tool.includes('DOOR') || tool.includes('WINDOW')) {
      let hitChain = -1;
      let hitSeg = -1;
      let minDistance = 0.8;
      let bestT = 0.5;

      this.chains.forEach((ch, cIdx) => {
        for (let s = 0; s < ch.length - 1; s++) {
          const p1 = ch[s];
          const p2 = ch[s + 1];
          const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          if (segLen === 0) continue;
          const t = Math.max(0.1, Math.min(0.9, ((worldP.x - p1.x) * (p2.x - p1.x) + (worldP.y - p1.y) * (p2.y - p1.y)) / (segLen * segLen)));
          const projX = p1.x + (p2.x - p1.x) * t;
          const projY = p1.y + (p2.y - p1.y) * t;
          const dist = Math.hypot(worldP.x - projX, worldP.y - projY);
          if (dist < minDistance) {
            minDistance = dist;
            hitChain = cIdx;
            hitSeg = s;
            bestT = t;
          }
        }
      });

      if (hitChain !== -1) {
        this.hostedObjs.push({
          id: `hosted-${Date.now()}`,
          type: tool,
          chainIdx: hitChain,
          segmentIdx: hitSeg,
          t: bestT,
          width: tool.includes('WINDOW') ? 1.2 : 0.9,
          height: tool.includes('WINDOW') ? 1.2 : 2.1
        });
        this.saveStateToHistory();
        this.commandPromptText = `Elemento ${tool} inserido na parede.`;
        this.notifyStateChange();
        this.render();
        return;
      }
    }

    // 24. ALL LIBRARY ITEMS & MEP SYMBOLS (Instalações Elétricas: Tomadas, Interruptores, Lâmpadas; Hidráulica: Registros, Torneiras; Mobiliário; Vegetação; Terrenos; etc.)
    const isElectrical = ['SWITCH', 'SOCKET', 'LAMP', 'BREAKER_BOX', 'CONDUIT', 'SOLAR_PANEL', 'LIGHT'].some((k) => tool.includes(k));
    const isHydraulic = ['VALVE', 'TAP', 'PIPE', 'DRAIN', 'TOILET', 'SINK', 'SHOWER', 'WATER_TANK', 'PUMP'].some((k) => tool.includes(k));
    const isTerrain = tool.startsWith('TERRAIN') || tool.startsWith('POOL') || tool === 'RIVER_STREAM' || tool === 'OCEAN_BEACH';

    const layerId = this.state.activeLayerId || (
      isElectrical ? 'layer-eletrica' :
      isHydraulic ? 'layer-hidraulica' :
      isTerrain ? 'layer-terreno' :
      'layer-mobiliario'
    );

    const bimType = (
      isElectrical ? 'IfcElectricAppliance' :
      isHydraulic ? 'IfcFlowSegment' :
      'IfcFurnishingElement'
    );

    this.items.push({
      id: `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: tool,
      x: worldP.x,
      y: worldP.y,
      rotation: 0,
      layerId,
      bimData: {
        bimType,
        material: 'Padrão'
      }
    });
    this.saveStateToHistory();
    this.commandPromptText = `${tool} inserido no desenho com sucesso.`;
    this.notifyStateChange();
    this.render();
    return;
  }

  // ==========================================
  // PAPER SPACE MOUSE INTERACTIONS
  // ==========================================
  private handlePaperMouseDown(mousePx: Point2D, e: MouseEvent) {
    const sheet = this.getActiveSheet();
    if (!sheet) return;

    const paperP = this.screenToPaper(mousePx);

    // Double-click to toggle Active Viewport (Model Pan/Zoom inside viewport)
    // Checked in handleDoubleClick

    // Check click on Viewports to select or resize
    const clickedVpIdx = sheet.viewports.findIndex(
      (vp) => paperP.x >= vp.x && paperP.x <= vp.x + vp.width && paperP.y >= vp.y && paperP.y <= vp.y + vp.height
    );

    if (clickedVpIdx !== -1) {
      const vp = sheet.viewports[clickedVpIdx];
      this.state.selectedViewportIndex = clickedVpIdx;
      // If viewport active, pan the model space inside this viewport
      if (vp.active) {
        this.isDraggingViewport = true;
        this.lastMousePos = mousePx;
      }
      this.notifyStateChange();
      this.render();
    } else {
      this.state.selectedViewportIndex = -1;
      this.notifyStateChange();
      this.render();
    }
  }

  public handleMouseMove(e: MouseEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const mousePx = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    // 1. Panning Canvas
    if (this.isPanning) {
      const dx = mousePx.x - this.lastMousePos.x;
      const dy = mousePx.y - this.lastMousePos.y;
      if (this.state.activeSpace === 'PAPER') {
        this.state.paperPan.x += dx;
        this.state.paperPan.y += dy;
      } else {
        this.state.pan.x += dx;
        this.state.pan.y += dy;
      }
      this.lastMousePos = mousePx;
      this.render();
      return;
    }

    if (this.state.activeSpace === 'PAPER') {
      const sheet = this.getActiveSheet();
      if (sheet && this.isDraggingViewport && this.state.selectedViewportIndex !== -1) {
        const vp = sheet.viewports[this.state.selectedViewportIndex];
        if (vp && vp.active && !vp.locked) {
          const dx = (mousePx.x - this.lastMousePos.x) / (this.state.paperZoom * (1000 / vp.scaleRatio));
          const dy = (mousePx.y - this.lastMousePos.y) / (this.state.paperZoom * (1000 / vp.scaleRatio));
          vp.targetPoint.x -= dx;
          vp.targetPoint.y -= dy;
          this.lastMousePos = mousePx;
          this.render();
        }
      }
      return;
    }

    // Model Space Mouse Move
    let worldP = this.screenToWorld(mousePx);
    this.isShiftOrthoActive = e.shiftKey;

    // Calculate real-time OSNAP snap point
    this.currentOsnap = this.calculateOsnap(worldP, 0.5);
    if (this.currentOsnap) {
      worldP = { ...this.currentOsnap.point };
    }

    this.mouseWorldPos = worldP;

    // Dragging Items (Single or Multi-selected)
    if (this.isDraggingItem && this.state.selectedItemIndex !== -1 && this.items[this.state.selectedItemIndex]) {
      const anchorItem = this.items[this.state.selectedItemIndex];
      const targetX = worldP.x - this.dragOffset.x;
      const targetY = worldP.y - this.dragOffset.y;
      const dx = targetX - anchorItem.x;
      const dy = targetY - anchorItem.y;

      if (this.state.selectedItemIndices.length > 1) {
        this.state.selectedItemIndices.forEach((idx) => {
          if (this.items[idx]) {
            this.items[idx].x += dx;
            this.items[idx].y += dy;
          }
        });
      } else {
        anchorItem.x = targetX;
        anchorItem.y = targetY;
      }
      this.render();
      return;
    }

    // Dragging Texts
    if (this.isDraggingText && this.state.selectedTextIndex !== -1 && this.texts[this.state.selectedTextIndex]) {
      const t = this.texts[this.state.selectedTextIndex];
      t.x = worldP.x - this.dragOffset.x;
      t.y = worldP.y - this.dragOffset.y;
      this.render();
      return;
    }

    // Dragging Roofs
    if (this.isDraggingRoof && this.state.selectedRoofIndex !== -1 && this.roofs[this.state.selectedRoofIndex]) {
      const rf = this.roofs[this.state.selectedRoofIndex];
      const dx = worldP.x - this.dragOffset.x;
      const dy = worldP.y - this.dragOffset.y;
      rf.x1 += dx;
      rf.x2 += dx;
      rf.y1 += dy;
      rf.y2 += dy;
      this.dragOffset = { x: worldP.x, y: worldP.y };
      this.render();
      return;
    }

    // Dragging Floors / Chão Base
    if (this.isDraggingFloor && this.state.selectedFloorIndex !== -1 && this.floors[this.state.selectedFloorIndex]) {
      const fl = this.floors[this.state.selectedFloorIndex];
      const dx = worldP.x - this.dragOffset.x;
      const dy = worldP.y - this.dragOffset.y;
      fl.x1 += dx;
      fl.x2 += dx;
      fl.y1 += dy;
      fl.y2 += dy;
      this.dragOffset = { x: worldP.x, y: worldP.y };
      this.render();
      return;
    }

    // Multi-select box update
    if (this.isSelectingBox && this.selectionBoxStart) {
      this.selectionBoxEnd = worldP;
      this.render();
      return;
    }

    // Real-time render for drawing previews (Lines, Circles, Walls, Dimensions, Roofs, Floors)
    if (this.currentDrawingPoints.length > 0) {
      this.render();
    } else if (this.currentOsnap) {
      this.render();
    }
  }

  public handleMouseUp() {
    this.isPanning = false;
    this.isDraggingItem = false;
    this.isDraggingText = false;
    this.isDraggingLine = false;
    this.isDraggingRoof = false;
    this.isDraggingFloor = false;
    this.isDraggingViewport = false;

    // Finish Selection Box (Window vs Crossing)
    if (this.isSelectingBox && this.selectionBoxStart && this.selectionBoxEnd) {
      const x1 = Math.min(this.selectionBoxStart.x, this.selectionBoxEnd.x);
      const x2 = Math.max(this.selectionBoxStart.x, this.selectionBoxEnd.x);
      const y1 = Math.min(this.selectionBoxStart.y, this.selectionBoxEnd.y);
      const y2 = Math.max(this.selectionBoxStart.y, this.selectionBoxEnd.y);
      const isCrossing = this.selectionBoxStart.x > this.selectionBoxEnd.x; // Right to Left

      // Select items in box
      const selectedItemSet = new Set<number>();
      this.items.forEach((it, idx) => {
        const inBounds = isCrossing
          ? it.x >= x1 - 0.8 && it.x <= x2 + 0.8 && it.y >= y1 - 0.8 && it.y <= y2 + 0.8
          : it.x >= x1 && it.x <= x2 && it.y >= y1 && it.y <= y2;
        if (inBounds) {
          selectedItemSet.add(idx);
          if (it.groupId) {
            this.items.forEach((other, oIdx) => {
              if (other.groupId === it.groupId) selectedItemSet.add(oIdx);
            });
          }
        }
      });
      this.state.selectedItemIndices = Array.from(selectedItemSet);
      if (this.state.selectedItemIndices.length > 0) {
        this.state.selectedItemIndex = this.state.selectedItemIndices[0];
      }

      // Select lines in box
      this.state.selectedLineIndices = [];
      this.lines.forEach((l, idx) => {
        const inBounds = isCrossing
          ? (l.x1 >= x1 && l.x1 <= x2 && l.y1 >= y1 && l.y1 <= y2) ||
            (l.x2 >= x1 && l.x2 <= x2 && l.y2 >= y1 && l.y2 <= y2) ||
            this.isLineIntersectingRect({ x: l.x1, y: l.y1 }, { x: l.x2, y: l.y2 }, x1, y1, x2, y2)
          : (l.x1 >= x1 && l.x1 <= x2 && l.y1 >= y1 && l.y1 <= y2 && l.x2 >= x1 && l.x2 <= x2 && l.y2 >= y1 && l.y2 <= y2);
        if (inBounds) {
          this.state.selectedLineIndices.push(idx);
        }
      });
      if (this.state.selectedLineIndices.length > 0) {
        this.state.selectedLineIndex = this.state.selectedLineIndices[0];
      }

      this.isSelectingBox = false;
      this.selectionBoxStart = null;
      this.selectionBoxEnd = null;
      this.notifyStateChange();
      this.render();
    }
  }

  public handleDoubleClick() {
    // In Paper Space: Double-click inside a Viewport activates/deactivates it (like AutoCAD MSPACE / PSPACE)
    if (this.state.activeSpace === 'PAPER') {
      const sheet = this.getActiveSheet();
      if (!sheet) return;
      const paperP = this.screenToPaper(this.lastMousePos);
      const clickedVp = sheet.viewports.find(
        (vp) => paperP.x >= vp.x && paperP.x <= vp.x + vp.width && paperP.y >= vp.y && paperP.y <= vp.y + vp.height
      );

      if (clickedVp) {
        // Toggle activation
        clickedVp.active = !clickedVp.active;
        this.state.activeViewportId = clickedVp.active ? clickedVp.id : null;
        this.commandPromptText = clickedVp.active
          ? `Viewport [${clickedVp.scaleName}] ATIVA (Modo Espaço do Modelo na Prancha). Arraste com o mouse para enquadrar.`
          : 'Viewport desativada. Modo Espaço do Papel ativo.';
      } else {
        // Double clicked on paper background -> deactivate all viewports
        sheet.viewports.forEach((v) => (v.active = false));
        this.state.activeViewportId = null;
        this.commandPromptText = 'Modo Espaço do Papel (Paper Space) ativo.';
      }
      this.notifyStateChange();
      this.render();
      return;
    }

    // In Model Space: Finish Polyline or Wall Chain
    if (this.state.currentTool === 'POLYLINE' && this.currentDrawingPoints.length >= 2) {
      this.polylines.push({
        id: `poly-${Date.now()}`,
        points: [...this.currentDrawingPoints],
        closed: false,
        layerId: this.state.activeLayerId || 'layer-linhas',
        color: this.getLayerColor(this.state.activeLayerId),
        lineWidth: 1.5
      });
      this.currentDrawingPoints = [];
      this.saveStateToHistory();
      this.commandPromptText = 'Polilinha finalizada.';
      this.notifyStateChange();
      this.render();
    }
  }

  public handleWheel(e: WheelEvent) {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;

    const rect = this.canvas.getBoundingClientRect();
    const mousePx = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    if (this.state.activeSpace === 'PAPER') {
      const sheet = this.getActiveSheet();
      // If viewport is active and not locked, zoom model scale inside viewport
      if (sheet && this.state.activeViewportId) {
        const vp = sheet.viewports.find((v) => v.id === this.state.activeViewportId);
        if (vp && !vp.locked) {
          // Adjust scale ratio smoothly
          vp.scaleRatio = Math.max(5, Math.round(vp.scaleRatio * (e.deltaY < 0 ? 0.9 : 1.1)));
          vp.scaleName = `1:${vp.scaleRatio}`;
          this.render();
          return;
        }
      }

      // Otherwise zoom paper sheet view
      const paperBefore = this.screenToPaper(mousePx);
      this.state.paperZoom *= zoomFactor;
      this.state.paperPan.x = mousePx.x - paperBefore.x * this.state.paperZoom;
      this.state.paperPan.y = mousePx.y - paperBefore.y * this.state.paperZoom;
      this.render();
    } else {
      // Zoom Model Space
      const worldBefore = this.screenToWorld(mousePx);
      this.state.zoom *= zoomFactor;
      this.state.pan.x = mousePx.x - worldBefore.x * this.state.zoom;
      this.state.pan.y = mousePx.y - worldBefore.y * this.state.zoom;
      this.render();
    }
  }

  public handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      this.cancelCurrentTool();
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      this.deleteSelection();
      return;
    }
    if (e.key === 'F8') {
      e.preventDefault();
      this.toggleOrtho();
      return;
    }
    if (e.key === 'F3') {
      e.preventDefault();
      this.toggleOsnap();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) this.redo();
      else this.undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      this.redo();
      return;
    }
    if (e.key === 'Enter') {
      if (this.state.currentTool === 'POLYLINE' && this.currentDrawingPoints.length >= 2) {
        this.polylines.push({
          id: `poly-${Date.now()}`,
          points: [...this.currentDrawingPoints],
          closed: false,
          layerId: this.state.activeLayerId || 'layer-linhas',
          color: this.getLayerColor(this.state.activeLayerId),
          lineWidth: 1.5
        });
        this.currentDrawingPoints = [];
        this.saveStateToHistory();
        this.notifyStateChange();
        this.render();
      }
    }
  }

  private completePointInput(point: Point2D) {
    this.mouseWorldPos = point;
    this.handleModelToolMouseDown(point, this.worldToScreen(point), new MouseEvent('mousedown'));
  }

  // ==========================================
  // AUTOCAD 2D MODIFY OPERATIONS
  // ==========================================
  private executeTrimAtPoint(pt: Point2D) {
    // 1. Check if clicking near any line to trim it at intersections
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i];
      if (this.isPointNearSegment(pt, { x: line.x1, y: line.y1 }, { x: line.x2, y: line.y2 }, 0.5)) {
        // Collect all intersections along this line
        const inters: Point2D[] = [];
        const p1 = { x: line.x1, y: line.y1 };
        const p2 = { x: line.x2, y: line.y2 };

        for (let j = 0; j < this.lines.length; j++) {
          if (i === j) continue;
          const other = this.lines[j];
          const inter = this.getLineIntersection(p1, p2, { x: other.x1, y: other.y1 }, { x: other.x2, y: other.y2 });
          if (inter) inters.push(inter);
        }

        // Check walls intersections
        this.chains.forEach((ch) => {
          for (let k = 0; k < ch.length - 1; k++) {
            const inter = this.getLineIntersection(p1, p2, ch[k], ch[k + 1]);
            if (inter) inters.push(inter);
          }
        });

        if (inters.length > 0) {
          // Sort intersections along line direction
          inters.sort((a, b) => Math.hypot(a.x - p1.x, a.y - p1.y) - Math.hypot(b.x - p1.x, b.y - p1.y));
          // Split and remove clicked segment
          this.lines.splice(i, 1);
          this.lines.push({
            id: `line-${Date.now()}-1`,
            x1: p1.x,
            y1: p1.y,
            x2: inters[0].x,
            y2: inters[0].y,
            layerId: line.layerId,
            color: line.color,
            lineWidth: line.lineWidth
          });
          this.saveStateToHistory();
          this.commandPromptText = 'Linha aparada (TRIM) com sucesso.';
          this.notifyStateChange();
          this.render();
          return;
        } else {
          // Delete entire line if no intersections
          this.lines.splice(i, 1);
          this.saveStateToHistory();
          this.commandPromptText = 'Linha removida.';
          this.notifyStateChange();
          this.render();
          return;
        }
      }
    }
  }

  private executeExtendAtPoint(pt: Point2D) {
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i];
      if (this.isPointNearSegment(pt, { x: line.x1, y: line.y1 }, { x: line.x2, y: line.y2 }, 0.5)) {
        // Extend towards clicked end
        const distToP1 = Math.hypot(pt.x - line.x1, pt.y - line.y1);
        const distToP2 = Math.hypot(pt.x - line.x2, pt.y - line.y2);
        const extendP2 = distToP2 < distToP1;

        const rayStart = extendP2 ? { x: line.x1, y: line.y1 } : { x: line.x2, y: line.y2 };
        const rayEnd = extendP2 ? { x: line.x2, y: line.y2 } : { x: line.x1, y: line.y1 };
        const dir = { x: rayEnd.x - rayStart.x, y: rayEnd.y - rayStart.y };
        const len = Math.hypot(dir.x, dir.y);
        if (len === 0) continue;
        const normDir = { x: dir.x / len, y: dir.y / len };

        // Raycast up to 50 meters
        const farPoint = { x: rayEnd.x + normDir.x * 50, y: rayEnd.y + normDir.y * 50 };
        let closestInter: Point2D | null = null;
        let closestDist = Infinity;

        // Check against other lines
        this.lines.forEach((other, oIdx) => {
          if (oIdx === i) return;
          const inter = this.getLineIntersection(rayEnd, farPoint, { x: other.x1, y: other.y1 }, { x: other.x2, y: other.y2 });
          if (inter) {
            const d = Math.hypot(inter.x - rayEnd.x, inter.y - rayEnd.y);
            if (d > 0.01 && d < closestDist) {
              closestDist = d;
              closestInter = inter;
            }
          }
        });

        // Check against walls
        this.chains.forEach((ch) => {
          for (let k = 0; k < ch.length - 1; k++) {
            const inter = this.getLineIntersection(rayEnd, farPoint, ch[k], ch[k + 1]);
            if (inter) {
              const d = Math.hypot(inter.x - rayEnd.x, inter.y - rayEnd.y);
              if (d > 0.01 && d < closestDist) {
                closestDist = d;
                closestInter = inter;
              }
            }
          }
        });

        if (closestInter) {
          if (extendP2) {
            line.x2 = (closestInter as Point2D).x;
            line.y2 = (closestInter as Point2D).y;
          } else {
            line.x1 = (closestInter as Point2D).x;
            line.y1 = (closestInter as Point2D).y;
          }
          this.saveStateToHistory();
          this.commandPromptText = `Linha estendida (EXTEND) até a fronteira (${closestDist.toFixed(2)}m).`;
          this.notifyStateChange();
          this.render();
          return;
        }
      }
    }
  }

  private executeOffsetAtPoint(pt: Point2D) {
    const dist = this.modifyPickState.distance || 0.15;
    for (let i = 0; i < this.lines.length; i++) {
      const l = this.lines[i];
      if (this.isPointNearSegment(pt, { x: l.x1, y: l.y1 }, { x: l.x2, y: l.y2 }, 1.0)) {
        const dx = l.x2 - l.x1;
        const dy = l.y2 - l.y1;
        const len = Math.hypot(dx, dy);
        if (len === 0) continue;
        const perpX = -dy / len;
        const perpY = dx / len;

        // Determine side based on click
        const mid = { x: (l.x1 + l.x2) / 2, y: (l.y1 + l.y2) / 2 };
        const clickSide = (pt.x - mid.x) * perpX + (pt.y - mid.y) * perpY;
        const sign = clickSide >= 0 ? 1 : -1;

        this.lines.push({
          id: `line-${Date.now()}`,
          x1: l.x1 + perpX * dist * sign,
          y1: l.y1 + perpY * dist * sign,
          x2: l.x2 + perpX * dist * sign,
          y2: l.y2 + perpY * dist * sign,
          layerId: l.layerId,
          color: l.color,
          lineWidth: l.lineWidth
        });
        this.saveStateToHistory();
        this.commandPromptText = `Deslocamento (OFFSET) de ${dist}m criado com sucesso.`;
        this.notifyStateChange();
        this.render();
        return;
      }
    }
  }

  private executeFilletAtPoint(pt: Point2D) {
    // Find line near point
    const hitLine = this.lines.find((l) => this.isPointNearSegment(pt, { x: l.x1, y: l.y1 }, { x: l.x2, y: l.y2 }, 0.5));
    if (!hitLine) return;

    if (!this.modifyPickState.sourceEntity) {
      this.modifyPickState.sourceEntity = hitLine;
      this.commandPromptText = 'FILLET: Primeira linha selecionada. Clique na segunda linha para unir:';
    } else {
      const l1 = this.modifyPickState.sourceEntity as CadLine;
      const l2 = hitLine;
      const inter = this.getLineIntersection({ x: l1.x1, y: l1.y1 }, { x: l1.x2, y: l1.y2 }, { x: l2.x1, y: l2.y1 }, { x: l2.x2, y: l2.y2 });
      if (inter) {
        l1.x2 = inter.x;
        l1.y2 = inter.y;
        l2.x1 = inter.x;
        l2.y1 = inter.y;
        this.saveStateToHistory();
        this.commandPromptText = 'Concordância (FILLET) executada no canto.';
      }
      this.modifyPickState = {};
      this.notifyStateChange();
      this.render();
    }
  }

  private executeBreakAtPoint(pt: Point2D) {
    for (let i = 0; i < this.lines.length; i++) {
      const l = this.lines[i];
      if (this.isPointNearSegment(pt, { x: l.x1, y: l.y1 }, { x: l.x2, y: l.y2 }, 0.5)) {
        if (!this.modifyPickState.basePoint) {
          this.modifyPickState.basePoint = pt;
          this.modifyPickState.sourceEntity = l;
          this.commandPromptText = 'QUEBRAR (BREAK): Primeiro ponto marcado. Clique no segundo ponto para abrir o corte:';
        } else {
          const p1 = this.modifyPickState.basePoint;
          const p2 = pt;
          this.lines.splice(i, 1);
          this.lines.push({
            id: `line-${Date.now()}-1`,
            x1: l.x1,
            y1: l.y1,
            x2: p1.x,
            y2: p1.y,
            layerId: l.layerId,
            color: l.color
          });
          this.lines.push({
            id: `line-${Date.now()}-2`,
            x1: p2.x,
            y1: p2.y,
            x2: l.x2,
            y2: l.y2,
            layerId: l.layerId,
            color: l.color
          });
          this.modifyPickState = {};
          this.saveStateToHistory();
          this.commandPromptText = 'Elemento quebrado (BREAK) com sucesso.';
          this.notifyStateChange();
          this.render();
          return;
        }
      }
    }
  }

  public explodeSelection() {
    // Explode closed polylines into individual lines
    let exploded = 0;
    const remainingPolylines = this.polylines.filter((pl) => {
      if (pl.closed) {
        for (let i = 0; i < pl.points.length; i++) {
          const next = pl.points[(i + 1) % pl.points.length];
          this.lines.push({
            id: `line-${Date.now()}-${i}`,
            x1: pl.points[i].x,
            y1: pl.points[i].y,
            x2: next.x,
            y2: next.y,
            layerId: pl.layerId,
            color: pl.color
          });
        }
        exploded++;
        return false;
      }
      return true;
    });

    if (exploded > 0) {
      this.polylines = remainingPolylines;
      this.saveStateToHistory();
      this.commandPromptText = `${exploded} polilinha(s) explodida(s) em linhas individuais.`;
      this.notifyStateChange();
      this.render();
    }
  }

  public rotateSelection() {
    if (this.state.selectedItemIndex !== -1 && this.items[this.state.selectedItemIndex]) {
      this.items[this.state.selectedItemIndex].rotation = ((this.items[this.state.selectedItemIndex].rotation || 0) + 90) % 360;
      this.saveStateToHistory();
      this.notifyStateChange();
      this.render();
    }
  }

  private isLineIntersectingRect(p1: Point2D, p2: Point2D, x1: number, y1: number, x2: number, y2: number): boolean {
    return (
      !!this.getLineIntersection(p1, p2, { x: x1, y: y1 }, { x: x2, y: y1 }) ||
      !!this.getLineIntersection(p1, p2, { x: x2, y: y1 }, { x: x2, y: y2 }) ||
      !!this.getLineIntersection(p1, p2, { x: x2, y: y2 }, { x: x1, y: y2 }) ||
      !!this.getLineIntersection(p1, p2, { x: x1, y: y2 }, { x: x1, y: y1 })
    );
  }

  public updateSelectedWall(height: number, thickness: number) {
    if (this.state.selectedChainIndex === -1) return;
    const idx = this.state.selectedChainIndex;
    if (!this.chainProperties[idx]) {
      this.chainProperties[idx] = { height: 2.8, thickness: 0.2 };
    }
    this.chainProperties[idx].height = Math.max(0.1, Number(height) || 2.8);
    this.chainProperties[idx].thickness = Math.max(0.05, Number(thickness) || 0.2);
    this.saveStateToHistory();
    this.notifyStateChange();
    this.render();
  }

  public updateSelectedRoof(roofType: RoofType, pitch: number, overhang: number) {
    if (this.state.selectedRoofIndex === -1 || !this.roofs[this.state.selectedRoofIndex]) return;
    const rf = this.roofs[this.state.selectedRoofIndex];
    rf.roofType = roofType;
    rf.pitch = Math.max(5, Number(pitch) || 30);
    rf.overhang = Math.max(0, Number(overhang) || 0.5);
    this.saveStateToHistory();
    this.notifyStateChange();
    this.render();
  }

  public groupSelection() {
    const indices = this.state.selectedItemIndices.length > 0
      ? this.state.selectedItemIndices
      : (this.state.selectedItemIndex !== -1 ? [this.state.selectedItemIndex] : []);
    if (indices.length < 2) return;
    const newGroupId = `group_${Date.now()}`;
    indices.forEach((idx) => {
      if (this.items[idx]) {
        this.items[idx].groupId = newGroupId;
      }
    });
    this.saveStateToHistory();
    this.commandPromptText = `${indices.length} objetos agrupados com sucesso.`;
    this.notifyStateChange();
    this.render();
  }

  public ungroupSelection() {
    const indices = this.state.selectedItemIndices.length > 0
      ? this.state.selectedItemIndices
      : (this.state.selectedItemIndex !== -1 ? [this.state.selectedItemIndex] : []);
    indices.forEach((idx) => {
      if (this.items[idx]) {
        delete this.items[idx].groupId;
      }
    });
    this.saveStateToHistory();
    this.commandPromptText = `Objetos desagrupados.`;
    this.notifyStateChange();
    this.render();
  }

  public distributeSelection(direction: 'horizontal' | 'vertical') {
    const indices = this.state.selectedItemIndices.length > 0
      ? [...this.state.selectedItemIndices]
      : (this.state.selectedItemIndex !== -1 ? [this.state.selectedItemIndex] : []);
    if (indices.length < 3) return;

    const selected = indices.map((i) => this.items[i]).filter(Boolean);
    if (direction === 'horizontal') {
      selected.sort((a, b) => a.x - b.x);
      const minX = selected[0].x;
      const maxX = selected[selected.length - 1].x;
      const step = (maxX - minX) / (selected.length - 1);
      selected.forEach((it, idx) => {
        it.x = minX + idx * step;
      });
    } else {
      selected.sort((a, b) => a.y - b.y);
      const minY = selected[0].y;
      const maxY = selected[selected.length - 1].y;
      const step = (maxY - minY) / (selected.length - 1);
      selected.forEach((it, idx) => {
        it.y = minY + idx * step;
      });
    }
    this.saveStateToHistory();
    this.commandPromptText = `Distribuição ${direction === 'horizontal' ? 'horizontal' : 'vertical'} aplicada com espaçamento igual.`;
    this.notifyStateChange();
    this.render();
  }

  public handleKeyUp(e: KeyboardEvent) {
    if (e.key === 'Shift') {
      this.isShiftOrthoActive = false;
      this.render();
    }
  }

  public deleteSelection() {
    let count = 0;

    // 1. Multi selected items
    const itemIndicesToDelete = new Set<number>();
    if (this.state.selectedItemIndex !== -1) itemIndicesToDelete.add(this.state.selectedItemIndex);
    if (this.state.selectedItemIndices?.length > 0) {
      this.state.selectedItemIndices.forEach((idx) => itemIndicesToDelete.add(idx));
    }
    if (itemIndicesToDelete.size > 0) {
      this.items = this.items.filter((_, idx) => !itemIndicesToDelete.has(idx));
      this.state.selectedItemIndex = -1;
      this.state.selectedItemIndices = [];
      count += itemIndicesToDelete.size;
    }

    // 2. Multi selected lines
    const lineIndicesToDelete = new Set<number>();
    if (this.state.selectedLineIndex !== -1) lineIndicesToDelete.add(this.state.selectedLineIndex);
    if (this.state.selectedLineIndices?.length > 0) {
      this.state.selectedLineIndices.forEach((idx) => lineIndicesToDelete.add(idx));
    }
    if (lineIndicesToDelete.size > 0) {
      this.lines = this.lines.filter((_, idx) => !lineIndicesToDelete.has(idx));
      this.state.selectedLineIndex = -1;
      this.state.selectedLineIndices = [];
      count += lineIndicesToDelete.size;
    }

    // 3. Circles
    if (this.state.selectedCircleIndex !== -1) {
      this.circles.splice(this.state.selectedCircleIndex, 1);
      this.state.selectedCircleIndex = -1;
      count++;
    }

    // 4. Polylines
    if (this.state.selectedPolylineIndex !== -1) {
      this.polylines.splice(this.state.selectedPolylineIndex, 1);
      this.state.selectedPolylineIndex = -1;
      count++;
    }

    // 5. Arcs
    if (this.state.selectedArcIndex !== -1) {
      this.arcs.splice(this.state.selectedArcIndex, 1);
      this.state.selectedArcIndex = -1;
      count++;
    }

    // 6. Hatches
    if (this.state.selectedHatchIndex !== -1) {
      this.hatches.splice(this.state.selectedHatchIndex, 1);
      this.state.selectedHatchIndex = -1;
      count++;
    }

    // 7. Walls (chains)
    if (this.state.selectedChainIndex !== -1) {
      this.chains.splice(this.state.selectedChainIndex, 1);
      delete this.chainProperties[this.state.selectedChainIndex];
      this.state.selectedChainIndex = -1;
      count++;
    }

    // 8. Floors
    if (this.state.selectedFloorIndex !== -1) {
      this.floors.splice(this.state.selectedFloorIndex, 1);
      this.state.selectedFloorIndex = -1;
      count++;
    }

    // 8.1 Roofs
    if (this.state.selectedRoofIndex !== -1) {
      this.roofs.splice(this.state.selectedRoofIndex, 1);
      this.state.selectedRoofIndex = -1;
      count++;
    }

    // 9. Dimensions
    if (this.state.selectedDimIndex !== -1) {
      this.dimensions.splice(this.state.selectedDimIndex, 1);
      this.state.selectedDimIndex = -1;
      count++;
    }

    // 10. Annotations
    if (this.state.selectedAnnotationIndex !== -1) {
      this.annotations.splice(this.state.selectedAnnotationIndex, 1);
      this.state.selectedAnnotationIndex = -1;
      count++;
    }

    // 11. Texts
    if (this.state.selectedTextIndex !== -1) {
      this.texts.splice(this.state.selectedTextIndex, 1);
      this.state.selectedTextIndex = -1;
      count++;
    }

    if (count > 0) {
      this.saveStateToHistory();
      this.commandPromptText = `${count} elemento(s) deletado(s).`;
      this.notifyStateChange();
      this.render();
    }
  }

  public clearSelections() {
    this.state.selectedItemIndex = -1;
    this.state.selectedChainIndex = -1;
    this.state.selectedFloorIndex = -1;
    this.state.selectedRoofIndex = -1;
    this.state.selectedTextIndex = -1;
    this.state.selectedHostedIndex = -1;
    this.state.selectedLineIndex = -1;
    this.state.selectedPolylineIndex = -1;
    this.state.selectedCircleIndex = -1;
    this.state.selectedArcIndex = -1;
    this.state.selectedHatchIndex = -1;
    this.state.selectedDimIndex = -1;
    this.state.selectedAnnotationIndex = -1;
    this.state.selectedViewportIndex = -1;
    this.state.selectedItemIndices = [];
    this.state.selectedLineIndices = [];
  }

  public selectEntity(type: 'item' | 'wall' | 'roof' | 'floor' | 'hosted' | 'line' | 'text' | 'dim', index: number) {
    this.clearSelections();
    if (type === 'item' && this.items[index]) {
      this.state.selectedItemIndex = index;
      this.state.selectedItemIndices = [index];
    } else if (type === 'wall' && this.chains[index]) {
      this.state.selectedChainIndex = index;
    } else if (type === 'roof' && this.roofs[index]) {
      this.state.selectedRoofIndex = index;
    } else if (type === 'floor' && this.floors[index]) {
      this.state.selectedFloorIndex = index;
    } else if (type === 'hosted' && this.hostedObjs[index]) {
      this.state.selectedHostedIndex = index;
    } else if (type === 'line' && this.lines[index]) {
      this.state.selectedLineIndex = index;
      this.state.selectedLineIndices = [index];
    } else if (type === 'text' && this.texts[index]) {
      this.state.selectedTextIndex = index;
    } else if (type === 'dim' && this.dimensions[index]) {
      this.state.selectedDimIndex = index;
    }
    this.notifyStateChange();
    this.render();
  }

  public zoomExtents() {
    if (this.chains.length === 0 && this.lines.length === 0 && this.items.length === 0) {
      this.state.zoom = 40;
      this.state.pan = { x: this.canvas.width / 2, y: this.canvas.height / 2 };
      this.render();
      return;
    }

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    this.chains.forEach((ch) => ch.forEach((pt) => {
      minX = Math.min(minX, pt.x);
      minY = Math.min(minY, pt.y);
      maxX = Math.max(maxX, pt.x);
      maxY = Math.max(maxY, pt.y);
    }));
    this.lines.forEach((l) => {
      minX = Math.min(minX, l.x1, l.x2);
      minY = Math.min(minY, l.y1, l.y2);
      maxX = Math.max(maxX, l.x1, l.x2);
      maxY = Math.max(maxY, l.y1, l.y2);
    });

    const w = maxX - minX;
    const h = maxY - minY;
    if (w > 0 && h > 0) {
      const zoomX = (this.canvas.width * 0.8) / w;
      const zoomY = (this.canvas.height * 0.8) / h;
      this.state.zoom = Math.min(zoomX, zoomY, 80);
      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      this.state.pan = {
        x: this.canvas.width / 2 - centerX * this.state.zoom,
        y: this.canvas.height / 2 - centerY * this.state.zoom
      };
      this.render();
    }
  }

  // ==========================================
  // RENDER MAIN LOOP
  // ==========================================
  public render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.save();
    ctx.clearRect(0, 0, w, h);

    if (this.state.activeSpace === 'PAPER') {
      this.renderPaperSpace(ctx, w, h);
    } else {
      this.renderModelSpace(ctx, w, h);
    }

    ctx.restore();
  }

  // ==========================================
  // MODEL SPACE RENDERING
  // ==========================================
  public renderModelSpace(ctx: CanvasRenderingContext2D, w: number, h: number) {
    // Model Space Background (AutoCAD Dark Charcoal)
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, w, h);

    // 1. Grid
    if (this.state.gridVisible) {
      this.drawModelGrid(ctx, w, h);
    }

    // 2. Floors & Rooms (Chão Base)
    this.floors.forEach((f, idx) => {
      const isSelected = idx === this.state.selectedFloorIndex;
      const p1 = this.worldToScreen({ x: f.x1, y: f.y1 });
      const p2 = this.worldToScreen({ x: f.x2, y: f.y2 });
      const rx = Math.min(p1.x, p2.x);
      const ry = Math.min(p1.y, p2.y);
      const rw = Math.abs(p2.x - p1.x);
      const rh = Math.abs(p2.y - p1.y);

      ctx.fillStyle = f.type === 'WOOD' ? 'rgba(180, 83, 9, 0.15)' : 'rgba(148, 163, 184, 0.12)';
      ctx.fillRect(rx, ry, rw, rh);

      if (isSelected) {
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.setLineDash([]);

        ctx.fillStyle = '#6366f1';
        ctx.fillRect(rx, ry - 16, 110, 14);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText(f.label ? `PISO: ${f.label}` : 'PISO SELECIONADO', rx + 4, ry - 5);
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx, ry, rw, rh);
      }
    });

    // 2.1 Roofs (Telhados 3D / Cobertura)
    this.roofs.forEach((rf, idx) => {
      const isSelected = idx === this.state.selectedRoofIndex;
      const p1 = this.worldToScreen({ x: rf.x1, y: rf.y1 });
      const p2 = this.worldToScreen({ x: rf.x2, y: rf.y2 });
      const rx = Math.min(p1.x, p2.x);
      const ry = Math.min(p1.y, p2.y);
      const rw = Math.abs(p2.x - p1.x);
      const rh = Math.abs(p2.y - p1.y);

      // Roof Base Fill & Hatching
      ctx.fillStyle = isSelected ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.12)';
      ctx.fillRect(rx, ry, rw, rh);

      // Draw Roof Ridge & Hip lines (Diagonals for 4-pitch or center ridge for 2-pitch)
      ctx.strokeStyle = isSelected ? '#f59e0b' : 'rgba(245, 158, 11, 0.6)';
      ctx.lineWidth = isSelected ? 2 : 1.5;
      ctx.beginPath();
      if (rf.roofType === 'GABLE') {
        // 2-pitch center ridge
        ctx.moveTo(rx, ry + rh / 2);
        ctx.lineTo(rx + rw, ry + rh / 2);
      } else {
        // 4-pitch hip diagonals
        const cx = rx + rw / 2;
        const cy = ry + rh / 2;
        ctx.moveTo(rx, ry); ctx.lineTo(cx, cy);
        ctx.moveTo(rx + rw, ry); ctx.lineTo(cx, cy);
        ctx.moveTo(rx + rw, ry + rh); ctx.lineTo(cx, cy);
        ctx.moveTo(rx, ry + rh); ctx.lineTo(cx, cy);
      }
      ctx.stroke();

      if (isSelected) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.setLineDash([]);

        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(rx, ry - 16, 130, 14);
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText(`TELHADO: ${rf.roofType || '4 ÁGUAS'} (${rf.pitch || 30}%)`, rx + 4, ry - 5);
      } else {
        ctx.strokeRect(rx, ry, rw, rh);
      }
    });

    // 3. Hatches
    this.hatches.forEach((hatch) => this.drawHatch(ctx, hatch, this.state.zoom, this.state.pan));

    // 4. Walls
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    this.chains.forEach((chain, idx) => {
      const isSelected = idx === this.state.selectedChainIndex;
      const thickness = (this.chainProperties[idx]?.thickness || 0.2) * this.state.zoom;
      ctx.strokeStyle = isSelected ? '#06b6d4' : '#e4e4e7';
      ctx.lineWidth = Math.max(3, thickness);
      ctx.beginPath();
      for (let i = 0; i < chain.length; i++) {
        const sp = this.worldToScreen(chain[i]);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();
    });

    // 5. 2D Lines
    this.lines.forEach((l, idx) => {
      const isSelected = idx === this.state.selectedLineIndex;
      const p1 = this.worldToScreen({ x: l.x1, y: l.y1 });
      const p2 = this.worldToScreen({ x: l.x2, y: l.y2 });
      ctx.strokeStyle = isSelected ? '#06b6d4' : (l.color || '#a1a1aa');
      ctx.lineWidth = isSelected ? 3 : (l.lineWidth || 1.5);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });

    // 6. 2D Polylines
    this.polylines.forEach((pl) => {
      if (pl.points.length < 2) return;
      ctx.strokeStyle = pl.color || '#a1a1aa';
      ctx.lineWidth = pl.lineWidth || 1.5;
      ctx.beginPath();
      pl.points.forEach((pt, idx) => {
        const sp = this.worldToScreen(pt);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      if (pl.closed) ctx.closePath();
      ctx.stroke();
    });

    // 7. Circles & Arcs
    this.circles.forEach((c) => {
      const cp = this.worldToScreen({ x: c.cx, y: c.cy });
      const r = c.radius * this.state.zoom;
      ctx.strokeStyle = c.color || '#a1a1aa';
      ctx.lineWidth = c.lineWidth || 1.5;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    this.arcs.forEach((a) => {
      const cp = this.worldToScreen({ x: a.cx, y: a.cy });
      const r = a.radius * this.state.zoom;
      ctx.strokeStyle = a.color || '#a1a1aa';
      ctx.lineWidth = a.lineWidth || 1.5;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, r, a.startAngle, a.endAngle, a.counterClockwise);
      ctx.stroke();
    });

    // 8. Hosted Objects (Doors & Windows)
    this.hostedObjs.forEach((h) => {
      const ch = this.chains[h.chainIdx];
      if (ch && ch[h.segmentIdx] && ch[h.segmentIdx + 1]) {
        const p1 = ch[h.segmentIdx];
        const p2 = ch[h.segmentIdx + 1];
        const hx = p1.x + (p2.x - p1.x) * h.t;
        const hy = p1.y + (p2.y - p1.y) * h.t;
        const sp = this.worldToScreen({ x: hx, y: hy });
        ctx.fillStyle = h.type.includes('DOOR') ? '#f59e0b' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 9. Items / Blocks & MEP Symbols (Instalações Elétricas, Hidráulicas, Terrenos e Mobiliário)
    this.items.forEach((it, idx) => {
      const isSelected = idx === this.state.selectedItemIndex || this.state.selectedItemIndices.includes(idx);
      const sp = this.worldToScreen({ x: it.x, y: it.y });
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(((it.rotation || 0) * Math.PI) / 180);

      const isElectrical = ['SWITCH', 'SOCKET', 'LAMP', 'BREAKER_BOX', 'CONDUIT', 'SOLAR_PANEL', 'LIGHT'].some((k) => it.type.includes(k));
      const isHydraulic = ['VALVE', 'TAP', 'PIPE', 'DRAIN', 'TOILET', 'SINK', 'SHOWER', 'WATER_TANK', 'PUMP'].some((k) => it.type.includes(k));
      const isTerrain = it.type.startsWith('TERRAIN') || it.type.startsWith('POOL');

      if (it.type === 'SOCKET') {
        // Tomada ABNT 2D (Círculo com triângulo/preenchimento)
        ctx.strokeStyle = isSelected ? '#06b6d4' : '#f59e0b';
        ctx.fillStyle = isSelected ? 'rgba(6, 182, 212, 0.3)' : 'rgba(245, 158, 11, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isSelected ? '#06b6d4' : '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 10, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
      } else if (it.type === 'SWITCH') {
        // Interruptor ABNT 2D (Círculo com haste e letra S)
        ctx.strokeStyle = isSelected ? '#06b6d4' : '#f59e0b';
        ctx.fillStyle = '#18181b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(14, -6);
        ctx.stroke();

        ctx.fillStyle = isSelected ? '#06b6d4' : '#f59e0b';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('S', 0, 3);
      } else if (it.type === 'LAMP' || it.type === 'LIGHT') {
        // Ponto de Luz no Teto ABNT 2D
        ctx.strokeStyle = isSelected ? '#06b6d4' : '#facc15';
        ctx.fillStyle = isSelected ? 'rgba(6, 182, 212, 0.3)' : 'rgba(250, 204, 21, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(-8, -8); ctx.lineTo(8, 8);
        ctx.moveTo(-8, 8); ctx.lineTo(8, -8);
        ctx.stroke();
      } else if (it.type === 'VALVE') {
        // Registro de Pressão / Gaveta Hidráulica
        ctx.strokeStyle = isSelected ? '#06b6d4' : '#38bdf8';
        ctx.fillStyle = isSelected ? 'rgba(6, 182, 212, 0.4)' : 'rgba(56, 189, 248, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-10, -8); ctx.lineTo(10, 8); ctx.lineTo(10, -8); ctx.lineTo(-10, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (it.type === 'TAP') {
        // Torneira Hidráulica
        ctx.strokeStyle = isSelected ? '#06b6d4' : '#38bdf8';
        ctx.fillStyle = isSelected ? 'rgba(6, 182, 212, 0.4)' : 'rgba(56, 189, 248, 0.3)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(10, 0);
        ctx.lineTo(10, 6);
        ctx.stroke();
      } else if (isTerrain) {
        // Terrenos e Piscinas com dimensão real
        const wPx = (it.bimData?.width || 8.0) * this.state.zoom;
        const dPx = (it.bimData?.depth || 8.0) * this.state.zoom;
        ctx.strokeStyle = isSelected ? '#06b6d4' : it.type.includes('POOL') ? '#0284c7' : '#15803d';
        ctx.fillStyle = isSelected
          ? 'rgba(6, 182, 212, 0.2)'
          : it.type.includes('POOL')
          ? 'rgba(2, 132, 199, 0.25)'
          : 'rgba(21, 128, 61, 0.2)';
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.fillRect(-wPx / 2, -dPx / 2, wPx, dPx);
        ctx.strokeRect(-wPx / 2, -dPx / 2, wPx, dPx);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(it.type.replace(/_/g, ' '), 0, 4);
      } else {
        // Blocos gerais de mobiliário / vegetação
        ctx.strokeStyle = isSelected ? '#06b6d4' : isElectrical ? '#f59e0b' : isHydraulic ? '#38bdf8' : '#10b981';
        ctx.fillStyle = isSelected
          ? 'rgba(6, 182, 212, 0.2)'
          : isElectrical
          ? 'rgba(245, 158, 11, 0.15)'
          : isHydraulic
          ? 'rgba(56, 189, 248, 0.15)'
          : 'rgba(16, 185, 129, 0.15)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-16, -16, 32, 32);
        ctx.fillRect(-16, -16, 32, 32);
        ctx.fillStyle = '#ffffff';
        ctx.font = '9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(it.type.replace(/_/g, ' '), 0, 3);
      }

      ctx.restore();
    });

    // 10. Dimensions & Cotas Arquitetônicas
    if (this.state.dimsVisible) {
      this.dimensions.forEach((dim) => this.drawArchitecturalDimension(ctx, dim));
    }

    // 11. Annotations (Levels, Section cuts, Leaders, Titles)
    this.annotations.forEach((ann) => this.drawAnnotation(ctx, ann));

    // 12. Texts
    this.texts.forEach((t) => {
      const sp = this.worldToScreen({ x: t.x, y: t.y });
      ctx.fillStyle = '#f4f4f5';
      ctx.font = '13px "Courier New", monospace';
      ctx.textAlign = 'center';
      const lines = t.label.split('\n');
      lines.forEach((line, lineIdx) => {
        ctx.fillText(line, sp.x, sp.y + lineIdx * 16);
      });
    });

    // 13. Drawing In-Progress Preview
    this.drawCurrentDrawingPreview(ctx);

    // 14. OSNAP Visual Marker
    if (this.currentOsnap) {
      this.drawOsnapGlyph(ctx, this.currentOsnap);
    }

    // 15. Selection Box
    if (this.isSelectingBox && this.selectionBoxStart && this.selectionBoxEnd) {
      const p1 = this.worldToScreen(this.selectionBoxStart);
      const p2 = this.worldToScreen(this.selectionBoxEnd);
      const isCrossing = p2.x < p1.x; // AutoCAD: drag left = green crossing, drag right = blue window
      ctx.fillStyle = isCrossing ? 'rgba(34, 197, 94, 0.15)' : 'rgba(59, 130, 246, 0.15)';
      ctx.strokeStyle = isCrossing ? '#22c55e' : '#3b82f6';
      ctx.lineWidth = 1;
      if (isCrossing) ctx.setLineDash([4, 4]);
      ctx.fillRect(Math.min(p1.x, p2.x), Math.min(p1.y, p2.y), Math.abs(p2.x - p1.x), Math.abs(p2.y - p1.y));
      ctx.strokeRect(Math.min(p1.x, p2.x), Math.min(p1.y, p2.y), Math.abs(p2.x - p1.x), Math.abs(p2.y - p1.y));
      ctx.setLineDash([]);
    }

    // 16. Multi-Selection Bounding Box & Transformation Grips
    if (this.state.selectedItemIndices.length > 1) {
      const selectedItems = this.state.selectedItemIndices.map((i) => this.items[i]).filter(Boolean);
      if (selectedItems.length > 1) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        selectedItems.forEach((it) => {
          minX = Math.min(minX, it.x - 0.7);
          minY = Math.min(minY, it.y - 0.7);
          maxX = Math.max(maxX, it.x + 0.7);
          maxY = Math.max(maxY, it.y + 0.7);
        });

        const tl = this.worldToScreen({ x: minX, y: minY });
        const br = this.worldToScreen({ x: maxX, y: maxY });
        const boxW = br.x - tl.x;
        const boxH = br.y - tl.y;

        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(tl.x, tl.y, boxW, boxH);
        ctx.setLineDash([]);

        // Draw 6 grip handles
        const handles = [
          { x: tl.x, y: tl.y },
          { x: br.x, y: tl.y },
          { x: br.x, y: br.y },
          { x: tl.x, y: br.y },
          { x: (tl.x + br.x) / 2, y: tl.y },
          { x: (tl.x + br.x) / 2, y: br.y }
        ];
        ctx.fillStyle = '#06b6d4';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        handles.forEach((h) => {
          ctx.fillRect(h.x - 3.5, h.y - 3.5, 7, 7);
          ctx.strokeRect(h.x - 3.5, h.y - 3.5, 7, 7);
        });

        // Group Badge if all belong to same group
        const groupIds = new Set(selectedItems.map((it) => it.groupId).filter(Boolean));
        if (groupIds.size === 1) {
          ctx.fillStyle = 'rgba(6, 182, 212, 0.9)';
          ctx.fillRect(tl.x, tl.y - 18, 70, 16);
          ctx.fillStyle = '#000000';
          ctx.font = 'bold 9px sans-serif';
          ctx.fillText('GRUPO CAD', tl.x + 6, tl.y - 6);
        }
      }
    }
  }

  // ==========================================
  // PAPER SPACE RENDERING (PRANCHAS & VIEWPORTS)
  // ==========================================
  public renderPaperSpace(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const sheet = this.getActiveSheet();
    if (!sheet) return;

    // Dark workspace background
    ctx.fillStyle = '#1e1e24';
    ctx.fillRect(0, 0, w, h);

    // Paper Sheet Size in mm
    const paperDim = PAPER_SIZES_MM[sheet.size] || PAPER_SIZES_MM.A1;
    const sheetW_mm = sheet.orientation === 'LANDSCAPE' ? Math.max(paperDim.width, paperDim.height) : Math.min(paperDim.width, paperDim.height);
    const sheetH_mm = sheet.orientation === 'LANDSCAPE' ? Math.min(paperDim.width, paperDim.height) : Math.max(paperDim.width, paperDim.height);

    const sheetTopLeftScreen = this.paperToScreen({ x: 0, y: 0 });
    const sheetWidthScreen = sheetW_mm * this.state.paperZoom;
    const sheetHeightScreen = sheetH_mm * this.state.paperZoom;

    // 1. Sheet Drop Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(sheetTopLeftScreen.x + 8, sheetTopLeftScreen.y + 8, sheetWidthScreen, sheetHeightScreen);

    // 2. White Paper Sheet
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sheetTopLeftScreen.x, sheetTopLeftScreen.y, sheetWidthScreen, sheetHeightScreen);

    // 3. Technical Border Margins (ABNT: 25mm left, 10mm others)
    const m = sheet.margins;
    const borderLeft = this.paperToScreen({ x: m.left, y: m.top });
    const borderWidth = (sheetW_mm - m.left - m.right) * this.state.paperZoom;
    const borderHeight = (sheetH_mm - m.top - m.bottom) * this.state.paperZoom;

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(borderLeft.x, borderLeft.y, borderWidth, borderHeight);

    // 4. Render Viewports on Paper Sheet
    sheet.viewports.forEach((vp, vpIdx) => {
      const vpScreenPos = this.paperToScreen({ x: vp.x, y: vp.y });
      const vpWidthPx = vp.width * this.state.paperZoom;
      const vpHeightPx = vp.height * this.state.paperZoom;
      const isSelected = vpIdx === this.state.selectedViewportIndex;

      // Clip viewport drawing region
      ctx.save();
      ctx.beginPath();
      ctx.rect(vpScreenPos.x, vpScreenPos.y, vpWidthPx, vpHeightPx);
      ctx.clip();

      // Viewport Model Background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(vpScreenPos.x, vpScreenPos.y, vpWidthPx, vpHeightPx);

      // Model Space to Viewport Scale Transformation
      // In AutoCAD: 1m in model at 1:50 scale = 20mm on paper = (20 * paperZoom) px
      const scaleFactor = (1000 / vp.scaleRatio) * this.state.paperZoom;
      const vpCenterScreen = {
        x: vpScreenPos.x + vpWidthPx / 2,
        y: vpScreenPos.y + vpHeightPx / 2
      };

      const modelPanInVp = {
        x: vpCenterScreen.x - vp.targetPoint.x * scaleFactor,
        y: vpCenterScreen.y - vp.targetPoint.y * scaleFactor
      };

      // Draw Model content inside Viewport
      this.renderModelInViewport(ctx, vp, scaleFactor, modelPanInVp);

      ctx.restore();

      // Viewport Border Frame
      ctx.strokeStyle = vp.active ? '#06b6d4' : isSelected ? '#3b82f6' : '#64748b';
      ctx.lineWidth = vp.active ? 3 : 1.5;
      if (!vp.active) ctx.setLineDash([4, 4]);
      ctx.strokeRect(vpScreenPos.x, vpScreenPos.y, vpWidthPx, vpHeightPx);
      ctx.setLineDash([]);

      // Scale Badge below Viewport
      ctx.fillStyle = vp.active ? '#06b6d4' : '#1e293b';
      ctx.fillRect(vpScreenPos.x, vpScreenPos.y + vpHeightPx, 110 * this.state.paperZoom, 18 * this.state.paperZoom);
      ctx.fillStyle = '#ffffff';
      ctx.font = `${Math.max(10, 11 * this.state.paperZoom)}px Inter, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(`ESCALA ${vp.scaleName}`, vpScreenPos.x + 6, vpScreenPos.y + vpHeightPx + 13 * this.state.paperZoom);
    });

    // 5. Standard ABNT Title Block / Carimbo (Selo Técnico)
    this.drawTitleBlockABNT(ctx, sheet, sheetW_mm, sheetH_mm);
  }

  private renderModelInViewport(
    ctx: CanvasRenderingContext2D,
    vp: Viewport,
    scale: number,
    pan: Point2D
  ) {
    const toScreen = (pt: Point2D) => ({
      x: pt.x * scale + pan.x,
      y: pt.y * scale + pan.y
    });

    // Walls
    ctx.lineCap = 'square';
    this.chains.forEach((chain, idx) => {
      const thickness = (this.chainProperties[idx]?.thickness || 0.2) * scale;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(1.5, thickness);
      ctx.beginPath();
      chain.forEach((pt, i) => {
        const p = toScreen(pt);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    });

    // 2D Lines
    this.lines.forEach((l) => {
      const p1 = toScreen({ x: l.x1, y: l.y1 });
      const p2 = toScreen({ x: l.x2, y: l.y2 });
      ctx.strokeStyle = l.color || '#000000';
      ctx.lineWidth = Math.max(1, (l.lineWidth || 1.5) * 0.7);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });

    // Polylines
    this.polylines.forEach((pl) => {
      ctx.strokeStyle = pl.color || '#000000';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      pl.points.forEach((pt, i) => {
        const p = toScreen(pt);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      if (pl.closed) ctx.closePath();
      ctx.stroke();
    });

    // Hatches in Viewport
    this.hatches.forEach((hatch) => this.drawHatch(ctx, hatch, scale, pan));

    // Dimensions in Viewport
    this.dimensions.forEach((dim) => {
      const p1 = toScreen(dim.p1);
      const p2 = toScreen(dim.p2);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      // Tick marks 45
      ctx.beginPath();
      ctx.moveTo(p1.x - 4, p1.y + 4);
      ctx.lineTo(p1.x + 4, p1.y - 4);
      ctx.moveTo(p2.x - 4, p2.y + 4);
      ctx.lineTo(p2.x + 4, p2.y - 4);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(dim.text || '', (p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 4);
    });

    // Annotations in Viewport
    this.annotations.forEach((ann) => {
      const p = toScreen({ x: ann.x, y: ann.y });
      ctx.fillStyle = '#ffffff';
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ann.text, p.x, p.y);
    });
  }

  // ==========================================
  // TITLE BLOCK / CARIMBO ABNT
  // ==========================================
  private drawTitleBlockABNT(
    ctx: CanvasRenderingContext2D,
    sheet: SheetLayout,
    sheetW_mm: number,
    sheetH_mm: number
  ) {
    const tb = sheet.titleBlockData;
    const m = sheet.margins;
    const tbWidth_mm = 175;
    const tbHeight_mm = 60;

    const tbX = sheetW_mm - m.right - tbWidth_mm;
    const tbY = sheetH_mm - m.bottom - tbHeight_mm;

    const screenPos = this.paperToScreen({ x: tbX, y: tbY });
    const screenW = tbWidth_mm * this.state.paperZoom;
    const screenH = tbHeight_mm * this.state.paperZoom;

    // Carimbo Box
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(screenPos.x, screenPos.y, screenW, screenH);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(screenPos.x, screenPos.y, screenW, screenH);

    // Inner Grid Lines
    const lineY1 = screenPos.y + screenH * 0.35;
    const lineY2 = screenPos.y + screenH * 0.70;
    ctx.beginPath();
    ctx.moveTo(screenPos.x, lineY1);
    ctx.lineTo(screenPos.x + screenW, lineY1);
    ctx.moveTo(screenPos.x, lineY2);
    ctx.lineTo(screenPos.x + screenW, lineY2);
    ctx.stroke();

    const lineXMid = screenPos.x + screenW * 0.65;
    ctx.beginPath();
    ctx.moveTo(lineXMid, lineY1);
    ctx.lineTo(lineXMid, screenPos.y + screenH);
    ctx.stroke();

    // Carimbo Text Information
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'left';

    // Header Project Title
    ctx.font = `bold ${Math.max(11, 13 * this.state.paperZoom)}px Inter, sans-serif`;
    ctx.fillText(tb.projectTitle, screenPos.x + 8, screenPos.y + 16 * this.state.paperZoom);
    ctx.font = `${Math.max(9, 10 * this.state.paperZoom)}px Inter, sans-serif`;
    ctx.fillStyle = '#475569';
    ctx.fillText(`Cliente: ${tb.clientName}`, screenPos.x + 8, screenPos.y + 28 * this.state.paperZoom);

    // Author & Responsável Técnico
    ctx.fillStyle = '#0f172a';
    ctx.font = `bold ${Math.max(9, 10 * this.state.paperZoom)}px Inter, sans-serif`;
    ctx.fillText(`AUTOR: ${tb.authorName}`, screenPos.x + 8, lineY1 + 14 * this.state.paperZoom);
    ctx.font = `${Math.max(8, 9 * this.state.paperZoom)}px Inter, sans-serif`;
    ctx.fillText(`REGISTRO: ${tb.technicalReg}`, screenPos.x + 8, lineY1 + 25 * this.state.paperZoom);

    // Content Description
    ctx.fillText(`CONTEÚDO: ${tb.contentDescription}`, screenPos.x + 8, lineY2 + 14 * this.state.paperZoom);

    // Right Side: Scale, Date, Sheet Number
    ctx.fillText(`DATA: ${tb.date}`, lineXMid + 8, lineY1 + 14 * this.state.paperZoom);
    ctx.fillText(`ESCALA: ${tb.scaleText}`, lineXMid + 8, lineY1 + 25 * this.state.paperZoom);

    ctx.font = `bold ${Math.max(12, 14 * this.state.paperZoom)}px Inter, sans-serif`;
    ctx.fillText(`PRANCHA ${tb.sheetNumber}/${tb.sheetTotal}`, lineXMid + 8, lineY2 + 15 * this.state.paperZoom);
  }

  // ==========================================
  // HELPER DRAWING FUNCTIONS
  // ==========================================
  private drawModelGrid(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 1;
    const step = this.state.gridSize * this.state.zoom;
    const startX = this.state.pan.x % step;
    for (let x = startX; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    const startY = this.state.pan.y % step;
    for (let y = startY; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  private drawHatch(ctx: CanvasRenderingContext2D, hatch: CadHatch, zoom: number, pan: Point2D) {
    if (hatch.points.length < 3) return;
    const screenPts = hatch.points.map((pt) => ({
      x: pt.x * zoom + pan.x,
      y: pt.y * zoom + pan.y
    }));

    ctx.save();
    ctx.beginPath();
    screenPts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.closePath();
    ctx.clip();

    ctx.strokeStyle = hatch.color || '#71717a';
    ctx.lineWidth = 1;

    // Pattern Generation
    if (hatch.pattern === 'SOLID') {
      ctx.fillStyle = hatch.color || 'rgba(113, 113, 122, 0.3)';
      ctx.fill();
    } else if (hatch.pattern === 'ANSI31' || hatch.pattern === 'ANSI37') {
      // Diagonal lines 45 deg
      const step = 12 * (hatch.scale || 1);
      for (let offset = -1000; offset < 2000; offset += step) {
        ctx.beginPath();
        ctx.moveTo(offset, 0);
        ctx.lineTo(offset + 2000, 2000);
        ctx.stroke();
        if (hatch.pattern === 'ANSI37') {
          ctx.beginPath();
          ctx.moveTo(offset + 2000, 0);
          ctx.lineTo(offset, 2000);
          ctx.stroke();
        }
      }
    } else if (hatch.pattern === 'CONCRETE') {
      // Stippled concrete pattern
      ctx.fillStyle = hatch.color || '#71717a';
      for (let px = 0; px < this.canvas.width; px += 25) {
        for (let py = 0; py < this.canvas.height; py += 25) {
          ctx.fillRect(px + (py % 10), py, 2, 2);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + 4, py - 4);
          ctx.lineTo(px + 8, py);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private drawArchitecturalDimension(ctx: CanvasRenderingContext2D, dim: CadDimension) {
    const p1 = this.worldToScreen(dim.p1);
    const p2 = this.worldToScreen(dim.p2);

    ctx.strokeStyle = dim.color || '#f59e0b';
    ctx.lineWidth = 1.5;

    // Dimension Line
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Architectural Ticks (45 degrees slant)
    const tickLen = 6;
    ctx.beginPath();
    ctx.moveTo(p1.x - tickLen, p1.y + tickLen);
    ctx.lineTo(p1.x + tickLen, p1.y - tickLen);
    ctx.moveTo(p2.x - tickLen, p2.y + tickLen);
    ctx.lineTo(p2.x + tickLen, p2.y - tickLen);
    ctx.stroke();

    // Dimension Text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Inter, sans-serif';
    ctx.textAlign = 'center';
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    ctx.fillText(dim.text || '', midX, midY - 6);
  }

  private drawAnnotation(ctx: CanvasRenderingContext2D, ann: CadAnnotation) {
    const p = this.worldToScreen({ x: ann.x, y: ann.y });

    if (ann.type === 'LEVEL_PLAN') {
      // Target Symbol with Divided Circles
      ctx.strokeStyle = ann.color || '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.moveTo(p.x - 14, p.y);
      ctx.lineTo(p.x + 14, p.y);
      ctx.moveTo(p.x, p.y - 14);
      ctx.lineTo(p.x, p.y + 14);
      ctx.stroke();

      // Top-right and bottom-left quadrants filled
      ctx.fillStyle = ann.color || '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.arc(p.x, p.y, 10, 0, Math.PI / 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.arc(p.x, p.y, 10, Math.PI, Math.PI * 1.5);
      ctx.fill();

      // Level Text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(ann.text, p.x + 16, p.y + 4);
    } else if (ann.type === 'SECTION_LINE' && ann.p2) {
      const p2 = this.worldToScreen(ann.p2);
      ctx.strokeStyle = ann.color || '#38bdf8';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 4, 2, 4]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Section Arrow and Circle Indicator A-A
      ctx.fillStyle = ann.color || '#38bdf8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
      ctx.arc(p2.x, p2.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ann.text, p.x, p.y + 4);
      ctx.fillText(ann.text2 || ann.text, p2.x, p2.y + 4);
    } else if (ann.type === 'LEADER_NOTE' && ann.p2) {
      const pTarget = this.worldToScreen(ann.p2);
      ctx.strokeStyle = ann.color || '#06b6d4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pTarget.x, pTarget.y);
      ctx.lineTo(p.x - 10, p.y);
      ctx.lineTo(p.x + 40, p.y);
      ctx.stroke();

      // Arrow head at target
      ctx.fillStyle = ann.color || '#06b6d4';
      ctx.beginPath();
      ctx.arc(pTarget.x, pTarget.y, 3, 0, Math.PI * 2);
      ctx.fill();

      // Text
      ctx.fillStyle = '#f4f4f5';
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(ann.text, p.x, p.y - 4);
    } else if (ann.type === 'DRAWING_TITLE') {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(ann.text, p.x, p.y);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + 6);
      ctx.lineTo(p.x + 220, p.y + 6);
      ctx.stroke();
    }
  }

  private drawCurrentDrawingPreview(ctx: CanvasRenderingContext2D) {
    if (this.currentDrawingPoints.length === 0) return;
    const p1 = this.currentDrawingPoints[this.currentDrawingPoints.length - 1];
    const p1Screen = this.worldToScreen(p1);
    const targetWorld = this.state.orthoEnabled ? this.applyOrthoLock(p1, this.mouseWorldPos) : this.mouseWorldPos;
    const p2Screen = this.worldToScreen(targetWorld);

    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);

    if (this.state.currentTool === 'LINE' || this.state.currentTool === 'WALL' || this.state.currentTool === 'POLYLINE') {
      ctx.beginPath();
      ctx.moveTo(p1Screen.x, p1Screen.y);
      ctx.lineTo(p2Screen.x, p2Screen.y);
      ctx.stroke();

      // Dimension and Angle Tooltip
      const dist = Math.hypot(targetWorld.x - p1.x, targetWorld.y - p1.y);
      const angle = (Math.atan2(targetWorld.y - p1.y, targetWorld.x - p1.x) * 180) / Math.PI;
      ctx.fillStyle = '#06b6d4';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.fillText(`${dist.toFixed(2)}m <${angle.toFixed(1)}°`, (p1Screen.x + p2Screen.x) / 2 + 10, (p1Screen.y + p2Screen.y) / 2 - 10);
    } else if (this.state.currentTool === 'RECTANGLE') {
      ctx.strokeRect(Math.min(p1Screen.x, p2Screen.x), Math.min(p1Screen.y, p2Screen.y), Math.abs(p2Screen.x - p1Screen.x), Math.abs(p2Screen.y - p1Screen.y));
    } else if (this.state.currentTool.startsWith('ROOF') || this.state.currentTool.startsWith('FLOOR') || this.state.currentTool === 'ROOM' || this.state.currentTool === 'SLAB') {
      const isRoof = this.state.currentTool.startsWith('ROOF');
      ctx.strokeStyle = isRoof ? '#f59e0b' : '#6366f1';
      ctx.fillStyle = isRoof ? 'rgba(245, 158, 11, 0.15)' : 'rgba(99, 102, 241, 0.15)';
      const rx = Math.min(p1Screen.x, p2Screen.x);
      const ry = Math.min(p1Screen.y, p2Screen.y);
      const rw = Math.abs(p2Screen.x - p1Screen.x);
      const rh = Math.abs(p2Screen.y - p1Screen.y);
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);

      const wM = Math.abs(targetWorld.x - p1.x);
      const hM = Math.abs(targetWorld.y - p1.y);
      ctx.fillStyle = isRoof ? '#f59e0b' : '#a5b4fc';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.fillText(
        `${isRoof ? 'TELHADO' : 'PISO'}: ${wM.toFixed(2)}m × ${hM.toFixed(2)}m (${(wM * hM).toFixed(1)}m²)`,
        rx + 10,
        ry + rh / 2
      );
    } else if (this.state.currentTool === 'CIRCLE') {
      const r = Math.hypot(targetWorld.x - p1.x, targetWorld.y - p1.y) * this.state.zoom;
      ctx.beginPath();
      ctx.arc(p1Screen.x, p1Screen.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  private drawOsnapGlyph(ctx: CanvasRenderingContext2D, snap: OsnapSnapPoint) {
    const sp = this.worldToScreen(snap.point);
    ctx.lineWidth = 2;

    switch (snap.type) {
      case 'ENDPOINT':
        ctx.strokeStyle = '#22c55e'; // Green Square
        ctx.strokeRect(sp.x - 6, sp.y - 6, 12, 12);
        break;
      case 'MIDPOINT':
        ctx.strokeStyle = '#06b6d4'; // Cyan Triangle
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y - 7);
        ctx.lineTo(sp.x + 7, sp.y + 6);
        ctx.lineTo(sp.x - 7, sp.y + 6);
        ctx.closePath();
        ctx.stroke();
        break;
      case 'CENTER':
        ctx.strokeStyle = '#eab308'; // Yellow Circle
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 7, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'INTERSECTION':
        ctx.strokeStyle = '#ec4899'; // Pink Cross
        ctx.beginPath();
        ctx.moveTo(sp.x - 6, sp.y - 6);
        ctx.lineTo(sp.x + 6, sp.y + 6);
        ctx.moveTo(sp.x + 6, sp.y - 6);
        ctx.lineTo(sp.x - 6, sp.y + 6);
        ctx.stroke();
        break;
      default:
        ctx.strokeStyle = '#22c55e';
        ctx.strokeRect(sp.x - 5, sp.y - 5, 10, 10);
        break;
    }

    // Label tag
    ctx.fillStyle = '#22c55e';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(snap.label, sp.x + 10, sp.y + 4);
  }

  // ==========================================
  // GEOMETRIC UTILITIES
  // ==========================================
  private isPointNearSegment(pt: Point2D, p1: Point2D, p2: Point2D, tol: number): boolean {
    const l2 = Math.hypot(p2.x - p1.x, p2.y - p1.y) ** 2;
    if (l2 === 0) return Math.hypot(pt.x - p1.x, pt.y - p1.y) < tol;
    let t = ((pt.x - p1.x) * (p2.x - p1.x) + (pt.y - p1.y) * (p2.y - p1.y)) / l2;
    t = Math.max(0, Math.min(1, t));
    const proj = { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) };
    return Math.hypot(pt.x - proj.x, pt.y - proj.y) < tol;
  }

  private isPointInsidePolygon(pt: Point2D, polygon: Point2D[]): boolean {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].x, yi = polygon[i].y;
      const xj = polygon[j].x, yj = polygon[j].y;
      const intersect = yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  private getLineIntersection(p1: Point2D, p2: Point2D, p3: Point2D, p4: Point2D): Point2D | null {
    const denom = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
    if (Math.abs(denom) < 1e-6) return null;
    const t = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / denom;
    const u = -((p1.x - p2.x) * (p1.y - p3.y) - (p1.y - p2.y) * (p1.x - p3.x)) / denom;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) };
    }
    return null;
  }

  private calculate3PointArc(p1: Point2D, p2: Point2D, p3: Point2D) {
    const d = 2 * (p1.x * (p2.y - p3.y) + p2.x * (p3.y - p1.y) + p3.x * (p1.y - p2.y));
    if (Math.abs(d) < 1e-6) return null;
    const ux = ((p1.x ** 2 + p1.y ** 2) * (p2.y - p3.y) + (p2.x ** 2 + p2.y ** 2) * (p3.y - p1.y) + (p3.x ** 2 + p3.y ** 2) * (p1.y - p2.y)) / d;
    const uy = ((p1.x ** 2 + p1.y ** 2) * (p3.x - p2.x) + (p2.x ** 2 + p2.y ** 2) * (p1.x - p3.x) + (p3.x ** 2 + p3.y ** 2) * (p2.x - p1.x)) / d;
    const radius = Math.hypot(p1.x - ux, p1.y - uy);
    const startAngle = Math.atan2(p1.y - uy, p1.x - ux);
    const endAngle = Math.atan2(p3.y - uy, p3.x - ux);
    return { cx: ux, cy: uy, radius, startAngle, endAngle, counterClockwise: false };
  }

  private getLayerColor(layerId?: string): string {
    const ly = this.layers.find((l) => l.id === layerId);
    return ly ? ly.color : '#e4e4e7';
  }

  // ==========================================
  // HISTORY, SAVE & LOAD PROJECT
  // ==========================================
  public saveStateToHistory() {
    const newHistory = this.state.history.slice(0, this.state.historyIndex + 1);
    newHistory.push({
      chains: JSON.parse(JSON.stringify(this.chains)),
      chainProperties: JSON.parse(JSON.stringify(this.chainProperties)),
      hostedObjs: JSON.parse(JSON.stringify(this.hostedObjs)),
      floors: JSON.parse(JSON.stringify(this.floors)),
      items: JSON.parse(JSON.stringify(this.items)),
      wiresPipes: JSON.parse(JSON.stringify(this.wiresPipes)),
      texts: JSON.parse(JSON.stringify(this.texts)),
      roofs: JSON.parse(JSON.stringify(this.roofs)),
      lines: JSON.parse(JSON.stringify(this.lines)),
      polylines: JSON.parse(JSON.stringify(this.polylines)),
      circles: JSON.parse(JSON.stringify(this.circles)),
      arcs: JSON.parse(JSON.stringify(this.arcs)),
      hatches: JSON.parse(JSON.stringify(this.hatches)),
      dimensions: JSON.parse(JSON.stringify(this.dimensions)),
      annotations: JSON.parse(JSON.stringify(this.annotations)),
      sheetLayouts: JSON.parse(JSON.stringify(this.sheetLayouts)),
      layers: JSON.parse(JSON.stringify(this.layers))
    });

    this.state.history = newHistory;
    this.state.historyIndex = newHistory.length - 1;
    this.notifyStateChange();
  }

  public undo() {
    if (this.state.historyIndex > 0) {
      this.state.historyIndex--;
      this.restoreSnapshot(this.state.history[this.state.historyIndex]);
    }
  }

  public redo() {
    if (this.state.historyIndex < this.state.history.length - 1) {
      this.state.historyIndex++;
      this.restoreSnapshot(this.state.history[this.state.historyIndex]);
    }
  }

  private restoreSnapshot(snapshot: any) {
    if (!snapshot) return;
    this.chains = JSON.parse(JSON.stringify(snapshot.chains || []));
    this.chainProperties = JSON.parse(JSON.stringify(snapshot.chainProperties || {}));
    this.hostedObjs = JSON.parse(JSON.stringify(snapshot.hostedObjs || []));
    this.floors = JSON.parse(JSON.stringify(snapshot.floors || []));
    this.items = JSON.parse(JSON.stringify(snapshot.items || []));
    this.wiresPipes = JSON.parse(JSON.stringify(snapshot.wiresPipes || []));
    this.texts = JSON.parse(JSON.stringify(snapshot.texts || []));
    this.roofs = JSON.parse(JSON.stringify(snapshot.roofs || []));
    this.lines = JSON.parse(JSON.stringify(snapshot.lines || []));
    this.polylines = JSON.parse(JSON.stringify(snapshot.polylines || []));
    this.circles = JSON.parse(JSON.stringify(snapshot.circles || []));
    this.arcs = JSON.parse(JSON.stringify(snapshot.arcs || []));
    this.hatches = JSON.parse(JSON.stringify(snapshot.hatches || []));
    this.dimensions = JSON.parse(JSON.stringify(snapshot.dimensions || []));
    this.annotations = JSON.parse(JSON.stringify(snapshot.annotations || []));
    if (snapshot.sheetLayouts) this.sheetLayouts = JSON.parse(JSON.stringify(snapshot.sheetLayouts));
    if (snapshot.layers) this.layers = JSON.parse(JSON.stringify(snapshot.layers));
    this.notifyStateChange();
    this.render();
  }

  public loadProjectData(data: any) {
    this.chains = data.chains || [];
    this.chainProperties = data.chainProperties || {};
    this.hostedObjs = data.hostedObjs || [];
    this.floors = data.floors || [];
    this.items = data.items || [];
    this.wiresPipes = data.wiresPipes || [];
    this.texts = data.texts || [];
    this.roofs = data.roofs || [];
    this.lines = data.lines || [];
    this.polylines = data.polylines || [];
    this.circles = data.circles || [];
    this.arcs = data.arcs || [];
    this.hatches = data.hatches || [];
    this.dimensions = data.dimensions || [];
    this.annotations = data.annotations || [];
    if (data.sheetLayouts && data.sheetLayouts.length > 0) this.sheetLayouts = data.sheetLayouts;
    if (data.layers && data.layers.length > 0) this.layers = data.layers;

    this.saveStateToHistory();
    this.render();
    this.notifyStateChange();
  }

  public exportDXF(): string {
    let dxf = '0\nSECTION\n2\nENTITIES\n';
    // Walls
    this.chains.forEach((chain) => {
      for (let i = 0; i < chain.length - 1; i++) {
        dxf += `0\nLINE\n8\nALVENARIA\n10\n${chain[i].x}\n20\n${chain[i].y}\n30\n0.0\n11\n${chain[i + 1].x}\n21\n${chain[i + 1].y}\n31\n0.0\n`;
      }
    });
    // 2D Lines
    this.lines.forEach((l) => {
      dxf += `0\nLINE\n8\nLINHAS_2D\n10\n${l.x1}\n20\n${l.y1}\n30\n0.0\n11\n${l.x2}\n21\n${l.y2}\n31\n0.0\n`;
    });
    // Circles
    this.circles.forEach((c) => {
      dxf += `0\nCIRCLE\n8\nCIRCULOS\n10\n${c.cx}\n20\n${c.cy}\n30\n0.0\n40\n${c.radius}\n`;
    });
    dxf += '0\nENDSEC\n0\nEOF\n';
    return dxf;
  }
}
