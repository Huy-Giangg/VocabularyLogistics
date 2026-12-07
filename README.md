# LogiVocab 15 — Học 150 Từ Vựng Logistics Thực Chiến

Website học từ vựng Tiếng Anh chuyên ngành **Logistics & Xuất Nhập Khẩu** dựa trên lộ trình 15 ngày (150 từ cốt lõi + 2 bài tập Email thực chiến) từ `abc.pdf`.

## Tính năng chính
- **Lộ trình 15 ngày (10 từ/ngày)**: Chia rõ Tuần 1 (Ngày 1–7) và Tuần 2 (Ngày 8–15) với thanh tiến độ và gợi ý bài học mỗi ngày.
- **Chế độ học linh hoạt**: Xem danh sách 10 từ kèm phiên âm IPA, nghĩa tiếng Việt, ví dụ ngữ cảnh chuẩn ngành, phát âm giọng US/UK (Web Speech API), nút **Che nghĩa tiếng Việt** để tự dịch ngược, và chế độ **Flashcard 3D lật thẻ**.
- **Ôn tập cuối ngày & Spaced Repetition (SRS)**: Tự động gom các từ đã học trong ngày để buổi tối ôn lại qua 4 chế độ (Flashcard tự chấm, Trắc nghiệm 4 đáp án, Điền từ ngữ cảnh, Tổng hợp Mix).
- **Email thực chiến**: 2 bài tập điền chỗ trống tình huống email Xuất khẩu đường biển & Hàng không.
- **Từ điển 150 từ & Sao lưu**: Tìm kiếm nhanh toàn bộ 150 từ, đánh dấu từ khó (★), xuất/nhập file `.json` để đồng bộ tiến độ giữa máy tính và điện thoại.

## Đưa lên GitHub Pages (3 bước)
1. Tạo 1 repository trống trên GitHub (ví dụ: `VocabularyLogistics`).
2. Kết nối remote và đẩy nhánh `main` lên GitHub:
   ```bash
   git remote add origin https://github.com/<USERNAME>/<REPO>.git
   git push -u origin main
   ```
3. Trên GitHub, vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**. Workflow `.github/workflows/deploy.yml` sẽ tự động build và xuất bản trang web sau khoảng 1 phút.

