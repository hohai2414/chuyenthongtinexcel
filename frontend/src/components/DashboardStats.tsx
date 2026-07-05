import React from 'react';
import { FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { DashboardStatsType } from '../lib/validation';

interface DashboardStatsProps {
  stats: DashboardStatsType;
}

export default function DashboardStats({ stats }: DashboardStatsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      {/* Total Card */}
      <div className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 group">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Tổng số ảnh đã xử lý</p>
            <h3 className="text-3xl font-bold text-slate-800 dark:text-slate-100 mt-2 group-hover:scale-105 transition-transform duration-200 origin-left">
              {stats.total}
            </h3>
          </div>
          <div className="p-3.5 bg-blue-50 dark:bg-blue-950/40 rounded-xl text-blue-600 dark:text-blue-400 group-hover:bg-blue-100 dark:group-hover:bg-blue-950/60 transition-colors">
            <FileText className="w-6 h-6" />
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 to-indigo-500" />
      </div>

      {/* Valid Card */}
      <div className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 group">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Bản ghi hợp lệ</p>
            <h3 className="text-3xl font-bold text-emerald-600 dark:text-emerald-400 mt-2 group-hover:scale-105 transition-transform duration-200 origin-left">
              {stats.valid}
            </h3>
          </div>
          <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-950/60 transition-colors">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-400 to-teal-500" />
      </div>

      {/* Needs Review Card */}
      <div className="relative overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 group">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Cần kiểm tra lại</p>
            <h3 className="text-3xl font-bold text-amber-600 dark:text-amber-400 mt-2 group-hover:scale-105 transition-transform duration-200 origin-left">
              {stats.needsReview}
            </h3>
          </div>
          <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 rounded-xl text-amber-600 dark:text-amber-400 group-hover:bg-amber-100 dark:group-hover:bg-amber-950/60 transition-colors">
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
      </div>
    </div>
  );
}
