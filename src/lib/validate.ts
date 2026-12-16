/** Kiểm tra dữ liệu form — hàm thuần, có kiểm thử trong tests/validate.test.ts. */

/** Trả về thông báo lỗi tiếng Việt, hoặc null nếu hợp lệ. */
export function validateEmail(email: string): string | null {
  const e = email.trim();
  if (!e) return 'Bạn chưa nhập email.';
  if (/\s/.test(e)) return 'Email không được chứa khoảng trắng.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return 'Email chưa đúng định dạng (ví dụ: ten@gmail.com).';
  return null;
}

/** Mật khẩu tối thiểu 6 ký tự (giới hạn mặc định của Supabase Auth). */
export function validatePassword(password: string): string | null {
  if (!password) return 'Bạn chưa nhập mật khẩu.';
  if (password.length < 6) return 'Mật khẩu cần ít nhất 6 ký tự.';
  if (password.length > 72) return 'Mật khẩu tối đa 72 ký tự.';
  return null;
}
