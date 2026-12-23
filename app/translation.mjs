import { pipeline, env } from "@huggingface/transformers";
import { join } from "node:path";
import { detect } from "tinyld";
const production = process.env.VERCEL === "1";
const pairs = new Map();
const versions = {
  "en-es": "4b002a4c7edd54a7ced58877258b87f7efd3f892",
  "es-en": "eadfd7c658a9d8929ac3b8e996b68a68e2c7d480",
};
async function translatePair(text, pair) {
  if (!pairs.has(pair)) {
    pairs.set(
      pair,
      pipeline("translation", "Xenova/opus-mt-" + pair, {
        revision: versions[pair],
        cache_dir: join("/tmp", ".allinone"),
        device: "cpu",
        dtype: "q8",
        session_options: { intraOpNumThreads: 2, interOpNumThreads: 1 },
      }).catch((error) => {
        pairs.delete(pair);
        throw error;
      }),
    );
  }
  const translateText = await pairs.get(pair);
  const [result] = await translateText(text, {
    max_new_tokens: 120,
    num_beams: 2,
    no_repeat_ngram_size: 3,
  });
  return result.translation_text.trim();
}
let model;
function releaseModel() {
  const current = model;
  model = null;
  current?.then((instance) => instance.dispose()).catch(() => {});
}
async function translator() {
  if (production) env.useFSCache = false;
  if (!model)
    model = pipeline("translation", "Xenova/m2m100_418M", {
      revision: "9c374f0b7aca709787cea97b047bfbbd1559d177",
      cache_dir: join(process.env.VERCEL ? "/tmp" : process.cwd(), ".models"),
      dtype: "q8",
      device: "cpu",
      session_options: { intraOpNumThreads: 3, interOpNumThreads: 1 },
    })
      .then((instance) => {
        // Release native ONNX sessions before the Next.js process exits.
        process.once("SIGTERM", releaseModel);
        process.once("SIGINT", releaseModel);
        return instance;
      })
      .catch((error) => {
        model = null;
        throw error;
      });
  return model;
}
export async function translate(text, from, to) {
  const pair = from + "-" + to;
  if (production && versions[pair]) return translatePair(text, pair);
  const translateText = await translator();
  const [result] = await translateText(text, {
    src_lang: from,
    tgt_lang: to,
    max_new_tokens: 100,
    num_beams: 2,
    no_repeat_ngram_size: 3,
  });
  return result.translation_text.trim();
}

function sourceLanguage(text) {
  const language = detect(text);
  if (language === "es" || language === "en") return language;
  if (
    /\b(para|del|con|los|las|una|tus|herramientas?|gratis)\b|[¿¡ñ]/i.test(text)
  )
    return "es";
  if (/\b(the|and|with|for|your|from|open source|tools?)\b/i.test(text))
    return "en";
  return language || "en";
}

export async function bilingual(text, source = "auto") {
  const from = source === "auto" ? sourceLanguage(text) : source;
  const es = from === "es" ? text : await translate(text, from, "es");
  const en = from === "en" ? text : await translate(text, from, "en");
  if (!es || !en) throw Error("Empty translation");
  const limit = (value) =>
    value.length <= 320
      ? value
      : value
          .slice(0, 319)
          .replace(/[\uD800-\uDBFF]$/, "")
          .trimEnd() + "…";
  return {
    description: limit(es),
    description_en: limit(en),
    truncated: es.length > 320 || en.length > 320,
  };
}
