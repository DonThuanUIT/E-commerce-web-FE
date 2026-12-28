import {
  attributeLabel,
  categoryLabel,
  auditLabel,
  paymentMethodLabel,
  variantLabel,
  statusLabel,
  roleLabel,
} from '../src/shared/i18n/labels.ts';
import ts from 'typescript';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import { vietnamese } from '../src/shared/i18n/messages.ts';
import { msg, readLanguage } from '../src/shared/i18n/language.ts';

const labels = new Set([
  'aria-label',
  'aria-description',
  'aria-valuetext',
  'placeholder',
  'alt',
  'title',
  'label',
  'description',
  'hint',
  'subtitle',
  'caption',
  'tooltip',
  'helperText',
  'emptyText',
  'message',
  'heading',
  'buttonText',
  'confirmLabel',
  'summary',
]);
const neutral =
  /^(?:Asia\/Ho_Chi_Minh|ATELIER-01|ATELIER|A|v\d+\.\d+|VND|SKU:|Email|M|L|XL|\/categories\/|shipment:(?:read|write)|settings:write|&\w+;|[^\s@]+@[^\s@]+|https?:\/\/\S+|Nguyễn (?:Văn A|Minh Anh)|NGUYEN VAN A|Vietcombank \/ Techcombank \/ ACB\.\.\.)$/;
function inspect(file, source) {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const errors = [];
  const report = (n, msg) =>
    errors.push(
      file +
        ':' +
        (sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1) +
        ' ' +
        msg,
    );
  function visit(n) {
    if (ts.isCallExpression(n) && n.expression.getText(sf) === 'msg') {
      const [key, ...values] = n.arguments;
      if (
        !key ||
        !ts.isStringLiteralLike(key) ||
        !Object.hasOwn(vietnamese, key.text)
      )
        report(n, 'Unknown message');
      else if (
        Math.max(
          -1,
          ...Array.from(key.text.matchAll(/\{(\d+)\}/g), (m) => Number(m[1])),
        ) +
          1 !==
        values.length
      )
        report(n, 'Check placeholders: ' + key.text);
      values.forEach(visit);
      return;
    }
    const p = n.parent;
    if (
      ts.isJsxText(n) ||
      ts.isStringLiteralLike(n) ||
      ts.isTemplateExpression(n)
    ) {
      let target = p;
      while (
        target &&
        (ts.isConditionalExpression(target) ||
          ts.isParenthesizedExpression(target) ||
          (ts.isBinaryExpression(target) &&
            [
              ts.SyntaxKind.BarBarToken,
              ts.SyntaxKind.QuestionQuestionToken,
              ts.SyntaxKind.PlusToken,
            ].includes(target.operatorToken.kind)))
      )
        target = target.parent;
      const jsx = target && ts.isJsxExpression(target);
      if (jsx) target = target.parent;
      const label =
        target &&
        (ts.isJsxAttribute(target) || ts.isPropertyAssignment(target)) &&
        labels.has(target.name.getText(sf));
      // Also cover inline arrays of column names rendered as table headers.
      const columnList =
        ts.isArrayLiteralExpression(p) &&
        ts.isPropertyAccessExpression(p.parent) &&
        p.parent.name.text === 'map' &&
        ts.isCallExpression(p.parent.parent) &&
        p.parent.parent.arguments.some(
          (arg) => ts.isArrowFunction(arg) && /<th[ >]/.test(arg.getText(sf)),
        );
      const visible =
        columnList ||
        ts.isJsxText(n) ||
        label ||
        (jsx && (ts.isJsxElement(target) || ts.isJsxFragment(target))) ||
        (ts.isCallExpression(p) &&
          /^(alert|confirm|setError|setNotice|toast\.\w+)$/.test(
            p.expression.getText(sf),
          ));
      const value = (
        ts.isTemplateExpression(n)
          ? n.head.text + n.templateSpans.map((s) => s.literal.text).join('')
          : n.text
      ).trim();
      const localeOption =
        file.endsWith('languagePicker.tsx') &&
        ['Tiếng Việt', 'English', 'VI', 'EN'].includes(value);
      if (
        visible &&
        !localeOption &&
        /\p{L}/u.test(value) &&
        !neutral.test(value)
      )
        report(n, 'Use msg(): ' + value.slice(0, 70));
    }
    ts.forEachChild(n, visit);
  }
  visit(sf);
  return errors;
}
test('UI strings use the bilingual catalog', () => {
  const errors = [];
  for (const file of readdirSync('src', { recursive: true })) {
    if (!/\.[jt]sx?$/.test(file)) continue;
    const f = join('src', file);
    errors.push(...inspect(f, readFileSync(f, 'utf8')));
  }
  assert.equal(errors.length, 0, errors.join('\n'));
});
test('reject literal labels, JSX and missing translation keys', () => {
  for (const fixture of [
    '<p>Save</p>',
    "<tr>{['Code','Validity'].map(label=><th>{label}</th>)}</tr>",
    '<p>Đơn hàng</p>',
    '<input placeholder="Tìm"/>',
    '<p aria-label={"Send"}/>',
    '<p>{ok ? "Done" : name}</p>',
    "msg('nonexistent key')",
    "msg('Order {0}')",
  ])
    assert.ok(inspect('check.tsx', fixture).length, fixture);
  assert.deepEqual(
    inspect('check.tsx', "<p>{customer.name}{msg('Order {0}',id)}</p>"),
    [],
  );
});
test('Vietnamese messages are present and preserve English placeholders', () => {
  for (const [en, vi] of Object.entries(vietnamese)) {
    assert.ok(en.trim() && vi.trim() && en !== vi, en);
    assert.doesNotMatch(en, /[ĂăĐđƠơƯưẠ-ỹÀ-ÖØ-öø-ÿ]/u);
    assert.doesNotMatch(
      vi,
      /(?<!\/)\b(?:sign in|sign out|checkout|submit|add to cart|shopping cart|settings|overview|dashboard|orders|products|save changes|delete|cancel|retry|loading|password)\b/i,
      en,
    );
    const vars = (s) => (s.match(/\{\d+\}/g) ?? []).sort();
    assert.deepEqual(vars(vi), vars(en), en);
  }
  assert.equal(msg('Order {0}', '{1}'), 'Đơn {1}');
  assert.equal(readLanguage(), 'vi');
});

test('display known status and role codes in Vietnamese and keep custom values', () => {
  assert.equal(statusLabel({ code: 'PAID', name: 'Paid' }), 'Đã thanh toán');
  assert.equal(roleLabel('WAREHOUSE_STAFF'), 'Nhân viên kho');
  assert.equal(roleLabel('CUSTOM', 'Atelier Demo'), 'Atelier Demo');
});
test('English preference controls labels and interpolation', async (t) => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'localStorage', old);
    else delete globalThis.localStorage;
  });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => (key === 'atelier.language' ? 'en' : null) },
  });
  const english = await import('../src/shared/i18n/language.ts?english');
  assert.equal(english.language, 'en');
  assert.equal(english.msg('Order {0}', 'A100'), 'Order A100');
});

test('localize display labels but preserve arbitrary data and identifiers', () => {
  assert.equal(msg('Account active'), 'Đang hoạt động');
  assert.equal(msg('ACTIVE'), 'Đang bán');
  assert.equal(statusLabel({ code: 'PACKING' }), 'Đang đóng gói');
  assert.equal(attributeLabel('White'), 'Trắng');
  assert.equal(attributeLabel('Xanh bạc hà'), 'Xanh bạc hà');
  assert.equal(categoryLabel('ÁO LEN tên riêng'), 'ÁO LEN tên riêng');
  assert.equal(categoryLabel('Nữ'), 'Nữ');
  assert.equal(
    variantLabel('Color: Black | Size: M'),
    'Màu sắc: Đen | Kích cỡ: M',
  );
  assert.equal(
    variantLabel('Custom: Black Edition / EU-42'),
    'Custom: Black Edition / EU-42',
  );
  assert.equal(auditLabel('LOGIN'), 'Đăng nhập');
  assert.equal(auditLabel('RETURN_COMPLETED'), 'Hoàn tất đổi trả');
  assert.equal(auditLabel('SHIPMENT_TRACKING_UPDATE'), 'Cập nhật vận đơn');
  assert.equal(auditLabel('ORDER_CONFIRM'), 'Xác nhận đơn');
  assert.equal(auditLabel('ORDER_START_PACKING'), 'Bắt đầu đóng gói');
  assert.equal(auditLabel('SHIPMENT_CREATE'), 'Tạo vận đơn');
  assert.equal(auditLabel('RETURN_REQUEST'), 'Yêu cầu đổi trả');
  assert.equal(auditLabel('SHIPMENT'), 'Vận đơn');
  assert.equal(auditLabel('CUSTOM_EVENT'), 'CUSTOM_EVENT');
  assert.equal(
    paymentMethodLabel('COD', 'Cash on delivery'),
    'Thanh toán khi nhận hàng (COD)',
  );
});
