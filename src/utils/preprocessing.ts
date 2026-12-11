const STOPWORDS = new Set([
  "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
  "any", "are", "aren't", "as", "at", "be", "because", "been", "before", "being",
  "below", "between", "both", "but", "by", "can", "can't", "cannot", "could",
  "couldn't", "did", "didn't", "do", "does", "doesn't", "doing", "don't", "down",
  "during", "each", "few", "for", "from", "further", "had", "hadn't", "has",
  "hasn't", "have", "haven't", "having", "he", "he'd", "he'll", "he's", "her",
  "here", "here's", "hers", "herself", "him", "himself", "his", "how", "how's",
  "i", "i'd", "i'll", "i'm", "i've", "if", "in", "into", "is", "isn't", "it",
  "it's", "its", "itself", "let's", "me", "more", "most", "mustn't", "my",
  "myself", "no", "nor", "not", "of", "off", "on", "once", "only", "or", "other",
  "ought", "our", "ours", "ourselves", "out", "over", "own", "same", "shan't",
  "she", "she'd", "she'll", "she's", "should", "shouldn't", "so", "some", "such",
  "than", "that", "that's", "the", "their", "theirs", "them", "themselves",
  "then", "there", "there's", "these", "they", "they'd", "they'll", "they're",
  "they've", "this", "those", "through", "to", "too", "under", "until", "up",
  "very", "was", "wasn't", "we", "we'd", "we'll", "we're", "we've", "were",
  "weren't", "what", "what's", "when", "when's", "where", "where's", "which",
  "while", "who", "who's", "whom", "why", "why's", "with", "won't", "would",
  "wouldn't", "you", "you'd", "you'll", "you're", "you've", "your", "yours",
  "yourself", "yourselves", "also", "et", "al", "using", "used", "use", "via",
  "based", "however", "within", "across", "among", "one", "two", "new", "show",
  "shows", "paper", "present", "propose", "proposed", "approach", "method",
  "methods", "model", "models", "results", "task", "tasks", "work", "can"
]);

/**
 * Normalizes and tokenizes text for lexical TF-IDF indexing:
 * 1. Lowercases the input.
 * 2. Strips punctuation and symbols, replacing non-alphanumeric delimiters with spaces.
 * 3. Splits on whitespace and removes empty tokens, single-character noise, and stopwords.
 */
export function preprocessText(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ");

  const rawTokens = cleaned.split(/\s+/);
  const tokens: string[] = [];

  for (const token of rawTokens) {
    if (token.length <= 1) continue;
    if (STOPWORDS.has(token)) continue;
    tokens.push(token);
  }

  return tokens;
}
