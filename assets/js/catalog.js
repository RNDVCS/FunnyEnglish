/* Cấu hình dùng chung cho trình duyệt và cho script build (Node). */
(function (root) {
  var IELTS_LV = ['b1', 'b2', 'c1', 'c2'];
  var CATALOG = {
    modes: [
      {
        id: 'type', name: 'Gõ theo từ', icon: '⌨️', source: 'vocab',
        desc: 'Chữ hiện dưới cá — gõ đúng để bắn. Bắn trúng sẽ hiện nghĩa, phiên âm và đọc to từ.'
      },
      {
        id: 'recall', name: 'Đoán từ ẩn', icon: '🔍', source: 'vocab',
        desc: 'Chỉ hiện chữ cái đầu + nghĩa + loại từ. Nhớ ra từ, gõ rồi Enter để bắn.'
      },
      {
        id: 'sentence', name: 'Ghép câu', icon: '🧩', source: 'vocab',
        desc: 'Cho nghĩa tiếng Việt — bắn các con cá theo đúng thứ tự từ để ghép thành câu tiếng Anh.'
      },
      {
        id: 'listen', name: 'Nghe bản tin', icon: '🎧', source: 'listen',
        desc: 'Máy đọc bản tin, bài phát biểu — bắn con cá mang từ đúng để điền vào chỗ trống. Có đủ mọi cấp độ và chủ đề.'
      },
      {
        id: 'news', name: 'Giọng thật', icon: '🎙️', source: 'news',
        desc: 'Nghe bản ghi âm THẬT: bản tin VOA, phát biểu tại hội nghị thượng đỉnh khí hậu và Đại hội đồng Liên Hợp Quốc — bắn cá điền từ còn thiếu.'
      }
    ],
    levels: [
      { id: 'a1', name: 'A1', desc: 'Mới bắt đầu', points: 10 },
      { id: 'a2', name: 'A2', desc: 'Sơ cấp', points: 15 },
      { id: 'b1', name: 'B1', desc: 'Trung cấp', points: 20 },
      { id: 'b2', name: 'B2', desc: 'Trung cao cấp', points: 25 },
      { id: 'c1', name: 'C1', desc: 'Cao cấp', points: 30 },
      { id: 'c2', name: 'C2', desc: 'Thành thạo', points: 40 }
    ],
    topics: [
      { id: 'daily', name: 'Đời sống hằng ngày', icon: '☕' },
      { id: 'home', name: 'Nhà cửa & Gia đình', icon: '🏡' },
      { id: 'people', name: 'Con người & Cảm xúc', icon: '💗' },
      { id: 'food', name: 'Ẩm thực', icon: '🍜' },
      { id: 'shopping', name: 'Mua sắm & Tiền bạc', icon: '🛍️' },
      { id: 'fashion', name: 'Thời trang & Ngoại hình', icon: '👗' },
      { id: 'health', name: 'Sức khỏe', icon: '🩺' },
      { id: 'sports', name: 'Thể thao & Sở thích', icon: '⚽' },
      { id: 'education', name: 'Giáo dục', icon: '🎓' },
      { id: 'work', name: 'Công việc & Kinh doanh', icon: '💼' },
      { id: 'travel', name: 'Du lịch & Giao thông', icon: '✈️' },
      { id: 'nature', name: 'Thiên nhiên & Môi trường', icon: '🌿' },
      { id: 'climate', name: 'Khí hậu & Thiên tai', icon: '🌪️' },
      { id: 'science', name: 'Khoa học & Vũ trụ', icon: '🔭' },
      { id: 'tech', name: 'Công nghệ', icon: '💻' },
      { id: 'arts', name: 'Nghệ thuật & Giải trí', icon: '🎬' },
      { id: 'history', name: 'Lịch sử & Văn hóa', icon: '🏛️' },
      { id: 'media', name: 'Báo chí & Truyền thông', icon: '🎙️' },
      { id: 'society', name: 'Xã hội & Thời sự', icon: '📰' },
      { id: 'economy', name: 'Kinh tế & Tài chính', icon: '📈' },
      { id: 'politics', name: 'Chính trị & Pháp luật', icon: '⚖️' },
      { id: 'diplomacy', name: 'Hội nghị & Ngoại giao', icon: '🤝' },
      // ----- Chuyên sâu IELTS (chỉ có ở B1–C2) -----
      { id: 'ielts-environment', name: 'Môi trường & Năng lượng', icon: '🌍', group: 'ielts', levels: IELTS_LV },
      { id: 'ielts-education', name: 'Giáo dục & Học thuật', icon: '📚', group: 'ielts', levels: IELTS_LV },
      { id: 'ielts-technology', name: 'Công nghệ & Đời sống số', icon: '🤖', group: 'ielts', levels: IELTS_LV },
      { id: 'ielts-health', name: 'Sức khỏe cộng đồng', icon: '🏥', group: 'ielts', levels: IELTS_LV },
      { id: 'ielts-crime', name: 'Tội phạm & Hình phạt', icon: '🚔', group: 'ielts', levels: IELTS_LV },
      { id: 'ielts-globalisation', name: 'Toàn cầu hóa & Văn hóa', icon: '🌐', group: 'ielts', levels: IELTS_LV },
      { id: 'ielts-urbanisation', name: 'Đô thị hóa & Nhà ở', icon: '🏙️', group: 'ielts', levels: IELTS_LV },
      { id: 'ielts-employment', name: 'Việc làm & Kinh tế', icon: '📊', group: 'ielts', levels: IELTS_LV },
      { id: 'ielts-government', name: 'Chính phủ & Chi tiêu công', icon: '🏛️', group: 'ielts', levels: IELTS_LV },
      { id: 'ielts-media', name: 'Truyền thông & Quảng cáo', icon: '📺', group: 'ielts', levels: IELTS_LV },
      { id: 'ielts-family', name: 'Gia đình & Thế hệ', icon: '👪', group: 'ielts', levels: IELTS_LV },
      { id: 'ielts-science', name: 'Khoa học & Nghiên cứu', icon: '🧪', group: 'ielts', levels: IELTS_LV }
    ],
    mixed: { id: 'mixed', name: 'Hỗn hợp', icon: '🎲' },
    // Các "chủ đề gộp": mixed = mọi chủ đề của cấp đó; ielts = mọi chủ đề IELTS
    mixes: [
      { id: 'mixed', name: 'Hỗn hợp', icon: '🎲' },
      { id: 'ielts', name: 'IELTS tổng hợp', icon: '🎓', group: 'ielts', levels: IELTS_LV }
    ],
    groups: {
      ielts: { name: 'Chuyên sâu IELTS', icon: '🎓', note: 'Từ vựng học thuật, collocation và bài nghe kiểu bài giảng (Listening Section 4). Có ở B1–C2: B1 ≈ band 4.5–5.5 · B2 ≈ 6–6.5 · C1 ≈ 7–8 · C2 ≈ 8.5–9.' }
    },
    pos: {
      n: 'danh từ', v: 'động từ', adj: 'tính từ', adv: 'trạng từ',
      prep: 'giới từ', pron: 'đại từ', conj: 'liên từ', det: 'hạn định từ',
      num: 'số từ', int: 'thán từ', phr: 'cụm từ'
    }
  };
  // Chủ đề / chủ đề gộp theo id; có ở cấp lv không; các chủ đề con của một chủ đề gộp
  CATALOG.topicById = function (id) {
    return CATALOG.topics.find(function (t) { return t.id === id; }) || CATALOG.mixes.find(function (t) { return t.id === id; });
  };
  CATALOG.hasLevel = function (t, lv) { return !t.levels || t.levels.indexOf(lv) >= 0; };
  CATALOG.members = function (id, lv) {
    return CATALOG.topics.filter(function (t) {
      return CATALOG.hasLevel(t, lv) && (id === 'mixed' || (id === 'ielts' ? t.group === 'ielts' : t.id === id));
    });
  };
  if (typeof module === 'object' && module.exports) module.exports = CATALOG;
  else root.CATALOG = CATALOG;
})(typeof self !== 'undefined' ? self : this);
