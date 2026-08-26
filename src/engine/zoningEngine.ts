import { RoomInput, RoomZone, ZonedLayoutResult, FloorPolygon, WallChain, FloorType } from '../lib/types';

const ZONE_PRIORITY: Record<RoomZone, number> = {
  social: 1,  // Priority 1: Living, Dining, Balcony, Entrance
  private: 2, // Priority 2: Bedrooms, Suites, Office
  service: 3  // Priority 3: Kitchen, Bathrooms, Laundry, Garage
};

/**
 * Intelligent Room Zoning & Layout Engine
 * 1. Sorts rooms by zone priority (Social -> Private -> Service).
 * 2. Uses shelf-packing with custom dynamic dimensions (width, height).
 * 3. Guarantees zero collisions with deterministic absolute (x, y) coordinates.
 */
export function generateZonedLayout(
  inputs: RoomInput[],
  startPoint: { x: number; y: number } = { x: -10, y: 10 },
  maxRowWidth: number = 18
): ZonedLayoutResult {
  // Clone inputs to avoid mutating caller data
  const rooms = [...inputs];

  // 1. Sort rooms by Zone Priority, then by area/width descending for cleaner packing
  rooms.sort((a, b) => {
    const prioA = ZONE_PRIORITY[a.zone] || 99;
    const prioB = ZONE_PRIORITY[b.zone] || 99;
    if (prioA !== prioB) {
      return prioA - prioB;
    }
    // Secondary sort: height descending to balance row height in shelf packing
    return b.height - a.height;
  });

  const placedRooms: ZonedLayoutResult['rooms'] = [];

  let currentX = startPoint.x;
  let currentY = startPoint.y;
  let rowMaxHeight = 0;
  let currentRowWidth = 0;

  let totalBoundingWidth = 0;
  let totalBoundingHeight = 0;

  let currentZone: RoomZone | null = null;

  for (const room of rooms) {
    const w = Math.max(1, room.width);
    const h = Math.max(1, room.height);

    // Default floor type according to zone if unspecified
    let floorType: FloorType = room.floorType || 'WOOD';
    if (!room.floorType) {
      if (room.zone === 'service') floorType = 'TILE';
      else if (room.zone === 'social') floorType = 'WOOD';
      else floorType = 'WOOD';
    }

    // Force a fresh row when zone changes to keep zone clusters visually distinct
    const zoneChanged = currentZone !== null && currentZone !== room.zone;
    const exceedsRowWidth = currentRowWidth + w > maxRowWidth && currentRowWidth > 0;

    if (zoneChanged || exceedsRowWidth) {
      // Advance Y position down by rowMaxHeight (with minor wall margin 0.2m)
      currentY -= (rowMaxHeight + 0.2);
      currentX = startPoint.x;
      currentRowWidth = 0;
      rowMaxHeight = 0;
    }

    currentZone = room.zone;

    // Calculate room top-left and placement coordinates
    const posX = currentX;
    const posY = currentY;

    placedRooms.push({
      name: room.name,
      zone: room.zone,
      width: w,
      height: h,
      x: posX,
      y: posY,
      floorType
    });

    // Advance horizontal position
    currentX += w;
    currentRowWidth += w;

    if (h > rowMaxHeight) {
      rowMaxHeight = h;
    }

    totalBoundingWidth = Math.max(totalBoundingWidth, currentX - startPoint.x);
    totalBoundingHeight = Math.max(totalBoundingHeight, Math.abs(currentY - startPoint.y) + rowMaxHeight);
  }

  return {
    rooms: placedRooms,
    boundingWidth: totalBoundingWidth,
    boundingHeight: totalBoundingHeight
  };
}

/**
 * Converts a ZonedLayoutResult directly into CAD project structures:
 * WallChains (outer boundary lines) and FloorPolygons (floors with BIM attributes).
 */
export function convertZonedLayoutToCADData(layout: ZonedLayoutResult): {
  chains: WallChain[];
  floors: FloorPolygon[];
} {
  const chains: WallChain[] = [];
  const floors: FloorPolygon[] = [];

  layout.rooms.forEach((rm, idx) => {
    // 1. Create rectangular wall chain: (x, y) top-left -> top-right -> bottom-right -> bottom-left -> close
    const startX = rm.x;
    const startY = rm.y;
    const endX = rm.x + rm.width;
    const endY = rm.y - rm.height;

    const chain: WallChain = [
      { x: startX, y: startY },
      { x: endX, y: startY },
      { x: endX, y: endY },
      { x: startX, y: endY },
      { x: startX, y: startY }
    ];
    chains.push(chain);

    // 2. Create floor polygon with embedded BIM Metadata
    const floor: FloorPolygon = {
      id: `floor-zone-${idx}-${Date.now()}`,
      x1: startX,
      y1: startY,
      x2: endX,
      y2: endY,
      type: rm.floorType,
      label: rm.name,
      zone: rm.zone,
      bimData: {
        bimType: 'IfcSlab',
        roomName: rm.name,
        zone: rm.zone,
        material: rm.floorType,
        cost: rm.floorType === 'TILE' ? 120 : 180,
        area: rm.width * rm.height
      }
    };
    floors.push(floor);
  });

  return { chains, floors };
}
