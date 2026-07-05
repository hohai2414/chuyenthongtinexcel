import React, { useRef, useState } from 'react';
import { UploadCloud, ShieldAlert, Check } from 'lucide-react';

interface FileUploadProps {
  onFilesSelected: (files: FileList) => void;
  isAgreed: boolean;
  setIsAgreed: (agreed: boolean) => void;
  maxSizeMB: number;
}

export default function FileUpload({ onFilesSelected, isAgreed, setIsAgreed, maxSizeMB }: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const validateAndSelect = (files: FileList) => {
    setErrorMessage(null);
    const invalidFiles: string[] = [];
    const tooLargeFiles: string[] = [];
    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!allowedTypes.includes(file.type)) {
        invalidFiles.push(file.name);
      }
      if (file.size > maxSizeMB * 1024 * 1024) {
        tooLargeFiles.push(file.name);
      }
    }

    if (invalidFiles.length > 0) {
      setErrorMessage(`Định dạng không được hỗ trợ (chỉ nhận PNG, JPG, JPEG, WEBP): ${invalidFiles.join(', ')}`);
      return;
    }

    if (tooLargeFiles.length > 0) {
      setErrorMessage(`Kích thước file vượt quá giới hạn ${maxSizeMB}MB: ${tooLargeFiles.join(', ')}`);
      return;
    }

    onFilesSelected(files);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (!isAgreed) {
      setErrorMessage("Vui lòng đọc và tích chọn cam kết sử dụng hợp pháp ở bên dưới trước khi tải ảnh lên.");
      return;
    }

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSelect(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      validateAndSelect(e.target.files);
    }
  };

  const onButtonClick = () => {
    if (!isAgreed) {
      setErrorMessage("Vui lòng đọc và tích chọn cam kết sử dụng hợp pháp ở bên dưới trước khi tải ảnh lên.");
      return;
    }
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Privacy Alert */}
      <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl text-amber-800 dark:text-amber-300">
        <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-semibold">Cảnh báo bảo mật & quyền riêng tư:</p>
          <p className="mt-0.5 opacity-90">
            Chỉ xử lý hình ảnh Căn cước công dân khi có sự đồng ý rõ ràng của chủ thể dữ liệu.
            Hệ thống xử lý trực tiếp trong phiên làm việc, không lưu trữ ảnh hoặc thông tin cá nhân vĩnh viễn trên máy chủ.
          </p>
        </div>
      </div>

      {/* Drag & Drop Area */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
        className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 min-h-[220px] ${
          dragActive
            ? 'border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/10 shadow-inner'
            : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-900/40'
        } ${!isAgreed ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          multiple
          accept=".png,.jpg,.jpeg,.webp"
          onChange={handleChange}
          disabled={!isAgreed}
        />

        <div className="p-4 bg-indigo-50 dark:bg-indigo-950/40 rounded-full text-indigo-600 dark:text-indigo-400 mb-4 group-hover:scale-110 transition-transform duration-200">
          <UploadCloud className="w-10 h-10" />
        </div>

        <p className="font-semibold text-slate-700 dark:text-slate-200 text-lg">
          Kéo thả hoặc click để tải lên ảnh CCCD
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
          Hỗ trợ nhiều file cùng lúc • Định dạng PNG, JPG, JPEG, WEBP (Tối đa {maxSizeMB}MB)
        </p>

        {dragActive && (
          <div className="absolute inset-0 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-2xl pointer-events-none" />
        )}
      </div>

      {errorMessage && (
        <p className="text-sm text-rose-600 dark:text-rose-400 font-medium bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-950/40 p-3 rounded-lg">
          {errorMessage}
        </p>
      )}

      {/* Consent Checkbox */}
      <label className="flex items-start gap-3 cursor-pointer select-none group mt-1">
        <div className="relative flex items-center justify-center mt-0.5">
          <input
            type="checkbox"
            checked={isAgreed}
            onChange={(e) => {
              setIsAgreed(e.target.checked);
              if (e.target.checked) setErrorMessage(null);
            }}
            className="sr-only"
          />
          <div className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${
            isAgreed
              ? 'bg-indigo-600 border-indigo-600 text-white'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 group-hover:border-indigo-400'
          }`}>
            {isAgreed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
          </div>
        </div>
        <span className="text-sm text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-slate-100 transition-colors font-medium">
          Tôi cam kết có quyền sử dụng hình ảnh giấy tờ này và chỉ dùng cho mục đích hợp pháp.
        </span>
      </label>
    </div>
  );
}
