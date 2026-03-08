import { useState, useEffect } from 'react';
import { fetchAndParseData } from './utils/dataParser';
import type { ParsedData } from './utils/dataParser';
import { 
  getCurrentSimulatedTimeKey
} from './utils/simulation';
import { Activity, Clock, MapPin, BusFront } from 'lucide-react';
import MainDashboard from './components/MainDashboard';
import RouteComparison from './components/RouteComparison';

function App() {
  const [data, setData] = useState<ParsedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [simulatedTime, setSimulatedTime] = useState<string>('08:00'); 
  const [direction, setDirection] = useState<'상행' | '하행'>('상행');
  const [activeTab, setActiveTab] = useState<'main' | 'comparison'>('main');

  useEffect(() => {
    const loadData = async () => {
      try {
        const parsedData = await fetchAndParseData();
        setData(parsedData);
        setSimulatedTime(getCurrentSimulatedTimeKey()); 
        setLoading(false);
      } catch (err) {
        setError('데이터를 불러오는데 실패했습니다.');
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B0E14]">
      <div className="neon-text text-2xl animate-pulse">시스템 초기화 중...</div>
    </div>
  );

  if (error || !data) return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B0E14] text-red-500">
      <p>{error}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B0E14] text-gray-300 p-4 font-sans">
      {/* Header */}
      <header className="max-w-6xl mx-auto mb-8 hifi-card p-4 rounded-xl flex flex-col md:flex-row justify-between items-center neon-border border-t-2">
        <div className="flex items-center gap-3 mb-4 md:mb-0">
          <Activity className="text-[#00F0FF] w-8 h-8" />
          <h1 className="text-2xl font-bold tracking-wider text-white">광주 시내버스 실시간 혼잡도 시스템</h1>
        </div>
        
        <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <MapPin className="text-[#00B8FF] w-4 h-4" />
            <span className="text-gray-400">기준 정류소: <span className="text-white font-medium">전남대스포츠센터</span></span>
          </div>
          <div className="flex items-center gap-2 bg-[#151A22] border border-[#232A36] rounded-lg p-1">
             <button 
               onClick={() => setDirection('상행')}
               className={`px-3 py-1 rounded-md text-sm font-bold transition-all ${direction === '상행' ? 'bg-[#00F0FF] text-black' : 'text-gray-400'}`}
             >
               상행
             </button>
             <button 
               onClick={() => setDirection('하행')}
               className={`px-3 py-1 rounded-md text-sm font-bold transition-all ${direction === '하행' ? 'bg-[#00F0FF] text-black' : 'text-gray-400'}`}
             >
               하행
             </button>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="text-[#00B8FF] w-4 h-4" />
            <span className="text-gray-400">시뮬레이션 시간: </span>
            <input 
              type="time" 
              value={simulatedTime}
              onChange={(e) => setSimulatedTime(e.target.value)}
              className="bg-[#151A22] border border-[#232A36] rounded px-2 py-1 text-white focus:outline-none focus:border-[#00F0FF]"
              step="900" 
            />
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="max-w-6xl mx-auto mb-6 flex gap-4">
        <button 
          onClick={() => setActiveTab('main')}
          className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2
            ${activeTab === 'main' 
              ? 'bg-[#151A22] text-[#00F0FF] border border-[#00F0FF] shadow-[0_0_15px_rgba(0,240,255,0.2)]' 
              : 'bg-[#151A22] text-gray-500 border border-[#232A36] hover:text-gray-300'}`}
        >
          <Activity className="w-5 h-5" />
          메인 대시보드
        </button>
        <button 
          onClick={() => setActiveTab('comparison')}
          className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2
            ${activeTab === 'comparison' 
              ? 'bg-[#151A22] text-[#00F0FF] border border-[#00F0FF] shadow-[0_0_15px_rgba(0,240,255,0.2)]' 
              : 'bg-[#151A22] text-gray-500 border border-[#232A36] hover:text-gray-300'}`}
        >
          <BusFront className="w-5 h-5" />
          노선 비교 분석
        </button>
      </nav>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto">
        {activeTab === 'main' ? (
          <MainDashboard data={data} simulatedTime={simulatedTime} direction={direction} />
        ) : (
          <RouteComparison data={data} simulatedTime={simulatedTime} direction={direction} />
        )}
      </main>
    </div>
  );
}

export default App;
