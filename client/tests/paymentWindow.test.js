import test from 'node:test';
import assert from 'node:assert/strict';
import {paymentWindow} from '../src/utils/paymentWindow.js';

for(const [due,expected] of [
    ['2026-12-05T23:59:59+05:30','01..05/12/2026'],
    ['2026-12-04T18:30:00Z','01..05/12/2026'],
    ['2026-12-04T18:29:59Z','30/11/2026..04/12/2026'],
    ['2027-01-01T00:00:00+05:30','28/12/2026..01/01/2027'],
    ['2028-03-02T12:00:00+05:30','27/02/2028..02/03/2028'],
    ['2027-03-02T12:00:00+05:30','26/02/2027..02/03/2027'],
    ['2026-12-31T23:59:59+05:30','27..31/12/2026'],
    [null,null],['invalid',null]
])test('inclusive IST payment window '+due,()=>assert.equal(paymentWindow(due),expected));
