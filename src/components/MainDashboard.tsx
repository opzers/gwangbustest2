import React, { useMemo } from 'react';
import type { ParsedData } from '../utils/dataParser';
import { getSimulatedCurrentData, calculateSeatProbability, calculateRealisticOccupancy } from '../utils/simulation';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { Users, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

interface Props {
  data: ParsedData;
  simulatedTime: string;
  direction: '상행' | '하행';
}

const MainDashboard: React.FC<Props> = ({ data, simulatedTime, direction }) => {
  const normalizedTimeKey = useMemo(() => {
    if (!simulatedTime) return '00:00';
    const [h, m] = simulatedTime.split(':');
    const roundedM = Math.floor(parseInt(m || '0', 10) / 15) * 15;
    return `${h.padStart(2, '0')}:${roundedM.toString().padStart(2, '0')}`;
  }, [simulatedTime]);

  const currentData = useMemo(() => {
    const rawData = getSimulatedCurrentData(data, normalizedTimeKey, '전남대스포츠센터', direction);
    return rawData.map(row => ({
       ...row,
       // Replace '승차인원' visually with the calculated realistic occupancy
       '차내승객수': calculateRealisticOccupancy(row['승차인원'], row['하차인원'])
    }));
  }, [data, normalizedTimeKey, direction]);

  // Check if ANY bus is operating at this time to determine "End of Operation" state
  // We can just check if currentData has length > 0, but since data might be missing,
  // let's explicitly check the generic operating hours for the system (05:40 ~ 23:30)
  // or just rely on currentData length if it truly reflects operating hours via simulation.ts
  const isOperating = currentData.length > 0;

  const totalPassengers = useMemo(() => {
    if (!isOperating) return 0;
    const sum = currentData.reduce((acc, row) => acc + row['차내승객수'], 0);
    return Math.round(sum / currentData.length); 
  }, [currentData, isOperating]);

  const seatProbability = isOperating ? calculateSeatProbability(totalPassengers) : 0;

  const gaugeData = [
    { name: 'Occupancy', value: isOperating ? totalPassengers : 0 },
    { name: 'Empty', value: isOperating ? Math.max(0, 50 - totalPassengers) : 50 }
  ];
  const COLORS = ['#00F0FF', '#232A36'];

  const isHighlyCongested = totalPassengers >= 40;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="hifi-card rounded-xl p-6 flex flex-col items-center justify-center relative">
        <h2 className="text-xl font-bold text-white mb-2 absolute top-6 left-6 flex items-center gap-2">
          <ActivityIcon /> 실시간 평균 차내 혼잡도
        </h2>
        <div className="absolute top-6 right-6 px-3 py-1 bg-[#151A22] border border-[#00F0FF] text-[#00F0FF] rounded-full text-xs font-bold">
          {direction}
        </div>
        
        <div className="w-full h-64 mt-8 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={gaugeData}
                cx="50%"
                cy="70%"
                startAngle={180}
                endAngle={0}
                innerRadius="70%"
                outerRadius="90%"
                paddingAngle={0}
                dataKey="value"
                stroke="none"
              >
                {gaugeData.map((_, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={COLORS[index % COLORS.length]} 
                    className={index === 0 ? "drop-shadow-[0_0_8px_rgba(0,240,255,0.8)]" : ""}
                  />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ backgroundColor: '#151A22', borderColor: '#232A36', color: '#fff' }}
                itemStyle={{ color: '#00F0FF' }}
              />
            </PieChart>
          </ResponsiveContainer>
          
          <div className="absolute top-[60%] left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
            {isOperating ? (
              <>
                <div className="text-5xl font-bold neon-text">{totalPassengers}</div>
                <div className="text-sm text-gray-400 mt-1">명/대 (평균)</div>
              </>
            ) : (
              <div className="text-2xl font-bold text-gray-500">운행 종료</div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div className={`hifi-card rounded-xl p-6 flex items-center justify-between border-l-4 ${isHighlyCongested ? 'border-l-red-500' : 'border-l-[#00F0FF]'}`}>
          <div>
            <h3 className="text-gray-400 mb-1 flex items-center gap-2">
              <Info className="w-4 h-4" /> 지금 타면 앉아갈 확률 (평균)
            </h3>
            <div className="flex items-end gap-2">
              {isOperating ? (
                <span className={`text-4xl font-bold ${isHighlyCongested ? 'text-red-500' : 'neon-text'}`}>
                  {seatProbability.toFixed(1)}%
                </span>
              ) : (
                <span className="text-3xl font-bold text-gray-500">운행 종료</span>
              )}
            </div>
          </div>
          <div>
            {!isOperating ? (
               <AlertTriangle className="w-12 h-12 text-gray-600 opacity-80" />
            ) : isHighlyCongested ? (
              <AlertTriangle className="w-12 h-12 text-red-500 opacity-80" />
            ) : (
              <CheckCircle2 className="w-12 h-12 text-[#00F0FF] opacity-80" />
            )}
          </div>
        </div>

        <div className="hifi-card rounded-xl p-6 flex-1">
          <h3 className="text-lg font-bold text-white mb-4 border-b border-[#232A36] pb-2 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#00B8FF]" /> 노선별 예상 차내 승객수
          </h3>
          
          <div className="space-y-3 mt-4 overflow-y-auto max-h-[200px] pr-2 custom-scrollbar">
            {isOperating ? (
              currentData.sort((a,b) => b['차내승객수'] - a['차내승객수']).map((row, idx) => (
                <div key={idx} className="flex justify-between items-center bg-[#0B0E14] p-3 rounded-lg border border-[#232A36]">
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-[#00F0FF] shadow-[0_0_5px_#00F0FF]"></span>
                    <span className="font-medium text-gray-200">{row['노선번호']}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-white">{row['차내승객수']}</span>
                    <span className="text-xs text-gray-500">명/대</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500 font-bold">
                버스 운행이 종료되었습니다.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const ActivityIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#00F0FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
  </svg>
);

export default MainDashboard;
