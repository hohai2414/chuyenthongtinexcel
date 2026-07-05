'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, Cpu, Database, AlertCircle, FileSpreadsheet, Trash2, Info } from 'lucide-react';
import FileUpload from '../components/FileUpload';
import PreviewGallery, { ImageFileState } from '../components/PreviewGallery';
import EditTable from '../components/EditTable';
import DashboardStats from '../components/DashboardStats';
import { CccdRecord, computeStats } from '../lib/validation';
import { exportToExcel } from '../lib/excel';

export default function Home() {
  const [images, setImages] = useState<ImageFileState[]>([]);
  const [records, setRecords] = useState<CccdRecord[]>([]);
  const [isAgreed, setIsAgreed] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [useMockFallback, setUseMockFallback] = useState(false);

  // Read environment variable or default to 10MB
  const maxUploadSizeMB = 10;

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      images.forEach(img => URL.revokeObjectURL(img.previewUrl));
    };
  }, [images]);

  // Handle file selections
  const handleFilesSelected = (files: FileList) => {
    const newImageStates: ImageFileState[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      newImageStates.push({
        id,
        file,
        previewUrl: URL.createObjectURL(file),
        status: 'pending',
      });
    }
    setImages(prev => [...prev, ...newImageStates]);
  };

  // Remove image from list
  const handleRemoveImage = (id: string) => {
    setImages(prev => {
      const target = prev.find(img => img.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter(img => img.id !== id);
    });
    // Also remove any corresponding OCR record
    setRecords(prev => prev.filter(rec => rec.id !== id));
  };

  // Run OCR on an image
  const processImageOcr = async (imgState: ImageFileState): Promise<CccdRecord | null> => {
    try {
      // 1. If mock mode is enabled, return fake CCCD data
      if (useMockFallback) {
        await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate OCR lag
        return createMockRecord(imgState.id, imgState.file.name);
      }

      // 2. Prepare FormData
      const formData = new FormData();
      formData.append('file', imgState.file);

      // 3. Post to our Next.js API proxy route
      const response = await fetch('/api/ocr', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Lỗi nhận dạng ảnh');
      }

      const ocrResult = await response.json();

      // Return processed record mapped to our interface
      return {
        id: imgState.id,
        fileName: imgState.file.name,
        fullName: ocrResult.fullName || '',
        dateOfBirth: ocrResult.dateOfBirth || '',
        gender: ocrResult.gender || '',
        address: ocrResult.address || '',
        issueDate: ocrResult.issueDate || '',
        issuePlace: ocrResult.issuePlace || '',
        issuingAuthority: ocrResult.issuingAuthority || '',
        confidence: ocrResult.confidence ?? 1.0,
        fieldConfidences: ocrResult.fieldConfidences || {},
        warnings: ocrResult.warnings || [],
        notes: '',
      };
    } catch (err: any) {
      console.error(`OCR failed for ${imgState.file.name}:`, err);
      throw err;
    }
  };

  // Batch process all pending images sequentially
  const handleProcessAll = async () => {
    if (images.length === 0 || isProcessing) return;

    setIsProcessing(true);

    // Filter images that are pending or errored
    const targetImages = images.filter(img => img.status === 'pending' || img.status === 'error');

    for (const targetImg of targetImages) {
      // Mark as processing
      setImages(prev =>
        prev.map(img => (img.id === targetImg.id ? { ...img, status: 'processing', errorMessage: undefined } : img))
      );

      try {
        const record = await processImageOcr(targetImg);
        if (record) {
          // Success: update image status and append record
          setImages(prev =>
            prev.map(img => (img.id === targetImg.id ? { ...img, status: 'done' } : img))
          );
          setRecords(prev => {
            // Remove existing record for this image if it exists, then append
            const filtered = prev.filter(r => r.id !== targetImg.id);
            return [...filtered, record];
          });
        }
      } catch (err: any) {
        // Failed: update image status to error
        setImages(prev =>
          prev.map(img => (img.id === targetImg.id ? { ...img, status: 'error', errorMessage: err.message } : img))
        );
      }
    }

    setIsProcessing(false);
  };

  // Update field of a record directly in spreadsheet
  const handleUpdateRecord = (id: string, field: keyof CccdRecord, value: any) => {
    setRecords(prev =>
      prev.map(rec => (rec.id === id ? { ...rec, [field]: value } : rec))
    );
  };

  // Delete a record row from table
  const handleDeleteRecord = (id: string) => {
    setRecords(prev => prev.filter(rec => rec.id !== id));
    // Reset corresponding image state status back to pending so they can retry
    setImages(prev =>
      prev.map(img => (img.id === id ? { ...img, status: 'pending', errorMessage: undefined } : img))
    );
  };

  // Add empty manually input row
  const handleAddEmptyRow = () => {
    const id = `manual-${Date.now()}`;
    const newRecord: CccdRecord = {
      id,
      fileName: 'Nhập thủ công',
      fullName: '',
      dateOfBirth: '',
      gender: '',
      address: '',
      issueDate: '',
      issuePlace: '',
      issuingAuthority: '',
      confidence: 1.0,
      notes: 'Thêm thủ công',
    };
    setRecords(prev => [...prev, newRecord]);
  };

  // Clean all session data
  const handleClearAll = () => {
    if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ dữ liệu trong phiên làm việc hiện tại không?')) {
      images.forEach(img => URL.revokeObjectURL(img.previewUrl));
      setImages([]);
      setRecords([]);
    }
  };

  // Generate Mock Data for Testing
  const handleLoadDemoData = () => {
    const ids = [`demo-1`, `demo-2`, `demo-3`];
    
    // Add sample image states
    const demoImages: ImageFileState[] = [
      {
        id: ids[0],
        file: new File([], 'cccd_nguyen_van_a.jpg'),
        previewUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=200&auto=format&fit=crop',
        status: 'done',
      },
      {
        id: ids[1],
        file: new File([], 'cccd_tran_thi_b.jpg'),
        previewUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop',
        status: 'done',
      },
      {
        id: ids[2],
        file: new File([], 'cccd_mo_nhoe.jpg'),
        previewUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=200&auto=format&fit=crop',
        status: 'error',
        errorMessage: 'Ảnh quá mờ, không thể nhận dạng được dòng chữ trên thẻ.',
      }
    ];

    const demoRecords: CccdRecord[] = [
      {
        id: ids[0],
        fileName: 'cccd_nguyen_van_a.jpg',
        fullName: 'NGUYỄN VĂN AN',
        dateOfBirth: '20/05/1995',
        gender: 'Nam',
        address: '15 Tạ Hiện, Phường Hàng Buồm, Quận Hoàn Kiếm, Thành phố Hà Nội',
        issueDate: '12/03/2021',
        issuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
        issuingAuthority: 'Bộ Công an',
        confidence: 0.94,
        fieldConfidences: {
          fullName: 0.98,
          dateOfBirth: 0.99,
          gender: 0.97,
          address: 0.92,
          issueDate: 0.95,
          issuePlace: 0.91,
          issuingAuthority: 0.96
        },
        notes: 'Nhận dạng demo hoàn tất',
      },
      {
        id: ids[1],
        fileName: 'cccd_tran_thi_b.jpg',
        fullName: 'TRẦN THỊ BÌNH',
        dateOfBirth: '05-12-1988', // Intentional bad date format to trigger warning
        gender: 'Nữ',
        address: '220/12 Lê Văn Sỹ, Phường 14, Quận 3, Thành phố Hồ Chí Minh',
        issueDate: '30/11/2022',
        issuePlace: 'Cục Cảnh sát QLHC về TTXH',
        issuingAuthority: 'Bộ Công an',
        confidence: 0.76, // Low confidence to trigger yellow warning cell
        fieldConfidences: {
          fullName: 0.85,
          dateOfBirth: 0.45, // Bad confidence
          gender: 0.90,
          address: 0.72, // Bad confidence
          issueDate: 0.80,
          issuePlace: 0.65, // Bad confidence
          issuingAuthority: 0.78
        },
        notes: 'Phát hiện trường tin cậy thấp cần đối soát',
      }
    ];

    setImages(demoImages);
    setRecords(demoRecords);
    setIsAgreed(true);
  };

  // Helper to generate a mockup record
  const createMockRecord = (id: string, name: string): CccdRecord => {
    const firstNames = ['Minh', 'Thành', 'Hải', 'Hương', 'Lan', 'Quân', 'Phương', 'Tùng'];
    const middleNames = ['Văn', 'Thị', 'Hoàng', 'Thanh', 'Đức', 'Khánh', 'Minh'];
    const lastNames = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Huỳnh', 'Phan', 'Vũ', 'Đặng'];
    
    const randomSelect = (arr: any[]) => arr[Math.floor(Math.random() * arr.length)];
    const fullName = `${randomSelect(lastNames)} ${randomSelect(middleNames)} ${randomSelect(firstNames)}`.toUpperCase();
    
    const birthYear = Math.floor(Math.random() * (2005 - 1960 + 1)) + 1960;
    const birthMonth = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
    const birthDay = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
    const dateOfBirth = `${birthDay}/${birthMonth}/${birthYear}`;

    const gender = Math.random() > 0.5 ? 'Nam' : 'Nữ';
    
    const street = Math.floor(Math.random() * 500) + 1;
    const cities = ['Thành phố Hà Nội', 'Thành phố Hồ Chí Minh', 'Thành phố Đà Nẵng', 'Tỉnh Bình Dương', 'Tỉnh Đồng Nai'];
    const districts = ['Quận 1', 'Quận Cầu Giấy', 'Quận Hải Châu', 'Thành phố Thủ Dầu Một', 'Thành phố Biên Hòa'];
    const wards = ['Phường Bến Nghé', 'Phường Dịch Vọng', 'Phường Thạch Thang', 'Phường Phú Cường', 'Phường Quyết Thắng'];
    
    const address = `${street} Đường Lê Lợi, ${randomSelect(wards)}, ${randomSelect(districts)}, ${randomSelect(cities)}`;
    
    const issueYear = Math.floor(Math.random() * (2025 - 2016 + 1)) + 2016;
    const issueMonth = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
    const issueDay = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
    const issueDate = `${issueDay}/${issueMonth}/${issueYear}`;

    const confidence = parseFloat((0.7 + Math.random() * 0.28).toFixed(2));
    
    return {
      id,
      fileName: name,
      fullName,
      dateOfBirth,
      gender,
      address,
      issueDate,
      issuePlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội',
      issuingAuthority: 'Bộ Công an',
      confidence,
      fieldConfidences: {
        fullName: parseFloat((0.85 + Math.random() * 0.14).toFixed(2)),
        dateOfBirth: parseFloat((0.85 + Math.random() * 0.14).toFixed(2)),
        gender: parseFloat((0.90 + Math.random() * 0.09).toFixed(2)),
        address: parseFloat((0.65 + Math.random() * 0.33).toFixed(2)),
        issueDate: parseFloat((0.85 + Math.random() * 0.14).toFixed(2)),
        issuePlace: parseFloat((0.80 + Math.random() * 0.19).toFixed(2)),
        issuingAuthority: parseFloat((0.85 + Math.random() * 0.14).toFixed(2))
      },
      notes: 'Mô phỏng qua OCR Mock',
    };
  };

  const handleExportExcel = () => {
    if (records.length === 0) return;
    exportToExcel(records);
  };

  const triggerHiddenFileInput = () => {
    const uploadInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    uploadInput?.click();
  };

  // Compute live stats for the stats cards
  const currentStats = computeStats(records);

  return (
    <main className="flex-1 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-4 md:p-8 transition-colors duration-300">
      <div className="max-w-7xl mx-auto flex flex-col gap-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-600/20">
              <Cpu className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-800 dark:from-white dark:via-indigo-200 dark:to-indigo-400 bg-clip-text text-transparent">
                Chuyển dữ liệu CCCD từ hình ảnh sang Excel
              </h1>
              <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium flex items-center gap-1.5 text-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                Hệ thống nhận dạng chữ viết AI tự động (PaddleOCR) & Trích xuất Dữ liệu Hành chính
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleLoadDemoData}
              className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 font-semibold rounded-xl text-sm transition-all"
            >
              <Database className="w-4 h-4" />
              Nạp dữ liệu mẫu
            </button>
            
            {records.length > 0 && (
              <button
                onClick={handleClearAll}
                className="flex items-center gap-1.5 px-4 py-2 border border-rose-200 dark:border-rose-950 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 font-semibold rounded-xl text-sm transition-all"
              >
                <Trash2 className="w-4 h-4" />
                Làm mới phiên
              </button>
            )}
          </div>
        </header>

        {/* Info Banner on Backend Mode */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-indigo-50/50 dark:bg-indigo-950/15 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl text-xs font-semibold text-indigo-700 dark:text-indigo-300">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-indigo-500 flex-shrink-0" />
            <span>
              Chế độ hoạt động: {useMockFallback ? 'Mô phỏng (Mock OCR)' : 'Kết nối API trực tiếp (FastAPI Backend)'}
            </span>
          </div>
          <button
            onClick={() => setUseMockFallback(!useMockFallback)}
            className="px-3 py-1 bg-indigo-100 dark:bg-indigo-900/40 hover:bg-indigo-200 dark:hover:bg-indigo-900/60 rounded-lg transition-colors border border-indigo-200/40"
          >
            Chuyển sang chế độ {useMockFallback ? 'FastAPI Real API' : 'Mô phỏng (Không cần Backend)'}
          </button>
        </div>

        {/* Dashboard Stats */}
        {records.length > 0 && <DashboardStats stats={currentStats} />}

        {/* File Upload component */}
        <div className="grid grid-cols-1 gap-8">
          <FileUpload
            onFilesSelected={handleFilesSelected}
            isAgreed={isAgreed}
            setIsAgreed={setIsAgreed}
            maxSizeMB={maxUploadSizeMB}
          />
        </div>

        {/* Image Preview Gallery */}
        <PreviewGallery
          images={images}
          onRemove={handleRemoveImage}
          onProcessAll={handleProcessAll}
          isProcessing={isProcessing}
        />

        {/* Editable Spreadsheet Table */}
        <EditTable
          records={records}
          onUpdateRecord={handleUpdateRecord}
          onDeleteRecord={handleDeleteRecord}
          onAddRow={handleAddEmptyRow}
          onExport={handleExportExcel}
          triggerUpload={triggerHiddenFileInput}
        />
        
      </div>
    </main>
  );
}
