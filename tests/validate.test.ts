import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validateEmail, validatePassword } from '../src/lib/validate';

describe('Kiểm tra email', () => {
  it('Email hợp lệ được chấp nhận', () => {
    for (const e of ['ten@gmail.com', 'a.b@c.vn', 'user+tag@outlook.com']) {
      assert.equal(validateEmail(e), null, e);
    }
  });

  it('Email thiếu @, thiếu miền, có khoảng trắng bị chặn', () => {
    for (const e of ['', 'abc', 'abc@', '@gmail.com', 'a b@gmail.com', 'a@gmail', 'a@b.c']) {
      assert.notEqual(validateEmail(e), null, e);
    }
  });
});

describe('Kiểm tra mật khẩu', () => {
  it('Đủ 6 ký tự trở lên hợp lệ', () => {
    assert.equal(validatePassword('abc123'), null);
    assert.equal(validatePassword('mat-khau-dai-99'), null);
  });

  it('Trống, quá ngắn, quá dài bị chặn', () => {
    assert.notEqual(validatePassword(''), null);
    assert.notEqual(validatePassword('12345'), null);
    assert.notEqual(validatePassword('a'.repeat(73)), null);
  });
});
