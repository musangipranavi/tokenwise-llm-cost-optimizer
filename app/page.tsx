
"use client";
import { MODEL_PRICING, getModelByName } from "@/lib/model-pricing";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  parseWorkloadDescriptions,
} from "@/lib/intake-parser";

type WorkloadField =
  | "name"
  | "provider"
  | "model"
  | "requests"
  | "inputTokens"
  | "outputTokens"
  | "task"
  | "quality"
  | "cache"
  | "batch"
  | "committedCapacity";

type ValueSource = "provided" | "inferred" | "edited";

type Workload = {
  id: number;
  name: string;
  provider: string;
  model: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  task: string;
  quality: string;
  cache: number;
  batch: number;
  committedCapacity: number;
  sources?: Partial<Record<WorkloadField, ValueSource>>;
};

const pricedModels = MODEL_PRICING.filter(
  (model) =>
    model.pricingStatus === "verified" &&
    model.inputPerMillion !== null &&
    model.outputPerMillion !== null &&
    Number.isFinite(model.inputPerMillion) &&
    Number.isFinite(model.outputPerMillion) &&
    !/deprecated|retired|discontinued/i.test(model.pricingNote ?? "")
);

const providers: Record<string, string[]> = {};

for (const model of pricedModels) {
  if (!providers[model.provider]) {
    providers[model.provider] = [];
  }

  providers[model.provider].push(model.model);
}

const defaultProvider = providers.OpenAI?.length
  ? "OpenAI"
  : Object.keys(providers)[0] ?? "OpenAI";

const defaultModel = providers[defaultProvider]?.[0] ?? "";

const initialWorkload: Workload = {
  id: 1,
  name: "Customer support chatbot",
  provider: defaultProvider,
model: defaultModel,
  requests: 40000,
  inputTokens: 2000,
  outputTokens: 500,
  task: "Chat",
  quality: "Good enough is fine",
  cache: 60,
  committedCapacity: 0,
  batch: 20,
};

function isUntouchedStarterWorkload(item: Workload): boolean {
  return (
    item.id === initialWorkload.id &&
    item.name === initialWorkload.name &&
    item.provider === initialWorkload.provider &&
    item.model === initialWorkload.model &&
    item.requests === initialWorkload.requests &&
    item.inputTokens === initialWorkload.inputTokens &&
    item.outputTokens === initialWorkload.outputTokens &&
    item.task === initialWorkload.task &&
    item.quality === initialWorkload.quality &&
    item.cache === initialWorkload.cache &&
    item.batch === initialWorkload.batch &&
    item.committedCapacity === initialWorkload.committedCapacity &&   
    !item.sources
  );
}


const taskLabels: Record<string, string> = {
  chat: "Chat",
  classification_extraction: "Classification / Extraction",
  summarization: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG / Q&A",
  agentic: "Agentic / Multi-step",
};

const qualityLabels: Record<string, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

type WorkloadValues = Omit<Workload, "id" | "sources">;


function containsNumber(text: string, value: number): boolean {
  // Normalize thousands separators: 40,000 becomes 40000.
  const normalizedText = text.replace(/,/g, "");
  const escaped = String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`(^|[^\\d.])${escaped}(?![\\d.])`);

  return pattern.test(normalizedText);
}



function getWorkloadSources(
  workload: WorkloadValues,
  description: string
): Workload["sources"] {
  const text = description.toLowerCase();

  const contains = (value: string) =>
    text.includes(value.toLowerCase());

  const hasNumber = (value: number) =>
    containsNumber(text, value);

  const taskProvided = (() => {
    switch (workload.task) {
      case "Chat":
        return /chatbot|\bchat\b|conversation/i.test(text);

      case "Classification / Extraction":
        return /classification|categorization|extraction/i.test(text);

      case "Summarisation":
        return /summari[sz]|summary/i.test(text);

      case "Code generation":
        return /code generation|coding|programming/i.test(text);

      case "RAG / Q&A":
        return /\brag\b|retrieval|question answering|q&a/i.test(text);

      case "Agentic / Multi-step":
        return /agentic|multi.step|autonomous agent/i.test(text);

      default:
        return false;
    }
  })();

  const qualityProvided = (() => {
    switch (workload.quality) {
      case "Must stay frontier":
        return /frontier|highest quality/i.test(text);

      case "Good enough is fine":
        return /good enough|balanced quality/i.test(text);

      case "Cheapest that works":
        return /cheapest|lowest cost|lowest price|minimum cost/i.test(text);

      default:
        return false;
    }
  })();

  const percentageProvided = (value: number) => {
    const escaped = String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    return new RegExp(
      `(^|[^\\d.])${escaped}\\s*%(?!\\d)`
    ).test(text);
  };

  return {
    name: contains(workload.name) ? "provided" : "inferred",
    provider: contains(workload.provider) ? "provided" : "inferred",
    model: contains(workload.model) ? "provided" : "inferred",
    requests: hasNumber(workload.requests) ? "provided" : "inferred",
    inputTokens: hasNumber(workload.inputTokens) ? "provided" : "inferred",
    outputTokens: hasNumber(workload.outputTokens) ? "provided" : "inferred",
    task: taskProvided ? "provided" : "inferred",
    quality: qualityProvided ? "provided" : "inferred",
    cache: percentageProvided(workload.cache) ? "provided" : "inferred",
    batch: percentageProvided(workload.batch) ? "provided" : "inferred",
    committedCapacity: percentageProvided(workload.committedCapacity) ? "provided" : "inferred",
  };
}

function SourceBadge({ source }: { source?: ValueSource }) {
  if (!source) return null;

  const styles: Record<ValueSource, string> = {
    provided: "bg-emerald-400/10 text-emerald-300",
    inferred: "bg-amber-400/10 text-amber-300",
    edited: "bg-sky-400/10 text-sky-300",
  };

  const labels: Record<ValueSource, string> = {
    provided: "Provided",
    inferred: "Inferred",
    edited: "Edited",
  };

  return (
    <span
      className={`ml-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${styles[source]}`}
    >
      {labels[source]}
    </span>
  );
}

export default function Home() {
  const router = useRouter();

  const [workloads, setWorkloads] = useState<Workload[]>([
    initialWorkload,
  ]);

  const [loaded, setLoaded] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [intakeText, setIntakeText] = useState("");
  const [intakeMessage, setIntakeMessage] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem("tokenwise-workloads");

        if (saved) {
          const parsed: unknown = JSON.parse(saved);

          if (Array.isArray(parsed) && parsed.length > 0) {
            setWorkloads(
              (parsed as Partial<Workload>[]).map((item, index) => ({
                ...initialWorkload,
                ...item,
                id: item.id ?? Date.now() + index,
                committedCapacity: item.committedCapacity ?? 0,
              }))
            );
          }
        }
      } catch (error) {
        console.error("Could not restore saved workloads:", error);
      } finally {
        setLoaded(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (loaded) {
      try {
        localStorage.setItem(
          "tokenwise-workloads",
          JSON.stringify(workloads)
        );
      } catch (error) {
        console.error("Could not save workloads:", error);
      }
    }
  }, [workloads, loaded]);

  function updateWorkload(
    id: number,
    field: WorkloadField,
    value: string | number
  ) {
    setWorkloads((previous) =>
      previous.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: value,
              sources: {
                ...item.sources,
                [field]: "edited",
              },
            }
          : item
      )
    );

    setErrorMessage("");
  }



  function addWorkload() {
    setWorkloads((previous) => [
      ...previous,
      {
        ...initialWorkload,
        id: Date.now(),
        name: "New workload",
      },
    ]);
  }

  function removeWorkload(id: number) {
    setWorkloads((previous) =>
      previous.filter((item) => item.id !== id)
    );
  }

  async function handleIntake() {
    if (!intakeText.trim()) {
      setIntakeMessage("Please describe your AI workload first.");
      return;
    }

    setIntakeMessage("Analyzing your description...");
    setErrorMessage("");

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          description: intakeText.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "AI intake unavailable.");
      }

      const extractedWorkloads: Workload[] =
        result.data.workloads.map(
          (
            item: {
              name: string;
              provider: string;
              model: string;
              requests: number;
              inputTokens: number;
              outputTokens: number;
              task: string;
              quality: string;
              repeatedPrefixPercent: number;
              batchEligiblePercent: number;
            },
            index: number
          ) => {
            const values: WorkloadValues = {
              name: item.name,
              provider: item.provider,
              model: item.model,
              requests: item.requests,
              inputTokens: item.inputTokens,
              outputTokens: item.outputTokens,
              task: taskLabels[item.task] || "Chat",
              quality:
                qualityLabels[item.quality] ||
                "Good enough is fine",
              cache: item.repeatedPrefixPercent,
              batch: item.batchEligiblePercent,
              committedCapacity: 0,
            };

            return {
              id: Date.now() + index,
              ...values,
              sources: getWorkloadSources(values, intakeText),
            };
          }
        );

      if (extractedWorkloads.length === 0) {
        throw new Error("No workloads were extracted.");
      }

      setWorkloads((previous) => {
  const existingWorkloads = previous.filter(
    (item) => !isUntouchedStarterWorkload(item)
  );

  return [...extractedWorkloads, ...existingWorkloads];
});
      setIntakeMessage(
        `${extractedWorkloads.length} workload(s) extracted. Review the Provided and Inferred fields below.`
      );
    } catch (error) {
      const parsedWorkloads = parseWorkloadDescriptions(intakeText);

      if (parsedWorkloads.length > 0) {
        const fallbackWorkloads: Workload[] =
          parsedWorkloads.map((parsed, index) => {
            const values: WorkloadValues = {
              name:
                parsed.name ||
                `Extracted workload ${index + 1}`,
              provider:
                parsed.provider || initialWorkload.provider,
              model:
                parsed.model || initialWorkload.model,
              requests:
                parsed.requests ?? initialWorkload.requests,
              inputTokens:
                parsed.inputTokens ?? initialWorkload.inputTokens,
              outputTokens:
                parsed.outputTokens ?? initialWorkload.outputTokens,
              task: parsed.task || initialWorkload.task,
              quality:
                parsed.quality || initialWorkload.quality,
              cache: parsed.cache ?? initialWorkload.cache,
              batch: parsed.batch ?? initialWorkload.batch,
              committedCapacity: 0,
            };

            return {
              id: Date.now() + index,
              ...values,
              sources: getWorkloadSources(values, intakeText),
            };
          });

        setWorkloads((previous) => {
  const existingWorkloads = previous.filter(
    (item) => !isUntouchedStarterWorkload(item)
  );

  return [...fallbackWorkloads, ...existingWorkloads];
});

        setIntakeMessage(
          `AI intake unavailable. ${fallbackWorkloads.length} workload(s) extracted using manual fallback. Review all Inferred fields.`
        );
      } else {
        setIntakeMessage(
          error instanceof Error
            ? `${error.message} Please use the manual workload form.`
            : "Could not extract workload details. Please use the manual form."
        );
      }
    }
  }

 
function calculate() {
  if (calculating) return;

  setErrorMessage("");

  if (workloads.length === 0) {
    setErrorMessage("Please add at least one workload.");
    return;
  }

  // Validate workload names and numeric values.
  const invalidWorkload = workloads.find((item) => {
    return (
      !item.name.trim() ||
      !Number.isInteger(item.requests) ||
      item.requests <= 0 ||
      !Number.isFinite(item.inputTokens) ||
      item.inputTokens < 0 ||
      !Number.isFinite(item.outputTokens) ||
      item.outputTokens < 0 ||
      !Number.isFinite(item.cache) ||
      item.cache < 0 ||
      item.cache > 100 ||
      !Number.isFinite(item.batch) ||
      item.batch < 0 ||
      item.batch > 100 ||
      !Number.isFinite(item.committedCapacity) ||
      item.committedCapacity < 0 ||
      item.committedCapacity > 100
    );
  });

  if (invalidWorkload) {
    setErrorMessage(
      `Please check "${invalidWorkload.name || "unnamed workload"}". Requests must be positive integers, token counts must be non-negative, and optimization percentages must be between 0 and 100.`
    );
    return;
  }

  // Validate provider and model pricing.
  const unavailableModel = workloads.find((item) => {
    const model = getModelByName(item.provider, item.model);

    return (
      !model ||
      model.provider !== item.provider ||
      model.pricingStatus !== "verified" ||
      model.inputPerMillion === null ||
      model.outputPerMillion === null ||
      !Number.isFinite(model.inputPerMillion) ||
      !Number.isFinite(model.outputPerMillion) ||
      model.inputPerMillion < 0 ||
      model.outputPerMillion < 0
    );
  });

  if (unavailableModel) {
    setErrorMessage(
      `Verified pricing is unavailable for "${unavailableModel.model}" from ${unavailableModel.provider}. Please select a model with verified pricing.`
    );
    return;
  }

  try {
    setCalculating(true);

    const calculationData = JSON.stringify(workloads);

    sessionStorage.setItem(
      "tokenwise-calculation-input",
      calculationData
    );

    const saved = sessionStorage.getItem(
      "tokenwise-calculation-input"
    );

    if (!saved || saved !== calculationData) {
      throw new Error("Could not save workload data.");
    }

    router.push("/results");
  } catch (error) {
    console.error("Calculation navigation error:", error);

    setCalculating(false);

    setErrorMessage(
      error instanceof Error
        ? error.message
        : "Something went wrong. Please try again."
    );
  }
}


  function badge(item: Workload, field: WorkloadField) {
    return <SourceBadge source={item.sources?.[field]} />;
  }

  return (
    <main className="min-h-screen bg-[#080D18] text-white">
      <nav className="sticky top-0 z-20 border-b border-white/10 bg-[#080D18]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-cyan-600 text-xl font-black text-[#07111c]">
              T
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight">
                TokenWise<span className="text-teal-400">.</span>
              </h1>
              <p className="text-[10px] tracking-widest text-slate-400">
                LLM COST INTELLIGENCE
              </p>
            </div>
          </Link>

          <div className="hidden items-center gap-8 text-sm text-slate-400 md:flex">
            <a href="#how-it-works" className="hover:text-white">
              How it works
            </a>
            <a href="#workloads" className="hover:text-white">
              Optimizer
            </a>
            <span className="rounded-full border border-teal-500/30 bg-teal-500/10 px-4 py-2 text-teal-300">
              Free tool
            </span>
          </div>
        </div>
      </nav>

      <section className="relative overflow-hidden px-6 pb-16 pt-20">
        <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-teal-500/10 blur-[120px]" />

        <div className="relative mx-auto max-w-4xl text-center">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-teal-400/20 bg-teal-400/5 px-4 py-2 text-xs font-medium text-teal-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-teal-400" />
            INTELLIGENT LLM COST OPTIMIZATION
          </div>

          <h2 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            Stop overpaying for
            <br />
            <span className="bg-gradient-to-r from-teal-300 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
              AI intelligence.
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-400 sm:text-lg">
            Discover how much your LLM infrastructure really costs.
            Find smarter models, eliminate waste, and optimize every token.
          </p>

          <div className="mt-9 flex flex-wrap justify-center gap-4 text-xs text-slate-400">
            <span>✓ No signup required</span>
            <span>✓ Multiple AI providers</span>
            <span>✓ Transparent cost analysis</span>
          </div>
        </div>
      </section>

      <section
        id="workloads"
        className="mx-auto max-w-6xl px-6 pb-24"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-teal-400">
              STEP 01 — WORKLOAD CONFIGURATION
            </p>

            <h3 className="text-2xl font-bold sm:text-3xl">
              Tell us about your AI usage
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              Add your existing LLM workloads to discover optimization opportunities.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
            {workloads.length} workload{workloads.length !== 1 ? "s" : ""}
          </div>
        </div>

        <div className="mb-8 rounded-2xl border border-teal-500/20 bg-[#101827] p-6 sm:p-8">
          <div className="mb-4">
            <p className="mb-2 text-xs font-semibold tracking-widest text-teal-400">
              SMART AI INTAKE
            </p>

            <label
              htmlFor="intake-description"
              className="block text-xl font-bold"
            >
              Describe your AI workload
            </label>

            <p className="mt-2 text-sm leading-6 text-slate-400">
              Describe your application in normal English.
              TokenWise will extract the available workload information.
            </p>
          </div>

          <textarea
            id="intake-description"
            name="description"
            value={intakeText}
            onChange={(e) => setIntakeText(e.target.value)}
            placeholder="Example: I use GPT-5.2 for a customer support chatbot with 40,000 monthly requests, 2,000 input tokens and 500 output tokens."
            rows={4}
            className="field resize-y"
          />

          <button
            type="button"
            onClick={handleIntake}
            className="mt-4 rounded-xl bg-teal-400 px-6 py-3 text-sm font-bold text-[#06111c] transition hover:bg-teal-300"
          >
            Extract workload details →
          </button>

          {intakeMessage && (
            <p className="mt-4 text-sm text-teal-300" role="status">
              {intakeMessage}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-3 text-xs">
            <span className="text-slate-400">Field indicators:</span>
            <span className="text-emerald-300">● Provided</span>
            <span className="text-amber-300">● Inferred — review</span>
            <span className="text-sky-300">● Edited</span>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Extracted values will appear in the editable workload form below.
          </p>
        </div>

        <div className="space-y-6">
          {workloads.map((item, index) => (
            <div
              key={item.id}
              className="rounded-2xl border border-white/10 bg-[#101827] p-6 shadow-2xl shadow-black/10 sm:p-8"
            >
              <div className="mb-7 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-500/10 font-bold text-teal-300">
                    {String(index + 1).padStart(2, "0")}
                  </div>

                  <div>
                    <h4 className="font-semibold">
                      Workload {index + 1}
                    </h4>
                    <p className="text-xs text-slate-400">
                      Configure your current usage
                    </p>
                  </div>
                </div>

                {workloads.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeWorkload(item.id)}
                    className="text-xs text-red-400 hover:text-red-300"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor={`workload-name-${item.id}`}
                    className="mb-2 block text-sm text-slate-200"
                  >
                    Workload name
                    {badge(item, "name")}
                  </label>

                  <input
                    id={`workload-name-${item.id}`}
                    name={`workload-name-${item.id}`}
                    value={item.name}
                    onChange={(e) =>
                      updateWorkload(item.id, "name", e.target.value)
                    }
                    placeholder="e.g. Customer support chatbot"
                    className="field"
                  />
                </div>

                <div>
  <label
    htmlFor={`provider-${item.id}`}
    className="mb-2 block text-sm text-slate-200"
  >
    Current AI provider
    {badge(item, "provider")}
  </label>

  <select
    id={`provider-${item.id}`}
    name={`provider-${item.id}`}
    value={item.provider}
    onChange={(e) => {
      const nextProvider = e.target.value;
      updateWorkload(item.id, "provider", nextProvider);
      updateWorkload(
        item.id,
        "model",
        providers[nextProvider]?.[0] ?? ""
      );
    }}
    className="field"
  >
    {Object.keys(providers).map((provider) => (
      <option key={provider} value={provider}>
        {provider}
      </option>
    ))}
  </select>
</div>

<div>
  <label
    htmlFor={`model-${item.id}`}
    className="mb-2 block text-sm text-slate-200"
  >
    Current model
    {badge(item, "model")}
  </label>

  <select
    id={`model-${item.id}`}
    name={`model-${item.id}`}
    value={item.model}
    onChange={(e) =>
      updateWorkload(item.id, "model", e.target.value)
    }
    className="field"
  >
    {(providers[item.provider] ?? []).map((model) => (
      <option key={model} value={model}>
        {model}
      </option>
    ))}
  </select>
</div>

                <div>
                  <label htmlFor={`requests-${item.id}`} className="mb-2 block text-sm text-slate-200">
                    Monthly requests
                    {badge(item, "requests")}
                  </label>

                  <input
                    id={`requests-${item.id}`}
                    name={`requests-${item.id}`}
                    type="number"
                    min="1"
                    value={item.requests}
                    onChange={(e) =>
                      updateWorkload(
                        item.id,
                        "requests",
                        Number(e.target.value)
                      )
                    }
                    className="field"
                  />
                </div>

                <div>
                  <label htmlFor={`inputTokens-${item.id}`} className="mb-2 block text-sm text-slate-200">
                    Average input tokens / request
                    {badge(item, "inputTokens")}
                  </label>

                  <input
                    id={`inputTokens-${item.id}`}
                    name={`inputTokens-${item.id}`}
                    type="number"
                    min="0"
                    value={item.inputTokens}
                    onChange={(e) =>
                      updateWorkload(
                        item.id,
                        "inputTokens",
                        Number(e.target.value)
                      )
                    }
                    className="field"
                  />
                </div>

                <div>
                  <label htmlFor={`outputTokens-${item.id}`} className="mb-2 block text-sm text-slate-200">
                    Average output tokens / request
                    {badge(item, "outputTokens")}
                  </label>

                  <input
                    id={`outputTokens-${item.id}`}
                    name={`outputTokens-${item.id}`}
                    type="number"
                    min="0"
                    value={item.outputTokens}
                    onChange={(e) =>
                      updateWorkload(
                        item.id,
                        "outputTokens",
                        Number(e.target.value)
                      )
                    }
                    className="field"
                  />
                </div>

                <div>
                  <label htmlFor={`task-${item.id}`} className="mb-2 block text-sm text-slate-200">
                    Task type
                    {badge(item, "task")}
                  </label>

                  <select
                    id={`task-${item.id}`}
                    name={`task-${item.id}`}
                    value={item.task}
                    onChange={(e) =>
                      updateWorkload(item.id, "task", e.target.value)
                    }
                    className="field"
                  >
                    {[
                      "Chat",
                      "Classification / Extraction",
                      "Summarisation",
                      "Code generation",
                      "RAG / Q&A",
                      "Agentic / Multi-step",
                    ].map((task) => (
                      <option key={task}>{task}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`quality-${item.id}`} className="mb-2 block text-sm text-slate-200">
                    Quality requirement
                    {badge(item, "quality")}
                  </label>

                  <select
                    id={`quality-${item.id}`}
                    name={`quality-${item.id}`}
                    value={item.quality}
                    onChange={(e) =>
                      updateWorkload(item.id, "quality", e.target.value)
                    }
                    className="field"
                  >
                    <option>Must stay frontier</option>
                    <option>Good enough is fine</option>
                    <option>Cheapest that works</option>
                  </select>
                </div>

                <div>
                  <div className="mb-3 flex justify-between">
                    <label htmlFor={`cache-${item.id}`} className="text-sm text-slate-200">
                      Repeated input prefix
                      {badge(item, "cache")}
                    </label>

                    <span className="text-sm font-semibold text-teal-300">
                      {item.cache}%
                    </span>
                  </div>

                  <input
                    id={`cache-${item.id}`}
                    name={`cache-${item.id}`}
                    type="range"
                    min="0"
                    max="100"
                    value={item.cache}
                    onChange={(e) =>
                      updateWorkload(
                        item.id,
                        "cache",
                        Number(e.target.value)
                      )
                    }
                    className="w-full accent-teal-400"
                  />

                  <p className="mt-2 text-xs text-slate-400">
                    Shared system prompts and context.
                  </p>
                </div>

                <div>
                  <div className="mb-3 flex justify-between">
                    <label htmlFor={`committedCapacity-${item.id}`} className="text-sm text-slate-200">
                      Committed-capacity eligible traffic
                      {badge(item, "committedCapacity")}
                    </label>

                    <span className="text-sm font-semibold text-teal-300">
                      {item.committedCapacity}%
                    </span>
                  </div>

                  <input
                    id={`committedCapacity-${item.id}`}
                    name={`committedCapacity-${item.id}`}
                    type="range"
                    min="0"
                    max="100"
                    value={item.committedCapacity}
                    onChange={(e) =>
                      updateWorkload(
                        item.id,
                        "committedCapacity",
                        Number(e.target.value)
                      )
                    }
                    className="w-full accent-teal-400"
                  />

                  <p className="mt-2 text-xs text-slate-400">
                    Traffic covered by a provider commitment or reserved-capacity agreement. Leave at 0% if you do not have one.
                  </p>
                </div>

                <div>
                  <div className="mb-3 flex justify-between">
                    <label htmlFor={`batch-${item.id}`} className="text-sm text-slate-200">
                      Requests eligible for batch
                      {badge(item, "batch")}
                    </label>

                    <span className="text-sm font-semibold text-teal-300">
                      {item.batch}%
                    </span>
                  </div>

                  <input
                    id={`batch-${item.id}`}
                    name={`batch-${item.id}`}
                    type="range"
                    min="0"
                    max="100"
                    value={item.batch}
                    onChange={(e) =>
                      updateWorkload(
                        item.id,
                        "batch",
                        Number(e.target.value)
                      )
                    }
                    className="w-full accent-teal-400"
                  />

                  <p className="mt-2 text-xs text-slate-400">
                    Requests that can wait up to 24 hours.
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addWorkload}
          className="mt-6 w-full rounded-xl border border-dashed border-teal-500/40 bg-teal-500/5 py-4 text-sm font-semibold text-teal-300 transition hover:border-teal-400 hover:bg-teal-500/10"
        >
          + Add another workload
        </button>

        {errorMessage && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-300"
          >
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          onClick={calculate}
          disabled={calculating}
          className="mt-6 w-full rounded-xl bg-gradient-to-r from-teal-400 to-cyan-500 py-4 font-bold text-[#06111c] shadow-lg shadow-teal-500/10 transition hover:-translate-y-0.5 hover:shadow-teal-500/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {calculating
            ? "Analyzing your LLM costs..."
            : "Analyze my LLM costs →"}
        </button>

        <p className="mt-4 text-center text-xs text-slate-400">
          Your workload is saved locally in this browser. No account required.
        </p>
      </section>

      <footer
        id="how-it-works"
        className="border-t border-white/10 px-6 py-8 text-center text-xs text-slate-400"
      >
        <p>© 2026 TokenWise. Built for smarter AI infrastructure.</p>
        <p className="mt-2">
          Transparent pricing. Intelligent optimization.
        </p>
      </footer>

      <style jsx global>{`
        .field {
          width: 100%;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 10px;
          background: #0b1220;
          color: white;
          padding: 13px 14px;
          font-size: 14px;
          outline: none;
          transition: border-color 0.2s;
        }

        .field:focus {
          border-color: #2dd4bf;
        }

        .field option {
          background: #101827;
          color: white;
        }
      `}</style>
    </main>
  );
}
