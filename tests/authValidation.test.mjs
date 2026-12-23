import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EMAIL_REGEX,
  PASSWORD_REGEX,
  passwordProblem,
  validateRegisterForm,
} from '../src/features/auth/utils/validation.ts';

test('EMAIL_REGEX validates standard email formats', () => {
  const validEmails = [
    'customer@example.com',
    'elena.rostova@maison.vn',
    'user+tag@domain.co.uk',
    'firstname.lastname@company.org',
  ];

  for (const email of validEmails) {
    assert.equal(
      EMAIL_REGEX.test(email),
      true,
      `Should accept valid email: ${email}`,
    );
  }

  const invalidEmails = [
    '',
    'plainaddress',
    'missingatsign.com',
    '@nodomain.com',
    'user@.com',
    'user@domain..com',
  ];

  for (const email of invalidEmails) {
    assert.equal(
      EMAIL_REGEX.test(email),
      false,
      `Should reject invalid email: ${email}`,
    );
  }
});

test('PASSWORD_REGEX enforces length and character variety', () => {
  const validPasswords = [
    'Password123',
    'SecurePass1',
    'Abcdefg1',
    'Luxury2026!',
  ];

  for (const pwd of validPasswords) {
    assert.equal(
      PASSWORD_REGEX.test(pwd),
      true,
      `Should accept valid password: ${pwd}`,
    );
  }

  const invalidPasswords = [
    'alllowercase1', // missing uppercase
    'ALLUPPERCASE1', // missing lowercase
    'NoDigitsHere', // missing digit
  ];

  for (const pwd of invalidPasswords) {
    assert.equal(
      PASSWORD_REGEX.test(pwd),
      false,
      `Should reject invalid password: ${pwd}`,
    );
  }
});

test('validateRegisterForm flags missing required fields', () => {
  const emptyValues = {
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  };

  const errors = validateRegisterForm(emptyValues);

  assert.equal(errors.fullName, 'Vui lòng nhập họ tên.');
  assert.equal(errors.email, 'Vui lòng nhập email.');
  assert.equal(errors.password, 'Vui lòng nhập mật khẩu.');
  assert.equal(errors.confirmPassword, 'Vui lòng nhập lại mật khẩu.');
});

test('validateRegisterForm flags password mismatch', () => {
  const mismatchedValues = {
    fullName: 'Nguyen Van A',
    email: 'customer@example.com',
    password: 'Password123',
    confirmPassword: 'Password456',
  };

  const errors = validateRegisterForm(mismatchedValues);

  assert.equal(errors.fullName, undefined);
  assert.equal(errors.email, undefined);
  assert.equal(errors.password, undefined);
  assert.equal(errors.confirmPassword, 'Mật khẩu xác nhận chưa khớp.');
});

test('validateRegisterForm accepts valid inputs', () => {
  const validValues = {
    fullName: 'Elena Rostova',
    email: 'elena.rostova@maison.vn',
    password: 'Password123',
    confirmPassword: 'Password123',
  };

  const errors = validateRegisterForm(validValues);

  assert.deepEqual(errors, {});
});

test('password recovery enforces matching, mixed case, digits and the UTF-8 byte limit', () => {
  const check = (password, confirm = password) => {
    const data = new FormData();
    data.set('newPassword', password);
    data.set('confirmPassword', confirm);
    return passwordProblem(data);
  };
  const boundary = 'Ab12' + 'é'.repeat(34);
  assert.equal(check(boundary), undefined);
  assert.equal(
    check(boundary + 'a'),
    'Mật khẩu quá dài. Hãy rút ngắn rồi thử lại.',
  );
  assert.ok(check('Ab1'));
  assert.ok(check('lowercase9'));
  assert.ok(check('Uppercase'));
  assert.ok(check(boundary, 'different'));
});
