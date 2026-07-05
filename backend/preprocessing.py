import cv2
import numpy as np

def load_image_bytes(image_bytes: bytes) -> np.ndarray:
    """
    Load image from raw bytes into OpenCV BGR format.
    """
    nparr = np.frombuffer(image_bytes, np.uint8)
    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    return image

def enhance_contrast(image: np.ndarray) -> np.ndarray:
    """
    Convert to Lab color space and apply CLAHE (Contrast Limited Adaptive Histogram Equalization)
    to the luminance channel. This handles uneven lighting and shadows on the ID card.
    """
    # Convert to LAB color space
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    
    # Apply CLAHE
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    cl = clahe.apply(l)
    
    # Merge and convert back to BGR
    limg = cv2.merge((cl, a, b))
    enhanced = cv2.cvtColor(limg, cv2.COLOR_LAB2BGR)
    return enhanced

def get_skew_angle(gray: np.ndarray) -> float:
    """
    Calculate the skew angle of the text blocks using minimum area bounding rectangles.
    """
    # Threshold the image
    _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    
    # Dilate text blocks to merge them into larger contours
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (30, 5))
    dilate = cv2.dilate(thresh, kernel, iterations=2)
    
    # Find contours
    contours, _ = cv2.findContours(dilate, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    
    angles = []
    for contour in contours:
        area = cv2.contourArea(contour)
        # Filter noise contours
        if area < 1000:
            continue
            
        rect = cv2.minAreaRect(contour)
        angle = rect[-1]
        
        # OpenCv minAreaRect returns angle in [-90, 0)
        # Correct the angle to map properly
        if angle < -45:
            angle = 90 + angle
        elif angle > 45:
            angle = angle - 90
            
        # We only care about slight skew (e.g., between -20 and 20 degrees)
        if -20 < angle < 20:
            angles.append(angle)
            
    if not angles:
        return 0.0
        
    # Return the median angle to ignore outliers
    return float(np.median(angles))

def rotate_image(image: np.ndarray, angle: float) -> np.ndarray:
    """
    Rotate image by a given angle in degrees around its center.
    """
    if abs(angle) < 0.5:
        return image
        
    (h, w) = image.shape[:2]
    center = (w // 2, h // 2)
    M = cv2.getRotationMatrix2D(center, angle, 1.0)
    rotated = cv2.warpAffine(image, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return rotated

def preprocess_cccd_image(image: np.ndarray) -> np.ndarray:
    """
    Run full preprocessing pipeline on the CCCD image:
    1. Grayscale conversion to check skew
    2. Fine-angle deskewing (rotation correction)
    3. CLAHE contrast enhancement
    """
    if image is None:
        return None
        
    # 1. Grayscale
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    
    # 2. Deskew (Fine alignment)
    try:
        skew_angle = get_skew_angle(gray)
        if abs(skew_angle) > 0.5:
            image = rotate_image(image, skew_angle)
    except Exception as e:
        print(f"Skipping deskew due to error: {e}")
        
    # 3. Enhance contrast
    try:
        image = enhance_contrast(image)
    except Exception as e:
        print(f"Skipping contrast enhancement due to error: {e}")
        
    return image
