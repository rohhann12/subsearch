export interface SuggestionSource {
  title: string;
  score?: number;
}

export interface Suggestion {
  /** the text to drop into the search box */
  text: string;
  /** 'phrase' is a recurring phrase across posts, 'title' is a single post's title */
  type: 'phrase' | 'title';
}

export interface SuggestionIndex {
  size: number;
  suggest(query: string, limit?: number): Suggestion[];
}

export interface SuggestionCache {
  get(): Promise<SuggestionIndex>;
  invalidate(): void;
}

const DEFAULT_LIMIT = 8;
const MAX_LIMIT = 25;
const DEFAULT_TTL_MS = 5 * 60 * 1000;

// a phrase only becomes a suggestion once it shows up in this many posts —
// keeps one-off wording out of the dropdown and bounds the candidate list.
const MIN_PHRASE_DF = 2;
const MIN_WORD_CHARS = 2; // keeps "ai" / "ux" while dropping stray letters
const MAX_PHRASE_TOKENS = 3;
const MAX_PHRASE_CHARS = 40;
const MAX_TITLE_CHARS = 90;
const MAX_PHRASE_CANDIDATES = 15000;
const MAX_TITLE_CANDIDATES = 10000;

const STOPWORDS = new Set([
  'a', 'about', 'after', 'all', 'also', 'am', 'an', 'and', 'any', 'are', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'but', 'by', 'can', 'could', 'did', 'do',
  'does', 'doing', 'for', 'from', 'get', 'got', 'had', 'has', 'have', 'he', 'her',
  'here', 'hers', 'him', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its',
  'just', 'me', 'more', 'most', 'my', 'no', 'not', 'of', 'on', 'once', 'one', 'only',
  'or', 'other', 'our', 'out', 'over', 'own', 'same', 'she', 'should', 'so', 'some',
  'such', 'than', 'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they',
  'this', 'those', 'to', 'too', 'up', 'us', 'very', 'was', 'we', 'were', 'what',
  'when', 'where', 'which', 'while', 'who', 'why', 'will', 'with', 'would', 'you',
  'your', 'yours',
]);

interface Candidate {
  key: string;
  text: string;
  type: 'phrase' | 'title';
  weight: number;
}

function normalize(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^\p{L}\p{N}'+#]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// reddit serves titles HTML-escaped, and a suggestion showing "&amp;" looks broken
function decodeEntities(text: string): string {
  return text
    .replace(/&(?:#0*38|amp);/gi, '&')
    .replace(/&(?:#0*60|lt);/gi, '<')
    .replace(/&(?:#0*62|gt);/gi, '>')
    .replace(/&(?:#0*34|quot);/gi, '"')
    .replace(/&(?:#0*39|apos|#x0*27);/gi, "'")
    .replace(/&(?:#0*160|nbsp);/gi, ' ');
}

function cleanTitle(title: string): string {
  let text = decodeEntities(String(title || ''))
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // reddit titles often lead with flair-ish tags: "[Question] ...", "(help) ..."
  text = text.replace(/^(?:(?:\[[^\]]{0,30}\]|\([^)]{0,30}\))\s*)+/, '').trim();

  if (text.length > MAX_TITLE_CHARS) {
    const cut = text.slice(0, MAX_TITLE_CHARS);
    const lastSpace = cut.lastIndexOf(' ');
    text = (lastSpace > MAX_TITLE_CHARS * 0.6 ? cut.slice(0, lastSpace) : cut).trim();
  }

  return text;
}

function extractPhrases(tokens: string[]): string[] {
  const phrases = new Set<string>();

  for (let i = 0; i < tokens.length; i++) {
    for (let n = 1; n <= MAX_PHRASE_TOKENS && i + n <= tokens.length; n++) {
      const gram = tokens.slice(i, i + n);
      const first = gram[0];
      const last = gram[n - 1];

      // a suggestion that starts or ends on a stopword reads like a fragment
      if (STOPWORDS.has(first) || STOPWORDS.has(last)) continue;
      if (n === 1 && (first.length < MIN_WORD_CHARS || /^\d+$/.test(first))) continue;

      const phrase = gram.join(' ');
      if (phrase.length > MAX_PHRASE_CHARS) continue;
      phrases.add(phrase);
    }
  }

  return Array.from(phrases);
}

function takeTop(candidates: Candidate[], max: number): Candidate[] {
  if (candidates.length <= max) return candidates;
  return candidates.sort((a, b) => b.weight - a.weight).slice(0, max);
}

function buildSuggestionIndex(sources: SuggestionSource[]): SuggestionIndex {
  const phrases = new Map<string, { df: number; score: number }>();
  const titles = new Map<string, { text: string; score: number }>();

  for (const source of sources || []) {
    const display = cleanTitle(source && source.title);
    if (!display) continue;

    const key = normalize(display);
    if (!key) continue;

    const score = Number(source && source.score) || 0;
    const seen = titles.get(key);
    if (!seen) titles.set(key, { text: display, score });
    else if (score > seen.score) seen.score = score;

    for (const phrase of extractPhrases(key.split(' '))) {
      const entry = phrases.get(phrase);
      if (entry) {
        entry.df += 1;
        entry.score = Math.max(entry.score, score);
      } else {
        phrases.set(phrase, { df: 1, score });
      }
    }
  }

  const phraseCandidates: Candidate[] = [];
  for (const [key, entry] of phrases) {
    if (entry.df < MIN_PHRASE_DF) continue;
    phraseCandidates.push({
      key,
      text: key,
      type: 'phrase',
      // longer phrases beat single words at equal frequency; post score only breaks ties
      weight: entry.df + 0.5 * (key.split(' ').length - 1) + Math.log1p(entry.score) / 100,
    });
  }

  const titleCandidates: Candidate[] = [];
  for (const [key, entry] of titles) {
    titleCandidates.push({
      key,
      text: entry.text,
      type: 'title',
      weight: Math.log1p(entry.score),
    });
  }

  const candidates = takeTop(phraseCandidates, MAX_PHRASE_CANDIDATES)
    .concat(takeTop(titleCandidates, MAX_TITLE_CANDIDATES));

  function suggest(query: string, limit: number = DEFAULT_LIMIT): Suggestion[] {
    const prefix = normalize(query);
    const max = Math.max(1, Math.min(Number(limit) || DEFAULT_LIMIT, MAX_LIMIT));

    const matched: Array<{ candidate: Candidate; match: number }> = [];
    for (const candidate of candidates) {
      let match: number;

      if (!prefix) {
        // nothing typed yet — fall back to what's popular in the index
        match = 1;
      } else if (candidate.key === prefix) {
        continue; // suggesting exactly what was typed is noise
      } else if (candidate.key.startsWith(prefix)) {
        match = 2;
      } else if (candidate.key.includes(' ' + prefix)) {
        match = 1; // matched mid-phrase, e.g. "public" -> "building in public"
      } else {
        continue;
      }

      matched.push({ candidate, match });
    }

    matched.sort((a, b) => {
      if (a.match !== b.match) return b.match - a.match;
      if (a.candidate.type !== b.candidate.type) return a.candidate.type === 'phrase' ? -1 : 1;
      if (a.candidate.weight !== b.candidate.weight) return b.candidate.weight - a.candidate.weight;
      if (a.candidate.text.length !== b.candidate.text.length) {
        return a.candidate.text.length - b.candidate.text.length;
      }
      return a.candidate.text.localeCompare(b.candidate.text);
    });

    const results: Suggestion[] = [];
    const emitted = new Set<string>();
    for (const { candidate } of matched) {
      if (emitted.has(candidate.key)) continue;
      emitted.add(candidate.key);
      results.push({ text: candidate.text, type: candidate.type });
      if (results.length >= max) break;
    }

    return results;
  }

  return { size: candidates.length, suggest };
}

function createSuggestionCache(
  load: () => Promise<SuggestionSource[]>,
  ttlMs: number = DEFAULT_TTL_MS
): SuggestionCache {
  let cached: { index: SuggestionIndex; builtAt: number } | null = null;
  let inFlight: Promise<SuggestionIndex> | null = null;

  async function rebuild(): Promise<SuggestionIndex> {
    const sources = await load();
    cached = { index: buildSuggestionIndex(sources), builtAt: Date.now() };
    return cached.index;
  }

  return {
    async get(): Promise<SuggestionIndex> {
      if (cached && Date.now() - cached.builtAt < ttlMs) return cached.index;

      if (!inFlight) {
        inFlight = rebuild().finally(() => {
          inFlight = null;
        });
      }

      try {
        return await inFlight;
      } catch (err) {
        // a failed refresh shouldn't take autocomplete down while we have a usable index
        if (cached) return cached.index;
        throw err;
      }
    },

    // marks the index stale instead of dropping it, so it stays available
    // as the fallback above if the rebuild it triggers fails
    invalidate(): void {
      if (cached) cached.builtAt = 0;
    },
  };
}

module.exports = { buildSuggestionIndex, createSuggestionCache, DEFAULT_LIMIT, MAX_LIMIT };
