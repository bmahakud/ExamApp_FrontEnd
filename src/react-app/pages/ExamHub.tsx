import { useRef } from 'react';
import { useSearchParams } from 'react-router';
import { motion } from 'framer-motion';
import { BarChart3, Zap, BookOpen, FileText } from 'lucide-react';

// Import existing components
import PatternManagement from '@/react-app/pages/PatternManagement';
import ExamManagement from '@/react-app/pages/ExamManagementNew';
import Results from '@/react-app/pages/Results';

// Import Statistics components
import StatisticsTab from '@/react-app/pages/ExamHubStatistics';

const tabs = [
  { id: 'statistics', label: 'Statistics', icon: BarChart3 },
  { id: 'patterns', label: 'Patterns', icon: Zap },
  { id: 'exams', label: 'Exams', icon: BookOpen },
  { id: 'results', label: 'Results', icon: FileText },
] as const;

type TabType = typeof tabs[number]['id'];

export default function ExamHub() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = tabs.find(({ id }) => id === searchParams.get('tab'))?.id ?? 'patterns';
  const tabList = useRef<HTMLDivElement>(null);

  const handleTabChange = (tab: TabType) => {
    if (searchParams.get('tab') === tab) return;
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next);
  };

  const handleTabKey = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const offsets: Record<string, number> = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    const next = offsets[event.key];
    if (typeof next !== 'number') return;
    event.preventDefault();
    handleTabChange(tabs[next].id);
    tabList.current?.querySelectorAll('button')[next]?.focus();
  };

  return (
    <div data-exam-hub className="min-h-screen bg-slate-50 flex flex-col">
      <div data-exam-hub-tabs className="bg-slate-50 dark:bg-gray-900 px-2 py-2 sm:px-4 md:px-6">
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-slate-200 dark:border-gray-700 p-1 overflow-hidden">
          <div ref={tabList} role="tablist" aria-label="Exam Hub sections" className="grid grid-cols-4 gap-1">
            {tabs.map((tab, index) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`exam-hub-tab-${tab.id}`}
                  aria-controls="exam-hub-panel"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => handleTabChange(tab.id)}
                  onKeyDown={(event) => handleTabKey(event, index)}
                  className={`min-w-0 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-1 py-2 rounded-lg text-[10px] min-[360px]:text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-400 ${isActive
                    ? 'relative z-10 bg-blue-600 text-white shadow-sm hover:bg-blue-600 hover:text-white'
                    : 'text-slate-600 dark:text-gray-400 hover:bg-slate-50 dark:hover:bg-gray-700/50'
                    }`}
                >
                  <Icon aria-hidden="true" className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <motion.div
        id="exam-hub-panel"
        role="tabpanel"
        aria-labelledby={`exam-hub-tab-${activeTab}`}
        key={activeTab}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.15 }}
        className="min-h-[calc(100vh-200px)]"
      >
        {activeTab === 'statistics' && <StatisticsTab />}
        {activeTab === 'patterns' && <PatternManagement />}
        {activeTab === 'exams' && <ExamManagement />}
        {activeTab === 'results' && <Results />}
      </motion.div>
    </div>
  );
}
