/* Cấu hình dùng chung cho trình duyệt và cho script build (Node). */
(function (root) {
  var IELTS_LV = ['b1', 'b2', 'c1', 'c2'];
  var AI_LV = ['b2', 'c1', 'c2'];
  var CATALOG = {
    modes: [
      {
        id: 'type', name: 'Gõ theo từ', icon: '⌨️', source: 'vocab',
        desc: 'Chữ hiện dưới cá — gõ đúng để bắn. Bắn trúng sẽ hiện nghĩa (thẻ xanh), phiên âm và đọc to từ.'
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
        id: 'listen', name: 'Nghe điền từ', icon: '🎧', source: 'listen',
        desc: 'Máy đọc bản tin, thông báo, tin nhắn, bài nói, bài giảng… theo dạng bài nghe của đề Cambridge — bắn cá mang từ đúng để điền chỗ trống.'
      },
      {
        id: 'news', name: 'Giọng thật', icon: '🎙️', source: 'news',
        desc: 'Nghe bản ghi âm THẬT: bản tin VOA, phát biểu tại hội nghị thượng đỉnh khí hậu và Đại hội đồng Liên Hợp Quốc — bắn cá điền từ còn thiếu.'
      }
    ],
    levels: [
      // ielts: điểm IELTS tương đương (B1–C2 theo bảng CEFR của IELTS; A1–A2 là ước tính, có dấu ≈)
      { id: 'a1', name: 'A1', desc: 'Mới bắt đầu', exam: 'Starters · Movers', ielts: '≈ 2.0–2.5', points: 10 },
      { id: 'a2', name: 'A2', desc: 'Sơ cấp', exam: 'Flyers · A2 Key', ielts: '≈ 3.0–3.5', points: 15 },
      { id: 'b1', name: 'B1', desc: 'Trung cấp', exam: 'B1 Preliminary', ielts: '4.0–5.0', points: 20 },
      { id: 'b2', name: 'B2', desc: 'Trung cao cấp', exam: 'B2 First', ielts: '5.5–6.5', points: 25 },
      { id: 'c1', name: 'C1', desc: 'Cao cấp', exam: 'C1 Advanced', ielts: '7.0–8.0', points: 30 },
      { id: 'c2', name: 'C2', desc: 'Thành thạo', exam: 'C2 Proficiency', ielts: '8.5–9.0', points: 40 }
    ],
    topics: [
      { id: 'core', name: 'Từ cốt lõi', icon: '🔤' },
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
      { id: 'ielts-science', name: 'Khoa học & Nghiên cứu', icon: '🧪', group: 'ielts', levels: IELTS_LV },
      // ----- Chuyên sâu Công nghệ & AI (chỉ có ở B2–C2) -----
      { id: 'ai-ml', name: 'Học máy & Mạng nơ-ron', icon: '🧠', group: 'ai', levels: AI_LV },
      { id: 'ai-llm', name: 'Mô hình ngôn ngữ & AI tạo sinh', icon: '💬', group: 'ai', levels: AI_LV },
      { id: 'ai-research', name: 'Nghiên cứu AI tiên phong', icon: '🔬', group: 'ai', levels: AI_LV },
      { id: 'ai-infra', name: 'Dữ liệu, chip & hạ tầng', icon: '🖥️', group: 'ai', levels: AI_LV },
      { id: 'ai-software', name: 'Kỹ thuật phần mềm', icon: '⚙️', group: 'ai', levels: AI_LV },
      { id: 'ai-safety', name: 'An toàn & đạo đức AI', icon: '⚖️', group: 'ai', levels: AI_LV }
    ],
    mixed: { id: 'mixed', name: 'Hỗn hợp', icon: '🎲' },
    // Các "chủ đề gộp": mixed = mọi chủ đề của cấp đó; ielts / ai = mọi chủ đề của nhóm đó
    mixes: [
      { id: 'mixed', name: 'Hỗn hợp', icon: '🎲' },
      { id: 'ielts', name: 'IELTS tổng hợp', icon: '🎓', group: 'ielts', levels: IELTS_LV },
      { id: 'ai', name: 'Công nghệ & AI tổng hợp', icon: '🤖', group: 'ai', levels: AI_LV }
    ],
    groups: {
      ielts: { name: 'Chuyên sâu IELTS', icon: '🎓', note: 'Từ vựng học thuật, collocation; bài nghe kiểu bài giảng (Listening 4), giới thiệu địa điểm (Listening 2), bài luận mẫu (Writing 2) và bài nói mẫu (Speaking 2). Có ở B1–C2: B1 = band 4.0–5.0 · B2 = 5.5–6.5 · C1 = 7.0–8.0 · C2 = 8.5–9.0.' },
      ai: { name: 'Chuyên sâu Công nghệ & AI', icon: '🤖', note: 'Thuật ngữ chuyên ngành AI và công nghệ, tham khảo từ các bài nói, bài báo và tài liệu công khai của Yann LeCun, Meta AI và Google (trò chơi không liên kết với các bên này). Bài nghe kiểu bài giảng, podcast, phỏng vấn và thảo luận nhóm. Có ở B2–C2: B2 = thuật ngữ nền tảng · C1 = kỹ thuật cốt lõi · C2 = nghiên cứu chuyên sâu.' }
    },
    // Dạng bài nghe (trường "type" của bài) — mô phỏng các phần thi Listening của Cambridge/IELTS
    genres: {
      news: ['📰', 'Bản tin'], announce: ['📢', 'Thông báo'], message: ['📞', 'Tin nhắn thoại'],
      talk: ['🗣️', 'Bài nói'], radio: ['📻', 'Chương trình radio'], podcast: ['🎧', 'Podcast'],
      story: ['📖', 'Câu chuyện'], guide: ['🧭', 'Hướng dẫn viên'], ad: ['🛍️', 'Quảng cáo'],
      weather: ['🌦️', 'Dự báo thời tiết'], review: ['⭐', 'Bài nhận xét'], speech: ['🎤', 'Bài phát biểu'],
      lecture: ['🎓', 'Bài giảng (IELTS Listening 4)'], essay: ['✍️', 'Bài luận mẫu (IELTS Writing 2)'],
      longturn: ['🗨️', 'Bài nói mẫu (IELTS Speaking 2)'], tour: ['🏛️', 'Giới thiệu địa điểm (IELTS Listening 2)'],
      documentary: ['🎞️', 'Lời bình phim tài liệu'], vlog: ['📹', 'Vlog'], diary: ['📔', 'Nhật ký'],
      // hội thoại nhiều giọng (cần trường "sp") — danh sách ở dialogueGenres
      conversation: ['💬', 'Hội thoại'], interview: ['🎙️', 'Phỏng vấn'],
      enquiry: ['☎️', 'Hỏi thông tin (IELTS Listening 1)'], discussion: ['👥', 'Thảo luận (IELTS Listening 3)'],
      debate: ['⚖️', 'Tranh luận'], phone: ['📱', 'Cuộc gọi điện thoại'], quiz: ['❓', 'Đố vui (gameshow)']
    },
    dialogueGenres: ['conversation', 'interview', 'enquiry', 'discussion', 'debate', 'phone', 'quiz'],
    // Dạng bài Giọng thật: trường "fmt" của bài (mặc định theo "kind": news → bản tin, conf → phát biểu)
    clipFmts: {
      news: ['📻', 'Bản tin'], conf: ['🎤', 'Phát biểu · họp báo'], podcast: ['🎧', 'Podcast'],
      interview: ['🎙️', 'Phỏng vấn'], story: ['📖', 'Truyện đọc'], speech: ['🏛️', 'Diễn văn lịch sử'],
      lesson: ['🧑‍🏫', 'Bài học tiếng Anh'], doc: ['🎞️', 'Phóng sự · tài liệu']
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
      return CATALOG.hasLevel(t, lv) && (id === 'mixed' || (CATALOG.groups[id] ? t.group === id : t.id === id));
    });
  };
  if (typeof module === 'object' && module.exports) module.exports = CATALOG;
  else root.CATALOG = CATALOG;
})(typeof self !== 'undefined' ? self : this);
