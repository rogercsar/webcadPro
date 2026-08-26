import { Handler } from '@netlify/functions';

export const handler: Handler = async (event, context) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const data = JSON.parse(event.body || '{}');
    const roomsCount = data.floors?.length || 0;
    const wallsCount = data.chains?.length || 0;
    const itemsCount = data.items?.length || 0;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        status: 'processed',
        summary: {
          totalRooms: roomsCount,
          totalWalls: wallsCount,
          totalItems: itemsCount,
          ifcSchema: 'IFC4',
          timestamp: new Date().toISOString()
        }
      })
    };
  } catch (err: any) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: err.message })
    };
  }
};
