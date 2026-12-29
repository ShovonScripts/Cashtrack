import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  FINANCIAL_QUOTES,
  MAX_QUOTE_WORDS,
  QUOTE_TOPICS,
  DAILY_QUOTE_COUNT,
  getDailyQuote,
  getDailyQuotes,
  getQuoteById,
  getQuotePool,
  type FinancialQuote,
} from '../src/constants/quotes.ts';

function day(offset: number): Date {
  return new Date(2026, 0, 1 + offset, 12, 0, 0);
}

describe('quote library', () => {
  it('has at least 20 complete quotes with unique ids and known topics', () => {
    assert.ok(FINANCIAL_QUOTES.length >= 20);
    const ids = new Set<string>();
    const topicKeys = new Set(QUOTE_TOPICS.map((topic) => topic.key));
    for (const item of FINANCIAL_QUOTES) {
      assert.ok(item.id.length > 0 && /^[a-z0-9-]+$/.test(item.id), item.id);
      assert.ok(!ids.has(item.id), `duplicate id ${item.id}`);
      ids.add(item.id);
      assert.ok(item.quote.trim().length > 0);
      assert.ok(item.author.trim().length > 0);
      assert.ok(item.topics.length > 0, `${item.id} has no topic`);
      for (const topic of item.topics) assert.ok(topicKeys.has(topic), `${item.id}: ${topic}`);
    }
  });

  it('keeps every quote short, and never lists the same line twice', () => {
    const texts = new Set<string>();
    for (const item of FINANCIAL_QUOTES) {
      assert.ok(item.quote.split(/\s+/).length <= MAX_QUOTE_WORDS, `${item.id} is too long`);
      const text = item.quote.toLowerCase();
      assert.ok(!texts.has(text), `repeated line ${item.id}`);
      texts.add(text);
    }
  });

  it('every topic has at least a week of quotes', () => {
    for (const topic of QUOTE_TOPICS) {
      assert.ok(getQuotePool([topic.key]).length >= 7, topic.key);
    }
  });

  it('finds a quote by id', () => {
    const first = FINANCIAL_QUOTES[0];
    assert.equal(getQuoteById(first.id), first);
    assert.equal(getQuoteById('missing'), undefined);
  });
});

describe('getDailyQuote', () => {
  it('gives the same quotes all day long', () => {
    const morning = new Date(2025, 5, 15, 0, 5);
    const night = new Date(2025, 5, 15, 23, 55);
    assert.equal(getDailyQuote(morning).id, getDailyQuote(night).id);
    assert.deepEqual(
      getDailyQuotes(morning).map((quote) => quote.id),
      getDailyQuotes(night).map((quote) => quote.id),
    );
  });

  it('never repeats any card on consecutive days for all quotes or any single topic', () => {
    const selections: (readonly (typeof QUOTE_TOPICS)[number]['key'][] | null)[] = [
      null,
      ...QUOTE_TOPICS.map((topic) => [topic.key] as const),
    ];

    for (const topics of selections) {
      const label = topics ? topics[0] : 'all';
      let prevIds = new Set<string>();
      for (let offset = 0; offset < 400; offset += 1) {
        const set = getDailyQuotes(day(offset), topics);
        const ids = set.map((quote) => quote.id);
        assert.equal(set.length, DAILY_QUOTE_COUNT, `${label} day ${offset}`);
        assert.equal(new Set(ids).size, DAILY_QUOTE_COUNT, `${label} duplicate on day ${offset}`);
        for (const id of ids) {
          assert.ok(!prevIds.has(id), `${label} repeated ${id} on consecutive days at offset ${offset}`);
        }
        prevIds = new Set(ids);
      }
    }
  });

  it('cycles through the entire library and keeps at least 20 days before repeating any quote', () => {
    const count = FINANCIAL_QUOTES.length;
    const firstDayIndex = Math.floor((Date.UTC(2026, 0, 1) - Date.UTC(2000, 0, 1)) / 86_400_000);
    const targetRound = Math.floor((firstDayIndex * DAILY_QUOTE_COUNT) / count) + 1;
    const seenInRound = new Set<string>();
    const lastSeen = new Map<string, number>();

    for (let offset = 0; offset < 400; offset += 1) {
      const dayIdx = firstDayIndex + offset;
      const set = getDailyQuotes(day(offset));
      for (let i = 0; i < set.length; i += 1) {
        const quote = set[i];
        const slot = dayIdx * DAILY_QUOTE_COUNT + i;
        if (Math.floor(slot / count) === targetRound) {
          assert.ok(!seenInRound.has(quote.id), `duplicate ${quote.id} in round ${targetRound}`);
          seenInRound.add(quote.id);
        }
        const prev = lastSeen.get(quote.id);
        if (prev !== undefined) {
          assert.ok(offset - prev >= 20, `${quote.id} repeated after only ${offset - prev} days at offset ${offset}`);
        }
        lastSeen.set(quote.id, offset);
      }
    }

    assert.equal(seenInRound.size, count);
  });

  it('gives five different quotes a day, starting with the quote of the day, and never repeats lead quote twice in a row', () => {
    let previousLead: string | null = null;
    for (let offset = 0; offset < 400; offset += 1) {
      const set = getDailyQuotes(day(offset));
      const lead = getDailyQuote(day(offset));
      assert.equal(set.length, DAILY_QUOTE_COUNT);
      assert.equal(new Set(set.map((quote) => quote.id)).size, DAILY_QUOTE_COUNT);
      assert.equal(set[0], lead);
      assert.notEqual(lead.id, previousLead, `same lead quote two days running at offset ${offset}`);
      previousLead = lead.id;
    }
  });

  it('offers a set as small as the pool, still without same-day repeats', () => {
    const three: FinancialQuote[] = ['a', 'b', 'c'].map((id) => ({ id, quote: id, author: 'A', topics: ['giving'] }));
    assert.deepEqual(getDailyQuotes(day(3), null, 5, three).map((quote) => quote.id).sort(), ['a', 'b', 'c']);

    const six: FinancialQuote[] = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({
      id,
      quote: id,
      author: 'A',
      topics: ['giving'],
    }));
    for (let offset = 0; offset < 20; offset += 1) {
      const ids = getDailyQuotes(day(offset), null, 5, six).map((quote) => quote.id);
      assert.equal(ids.length, 5);
      assert.equal(new Set(ids).size, 5);
    }
  });

  it('picks only from the chosen topics', () => {
    for (let offset = 0; offset < 60; offset += 1) {
      const quote = getDailyQuote(day(offset), ['debt']);
      assert.ok(quote.topics.includes('debt'), quote.id);
    }
  });

  it('treats no topics, or only unknown topics, as every quote', () => {
    assert.equal(getQuotePool([]).length, FINANCIAL_QUOTES.length);
    assert.equal(getQuotePool(null).length, FINANCIAL_QUOTES.length);
    // @ts-expect-error unknown topic from old or corrupt data
    assert.equal(getQuotePool(['nope']).length, FINANCIAL_QUOTES.length);
  });

  it('works with a one-quote pool and is stable across calls', () => {
    const single: FinancialQuote[] = [{ id: 'only', quote: 'Q', author: 'A', topics: ['giving'] }];
    assert.equal(getDailyQuote(day(5), null, single).id, 'only');
    assert.equal(getDailyQuote(day(9)).id, getDailyQuote(day(9)).id);
  });
});
