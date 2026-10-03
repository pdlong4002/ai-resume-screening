import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';

export const ScreeningDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <Link
            to="/screenings"
            className="p-2 rounded-xl border border-emerald-100 bg-emerald-50/60 hover:bg-emerald-100/60 text-[#184e36] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Screening Campaign #{id}
            </h1>
            <p className="text-xs text-slate-500">
              Candidate ranking, shortlist/reject decisions, and report export
            </p>
          </div>
        </div>

        <button className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#184e36] hover:bg-[#123e2b] text-white text-xs font-bold rounded-full shadow-sm hover:shadow transition-colors cursor-pointer">
          <Download className="w-4 h-4 text-white" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <p className="text-xs text-slate-500">Screening detail view for Recruiter (Phase 6)</p>
      </div>
    </div>
  );
};

export default ScreeningDetailPage;
