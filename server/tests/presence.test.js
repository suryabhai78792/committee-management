
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  canResumePresence,
  getDurationMs,
  getDateKeys,
  getNextMidnight,
  getNextAggregationTime
} from '../socket/presenceConfig.js';


const offlineAt = new Date(
  '2026-12-13T10:00:00+05:30'
);

function afterSeconds(seconds) {
  return new Date(
    offlineAt.getTime() + seconds * 1000
  );
}


test('Reconnect after 1 second resumes history', () => {
  assert.equal(
    canResumePresence(
      offlineAt,
      afterSeconds(1)
    ),
    true
  );
});


test('Reconnect after 45 seconds resumes history', () => {
  assert.equal(
    canResumePresence(
      offlineAt,
      afterSeconds(45)
    ),
    true
  );
});


test('Reconnect after 119 seconds resumes history', () => {
  assert.equal(
    canResumePresence(
      offlineAt,
      afterSeconds(119)
    ),
    true
  );
});


test('Reconnect at exactly 120 seconds resumes history', () => {
  assert.equal(
    canResumePresence(
      offlineAt,
      afterSeconds(120)
    ),
    true
  );
});


test('Reconnect after 121 seconds creates new history', () => {
  assert.equal(
    canResumePresence(
      offlineAt,
      afterSeconds(121)
    ),
    false
  );
});


test('Invalid negative reconnect interval is rejected', () => {
  assert.equal(
    canResumePresence(
      offlineAt,
      afterSeconds(-1)
    ),
    false
  );
});


test('Online duration excludes disconnected time', () => {
  const firstDuration = getDurationMs(
    new Date('2026-12-13T10:00:00+05:30'),
    new Date('2026-12-13T10:15:00+05:30')
  );

  const secondDuration = getDurationMs(
    new Date('2026-12-13T10:15:45+05:30'),
    new Date('2026-12-13T10:30:00+05:30')
  );

  assert.equal(
    firstDuration + secondDuration,
    1755000
  );
});


test('Date rollover follows Indian Standard Time', () => {
  const date = new Date(
    '2026-12-13T18:30:00Z'
  );

  assert.equal(
    getDateKeys(date).dayKey,
    '2026-12-14'
  );
});


test('Monthly rollover follows Indian Standard Time', () => {
  const date = new Date(
    '2026-12-31T18:30:00Z'
  );

  assert.equal(
    getDateKeys(date).monthKey,
    '2027-01'
  );
});


test('Next midnight is calculated correctly', () => {
  const date = new Date(
    '2026-12-13T15:00:00+05:30'
  );

  assert.equal(
    getNextMidnight(date).toISOString(),
    '2026-12-13T18:30:00.000Z'
  );
});


test('Aggregation before 12:05 AM IST runs today', () => {

    const now = new Date(
        '2026-12-13T00:04:00+05:30'
    );

    assert.equal(
        getNextAggregationTime(now).toISOString(),
        '2026-12-12T18:35:00.000Z'
    );

});


test('Aggregation after 12:05 AM IST runs tomorrow', () => {

    const now = new Date(
        '2026-12-13T00:06:00+05:30'
    );

    assert.equal(
        getNextAggregationTime(now).toISOString(),
        '2026-12-13T18:35:00.000Z'
    );

});


test('Aggregation at exact scheduled time selects next day', () => {

    const now = new Date(
        '2026-12-13T00:05:00+05:30'
    );

    assert.equal(
        getNextAggregationTime(now).toISOString(),
        '2026-12-13T18:35:00.000Z'
    );

});


test('Aggregation schedule crosses month boundary', () => {

    const now = new Date(
        '2026-11-30T23:59:00+05:30'
    );

    assert.equal(
        getNextAggregationTime(now).toISOString(),
        '2026-11-30T18:35:00.000Z'
    );

});


test('Aggregation schedule crosses year boundary', () => {

    const now = new Date(
        '2026-12-31T23:59:00+05:30'
    );

    assert.equal(
        getNextAggregationTime(now).toISOString(),
        '2026-12-31T18:35:00.000Z'
    );

});
