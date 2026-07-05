import React from 'react';
import { Eye, Trash2, Play, CheckCircle, RefreshCw, AlertTriangle } from 'lucide-react';

export interface ImageFileState {
  id: string;
  file: File;
  previewUrl: string;
  status: 'pending' | 'processing' | 'done' | 'error';
  errorMessage?: string;
  progress?: number;
}

interface PreviewGalleryProps {
  images: ImageFileState[];
  onRemove: (id: string) => void;
  onProcessAll: () => void;
  isProcessing: boolean;
}

export default function PreviewGallery({ images, onRemove, onProcessAll, isProcessing }: PreviewGalleryProps) {
  if (images.length === 0) return null;

  const hasPending = images.some(img => img.status === 'pending' || img.status === 'error');

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
            Danh sách hình ảnh ({images.length})
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Xem lại ảnh và nhấn nút để bắt đầu nhận dạng văn bản.
          </p>
        </div>

        {hasPending && (
          <button
            onClick={onProcessAll}
            disabled={isProcessing}
            className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-95 disabled:opacity-50 disabled:pointer-events-none transition-all"
          >
            {isProcessing ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            {isProcessing ? 'Đang nhận dạng...' : 'Nhận dạng thông tin'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {images.map((image) => (
          <div
            key={image.id}
            className="group relative flex flex-col bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300"
          >
            {/* Image Wrapper */}
            <div className="relative aspect-[3/2] bg-slate-200 dark:bg-slate-900 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.previewUrl}
                alt={image.file.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3">
                <a
                  href={image.previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 bg-white/20 hover:bg-white/30 text-white rounded-lg backdrop-blur-sm transition-all"
                  title="Xem ảnh lớn"
                >
                  <Eye className="w-4.5 h-4.5" />
                </a>
                <button
                  onClick={() => onRemove(image.id)}
                  disabled={image.status === 'processing'}
                  className="p-2 bg-rose-600/80 hover:bg-rose-600 text-white rounded-lg backdrop-blur-sm transition-all disabled:opacity-50"
                  title="Xóa ảnh"
                >
                  <Trash2 className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Status Badge */}
              <div className="absolute top-2 left-2">
                {image.status === 'pending' && (
                  <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100/90 text-slate-700 backdrop-blur-sm border border-slate-200">
                    Chờ nhận dạng
                  </span>
                )}
                {image.status === 'processing' && (
                  <span className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-indigo-500/95 text-white backdrop-blur-sm shadow-sm">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Đang OCR...
                  </span>
                )}
                {image.status === 'done' && (
                  <span className="flex items-center gap-0.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-500/95 text-white backdrop-blur-sm shadow-sm">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Hoàn thành
                  </span>
                )}
                {image.status === 'error' && (
                  <span className="flex items-center gap-0.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-rose-600/95 text-white backdrop-blur-sm shadow-sm">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Lỗi
                  </span>
                )}
              </div>
            </div>

            {/* Info */}
            <div className="p-3.5 flex flex-col flex-1">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 truncate" title={image.file.name}>
                {image.file.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {formatSize(image.file.size)}
              </p>
              {image.status === 'error' && image.errorMessage && (
                <p className="text-xs text-rose-500 font-semibold bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/40 p-1.5 rounded mt-2 line-clamp-2" title={image.errorMessage}>
                  {image.errorMessage}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
