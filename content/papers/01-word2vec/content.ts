import type { PaperMeta } from "@/content/types";

const video = "/videos/01-word2vec";

export const meta: PaperMeta = {
  number: 1,
  slug: "01-word2vec",
  shortName: "Word2Vec",
  beginnerQuestion: "How can computers understand words?",
  whyToday: "A search for “puppy food” can turn up a guide to feeding dogs. Word2Vec showed how to put related words near each other on a map of numbers, an idea that still helps search engines match different wording.",
  leadIn: "You placed words on a map by hand. A computer needs a way to find those positions from text.",
  title: "Efficient Estimation of Word Representations in Vector Space",
  authors: "Tomas Mikolov, Kai Chen, Greg Corrado, Jeffrey Dean",
  year: 2013,
  url: "https://arxiv.org/abs/1301.3781",
  sent: "2026-10-28",
  hook: "Predicting words from nearby text learns a vector space where some relationships can be expressed as arithmetic.",
  abstract: "The paper introduces Continuous Bag of Words (CBOW) and Skip-gram, two inexpensive models for learning word vectors from large corpora. It compares the resulting vectors with those from earlier neural language models on semantic and syntactic analogy tasks, and measures training cost as the models scale.",
  video: { src: video + "/explainer.mp4", poster: video + "/poster.jpg", captions: video + "/captions.vtt" },
  explanation: [
    ["A sentence supplies its own training examples. CBOW averages vectors for the words around a blank and predicts the missing word. Skip-gram starts with the center word and predicts each neighbor separately. Both learn a reusable list of numbers for each word in the vocabulary. Words that occur in similar contexts can learn vectors that point in similar directions."],
    ["Some relationships also show up as similar offsets. To try king − man + woman, take the displacement from man to woman and apply it to king. The analogy test looks for the candidate whose vector points most nearly in the same direction as the result. Some relationships transfer this way, and the paper measures how often the top answer exactly matches the expected word."],
    ["The window also supplies evidence for ", { text: "GloVe (#02)", href: "/papers/02-glove" }, ", which aggregates co-occurrence counts across the corpus and fits word vectors to those counts. ", { text: "Seq2seq (#03)", href: "/papers/03-seq2seq" }, " uses a related idea at a different scale. Its encoder produces a vector for the whole input sequence, which the decoder uses to generate an output sequence."],
  ],
  question: "If the training text uses bank near both river and loan, what might a single vector for bank capture? How would you test that prediction?",
  answer: "The same vector receives training signals from both senses, and their relative frequency can influence its direction. Compare its nearest neighbors after training on corpora with different proportions of the two senses.",
};
