var assert = require('node:assert/strict');
var test = require('node:test');

var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

test('invoice applies the same HSN slab as checkout pricing', function () {
  var items = [{ id: 1, name: 'Rice', hsn: '1006', price: 100, qty: 1 }];
  var checkout = pricing.computeTotals(items, '');
  var billed = invoice.computeInvoiceFigures({ items: items });

  assert.equal(checkout.tax, 5);
  assert.equal(checkout.total, 105);
  assert.equal(billed.tax, checkout.tax);
  assert.equal(billed.total, checkout.total);
  assert.equal(billed.rows[0].gstPercent, 5);
});

test('invoice matches checkout subtotal, discount, GST, and total for HSN items with a coupon', function () {
  var items = [
    { id: 1, name: 'Rice', hsn: '1006', price: 700, qty: 1 },
    { id: 2, name: 'Coffee', hsn: '0901', price: 300, qty: 1 }
  ];
  var checkout = pricing.computeTotals(items, 'WELCOME');
  var billed = invoice.computeInvoiceFigures({ items: items, coupon: 'WELCOME' });

  assert.equal(billed.subtotal, checkout.subtotal);
  assert.equal(billed.discount, checkout.discount);
  assert.equal(billed.tax, checkout.tax);
  assert.equal(billed.cgst, checkout.cgst);
  assert.equal(billed.sgst, checkout.sgst);
  assert.equal(billed.total, checkout.total);
  assert.deepEqual(billed.rows.map(function (row) { return row.lineTax; }),
    checkout.lines.map(function (line) { return line.tax; }));
});

test('invoice applies checkout coupon discount before calculating GST', function () {
  var items = [{ id: 2, name: 'Rice', hsn: '1006', price: 1000, qty: 1 }];
  var checkout = pricing.computeTotals(items, 'WELCOME');
  var billed = invoice.computeInvoiceFigures({ items: items, coupon: 'WELCOME' });

  assert.equal(checkout.discount, 50);
  assert.equal(checkout.tax, 47.5);
  assert.equal(checkout.total, 997.5);
  assert.equal(billed.discount, checkout.discount);
  assert.equal(billed.tax, checkout.tax);
  assert.equal(billed.total, checkout.total);
});

test('invoice interprets decimal gstRate the same way as checkout pricing', function () {
  var items = [{ id: 3, name: 'Oil', gstRate: 0.05, price: 100, qty: 1 }];
  var checkout = pricing.computeTotals(items, '');
  var billed = invoice.computeInvoiceFigures({ items: items });

  assert.equal(checkout.tax, 5);
  assert.equal(checkout.lines[0].gstPercent, 5);
  assert.equal(billed.tax, checkout.tax);
  assert.equal(billed.rows[0].gstPercent, checkout.lines[0].gstPercent);
});

test('rendered invoice total agrees with the recorded checkout total', function () {
  var html = invoice.render({
    id: 42,
    date: '2026-11-29',
    total: 105,
    items: [{ id: 4, name: 'Rice', hsn: '1006', price: 100, qty: 1 }]
  });

  assert.match(html, /Invoice Total<\/td><td class="r">₹105\.00/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
