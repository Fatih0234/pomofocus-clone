import { useState } from 'react';
import { BarChart3, List } from 'lucide-react';
import { SummaryTab } from './SummaryTab';
import { DetailTab } from './DetailTab';

type TabType = 'summary' | 'detail';

export const ReportsView = () => {
  const [activeTab, setActiveTab] = useState<TabType>('summary');

  return (
    <section className="rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur sm:p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.35em] text-white/45">
            Reports
          </p>
          <h2 className="mt-2 text-xl font-semibold text-white">
            Focus Activity
          </h2>
        </div>
      </div>

      <div className="mb-6 flex rounded-xl border border-white/10 bg-white/5 p-1">
        <TabButton
          active={activeTab === 'summary'}
          onClick={() => setActiveTab('summary')}
          icon={<BarChart3 className="h-4 w-4" />}
        >
          Summary
        </TabButton>
        <TabButton
          active={activeTab === 'detail'}
          onClick={() => setActiveTab('detail')}
          icon={<List className="h-4 w-4" />}
        >
          Detail
        </TabButton>
      </div>

      {activeTab === 'summary' && <SummaryTab />}
      {activeTab === 'detail' && <DetailTab />}
    </section>
  );
};

const TabButton = ({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) => (
  <button
    onClick={onClick}
    className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
      active
        ? 'bg-white/20 text-white'
        : 'text-white/60 hover:text-white'
    }`}
  >
    {icon}
    {children}
  </button>
);
