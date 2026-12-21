# 🐠 Bắn Cá Tiếng Anh

Game bắn cá để học tiếng Anh. Chạy hoàn toàn trên trình duyệt bằng HTML/CSS/JavaScript thuần, **không cần server**, nên host miễn phí được trên **GitHub Pages**.

Đồ họa (biển, tia nắng, san hô, rong biển, bong bóng, 11 loài cá, lưới, đồng xu) đều được vẽ bằng Canvas, không dùng file ảnh. Âm thanh hiệu ứng được tạo bằng WebAudio. Giọng đọc tiếng Anh dùng Web Speech API có sẵn trong trình duyệt. File media duy nhất là các đoạn **ghi âm thật** (mp3) của chế độ 🎙️ Giọng thật, và chỉ được tải khi bạn mở bài đó.

## Chế độ chơi

| Chế độ | Cách chơi |
|---|---|
| ⌨️ **Gõ theo từ** | Chữ hiện dưới con cá. Gõ đúng chữ thì súng bắn từng phát. Gõ hết từ thì bắt được cá, hiện **nghĩa, phiên âm IPA, loại từ, câu ví dụ** và đọc to từ đó. |
| 🔍 **Đoán từ ẩn** | Dưới cá chỉ có **chữ cái đầu + loại từ (danh từ / động từ / tính từ…) + nghĩa tiếng Việt**. Nhớ ra từ thì gõ rồi nhấn Enter. Phím `Tab` hoặc 💡 hiện thêm một chữ cái (điểm của từ đó bị giảm). |
| 🧩 **Ghép câu** | Cho câu tiếng Việt. Bắn các con cá theo đúng thứ tự từ để ghép thành câu tiếng Anh. Có nút 🔊 nghe câu mẫu và 💡 chỉ ra con cá đúng. |
| 🎧 **Nghe bản tin** | Máy đọc một bản tin hoặc bài giảng. Bắn con cá mang từ đúng để điền vào ô trống đang sáng. Có nút nghe lại câu, nghe cả bài, đổi tốc độ. Học xong có bản dịch. |
| 🎙️ **Giọng thật** | Như Nghe bản tin, nhưng là **bản ghi âm thật**: bản tin VOA, phát biểu tại Hội nghị Thượng đỉnh về Khí hậu 2021 và Đại hội đồng Liên Hợp Quốc 2015. Chữ đang được nói sẽ sáng lên theo giọng đọc. Có ghi nguồn và giấy phép của từng bài. |

* **Cấp độ:** A1, A2, B1, B2, C1, C2 (khung CEFR).
* **Chủ đề:**
  * 22 chủ đề chung, có ở mọi cấp: Đời sống hằng ngày, Nhà cửa & Gia đình, Con người & Cảm xúc, Ẩm thực, Mua sắm & Tiền bạc, Thời trang & Ngoại hình, Sức khỏe, Thể thao & Sở thích, Giáo dục, Công việc & Kinh doanh, Du lịch & Giao thông, Thiên nhiên & Môi trường, Khí hậu & Thiên tai, Khoa học & Vũ trụ, Công nghệ, Nghệ thuật & Giải trí, Lịch sử & Văn hóa, Báo chí & Truyền thông, Xã hội & Thời sự, Kinh tế & Tài chính, Chính trị & Pháp luật, Hội nghị & Ngoại giao.
  * 🎓 **Chuyên sâu IELTS**, 12 chủ đề hay gặp trong đề thi, chỉ có từ **B1 đến C2**: Môi trường & Năng lượng, Giáo dục & Học thuật, Công nghệ & Đời sống số, Sức khỏe cộng đồng, Tội phạm & Hình phạt, Toàn cầu hóa & Văn hóa, Đô thị hóa & Nhà ở, Việc làm & Kinh tế, Chính phủ & Chi tiêu công, Truyền thông & Quảng cáo, Gia đình & Thế hệ, Khoa học & Nghiên cứu. Từ vựng là từ học thuật và collocation, bài nghe theo kiểu bài giảng (Listening Section 4) và đoạn lập luận Writing Task 2. Mức cấp tương ứng: B1 ≈ band 4.5–5.5, B2 ≈ 6–6.5, C1 ≈ 7–8, C2 ≈ 8.5–9.
  * Hoặc chơi trộn: 🎲 **Hỗn hợp** (mọi chủ đề có ở cấp đó) hay 🎓 **IELTS tổng hợp** (12 chủ đề IELTS).
* **Điểm:** điểm theo cấp độ, nhân thêm theo combo (tối đa ×3). Cá vàng 🟡 được ×2. Bắn sai bị trừ điểm.
  * **Tổng điểm**, kỷ lục của từng tổ hợp, số từ đã bắn được và lịch sử chơi được lưu trong trình duyệt (localStorage), không cần tài khoản.
  * Từ nào bạn hay bắn trượt sẽ được ưu tiên xuất hiện lại ở lượt sau.

## Nội dung có sẵn

* **4.320 từ vựng**, không trùng giữa các cấp và các chủ đề:
  * 3.168 từ chung: 6 cấp × 22 chủ đề × 24 từ;
  * 1.152 từ IELTS: 4 cấp × 12 chủ đề × 24 từ.

  Mỗi từ có phiên âm IPA (Anh-Mỹ), loại từ, nghĩa tiếng Việt, câu ví dụ và bản dịch. Câu ví dụ cũng là đề của chế độ Ghép câu.
* **360 bài nghe đọc bằng giọng máy**: 2 bài cho mỗi cấp × chủ đề. Mỗi bài có 5–10 chỗ trống và bản dịch đầy đủ.
* **57 bài Giọng thật** từ 28 đoạn ghi âm (khoảng 10 MB). Cùng một đoạn ghi âm được dùng ở 2–3 cấp, mỗi cấp có bộ chỗ trống riêng theo độ khó. Số bài theo cấp: A1 6, A2 9, B1 13, B2 13, C1 10, C2 6.

> Các bài nghe bằng giọng máy là **bài mới viết theo văn phong thời sự hoặc bài giảng**, không chép lời của kênh nào. Bài Giọng thật chỉ dùng nguồn được phép phát lại (xem [Nguồn ghi âm thật](#nguồn-ghi-âm-thật-và-bản-quyền)).

## Mỗi tổ hợp là một đường dẫn riêng

```
/play/<chế-độ>/<cấp>/<chủ-đề>/
  chế-độ:  type | recall | sentence | listen | news
  cấp:     a1 | a2 | b1 | b2 | c1 | c2
  chủ-đề:  daily | home | people | food | shopping | fashion | health | sports | education | work
           travel | nature | climate | science | tech | arts | history | media | society | economy
           politics | diplomacy | mixed
           ielts-environment | ielts-education | ielts-technology | ielts-health | ielts-crime
           ielts-globalisation | ielts-urbanisation | ielts-employment | ielts-government
           ielts-media | ielts-family | ielts-science | ielts      (chỉ ở b1 → c2)
```

Ví dụ:
* `/play/type/b1/travel/` là Gõ theo từ, cấp B1, chủ đề Du lịch.
* `/play/listen/c1/ielts/` là Nghe bản tin, cấp C1, IELTS tổng hợp.
* `/play/news/b2/climate/` là Giọng thật, cấp B2, chủ đề Khí hậu.

Có tổng cộng **806 trang**:
* 4 chế độ chơi × 190 tổ hợp cấp–chủ đề = 760 trang;
* 46 trang Giọng thật, chỉ tạo cho những tổ hợp có bài ghi âm.

Mỗi trang đã **nhúng sẵn đúng phần dữ liệu nó cần** (trung bình khoảng 12 KB), không phải tải thêm file JSON. Phần JS/CSS dùng chung chỉ tải một lần rồi được trình duyệt cache, nên mở trang rất nhanh. Trang chủ làm mờ các tổ hợp chưa có dữ liệu, ví dụ IELTS ở A1 hoặc Giọng thật ở chủ đề chưa có bài.

## Đưa lên GitHub Pages (miễn phí)

1. Tạo một repository **public** mới trên GitHub, ví dụ `ban-ca-tieng-anh`.
2. Đẩy code lên:
   ```bash
   cd ban-ca-tieng-anh
   git init
   git add .
   git commit -m "Bắn Cá Tiếng Anh"
   git branch -M main
   git remote add origin https://github.com/<tên-bạn>/ban-ca-tieng-anh.git
   git push -u origin main
   ```
3. Trên GitHub, vào **Settings → Pages**. Ở mục *Build and deployment*, chọn **Source: Deploy from a branch**, rồi **Branch: `main`**, thư mục **`/ (root)`**, và bấm **Save**.
4. Khoảng 1–2 phút sau, game chạy tại `https://<tên-bạn>.github.io/ban-ca-tieng-anh/`.

File `.nojekyll` đã có sẵn để GitHub bỏ qua bước build Jekyll, nên deploy nhanh hơn. File `.gitignore` loại bỏ thư mục làm việc tạm của công cụ âm thanh (`tools/audio/work/`).

## Chạy thử trên máy

* Cách 1: mở thẳng file `index.html` bằng trình duyệt.
* Cách 2: chạy `python3 -m http.server 8000`, rồi mở http://localhost:8000.

Nên dùng **Chrome / Edge / Safari** vì có giọng đọc tiếng Anh tốt. Firefox trên Linux có thể không có giọng đọc. Chế độ Giọng thật không phụ thuộc giọng đọc của máy.

Khi chơi các chế độ phải gõ chữ, nhớ **tắt bộ gõ tiếng Việt** (Unikey/EVKey, chuyển sang chế độ E). Game sẽ nhắc nếu phát hiện bộ gõ đang bật.

## Sửa hoặc thêm dữ liệu

Dữ liệu gốc nằm trong `data/`. Các trang trong `play/` là **file sinh tự động** từ dữ liệu này.

**Từ vựng**: `data/vocab/<cấp>/<chủ-đề>.json`
```json
[
  {"w": "airport", "p": "n", "i": "/ˈerpɔːrt/", "m": "sân bay",
   "e": "We arrived at the airport early.", "t": "Chúng tôi đến sân bay sớm."}
]
```
* `w`: từ. Có thể là cụm từ (collocation). Mỗi file chủ đề chung có tối đa 4 cụm, mỗi file IELTS có tối đa 8 cụm.
* `p`: loại từ. Dùng một trong `n v adj adv prep pron conj det num int phr`.
* `i`: phiên âm IPA.
* `m`: nghĩa tiếng Việt.
* `e`: câu ví dụ. Câu này cũng được dùng cho chế độ Ghép câu nên không được chứa chữ số, dấu ngoặc kép hay dấu chấm phẩy.
* `t`: bản dịch của câu ví dụ.

**Bài nghe giọng máy**: `data/listen/<cấp>/<chủ-đề>.json`
```json
[
  {"title": "City Opens New Metro Line", "vi": "Thành phố khai trương tuyến metro mới",
   "text": "The city [opened] its first metro line on Monday. ...",
   "tr": "Bản dịch tiếng Việt của cả đoạn..."}
]
```
Từ nằm trong `[ngoặc vuông]` sẽ thành chỗ trống. Mỗi bài có 5–10 chỗ trống, mỗi chỗ trống là một từ.

**Bài Giọng thật**: `data/news/clips.json`, kèm file âm thanh trong `audio/`
```json
{
  "id": "voa-george-washington-a1", "level": "a1", "topic": "politics", "kind": "news",
  "title": "George Washington – the First President", "vi": "George Washington – Vị tổng thống đầu tiên",
  "sents": ["George Washington was the first president of the United States.", "He [served] from 1789 to 1797.", "..."],
  "times": [[0.18, 4.63], [5.24, 9.89], "..."],
  "tr": "Bản dịch đoạn trích...", "audio": "audio/voa-george-washington.mp3", "dur": 60.16,
  "src": {"name": "VOA Learning English", "url": "https://learningenglish.voanews.com/a/george-washington-first-president/7972056.html",
          "date": "2025-02-12", "credit": "Kelly Jean Kelly and Steve Ember reported this story...", "license": "Phạm vi công cộng (VOA)"}
}
```
* `sents`: từng câu của đoạn ghi âm, chỗ trống đặt trong `[ngoặc vuông]`.
* `times`: giây bắt đầu và giây kết thúc của từng câu trong file mp3. Số phần tử phải bằng số câu trong `sents`.
* `kind`: `news` cho bản tin, `conf` cho phát biểu hoặc hội nghị.

Đừng tự gõ tay mục này. Dùng bộ công cụ trong [`tools/audio/`](tools/audio/README.md): nó căn thời gian từng câu bằng nhận dạng giọng nói (faster-whisper), cắt đoạn mp3 và chọn chỗ trống theo độ khó của từng cấp.

Sau khi sửa dữ liệu, chạy:
```bash
node tools/validate.js   # kiểm tra định dạng, độ dài câu, trùng từ giữa các cấp/chủ đề, thời gian bài Giọng thật...
node tools/build.js      # sinh lại các trang trong play/ và assets/js/counts.js
```
Sau đó commit và push cả thư mục `play/`. Bạn chỉ cần Node.js trên máy mình. GitHub Pages không cần build gì thêm.

Muốn **thêm chủ đề mới**: thêm một dòng vào `topics` trong `assets/js/catalog.js`, tạo file dữ liệu cho các cấp, rồi chạy lại hai lệnh trên. Nếu chủ đề chỉ dành cho một số cấp, thêm `levels: ['b1', 'b2', …]`, như cách các chủ đề IELTS đang làm.

## Nguồn ghi âm thật và bản quyền

Chỉ dùng những bản ghi được phép phát lại:

* **VOA Learning English**: 18 đoạn. Nội dung *do VOA tự sản xuất* thuộc phạm vi công cộng, chỉ cần ghi nguồn. Bài VOA chuyển thể từ AP, Reuters hay AFP thì bị loại.
* **Bài phát biểu của Chính phủ Hoa Kỳ**: 10 đoạn, gồm Hội nghị Thượng đỉnh các nhà lãnh đạo về Khí hậu (4/2021) và Đại hội đồng Liên Hợp Quốc lần thứ 70 (9/2015). Đây là tác phẩm của chính phủ Mỹ nên thuộc phạm vi công cộng. Video lấy từ Wikimedia Commons. Lời văn lấy theo bản ghi chính thức trên trang lưu trữ của Nhà Trắng.

Mỗi bài đều hiện tên nguồn, đường link, ngày và giấy phép, cả lúc chơi lẫn ở màn tổng kết.

**Không** đưa âm thanh của CNN, BBC hay kênh YouTube có bản quyền lên GitHub. Nếu muốn học với clip YouTube, hãy *nhúng* video bằng trường `yt` của bài nghe như mục dưới đây.

## Gắn clip YouTube cho bài nghe

Mỗi bài nghe giọng máy có thể có thêm trường `yt`. Khi có trường này, game nhúng trình phát YouTube thay cho giọng đọc máy:

```json
{
  "title": "...", "vi": "...", "tr": "...",
  "text": "Lời thoại của đúng đoạn clip, với các [chỗ] [trống] ...",
  "yt": { "id": "MÃ_VIDEO", "start": 30, "end": 95, "times": [30, 36.5, 44, 52] }
}
```
* `id`: mã video, là phần sau `watch?v=` trong link YouTube.
* `start` / `end`: giây bắt đầu và kết thúc của đoạn cần nghe.
* `times` (không bắt buộc): giây bắt đầu của từng câu trong `text`. Khi có `times`, nút 🔁 *Câu này* sẽ phát đúng câu đó, và game tự phát câu tiếp theo khi bạn điền xong một câu.

Chỉ nên dùng video cho phép nhúng. Phần lời (`text`) bạn tự gõ lại để học cá nhân.

## Cấu trúc thư mục

```
index.html              Trang chủ: chọn chế độ, cấp độ, chủ đề, cài đặt
play/…/index.html       806 trang chơi (sinh tự động)
audio/                  28 đoạn ghi âm thật (mp3 mono 48 kbps, khoảng 10 MB)
assets/css/style.css    Giao diện
assets/js/catalog.js    Danh sách chế độ, cấp độ, chủ đề, nhóm IELTS (dùng chung cho web và script)
assets/js/common.js     Lưu điểm, cài đặt, giọng đọc, âm thanh
assets/js/ocean.js      Nền đại dương
assets/js/fish.js       Vẽ 11 loài cá
assets/js/game.js       Lõi game và 5 chế độ chơi
assets/js/home.js       Logic trang chủ
assets/js/counts.js     Số từ/bài của từng tổ hợp (sinh tự động)
data/vocab/             Từ vựng (JSON)
data/listen/            Bài nghe giọng máy (JSON)
data/news/clips.json    Bài Giọng thật
tools/validate.js       Kiểm tra dữ liệu
tools/build.js          Sinh các trang trong play/
tools/audio/            Công cụ Python làm bài Giọng thật (căn thời gian, cắt mp3, chọn chỗ trống)
```
