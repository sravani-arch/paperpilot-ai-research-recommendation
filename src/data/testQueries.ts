import { TestQuery } from "../types/paper";

export const EVALUATION_TEST_QUERIES: TestQuery[] = [
  {
    id: "Q1",
    text: "semantic search with sentence embeddings",
    intentNote: "Tests lexical + conceptual matching for siamese/contrastive sentence encoders and vector search.",
  },
  {
    id: "Q2",
    text: "how self-attention replaces recurrence in sequence modeling",
    intentNote: "Targets the Transformer architecture and attention-based sequence transduction.",
  },
  {
    id: "Q3",
    text: "zero-shot cross-domain document retrieval without labeled training pairs",
    intentNote: "Tests semantic matching for unsupervised dense retrieval and heterogeneous IR benchmarks.",
  },
  {
    id: "Q4",
    text: "sparse lexical expansion for neural passage ranking",
    intentNote: "Targets learned sparse retrieval bridging inverted indexes and transformer language models.",
  },
  {
    id: "Q5",
    text: "reducing factual hallucinations using non-parametric memory in question answering",
    intentNote: "Conceptual query targeting Retrieval-Augmented Generation and open-domain QA.",
  },
  {
    id: "Q6",
    text: "contrastive learning of text representations using dropout noise",
    intentNote: "Targets unsupervised/supervised contrastive sentence representation methods.",
  },
  {
    id: "Q7",
    text: "fine-grained late interaction token matching for low-latency retrieval",
    intentNote: "Targets ColBERT and efficient neural passage ranking architectures.",
  },
  {
    id: "Q8",
    text: "word vector analogies and global co-occurrence matrix factorization",
    intentNote: "Targets static distributional word embeddings (Word2Vec and GloVe).",
  },
];
