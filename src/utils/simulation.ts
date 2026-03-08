import type { BusDataRow, ParsedData } from './dataParser';

export const getCurrentSimulatedTimeKey = (): string => {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  
  const roundedMinutes = Math.floor(minutes / 15) * 15;
  
  const hStr = hours.toString().padStart(2, '0');
  const mStr = roundedMinutes.toString().padStart(2, '0');
  
  return `${hStr}:${mStr}`;
};

import { isBusOperating } from './operatingHours';

export const getSimulatedCurrentData = (
  parsedData: ParsedData,
  timeKey: string,
  stationName: string = '전남대스포츠센터',
  direction: string = '상행'
): BusDataRow[] => {
  if (!parsedData || !parsedData.originalData) return [];
  
  const yyyy = parsedData.lastDate.getFullYear();
  const mm = (parsedData.lastDate.getMonth() + 1).toString().padStart(2, '0');
  const dd = parsedData.lastDate.getDate().toString().padStart(2, '0');
  
  const targetDatetimePrefix = `${yyyy}-${mm}-${dd} ${timeKey}:00`;

  return parsedData.originalData.filter(row => {
    // Check if the bus route is operating at this time
    if (!isBusOperating(row['노선번호'], timeKey)) return false;

    return row['정류소명'] === stationName && 
           row['방향'] === direction &&
           row.datetime.startsWith(targetDatetimePrefix);
  });
};

export const getSimulatedDayType = (parsedData: ParsedData): 'weekday' | 'saturday' | 'sunday' => {
  const day = parsedData.lastDate.getDay();
  if (day === 0) return 'sunday';
  if (day === 6) return 'saturday';
  return 'weekday';
};

// Calculate realistic occupancy based on boarding and alighting
export const calculateRealisticOccupancy = (boarding: number, alighting: number): number => {
  // Base occupancy at major stop like Chonnam Nat'l Univ Sports Center is around 40% (20 people)
  const baseOccupancy = 20; 
  let currentOccupancy = baseOccupancy + boarding - alighting;
  
  return Math.max(0, Math.min(50, currentOccupancy));
};

export const calculateSeatProbability = (passengers: number): number => {
  const maxCapacity = 50;
  // Probability = 1 - (passengers / 50), bounded between 0 and 1
  const prob = 1 - (passengers / maxCapacity);
  return Math.max(0, Math.min(1, prob)) * 100;
};
