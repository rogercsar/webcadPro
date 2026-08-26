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
  | 'BED'
  | 'WARDROBE'
  | 'SOFA'
  | 'TV'
  | 'TABLE'
  | 'TOILET'
  | 'SHOWER'
  | 'SINK_KITCHEN'
  | 'STOVE'
  | 'FRIDGE'
  | 'FLOOR_WOOD'
  | 'FLOOR_TILE'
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
  | 'PLAYER_SPAWN'
  | 'ENEMY_SPAWN'
  | 'CHECKPOINT'
  | 'TRIGGER_BOX'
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
  type: 'DOOR' | 'WINDOW' | 'WINDOW_DOUBLE' | 'WINDOW_LARGE' | 'ARCH' | 'OUTLET';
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
    | 'BED'
    | 'WARDROBE'
    | 'SOFA'
    | 'TV'
    | 'TABLE'
    | 'TOILET'
    | 'SHOWER'
    | 'SINK_KITCHEN'
    | 'STOVE'
    | 'FRIDGE'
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
    | (string & {});
  x: number;
  y: number;
  rotation: number;
  layerId?: string;
  bimData?: BimMetadata;
}

export interface WireOrPipe {
  id: string;
  kind: 'WIRE' | 'PIPE';
  points: Point2D[];
  layerId?: string;
  bimData?: BimMetadata;
}

export interface RoofPolygon {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  pitch: number;
  layerId?: string;
}

export interface CadProject {
  id: string;
  name: string;
  description?: string;
  chains: WallChain[];
  chainProperties?: Record<number, { height: number; thickness: number }>;
  hostedObjs: HostedObject[];
  floors: FloorPolygon[];
  items: ItemObject[];
  wiresPipes: WireOrPipe[];
  roofs?: RoofPolygon[];
  layers?: Layer[];
}
