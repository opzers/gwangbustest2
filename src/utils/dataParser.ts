import Papa from 'papaparse';

export interface BusDataRow {
  datetime: string;
  승차인원: number;
  하차인원: number;
  노선번호: string;
  정류소명: string;
  방향: string;
}

export interface ParsedData {
  originalData: BusDataRow[];
  lastDate: Date;
  // historicalAverages is now tracked per route and per direction
  historicalAverages: Record<string, Record<string, Record<'weekday' | 'saturday' | 'sunday', Record<string, number>>>>;
  routesByStation: {
    [station: string]: string[];
  };
}

const getDayType = (date: Date): 'weekday' | 'saturday' | 'sunday' => {
  const day = date.getDay();
  if (day === 0) return 'sunday';
  if (day === 6) return 'saturday';
  return 'weekday';
};

const getTimeKey = (date: Date): string => {
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
};

export const fetchAndParseData = async (): Promise<ParsedData> => {
  const response = await fetch('/@gwangju_bus_15min_refined.csv');
  const arrayBuffer = await response.arrayBuffer();
  
  const decoder = new TextDecoder('euc-kr');
  const csvText = decoder.decode(arrayBuffer);

  return new Promise((resolve, reject) => {
    Papa.parse<any>(csvText, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rawData = results.data;
        
        let lastDate = new Date(0);
        const data: BusDataRow[] = [];
        const routesByStation: { [station: string]: Set<string> } = {};
        
        // sumCounts structure: route -> direction -> dayType -> timeKey -> {sum, count}
        const sumCounts: Record<string, Record<string, Record<string, Record<string, { sum: number, count: number }>>>> = {};

        rawData.forEach((row) => {
          // Some real datasets might have missing fields
          const boardRaw = row['승차인원'] || row['탑승인원'];
          const alightRaw = row['하차인원'] || '0';
          const directionRaw = row['방향'] || '상행';
          const routeRaw = row['노선번호'];
          const stationRaw = row['정류소명'];

          if (!row.datetime || !boardRaw || !routeRaw || !stationRaw) return;

          const dateObj = new Date(row.datetime);
          if (isNaN(dateObj.getTime())) return;

          if (dateObj > lastDate) {
            lastDate = dateObj;
          }

          const board = parseInt(boardRaw, 10);
          const alight = parseInt(alightRaw, 10);
          
          if (isNaN(board)) return;

          const route = routeRaw.trim();
          const station = stationRaw.trim();
          const direction = directionRaw.trim();

          // Calculate "차내 승객수 (Occupancy)"
          // 40% of 50 is 20. We assume the bus already has at least 20 people at this major stop.
          // Then we add boarding and subtract alighting.
          const baseOccupancy = 20;
          let calculatedOccupancy = baseOccupancy + board - (isNaN(alight) ? 0 : alight);
          // ensure minimum 0 and max 50
          calculatedOccupancy = Math.max(0, Math.min(50, calculatedOccupancy));

          data.push({
            datetime: row.datetime,
            승차인원: board,
            하차인원: isNaN(alight) ? 0 : alight,
            노선번호: route,
            정류소명: station,
            방향: direction
          });

          if (!routesByStation[station]) routesByStation[station] = new Set();
          routesByStation[station].add(route);

          const dayType = getDayType(dateObj);
          const timeKey = getTimeKey(dateObj);

          if (!sumCounts[route]) sumCounts[route] = {};
          if (!sumCounts[route][direction]) sumCounts[route][direction] = { weekday: {}, saturday: {}, sunday: {} };
          if (!sumCounts[route][direction][dayType][timeKey]) sumCounts[route][direction][dayType][timeKey] = { sum: 0, count: 0 };

          // Aggregate the computed occupancy instead of just boarding
          sumCounts[route][direction][dayType][timeKey].sum += calculatedOccupancy;
          sumCounts[route][direction][dayType][timeKey].count += 1;
        });

        const historicalAverages: ParsedData['historicalAverages'] = {};
        Object.keys(sumCounts).forEach((route) => {
          historicalAverages[route] = {};
          Object.keys(sumCounts[route]).forEach((direction) => {
             historicalAverages[route][direction] = { weekday: {}, saturday: {}, sunday: {} } as any;
             (['weekday', 'saturday', 'sunday'] as const).forEach((dayType) => {
                Object.keys(sumCounts[route][direction][dayType]).forEach((timeKey) => {
                  const { sum, count } = sumCounts[route][direction][dayType][timeKey];
                  historicalAverages[route][direction][dayType][timeKey] = sum / count;
                });
             });
          });
        });

        const finalRoutesByStation: Record<string, string[]> = {};
        Object.keys(routesByStation).forEach(station => {
          finalRoutesByStation[station] = Array.from(routesByStation[station]);
        });

        resolve({
          originalData: data,
          lastDate,
          historicalAverages,
          routesByStation: finalRoutesByStation
        });
      },
      error: (error: any) => {
        reject(error);
      }
    });
  });
};
