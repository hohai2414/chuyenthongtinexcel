import sys
import os
import cv2
import numpy as np

# Add parent dir to path for easy running
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from preprocessing import preprocess_cccd_image
from ocr_engine import perform_ocr, PADDLE_AVAILABLE

def test_local_ocr(image_path: str):
    print(f"=== Checking PaddleOCR Availability ===")
    print(f"PaddleOCR Installed: {PADDLE_AVAILABLE}")
    
    if not PADDLE_AVAILABLE:
        print("Error: PaddleOCR is not installed. Please install requirements first.")
        return

    if not os.path.exists(image_path):
        print(f"Error: Image file not found at: {image_path}")
        return

    print(f"\n=== Loading Image: {image_path} ===")
    img = cv2.imread(image_path)
    if img is None:
        print("Error: Could not decode image.")
        return
        
    print(f"Image Resolution: {img.shape[1]}x{img.shape[0]} (WxH)")
    
    print("\n=== Running Preprocessing Pipeline ===")
    processed = preprocess_cccd_image(img)
    print("Preprocessing completed.")
    
    print("\n=== Executing PaddleOCR ===")
    import time
    start = time.time()
    result = perform_ocr(processed)
    duration = time.time() - start
    
    print(f"OCR finished in {duration:.2f} seconds.")
    print("\n=== Extracted Results (JSON) ===")
    import json
    print(json.dumps(result, indent=2, ensure_ascii=False))

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python test_backend.py <path_to_image>")
        print("\nChecking environment...")
        print(f"PaddleOCR available: {PADDLE_AVAILABLE}")
        if PADDLE_AVAILABLE:
            print("Models will be initialized on first run.")
    else:
        test_local_ocr(sys.argv[1])
