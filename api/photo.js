/**
 * 사진 중계 — 앱이 같은 주소(/api/photo)로 Firebase Storage 사진을 받아오게 합니다.
 * Storage는 다른 주소에서 사진을 '그림으로 합성'하는 것을 막고 있어서(CORS),
 * 저장·공유 이미지를 만들 때 배경 사진이 빠지는 문제를 Firebase 설정 변경 없이 해결합니다.
 * 사용법: /api/photo?u=<Firebase Storage 다운로드 주소>
 * 이 프로젝트 버킷의 사진만 중계합니다. 비밀값은 쓰지 않습니다.
 */
const ALLOWED_PREFIX = 'https://firebasestorage.googleapis.com/v0/b/photo-and-bible.firebasestorage.app/o/';
const MAX_BYTES = 4 * 1024 * 1024;

module.exports = async (req, res) => {
  const u = String(req.query.u || '');
  if (!u.startsWith(ALLOWED_PREFIX)) return res.status(400).json({ error: '허용되지 않은 주소' });
  try {
    const r = await fetch(u);
    if (!r.ok) return res.status(r.status).end();
    const type = r.headers.get('content-type') || '';
    if (!type.startsWith('image/')) return res.status(415).end();
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX_BYTES) return res.status(413).end();
    res.setHeader('Content-Type', type);
    // 주소마다 토큰이 달라 내용이 바뀌지 않으므로 길게 캐시
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=31536000, immutable');
    return res.status(200).send(buf);
  } catch (e) {
    return res.status(502).end();
  }
};
