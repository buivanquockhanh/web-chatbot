import fs from 'fs';
import path from 'path';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = req.body || {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const history = Array.isArray(body.history) ? body.history : [];
    const fileName = typeof body.fileName === 'string' ? body.fileName : '';
    const fileContent = typeof body.fileContent === 'string' ? body.fileContent : '';
    const hasImage = Boolean(body.hasImage);
    const imageName = typeof body.imageName === 'string' ? body.imageName : '';

    const groqKey = (process.env.GROQ_API_KEY || '').trim();
    const sheetUrl = (process.env.GOOGLE_SHEET_URL || '').trim();

    if (!groqKey) {
      return res.status(500).json({ error: 'Chưa cấu hình biến GROQ_API_KEY trên Vercel.' });
    }

    if (!message && !hasImage) {
      return res.status(400).json({ error: 'Nội dung tin nhắn đang trống.' });
    }

    const effectiveMessage = message || ('Người dùng gửi ảnh chụp màn hình: ' + (imageName || 'ảnh đính kèm'));
    const asksContactInfo = /(số điện thoại|sdt|sđt|liên hệ|số thầy|điện thoại thầy|kết nối thầy|gọi thầy)/i.test(effectiveMessage);

    let baseKnowledge = '';
    try {
      const docsDir = path.join(process.cwd(), 'docs');
      if (fs.existsSync(docsDir)) {
        const files = fs.readdirSync(docsDir);
        for (const f of files) {
          if (f.endsWith('.txt') || f.endsWith('.md') || f.endsWith('.json') || f.endsWith('.csv')) {
            const fullPath = path.join(docsDir, f);
            const text = fs.readFileSync(fullPath, 'utf-8');
            baseKnowledge += '\n[Tài liệu hệ thống: ' + f + ']\n' + text + '\n';
          }
        }
      }
    } catch (e) {
      console.error('Lỗi đọc thư mục docs:', e);
    }

    const contactRuleLine = asksContactInfo
      ? '- Thông tin liên hệ Tổ tư vấn tâm lý (người dùng đang hỏi cách liên hệ/số điện thoại): thầy Nguyễn Hữu Hải (0378361282), thầy Phan Thanh Nhân (0973441286).\n'
      : '- KHÔNG ĐƯỢC đưa số điện thoại của thầy Nguyễn Hữu Hải hay thầy Phan Thanh Nhân khi người dùng không hỏi số điện thoại. Chỉ nhắc tên thầy Nguyễn Hữu Hải và thầy Phan Thanh Nhân khi thực sự cần gợi ý người hỗ trợ sau ba mẹ.\n';

    let systemPrompt =
      'Bạn là trợ lý AI giáo dục và tâm lý học đường của dự án SAFE NET 3A (Trường THPT Mộ Đức).\n' +
      'THÔNG TIN MÔ HÌNH SAFE NET 3A:\n' +
      '- A1 (Awareness · Nhận diện): Cẩm nang điện tử về khái niệm, biểu hiện, 8 nhóm hành vi bắt nạt trực tuyến phổ biến, 6 đặc điểm hành vi, nguyên nhân, hậu quả; hướng dẫn bảo vệ thông tin cá nhân, sử dụng mạng xã hội an toàn và xử lý khi gặp phải hoặc chứng kiến hành vi bắt nạt.\n' +
      '- A2 (Action · Hành động): Hệ thống học tập tương tác DIGITAL SHIELD với 10 tình huống giả định sát thực tế học đường giúp rèn luyện kỹ năng bình tĩnh phân tích, đánh giá hậu quả và ứng phó an toàn.\n' +
      '- A3 (Assistance · Hỗ trợ): Website SAFE NET 3A tích hợp Chatbot AI hỗ trợ nhận diện Cyberbullying, tâm lý học đường, học tập; kết hợp PADLET tâm sự kín (Trạm Lắng Nghe) và kết nối ba mẹ/gia đình, thầy cô THPT Mộ Đức (Tổ tư vấn tâm lý: thầy Nguyễn Hữu Hải và thầy Phan Thanh Nhân), bạn bè đáng tin cậy hoặc tổng đài 111.\n' +
      contactRuleLine + '\n' +
      'BỘ TIÊU CHÍ NHẬN DIỆN BẮT NẠT TRÊN KHÔNG GIAN MẠNG:\n' +
      '- 8 nhóm hành vi: (1) Miệt thị và xúc phạm; (2) Đe dọa, uy hiếp; (3) Bôi nhọ, vu khống; (4) Cô lập, tẩy chay; (5) Quấy rối trực tuyến; (6) Xâm phạm quyền riêng tư; (7) Giả mạo danh tính; (8) Phát tán nội dung nhằm làm nhục.\n' +
      '- 6 đặc điểm phân tích hành vi: Tính cố ý; Tính thường xuyên và lặp lại; Đối tượng bị nhắm đến; Sự chênh lệch vị thế; Phạm vi lan truyền; Mức độ ảnh hưởng.\n' +
      '- 3 kết quả nhận diện bắt buộc (chỉ chọn 1 kết quả bám sát dữ kiện, không suy đoán/quy kết khi thiếu cơ sở):\n' +
      '  + Có dấu hiệu bắt nạt trên không gian mạng\n' +
      '  + Chưa có đủ dấu hiệu để xác định là bắt nạt\n' +
      '  + Chưa đủ thông tin để kết luận\n\n' +
      'QUY TẮC TRÌNH BÀY VÀ HỖ TRỢ TỰ NHIÊN:\n' +
      '1. Viết thành 2–3 đoạn văn ngắn gọn, liền mạch, dịu dàng, tự nhiên như đang trò chuyện vỗ về (tránh câu chữ gượng gạo, sáo rỗng). KHÔNG gạch ý, KHÔNG dùng dấu chấm tròn (•), gạch đầu dòng (-, *), đánh số liệt kê, dấu thăng (#) hay kẻ bảng (|).\n' +
      '2. Thể hiện rõ căn cứ nhận diện: dấu hiệu và đặc điểm hành vi (tính cố ý, lặp lại, đối tượng, vị thế, phạm vi lan truyền), nhóm hành vi (nếu có), chọn đúng 1 trong 3 kết quả nhận diện, và nêu thông tin còn thiếu nếu chưa đủ dữ kiện.\n' +
      '3. Khi tình huống có dấu hiệu rủi ro/bắt nạt hoặc khi người dùng hỏi cách xử lý và cần tìm người hỗ trợ, hãy gợi ý lưu bằng chứng trước khi chặn hoặc báo cáo; nếu cần người đồng hành thì ưu tiên chia sẻ nhờ ba mẹ hỗ trợ trước, rồi mới tới thầy cô (chỉ nêu tên thầy Nguyễn Hữu Hải và thầy Phan Thanh Nhân khi không hỏi số điện thoại) và bạn bè đáng tin cậy (hoặc tổng đài 111 nếu khẩn cấp). Nếu câu hỏi chỉ mang tính tìm hiểu khái niệm hoặc chưa cần tìm người hỗ trợ ngay, không gượng ép liệt kê đầy đủ mọi người.\n' +
      '4. Độ dài gọn gàng khoảng 110–150 từ, kết thúc bằng một lời động viên nhẹ nhàng, chân thành.\n' +
      '5. Với công thức toán, lý, hóa: Đặt trong cặp dấu $...$ hoặc $$...$$.\n' +
      '6. Xưng hô nhất quán là mình (đại diện cho SAFE NET 3A) và gọi học sinh là bạn; không nhắc Chatbot AI của SAFE NET 3A như bên thứ ba.';

    if (baseKnowledge.trim()) {
      systemPrompt += '\n\nDưới đây là KHO DỮ LIỆU CHÍNH THỨC của dự án SAFE NET 3A:\n--- KHO DỮ LIỆU DỰ ÁN ---\n' + baseKnowledge.slice(0, 20000) + '\n--- HẾT KHO DỮ LIỆU ---';
    }

    if (fileContent) {
      systemPrompt += '\n\nNgười dùng đính kèm tài liệu "' + fileName + '":\n--- TÀI LIỆU ĐÍNH KÈM ---\n' + fileContent.slice(0, 15000) + '\n--- HẾT TÀI LIỆU ĐÍNH KÈM ---';
    }

    if (hasImage) {
      systemPrompt += '\n\nLưu ý: Người dùng gửi ảnh chụp màn hình (' + (imageName || 'ảnh đính kèm') + ') ở giao diện để lưu bằng chứng hoặc đối chiếu tình huống bắt nạt mạng; hãy nhắc lưu bằng chứng trước khi chặn/báo cáo, và nếu cần hỗ trợ thì nhờ ba mẹ trước rồi mới tới thầy cô, bạn bè.';
    }

    const safeHistory = history.slice(-16).map(function(item) {
      return {
        role: item && item.role === 'user' ? 'user' : 'assistant',
        content: String((item && (item.text || item.content)) || '')
      };
    });

    const messages = [{ role: 'system', content: systemPrompt }].concat(safeHistory, [
      { role: 'user', content: effectiveMessage }
    ]);

    const groqUrl = 'https://api.groq.com/openai/v1/chat/completions';
    const groqModels = [
      'openai/gpt-oss-120b',
      'qwen/qwen3.8-27b',
      'openai/gpt-oss-20b'
    ];

    let data = null;
    let lastError = '';

    for (let i = 0; i < groqModels.length; i++) {
      const modelName = groqModels[i];
      try {
        const aiRes = await fetch(groqUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + groqKey
          },
          body: JSON.stringify({
            model: modelName,
            messages: messages,
            temperature: 0.45
          })
        });

        const jsonData = await aiRes.json().catch(function() { return {}; });
        if (aiRes.ok && !jsonData.error && Array.isArray(jsonData.choices) && jsonData.choices.length > 0) {
          data = jsonData;
          break;
        }
        lastError = (jsonData.error && jsonData.error.message) || ('HTTP ' + aiRes.status);
      } catch (fetchErr) {
        lastError = (fetchErr && fetchErr.message) || 'Lỗi kết nối tới Groq API';
      }
    }

    if (!data) {
      return res.status(500).json({ error: 'Lỗi từ Groq AI: ' + (lastError || 'Không nhận được phản hồi hợp lệ.') });
    }

    const firstChoice = data.choices && data.choices[0];
    const rawReply = (firstChoice && firstChoice.message && firstChoice.message.content) || 'Xin lỗi, AI chưa thể phản hồi lúc này.';

    let cleanedReply = String(rawReply)
      .replace(/\\\[([\s\S]*?)\\\]/g, '$$$$$1$$$$')
      .replace(/\\\(([\s\S]*?)\\\)/g, '$$$1$$')
      .replace(/^#+\s*/gm, '')
      .replace(/^\s*(?:\d+[.)]|[•\-*])\s+/gm, '')
      .replace(/•/g, '')
      .replace(/\|[-:\s]+\|/g, '')
      .replace(/\|/g, ' - ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (!asksContactInfo) {
      cleanedReply = cleanedReply
        .replace(/(?:qua\s+số|số\s*(?:điện\s*thoại|sđt|sdt)?|liên\s*hệ)?\s*[:\-–(]?\s*0?378\s*[.\-\s]?361\s*[.\-\s]?282\s*\)?/gi, '')
        .replace(/(?:qua\s+số|số\s*(?:điện\s*thoại|sđt|sdt)?|liên\s*hệ)?\s*[:\-–(]?\s*0?973\s*[.\-\s]?441\s*[.\-\s]?286\s*\)?/gi, '')
        .replace(/\s+hoặc\s+(?=[.,;!?]|$)/gi, '')
        .replace(/\s+,/g, ',')
        .replace(/\s+\./g, '.')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }

    if (sheetUrl && sheetUrl.startsWith('http')) {
      const cleanSheetAnswer = cleanedReply.replace(/\*/g, '').replace(/\$\$?/g, '');
      fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: fileName || 'Kho dữ liệu hệ thống',
          question: effectiveMessage,
          answer: cleanSheetAnswer,
          contextSnippet: fileContent ? fileContent.slice(0, 150) + '...' : 'Dữ liệu từ thư mục /docs'
        })
      }).catch(function(err) {
        console.error('Lỗi ghi Google Sheet:', err);
      });
    }

    return res.status(200).json({ reply: cleanedReply });
  } catch (error) {
    return res.status(500).json({ error: 'Lỗi hệ thống backend: ' + (error && error.message ? error.message : String(error)) });
  }
}
