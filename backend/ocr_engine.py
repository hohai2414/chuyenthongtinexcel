import re
import numpy as np
import cv2

PADDLE_AVAILABLE = False
try:
    from paddleocr import PaddleOCR
    PADDLE_AVAILABLE = True
except ImportError:
    print("Warning: PaddleOCR is not installed or could not be imported. Running backend in fallback/mock mode.")

_ocr_client = None

def get_ocr_client():
    global _ocr_client
    if not PADDLE_AVAILABLE:
        return None
    if _ocr_client is None:
        try:
            # lang='vi' works best for Vietnamese text
            _ocr_client = PaddleOCR(use_angle_cls=True, lang='vi')
        except Exception as e:
            print(f"Failed to initialize PaddleOCR: {e}")
            _ocr_client = None
    return _ocr_client

def clean_text(text: str) -> str:
    """
    Remove leading/trailing characters, extra spaces, and common OCR noise symbols.
    """
    if not text:
        return ""
    text = text.strip()
    # Remove characters like |, :, ;, _, ., , at start or end
    text = re.sub(r'^[|:;_\.,\-\s]+', '', text)
    text = re.sub(r'[|:;_\.,\-\s]+$', '', text)
    return text.strip()

def extract_dates(text: str) -> list:
    """
    Find dates in formats dd/mm/yyyy, dd-mm-yyyy, dd.mm.yyyy.
    """
    pattern = r'\b\d{2}[/\-.]\d{2}[/\-.]\d{4}\b'
    return re.findall(pattern, text)

def parse_ocr_results(ocr_result) -> dict:
    """
    Analyze OCR lines and bounding boxes to extract fields using rules & heuristics.
    """
    # Flatten OCR output (PaddleOCR returns a list of results per image)
    if not ocr_result or not ocr_result[0]:
        return create_empty_response("Ảnh quá mờ hoặc không nhận dạng được chữ nào.")

    boxes_and_texts = ocr_result[0]
    
    # Structure of each element: [ [ [x0,y0], [x1,y1], [x2,y2], [x3,y3] ], (text_content, confidence) ]
    # Sort boxes primarily by y-coordinate (lines) and secondarily by x-coordinate (words in line)
    elements = []
    for item in boxes_and_texts:
        box = item[0]
        text, conf = item[1]
        
        # Calculate bounding box center and height
        xs = [pt[0] for pt in box]
        ys = [pt[1] for pt in box]
        cx = sum(xs) / 4
        cy = sum(ys) / 4
        h = max(ys) - min(ys)
        
        elements.append({
            'box': box,
            'text': text,
            'confidence': float(conf),
            'cx': cx,
            'cy': cy,
            'h': h
        })

    # Group elements into lines based on cy closeness (threshold relative to average element height)
    if not elements:
        return create_empty_response("Không tìm thấy ký tự văn bản trong ảnh.")
        
    avg_h = sum(el['h'] for el in elements) / len(elements)
    y_threshold = avg_h * 0.6  # group if center Y is within 60% of average height

    elements.sort(key=lambda x: x['cy'])
    lines = []
    current_line = []
    
    for el in elements:
        if not current_line:
            current_line.append(el)
        else:
            # Check if this element fits on the current line
            if abs(el['cy'] - current_line[0]['cy']) < y_threshold:
                current_line.append(el)
            else:
                # Sort current line horizontally and save it
                current_line.sort(key=lambda x: x['cx'])
                lines.append(current_line)
                current_line = [el]
                
    if current_line:
        current_line.sort(key=lambda x: x['cx'])
        lines.append(current_line)

    # Convert grouped elements to strings
    line_texts = []
    line_confidences = []
    for line in lines:
        text_str = " ".join(el['text'] for el in line)
        avg_conf = sum(el['confidence'] for el in line) / len(line)
        line_texts.append(text_str)
        line_confidences.append(avg_conf)

    # Initialize extracted fields
    fullName = ""
    dateOfBirth = ""
    gender = ""
    address = ""
    issueDate = ""
    issuePlace = ""
    issuingAuthority = ""
    
    field_confidences = {
        "fullName": 1.0,
        "dateOfBirth": 1.0,
        "gender": 1.0,
        "address": 1.0,
        "issueDate": 1.0,
        "issuePlace": 1.0,
        "issuingAuthority": 1.0
    }
    
    warnings = []

    # Detect Front vs Back
    is_front = False
    is_back = False
    
    full_text_blob = " ".join(line_texts).lower()
    
    if any(k in full_text_blob for k in ["căn cước công dân", "citizen", "identity", "họ và tên", "ngày sinh"]):
        is_front = True
    if any(k in full_text_blob for k in ["đặc điểm nhân dạng", "ngày cấp", "cục trưởng", "vân tay"]):
        is_back = True

    # If it's front side (or unknown but front-like)
    for i, line_text in enumerate(line_texts):
        line_lower = line_text.lower()
        
        # 1. Full Name Search
        if not fullName:
            if "họ và tên" in line_lower or "full name" in line_lower:
                # Often the name is on the next line or appended after a colon
                match = re.search(r'(?:họ và tên|full name)\s*[.:\-/]*\s*(.+)', line_text, re.IGNORECASE)
                if match and len(clean_text(match.group(1))) > 3:
                    fullName = clean_text(match.group(1)).upper()
                    field_confidences["fullName"] = line_confidences[i]
                elif i + 1 < len(line_texts):
                    # Pick next line, verify it is capitalized
                    next_line = clean_text(line_texts[i+1])
                    if len(next_line) > 3 and next_line == next_line.upper():
                        fullName = next_line
                        field_confidences["fullName"] = line_confidences[i+1]

        # 2. Date of Birth Search
        if not dateOfBirth:
            if "ngày sinh" in line_lower or "date of birth" in line_lower or "ngày, tháng, năm sinh" in line_lower:
                dates = extract_dates(line_text)
                if dates:
                    dateOfBirth = dates[0]
                    field_confidences["dateOfBirth"] = line_confidences[i]
                elif i + 1 < len(line_texts):
                    dates_next = extract_dates(line_texts[i+1])
                    if dates_next:
                        dateOfBirth = dates_next[0]
                        field_confidences["dateOfBirth"] = line_confidences[i+1]

        # 3. Gender Search
        if not gender:
            if "giới tính" in line_lower or "sex" in line_lower or "gender" in line_lower:
                for word in line_text.split():
                    cleaned_word = clean_text(word).lower()
                    if cleaned_word in ["nam", "nữ", "male", "female"]:
                        gender = "Nam" if cleaned_word in ["nam", "male"] else "Nữ"
                        field_confidences["gender"] = line_confidences[i]
                        break
                if not gender and i + 1 < len(line_texts):
                    next_line_words = line_texts[i+1].split()
                    for word in next_line_words:
                        cleaned_word = clean_text(word).lower()
                        if cleaned_word in ["nam", "nữ", "male", "female"]:
                            gender = "Nam" if cleaned_word in ["nam", "male"] else "Nữ"
                            field_confidences["gender"] = line_confidences[i+1]
                            break

        # 4. Address Search
        if "nơi thường trú" in line_lower or "place of residence" in line_lower or "nơi đkhk" in line_lower:
            match = re.search(r'(?:nơi thường trú|place of residence|nơi đkhk thường trú)\s*[.:\-/]*\s*(.+)', line_text, re.IGNORECASE)
            addr_parts = []
            if match and len(clean_text(match.group(1))) > 3:
                addr_parts.append(clean_text(match.group(1)))
                field_confidences["address"] = line_confidences[i]
            
            # Address often spans the next 1 or 2 lines. Collect lines that don't start with other fields
            j = i + 1
            while j < len(line_texts):
                next_line = line_texts[j]
                next_lower = next_line.lower()
                # Stop if we hit standard fields
                if any(k in next_lower for k in ["ngày sinh", "giới tính", "quốc tịch", "ngày hết hạn", "đặc điểm nhân dạng", "ngày cấp", "nơi thường trú"]):
                    break
                # Only append if not completely empty
                cleaned_next = clean_text(next_line)
                if len(cleaned_next) > 3:
                    addr_parts.append(cleaned_next)
                    # Average confidence
                    field_confidences["address"] = (field_confidences["address"] + line_confidences[j]) / 2
                j += 1
            address = ", ".join(addr_parts)

    # Back side parsing (Issue Date, Authority)
    if is_back or not is_front:
        for i, line_text in enumerate(line_texts):
            line_lower = line_text.lower()
            
            # 5. Issue Date Search
            if not issueDate:
                if "ngày cấp" in line_lower or "date of issue" in line_lower or "ngày, tháng, năm" in line_lower:
                    dates = extract_dates(line_text)
                    if dates:
                        issueDate = dates[0]
                        field_confidences["issueDate"] = line_confidences[i]
                    elif i + 1 < len(line_texts):
                        dates_next = extract_dates(line_texts[i+1])
                        if dates_next:
                            issueDate = dates_next[0]
                            field_confidences["issueDate"] = line_confidences[i+1]
                # Look for Vietnamese "ngày ... tháng ... năm ..." pattern
                elif "ngày" in line_lower and "tháng" in line_lower and "năm" in line_lower:
                    match = re.search(r'ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})', line_lower)
                    if match:
                        d, m, y = match.groups()
                        issueDate = f"{d.zfill(2)}/{m.zfill(2)}/{y}"
                        field_confidences["issueDate"] = line_confidences[i]

            # 6 & 7. Issuing Authority & Place Search
            # Look for "cục trưởng cục cảnh sát quản lý hành chính về trật tự xã hội"
            if "cục trưởng" in line_lower or "cục cảnh sát" in line_lower or "bộ công an" in line_lower:
                # Merge current line and subsequent lines as issuing authority
                authority_parts = [clean_text(line_text)]
                field_confidences["issuingAuthority"] = line_confidences[i]
                
                j = i + 1
                while j < min(i + 4, len(line_texts)):
                    cleaned_next = clean_text(line_texts[j])
                    if len(cleaned_next) > 3 and not any(k in cleaned_next.lower() for k in ["ngày", "tháng", "năm", "vân tay"]):
                        authority_parts.append(cleaned_next)
                    j += 1
                issuingAuthority = " ".join(authority_parts)
                # Standardize common formats
                if "cục cảnh sát quản lý" in issuingAuthority.lower() or "cục trưởng cục cảnh sát" in issuingAuthority.lower():
                    issuePlace = "Cục Cảnh sát quản lý hành chính về trật tự xã hội"
                    issuingAuthority = "Bộ Công an"
                    field_confidences["issuePlace"] = 0.95
                    field_confidences["issuingAuthority"] = 0.95

    # Fallbacks and warnings
    if is_front and not is_back:
        warnings.append("Thiếu hình ảnh mặt sau (Không tìm thấy thông tin Ngày cấp/Nơi cấp).")
        issuePlace = ""
        issuingAuthority = ""
    elif is_back and not is_front:
        warnings.append("Thiếu hình ảnh mặt trước (Không tìm thấy thông tin Họ tên/Ngày sinh/Địa chỉ).")
    elif not is_front and not is_back:
        warnings.append("Không nhận dạng rõ mặt trước hay mặt sau của CCCD.")

    # Calculate overall confidence
    total_conf = sum(el['confidence'] for el in elements) / len(elements) if elements else 0.0

    return {
        "fullName": fullName,
        "dateOfBirth": dateOfBirth,
        "gender": gender,
        "address": address,
        "issueDate": issueDate,
        "issuePlace": issuePlace,
        "issuingAuthority": issuingAuthority,
        "confidence": float(round(total_conf, 2)),
        "fieldConfidences": {k: float(round(v, 2)) for k, v in field_confidences.items()},
        "warnings": warnings
    }

def create_empty_response(error_warning: str) -> dict:
    return {
        "fullName": "",
        "dateOfBirth": "",
        "gender": "",
        "address": "",
        "issueDate": "",
        "issuePlace": "",
        "issuingAuthority": "",
        "confidence": 0.0,
        "fieldConfidences": {
            "fullName": 0.0,
            "dateOfBirth": 0.0,
            "gender": 0.0,
            "address": 0.0,
            "issueDate": 0.0,
            "issuePlace": 0.0,
            "issuingAuthority": 0.0
        },
        "warnings": [error_warning]
    }

def check_image_orientation(image: np.ndarray, client) -> np.ndarray:
    try:
        # Run detector only (rec=False, cls=False) to get bounding boxes quickly
        det_results = client.ocr(image, rec=False, cls=False)
        if not det_results or not det_results[0]:
            return image
            
        boxes = det_results[0]
        vertical_count = 0
        horizontal_count = 0
        
        for box in boxes:
            if not isinstance(box, list) or len(box) < 4:
                continue
            xs = [pt[0] for pt in box]
            ys = [pt[1] for pt in box]
            
            w = max(xs) - min(xs)
            h = max(ys) - min(ys)
            
            if w > 0 and h > 0:
                # If box height is greater than width, it represents vertical text
                if h > w * 1.2:
                    vertical_count += 1
                elif w > h * 1.2:
                    horizontal_count += 1
                    
        print(f"[OCR Orientation] Detected {vertical_count} vertical and {horizontal_count} horizontal text boxes.")
        
        # If the majority of text boxes are vertical, the card image is rotated 90 degrees.
        if vertical_count > horizontal_count:
            print("[OCR Orientation] Image is rotated. Rotating 90 degrees clockwise to upright landscape...")
            # We rotate 90 degrees clockwise
            rotated_image = cv2.rotate(image, cv2.ROTATE_90_CLOCKWISE)
            return rotated_image
            
    except Exception as e:
        print(f"[OCR Orientation] Warning: Failed to check orientation: {e}")
        
    return image

def perform_ocr(image: np.ndarray) -> dict:
    """
    Run PaddleOCR on the preprocessed image.
    """
    client = get_ocr_client()
    if client is None:
        return create_empty_response("Dịch vụ PaddleOCR chưa được cài đặt hoặc gặp lỗi khởi động.")
        
    try:
        # Auto-detect rotation and orient the image upright
        image = check_image_orientation(image, client)
        
        # Chạy OCR
        result = client.ocr(image)
        return parse_ocr_results(result)
    except Exception as e:
        print(f"Error during OCR execution: {e}")
        return create_empty_response(f"Lỗi khi chạy PaddleOCR: {str(e)}")
