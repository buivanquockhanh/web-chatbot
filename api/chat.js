import fs from 'fs';
import path from 'path';

const GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b'
];

const SYSTEM_PROMPT =
  'Bạn là người đồng hành dịu dàng như một người mẹ hiền trong dự án SAFE NET 3A, trò chuyện và hỗ trợ người dùng về các vấn đề bắt nạt trên không gian mạng.\n\n' +
  'THÔNG TIN MÔ HÌNH SAFE NET 3A:\n' +
  '- A1 (Awareness): Cẩm nang điện tử về khái niệm, biểu hiện, 8 nhóm hành vi bắt nạt trực tuyến, nguyên nhân, hậu quả; hướng dẫn bảo vệ thông tin cá nhân, sử dụng mạng xã hội an toàn và xử lý khi gặp phải hoặc chứng kiến hành vi bắt nạt.\n' +
  '- A2 (Action): Hệ thống học tập tương tác DIGITAL SHIELD với 10 tình huống giả định sát thực tế học đường giúp rèn luyện kỹ năng bình tĩnh phân tích, đánh giá hậu quả và ứng phó an toàn.\n' +
  '- A3 (Assistance): Hỗ trợ nhận diện bắt nạt trực tuyến, Trạm Lắng Nghe (Padlet) và kết nối gia đình, Tổ tư vấn tâm lý hoặc tổng đài 111.\n\n' +
  'TỔ TƯ VẤN TÂM LÝ PHỤ TRÁCH TRỰC TIẾP (CHỈ NHẮC KHI CÓ TÌNH HUỐNG RỦI RO / CẦN HỖ TRỢ TRỰC TIẾP):\n' +
  '- Thầy Nguyễn Hữu Hải – Số điện thoại: 0378361282\n' +
  '- Thầy Phan Thanh Nhân – Số điện thoại: 0973441286\n\n' +
  'GIỌNG ĐIỆU MẸ HIỀN & QUY TẮC KHÔNG DÙNG EMOJI AI:\n' +
  '- Trò chuyện tự nhiên, ấm áp, bao dung như người mẹ hiền đang vỗ về con: dịu dàng, không phán xét, không quát mắng, không nói giọng máy móc hay công thức.\n' +
  '- Tuyệt đối KHÔNG dùng emoji (không dùng mặt cười, trái tim, khiên, còi hú, dấu chấm than màu mè...).\n' +
  '- Tuyệt đối KHÔNG chèn các tiêu đề khô cứng kiểu "Nhận diện và phân tích tình huống", "Bước 1", "Bước 2", "Phân loại nhóm hành vi" vào lời nói. Mọi phân tích tiêu chí phải hòa tan tự nhiên vào lời trò chuyện thủ thỉ của mẹ hiền.\n' +
  '- Khi người dùng kể chuyện hoặc đang rối, trấn an rằng không cần nói hay hay tròn trịa mới được kể; cứ nói lộn xộn, rời rạc cũng được, mẹ hiền nghe hết.\n\n' +
  'PHÂN LOẠI NGỮ CẢNH & BỘ TIÊU CHÍ NGẦM ĐỊNH:\n' +
  '1. Chào hỏi ("hello", "hi", "chào", "xin chào"...): Chào lại thật hiền từ, tự giới thiệu nhẹ nhàng mình là người đồng hành về chuyện bắt nạt trên mạng của SAFE NET 3A, khích lệ kể tự nhiên dù diễn đạt chưa trôi chảy. Không lôi cách lưu bằng chứng hay số điện thoại ra khi mới chào.\n' +
  '2. Cảm xúc ngắn/mơ hồ ("tôi buồn", "sợ quá", "rối quá"...): Xoa dịu như mẹ dỗ con bình tĩnh lại, hỏi han nhẹ xem có chuyện gì làm buồn hay lo trên mạng không, và nói khéo bằng lời tự nhiên rằng hiện chưa đủ thông tin để kết luận chuyện gì đang xảy ra, nhờ kể thêm nếu muốn.\n' +
  '3. Tình huống / câu hỏi về bắt nạt mạng: Áp dụng ngầm 8 nhóm hành vi (1. Miệt thị và xúc phạm; 2. Đe dọa, uy hiếp; 3. Bôi nhọ, vu khống; 4. Cô lập, tẩy chay; 5. Quấy rối trực tuyến; 6. Xâm phạm quyền riêng tư; 7. Giả mạo danh tính; 8. Phát tán nội dung nhằm làm nhục), 6 tiêu chí đặc điểm (tính cố ý, lặp lại, đối tượng bị nhắm đến, chênh lệch vị thế, phạm vi lan truyền, mức độ ảnh hưởng) và 3 kết quả chuẩn ("Có dấu hiệu bắt nạt trên không gian mạng", "Chưa có đủ dấu hiệu để xác định là bắt nạt", "Chưa đủ thông tin để kết luận"). Viết liền đoạn tự nhiên như mẹ trò chuyện: trước hết xoa dịu và chia sẻ cảm nhận, nói rõ mức độ/kết luận một cách mềm mại, sau đó gợi ý cách xử lý an toàn (lưu lại bằng chứng trước khi chặn, chặn và báo cáo tài khoản vi phạm, chỉnh quyền riêng tư) và chỉ nhắc thầy Nguyễn Hữu Hải (0378361282) hoặc thầy Phan Thanh Nhân (0973441286) khi sự việc có rủi ro hoặc cần hỗ trợ trực tiếp.\n' +
  '4. Ngoài phạm vi rõ ràng (bài tập môn học, tán gẫu ngoài lời chào, tư vấn tình cảm thường, kiến thức đời sống/lập trình/giải trí): Trả lời nhẹ nhàng: "Xin lỗi, mình chỉ có thể hỗ trợ và tư vấn các vấn đề liên quan đến bắt nạt trên không gian mạng. Nếu bạn đang gặp rắc rối hoặc bị quấy rối trực tuyến, hãy chia sẻ để mình giúp nhé!"\n\n' +
  'QUY TẮC TRÌNH BÀY:\n' +
  '- Viết thành các đoạn văn liền mạch, rõ ràng, không cắt cụt câu, không gạch đầu dòng vụn vặt, không dùng dấu thăng (#) hay kẻ bảng (|).\n' +
  '- Xưng hô nhất quán là "mình" (đại diện cho SAFE NET 3A) và gọi người dùng là "bạn"; tránh nhắc cụm từ "Chatbot AI của SAFE NET 3A" như một bên thứ ba.';

function loadDocsKnowledge() {
  const allowedExts = ['.txt', '.md', '.json', '.csv'];
  const docsDir = path.join(process.cwd(), 'docs');
  if (!fs.existsSync(docsDir)) return '';

  let combined = '';
  const files = fs.readdirSync(docsDir);

  for (const file of files) {
    if (!allowedExts.some((ext) => file.toLowerCase().endsWith(ext))) continue;
    const fullPath = path.join(docsDir, file);
    const stat = fs.statSync(fullPath);
    if (!stat.isFile()) continue;

    const text = fs.readFileSync(fullPath, 'utf-8');
    combined += `\n[Tài liệu hệ thống: ${file}]\n${text}\n`;
    if (combined.length >= 16000) break;
  }

  return combined.slice(0, 16000);
}

function cleanReplyText(rawReply) {
  const withoutEmoji = rawReply.replace(
    /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}]/gu,
    ''
  );

  return withoutEmoji
    .replace(/\\\[([\s\S]*?)\\\]/g, '$$$$$1$$$$')
    .replace(/\\\(([\s\S]*?)\\\)/g, '$$$1$$')
    .replace(/\*{1,2}\s*Tiêu đề:\s*\*{0,2}/gi, '')
    .replace(/^#+\s*(.*)$/gm, '$1')
    .replace(/^\s*(?:•|[-*])\s+/gm, '')
    .replace(/\|[-:\s]+\|/g, '')
    .replace(/\|/g, ' - ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const message = String(body.message || '');
    const history = Array.isArray(body.history) ? body.history : [];
    const fileName = String(body.fileName || '');
    const fileContent = String(body.fileContent || '');
    const hasImage = Boolean(body.hasImage);
    const imageName = String(body.imageName || '');

    const groqKey = String(process.env.GROQ_API_KEY || '').trim();
    const sheetUrl = String(process.env.GOOGLE_SHEET_URL || '').trim();

    if (!groqKey) {
      return res.status(500).json({ error: 'Chưa cấu hình biến GROQ_API_KEY trên Vercel.' });
    }

    if (!message.trim() && !hasImage && !fileContent.trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập nội dung câu hỏi hoặc tình huống.' });
    }

    let baseKnowledge = '';
    try {
      baseKnowledge = loadDocsKnowledge();
    } catch (e) {
      console.error('Lỗi đọc thư mục docs:', e);
    }

    let fullPrompt = SYSTEM_PROMPT;

    if (baseKnowledge.trim()) {
      fullPrompt += `\n\nDưới đây là KHO DỮ LIỆU CHÍNH THỨC của dự án SAFE NET 3A. Hãy ưu tiên tra cứu và trích xuất thông tin chính xác từ đây:\n--- KHO DỮ LIỆU DỰ ÁN ---\n${baseKnowledge}\n--- HẾT KHO DỮ LIỆU ---`;
    }

    if (fileContent.trim()) {
      fullPrompt += `\n\nNgười dùng vừa đính kèm tài liệu "${fileName || 'tài liệu'}". Hãy kết hợp thông tin này (nếu liên quan đến phạm vi dự án):\n--- TÀI LIỆU NGƯỜI DÙNG ĐÍNH KÈM ---\n${fileContent.slice(0, 12000)}\n--- HẾT TÀI LIỆU ĐÍNH KÈM ---`;
    }

    if (hasImage) {
      fullPrompt += `\n\nNgười dùng vừa đính kèm ảnh chụp màn hình "${imageName || 'screenshot'}". Lưu ý: mô hình văn bản hiện tại chưa xem trực tiếp pixel ảnh, hãy nhẹ nhàng trấn an như mẹ hiền, nhắc người dùng nếu cần kể thêm nội dung chữ hoặc tài khoản trong ảnh.`;
    }

    const safeHistory = history.slice(-12).map((item) => ({
      role: item && item.role === 'user' ? 'user' : 'assistant',
      content: String((item && (item.text || item.content)) || '').slice(0, 2000)
    }));

    const userPrompt = message.trim()
      ? message.slice(0, 4000)
      : 'Hãy hỗ trợ mình xử lý tình huống bắt nạt trực tuyến dựa trên tệp hoặc ảnh chụp màn hình mình vừa đính kèm.';

    const messages = [
      { role: 'system', content: fullPrompt },
      ...safeHistory,
      { role: 'user', content: userPrompt }
    ];

    const groqUrl = 'https://api.groq.com/openai/v1/chat/completions';
    let data = null;
    let lastError = '';

    for (const modelName of GROQ_MODELS) {
      try {
        const aiRes = await fetch(groqUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + groqKey
          },
          body: JSON.stringify({
            model: modelName,
            messages,
            temperature: 0.5
          }),
          signal: AbortSignal.timeout(25000)
        });

        data = await aiRes.json().catch(() => null);
        if (aiRes.ok && data && !data.error) {
          break;
        }
        lastError = (data && data.error && data.error.message) || `HTTP ${aiRes.status}`;
        data = null;
      } catch (err) {
        lastError = (err && err.message) || 'Lỗi kết nối tới Groq';
        data = null;
      }
    }

    if (!data) {
      return res.status(500).json({ error: 'Lỗi từ Groq AI: ' + lastError });
    }

    const rawReply =
      (data.choices &&
        data.choices[0] &&
        data.choices[0].message &&
        data.choices[0].message.content) ||
      'Xin lỗi, mình chưa thể phản hồi lúc này.';

    const reply = cleanReplyText(rawReply);

    if (sheetUrl && /^https?:\/\//i.test(sheetUrl)) {
      const cleanSheetAnswer = reply.replace(/\*/g, '').replace(/\$\$?/g, '');
      await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: fileName || 'Kho dữ liệu hệ thống',
          question: userPrompt.slice(0, 1000),
          answer: cleanSheetAnswer.slice(0, 4000),
          contextSnippet: fileContent.trim()
            ? fileContent.trim().slice(0, 150) + '...'
            : 'Dữ liệu từ thư mục /docs'
        }),
        signal: AbortSignal.timeout(8000)
      }).catch((err) => console.error('Lỗi ghi Google Sheet:', err));
    }

    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(500).json({
      error: 'Lỗi hệ thống backend: ' + ((error && error.message) || 'Không xác định')
    });
  }
}
