import { 
  FileText, 
  Briefcase, 
  Sparkles, 
  CheckCircle2, 
  ShieldCheck, 
  ArrowRight 
} from 'lucide-react'

export function App() {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-indigo-300 bg-clip-text text-transparent">
                Screenly
              </span>
              <span className="ml-2 text-xs uppercase px-2 py-0.5 rounded-full font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                v1.0 MVP
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <a 
              href="http://localhost:8080/swagger-ui.html" 
              target="_blank" 
              rel="noreferrer"
              className="text-xs sm:text-sm font-medium text-slate-400 hover:text-white transition-colors flex items-center gap-1.5"
            >
              <span>API Docs (Swagger)</span>
            </a>
            <div className="h-4 w-px bg-slate-800" />
            <button className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2">
              <span>Đăng nhập</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col justify-center">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/60 text-xs font-medium text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Thuật toán so khớp Deterministic — AI bóc tách chính xác</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Nền tảng sàng lọc & so khớp{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">
              CV — JD thông minh
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-400 leading-relaxed">
            Chấm điểm tương thích minh bạch với 4 thành phần (Kỹ năng, Ngữ nghĩa, Kinh nghiệm, Học vấn). 
            Không hallucination — Giải thích chi tiết cho cả Ứng viên & Nhà tuyển dụng.
          </p>
        </div>

        {/* 2 Roles Card Grid */}
        <div className="grid md:grid-cols-2 gap-8 mt-16 max-w-5xl mx-auto w-full">
          {/* Candidate Card */}
          <div className="group relative rounded-2xl bg-gradient-to-b from-slate-800/70 to-slate-800/30 p-8 border border-slate-700/60 hover:border-indigo-500/50 transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-indigo-500/10 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-white">Dành cho Ứng viên (Candidate)</h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Tải lên CV một lần, đối chiếu với bất kỳ Job Description nào để biết ngay điểm phù hợp, 
                danh sách kỹ năng đạt / thiếu và gợi ý chỉnh sửa CV bám sát thực tế.
              </p>
              <ul className="space-y-2.5 pt-2 text-sm text-slate-300">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Trích xuất text tự động từ file PDF & DOCX</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>3 cột giải thích: Matched, Partial & Missing skills</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Gợi ý cải thiện CV từ AI không bịa đặt</span>
                </li>
              </ul>
            </div>
            <button className="mt-8 w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-white font-medium transition-all flex items-center justify-center gap-2 group-hover:bg-indigo-600 group-hover:border-indigo-500">
              <span>Trải nghiệm Ứng viên</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Recruiter Card */}
          <div className="group relative rounded-2xl bg-gradient-to-b from-slate-800/70 to-slate-800/30 p-8 border border-slate-700/60 hover:border-violet-500/50 transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-violet-500/10 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center">
                <Briefcase className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-white">Dành cho Nhà tuyển dụng (Recruiter)</h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Tạo chiến dịch tuyển dụng, nạp JD và upload hàng loạt 20–50 CV cùng lúc. 
                Hệ thống tự động xếp hạng, phân loại hồ sơ và xuất file CSV một chạm.
              </p>
              <ul className="space-y-2.5 pt-2 text-sm text-slate-300">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Sàng lọc batch CV bất đồng bộ với thanh tiến độ</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Bảng xếp hạng lọc theo điểm & trạng thái Shortlist/Reject</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>Biểu đồ phân bố điểm số hồ sơ & Xuất báo cáo CSV</span>
                </li>
              </ul>
            </div>
            <button className="mt-8 w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-white font-medium transition-all flex items-center justify-center gap-2 group-hover:bg-violet-600 group-hover:border-violet-500">
              <span>Khu vực Nhà tuyển dụng</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tech Stack Pills */}
        <div className="mt-20 pt-8 border-t border-slate-800 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400">
          <span className="font-semibold text-slate-300 uppercase tracking-wider text-[11px] mr-2">Công nghệ:</span>
          <span className="px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700/50">Java 21</span>
          <span className="px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700/50">Spring Boot 4.1.1</span>
          <span className="px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700/50">MySQL 8.4 LTS</span>
          <span className="px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700/50">Redis 7</span>
          <span className="px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700/50">Apache Tika</span>
          <span className="px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700/50">React 19 + TypeScript</span>
          <span className="px-3 py-1 rounded-lg bg-slate-800/80 border border-slate-700/50">Tailwind CSS v4</span>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        Screenly &copy; 2026. AI Resume Screening &amp; Matching Platform.
      </footer>
    </div>
  )
}

export default App
