# Ứng Dụng Chuyển Đổi Dữ Liệu CCCD Từ Hình Ảnh Sang Excel

Ứng dụng web hoàn chỉnh hỗ trợ tải lên một hoặc nhiều hình ảnh Căn cước công dân Việt Nam (CCCD), tự động nhận dạng văn bản (OCR) bằng mô hình AI PaddleOCR, trích xuất dữ liệu hành chính vào bảng có thể chỉnh sửa trực tiếp, kiểm duyệt và xuất tệp Excel (.xlsx).

## 🌟 Tính Năng Nổi Bật

- **Tải lên & Xem trước hàng loạt**: Hỗ trợ kéo-thả nhiều file hình ảnh (PNG, JPG, JPEG, WEBP).
- **Nhận dạng tự động bằng AI**:
  - Tự động xoay thẳng ảnh bị nghiêng (deskew) và cải thiện độ tương phản (CLAHE) bằng OpenCV.
  - Sử dụng mô hình **PaddleOCR** tối ưu hóa cho tiếng Việt.
- **Quy tắc trích xuất nâng cao**: Sử dụng biểu thức chính quy (Regex) và luật vị trí để phân tích chính xác:
  1. Họ và tên (in hoa tự động)
  2. Ngày tháng năm sinh (chuẩn hóa `dd/mm/yyyy`)
  3. Giới tính (Nam/Nữ)
  4. Địa chỉ / Nơi thường trú (xử lý địa chỉ nhiều dòng)
  5. Ngày cấp
  6. Nơi cấp
  7. Cơ quan cấp
- **Bảng biên tập trực quan**:
  - Hiển thị kết quả trong bảng spreadsheet-like, cho phép sửa lỗi gõ sai trực tiếp trước khi xuất.
  - Các ô có độ tin cậy thấp (< 80%) hoặc sai định dạng ngày sinh sẽ tự động bôi màu vàng cảnh báo.
- **Bảo mật tối đa**:
  - Không ghi dữ liệu nhạy cảm vào nhật ký hệ thống (log).
  - File ảnh được xử lý hoàn toàn trong bộ nhớ (In-memory BGR) và tự hủy sau khi kết thúc phiên OCR, không lưu trữ vĩnh viễn trên ổ cứng.
  - Tích hợp điều khoản cam kết sử dụng hợp pháp và quyền đồng ý dữ liệu từ chủ thể.
- **Xuất tệp Excel chuyên nghiệp**: Xuất ra tệp `.xlsx` có tên định dạng `Du_lieu_CCCD_OCR_yyyyMMdd_HHmm.xlsx` dựa trên dữ liệu người dùng đã chỉnh sửa.

---

## 🛠 Kiến Trúc Hệ Thống

Để tối ưu hóa hiệu suất và khắc phục giới hạn dung lượng/thời gian chạy của Vercel Serverless (PaddleOCR nặng khoảng 300MB và cần chạy Python), ứng dụng được thiết kế phân tách:
1. **Frontend**: Next.js (App Router, TypeScript, Tailwind CSS) - Xử lý tải ảnh, hiển thị UI, bảng chỉnh sửa và xuất file Excel trên trình duyệt.
2. **Backend**: Python FastAPI - Chạy tiền xử lý ảnh bằng OpenCV và nhận dạng văn bản bằng PaddleOCR.

---

## 💻 Hướng Dẫn Cài Đặt và Chạy Local

### 1. Cài đặt Backend (FastAPI OCR)

**Yêu cầu**: Đã cài đặt Python 3.10+ và [uv](https://github.com/astral-sh/uv) (Trình quản lý package Python siêu nhanh).

1. Di chuyển vào thư mục backend:
   ```bash
   cd backend
   ```
2. Khởi chạy server API tự động bằng `uv` (tự động tải Python và các thư viện cần thiết trong file `requirements.txt`):
   ```bash
   uv run uvicorn main:app --host 0.0.0.0 --port 8000 --reload
   ```
   *Mẹo: Lần đầu tiên chạy, PaddleOCR sẽ tự động tải các file model nhận dạng tiếng Việt về máy tính. Thời gian khởi tạo có thể mất từ 1-2 phút.*

3. Để test nhanh OCR qua giao diện dòng lệnh (CLI):
   ```bash
   uv run python test_backend.py <đường_dẫn_ảnh_cccd.jpg>
   ```

### 2. Cài đặt Frontend (Next.js)

**Yêu cầu**: Đã cài đặt Node.js v18+ và npm.

1. Di chuyển vào thư mục frontend:
   ```bash
   cd ../frontend
   ```
2. Cài đặt các gói npm:
   ```bash
   npm install
   ```
3. Chạy ứng dụng Next.js ở chế độ phát triển:
   ```bash
   npm run dev
   ```
4. Mở trình duyệt truy cập: `http://localhost:3000`

---

## 🐳 Khởi Chạy Bằng Docker Compose (Chạy cả 2 dịch vụ cùng lúc)

Nếu máy tính của bạn đã cài đặt Docker và Docker Compose, bạn có thể build và chạy toàn bộ hệ thống bằng một dòng lệnh duy nhất ở thư mục gốc:

```bash
docker-compose up --build
```

- **Frontend**: `http://localhost:3000`
- **Backend API**: `http://localhost:8000`

*Dữ liệu model OCR được ánh xạ sang volume ngoài `paddle_models` để tránh việc tải lại mô hình mỗi khi khởi động container.*

---

## ☁️ Hướng Dẫn Deploy Lên Cloud

### 1. Deploy Frontend Lên Vercel
1. Kết nối kho lưu trữ Git chứa mã nguồn dự án của bạn với Vercel.
2. Đặt **Root Directory** là `frontend`.
3. Cấu hình các biến môi trường trong phần **Settings > Environment Variables**:
   - `OCR_API_URL`: Nhập địa chỉ API Backend của bạn (ví dụ: `https://your-ocr-backend.onrender.com`).
   - `MAX_UPLOAD_SIZE_MB`: `10`
4. Bấm **Deploy**.

### 2. Deploy Backend OCR Lên Render / Railway / Cloud Run
Dịch vụ OCR sử dụng Dockerfile đi kèm trong thư mục `backend/`.

**Deploy trên Render**:
1. Tạo một **Web Service** mới trên Render.
2. Trỏ tới kho lưu trữ Git và chọn thư mục gốc là `backend`.
3. Chọn môi trường chạy là **Docker** (Render sẽ tự động dùng file `Dockerfile` trong thư mục `backend`).
4. Cấu hình cấu hình cấu hình phần cứng (Khuyên dùng gói có tối thiểu 2GB RAM để PaddleOCR tải mô hình ổn định).
5. Sau khi build hoàn tất, lấy URL được cung cấp (ví dụ: `https://xxx.onrender.com`) để điền vào biến `OCR_API_URL` của Frontend trên Vercel.

---

## 📝 Cấu Hình Biến Môi Trường (.env)

Tạo file `.env` tại thư mục frontend (hoặc cấu hình trực tiếp trên Vercel/Docker):
```env
OCR_API_URL=http://localhost:8000
MAX_UPLOAD_SIZE_MB=10
```

---

## 🔒 Quy Định Sử Dụng & Bảo Mật Dữ Liệu
- Hệ thống này chỉ phục vụ mục đích kiểm soát hồ sơ nội bộ hành chính nhân sự hợp pháp.
- Người dùng phải cam kết có đầy đủ quyền sử dụng hình ảnh giấy tờ tải lên và chịu trách nhiệm pháp lý theo quy định về Bảo vệ dữ liệu cá nhân tại Việt Nam (Nghị định 13/2023/NĐ-CP).
