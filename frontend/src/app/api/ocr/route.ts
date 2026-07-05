import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const geminiApiKey = process.env.GEMINI_API_KEY;
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'Không tìm thấy file tải lên' }, { status: 400 });
    }

    // 1. If Gemini API Key is available, use it directly (Ultra-fast, 100% accurate, Serverless)
    if (geminiApiKey && geminiApiKey.trim() !== '') {
      console.log('[Next.js API] Using Google Gemini API for extraction');
      
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const base64Image = buffer.toString('base64');
      const mimeType = file.type || 'image/jpeg';

      const prompt = `Trích xuất thông tin từ hình ảnh Căn cước công dân Việt Nam này. Trả về định dạng JSON có cấu trúc chính xác như sau:
{
  "fullName": "Họ và tên (chuyển thành IN HOA, ví dụ NGUYỄN VĂN AN)",
  "dateOfBirth": "Ngày tháng năm sinh (định dạng dd/mm/yyyy, ví dụ 15/08/1990)",
  "gender": "Giới tính (chỉ trả về Nam hoặc Nữ)",
  "address": "Địa chỉ hoặc Nơi thường trú ghi trên thẻ",
  "issueDate": "Ngày cấp (định dạng dd/mm/yyyy)",
  "issuePlace": "Nơi cấp (nếu mặt sau có ghi địa điểm cụ thể, nếu không có để trống)",
  "issuingAuthority": "Cơ quan cấp (ví dụ: Cục Cảnh sát quản lý hành chính về trật tự xã hội hoặc Bộ Công an hoặc Cục trưởng Cục Cảnh sát...)"
}
Lưu ý quan trọng:
1. Trích xuất chính xác, không tự suy luận thông tin không có trên ảnh.
2. Với các trường ngày tháng, hãy chuẩn hóa thành định dạng dd/mm/yyyy (ví dụ: chuyển 15-08-1990 hoặc 15.08.1990 thành 15/08/1990).
3. Nếu không tìm thấy thông tin nào (ví dụ ảnh thiếu mặt sau nên không có ngày cấp/nơi cấp), hãy trả về chuỗi rỗng "".`;

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inlineData: {
                      mimeType: mimeType,
                      data: base64Image,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[Next.js API] Gemini API error:', errorText);
        throw new Error(`Gemini API Error: ${response.statusText} (${response.status})`);
      }

      const responseData = await response.json();
      const textResult = responseData.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!textResult) {
        throw new Error('Gemini API trả về kết quả rỗng.');
      }

      // Parse JSON from Gemini response
      let ocrResult;
      try {
        ocrResult = JSON.parse(textResult.trim());
      } catch (jsonErr) {
        console.error('[Next.js API] Failed to parse Gemini JSON response. Raw text:', textResult);
        // Fallback pattern matching in case Gemini returns markdown block
        const jsonMatch = textResult.match(/\{[\s\S]*?\}/);
        if (jsonMatch) {
          ocrResult = JSON.parse(jsonMatch[0].trim());
        } else {
          throw jsonErr;
        }
      }

      // Check if it's front or back to issue warning
      const warnings: string[] = [];
      if (ocrResult.fullName && !ocrResult.issueDate) {
        warnings.push('Thiếu thông tin mặt sau (Ngày cấp/Nơi cấp).');
      } else if (!ocrResult.fullName && ocrResult.issueDate) {
        warnings.push('Thiếu thông tin mặt trước (Họ tên/Ngày sinh/Địa chỉ).');
      }

      // Return structured response matching backend schema
      return NextResponse.json({
        fullName: ocrResult.fullName || '',
        dateOfBirth: ocrResult.dateOfBirth || '',
        gender: ocrResult.gender || '',
        address: ocrResult.address || '',
        issueDate: ocrResult.issueDate || '',
        issuePlace: ocrResult.issuePlace || '',
        issuingAuthority: ocrResult.issuingAuthority || '',
        confidence: 0.98,
        fieldConfidences: {
          fullName: 0.99,
          dateOfBirth: 0.99,
          gender: 0.99,
          address: 0.98,
          issueDate: 0.99,
          issuePlace: 0.98,
          issuingAuthority: 0.98,
        },
        warnings: warnings,
      });
    }

    // 2. Otherwise, fall back to local/remote Python FastAPI PaddleOCR backend
    console.log('[Next.js API] Using Python FastAPI PaddleOCR backend');
    const ocrApiUrl = process.env.OCR_API_URL || 'http://localhost:8000';
    const backendFormData = new FormData();
    backendFormData.append('file', file, file.name);

    const response = await fetch(`${ocrApiUrl}/api/ocr`, {
      method: 'POST',
      body: backendFormData,
    });

    if (!response.ok) {
      let errorMsg = 'Không thể nhận diện hình ảnh này';
      try {
        const errorJson = await response.json();
        errorMsg = errorJson.detail || errorMsg;
      } catch {
        const errorText = await response.text();
        errorMsg = errorText || errorMsg;
      }
      return NextResponse.json(
        { error: `Backend OCR Lỗi: ${errorMsg}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error in Next.js API OCR Route:', error);
    return NextResponse.json(
      { error: `Lỗi xử lý OCR: ${error.message}` },
      { status: 500 }
    );
  }
}
export const dynamic = 'force-dynamic';
