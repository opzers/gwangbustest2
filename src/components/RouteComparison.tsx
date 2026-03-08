import React, { useState, useMemo } from 'react';
import type { ParsedData } from '../utils/dataParser';
import { getSimulatedCurrentData, getSimulatedDayType, calculateRealisticOccupancy } from '../utils/simulation';
import { isBusOperating } from '../utils/operatingHours';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { GitCompare } from 'lucide-react';

interface Props {
  data: ParsedData;
  simulatedTime: string;
  direction: '상행' | '하행';
}

const RouteComparison: React.FC<Props> = ({ data, simulatedTime, direction }) => {
  const [route1, setRoute1] = useState('진월07');
  const [route2, setRoute2] = useState('첨단23');

  const normalizedTimeKey = useMemo(() => {
    if (!simulatedTime) return '00:00';
    const [h, m] = simulatedTime.split(':');
    const roundedM = Math.floor(parseInt(m || '0', 10) / 15) * 15;
    return `${h.padStart(2, '0')}:${roundedM.toString().padStart(2, '0')}`;
  }, [simulatedTime]);

  const dayType = getSimulatedDayType(data);

  const currentDataAll = getSimulatedCurrentData(data, normalizedTimeKey, '전남대스포츠센터', direction);
  const route1Raw = currentDataAll.find(r => r['노선번호'] === route1);
  const route2Raw = currentDataAll.find(r => r['노선번호'] === route2);

  const isRoute1Operating = isBusOperating(route1, normalizedTimeKey);
  const route1Current = (route1Raw && isRoute1Operating) ? calculateRealisticOccupancy(route1Raw['승차인원'], route1Raw['하차인원']) : 0;

  const isRoute2Operating = isBusOperating(route2, normalizedTimeKey);
  const route2Current = (route2Raw && isRoute2Operating) ? calculateRealisticOccupancy(route2Raw['승차인원'], route2Raw['하차인원']) : 0;

  const dayTypeKey = dayType as keyof typeof data.historicalAverages[string][string];
  const route1AvgRaw = data.historicalAverages[route1]?.[direction]?.[dayTypeKey]?.[normalizedTimeKey];
  const route2AvgRaw = data.historicalAverages[route2]?.[direction]?.[dayTypeKey]?.[normalizedTimeKey];
  
  // They are already saved as realistic occupancy averages in dataParser now
  const route1Avg = route1AvgRaw || 0;
  const route2Avg = route2AvgRaw || 0;

  const chartData = [
    {
      name: route1,
      '예상 차내 승객수': route1Current,
      '과거 평균 승객수': isRoute1Operating ? parseFloat(route1Avg.toFixed(1)) : 0
    },
    {
      name: route2,
      '예상 차내 승객수': route2Current,
      '과거 평균 승객수': isRoute2Operating ? parseFloat(route2Avg.toFixed(1)) : 0
    }
  ];

  const availableRoutes = useMemo(() => {
    const stationRoutes = data.routesByStation['전남대스포츠센터'] || [];
    return [...stationRoutes].sort();
  }, [data]);

  return (
    <div className="hifi-card rounded-xl p-6 min-h-[500px] flex flex-col relative overflow-hidden">
      <div className="absolute -top-20 -right-20 w-64 h-64 bg-[#00F0FF] opacity-5 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <GitCompare className="text-[#00F0FF] w-6 h-6" /> 노선별 혼잡도 비교 <span className="text-sm bg-[#151A22] border border-[#00F0FF] text-[#00F0FF] px-2 py-1 rounded-full">{direction}</span>
        </h2>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          <select 
            value={route1} 
            onChange={(e) => setRoute1(e.target.value)}
            className="bg-[#0B0E14] border border-[#232A36] text-white rounded-lg px-4 py-2 focus:border-[#00F0FF] focus:outline-none flex-1 md:w-32"
          >
            {availableRoutes.map(route => <option key={route} value={route}>{route}</option>)}
          </select>
          <span className="text-[#00F0FF] font-bold">VS</span>
          <select 
            value={route2} 
            onChange={(e) => setRoute2(e.target.value)}
            className="bg-[#0B0E14] border border-[#232A36] text-white rounded-lg px-4 py-2 focus:border-[#00F0FF] focus:outline-none flex-1 md:w-32"
          >
            {availableRoutes.map(route => <option key={route} value={route}>{route}</option>)}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        <StatCard title={route1} current={route1Current} average={route1Avg} isOperating={isRoute1Operating} />
        <StatCard title={route2} current={route2Current} average={route2Avg} isOperating={isRoute2Operating} />
      </div>

      <div className="flex-1 min-h-[300px] bg-[#0B0E14] rounded-lg p-4 border border-[#232A36]">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={chartData}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
            barGap={8}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#232A36" vertical={false} />
            <XAxis dataKey="name" stroke="#8B949E" tick={{ fill: '#E5E7EB' }} />
            <YAxis stroke="#8B949E" tick={{ fill: '#E5E7EB' }} />
            <Tooltip 
              cursor={{ fill: '#151A22' }} 
              contentStyle={{ backgroundColor: '#151A22', borderColor: '#00F0FF', color: '#fff' }}
              itemStyle={{ color: '#E5E7EB' }}
            />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            <Bar dataKey="예상 차내 승객수" fill="#00F0FF" radius={[4, 4, 0, 0]} />
            <Bar dataKey="과거 평균 승객수" fill="#9D00FF" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const StatCard = ({ title, current, average, isOperating }: { title: string, current: number, average: number, isOperating: boolean }) => {
  const diff = current - average;
  const isHigher = diff > 0;
  
  return (
    <div className="bg-[#0B0E14] border border-[#232A36] rounded-xl p-4 flex justify-between items-center relative overflow-hidden group">
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-[#00F0FF] to-transparent"></div>
      <div>
        <h3 className="text-gray-400 mb-2 font-medium">{title}</h3>
        <div className="flex items-baseline gap-2">
          {isOperating ? (
            <>
              <span className="text-3xl font-bold text-white">{current}</span>
              <span className="text-sm text-gray-500">명/대 예상</span>
            </>
          ) : (
             <span className="text-2xl font-bold text-gray-500">운행 종료</span>
          )}
        </div>
      </div>
      <div className="text-right">
        {isOperating ? (
          <>
            <div className="text-sm text-gray-400 mb-1">과거 평균: {average.toFixed(1)}명</div>
            <div className={`text-sm font-bold flex items-center justify-end gap-1 ${isHigher ? 'text-red-400' : 'text-green-400'}`}>
              {isHigher ? '▲' : '▼'} {Math.abs(diff).toFixed(1)} 명
            </div>
          </>
        ) : (
           <div className="text-sm text-gray-500 mt-2">운행 시간 외</div>
        )}
      </div>
    </div>
  );
}

export default RouteComparison;
