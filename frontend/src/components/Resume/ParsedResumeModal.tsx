import React, { useState } from 'react';
import { X, User, GraduationCap } from 'lucide-react';
import type { ResumeResponse } from '../../types';
import { Portal } from '../../common';
import { useLanguageStore } from '../../store';
import { formatYearsExperience } from '../../utils';

export interface ParsedResumeModalProps {
  isOpen: boolean;
  resume: ResumeResponse | null;
  onClose: () => void;
}

export const ParsedResumeModal: React.FC<ParsedResumeModalProps> = ({
  isOpen,
  resume,
  onClose,
}) => {
  const { t } = useLanguageStore();
  const [activeTab, setActiveTab] = useState<'profile' | 'skills' | 'experience' | 'projects'>('profile');

  if (!isOpen || !resume) return null;

  const data = resume.parsedData;
  const skills = data?.skills;

  const formatExperienceSubtitle = (years: number | null | undefined) => {
    if (years == null) return 'N/A';
    if (years < 1) {
      return `${Math.round(years * 12)} ${t.parsedModal.mosExp}`;
    }
    return `${Math.round(years * 10) / 10} ${t.parsedModal.yrsExp}`;
  };

  return (
    <Portal>
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:pl-[240px] md:pl-[270px] lg:pl-[280px] bg-slate-900/30 animate-in fade-in duration-150">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col z-10 overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-6 pb-4 border-b border-slate-100 flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-[#184e36] flex items-center justify-center font-bold text-lg">
              {data?.fullName ? data.fullName.charAt(0).toUpperCase() : <User className="w-6 h-6" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {data?.fullName || resume.originalFilename}
              </h3>
              <p className="text-xs text-slate-500">
                {data?.email || t.parsedModal.noEmail} • {formatExperienceSubtitle(data?.totalYearsExperience)} • {data?.highestEducationLevel || 'N/A'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex px-6 border-b border-slate-100 gap-6 text-xs font-semibold text-slate-500 bg-slate-50/50">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-3 border-b-2 transition-all cursor-pointer ${
              activeTab === 'profile'
                ? 'border-[#184e36] text-[#184e36] font-bold'
                : 'border-transparent hover:text-slate-800'
            }`}
          >
            {t.parsedModal.overview}
          </button>
          <button
            onClick={() => setActiveTab('skills')}
            className={`py-3 border-b-2 transition-all cursor-pointer ${
              activeTab === 'skills'
                ? 'border-[#184e36] text-[#184e36] font-bold'
                : 'border-transparent hover:text-slate-800'
            }`}
          >
            {t.parsedModal.technicalSkills}
          </button>
          <button
            onClick={() => setActiveTab('experience')}
            className={`py-3 border-b-2 transition-all cursor-pointer ${
              activeTab === 'experience'
                ? 'border-[#184e36] text-[#184e36] font-bold'
                : 'border-transparent hover:text-slate-800'
            }`}
          >
            {t.parsedModal.workExperience} ({data?.experience?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('projects')}
            className={`py-3 border-b-2 transition-all cursor-pointer ${
              activeTab === 'projects'
                ? 'border-[#184e36] text-[#184e36] font-bold'
                : 'border-transparent hover:text-slate-800'
            }`}
          >
            {t.parsedModal.projects} ({data?.projects?.length || 0})
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {activeTab === 'profile' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{t.parsedModal.totalExperience}</span>
                  <p className="text-sm font-bold text-slate-800">{formatYearsExperience(data?.totalYearsExperience)} {t.common.years}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{t.parsedModal.educationLevel}</span>
                  <p className="text-sm font-bold text-slate-800">{data?.highestEducationLevel || t.common.notSpecified}</p>
                </div>
              </div>

              {/* Education History */}
              {data?.education && data.education.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 uppercase tracking-wider text-slate-400">
                    <GraduationCap className="w-4 h-4 text-emerald-600" />
                    {t.parsedModal.educationHistory}
                  </h4>
                  <div className="space-y-2">
                    {data.education.map((edu, idx) => (
                      <div key={idx} className="p-3 rounded-xl border border-slate-100 bg-white shadow-xs">
                        <div className="flex justify-between items-start">
                          <p className="text-xs font-bold text-slate-800">{edu.school || t.parsedModal.university}</p>
                          <span className="text-[10px] text-slate-400 font-medium">
                            {edu.startYear ? `${edu.startYear} - ${edu.endYear || t.parsedModal.present}` : ''}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {edu.degree} {edu.major ? `in ${edu.major}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="space-y-4">
              {skills?.languages && skills.languages.length > 0 && (
                <div>
                  <h5 className="text-[11px] font-bold uppercase text-slate-400 mb-2">{t.parsedModal.programmingLanguages}</h5>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.languages.map((s, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-100">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {skills?.frameworks && skills.frameworks.length > 0 && (
                <div>
                  <h5 className="text-[11px] font-bold uppercase text-slate-400 mb-2">{t.parsedModal.frameworksLibraries}</h5>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.frameworks.map((s, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 text-xs font-semibold border border-teal-100">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {skills?.databases && skills.databases.length > 0 && (
                <div>
                  <h5 className="text-[11px] font-bold uppercase text-slate-400 mb-2">{t.parsedModal.databases}</h5>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.databases.map((s, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-100">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {skills?.cloud && skills.cloud.length > 0 && (
                <div>
                  <h5 className="text-[11px] font-bold uppercase text-slate-400 mb-2">{t.parsedModal.cloudDevOps}</h5>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.cloud.map((s, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold border border-sky-100">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {skills?.tools && skills.tools.length > 0 && (
                <div>
                  <h5 className="text-[11px] font-bold uppercase text-slate-400 mb-2">{t.parsedModal.toolsPlatforms}</h5>
                  <div className="flex flex-wrap gap-1.5">
                    {skills.tools.map((s, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'experience' && (
            <div className="space-y-4">
              {data?.experience && data.experience.length > 0 ? (
                data.experience.map((exp, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <h5 className="text-xs font-bold text-slate-900">{exp.title}</h5>
                        <p className="text-xs text-[#184e36] font-semibold">{exp.company}</p>
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {exp.startDate} - {exp.endDate || t.parsedModal.present}
                      </span>
                    </div>
                    {exp.description && (
                      <p className="text-xs text-slate-600 leading-relaxed">{exp.description}</p>
                    )}
                    {exp.technologies && exp.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {exp.technologies.map((t, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400">{t.parsedModal.noWorkExperience}</p>
              )}
            </div>
          )}

          {activeTab === 'projects' && (
            <div className="space-y-4">
              {data?.projects && data.projects.length > 0 ? (
                data.projects.map((proj, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-2">
                    <h5 className="text-xs font-bold text-slate-900">{proj.name}</h5>
                    {proj.description && (
                      <p className="text-xs text-slate-600 leading-relaxed">{proj.description}</p>
                    )}
                    {proj.technologies && proj.technologies.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {proj.technologies.map((t, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-medium border border-emerald-100">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400">{t.parsedModal.noProjects}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
    </Portal>
  );
};

export default ParsedResumeModal;
