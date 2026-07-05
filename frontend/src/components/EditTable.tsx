import React from 'react';
import { Trash2, FileSpreadsheet, PlusCircle, AlertCircle } from 'lucide-react';
import { CccdRecord, validateRecord } from '../lib/validation';

interface EditTableProps {
  records: CccdRecord[];
  onUpdateRecord: (id: string, field: keyof CccdRecord, value: any) => void;
  onDeleteRecord: (id: string) => void;
  onAddRow: () => void;
  onExport: () => void;
  triggerUpload: () => void;
}

export default function EditTable({
  records,
  onUpdateRecord,
  onDeleteRecord,
  onAddRow,
  onExport,
  triggerUpload
}: EditTableProps) {
  if (records.length === 0) return null;

  return (
    <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
      {/* Table Actions Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 gap-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Bảng dữ liệu nhận dạng</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Nhấp trực tiếp vào các ô để kiểm tra và chỉnh sửa trước khi xuất Excel.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={triggerUpload}
            className="flex items-center justify-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-sm transition-all active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            Thêm ảnh khác
          </button>
          <button
            onClick={onAddRow}
            className="flex items-center justify-center gap-1.5 px-4 py-2 border border-dashed border-indigo-300 hover:border-indigo-500 bg-indigo-50/30 hover:bg-indigo-50/70 dark:bg-indigo-950/10 dark:hover:bg-indigo-950/25 text-indigo-600 dark:text-indigo-400 font-semibold rounded-xl text-sm transition-all active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            Thêm dòng trống
          </button>
          <button
            onClick={onExport}
            className="flex items-center justify-center gap-1.5 px-4.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm shadow-md shadow-emerald-600/10 hover:shadow-emerald-600/20 active:scale-95 transition-all"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Xuất Excel
          </button>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1200px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 uppercase tracking-wider select-none">
              <th className="py-4 px-4 w-14 text-center">STT</th>
              <th className="py-4 px-4 min-w-[180px]">Họ và tên</th>
              <th className="py-4 px-4 min-w-[130px]">Ngày sinh</th>
              <th className="py-4 px-4 w-28">Giới tính</th>
              <th className="py-4 px-4 min-w-[320px]">Địa chỉ / Nơi thường trú</th>
              <th className="py-4 px-4 min-w-[130px]">Ngày cấp</th>
              <th className="py-4 px-4 min-w-[180px]">Nơi cấp</th>
              <th className="py-4 px-4 min-w-[180px]">Cơ quan cấp</th>
              <th className="py-4 px-4 min-w-[160px]">Ghi chú</th>
              <th className="py-4 px-4 w-16 text-center">Xóa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {records.map((record, index) => {
              const validation = validateRecord(record);
              return (
                <tr
                  key={record.id}
                  className="hover:bg-slate-50/50 dark:hover:bg-slate-950/10 transition-colors group"
                >
                  {/* STT */}
                  <td className="py-3 px-4 text-center font-medium text-slate-500 dark:text-slate-400 select-none">
                    {index + 1}
                  </td>

                  {/* Họ và tên */}
                  <td className="py-3 px-4">
                    <div className="relative">
                      <input
                        type="text"
                        value={record.fullName}
                        onChange={(e) => onUpdateRecord(record.id, 'fullName', e.target.value)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border bg-transparent font-semibold uppercase focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all ${
                          validation.fieldWarnings.fullName
                            ? 'bg-amber-500/10 border-amber-400 dark:border-amber-500 text-amber-900 dark:text-amber-200 pr-9'
                            : 'border-transparent group-hover:border-slate-200 dark:group-hover:border-slate-800'
                        }`}
                      />
                      {validation.fieldWarnings.fullName && (
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-600 dark:text-amber-400 flex items-center pointer-events-none" title={validation.fieldWarnings.fullName}>
                          <AlertCircle className="w-4.5 h-4.5" />
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Ngày tháng năm sinh */}
                  <td className="py-3 px-4">
                    <div className="relative">
                      <input
                        type="text"
                        value={record.dateOfBirth}
                        onChange={(e) => onUpdateRecord(record.id, 'dateOfBirth', e.target.value)}
                        placeholder="dd/mm/yyyy"
                        className={`w-full px-2.5 py-1.5 rounded-lg border bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all ${
                          validation.fieldWarnings.dateOfBirth
                            ? 'bg-amber-500/10 border-amber-400 dark:border-amber-500 text-amber-900 dark:text-amber-200 pr-9'
                            : 'border-transparent group-hover:border-slate-200 dark:group-hover:border-slate-800'
                        }`}
                      />
                      {validation.fieldWarnings.dateOfBirth && (
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-600 dark:text-amber-400 flex items-center pointer-events-none" title={validation.fieldWarnings.dateOfBirth}>
                          <AlertCircle className="w-4.5 h-4.5" />
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Giới tính */}
                  <td className="py-3 px-4">
                    <div className="relative">
                      <select
                        value={record.gender}
                        onChange={(e) => onUpdateRecord(record.id, 'gender', e.target.value)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all appearance-none pr-8 ${
                          validation.fieldWarnings.gender
                            ? 'bg-amber-500/10 border-amber-400 dark:border-amber-500 text-amber-900 dark:text-amber-200'
                            : 'border-transparent group-hover:border-slate-200 dark:group-hover:border-slate-800'
                        }`}
                      >
                        <option value="">-- Chọn --</option>
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                      {validation.fieldWarnings.gender && (
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 text-amber-600 dark:text-amber-400 pointer-events-none" title={validation.fieldWarnings.gender}>
                          <AlertCircle className="w-4.5 h-4.5" />
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Địa chỉ */}
                  <td className="py-3 px-4">
                    <div className="relative">
                      <input
                        type="text"
                        value={record.address}
                        onChange={(e) => onUpdateRecord(record.id, 'address', e.target.value)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all ${
                          validation.fieldWarnings.address
                            ? 'bg-amber-500/10 border-amber-400 dark:border-amber-500 text-amber-900 dark:text-amber-200 pr-9'
                            : 'border-transparent group-hover:border-slate-200 dark:group-hover:border-slate-800'
                        }`}
                      />
                      {validation.fieldWarnings.address && (
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-600 dark:text-amber-400 flex items-center pointer-events-none" title={validation.fieldWarnings.address}>
                          <AlertCircle className="w-4.5 h-4.5" />
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Ngày cấp */}
                  <td className="py-3 px-4">
                    <div className="relative">
                      <input
                        type="text"
                        value={record.issueDate}
                        onChange={(e) => onUpdateRecord(record.id, 'issueDate', e.target.value)}
                        placeholder="dd/mm/yyyy"
                        className={`w-full px-2.5 py-1.5 rounded-lg border bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all ${
                          validation.fieldWarnings.issueDate
                            ? 'bg-amber-500/10 border-amber-400 dark:border-amber-500 text-amber-900 dark:text-amber-200 pr-9'
                            : 'border-transparent group-hover:border-slate-200 dark:group-hover:border-slate-800'
                        }`}
                      />
                      {validation.fieldWarnings.issueDate && (
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-600 dark:text-amber-400 flex items-center pointer-events-none" title={validation.fieldWarnings.issueDate}>
                          <AlertCircle className="w-4.5 h-4.5" />
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Nơi cấp */}
                  <td className="py-3 px-4">
                    <div className="relative">
                      <input
                        type="text"
                        value={record.issuePlace}
                        onChange={(e) => onUpdateRecord(record.id, 'issuePlace', e.target.value)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all ${
                          validation.fieldWarnings.issuePlace
                            ? 'bg-amber-500/10 border-amber-400 dark:border-amber-500 text-amber-900 dark:text-amber-200 pr-9'
                            : 'border-transparent group-hover:border-slate-200 dark:group-hover:border-slate-800'
                        }`}
                      />
                      {validation.fieldWarnings.issuePlace && (
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-600 dark:text-amber-400 flex items-center pointer-events-none" title={validation.fieldWarnings.issuePlace}>
                          <AlertCircle className="w-4.5 h-4.5" />
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Cơ quan cấp */}
                  <td className="py-3 px-4">
                    <div className="relative">
                      <input
                        type="text"
                        value={record.issuingAuthority}
                        onChange={(e) => onUpdateRecord(record.id, 'issuingAuthority', e.target.value)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all ${
                          validation.fieldWarnings.issuingAuthority
                            ? 'bg-amber-500/10 border-amber-400 dark:border-amber-500 text-amber-900 dark:text-amber-200 pr-9'
                            : 'border-transparent group-hover:border-slate-200 dark:group-hover:border-slate-800'
                        }`}
                      />
                      {validation.fieldWarnings.issuingAuthority && (
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-600 dark:text-amber-400 flex items-center pointer-events-none" title={validation.fieldWarnings.issuingAuthority}>
                          <AlertCircle className="w-4.5 h-4.5" />
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Ghi chú */}
                  <td className="py-3 px-4">
                    <input
                      type="text"
                      value={record.notes || ''}
                      onChange={(e) => onUpdateRecord(record.id, 'notes', e.target.value)}
                      placeholder="Thêm ghi chú..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-transparent bg-transparent focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all group-hover:border-slate-200 dark:group-hover:border-slate-800"
                    />
                  </td>

                  {/* Xóa */}
                  <td className="py-3 px-4 text-center">
                    <button
                      onClick={() => onDeleteRecord(record.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors"
                      title="Xóa bản ghi"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
