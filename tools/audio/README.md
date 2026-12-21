# Công cụ làm bài "Giọng thật"

Các script trong thư mục này biến một bản ghi âm thật (bản tin, bài phát biểu, họp báo…) cùng lời văn chính thức của nó thành bài chơi trong chế độ **🎙️ Giọng thật**. Mỗi bài gồm một file `audio/<id>.mp3` ngắn (40–90 giây) và một mục trong `data/news/clips.json`.

Phần chơi trên web **không cần** những công cụ này. Chúng chỉ dùng khi bạn muốn thêm bài mới.

## Chuẩn bị (một lần)

```bash
python3 -m venv .venv && .venv/bin/pip install -r tools/audio/requirements.txt
# cần thêm ffmpeg:  sudo apt install ffmpeg   (macOS: brew install ffmpeg)
```

Lần chạy đầu sẽ tự tải mô hình nhận dạng giọng nói `small.en` (khoảng 480 MB) về máy.

## Quy trình

1. **Căn thời gian.** Chuẩn bị lời văn chính thức trong `ban-tin.txt`, mỗi đoạn một dòng, rồi chạy:
   ```bash
   .venv/bin/python tools/audio/pipe.py align voa-ten-bai https://…/bai.mp3 ban-tin.txt 180
   ```
   Lệnh in ra từng câu kèm giây bắt đầu, giây kết thúc và tỉ lệ khớp (`cov`). Hãy chọn một dãy câu liền nhau, có `cov` ≥ 0,85, dài khoảng 40–90 giây.
2. **Khai báo bài trong `tools/audio/spec.json`.** Mỗi mục cần:
   - `id`, `kind` (`news` cho bản tin, `conf` cho phát biểu hoặc họp báo)
   - `src_id` (id ở bước 1)
   - `i0`/`i1`: câu đầu và câu cuối
   - `levels`: các cấp muốn tạo, ví dụ `["b1","b2"]`. Mỗi cấp sẽ có bộ chỗ trống riêng, chọn theo độ khó.
   - `topic`, `title`
   - `src`: `name`, `url`, `date`, `credit`, `license`
   - Tùy chọn `blanks`: tự chọn từ để đục lỗ cho từng cấp, ví dụ `{"c2": ["word1", …]}`.
   - Tùy chọn `fix`: sửa chữ của một câu, ví dụ `{"3": "câu đúng."}`.
3. **Cắt đoạn và chọn chỗ trống:**
   ```bash
   .venv/bin/python tools/audio/assemble.py voa-ten-bai
   ```
4. **Thêm bản dịch** vào `tools/audio/tr.json` dưới dạng `{"voa-ten-bai": {"vi": "Tiêu đề tiếng Việt", "tr": "Bản dịch đoạn trích"}}`.
5. **Xuất dữ liệu cho game, kiểm tra và build:**
   ```bash
   .venv/bin/python tools/audio/finalize.py
   node tools/validate.js && node tools/build.js
   ```

`voa_collect.py` quét chuyên mục VOA Learning English và đánh dấu `ok` cho những bài **do chính VOA viết**. Bài có ghi chuyển thể từ AP, Reuters, AFP… sẽ bị loại. Chạy chậm, mỗi yêu cầu cách nhau 2 giây, để không làm phiền máy chủ.

## Bản quyền: chỉ dùng nguồn được phép

- **VOA (Voice of America):** chữ, âm thanh và video *do VOA tự sản xuất* thuộc phạm vi công cộng, chỉ cần ghi nguồn VOA. Bài VOA chuyển thể từ AP, Reuters, AFP… thì **không** dùng.
- **Bài phát biểu chính thức của Chính phủ Hoa Kỳ** (Nhà Trắng, Bộ Ngoại giao, NASA…) thuộc phạm vi công cộng. Video lấy trên Wikimedia Commons; lời văn lấy theo bản ghi chính thức trên trang lưu trữ của Nhà Trắng.
- **Không** lấy âm thanh của CNN, BBC hay các kênh YouTube có bản quyền để đưa lên GitHub. Nếu muốn dùng những nguồn đó, hãy *nhúng* video YouTube qua trường `yt` của chế độ Nghe bản tin (xem README chính).
