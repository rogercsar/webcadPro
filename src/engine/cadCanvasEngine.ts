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
  BimMetadata
} from '../lib/types';
import { getCustomItemsFromDB } from '../lib/storage';

export interface TextObject {
  id: string;
  x: number;
  y: number;
  label: string;
  layerId?: string;
}

export interface CanvasState {
  currentTool: ToolType;
  gridVisible: boolean;
  dimsVisible: boolean;
  snapToGrid: boolean;
  isLibraryVisible: boolean;
  isLayerPanelVisible: boolean;
  activeLayerId: string;
  gridSize: number; // 0.5 meters
  zoom: number; // scale factor
  pan: Point2D;
  selectedItemIndex: number;
  selectedChainIndex: number;
  selectedFloorIndex: number;
  selectedRoofIndex: number;
  selectedTextIndex: number;
  selectedHostedIndex: number;
  selectedItemIndices: number[];
  selectedChainIndices: number[];
  selectedTextIndices: number[];
  clipboardItem?: ItemObject;
  history: Array<{
    chains: WallChain[];
    chainProperties: Record<number, { height: number; thickness: number; texture?: string }>;
    hostedObjs: HostedObject[];
    floors: FloorPolygon[];
    items: ItemObject[];
    wiresPipes: WireOrPipe[];
    texts: TextObject[];
    roofs: RoofPolygon[];
    layers: Layer[];
  }>;
  historyIndex: number;
}

export class CadCanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  public chains: WallChain[] = [];
  public chainProperties: Record<number, { height: number; thickness: number; texture?: string }> = {};
  public hostedObjs: HostedObject[] = [];
  public floors: FloorPolygon[] = [];
  public items: ItemObject[] = [];
  public wiresPipes: WireOrPipe[] = [];
  public texts: TextObject[] = [];
  public roofs: RoofPolygon[] = [];

  public layers: Layer[] = [
    { id: 'layer-alvenaria', name: 'Alvenaria', visible: true, locked: false, color: '#e4e4e7' },
    { id: 'layer-mobiliario', name: 'Mobiliário', visible: true, locked: false, color: '#06b6d4' },
    { id: 'layer-texto', name: 'Texto', visible: true, locked: false, color: '#38bdf8' },
    { id: 'layer-cotas', name: 'Cotas', visible: true, locked: false, color: '#f59e0b' },
    { id: 'layer-eletrica', name: 'Elétrica', visible: true, locked: false, color: '#eab308' },
    { id: 'layer-hidraulica', name: 'Hidráulica', visible: true, locked: false, color: '#3b82f6' },
    { id: 'layer-vegetacao', name: 'Vegetação', visible: true, locked: false, color: '#22c55e' }
  ];

  public state: CanvasState = {
    currentTool: 'SELECT',
    gridVisible: true,
    dimsVisible: true,
    snapToGrid: true,
    isLibraryVisible: true,
    isLayerPanelVisible: false,
    activeLayerId: 'layer-alvenaria',
    gridSize: 0.5,
    zoom: 40,
    pan: { x: 400, y: 300 },
    selectedItemIndex: -1,
    selectedChainIndex: -1,
    selectedFloorIndex: -1,
    selectedRoofIndex: -1,
    selectedTextIndex: -1,
    selectedHostedIndex: -1,
    selectedItemIndices: [],
    selectedChainIndices: [],
    selectedTextIndices: [],
    history: [],
    historyIndex: -1
  };

  private currentDrawingPoints: Point2D[] = [];
  private mouseWorldPos: Point2D = { x: 0, y: 0 };
  private isPanning = false;
  private isDraggingItem = false;
  private isDraggingText = false;
  private isDraggingFloor = false;
  private isDraggingRoof = false;
  private isDraggingHosted = false;
  private isSelectingBox = false;
  private selectionBoxStart: Point2D | null = null;
  private selectionBoxEnd: Point2D | null = null;

  private dragOffset: Point2D = { x: 0, y: 0 };
  private lastMousePos: Point2D = { x: 0, y: 0 };
  private activeWireOrPipePoints: Point2D[] = [];
  private rulerPoints: Point2D[] = [];

  // AutoCAD Grip Anchor Dragging
  private isDraggingGrip = false;
  private draggedGripChainIdx = -1;
  private draggedGripPtIdx = -1;

  // Arc Control Curve Dragging
  private isDraggingArcControl = false;
  private draggedArcChainIdx = -1;
  private draggedArcPtIdx = -1;

  // Custom Dialog Callbacks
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

  public setTool(tool: ToolType) {
    this.state.currentTool = tool;
    this.currentDrawingPoints = [];
    this.activeWireOrPipePoints = [];
    this.rulerPoints = [];
    this.isSelectingBox = false;
    this.notifyStateChange();
    this.render();
  }

  public cancelCurrentTool() {
    this.state.currentTool = 'SELECT';
    this.currentDrawingPoints = [];
    this.activeWireOrPipePoints = [];
    this.rulerPoints = [];
    this.isSelectingBox = false;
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

  public toggleOption(opt: 'grid' | 'dims') {
    if (opt === 'grid') this.state.gridVisible = !this.state.gridVisible;
    if (opt === 'dims') this.state.dimsVisible = !this.state.dimsVisible;
    this.notifyStateChange();
    this.render();
  }

  public isLayerLocked(layerId?: string): boolean {
    if (!layerId) return false;
    const l = this.layers.find((ly) => ly.id === layerId);
    return l ? l.locked : false;
  }

  public rotateSelection() {
    let rotated = false;
    if (this.state.selectedItemIndices.length > 0) {
      this.state.selectedItemIndices.forEach((idx) => {
        const item = this.items[idx];
        if (item && !this.isLayerLocked(item.layerId || 'layer-mobiliario')) {
          item.rotation = ((item.rotation || 0) + 90) % 360;
          rotated = true;
        }
      });
    } else if (this.state.selectedItemIndex !== -1 && this.items[this.state.selectedItemIndex]) {
      const item = this.items[this.state.selectedItemIndex];
      if (!this.isLayerLocked(item.layerId || 'layer-mobiliario')) {
        item.rotation = ((item.rotation || 0) + 90) % 360;
        rotated = true;
      }
    } else if (this.state.selectedHostedIndex !== -1 && this.hostedObjs[this.state.selectedHostedIndex]) {
      const h = this.hostedObjs[this.state.selectedHostedIndex];
      const parentChain = this.chains[h.chainIdx];
      const isParentLocked = parentChain && this.isLayerLocked((parentChain as any).layerId || 'layer-alvenaria');
      if (!this.isLayerLocked(h.bimData?.layerId || 'layer-alvenaria') && !isParentLocked) {
        h.rotation = ((h.rotation || 0) + 90) % 360;
        rotated = true;
      }
    }
    if (rotated) {
      this.saveStateToHistory();
      this.notifyStateChange();
      this.render();
    }
  }

  public deleteSelection() {
    let deletedCount = 0;
    if (this.state.selectedItemIndices.length > 0) {
      const remaining = this.items.filter((item, idx) => {
        if (!this.state.selectedItemIndices.includes(idx)) return true;
        if (this.isLayerLocked(item.layerId || 'layer-mobiliario')) return true;
        return false;
      });
      if (remaining.length !== this.items.length) {
        this.items = remaining;
        this.state.selectedItemIndices = [];
        this.state.selectedItemIndex = -1;
        deletedCount++;
      }
    }
    if (this.state.selectedTextIndices.length > 0) {
      const remaining = this.texts.filter((t, idx) => {
        if (!this.state.selectedTextIndices.includes(idx)) return true;
        if (this.isLayerLocked(t.layerId || 'layer-texto')) return true;
        return false;
      });
      if (remaining.length !== this.texts.length) {
        this.texts = remaining;
        this.state.selectedTextIndices = [];
        this.state.selectedTextIndex = -1;
        deletedCount++;
      }
    }
    if (this.state.selectedChainIndices.length > 0) {
      const remaining = this.chains.filter((ch, idx) => {
        if (!this.state.selectedChainIndices.includes(idx)) return true;
        if (this.isLayerLocked((ch as any).layerId || 'layer-alvenaria')) return true;
        return false;
      });
      if (remaining.length !== this.chains.length) {
        this.chains = remaining;
        this.state.selectedChainIndices = [];
        this.state.selectedChainIndex = -1;
        deletedCount++;
      }
    }

    if (deletedCount === 0) {
      if (this.state.selectedRoofIndex !== -1) {
        const r = this.roofs[this.state.selectedRoofIndex];
        if (r && !this.isLayerLocked(r.layerId || 'layer-alvenaria')) {
          this.roofs.splice(this.state.selectedRoofIndex, 1);
          this.state.selectedRoofIndex = -1;
          deletedCount++;
        }
      } else if (this.state.selectedItemIndex !== -1) {
        const item = this.items[this.state.selectedItemIndex];
        if (item && !this.isLayerLocked(item.layerId || 'layer-mobiliario')) {
          this.items.splice(this.state.selectedItemIndex, 1);
          this.state.selectedItemIndex = -1;
        }
      } else if (this.state.selectedHostedIndex !== -1) {
        const h = this.hostedObjs[this.state.selectedHostedIndex];
        if (h) {
          this.hostedObjs.splice(this.state.selectedHostedIndex, 1);
          this.state.selectedHostedIndex = -1;
          deletedCount++;
        }
      } else if (this.state.selectedChainIndex !== -1) {
        const ch = this.chains[this.state.selectedChainIndex];
        if (ch && !this.isLayerLocked((ch as any).layerId || 'layer-alvenaria')) {
          this.chains.splice(this.state.selectedChainIndex, 1);
          delete this.chainProperties[this.state.selectedChainIndex];
          this.state.selectedChainIndex = -1;
        }
      } else if (this.state.selectedFloorIndex !== -1) {
        const f = this.floors[this.state.selectedFloorIndex];
        if (f && !this.isLayerLocked(f.layerId || 'layer-alvenaria')) {
          this.floors.splice(this.state.selectedFloorIndex, 1);
          this.state.selectedFloorIndex = -1;
        }
      } else if (this.state.selectedTextIndex !== -1) {
        const txt = this.texts[this.state.selectedTextIndex];
        if (txt && !this.isLayerLocked(txt.layerId || 'layer-texto')) {
          this.texts.splice(this.state.selectedTextIndex, 1);
          this.state.selectedTextIndex = -1;
        }
      }
    }

    this.saveStateToHistory();
    this.notifyStateChange();
    this.render();
  }

  public copySelection() {
    if (this.state.selectedItemIndex !== -1 && this.items[this.state.selectedItemIndex]) {
      this.state.clipboardItem = JSON.parse(JSON.stringify(this.items[this.state.selectedItemIndex]));
    }
  }

  public pasteSelection() {
    if (this.state.clipboardItem) {
      const newItem: ItemObject = JSON.parse(JSON.stringify(this.state.clipboardItem));
      newItem.id = `item-${Date.now()}`;
      newItem.x += 1.0;
      newItem.y += 1.0;
      this.items.push(newItem);
      this.state.selectedItemIndex = this.items.length - 1;
      this.saveStateToHistory();
      this.notifyStateChange();
      this.render();
    }
  }

  public moveSelection(dx: number, dy: number) {
    if (this.state.selectedRoofIndex !== -1 && this.roofs[this.state.selectedRoofIndex]) {
      const rf = this.roofs[this.state.selectedRoofIndex];
      if (!this.isLayerLocked(rf.layerId || 'layer-alvenaria')) {
        rf.x1 += dx;
        rf.x2 += dx;
        rf.y1 += dy;
        rf.y2 += dy;
        this.saveStateToHistory();
        this.render();
        return;
      }
    }
    if (this.state.selectedFloorIndex !== -1 && this.floors[this.state.selectedFloorIndex]) {
      const fl = this.floors[this.state.selectedFloorIndex];
      if (!this.isLayerLocked(fl.layerId || 'layer-alvenaria')) {
        fl.x1 += dx;
        fl.x2 += dx;
        fl.y1 += dy;
        fl.y2 += dy;
        this.saveStateToHistory();
        this.render();
        return;
      }
    }
    if (this.state.selectedItemIndex !== -1 && this.items[this.state.selectedItemIndex]) {
      const item = this.items[this.state.selectedItemIndex];
      if (this.isLayerLocked(item.layerId || 'layer-mobiliario')) return;
      item.x += dx;
      item.y += dy;
      this.saveStateToHistory();
      this.render();
      return;
    }
    if (this.state.selectedTextIndex !== -1 && this.texts[this.state.selectedTextIndex]) {
      const txt = this.texts[this.state.selectedTextIndex];
      if (this.isLayerLocked(txt.layerId || 'layer-texto')) return;
      txt.x += dx;
      txt.y += dy;
      this.saveStateToHistory();
      this.render();
      return;
    }
    if (this.state.selectedChainIndex !== -1 && this.chains[this.state.selectedChainIndex]) {
      const chain = this.chains[this.state.selectedChainIndex];
      if (this.isLayerLocked((chain as any).layerId || 'layer-alvenaria')) return;
      chain.forEach((pt) => {
        pt.x += dx;
        pt.y += dy;
      });
      this.saveStateToHistory();
      this.render();
      return;
    }
  }

  public alignSelection(alignment: 'left' | 'right' | 'top' | 'bottom' | 'h-center' | 'v-center') {
    if (this.items.length === 0) return;

    if (alignment === 'left') {
      const minX = Math.min(...this.items.map((i) => i.x));
      this.items.forEach((i) => (i.x = minX));
    } else if (alignment === 'right') {
      const maxX = Math.max(...this.items.map((i) => i.x));
      this.items.forEach((i) => (i.x = maxX));
    } else if (alignment === 'top') {
      const maxY = Math.max(...this.items.map((i) => i.y));
      this.items.forEach((i) => (i.y = maxY));
    } else if (alignment === 'bottom') {
      const minY = Math.min(...this.items.map((i) => i.y));
      this.items.forEach((i) => (i.y = minY));
    } else if (alignment === 'h-center') {
      const avgX = this.items.reduce((acc, i) => acc + i.x, 0) / this.items.length;
      this.items.forEach((i) => (i.x = avgX));
    } else if (alignment === 'v-center') {
      const avgY = this.items.reduce((acc, i) => acc + i.y, 0) / this.items.length;
      this.items.forEach((i) => (i.y = avgY));
    }

    this.saveStateToHistory();
    this.render();
  }

  public splitSelectedWall() {
    if (this.state.selectedChainIndex !== -1 && this.chains[this.state.selectedChainIndex]) {
      const chain = this.chains[this.state.selectedChainIndex];
      if (this.isLayerLocked((chain as any).layerId || 'layer-alvenaria')) return;
      if (chain.length >= 2) {
        const p1 = chain[0];
        const p2 = chain[1];
        const mid: Point2D = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        chain.splice(1, 0, mid);
        this.saveStateToHistory();
        this.render();
      }
    }
  }

  public extendSelectedWall() {
    if (this.state.selectedChainIndex !== -1 && this.chains[this.state.selectedChainIndex]) {
      const chain = this.chains[this.state.selectedChainIndex];
      if (this.isLayerLocked((chain as any).layerId || 'layer-alvenaria')) return;
      if (chain.length >= 2) {
        const lastP = chain[chain.length - 1];
        const prevP = chain[chain.length - 2];
        const dx = lastP.x - prevP.x;
        const dy = lastP.y - prevP.y;
        const len = Math.hypot(dx, dy) || 1;
        lastP.x += (dx / len) * 1.0;
        lastP.y += (dy / len) * 1.0;
        this.saveStateToHistory();
        this.render();
      }
    }
  }

  public trimSelectedWall() {
    if (this.state.selectedChainIndex !== -1 && this.chains[this.state.selectedChainIndex]) {
      const chain = this.chains[this.state.selectedChainIndex];
      if (this.isLayerLocked((chain as any).layerId || 'layer-alvenaria')) return;
      if (chain.length >= 2) {
        const lastP = chain[chain.length - 1];
        const prevP = chain[chain.length - 2];
        const dx = lastP.x - prevP.x;
        const dy = lastP.y - prevP.y;
        const len = Math.hypot(dx, dy) || 1;
        if (len > 1.0) {
          lastP.x -= (dx / len) * 1.0;
          lastP.y -= (dy / len) * 1.0;
          this.saveStateToHistory();
          this.render();
        }
      }
    }
  }

  public exportDXF(): string {
    let dxf = "0\nSECTION\n2\nENTITIES\n";
    this.chains.forEach((chain) => {
      for (let i = 0; i < chain.length - 1; i++) {
        const p1 = chain[i];
        const p2 = chain[i + 1];
        dxf += `0\nLINE\n8\nWALLS\n10\n${p1.x}\n20\n${p1.y}\n30\n0.0\n11\n${p2.x}\n21\n${p2.y}\n31\n0.0\n`;
      }
    });
    dxf += "0\nENDSEC\n0\nEOF\n";
    return dxf;
  }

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
      layers: JSON.parse(JSON.stringify(this.layers))
    });

    this.state.history = newHistory;
    this.state.historyIndex = newHistory.length - 1;
    this.notifyStateChange();
  }

  public undo() {
    if (this.state.historyIndex > 0) {
      this.state.historyIndex--;
      const snapshot = this.state.history[this.state.historyIndex];
      this.chains = JSON.parse(JSON.stringify(snapshot.chains));
      this.chainProperties = JSON.parse(JSON.stringify(snapshot.chainProperties));
      this.hostedObjs = JSON.parse(JSON.stringify(snapshot.hostedObjs));
      this.floors = JSON.parse(JSON.stringify(snapshot.floors));
      this.items = JSON.parse(JSON.stringify(snapshot.items));
      this.wiresPipes = JSON.parse(JSON.stringify(snapshot.wiresPipes));
      if (snapshot.texts) this.texts = JSON.parse(JSON.stringify(snapshot.texts));
      if (snapshot.roofs) this.roofs = JSON.parse(JSON.stringify(snapshot.roofs));
      if (snapshot.layers) this.layers = JSON.parse(JSON.stringify(snapshot.layers));
      this.notifyStateChange();
      this.render();
    }
  }

  public redo() {
    if (this.state.historyIndex < this.state.history.length - 1) {
      this.state.historyIndex++;
      const snapshot = this.state.history[this.state.historyIndex];
      this.chains = JSON.parse(JSON.stringify(snapshot.chains));
      this.chainProperties = JSON.parse(JSON.stringify(snapshot.chainProperties));
      this.hostedObjs = JSON.parse(JSON.stringify(snapshot.hostedObjs));
      this.floors = JSON.parse(JSON.stringify(snapshot.floors));
      this.items = JSON.parse(JSON.stringify(snapshot.items));
      this.wiresPipes = JSON.parse(JSON.stringify(snapshot.wiresPipes));
      if (snapshot.texts) this.texts = JSON.parse(JSON.stringify(snapshot.texts));
      if (snapshot.roofs) this.roofs = JSON.parse(JSON.stringify(snapshot.roofs));
      if (snapshot.layers) this.layers = JSON.parse(JSON.stringify(snapshot.layers));
      this.notifyStateChange();
      this.render();
    }
  }

  public loadProjectData(data: {
    chains?: WallChain[];
    chainProperties?: Record<number, { height: number; thickness: number }>;
    hostedObjs?: HostedObject[];
    floors?: FloorPolygon[];
    items?: ItemObject[];
    wiresPipes?: WireOrPipe[];
    texts?: TextObject[];
    roofs?: RoofPolygon[];
    layers?: Layer[];
    projectType?: ProjectType;
    snapToGrid?: boolean;
    gridSize?: number;
  }) {
    this.chains = data.chains || [];
    this.chainProperties = data.chainProperties || {};
    this.hostedObjs = data.hostedObjs || [];
    this.floors = data.floors || [];
    this.items = data.items || [];
    this.wiresPipes = data.wiresPipes || [];
    this.texts = data.texts || [];
    this.roofs = data.roofs || [];
    if (data.layers) this.layers = data.layers;

    if (data.gridSize) {
      this.state.gridSize = data.gridSize;
    } else if (data.projectType === 'games') {
      this.state.gridSize = 1.0;
      this.state.snapToGrid = true;
    } else if (data.projectType === 'engineering' || data.projectType === 'interior_design') {
      this.state.gridSize = 0.25;
      this.state.snapToGrid = true;
    } else if (data.projectType === 'architecture') {
      this.state.gridSize = 0.5;
      this.state.snapToGrid = true;
    }

    if (data.snapToGrid !== undefined) {
      this.state.snapToGrid = data.snapToGrid;
    }

    this.saveStateToHistory();
    this.render();
    this.notifyStateChange();
  }

  public setGridSnap(snap: boolean, size?: number) {
    this.state.snapToGrid = snap;
    if (size !== undefined && size > 0) {
      this.state.gridSize = size;
    }
    this.render();
    this.notifyStateChange();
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

    if (e.key === 'r' || e.key === 'R') {
      if (!e.ctrlKey) {
        this.rotateSelection();
        return;
      }
    }

    if (e.key === 'b' || e.key === 'B') {
      if (!e.ctrlKey) {
        this.toggleLibraryVisibility();
        return;
      }
    }

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      const step = e.shiftKey ? 0.1 : 0.5;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowUp') dy = step;
      if (e.key === 'ArrowDown') dy = -step;
      if (e.key === 'ArrowLeft') dx = -step;
      if (e.key === 'ArrowRight') dx = step;

      this.moveSelection(dx, dy);
      return;
    }

    if (e.ctrlKey || e.metaKey) {
      const key = e.key.toLowerCase();
      if (key === 'z') {
        e.preventDefault();
        this.undo();
      } else if (key === 'y') {
        e.preventDefault();
        this.redo();
      } else if (key === 'c') {
        e.preventDefault();
        this.copySelection();
      } else if (key === 'v') {
        e.preventDefault();
        this.pasteSelection();
      }
    }
  }

  public worldToScreen(p: Point2D): Point2D {
    return {
      x: this.state.pan.x + p.x * this.state.zoom,
      y: this.state.pan.y - p.y * this.state.zoom
    };
  }

  public screenToWorld(p: Point2D): Point2D {
    const rawX = (p.x - this.state.pan.x) / this.state.zoom;
    const rawY = (this.state.pan.y - p.y) / this.state.zoom;

    if (this.state.snapToGrid) {
      const gs = this.state.gridSize;
      return {
        x: Math.round(rawX / gs) * gs,
        y: Math.round(rawY / gs) * gs
      };
    }
    return { x: rawX, y: rawY };
  }

  private pointToSegmentDistance(pt: Point2D, p1: Point2D, p2: Point2D): number {
    const l2 = (p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2;
    if (l2 === 0) return Math.hypot(pt.x - p1.x, pt.y - p1.y);
    let t = ((pt.x - p1.x) * (p2.x - p1.x) + (pt.y - p1.y) * (p2.y - p1.y)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(pt.x - (p1.x + t * (p2.x - p1.x)), pt.y - (p1.y + t * (p2.y - p1.y)));
  }

  public handleMouseDown(e: MouseEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const mousePx = { x: e.clientX - rect.left, y: e.clientY - rect.top };

    if (e.button === 1 || e.button === 2) {
      this.isPanning = true;
      this.lastMousePos = mousePx;
      return;
    }

    const worldP = this.screenToWorld(mousePx);

    // 1. SELECT TOOL (With AutoCAD Multi-Selection Box & Text Dragging!)
    if (this.state.currentTool === 'SELECT') {
      // Reset multi-selections unless holding shift
      if (!e.shiftKey) {
        this.state.selectedItemIndices = [];
        this.state.selectedChainIndices = [];
        this.state.selectedTextIndices = [];
      }

      // Check Arc Control Grip Handles on Curved Walls
      for (let cIdx = 0; cIdx < this.chains.length; cIdx++) {
        const chain = this.chains[cIdx];
        if (this.isLayerLocked((chain as any).layerId || 'layer-alvenaria')) continue;
        for (let pIdx = 1; pIdx < chain.length; pIdx++) {
          const pt = chain[pIdx];
          if ((pt as any).arcControl) {
            const ac = (pt as any).arcControl;
            if (Math.hypot(ac.x - worldP.x, ac.y - worldP.y) < 0.5) {
              this.isDraggingArcControl = true;
              this.draggedArcChainIdx = cIdx;
              this.draggedArcPtIdx = pIdx;
              this.state.selectedChainIndex = cIdx;
              this.notifyStateChange();
              this.render();
              return;
            }
          }
        }
      }

      // Check AutoCAD Grip Anchor Hits on Wall Nodes
      for (let cIdx = 0; cIdx < this.chains.length; cIdx++) {
        const chain = this.chains[cIdx];
        if (this.isLayerLocked((chain as any).layerId || 'layer-alvenaria')) continue;
        for (let pIdx = 0; pIdx < chain.length; pIdx++) {
          if (Math.hypot(chain[pIdx].x - worldP.x, chain[pIdx].y - worldP.y) < 0.4) {
            this.isDraggingGrip = true;
            this.draggedGripChainIdx = cIdx;
            this.draggedGripPtIdx = pIdx;
            this.state.selectedChainIndex = cIdx;
            this.notifyStateChange();
            this.render();
            return;
          }
        }
      }

      // Hosted Objects (Doors, Windows, Arches, Outlets) Hit Test & Selection
      const hitHostedIdx = this.hostedObjs.findIndex((h) => {
        if (this.isLayerLocked(h.bimData?.layerId || 'layer-alvenaria')) return false;
        let hx = h.x;
        let hy = h.y;
        if (hx === undefined || hy === undefined) {
          const ch = this.chains[h.chainIdx];
          if (ch && ch[h.segmentIdx] && ch[h.segmentIdx + 1]) {
            const p1 = ch[h.segmentIdx];
            const p2 = ch[h.segmentIdx + 1];
            hx = p1.x + (p2.x - p1.x) * h.t;
            hy = p1.y + (p2.y - p1.y) * h.t;
          }
        }
        if (hx !== undefined && hy !== undefined) {
          return Math.hypot(hx - worldP.x, hy - worldP.y) < 1.2;
        }
        return false;
      });

      if (hitHostedIdx !== -1) {
        this.state.selectedHostedIndex = hitHostedIdx;
        this.state.selectedItemIndex = -1;
        this.state.selectedChainIndex = -1;
        this.state.selectedFloorIndex = -1;
        this.state.selectedTextIndex = -1;
        this.isDraggingHosted = true;
        this.notifyStateChange();
        this.render();
        return;
      }

      // Text hit & Dragging!
      const hitTextIdx = this.texts.findIndex(
        (t) => !this.isLayerLocked(t.layerId || 'layer-texto') && Math.hypot(t.x - worldP.x, t.y - worldP.y) < 1.0
      );

      if (hitTextIdx !== -1) {
        this.state.selectedTextIndex = hitTextIdx;
        this.state.selectedItemIndex = -1;
        this.state.selectedChainIndex = -1;
        this.state.selectedFloorIndex = -1;
        this.state.selectedHostedIndex = -1;
        this.isDraggingText = true;
        this.dragOffset = {
          x: worldP.x - this.texts[hitTextIdx].x,
          y: worldP.y - this.texts[hitTextIdx].y
        };
        this.notifyStateChange();
        this.render();
        return;
      }

      // Furniture & Pool Items hit
      const hitItemIdx = this.items.findIndex((it) => {
        if (this.isLayerLocked(it.layerId || 'layer-mobiliario')) return false;
        const halfW = (it.bimData?.width || (it.type === 'POOL_INGROUND_TILE' ? 4.0 : 1.5)) / 2;
        const halfD = (it.bimData?.depth || (it.type === 'POOL_INGROUND_TILE' ? 8.0 : 1.5)) / 2;
        const hitMargin = 0.5;
        return (
          Math.abs(worldP.x - it.x) <= halfW + hitMargin &&
          Math.abs(worldP.y - it.y) <= halfD + hitMargin
        );
      });

      if (hitItemIdx !== -1) {
        this.state.selectedItemIndex = hitItemIdx;
        this.state.selectedChainIndex = -1;
        this.state.selectedFloorIndex = -1;
        this.state.selectedTextIndex = -1;
        this.state.selectedHostedIndex = -1;
        this.isDraggingItem = true;
        this.dragOffset = {
          x: worldP.x - this.items[hitItemIdx].x,
          y: worldP.y - this.items[hitItemIdx].y
        };
        this.notifyStateChange();
        this.render();
        return;
      }

      // Floors hit & Dragging!
      const hitFloorIdx = this.floors.findIndex(
        (fl) =>
          !this.isLayerLocked(fl.layerId || 'layer-alvenaria') &&
          worldP.x >= Math.min(fl.x1, fl.x2) &&
          worldP.x <= Math.max(fl.x1, fl.x2) &&
          worldP.y >= Math.min(fl.y1, fl.y2) &&
          worldP.y <= Math.max(fl.y1, fl.y2)
      );

      if (hitFloorIdx !== -1) {
        this.state.selectedFloorIndex = hitFloorIdx;
        this.state.selectedRoofIndex = -1;
        this.state.selectedItemIndex = -1;
        this.state.selectedChainIndex = -1;
        this.state.selectedTextIndex = -1;
        this.state.selectedHostedIndex = -1;
        this.isDraggingFloor = true;
        const fl = this.floors[hitFloorIdx];
        this.dragOffset = {
          x: worldP.x - (fl.x1 + fl.x2) / 2,
          y: worldP.y - (fl.y1 + fl.y2) / 2
        };
        this.notifyStateChange();
        this.render();
        return;
      }

      // Roofs hit & Dragging / Selection!
      const hitRoofIdx = this.roofs.findIndex(
        (rf) =>
          !this.isLayerLocked(rf.layerId || 'layer-alvenaria') &&
          worldP.x >= Math.min(rf.x1, rf.x2) &&
          worldP.x <= Math.max(rf.x1, rf.x2) &&
          worldP.y >= Math.min(rf.y1, rf.y2) &&
          worldP.y <= Math.max(rf.y1, rf.y2)
      );

      if (hitRoofIdx !== -1) {
        this.state.selectedRoofIndex = hitRoofIdx;
        this.state.selectedFloorIndex = -1;
        this.state.selectedItemIndex = -1;
        this.state.selectedChainIndex = -1;
        this.state.selectedTextIndex = -1;
        this.state.selectedHostedIndex = -1;
        this.isDraggingRoof = true;
        const rf = this.roofs[hitRoofIdx];
        this.dragOffset = {
          x: worldP.x - (rf.x1 + rf.x2) / 2,
          y: worldP.y - (rf.y1 + rf.y2) / 2
        };
        this.notifyStateChange();
        this.render();
        return;
      }

      // Walls hit
      let hitChainIdx = -1;
      for (let cIdx = 0; cIdx < this.chains.length; cIdx++) {
        const chain = this.chains[cIdx];
        if (this.isLayerLocked((chain as any).layerId || 'layer-alvenaria')) continue;
        for (let i = 0; i < chain.length - 1; i++) {
          const dist = this.pointToSegmentDistance(worldP, chain[i], chain[i + 1]);
          if (dist < 0.4) {
            hitChainIdx = cIdx;
            break;
          }
        }
        if (hitChainIdx !== -1) break;
      }

      if (hitChainIdx !== -1) {
        this.state.selectedChainIndex = hitChainIdx;
        this.state.selectedRoofIndex = -1;
        this.state.selectedItemIndex = -1;
        this.state.selectedFloorIndex = -1;
        this.state.selectedTextIndex = -1;
        this.state.selectedHostedIndex = -1;
        this.notifyStateChange();
        this.render();
        return;
      }

      // Start AutoCAD Drag Selection Box on empty space
      this.isSelectingBox = true;
      this.selectionBoxStart = worldP;
      this.selectionBoxEnd = worldP;
      this.state.selectedItemIndex = -1;
      this.state.selectedChainIndex = -1;
      this.state.selectedFloorIndex = -1;
      this.state.selectedRoofIndex = -1;
      this.state.selectedTextIndex = -1;
      this.state.selectedHostedIndex = -1;
      this.notifyStateChange();
      this.render();
      return;
    }

    // 2. WALL TOOL
    if (this.state.currentTool === 'WALL') {
      this.currentDrawingPoints.push(worldP);
      if (this.currentDrawingPoints.length >= 2) {
        this.chains.push([...this.currentDrawingPoints]);
        const newIdx = this.chains.length - 1;
        this.chainProperties[newIdx] = { height: 2.8, thickness: 0.2 };
        this.currentDrawingPoints = [worldP];
        this.saveStateToHistory();
      }
    }
    // 3. TEXT TOOL
    else if (this.state.currentTool === 'TEXT') {
      if (this.onPromptRequest) {
        this.onPromptRequest(
          'Inserir Texto CAD',
          'Digite a anotação ou identificador do ambiente:',
          'Cômodo / Ambiente',
          (textVal) => {
            if (textVal) {
              this.texts.push({
                id: `text-${Date.now()}`,
                x: worldP.x,
                y: worldP.y,
                label: textVal,
                layerId: 'layer-texto'
              });
              this.saveStateToHistory();
              this.render();
            }
          }
        );
      }
    }
    // 4. RULER TOOL
    else if (this.state.currentTool === 'RULER') {
      this.rulerPoints.push(worldP);
      if (this.rulerPoints.length >= 2) {
        const d = Math.hypot(this.rulerPoints[1].x - this.rulerPoints[0].x, this.rulerPoints[1].y - this.rulerPoints[0].y);
        if (this.onAlertRequest) {
          this.onAlertRequest('Medição de Distância', `Distância Medida: ${d.toFixed(2)} metros`);
        }
        this.rulerPoints = [];
      }
    }
    // 5. AREA TOOL
    else if (this.state.currentTool === 'AREA') {
      const hitFloor = this.floors.find(
        (fl) =>
          worldP.x >= Math.min(fl.x1, fl.x2) &&
          worldP.x <= Math.max(fl.x1, fl.x2) &&
          worldP.y >= Math.min(fl.y1, fl.y2) &&
          worldP.y <= Math.max(fl.y1, fl.y2)
      );
      if (hitFloor) {
        const area = Math.abs((hitFloor.x2 - hitFloor.x1) * (hitFloor.y2 - hitFloor.y1));
        if (this.onAlertRequest) {
          this.onAlertRequest('Cálculo de Área BIM', `Área do Ambiente (${hitFloor.label || 'Piso'}): ${area.toFixed(2)} m²`);
        }
      } else {
        if (this.onAlertRequest) {
          this.onAlertRequest('Cálculo de Área', 'Clique dentro de um piso/ambiente para calcular sua área exata.');
        }
      }
    }
    // 6. ROOF DRAWING TOOLS (HIPPED, GABLE, SHED, CAIXOTE, MANSARD, GLASS)
    else if (this.state.currentTool.startsWith('ROOF')) {
      if (this.currentDrawingPoints.length === 0) {
        this.currentDrawingPoints.push(worldP);
        this.render();
      } else {
        const startP = this.currentDrawingPoints[0];
        let rType: RoofType = 'HIPPED';
        let rLabel = 'Telhado 4 Águas (Colonial)';

        if (this.state.currentTool === 'ROOF_CAIXOTE') {
          rType = 'CAIXOTE';
          rLabel = 'Telhado Caixote (Platibanda)';
        } else if (this.state.currentTool === 'ROOF_GABLE') {
          rType = 'GABLE';
          rLabel = 'Telhado 2 Águas';
        } else if (this.state.currentTool === 'ROOF_SHED') {
          rType = 'SHED';
          rLabel = 'Telhado 1 Água (Meia-Água)';
        } else if (this.state.currentTool === 'ROOF_MANSARD') {
          rType = 'MANSARD';
          rLabel = 'Telhado Mansarda';
        } else if (this.state.currentTool === 'ROOF_GLASS') {
          rType = 'GLASS';
          rLabel = 'Cobertura de Vidro / Pergolado';
        }

        const newRoof: RoofPolygon = {
          id: `roof-${Date.now()}`,
          x1: Math.min(startP.x, worldP.x),
          y1: Math.max(startP.y, worldP.y),
          x2: Math.max(startP.x, worldP.x),
          y2: Math.min(startP.y, worldP.y),
          pitch: rType === 'CAIXOTE' ? 5 : 30,
          roofType: rType,
          label: rLabel,
          layerId: 'layer-alvenaria'
        };

        this.roofs.push(newRoof);
        this.state.selectedRoofIndex = this.roofs.length - 1;
        this.currentDrawingPoints = [];
        this.saveStateToHistory();
        this.notifyStateChange();
        this.render();
      }
    }
    // 7. WALL EDIT TOOLS (EXTEND, SPLIT, TRIM, CURVE)
    else if (this.state.currentTool === 'CURVE') {
      let hitChainIdx = -1;
      let hitSegIdx = -1;
      for (let cIdx = 0; cIdx < this.chains.length; cIdx++) {
        const chain = this.chains[cIdx];
        if (this.isLayerLocked((chain as any).layerId || 'layer-alvenaria')) continue;
        for (let i = 0; i < chain.length - 1; i++) {
          const dist = this.pointToSegmentDistance(worldP, chain[i], chain[i + 1]);
          if (dist < 0.5) {
            hitChainIdx = cIdx;
            hitSegIdx = i;
            break;
          }
        }
        if (hitChainIdx !== -1) break;
      }
      if (hitChainIdx !== -1 && hitSegIdx !== -1) {
        const chain = this.chains[hitChainIdx];
        const p1 = chain[hitSegIdx];
        const p2 = chain[hitSegIdx + 1];
        if (p1 && p2) {
          if (!(p2 as any).arcControl) {
            const midX = (p1.x + p2.x) / 2;
            const midY = (p1.y + p2.y) / 2;
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dx, dy);
            if (len > 0.001) {
              const nx = -dy / len;
              const ny = dx / len;
              (p2 as any).arcControl = { x: midX + nx * 0.5, y: midY + ny * 0.5 };
            }
          }
          this.saveStateToHistory();
          this.notifyStateChange();
          this.render();
        }
      } else {
        if (this.onAlertRequest) {
          this.onAlertRequest('Ferramenta Curvar Parede', 'Clique em um segmento de parede para curvá-lo.');
        }
      }
    }
    else if (this.state.currentTool === 'EXTEND') {
      this.extendSelectedWall();
    } else if (this.state.currentTool === 'SPLIT') {
      this.splitSelectedWall();
    } else if (this.state.currentTool === 'TRIM') {
      this.trimSelectedWall();
    }
    // 8. FLOOR DRAWING TOOLS
    else if (this.state.currentTool === 'FLOOR_WOOD' || this.state.currentTool === 'FLOOR_TILE') {
      if (this.currentDrawingPoints.length === 0) {
        this.currentDrawingPoints.push(worldP);
      } else {
        const startP = this.currentDrawingPoints[0];
        const floorType: FloorType = this.state.currentTool === 'FLOOR_WOOD' ? 'WOOD' : 'TILE';
        this.floors.push({
          id: `floor-${Date.now()}`,
          x1: Math.min(startP.x, worldP.x),
          y1: Math.max(startP.y, worldP.y),
          x2: Math.max(startP.x, worldP.x),
          y2: Math.min(startP.y, worldP.y),
          type: floorType,
          label: floorType === 'WOOD' ? 'Piso Madeira' : 'Piso Frio',
          layerId: 'layer-mobiliario',
          bimData: {
            bimType: 'IfcSlab',
            material: floorType,
            cost: floorType === 'WOOD' ? 180 : 120
          }
        });
        this.currentDrawingPoints = [];
        this.saveStateToHistory();
      }
    }
    // 8b. TERRAIN DRAWING TOOLS (Calçada, Grama, Asfalto, Concreto, Cerâmica, Madeira)
    else if (this.state.currentTool.startsWith('TERRAIN_')) {
      if (this.currentDrawingPoints.length === 0) {
        this.currentDrawingPoints.push(worldP);
      } else {
        const startP = this.currentDrawingPoints[0];
        const tool = this.state.currentTool;
        const floorTypeMap: Record<string, FloorType> = {
          'TERRAIN_GRASS': 'GRASS',
          'TERRAIN_EARTH': 'CONCRETE',
          'TERRAIN_CONCRETE': 'CONCRETE',
          'TERRAIN_ASPHALT': 'CONCRETE',
          'TERRAIN_TILES': 'TILE',
          'TERRAIN_WOOD': 'WOOD'
        };
        const labelMap: Record<string, string> = {
          'TERRAIN_GRASS': 'Terreno: Grama / Jardim',
          'TERRAIN_EARTH': 'Terreno: Terra / Solo',
          'TERRAIN_CONCRETE': 'Calçada / Cimento',
          'TERRAIN_ASPHALT': 'Rua / Asfalto',
          'TERRAIN_TILES': 'Piso Cerâmico Externo',
          'TERRAIN_WOOD': 'Deck de Madeira'
        };
        const costMap: Record<string, number> = {
          'TERRAIN_GRASS': 45,
          'TERRAIN_EARTH': 20,
          'TERRAIN_CONCRETE': 85,
          'TERRAIN_ASPHALT': 120,
          'TERRAIN_TILES': 130,
          'TERRAIN_WOOD': 180
        };
        const floorType: FloorType = floorTypeMap[tool] || 'CONCRETE';
        this.floors.push({
          id: `terrain-${Date.now()}`,
          x1: Math.min(startP.x, worldP.x),
          y1: Math.max(startP.y, worldP.y),
          x2: Math.max(startP.x, worldP.x),
          y2: Math.min(startP.y, worldP.y),
          type: floorType,
          label: labelMap[tool] || tool,
          layerId: 'layer-mobiliario',
          bimData: {
            bimType: 'IfcSlab',
            terrainType: tool,
            material: labelMap[tool] || tool,
            cost: costMap[tool] || 80
          }
        });
        this.currentDrawingPoints = [];
        this.saveStateToHistory();
        this.notifyStateChange();
        this.render();
      }
    }
    // 9. HOSTED OBJECTS (DOOR, WINDOW, WINDOW_DOUBLE, WINDOW_LARGE, ARCH, OUTLET, GATES) WITH TRUE WALL SNAPPING & CUTOUTS
    else if (
      [
        'DOOR',
        'WINDOW',
        'WINDOW_DOUBLE',
        'WINDOW_LARGE',
        'ARCH',
        'OUTLET',
        'GATE_SWING_SINGLE',
        'GATE_SWING_DOUBLE',
        'GATE_SLIDING_LARGE',
        'GATE_AUTOMATIC_LARGE'
      ].includes(this.state.currentTool)
    ) {
      const hostedType = this.state.currentTool as HostedObject['type'];

      let minWallDist = Infinity;
      let nearestChainIdx = -1;
      let nearestSegIdx = -1;
      let nearestT = 0.5;
      let projX = worldP.x;
      let projY = worldP.y;
      let wallAngleDeg = 0;

      for (let cIdx = 0; cIdx < this.chains.length; cIdx++) {
        const chain = this.chains[cIdx];
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = chain[i];
          const p2 = chain[i + 1];
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len2 = dx * dx + dy * dy;
          if (len2 === 0) continue;
          let t = ((worldP.x - p1.x) * dx + (worldP.y - p1.y) * dy) / len2;
          t = Math.max(0.05, Math.min(0.95, t));
          const px = p1.x + t * dx;
          const py = p1.y + t * dy;
          const dist = Math.hypot(worldP.x - px, worldP.y - py);
          if (dist < minWallDist) {
            minWallDist = dist;
            nearestChainIdx = cIdx;
            nearestSegIdx = i;
            nearestT = t;
            projX = px;
            projY = py;
            wallAngleDeg = Math.atan2(dy, dx) * (180 / Math.PI);
          }
        }
      }

      let wWidth = 1.2;
      let wHeight = 2.1;
      let defaultCost = 350;
      let defaultMaterial = 'Alumínio / Aço';

      if (hostedType === 'DOOR') {
        wWidth = 0.9; wHeight = 2.1; defaultCost = 450; defaultMaterial = 'Madeira Maciça';
      } else if (hostedType === 'WINDOW_LARGE') {
        wWidth = 2.0; wHeight = 1.8; defaultCost = 650; defaultMaterial = 'Vidro Temperado';
      } else if (hostedType === 'WINDOW_DOUBLE') {
        wWidth = 1.5; wHeight = 1.2; defaultCost = 520; defaultMaterial = 'Vidro / Alumínio';
      } else if (hostedType === 'WINDOW') {
        wWidth = 1.2; wHeight = 1.2; defaultCost = 350; defaultMaterial = 'Vidro / Alumínio';
      } else if (hostedType === 'ARCH') {
        wWidth = 1.2; wHeight = 2.2; defaultCost = 200; defaultMaterial = 'Abertura Vão Livre';
      } else if (hostedType === 'OUTLET') {
        wWidth = 0.2; wHeight = 0.3; defaultCost = 60; defaultMaterial = 'Ponto Elétrico';
      } else if (hostedType === 'GATE_SWING_SINGLE') {
        wWidth = 1.2; wHeight = 2.1; defaultCost = 1800; defaultMaterial = 'Aço Galvanizado / Gradil';
      } else if (hostedType === 'GATE_SWING_DOUBLE') {
        wWidth = 2.4; wHeight = 2.1; defaultCost = 3200; defaultMaterial = 'Aço Galvanizado Duplo';
      } else if (hostedType === 'GATE_SLIDING_LARGE') {
        wWidth = 3.0; wHeight = 2.2; defaultCost = 4500; defaultMaterial = 'Aço / Ferro Laminado Correr';
      } else if (hostedType === 'GATE_AUTOMATIC_LARGE') {
        wWidth = 4.0; wHeight = 2.4; defaultCost = 7500; defaultMaterial = 'Aço Cortena / Motor Automático';
      }

      const newHost: HostedObject = {
        id: `hosted-${Date.now()}`,
        type: hostedType,
        chainIdx: nearestChainIdx !== -1 ? nearestChainIdx : 0,
        segmentIdx: nearestSegIdx !== -1 ? nearestSegIdx : 0,
        t: nearestT,
        width: wWidth,
        height: wHeight,
        x: projX,
        y: projY,
        rotation: wallAngleDeg,
        bimData: {
          bimType: hostedType.startsWith('GATE_') ? 'IfcDoor' : hostedType === 'DOOR' ? 'IfcDoor' : hostedType.includes('WINDOW') ? 'IfcWindow' : hostedType === 'ARCH' ? 'IfcOpeningElement' : 'IfcDiscreteAccessory',
          itemType: hostedType,
          material: defaultMaterial,
          width: wWidth,
          height: wHeight,
          cost: defaultCost
        }
      };

      this.hostedObjs.push(newHost);
      this.state.selectedHostedIndex = this.hostedObjs.length - 1;
      this.saveStateToHistory();
      this.notifyStateChange();
      this.render();
    }
    // 10. WIRE & PIPE MEP DRAWING
    else if (this.state.currentTool === 'WIRE' || this.state.currentTool === 'PIPE') {
      this.activeWireOrPipePoints.push(worldP);
      if (this.activeWireOrPipePoints.length >= 2) {
        this.wiresPipes.push({
          id: `mep-${Date.now()}`,
          kind: this.state.currentTool as 'WIRE' | 'PIPE',
          points: [...this.activeWireOrPipePoints],
          layerId: this.state.currentTool === 'WIRE' ? 'layer-eletrica' : 'layer-hidraulica',
          bimData: {
            bimType: this.state.currentTool === 'WIRE' ? 'IfcCableCarrierSegment' : 'IfcPipeSegment',
            cost: 45
          }
        });
        this.activeWireOrPipePoints = [worldP];
        this.saveStateToHistory();
      }
    }
    // 11. ALL FURNITURE & VEGETATION ITEMS
    else if (
      [
        'BED',
        'WARDROBE',
        'SOFA',
        'TABLE',
        'TOILET',
        'FRIDGE',
        'STOVE',
        'TV',
        'SINK_KITCHEN',
        'SHOWER',
        'LAMP',
        'VALVE',
        'TAP',
        'SWITCH',
        'SOCKET',
        'TREE',
        'FLOWER',
        'CAR_SEDAN',
        'CAR_SUV',
        'MOTORCYCLE',
        'PICKUP_TRUCK',
        'BICYCLE',
        'POOL_INGROUND_TILE',
        'POOL_RAISED_FIBER',
        'POOL_ROUND_SPA',
        'RIVER_STREAM',
        'OCEAN_BEACH'
      ].includes(this.state.currentTool)
    ) {
      const itemType = (this.state.currentTool === 'SWITCH' || this.state.currentTool === 'SOCKET'
        ? 'LAMP'
        : this.state.currentTool) as ItemObject['type'];

      const layerId =
        itemType === 'TREE' || itemType === 'FLOWER'
          ? 'layer-vegetacao'
          : 'layer-mobiliario';

      let defaultBimData: BimMetadata = {
        bimType: itemType === 'TREE' || itemType === 'FLOWER' ? 'IfcGeographicElement' : 'IfcFurnishingElement',
        itemType: this.state.currentTool,
        cost: 250
      };

      if (itemType === 'POOL_INGROUND_TILE') {
        defaultBimData = {
          bimType: 'IfcWaterFeature',
          itemType: 'POOL_INGROUND_TILE',
          material: 'Cerâmica Azul Piscina',
          width: 4.0,
          depth: 8.0,
          poolDepth: 1.5,
          cost: 18500
        };
      } else if (itemType === 'POOL_RAISED_FIBER') {
        defaultBimData = {
          bimType: 'IfcWaterFeature',
          itemType: 'POOL_RAISED_FIBER',
          material: 'Fibra de Vidro Azul',
          width: 2.6,
          depth: 5.0,
          poolDepth: 1.2,
          cost: 12000
        };
      } else if (itemType === 'POOL_ROUND_SPA') {
        defaultBimData = {
          bimType: 'IfcWaterFeature',
          itemType: 'POOL_ROUND_SPA',
          material: 'Acrílico Branco Perolizado',
          width: 2.3,
          depth: 2.3,
          poolDepth: 0.85,
          cost: 9500
        };
      }

      const newItem: ItemObject = {
        id: `item-${Date.now()}`,
        type: itemType,
        x: worldP.x,
        y: worldP.y,
        rotation: 0,
        layerId: layerId,
        bimData: defaultBimData
      };
      this.items.push(newItem);
      this.state.selectedItemIndex = this.items.length - 1;
      this.saveStateToHistory();
    }
    // 12. CUSTOM IMPORTED OBJECTS (CUSTOM_...)
    else if (this.state.currentTool.startsWith('CUSTOM_')) {
      const placeObj = (customObj: any) => {
        if (!customObj) return;
        const baseTool = customObj.baseTool || 'SOFA';
        if (['DOOR', 'WINDOW', 'WINDOW_DOUBLE', 'WINDOW_LARGE', 'ARCH', 'OUTLET'].includes(baseTool)) {
          // Place as Hosted Object on nearest wall
          let minWallDist = Infinity;
          let nearestChainIdx = 0;
          let nearestSegIdx = 0;
          let nearestT = 0.5;
          let projX = worldP.x;
          let projY = worldP.y;

          for (let cIdx = 0; cIdx < this.chains.length; cIdx++) {
            const chain = this.chains[cIdx];
            for (let i = 0; i < chain.length - 1; i++) {
              const p1 = chain[i];
              const p2 = chain[i + 1];
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const len2 = dx * dx + dy * dy;
              if (len2 === 0) continue;
              let t = ((worldP.x - p1.x) * dx + (worldP.y - p1.y) * dy) / len2;
              t = Math.max(0.1, Math.min(0.9, t));
              const px = p1.x + t * dx;
              const py = p1.y + t * dy;
              const dist = Math.hypot(worldP.x - px, worldP.y - py);
              if (dist < minWallDist) {
                minWallDist = dist;
                nearestChainIdx = cIdx;
                nearestSegIdx = i;
                nearestT = t;
                projX = px;
                projY = py;
              }
            }
          }

          const newHost: HostedObject = {
            id: `hosted-${Date.now()}`,
            type: baseTool as any,
            chainIdx: nearestChainIdx,
            segmentIdx: nearestSegIdx,
            t: nearestT,
            width: customObj.dimensions?.width || 1.2,
            height: customObj.dimensions?.height || 2.1,
            x: projX,
            y: projY,
            bimData: {
              customLabel: customObj.label,
              glbModelUrl: customObj.glbModelUrl,
              material: customObj.label
            }
          };

          this.hostedObjs.push(newHost);
          this.state.selectedHostedIndex = this.hostedObjs.length - 1;
        } else {
          // Place as ItemObject (Furniture, Plant, MEP)
          const newItem: ItemObject = {
            id: `item-${Date.now()}`,
            type: baseTool === 'TREE' || baseTool === 'FLOWER' ? baseTool : 'SOFA',
            x: worldP.x,
            y: worldP.y,
            rotation: 0,
            layerId: customObj.category === 'vegetacao' ? 'layer-vegetacao' : 'layer-mobiliario',
            bimData: {
              customLabel: customObj.label,
              glbModelUrl: customObj.glbModelUrl,
              width: customObj.dimensions?.width || 2.0,
              depth: customObj.dimensions?.height || 2.0,
              itemType: customObj.id,
              cost: 300
            }
          };
          this.items.push(newItem);
          this.state.selectedItemIndex = this.items.length - 1;
        }
        this.saveStateToHistory();
        this.render();
      };

      getCustomItemsFromDB().then((customItems) => {
        const found = customItems.find((c: any) => c.id === this.state.currentTool);
        if (found) {
          placeObj(found);
        } else {
          try {
            const savedJson = localStorage.getItem('webcad_custom_imported_items');
            const items = savedJson ? JSON.parse(savedJson) : [];
            const fallbackFound = items.find((c: any) => c.id === this.state.currentTool);
            if (fallbackFound) placeObj(fallbackFound);
          } catch (e) {}
        }
      });
    }
    // 11.5 GAME LEVEL DEV ENTITIES (PLAYER_SPAWN, ENEMY_SPAWN, CHECKPOINT, TRIGGER_BOX)
    else if (['PLAYER_SPAWN', 'ENEMY_SPAWN', 'CHECKPOINT', 'TRIGGER_BOX'].includes(this.state.currentTool)) {
      const snappedP = this.snapWorldPoint(worldP);
      const entityType = this.state.currentTool;
      const labelMap: Record<string, string> = {
        PLAYER_SPAWN: 'Player Spawn',
        ENEMY_SPAWN: 'Enemy Spawn',
        CHECKPOINT: 'Checkpoint',
        TRIGGER_BOX: 'Trigger Box'
      };
      const newItem: ItemObject = {
        id: `game-${entityType.toLowerCase()}-${Date.now()}`,
        type: entityType as any,
        x: snappedP.x,
        y: snappedP.y,
        rotation: 0,
        layerId: 'layer-mobiliario',
        bimData: {
          bimType: 'IfcDiscreteAccessory',
          isGameEntity: true,
          entityType: entityType,
          customLabel: labelMap[entityType] || entityType,
          width: entityType === 'TRIGGER_BOX' ? 3.0 : 1.0,
          depth: entityType === 'TRIGGER_BOX' ? 3.0 : 1.0,
          height: entityType === 'TRIGGER_BOX' ? 2.5 : 1.8
        }
      };
      this.items.push(newItem);
      this.state.selectedItemIndex = this.items.length - 1;
      this.saveStateToHistory();
      this.render();
    }
    // 12. ERASER TOOL
    else if (this.state.currentTool === 'ERASER') {
      const hitHostedIdx = this.hostedObjs.findIndex((h) => {
        if (this.isLayerLocked(h.bimData?.layerId || 'layer-alvenaria')) return false;
        const ch = this.chains[h.chainIdx];
        if (ch && ch[h.segmentIdx] && ch[h.segmentIdx + 1]) {
          if (this.isLayerLocked((ch as any).layerId || 'layer-alvenaria')) return false;
          const p1 = ch[h.segmentIdx];
          const p2 = ch[h.segmentIdx + 1];
          let hx = p1.x + (p2.x - p1.x) * h.t;
          let hy = p1.y + (p2.y - p1.y) * h.t;
          if ((p2 as any).arcControl) {
            const ctrl = (p2 as any).arcControl;
            const t = h.t;
            hx = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * ctrl.x + t * t * p2.x;
            hy = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * ctrl.y + t * t * p2.y;
          }
          return Math.hypot(hx - worldP.x, hy - worldP.y) < 0.8;
        }
        return false;
      });
      if (hitHostedIdx !== -1) {
        this.hostedObjs.splice(hitHostedIdx, 1);
        this.state.selectedHostedIndex = -1;
        this.saveStateToHistory();
        this.notifyStateChange();
        this.render();
        return;
      }

      const hitIdx = this.items.findIndex(
        (it) => !this.isLayerLocked(it.layerId || 'layer-mobiliario') && Math.hypot(it.x - worldP.x, it.y - worldP.y) < 1.2
      );
      if (hitIdx !== -1) {
        this.items.splice(hitIdx, 1);
        this.state.selectedItemIndex = -1;
        this.saveStateToHistory();
      } else {
        const hitTextIdx = this.texts.findIndex(
          (t) => !this.isLayerLocked(t.layerId || 'layer-texto') && Math.hypot(t.x - worldP.x, t.y - worldP.y) < 1.0
        );
        if (hitTextIdx !== -1) {
          this.texts.splice(hitTextIdx, 1);
          this.state.selectedTextIndex = -1;
          this.saveStateToHistory();
        } else {
          const hitChainIdx = this.chains.findIndex((chain) => {
            if (this.isLayerLocked((chain as any).layerId || 'layer-alvenaria')) return false;
            for (let i = 0; i < chain.length - 1; i++) {
              if (this.pointToSegmentDistance(worldP, chain[i], chain[i + 1]) < 0.4) return true;
            }
            return false;
          });
          if (hitChainIdx !== -1) {
            this.chains.splice(hitChainIdx, 1);
            delete this.chainProperties[hitChainIdx];
            this.state.selectedChainIndex = -1;
            this.saveStateToHistory();
          } else {
            const hitFloorIdx = this.floors.findIndex(
              (fl) =>
                !this.isLayerLocked(fl.layerId || 'layer-alvenaria') &&
                worldP.x >= Math.min(fl.x1, fl.x2) &&
                worldP.x <= Math.max(fl.x1, fl.x2) &&
                worldP.y >= Math.min(fl.y1, fl.y2) &&
                worldP.y <= Math.max(fl.y1, fl.y2)
            );
            if (hitFloorIdx !== -1) {
              this.floors.splice(hitFloorIdx, 1);
              this.state.selectedFloorIndex = -1;
              this.saveStateToHistory();
            }
          }
        }
      }
    }

    this.render();
  }

  public handleMouseMove(e: MouseEvent) {
    const rect = this.canvas.getBoundingClientRect();
    const mousePx = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    this.mouseWorldPos = this.screenToWorld(mousePx);

    if (this.isPanning) {
      const dx = mousePx.x - this.lastMousePos.x;
      const dy = mousePx.y - this.lastMousePos.y;
      this.state.pan.x += dx;
      this.state.pan.y += dy;
      this.lastMousePos = mousePx;
    } else if (this.isSelectingBox) {
      this.selectionBoxEnd = this.mouseWorldPos;
    } else if (this.isDraggingArcControl && this.draggedArcChainIdx !== -1 && this.draggedArcPtIdx !== -1) {
      const chain = this.chains[this.draggedArcChainIdx];
      if (chain && chain[this.draggedArcPtIdx]) {
        (chain[this.draggedArcPtIdx] as any).arcControl = { ...this.mouseWorldPos };
      }
    } else if (this.isDraggingGrip && this.draggedGripChainIdx !== -1 && this.draggedGripPtIdx !== -1) {
      const chain = this.chains[this.draggedGripChainIdx];
      if (chain && chain[this.draggedGripPtIdx]) {
        chain[this.draggedGripPtIdx] = { ...this.mouseWorldPos };
      }
    } else if (this.isDraggingText && this.state.selectedTextIndex !== -1 && this.texts[this.state.selectedTextIndex]) {
      const t = this.texts[this.state.selectedTextIndex];
      t.x = this.mouseWorldPos.x - this.dragOffset.x;
      t.y = this.mouseWorldPos.y - this.dragOffset.y;
    } else if (this.isDraggingItem && this.state.selectedItemIndex !== -1 && this.items[this.state.selectedItemIndex]) {
      const item = this.items[this.state.selectedItemIndex];
      item.x = this.mouseWorldPos.x - this.dragOffset.x;
      item.y = this.mouseWorldPos.y - this.dragOffset.y;
    } else if (this.isDraggingFloor && this.state.selectedFloorIndex !== -1 && this.floors[this.state.selectedFloorIndex]) {
      const fl = this.floors[this.state.selectedFloorIndex];
      const w = Math.abs(fl.x2 - fl.x1);
      const h = Math.abs(fl.y2 - fl.y1);
      const newCX = this.mouseWorldPos.x - this.dragOffset.x;
      const newCY = this.mouseWorldPos.y - this.dragOffset.y;
      fl.x1 = newCX - w / 2;
      fl.x2 = newCX + w / 2;
      fl.y1 = newCY - h / 2;
      fl.y2 = newCY + h / 2;
    } else if (this.isDraggingRoof && this.state.selectedRoofIndex !== -1 && this.roofs[this.state.selectedRoofIndex]) {
      const rf = this.roofs[this.state.selectedRoofIndex];
      const w = Math.abs(rf.x2 - rf.x1);
      const h = Math.abs(rf.y2 - rf.y1);
      const newCX = this.mouseWorldPos.x - this.dragOffset.x;
      const newCY = this.mouseWorldPos.y - this.dragOffset.y;
      rf.x1 = newCX - w / 2;
      rf.x2 = newCX + w / 2;
      rf.y1 = newCY - h / 2;
      rf.y2 = newCY + h / 2;
    } else if (this.isDraggingHosted && this.state.selectedHostedIndex !== -1 && this.hostedObjs[this.state.selectedHostedIndex]) {
      const host = this.hostedObjs[this.state.selectedHostedIndex];
      let minDist = Infinity;
      for (let cIdx = 0; cIdx < this.chains.length; cIdx++) {
        const chain = this.chains[cIdx];
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = chain[i];
          const p2 = chain[i + 1];
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len2 = dx * dx + dy * dy;
          if (len2 === 0) continue;
          let t = ((this.mouseWorldPos.x - p1.x) * dx + (this.mouseWorldPos.y - p1.y) * dy) / len2;
          t = Math.max(0.05, Math.min(0.95, t));
          const px = p1.x + t * dx;
          const py = p1.y + t * dy;
          const d = Math.hypot(this.mouseWorldPos.x - px, this.mouseWorldPos.y - py);
          if (d < minDist) {
            minDist = d;
            host.chainIdx = cIdx;
            host.segmentIdx = i;
            host.t = t;
            host.x = px;
            host.y = py;
          }
        }
      }
    }

    this.render();
  }

  public handleMouseUp() {
    if (this.isDraggingRoof || this.isDraggingFloor || this.isDraggingHosted || this.isDraggingItem || this.isDraggingText) {
      this.saveStateToHistory();
    }
    this.isDraggingRoof = false;
    this.isDraggingFloor = false;
    this.isDraggingHosted = false;
    this.isDraggingItem = false;
    this.isDraggingText = false;

    if (this.isSelectingBox && this.selectionBoxStart && this.selectionBoxEnd) {
      this.isSelectingBox = false;

      const minX = Math.min(this.selectionBoxStart.x, this.selectionBoxEnd.x);
      const maxX = Math.max(this.selectionBoxStart.x, this.selectionBoxEnd.x);
      const minY = Math.min(this.selectionBoxStart.y, this.selectionBoxEnd.y);
      const maxY = Math.max(this.selectionBoxStart.y, this.selectionBoxEnd.y);

      // Select items enclosed in selection box
      this.state.selectedItemIndices = this.items
        .map((it, idx) => (!this.isLayerLocked(it.layerId || 'layer-mobiliario') && it.x >= minX && it.x <= maxX && it.y >= minY && it.y <= maxY ? idx : -1))
        .filter((idx) => idx !== -1);

      // Select texts enclosed in selection box
      this.state.selectedTextIndices = this.texts
        .map((t, idx) => (!this.isLayerLocked(t.layerId || 'layer-texto') && t.x >= minX && t.x <= maxX && t.y >= minY && t.y <= maxY ? idx : -1))
        .filter((idx) => idx !== -1);

      // Select wall chains enclosed in selection box
      this.state.selectedChainIndices = this.chains
        .map((ch, idx) => (!this.isLayerLocked((ch as any).layerId || 'layer-alvenaria') && ch.some((p) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY) ? idx : -1))
        .filter((idx) => idx !== -1);

      this.selectionBoxStart = null;
      this.selectionBoxEnd = null;
      this.notifyStateChange();
      this.render();
      return;
    }

    if (this.isDraggingArcControl) {
      this.isDraggingArcControl = false;
      this.draggedArcChainIdx = -1;
      this.draggedArcPtIdx = -1;
      this.saveStateToHistory();
    }
    if (this.isDraggingGrip) {
      this.isDraggingGrip = false;
      this.draggedGripChainIdx = -1;
      this.draggedGripPtIdx = -1;
      this.saveStateToHistory();
    }
    if (this.isDraggingText) {
      this.isDraggingText = false;
      this.saveStateToHistory();
    }
    if (this.isDraggingItem) {
      this.isDraggingItem = false;
      this.saveStateToHistory();
    }
    this.isPanning = false;
  }

  public handleWheel(e: WheelEvent) {
    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.85;
    this.state.zoom = Math.max(10, Math.min(200, this.state.zoom * zoomFactor));
    this.render();
  }

  public handleDoubleClick() {
    this.currentDrawingPoints = [];
    this.activeWireOrPipePoints = [];
    this.rulerPoints = [];
    this.render();
  }

  public render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Clear canvas
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, w, h);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const isLayerVisible = (name: string) => {
      const layer = this.layers.find((l) => l.name.toLowerCase().includes(name.toLowerCase()));
      return layer ? layer.visible : true;
    };

    // Draw Grid
    if (this.state.gridVisible) {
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

    // Render Roofs
    if (isLayerVisible('alvenaria')) {
      this.roofs.forEach((rf, idx) => {
        const isSelected = idx === this.state.selectedRoofIndex;
        const p1 = this.worldToScreen({ x: rf.x1, y: rf.y1 });
        const p2 = this.worldToScreen({ x: rf.x2, y: rf.y2 });
        const rw = Math.abs(p2.x - p1.x);
        const rh = Math.abs(p2.y - p1.y);
        const rx = Math.min(p1.x, p2.x);
        const ry = Math.min(p1.y, p2.y);
        const rType = rf.roofType || 'HIPPED';

        if (rType === 'CAIXOTE') {
          ctx.fillStyle = 'rgba(244, 244, 245, 0.2)';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = isSelected ? '#06b6d4' : '#e4e4e7';
          ctx.lineWidth = isSelected ? 3 : 2;
          ctx.strokeRect(rx, ry, rw, rh);

          // Inner dashed line for parapet (platibanda)
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = '#a1a1aa';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(rx + 6, ry + 6, Math.max(0, rw - 12), Math.max(0, rh - 12));
          ctx.setLineDash([]);
        } else if (rType === 'GLASS') {
          ctx.fillStyle = 'rgba(6, 182, 212, 0.25)';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = isSelected ? '#06b6d4' : '#22d3ee';
          ctx.lineWidth = isSelected ? 3 : 2;
          ctx.strokeRect(rx, ry, rw, rh);

          // Glass grid pattern
          ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
          ctx.lineWidth = 1;
          for (let gx = rx + 20; gx < rx + rw; gx += 20) {
            ctx.beginPath();
            ctx.moveTo(gx, ry);
            ctx.lineTo(gx, ry + rh);
            ctx.stroke();
          }
        } else {
          // Hipped / Gable / Shed / Mansard
          ctx.fillStyle = 'rgba(180, 83, 9, 0.28)';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = isSelected ? '#06b6d4' : '#d97706';
          ctx.lineWidth = isSelected ? 3 : 2;
          ctx.strokeRect(rx, ry, rw, rh);

          // Diagonal Ridge Lines
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx + rw, ry + rh);
          ctx.moveTo(rx + rw, ry);
          ctx.lineTo(rx, ry + rh);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Roof Tag Label
        const areaM2 = Math.abs((rf.x2 - rf.x1) * (rf.y2 - rf.y1));
        const labelText = `🏠 ${rf.label || 'Telhado'} (${areaM2.toFixed(1)}m²)`;
        ctx.fillStyle = isSelected ? '#06b6d4' : '#fbbf24';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.fillText(labelText, rx + 6, ry + 16);
      });
    }

    // Render Floors
    if (isLayerVisible('alvenaria') || isLayerVisible('mobiliário')) {
      this.floors.forEach((fl, idx) => {
        const isSelected = idx === this.state.selectedFloorIndex;
        const p1 = this.worldToScreen({ x: fl.x1, y: fl.y1 });
        const p2 = this.worldToScreen({ x: fl.x2, y: fl.y2 });
        const fw = Math.abs(p2.x - p1.x);
        const fh = Math.abs(p2.y - p1.y);
        const rx = Math.min(p1.x, p2.x);
        const ry = Math.min(p1.y, p2.y);

        ctx.fillStyle =
          fl.type === 'TILE'
            ? 'rgba(59, 130, 246, 0.15)'
            : fl.type === 'GRASS'
            ? 'rgba(34, 197, 94, 0.2)'
            : 'rgba(217, 119, 6, 0.15)';
        ctx.fillRect(rx, ry, fw, fh);

        ctx.strokeStyle = isSelected ? '#06b6d4' : '#52525b';
        ctx.lineWidth = isSelected ? 2.5 : 1;
        ctx.strokeRect(rx, ry, fw, fh);

        if (fl.label && isLayerVisible('texto')) {
          ctx.fillStyle = '#a1a1aa';
          ctx.font = '12px Inter, sans-serif';
          ctx.fillText(fl.label, rx + 8, ry + 18);
        }
      });
    }

    // Render MEP Wires and Pipes
    this.wiresPipes.forEach((wp) => {
      if (wp.kind === 'WIRE' && !isLayerVisible('elétrica')) return;
      if (wp.kind === 'PIPE' && !isLayerVisible('hidráulica')) return;
      if (wp.points.length < 2) return;

      ctx.strokeStyle = wp.kind === 'WIRE' ? '#f59e0b' : '#3b82f6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const first = this.worldToScreen(wp.points[0]);
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < wp.points.length; i++) {
        const pt = this.worldToScreen(wp.points[i]);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    });

    // Render Walls & AutoCAD Grip Anchors & Bezier Curves
    if (isLayerVisible('alvenaria')) {
      const wallLayer = this.layers.find((l) => l.name === 'Alvenaria');
      const defaultWallColor = wallLayer ? wallLayer.color : '#e4e4e7';

      this.chains.forEach((chain, cIdx) => {
        if (chain.length < 2) return;
        const isSelected =
          cIdx === this.state.selectedChainIndex || this.state.selectedChainIndices.includes(cIdx);

        ctx.lineWidth = isSelected ? 10 : 8;
        ctx.strokeStyle = isSelected ? '#06b6d4' : defaultWallColor;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        const first = this.worldToScreen(chain[0]);
        ctx.moveTo(first.x, first.y);
        for (let i = 1; i < chain.length; i++) {
          const pt = chain[i];
          const sp = this.worldToScreen(pt);
          if ((pt as any).arcControl) {
            const scCtrl = this.worldToScreen((pt as any).arcControl);
            ctx.quadraticCurveTo(scCtrl.x, scCtrl.y, sp.x, sp.y);
          } else {
            ctx.lineTo(sp.x, sp.y);
          }
        }
        ctx.stroke();

        // AutoCAD Grip Anchors
        chain.forEach((pt) => {
          const sp = this.worldToScreen(pt);
          const size = isSelected ? 10 : 8;

          ctx.fillStyle = isSelected ? '#007acc' : '#0284c7';
          ctx.fillRect(sp.x - size / 2, sp.y - size / 2, size, size);

          ctx.strokeStyle = isSelected ? '#06b6d4' : '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(sp.x - size / 2, sp.y - size / 2, size, size);
        });

        // Arc Control Curve Handle Grips
        for (let i = 1; i < chain.length; i++) {
          const pt = chain[i];
          if ((pt as any).arcControl) {
            const scCtrl = this.worldToScreen((pt as any).arcControl);
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(scCtrl.x, scCtrl.y, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }

        // Midpoint Grips
        for (let i = 0; i < chain.length - 1; i++) {
          const midP = this.worldToScreen({
            x: (chain[i].x + chain[i + 1].x) / 2,
            y: (chain[i].y + chain[i + 1].y) / 2
          });
          ctx.fillStyle = isSelected ? '#0284c7' : '#0369a1';
          ctx.fillRect(midP.x - 3.5, midP.y - 3.5, 7, 7);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1;
          ctx.strokeRect(midP.x - 3.5, midP.y - 3.5, 7, 7);
        }
      });
    }

    // Render Hosted Objects (Doors & Windows Cutouts & Symbols)
    this.hostedObjs.forEach((host, hIdx) => {
      const isSelected = hIdx === this.state.selectedHostedIndex;
      const hostPos = host.x !== undefined && host.y !== undefined ? { x: host.x, y: host.y } : null;
      if (!hostPos) return;

      const p = this.worldToScreen(hostPos);

      ctx.save();
      ctx.translate(p.x, p.y);
      if (host.rotation !== undefined) {
        ctx.rotate((host.rotation * Math.PI) / 180);
      }

      if (host.type === 'DOOR') {
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-16, -6, 32, 12);

        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-16, -8, 4, 16);
        ctx.fillRect(12, -8, 4, 16);

        ctx.strokeStyle = isSelected ? '#06b6d4' : '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(-12, -28);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(-12, 0, 28, -Math.PI / 2, 0);
        ctx.stroke();
      } else if (host.type === 'WINDOW' || host.type === 'WINDOW_DOUBLE' || host.type === 'WINDOW_LARGE') {
        const halfW = host.type === 'WINDOW_LARGE' ? 32 : host.type === 'WINDOW_DOUBLE' ? 26 : 22;
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-halfW, -6, halfW * 2, 12);

        ctx.strokeStyle = '#e4e4e7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-halfW, -6);
        ctx.lineTo(halfW, -6);
        ctx.moveTo(-halfW, 6);
        ctx.lineTo(halfW, 6);
        ctx.stroke();

        if (host.type === 'WINDOW_DOUBLE') {
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(-halfW + 2, -4, halfW - 3, 3);
          ctx.fillRect(1, 1, halfW - 3, 3);
          ctx.strokeStyle = isSelected ? '#06b6d4' : '#e0f2fe';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-halfW + 2, -4, halfW - 3, 3);
          ctx.strokeRect(1, 1, halfW - 3, 3);
        } else if (host.type === 'WINDOW_LARGE') {
          ctx.fillStyle = 'rgba(6, 182, 212, 0.4)';
          ctx.fillRect(-halfW + 2, -3, halfW * 2 - 4, 6);
          ctx.strokeStyle = isSelected ? '#06b6d4' : '#38bdf8';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-halfW + 2, -3, halfW * 2 - 4, 6);
        } else {
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(-halfW + 2, -2, halfW * 2 - 4, 4);
          ctx.strokeStyle = isSelected ? '#06b6d4' : '#e0f2fe';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-halfW + 2, -2, halfW * 2 - 4, 4);
        }
      } else if (host.type === 'ARCH') {
        ctx.strokeStyle = isSelected ? '#06b6d4' : '#a1a1aa';
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(-18, -8, 36, 16);
        ctx.setLineDash([]);
      } else if (host.type === 'OUTLET') {
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fillStyle = '#eab308';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      } else if (host.type === 'GATE_SWING_SINGLE') {
        // Single swing gate symbol on wall
        const gw = (host.width || 1.2) * this.state.zoom;
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-gw / 2, -8, gw, 16);

        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-gw / 2, -3, gw, 6);
        ctx.strokeStyle = isSelected ? '#06b6d4' : '#d97706';
        ctx.lineWidth = 2;
        ctx.strokeRect(-gw / 2, -3, gw, 6);

        // Swing arc
        ctx.beginPath();
        ctx.arc(-gw / 2, 0, gw, -Math.PI / 2, 0);
        ctx.strokeStyle = isSelected ? '#06b6d4' : '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Pillars on sides
        ctx.fillStyle = '#71717a';
        ctx.fillRect(-gw / 2 - 4, -8, 8, 16);
        ctx.fillRect(gw / 2 - 4, -8, 8, 16);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Portão ${(host.width || 1.2).toFixed(1)}m`, 0, -12);
      } else if (host.type === 'GATE_SWING_DOUBLE') {
        const gw = (host.width || 2.4) * this.state.zoom;
        const halfW = gw / 2;
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-halfW, -8, gw, 16);

        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-halfW, -3, halfW, 6);
        ctx.fillRect(0, -3, halfW, 6);
        ctx.strokeStyle = isSelected ? '#06b6d4' : '#d97706';
        ctx.lineWidth = 2;
        ctx.strokeRect(-halfW, -3, halfW, 6);
        ctx.strokeRect(0, -3, halfW, 6);

        ctx.beginPath();
        ctx.arc(-halfW, 0, halfW, -Math.PI / 2, 0);
        ctx.strokeStyle = isSelected ? '#06b6d4' : '#f59e0b';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(halfW, 0, halfW, -Math.PI, -Math.PI / 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#71717a';
        ctx.fillRect(-halfW - 5, -8, 10, 16);
        ctx.fillRect(halfW - 5, -8, 10, 16);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Portão Duplo ${(host.width || 2.4).toFixed(1)}m`, 0, -14);
      } else if (host.type === 'GATE_SLIDING_LARGE') {
        const gw = (host.width || 3.0) * this.state.zoom;
        const halfW = gw / 2;
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-halfW, -8, gw, 16);

        ctx.strokeStyle = '#a1a1aa';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(-halfW - 15, 0);
        ctx.lineTo(halfW + 15, 0);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = isSelected ? 'rgba(6, 182, 212, 0.6)' : 'rgba(113, 113, 122, 0.7)';
        ctx.fillRect(-halfW, -4, halfW * 1.1, 8);
        ctx.strokeStyle = isSelected ? '#22d3ee' : '#e4e4e7';
        ctx.lineWidth = 2;
        ctx.strokeRect(-halfW, -4, halfW * 1.1, 8);

        ctx.fillStyle = '#71717a';
        ctx.fillRect(-halfW - 6, -9, 12, 18);
        ctx.fillStyle = '#06b6d4';
        ctx.fillRect(-halfW - 5, -13, 10, 4);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Portão Deslizante ${(host.width || 3.0).toFixed(1)}m`, 0, -16);
      } else if (host.type === 'GATE_AUTOMATIC_LARGE') {
        const gw = (host.width || 4.0) * this.state.zoom;
        const halfW = gw / 2;
        ctx.fillStyle = '#18181b';
        ctx.fillRect(-halfW, -10, gw, 20);

        ctx.fillStyle = isSelected ? 'rgba(6, 182, 212, 0.5)' : 'rgba(14, 165, 233, 0.4)';
        ctx.fillRect(-halfW, -5, halfW, 10);
        ctx.fillRect(0, -5, halfW, 10);
        ctx.strokeStyle = isSelected ? '#22d3ee' : '#0284c7';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-halfW, -5, halfW, 10);
        ctx.strokeRect(0, -5, halfW, 10);

        ctx.fillStyle = '#52525b';
        ctx.fillRect(-halfW - 8, -10, 16, 20);
        ctx.fillRect(halfW - 8, -10, 16, 20);

        ctx.fillStyle = '#06b6d4';
        ctx.fillRect(-6, -12, 12, 4);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Portão Automático ${(host.width || 4.0).toFixed(1)}m`, 0, -18);
      }

      if (isSelected) {
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(-24, -14, 48, 28);
        ctx.setLineDash([]);
      }

      ctx.restore();
    });

    // Render Drag Multi-Selection Box (Caixa de Seleção por Arraste)
    if (this.isSelectingBox && this.selectionBoxStart && this.selectionBoxEnd) {
      const p1 = this.worldToScreen(this.selectionBoxStart);
      const p2 = this.worldToScreen(this.selectionBoxEnd);
      const bx = Math.min(p1.x, p2.x);
      const by = Math.min(p1.y, p2.y);
      const bw = Math.abs(p2.x - p1.x);
      const bh = Math.abs(p2.y - p1.y);

      ctx.fillStyle = 'rgba(6, 182, 212, 0.15)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.setLineDash([]);
    }

    // Render Live Wall Drawing Line Preview & AutoCAD OSNAP Green Marker
    if (this.state.currentTool === 'WALL' && this.currentDrawingPoints.length > 0) {
      const lastP = this.worldToScreen(this.currentDrawingPoints[this.currentDrawingPoints.length - 1]);
      const currP = this.worldToScreen(this.mouseWorldPos);

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(lastP.x, lastP.y);
      ctx.lineTo(currP.x, currP.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.strokeRect(currP.x - 6, currP.y - 6, 12, 12);
    }

    // Render Live Roof & Floor Drawing Rectangle Preview
    if ((this.state.currentTool.startsWith('ROOF') || this.state.currentTool.startsWith('FLOOR_')) && this.currentDrawingPoints.length > 0) {
      const startP = this.worldToScreen(this.currentDrawingPoints[0]);
      const currP = this.worldToScreen(this.mouseWorldPos);
      const rx = Math.min(startP.x, currP.x);
      const ry = Math.min(startP.y, currP.y);
      const rw = Math.abs(currP.x - startP.x);
      const rh = Math.abs(currP.y - startP.y);

      const isRoof = this.state.currentTool.startsWith('ROOF');
      ctx.fillStyle = isRoof ? 'rgba(245, 158, 11, 0.2)' : 'rgba(6, 182, 212, 0.2)';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = isRoof ? '#f59e0b' : '#06b6d4';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.setLineDash([]);

      const distW = Math.abs(this.mouseWorldPos.x - this.currentDrawingPoints[0].x);
      const distH = Math.abs(this.mouseWorldPos.y - this.currentDrawingPoints[0].y);
      const area = distW * distH;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.fillText(`${distW.toFixed(2)}m x ${distH.toFixed(2)}m (${area.toFixed(1)}m²)`, rx + 8, ry + 18);
    }

    // Render Ruler Tool Preview Line & Measurement
    if (this.state.currentTool === 'RULER' && this.rulerPoints.length > 0) {
      const p1 = this.worldToScreen(this.rulerPoints[0]);
      const p2 = this.worldToScreen(this.mouseWorldPos);

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const distM = Math.hypot(this.mouseWorldPos.x - this.rulerPoints[0].x, this.mouseWorldPos.y - this.rulerPoints[0].y);
      ctx.fillStyle = '#f59e0b';
      ctx.font = '12px Fira Code, monospace';
      ctx.fillText(`Medida: ${distM.toFixed(2)}m`, (p1.x + p2.x) / 2 + 6, (p1.y + p2.y) / 2 - 6);
    }

    // Render Text Annotations
    if (isLayerVisible('texto')) {
      this.texts.forEach((t, idx) => {
        const p = this.worldToScreen({ x: t.x, y: t.y });
        const isSelected =
          idx === this.state.selectedTextIndex || this.state.selectedTextIndices.includes(idx);

        ctx.fillStyle = isSelected ? '#38bdf8' : '#ffffff';
        ctx.font = '13px Inter, sans-serif';
        ctx.fillText(t.label, p.x, p.y);

        if (isSelected) {
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5;
          const textWidth = ctx.measureText(t.label).width;
          ctx.strokeRect(p.x - 4, p.y - 14, textWidth + 8, 18);
        }
      });
    }

    // Render Dimensions
    if (this.state.dimsVisible && isLayerVisible('cotas')) {
      ctx.fillStyle = '#f59e0b';
      ctx.font = '10px Fira Code, monospace';
      this.chains.forEach((chain) => {
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = chain[i];
          const p2 = chain[i + 1];
          const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          const midP = this.worldToScreen({ x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 });
          ctx.fillText(`${len.toFixed(2)}m`, midP.x + 4, midP.y - 4);
        }
      });
    }

    // Render Items, Furniture, & Vegetation Symbols
    this.items.forEach((it, idx) => {
      const isMobVisible = isLayerVisible('mobiliário');
      const isVegVisible = isLayerVisible('vegetação');
      if (['TREE', 'FLOWER'].includes(it.type) && !isVegVisible) return;
      if (!['TREE', 'FLOWER'].includes(it.type) && !isMobVisible) return;

      const p = this.worldToScreen({ x: it.x, y: it.y });
      const isSelected =
        idx === this.state.selectedItemIndex || this.state.selectedItemIndices.includes(idx);

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(((it.rotation || 0) * Math.PI) / 180);

      // Selection outline box
      if (isSelected) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(-22, -22, 44, 44);
        ctx.setLineDash([]);
      }

      // Draw Blueprint Symbols
      if (it.bimData?.customLabel || it.bimData?.glbModelUrl) {
        ctx.fillStyle = isSelected ? 'rgba(6, 182, 212, 0.4)' : 'rgba(99, 102, 241, 0.35)';
        ctx.fillRect(-22, -15, 44, 30);
        ctx.strokeStyle = isSelected ? '#06b6d4' : '#6366f1';
        ctx.lineWidth = isSelected ? 2 : 1.5;
        ctx.strokeRect(-22, -15, 44, 30);

        ctx.fillStyle = '#818cf8';
        ctx.font = 'bold 9px Fira Code, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('[3D]', 0, -3);

        const displayLabel = (it.bimData?.customLabel || 'Objeto 3D').substring(0, 10);
        ctx.fillStyle = '#ffffff';
        ctx.font = '9px Inter, sans-serif';
        ctx.fillText(displayLabel, 0, 9);
      } else if (it.type === 'PLAYER_SPAWN') {
        ctx.fillStyle = isSelected ? '#4ade80' : '#15803d';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(-6, -10);
        ctx.lineTo(6, -10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('P', 0, 4);
      } else if (it.type === 'ENEMY_SPAWN') {
        ctx.fillStyle = isSelected ? '#f87171' : '#991b1b';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('E', 0, 4);
      } else if (it.type === 'CHECKPOINT') {
        ctx.fillStyle = isSelected ? '#fbbf24' : '#b45309';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CP', 0, 4);
      } else if (it.type === 'TRIGGER_BOX') {
        ctx.fillStyle = 'rgba(6, 182, 212, 0.2)';
        ctx.fillRect(-20, -20, 40, 40);
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(-20, -20, 40, 40);
        ctx.setLineDash([]);

        ctx.fillStyle = '#22d3ee';
        ctx.font = 'bold 8px Fira Code, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TRIGGER', 0, 3);
      } else if (it.type === 'TREE') {
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#34d399' : '#166534';
        ctx.fill();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (it.type === 'FLOWER') {
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#f472b6' : '#be185d';
        ctx.fill();
      } else if (it.type === 'POOL_INGROUND_TILE') {
        const poolW = it.bimData?.width || 4.0;
        const poolD = it.bimData?.depth || 8.0;
        const poolDepth = it.bimData?.poolDepth || 1.5;
        const pw = poolW * this.state.zoom;
        const ph = poolD * this.state.zoom;

        // Thermal stone border
        ctx.fillStyle = isSelected ? 'rgba(2, 132, 199, 0.75)' : 'rgba(56, 189, 248, 0.45)';
        ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 3;
        ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);

        // Water surface inner line
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-pw / 2 + 5, -ph / 2 + 5, pw - 10, ph - 10);

        // Water waves ripple pattern
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        for (let wy = -ph / 2 + 15; wy < ph / 2 - 10; wy += 18) {
          ctx.moveTo(-pw / 2 + 8, wy);
          ctx.bezierCurveTo(-pw / 4, wy - 4, pw / 4, wy + 4, pw / 2 - 8, wy);
        }
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`🏊 Piscina (${poolW.toFixed(1)}x${poolD.toFixed(1)}m - prof. ${poolDepth.toFixed(1)}m)`, 0, 3);
      } else if (it.type === 'POOL_RAISED_FIBER') {
        const pw = 5.0 * this.state.zoom;
        const ph = 2.6 * this.state.zoom;
        ctx.fillStyle = isSelected ? 'rgba(3, 105, 161, 0.7)' : 'rgba(2, 132, 199, 0.45)';
        ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 4;
        ctx.strokeRect(-pw / 2, -ph / 2, pw, ph);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🏊 Piscina Fibra (Deck)', 0, 3);
      } else if (it.type === 'POOL_ROUND_SPA') {
        const spaSize = (it.bimData?.width || 2.4) * this.state.zoom;
        const rad = (spaSize / 2) * 0.75;
        // Square Wood Deck Perimeter
        ctx.fillStyle = isSelected ? 'rgba(180, 83, 9, 0.7)' : 'rgba(146, 64, 14, 0.5)';
        ctx.fillRect(-spaSize / 2, -spaSize / 2, spaSize, spaSize);
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.strokeRect(-spaSize / 2, -spaSize / 2, spaSize, spaSize);

        // Circular Inset Jacuzzi Tub
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(6, 182, 212, 0.65)';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 4 Corner Pillows
        for (let p = 0; p < 4; p++) {
          const angle = (p / 4) * Math.PI * 2 + Math.PI / 4;
          const px = Math.cos(angle) * (rad * 0.85);
          const py = Math.sin(angle) * (rad * 0.85);
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🫧 Spa Jacuzzi', 0, 3);
      } else if (it.type === 'RIVER_STREAM') {
        const rw = (it.bimData?.depth || 10.0) * this.state.zoom;
        const rh = (it.bimData?.width || 3.5) * this.state.zoom;
        ctx.fillStyle = isSelected ? 'rgba(14, 165, 233, 0.65)' : 'rgba(56, 189, 248, 0.45)';
        ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
        ctx.strokeStyle = '#57534e';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-rw / 2, -rh / 2, rw, rh);

        // Center Wooden Footbridge
        const bw = 1.3 * this.state.zoom;
        ctx.fillStyle = 'rgba(120, 53, 15, 0.85)';
        ctx.fillRect(-bw / 2, -rh / 2 - 4, bw, rh + 8);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-bw / 2, -rh / 2 - 4, bw, rh + 8);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🌊 Rio com Passarela', 0, 3);
      } else if (it.type === 'OCEAN_BEACH') {
        const ow = (it.bimData?.depth || 16.0) * this.state.zoom;
        const oh = (it.bimData?.width || 10.0) * this.state.zoom;
        // Ocean Water Half
        ctx.fillStyle = isSelected ? 'rgba(2, 132, 199, 0.7)' : 'rgba(14, 165, 233, 0.55)';
        ctx.fillRect(-ow / 2, -oh / 2, ow, oh);

        // Golden Sand Shore Half
        ctx.fillStyle = 'rgba(253, 224, 71, 0.6)';
        ctx.fillRect(-ow / 2, oh / 2 - 25, ow, 25);
        ctx.strokeStyle = '#0369a1';
        ctx.lineWidth = 2;
        ctx.strokeRect(-ow / 2, -oh / 2, ow, oh);

        // Wooden Pier Walkway
        ctx.fillStyle = 'rgba(180, 83, 9, 0.85)';
        ctx.fillRect(-ow / 3 - 6, -oh / 2 + 10, 12, oh - 35);

      } else {
        ctx.fillStyle = isSelected ? '#06b6d4' : '#3f3f46';
        ctx.fillRect(-15, -15, 30, 30);
        ctx.strokeStyle = isSelected ? '#22d3ee' : '#a1a1aa';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-15, -15, 30, 30);

        ctx.fillStyle = '#ffffff';
        ctx.font = '9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(it.type.substring(0, 5), 0, 3);
      }

      ctx.restore();
    });
  }

  public snapWorldPoint(p: Point2D): Point2D {
    if (!this.state.snapToGrid) return p;
    const step = this.state.gridSize || 0.5;
    return {
      x: Math.round(p.x / step) * step,
      y: Math.round(p.y / step) * step
    };
  }

  /**
   * Automatically adds a 3D/2D Roof Object over the entire building footprint in 1 click
   */
  public addRoofOverBuilding(roofType: RoofType = 'CAIXOTE'): boolean {
    let bMinX = Infinity, bMaxX = -Infinity, bMinY = Infinity, bMaxY = -Infinity;

    if (this.floors.length > 0) {
      this.floors.forEach((f) => {
        const fxMin = Math.min(f.x1, f.x2);
        const fxMax = Math.max(f.x1, f.x2);
        const fyMin = Math.min(f.y1, f.y2);
        const fyMax = Math.max(f.y1, f.y2);
        if (fxMin < bMinX) bMinX = fxMin;
        if (fxMax > bMaxX) bMaxX = fxMax;
        if (fyMin < bMinY) bMinY = fyMin;
        if (fyMax > bMaxY) bMaxY = fyMax;
      });
    }

    if (this.chains.length > 0) {
      this.chains.forEach((ch) => {
        ch.forEach((pt) => {
          if (pt.x < bMinX) bMinX = pt.x;
          if (pt.x > bMaxX) bMaxX = pt.x;
          if (pt.y < bMinY) bMinY = pt.y;
          if (pt.y > bMaxY) bMaxY = pt.y;
        });
      });
    }

    if (bMinX < bMaxX && bMinY < bMaxY) {
      let rLabel = 'Telhado 4 Águas (Colonial)';
      if (roofType === 'CAIXOTE') rLabel = 'Telhado Caixote (Platibanda)';
      else if (roofType === 'GABLE') rLabel = 'Telhado 2 Águas';
      else if (roofType === 'SHED') rLabel = 'Telhado 1 Água (Meia-Água)';
      else if (roofType === 'MANSARD') rLabel = 'Telhado Mansarda';
      else if (roofType === 'GLASS') rLabel = 'Cobertura de Vidro / Pergolado';

      const overhang = roofType === 'CAIXOTE' ? 0.0 : 0.4;

      this.roofs.push({
        id: `roof-${Date.now()}`,
        x1: bMinX - overhang,
        y1: bMaxY + overhang,
        x2: bMaxX + overhang,
        y2: bMinY - overhang,
        pitch: roofType === 'CAIXOTE' ? 5 : 30,
        roofType: roofType,
        label: rLabel,
        layerId: 'layer-alvenaria'
      });

      this.state.selectedRoofIndex = this.roofs.length - 1;
      this.saveStateToHistory();
      this.notifyStateChange();
      this.render();
      return true;
    }
    return false;
  }

  private notifyStateChange() {
    if (this.onStateChangeCallback) {
      this.onStateChangeCallback();
    }
  }
}
