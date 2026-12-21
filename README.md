# 🐠 Bắn Cá Tiếng Anh

Game bắn cá để học tiếng Anh. Chạy hoàn toàn trên trình duyệt bằng HTML/CSS/JavaScript thuần, **không cần server**, nên host miễn phí được trên **GitHub Pages**.

Đồ họa (biển, tia nắng, san hô, rong biển, bong bóng, 11 loài cá, lưới, đồng xu) đều được vẽ bằng Canvas, không dùng file ảnh. Âm thanh hiệu ứng được tạo bằng WebAudio. Giọng đọc tiếng Anh dùng Web Speech API có sẵn trong trình duyệt. File media duy nhất là các đoạn **ghi âm thật** (mp3) của chế độ 🎙️ Giọng thật, và chỉ được tải khi bạn mở bài đó.

## Chế độ chơi

| Chế độ | Cách chơi |
|---|---|
| ⌨️ **Gõ theo từ** | Chữ hiện dưới con cá. Gõ đúng chữ thì súng bắn từng phát. Gõ hết từ thì bắt được cá: **thẻ xanh bên phải** hiện **nghĩa, phiên âm IPA, loại từ, câu ví dụ** và đọc to từ đó. Cá bơi mất thì **thẻ đỏ bên trái** nhắc lại từ bị lỡ. |
| 🔍 **Đoán từ ẩn** | Dưới cá chỉ có **chữ cái đầu + loại từ (danh từ / động từ / tính từ…) + nghĩa tiếng Việt**. Nhớ ra từ thì gõ rồi nhấn Enter. Phím `Tab` hoặc 💡 hiện thêm một chữ cái (điểm của từ đó bị giảm). |
| 🧩 **Ghép câu** | Cho câu tiếng Việt. Bắn các con cá theo đúng thứ tự từ để ghép thành câu tiếng Anh: bấm vào cá, hoặc gõ từ rồi **Dấu cách / Enter**. Gõ **liền cả câu** cũng được: từng từ đúng được bắn ngay, **dừng ở từ sai** (từ sai được bôi đen để sửa), từ đúng mà chưa có cá thì **tự bắn khi cá bơi ra**. Có nút 🔊 nghe câu mẫu và 💡 chỉ ra con cá đúng. |
| 🎧 **Nghe điền từ** | Máy đọc bài nghe theo **dạng bài của đề Cambridge/IELTS**: bản tin, thông báo, tin nhắn thoại, bài nói, radio, podcast, câu chuyện, hướng dẫn viên, quảng cáo, dự báo thời tiết, bài nhận xét, bài phát biểu; riêng IELTS có bài giảng, giới thiệu địa điểm, bài luận mẫu và bài nói mẫu. Bắn con cá mang từ đúng để điền vào ô trống đang sáng; điền đúng thì **thẻ xanh** hiện nghĩa của từ. Có nút nghe lại câu, nghe cả bài, đổi tốc độ. |
| 🎙️ **Giọng thật** | Như Nghe điền từ, nhưng là **bản ghi âm thật**: bản tin VOA, phát biểu tại Hội nghị Thượng đỉnh về Khí hậu 2021 và Đại hội đồng Liên Hợp Quốc 2015. Chữ đang được nói sẽ sáng lên theo giọng đọc. Có ghi nguồn và giấy phép của từng bài. |

**Tự phát bài nghe:** vào bài nghe, game đếm ngược 3 giây rồi tự bắt đầu và đọc bài; bấm *Bài tiếp theo* thì cũng đếm 3 giây rồi tự phát. Trình duyệt chỉ cho phát tiếng khi bạn đã bấm vào trang, nên nếu mở thẳng đường dẫn (không qua trang chủ) game sẽ chờ bạn bấm **Bắt đầu** một lần.

**Màn tổng kết** của hai chế độ nghe: mỗi từ đã điền có nghĩa tiếng Việt màu xanh ngay bên cạnh (bấm vào từ để nghe), kéo xuống có danh sách **📝 Từ trong bài** (phiên âm, loại từ, nghĩa, nút 🔊), rồi đến bản dịch cả bài.

Giao diện **dùng tốt trên điện thoại**: trang chủ gọn (mỗi chế độ một hàng, tự cuộn sang bước tiếp theo), thẻ nghĩa không che ô gõ, nút *Bài tiếp theo / Menu* ở màn tổng kết luôn nằm ở đáy màn hình.

* **Cấp độ:** A1, A2, B1, B2, C1, C2 (khung CEFR). Mỗi nút cấp ghi kèm kỳ thi Cambridge tương ứng và **điểm IELTS quy đổi**:

  | Cấp | Kỳ thi Cambridge | IELTS |
  |---|---|---|
  | A1 | Starters · Movers | ≈ 2.0–2.5 (ước tính) |
  | A2 | Flyers · A2 Key | ≈ 3.0–3.5 (ước tính) |
  | B1 | B1 Preliminary | 4.0–5.0 |
  | B2 | B2 First | 5.5–6.5 |
  | C1 | C1 Advanced | 7.0–8.0 |
  | C2 | C2 Proficiency | 8.5–9.0 |

  B1–C2 theo bảng [IELTS and the CEFR](https://ielts.org/about-ielts/ielts-in-cefr-scale). IELTS không công bố mức cho A1–A2, nên hai mức này chỉ là ước tính.
* **Chủ đề:**
  * 22 chủ đề chung, có ở mọi cấp: Đời sống hằng ngày, Nhà cửa & Gia đình, Con người & Cảm xúc, Ẩm thực, Mua sắm & Tiền bạc, Thời trang & Ngoại hình, Sức khỏe, Thể thao & Sở thích, Giáo dục, Công việc & Kinh doanh, Du lịch & Giao thông, Thiên nhiên & Môi trường, Khí hậu & Thiên tai, Khoa học & Vũ trụ, Công nghệ, Nghệ thuật & Giải trí, Lịch sử & Văn hóa, Báo chí & Truyền thông, Xã hội & Thời sự, Kinh tế & Tài chính, Chính trị & Pháp luật, Hội nghị & Ngoại giao.
  * 🎓 **Chuyên sâu IELTS**, 12 chủ đề hay gặp trong đề thi, chỉ có từ **B1 đến C2**: Môi trường & Năng lượng, Giáo dục & Học thuật, Công nghệ & Đời sống số, Sức khỏe cộng đồng, Tội phạm & Hình phạt, Toàn cầu hóa & Văn hóa, Đô thị hóa & Nhà ở, Việc làm & Kinh tế, Chính phủ & Chi tiêu công, Truyền thông & Quảng cáo, Gia đình & Thế hệ, Khoa học & Nghiên cứu. Từ vựng là từ học thuật và collocation. Bài nghe gồm bài giảng (Listening Section 4), bài luận mẫu (Writing Task 2), và giới thiệu địa điểm (Listening Section 2, ở B1–B2) hoặc bài nói mẫu (Speaking Part 2, ở C1–C2).
  * Hoặc chơi trộn: 🎲 **Hỗn hợp** (mọi chủ đề có ở cấp đó) hay 🎓 **IELTS tổng hợp** (12 chủ đề IELTS).
* **Điểm:** điểm theo cấp độ, nhân thêm theo combo (tối đa ×3). Cá vàng 🟡 được ×2. Bắn sai bị trừ điểm.
  * **Tổng điểm**, kỷ lục của từng tổ hợp, số từ đã bắn được và lịch sử chơi được lưu trong trình duyệt (localStorage), không cần tài khoản.
  * Từ nào bạn hay bắn trượt sẽ được ưu tiên xuất hiện lại ở lượt sau.
* **Số từ mỗi lượt** (Cài đặt ở trang chủ): 10, 15, 20, 30, 50 hoặc **Tất cả** (chơi hết kho của chủ đề). Màn *Bắt đầu* ghi rõ lượt này lấy bao nhiêu từ trong tổng số từ của chủ đề. Trang chủ hiện tổng số từ/bài trong kho và số từ của từng cấp.

## Nội dung có sẵn

* **8.921 từ vựng**, không trùng giữa các cấp và các chủ đề:
  * 7.001 từ chung (22 chủ đề ở mỗi cấp): A1 858, A2 863, B1 1.320, B2 1.320, C1 1.320, C2 1.320;
  * 1.920 từ IELTS: 4 cấp × 12 chủ đề × 40 từ.

  Mỗi từ có phiên âm IPA (Anh-Mỹ), loại từ, nghĩa tiếng Việt, câu ví dụ và bản dịch. Câu ví dụ cũng là đề của chế độ Ghép câu. Mỗi lượt chơi bốc ngẫu nhiên từ kho của tổ hợp đó, ưu tiên từ bạn hay bắn trượt.
* **672 bài nghe đọc bằng giọng máy**, 4.803 chỗ trống, chỗ trống nào cũng có nghĩa tiếng Việt:
  * mỗi chủ đề chung có 4 bài ở mỗi cấp, mỗi chủ đề IELTS có 3 bài;
  * theo dạng bài: bản tin 233, thông báo 21, tin nhắn thoại 23, bài nói 39, chương trình radio 36, podcast 33, câu chuyện 16, hướng dẫn viên 17, quảng cáo 16, dự báo thời tiết 3, bài nhận xét 31, bài phát biểu 44, bài giảng 64, bài luận mẫu 48, bài nói mẫu 24, giới thiệu địa điểm 24.
* **57 bài Giọng thật** từ 28 đoạn ghi âm (khoảng 10 MB). Cùng một đoạn ghi âm được dùng ở 2–3 cấp, mỗi cấp có bộ chỗ trống riêng theo độ khó. Số bài theo cấp: A1 6, A2 9, B1 13, B2 13, C1 10, C2 6.

> Các bài nghe bằng giọng máy là **bài mới viết theo dạng bài của đề thi**, không chép lời của kênh nào. Bài Giọng thật chỉ dùng nguồn được phép phát lại (xem [Nguồn ghi âm thật](#nguồn-ghi-âm-thật-và-bản-quyền)).

### Đối chiếu với danh sách từ của Cambridge

Từ vựng A1–B1 được kiểm tra với **danh sách từ vựng chính thức của Cambridge English**:
* A1 = [Pre A1 Starters + A1 Movers](https://www.cambridgeenglish.org/pl/Images/149681-yle-flyers-word-list.pdf),
* A2 = A2 Flyers + [A2 Key](https://www.cambridgeenglish.org/Images/506886-a2-key-2020-vocabulary-list.pdf),
* B1 = [B1 Preliminary](https://www.cambridgeenglish.org/Images/506887-b1-preliminary-vocabulary-list.pdf).

Quy tắc (trong `tools/cambridge.js`, xét theo cả loại từ):
* Một từ không được nằm ở cấp **thấp hơn** cấp của nó trong danh sách. Ngoại lệ: từ A2 rất thông dụng (tần suất Zipf ≥ 4,8 theo `wordfreq`) được dùng ở A1.
* Từ B1–C2 không được nằm trong danh sách của cấp thấp hơn (tránh từ quá dễ).
* Từ không có trong danh sách: từ phái sinh/ghép từ từ có trong danh sách được xếp cao hơn từ gốc một cấp; từ thông dụng (Zipf ≥ 4,0) được dùng từ B1; còn lại từ B2 trở lên.

B2–C2 **không có danh sách chính thức** nên được ước lượng theo English Vocabulary Profile. Trò chơi không liên kết với Cambridge English.

Danh sách của Cambridge **không đưa lên GitHub** (đã có trong `.gitignore`). Muốn chạy phần kiểm tra này trên máy mình:
```bash
pip install wordfreq                       # cần thêm lệnh pdftotext (gói poppler-utils)
python3 tools/cambridge/fetch.py           # tải 3 file PDF, sinh tools/cambridge/levels.json
node tools/vocab-check.js b1 n:harbor v:negotiate   # tra nhanh: từ có hợp cấp B1 không, đã dùng ở đâu
```
Không có `levels.json` thì `validate.js` bỏ qua phần kiểm tra Cambridge (có in ghi chú).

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
* `/play/listen/c1/ielts/` là Nghe điền từ, cấp C1, IELTS tổng hợp.
* `/play/news/b2/climate/` là Giọng thật, cấp B2, chủ đề Khí hậu.

Có tổng cộng **806 trang**:
* 4 chế độ chơi × 190 tổ hợp cấp–chủ đề = 760 trang;
* 46 trang Giọng thật, chỉ tạo cho những tổ hợp có bài ghi âm.

Mỗi trang đã **nhúng sẵn đúng phần dữ liệu nó cần** (trung bình khoảng 19 KB), không phải tải thêm file JSON. Phần JS/CSS dùng chung chỉ tải một lần rồi được trình duyệt cache, nên mở trang rất nhanh. Trang chủ làm mờ các tổ hợp chưa có dữ liệu, ví dụ IELTS ở A1 hoặc Giọng thật ở chủ đề chưa có bài.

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
* `w`: từ. Có thể là cụm từ (collocation). Số cụm nhiều chữ nên ≤ 15% số từ của file chủ đề chung (ít nhất 4) và ≤ 30% của file IELTS (ít nhất 8).
* `p`: loại từ. Dùng một trong `n v adj adv prep pron conj det num int phr`.
* `i`: phiên âm IPA.
* `m`: nghĩa tiếng Việt.
* `e`: câu ví dụ. Câu này cũng được dùng cho chế độ Ghép câu nên không được chứa chữ số, dấu ngoặc kép hay dấu chấm phẩy.
* `t`: bản dịch của câu ví dụ.

Mỗi file có tối thiểu A1 16, A2 24, B1–C2 32 từ (IELTS 28), tối đa 60 từ. Hiện các file chung có 34–40 từ ở A1, 30–40 ở A2 và 60 từ từ B1 trở lên; file IELTS có 40 từ.

**Bài nghe giọng máy**: `data/listen/<cấp>/<chủ-đề>.json`
```json
[
  {"title": "City Opens New Metro Line", "vi": "Thành phố khai trương tuyến metro mới", "type": "news",
   "text": "The city [opened] its first metro line on Monday. ...",
   "tr": "Bản dịch tiếng Việt của cả đoạn...",
   "g": [{"p": "v", "i": "/ˈoʊpənd/", "m": "khai trương"}, "..."]}
]
```
* Từ nằm trong `[ngoặc vuông]` sẽ thành chỗ trống. Mỗi bài có 5–10 chỗ trống, mỗi chỗ trống là một từ.
* `type`: dạng bài, một trong `news announce message talk radio podcast story guide ad weather review speech lecture essay longturn tour` (nhãn và biểu tượng nằm ở `genres` trong `assets/js/catalog.js`).
* `g`: nghĩa của từng chỗ trống, **đúng thứ tự** chỗ trống trong bài: `p` loại từ, `i` IPA của đúng dạng từ trong ô (ví dụ *opened*, *cities*), `m` nghĩa tiếng Việt ngắn (nên ≤ 40 ký tự). Dùng cho thẻ xanh khi điền đúng và danh sách từ ở màn tổng kết.
* Mỗi file chủ đề chung cần ít nhất 4 bài, file IELTS ít nhất 3 bài; tên bài không trùng trong một file.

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
* `g`: nghĩa của từng chỗ trống, cùng định dạng như bài nghe giọng máy. `tools/audio/finalize.py` lấy từ `tools/audio/gloss.json`.

Đừng tự gõ tay mục này. Dùng bộ công cụ trong [`tools/audio/`](tools/audio/README.md): nó căn thời gian từng câu bằng nhận dạng giọng nói (faster-whisper), cắt đoạn mp3 và chọn chỗ trống theo độ khó của từng cấp.

Sau khi sửa dữ liệu, chạy:
```bash
node tools/validate.js   # kiểm tra định dạng, độ dài câu, trùng từ, cấp Cambridge, dạng bài, nghĩa chỗ trống, thời gian bài Giọng thật...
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
assets/js/catalog.js    Danh sách chế độ, cấp độ (kèm kỳ thi Cambridge, điểm IELTS), chủ đề, dạng bài nghe, nhóm IELTS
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
tools/cambridge.js      Xếp cấp từ theo danh sách Cambridge A1–B1 + tần suất wordfreq
tools/cambridge/        fetch.py tải và đọc danh sách Cambridge (PDF và levels.json không đưa lên git)
tools/vocab-check.js    Tra nhanh một từ có hợp cấp không, đã dùng ở đâu
tools/audio/            Công cụ Python làm bài Giọng thật (căn thời gian, cắt mp3, chọn chỗ trống)
```
