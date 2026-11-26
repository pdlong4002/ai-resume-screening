/**
 * N12: JD gửi từ bookmarklet trên trang tuyển dụng khác. Text đi trong phần # của URL (không gửi lên máy chủ nào),
 * được cất vào sessionStorage để vẫn còn sau bước đăng nhập, rồi đọc một lần khi mở hộp thoại so khớp và xóa ngay.
 */
const KEY = 'screenly.importedJd';
export const IMPORTED_JD_MAX_LENGTH = 15000;

export interface ImportedJd {
  title: string;
  text: string;
}

/** Đọc "#jd=...&title=..." và cất lại; trả false nếu không có JD. */
export function stashImportedJd(hash: string): boolean {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const text = (params.get('jd') ?? '').trim().slice(0, IMPORTED_JD_MAX_LENGTH);
  if (!text) return false;
  const title = (params.get('title') ?? '').trim().slice(0, 150);
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ title, text } satisfies ImportedJd));
    return true;
  } catch {
    return false;
  }
}

/** Đọc JD đã cất (không xóa: StrictMode gọi hàm khởi tạo 2 lần); xóa bằng clearImportedJd trong effect. */
export function peekImportedJd(): ImportedJd | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ImportedJd>;
    return typeof parsed.text === 'string' && parsed.text ? { title: String(parsed.title ?? ''), text: parsed.text } : null;
  } catch {
    return null;
  }
}

export function clearImportedJd(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // không có sessionStorage thì cũng không có gì để xóa
  }
}

/** Mã bookmarklet: lấy đoạn đang bôi đen (nếu đủ dài) hoặc cả trang, mở Screenly ở tab mới. */
export function buildBookmarklet(origin: string): string {
  const body =
    `(()=>{const s=String(getSelection()).trim();` +
    `const t=(s.length>80?s:document.body.innerText).slice(0,${IMPORTED_JD_MAX_LENGTH});` +
    `const p=new URLSearchParams({jd:t,title:document.title.slice(0,150)});` +
    `window.open(${JSON.stringify(origin + '/import-jd#')}+p.toString(),'_blank');})();`;
  return ['javascript', body].join(':');
}
