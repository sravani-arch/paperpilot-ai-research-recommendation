import dotenv from "dotenv";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import type { FeatureExtractionPipeline } from "@huggingface/transformers";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const PRIMARY_EMBEDDING_MODEL = "gemini-embedding-2";
const FALLBACK_EMBEDDING_MODEL = "gemini-embedding-001";
const LOCAL_EMBEDDING_MODEL = "Xenova/all-MiniLM-L6-v2";

function hasGeminiApiKey(): boolean {
  return Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"
  );
}

let activeModelName = hasGeminiApiKey()
  ? PRIMARY_EMBEDDING_MODEL
  : LOCAL_EMBEDDING_MODEL;
let localEmbeddingPipeline: Promise<FeatureExtractionPipeline> | null = null;

type EmbeddingTaskType = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!hasGeminiApiKey() || !apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function getLocalEmbeddingPipeline(): Promise<FeatureExtractionPipeline> {
  if (!localEmbeddingPipeline) {
    localEmbeddingPipeline = (async () => {
      const { env, pipeline } = await import("@huggingface/transformers");
      env.cacheDir = path.resolve(__dirname, ".cache", "transformers");
      return pipeline("feature-extraction", LOCAL_EMBEDDING_MODEL, {
        dtype: "q8",
      });
    })().catch((err: unknown) => {
      localEmbeddingPipeline = null;
      throw err;
    });
  }
  return localEmbeddingPipeline;
}

async function embedTextsLocally(texts: string[]): Promise<number[][]> {
  const extractor = await getLocalEmbeddingPipeline();
  const output = await extractor(texts, {
    pooling: "mean",
    normalize: true,
  });
  const dimensions = output.dims[output.dims.length - 1];
  if (
    output.dims.length !== 2 ||
    dimensions === undefined ||
    dimensions === 0 ||
    output.data.length !== texts.length * dimensions
  ) {
    throw new Error("Local embedding model returned an invalid embedding batch.");
  }

  return texts.map((_, index) =>
    Array.from(
      output.data.slice(index * dimensions, (index + 1) * dimensions),
      Number
    )
  );
}

function resolveTaskType(taskType?: string): EmbeddingTaskType {
  if (taskType === "RETRIEVAL_QUERY") {
    return "RETRIEVAL_QUERY";
  }
  return "RETRIEVAL_DOCUMENT";
}

async function embedSingleTextWithRetry(
  ai: GoogleGenAI,
  text: string,
  taskType: EmbeddingTaskType,
  modelName: string,
  attempt = 0
): Promise<{ values: number[]; model: string }> {
  try {
    const response = await ai.models.embedContent({
      model: modelName,
      contents: text,
      config: {
        taskType,
      },
    });
    const values = response.embeddings?.[0]?.values;
    if (!values || values.length === 0) {
      throw new Error("Empty embedding vector returned by Gemini API.");
    }
    return { values, model: modelName };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    const status =
      typeof err === "object" && err !== null && "status" in err
        ? Number((err as { status?: unknown }).status)
        : undefined;

    // If primary model is not found (404), fall back once to gemini-embedding-001
    if (
      modelName === PRIMARY_EMBEDDING_MODEL &&
      (status === 404 || message.includes("NOT_FOUND") || message.includes("404"))
    ) {
      activeModelName = FALLBACK_EMBEDDING_MODEL;
      return embedSingleTextWithRetry(
        ai,
        text,
        taskType,
        FALLBACK_EMBEDDING_MODEL,
        attempt
      );
    }

    // Retry transient rate limits or server errors with exponential backoff
    if (
      attempt < 3 &&
      (status === 429 ||
        status === 500 ||
        status === 503 ||
        message.includes("RESOURCE_EXHAUSTED") ||
        message.includes("429"))
    ) {
      const delayMs = 350 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return embedSingleTextWithRetry(ai, text, taskType, modelName, attempt + 1);
    }

    throw err;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    const hasApiKey = hasGeminiApiKey();
    res.json({
      ok: true,
      hasApiKey,
      semanticProvider: hasApiKey ? "gemini" : "local",
      embeddingModel: activeModelName,
    });
  });

  app.post("/api/embeddings", async (req, res) => {
    const ai = createGeminiClient();
    const body = req.body as {
      texts?: unknown;
      taskType?: unknown;
    };

    if (!Array.isArray(body?.texts) || body.texts.length === 0) {
      res.status(400).json({
        error: "Request body must include a non-empty 'texts' string array.",
        code: "INVALID_INPUT",
      });
      return;
    }

    if (body.texts.length > 20) {
      res.status(400).json({
        error: "Batch size cannot exceed 20 texts per request.",
        code: "BATCH_TOO_LARGE",
      });
      return;
    }

    const texts = body.texts.map((item) =>
      typeof item === "string" ? item.trim() : ""
    );
    if (texts.some((t) => t.length === 0)) {
      res.status(400).json({
        error: "All items in 'texts' must be non-empty strings.",
        code: "EMPTY_TEXT",
      });
      return;
    }

    const taskType = resolveTaskType(
      typeof body.taskType === "string" ? body.taskType : undefined
    );

    try {
      let embeddings: number[][];
      let usedModel: string;
      if (ai) {
        const results = await Promise.all(
          texts.map((text) =>
            embedSingleTextWithRetry(ai, text, taskType, activeModelName)
          )
        );
        embeddings = results.map((result) => result.values);
        usedModel = results[0]?.model ?? activeModelName;
      } else {
        embeddings = await embedTextsLocally(texts);
        usedModel = LOCAL_EMBEDDING_MODEL;
        activeModelName = LOCAL_EMBEDDING_MODEL;
      }

      res.json({
        embeddings,
        model: usedModel,
        taskType,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Failed to generate embeddings from Gemini API.";
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: unknown }).status) || 502
          : 502;
      res.status(status).json({
        error: message,
        code: ai ? "GEMINI_EMBEDDING_ERROR" : "LOCAL_EMBEDDING_ERROR",
      });
    }
  });

  const isProd = process.env.NODE_ENV === "production";
  const distDir = path.resolve(__dirname, "dist");

  if (!isProd || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true",
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`PaperPilot server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start PaperPilot server:", err);
  process.exit(1);
});
