export interface OperatingHours {
  start: string; // HH:mm
  end: string;   // HH:mm
}

export const getOperatingHours = (routeId: string): OperatingHours => {
  if (routeId.includes('진월07')) {
    return { start: '05:45', end: '23:17' };
  }
  return { start: '05:40', end: '23:30' };
};

export const isBusOperating = (routeId: string, timeKey: string): boolean => {
  const hours = getOperatingHours(routeId);
  const startMinutes = parseInt(hours.start.split(':')[0]) * 60 + parseInt(hours.start.split(':')[1]);
  const endMinutes = parseInt(hours.end.split(':')[0]) * 60 + parseInt(hours.end.split(':')[1]);
  
  const currentMinutes = parseInt(timeKey.split(':')[0]) * 60 + parseInt(timeKey.split(':')[1]);

  return currentMinutes >= startMinutes && currentMinutes <= endMinutes;
};
