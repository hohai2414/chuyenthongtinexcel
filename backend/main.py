import time
import os
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional

# Local imports
from preprocessing import load_image_bytes, preprocess_cccd_image
from ocr_engine import perform_ocr, PADDLE_AVAILABLE

app = FastAPI(
    title="Vietnamese National ID (CCCD) OCR API",
    description="FastAPI service utilizing PaddleOCR to extract data fields from CCCD images.",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify frontend domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class OcrResponse(BaseModel):
    fullName: str
    dateOfBirth: str
    gender: str
    address: str
    issueDate: str
    issuePlace: str
    issuingAuthority: str
    confidence: float
    fieldConfidences: Dict[str, float]
    warnings: List[str]

@app.get("/health")
def health_check():
    """
    Check service health and model status.
    """
    return {
        "status": "healthy",
        "paddleocr_available": PADDLE_AVAILABLE,
        "environment": {
            "max_upload_size_mb": int(os.getenv("MAX_UPLOAD_SIZE_MB", 10))
        }
    }

@app.post("/api/ocr", response_model=OcrResponse)
async def ocr_endpoint(file: UploadFile = File(...)):
    """
    Accepts a CCCD image upload, preprocesses it, runs PaddleOCR,
    and returns extracted fields in a structured JSON.
    Images are processed entirely in-memory to prevent disk leaks.
    """
    start_time = time.time()
    
    # 1. Enforce file constraints
    allowed_extensions = ['.png', '.jpg', '.jpeg', '.webp']
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Định dạng file không hỗ trợ. Chỉ nhận {', '.join(allowed_extensions)}"
        )
        
    # Enforce size limit
    max_mb = int(os.getenv("MAX_UPLOAD_SIZE_MB", 10))
    max_bytes = max_mb * 1024 * 1024
    
    # Read file content safely
    contents = await file.read()
    if len(contents) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"Kích thước file vượt quá giới hạn cho phép ({max_mb}MB)"
        )

    # Safe Logging: Do not log sensitive text, only metadata
    print(f"[OCR] Processing file '{file.filename}' (Size: {len(contents)} bytes)")

    try:
        # 2. Load image into memory (no disk write)
        image = load_image_bytes(contents)
        if image is None:
            raise HTTPException(status_code=400, detail="Không thể giải mã tệp hình ảnh.")

        # 3. Clean and preprocess image
        processed_image = preprocess_cccd_image(image)

        # 4. Perform OCR & extract structured data
        result = perform_ocr(processed_image)
        
        duration = time.time() - start_time
        # Safe Logging: print process duration, do not print extracted fields
        print(f"[OCR] Completed processing for '{file.filename}' in {duration:.2f} seconds. Confidence: {result['confidence']}")
        
        return result
        
    except Exception as e:
        print(f"[OCR] Error processing '{file.filename}': {str(e)}")
        raise HTTPException(status_code=500, detail=f"Lỗi hệ thống trong quá trình OCR: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    # Read port from env, default to 8000
    port = int(os.getenv("PORT", 8000))
    print(f"Starting FastAPI OCR server on port {port}...")
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
