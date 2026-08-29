export type ToolType =
  | 'SELECT'
  | 'WALL'
  | 'DOOR'
  | 'WINDOW'
  | 'WINDOW_DOUBLE'
  | 'WINDOW_LARGE'
  | 'ARCH'
  | 'OUTLET'
  | 'ROOF'
  | 'ROOF_HIPPED'
  | 'ROOF_GABLE'
  | 'ROOF_SHED'
  | 'ROOF_CAIXOTE'
  | 'ROOF_MANSARD'
  | 'ROOF_GLASS'
  | 'TEXT'
  | 'ERASER'
  | 'EXTEND'
  | 'SPLIT'
  | 'TRIM'
  | 'CURVE'
  | 'AREA'
  | 'RULER'
  | 'WIRE'
  | 'SWITCH'
  | 'SOCKET'
  | 'PIPE'
  | 'VALVE'
  | 'TAP'
  | 'LAMP'
  | 'TREE'
  | 'FLOWER'
  | 'CAR_SEDAN'
  | 'CAR_SUV'
  | 'MOTORCYCLE'
  | 'PICKUP_TRUCK'
  | 'BICYCLE'
  | 'TERRAIN_GRASS'
  | 'TERRAIN_EARTH'
  | 'TERRAIN_CONCRETE'
  | 'TERRAIN_ASPHALT'
  | 'TERRAIN_TILES'
  | 'TERRAIN_WOOD'
  | 'POOL_INGROUND_TILE'
  | 'POOL_RAISED_FIBER'
  | 'POOL_ROUND_SPA'
  | 'RIVER_STREAM'
  | 'OCEAN_BEACH'
  | 'PLAYER_SPAWN'
  | 'ENEMY_SPAWN'
  | 'CHECKPOINT'
  | 'TRIGGER_BOX'
  | 'GATE_SWING_SINGLE'
  | 'GATE_SWING_DOUBLE'
  | 'GATE_SLIDING_LARGE'
  | 'GATE_AUTOMATIC_LARGE'
  | 'OFFSET'
  | 'POLYGON_FREEHAND'
  | 'SYMBOL_NORTH'
  | 'SYMBOL_SECTION'
  | 'SYMBOL_SPAWN'
  | 'SYMBOL_LIGHT'
  // AutoCAD 2D Drafting Tools
  | 'LINE'
  | 'POLYLINE'
  | 'RECTANGLE'
  | 'CIRCLE'
  | 'ARC'
  | 'ELLIPSE'
  | 'HATCH'
  | 'DIMENSION_LINEAR'
  | 'DIMENSION_ALIGNED'
  | 'DIMENSION_ANGULAR'
  | 'DIMENSION_RADIUS'
  | 'LEADER'
  | 'LEVEL_PLAN'
  | 'LEVEL_SECTION'
  | 'SECTION_LINE'
  | 'DRAWING_TITLE'
  // AutoCAD 2D Modify Tools
  | 'FILLET'
  | 'CHAMFER'
  | 'BREAK'
  | 'MOVE'
  | 'COPY'
  | 'SCALE_TOOL'
  | 'MIRROR'
  | 'EXPLODE'
  | 'VIEWPORT'
  | 'CLIP_VIEWPORT'
  | (string & {});

export type RoomZone = 'social' | 'private' | 'service';
export type FloorType = 'WOOD' | 'TILE' | 'CONCRETE' | 'MARBLE' | 'GRASS';

export interface RoomInput {
  id?: string;
  name: string;
  width: number;
  height: number;
  zone: RoomZone;
  floorType?: FloorType;
}

export interface PlacedRoom extends RoomInput {
  x: number;
  y: number;
  floorType: FloorType;
}

export interface ZonedLayoutResult {
  rooms: PlacedRoom[];
  boundingWidth: number;
  boundingHeight: number;
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  color: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface BimMetadata {
  bimType?: string;
  roomName?: string;
  zone?: RoomZone;
  material?: string;
  cost?: number;
  height?: number;
  thickness?: number;
  description?: string;
  [key: string]: any;
}

export interface WallNode extends Point2D {}

export type WallChain = Point2D[];

export interface HostedObject {
  id: string;
  type:
    | 'DOOR'
    | 'WINDOW'
    | 'WINDOW_DOUBLE'
    | 'WINDOW_LARGE'
    | 'ARCH'
    | 'OUTLET'
    | 'GATE_SWING_SINGLE'
    | 'GATE_SWING_DOUBLE'
    | 'GATE_SLIDING_LARGE'
    | 'GATE_AUTOMATIC_LARGE'
    | (string & {});
  chainIdx: number;
  segmentIdx: number;
  t: number; // 0..1 along wall segment
  width: number;
  height: number;
  x?: number;
  y?: number;
  rotation?: number;
  bimData?: BimMetadata;
}

export interface FloorPolygon {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  type: FloorType;
  label?: string;
  zone?: RoomZone;
  layerId?: string;
  bimData?: BimMetadata;
}

export interface ItemObject {
  id: string;
  type:
    | 'LAMP'
    | 'TREE'
    | 'FLOWER'
    | 'DOOR'
    | 'WINDOW'
    | 'CAR_SEDAN'
    | 'CAR_SUV'
    | 'MOTORCYCLE'
    | 'PICKUP_TRUCK'
    | 'BICYCLE'
    | 'WINDOW_DOUBLE'
    | 'WINDOW_LARGE'
    | 'ARCH'
    | 'OUTLET'
    | 'SYMBOL_NORTH'
    | 'SYMBOL_SECTION'
    | 'SYMBOL_SPAWN'
    | 'SYMBOL_LIGHT'
    | (string & {});
  x: number;
  y: number;
  rotation: number;
  layerId?: string;
  groupId?: string;
  bimData?: BimMetadata;
}

export interface WireOrPipe {
  id: string;
  kind: 'WIRE' | 'PIPE';
  points: Point2D[];
  layerId?: string;
  bimData?: BimMetadata;
}

export type RoofType = 'HIPPED' | 'GABLE' | 'SHED' | 'CAIXOTE' | 'MANSARD' | 'GLASS';

export interface RoofPolygon {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  pitch?: number;
  roofType?: RoofType;
  overhang?: number;
  label?: string;
  layerId?: string;
  texture?: string;
  bimData?: BimMetadata;
}

// AutoCAD 2D Geometry Entities
export interface CadLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  layerId?: string;
  color?: string;
  lineType?: 'CONTINUOUS' | 'DASHED' | 'DASHDOT' | 'CENTER';
  lineWidth?: number;
}

export interface CadPolyline {
  id: string;
  points: Point2D[];
  closed?: boolean;
  layerId?: string;
  color?: string;
  lineType?: 'CONTINUOUS' | 'DASHED' | 'DASHDOT' | 'CENTER';
  lineWidth?: number;
}

export interface CadCircle {
  id: string;
  cx: number;
  cy: number;
  radius: number;
  layerId?: string;
  color?: string;
  lineWidth?: number;
}

export interface CadArc {
  id: string;
  cx: number;
  cy: number;
  radius: number;
  startAngle: number;
  endAngle: number;
  counterClockwise?: boolean;
  layerId?: string;
  color?: string;
  lineWidth?: number;
}

export interface CadEllipse {
  id: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rotation?: number;
  layerId?: string;
  color?: string;
  lineWidth?: number;
}

export type HatchPattern = 'SOLID' | 'ANSI31' | 'ANSI37' | 'CONCRETE' | 'BRICK' | 'WOOD';

export interface CadHatch {
  id: string;
  points: Point2D[];
  pattern: HatchPattern;
  scale: number;
  angle: number;
  color: string;
  layerId?: string;
}

export type DimensionType = 'LINEAR' | 'ALIGNED' | 'ANGULAR' | 'RADIUS' | 'DIAMETER' | 'LEADER';

export interface CadDimension {
  id: string;
  type: DimensionType;
  p1: Point2D;
  p2: Point2D;
  p3?: Point2D; // Dimension line location or center point
  offset?: number;
  text?: string;
  customText?: string;
  tickType?: 'TICK_45' | 'ARROW' | 'DOT';
  layerId?: string;
  color?: string;
}

export type AnnotationType =
  | 'LEVEL_PLAN'
  | 'LEVEL_SECTION'
  | 'SECTION_LINE'
  | 'NORTH_ARROW'
  | 'LEADER_NOTE'
  | 'DRAWING_TITLE';

export interface CadAnnotation {
  id: string;
  type: AnnotationType;
  x: number;
  y: number;
  text: string;
  text2?: string;
  scaleText?: string;
  p2?: Point2D; // For section cuts or leader lines
  layerId?: string;
  color?: string;
}

export type OsnapType = 'ENDPOINT' | 'MIDPOINT' | 'CENTER' | 'INTERSECTION' | 'PERPENDICULAR' | 'NEAREST' | 'NONE';

export interface OsnapSnapPoint {
  point: Point2D;
  type: OsnapType;
  label: string;
}

export type PaperSize = 'A0' | 'A1' | 'A2' | 'A3' | 'A4';
export type PaperOrientation = 'PORTRAIT' | 'LANDSCAPE';

export interface SheetTitleBlock {
  projectTitle: string;
  clientName: string;
  authorName: string;
  technicalReg: string; // CAU / CREA
  date: string;
  scaleText: string;
  sheetNumber: string;
  sheetTotal: string;
  contentDescription: string;
}

export interface Viewport {
  id: string;
  type?: '2D_PLAN' | '3D_VIEW' | 'ELEVATION';
  x: number; // mm on sheet
  y: number; // mm on sheet
  width: number; // mm on sheet
  height: number; // mm on sheet
  scaleRatio: number; // e.g. 50 for 1:50, 100 for 1:100
  scaleName: string; // "1:50", "1:100", etc.
  targetPoint: Point2D; // Center point in World Space (meters)
  locked: boolean;
  clipPolygon?: Point2D[]; // Optional clipping polygon in mm
  active?: boolean;
}

export interface SheetLayout {
  id: string;
  name: string;
  size: PaperSize;
  orientation: PaperOrientation;
  margins: {
    top: number; // mm
    bottom: number; // mm
    left: number; // mm (e.g. 25mm for binding)
    right: number; // mm
  };
  viewports: Viewport[];
  titleBlockData: SheetTitleBlock;
}

export type ProjectType = 'architecture' | 'engineering' | 'games' | 'interior_design';

export interface Client {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PolygonObject {
  id: string;
  points: Point2D[];
  height?: number;
  elevation?: number;
  materials?: {
    top?: string;
    bottom?: string;
    sides?: string;
  };
  label?: string;
  layerId?: string;
  bimData?: BimMetadata;
}

export interface CadProject {
  id: string;
  name: string;
  description?: string;
  projectType?: ProjectType;
  clientId?: string;
  clientName?: string;
  chains: WallChain[];
  chainProperties?: Record<number, { 
    height: number; 
    thickness: number;
    materials?: {
      front?: string;
      back?: string;
      ends?: string;
      top?: string;
      bottom?: string;
    };
  }>;
  hostedObjs: HostedObject[];
  floors: FloorPolygon[];
  polygons?: PolygonObject[];
  items: ItemObject[];
  wiresPipes: WireOrPipe[];
  roofs?: RoofPolygon[];
  // AutoCAD 2D Data
  lines?: CadLine[];
  polylines?: CadPolyline[];
  circles?: CadCircle[];
  arcs?: CadArc[];
  ellipses?: CadEllipse[];
  hatches?: CadHatch[];
  dimensions?: CadDimension[];
  annotations?: CadAnnotation[];
  layers?: Layer[];
  sheetLayouts?: SheetLayout[];
}
