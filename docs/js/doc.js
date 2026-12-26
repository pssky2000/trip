// 확인서 파일: PDF는 넣을 때 한 번 그림으로 바꿔 둔다. 그러면 인터넷 없이도, 어느 폰에서나 앱 안에서 바로 열린다
const LIB = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/', MAX = 20;
const jpg = (c, q = .86) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('그림을 만들지 못함')), 'image/jpeg', q));
let lib;
const pdfjs = () => lib || (lib = import(LIB + 'build/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = LIB + 'build/pdf.worker.min.mjs'; return m; }).catch(e => { lib = null; throw e; }));
// → {pages:[그림], text, more}
export async function openFile(file) {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    const L = await pdfjs(), task = L.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false, cMapUrl: LIB + 'cmaps/', cMapPacked: true, standardFontDataUrl: LIB + 'standard_fonts/' }), d = await task.promise, pages = []; let text = '';
    try {
      for (let n = 1; n <= Math.min(d.numPages, MAX); n++) {
        const p = await d.getPage(n), v0 = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: Math.min(3, 1500 / v0.width) }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
        await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; pages.push(await jpg(c)); c.width = 0;
        text += (await p.getTextContent()).items.map(i => i.str + (i.hasEOL ? '\n' : ' ')).join('') + '\n';
      }
      return { pages, text, more: d.numPages > MAX };
    } finally { task.destroy(); }
  }
  const m = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 2400 / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k);
  c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); m.close(); return { pages: [await jpg(c)], text: '' };
}
// 사진 줄이기
export async function shrink(file, max, q) { const m = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, max / Math.max(m.width, m.height)), c = document.createElement('canvas'); c.width = Math.round(m.width * k); c.height = Math.round(m.height * k); c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); m.close(); return jpg(c, q); }
// 체험판 가짜 사진(그림)
export function fakePhoto(n) { const [a, b, c] = [['#8fc7ea', '#7fb36a', '#4f8a45'], ['#f6c08a', '#d98a6a', '#6f5a8c'], ['#a9d8e6', '#e9d9a8', '#5aa6b8'], ['#2f3560', '#5a4a86', '#e6b45a']][n % 4]; return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="${a}"/><circle cx="${90 + n * 55 % 230}" cy="80" r="30" fill="#fff6d8"/><path d="M0 200q100-70 210-20t190-30v150H0z" fill="${b}"/><path d="M0 250q130-50 400-10v60H0z" fill="${c}"/><text x="200" y="285" font-size="18" text-anchor="middle" fill="#fff" font-family="sans-serif">예시 사진</text></svg>`)}`; }
// 체험판 가짜 확인서
export async function fakeDoc(v, who) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1000; c.height = 1300; g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 1300); g.fillStyle = '#ece7f4'; g.fillRect(0, 0, 1000, 170);
  g.fillStyle = '#2b2436'; g.font = '700 46px sans-serif'; g.fillText('예약 확인서 (예시)', 60, 105); let y = 270;
  for (const [a, b] of [['이름', who || '회원1 외 3명'], ['상품', v.title], ['예약번호', v.no], ...(v.rows || []), ['문의', '예시 번호']]) { g.font = '30px sans-serif'; g.fillStyle = '#77708a'; g.fillText(a, 60, y); g.fillStyle = '#2b2436'; g.font = '600 38px sans-serif'; g.fillText(b, 300, y); g.fillStyle = '#e4dfec'; g.fillRect(60, y + 34, 880, 2); y += 105; }
  g.font = '28px sans-serif'; g.fillStyle = '#77708a'; g.fillText('써 보기용으로 만든 가짜 확인서입니다.', 60, 1230); return jpg(c, .9);
}
