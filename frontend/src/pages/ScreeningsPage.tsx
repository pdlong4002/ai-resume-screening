import React from 'react';
import { Users, Plus } from 'lucide-react';
import { EmptyState } from '../common';

export const ScreeningsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Batch Screenings
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Recruiter campaign management: upload batches of 20–50 CVs and rank candidates
          </p>
        </div>

        <button className="inline-flex items-center gap-2 px-4 py-2 bg-[#184e36] hover:bg-[#123e2b] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-all cursor-pointer">
          <Plus className="w-4 h-4 text-white" />
          <span>New Screening Campaign</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <EmptyState
          icon={<Users className="w-7 h-7 text-[#184e36]" />}
          title="No Screening Campaigns"
          description="Create your first screening session, define JD requirements, and upload candidate CV batches."
          actionText="Create Campaign"
          onAction={() => {}}
        />
      </div>
    </div>
  );
};

export default ScreeningsPage;
