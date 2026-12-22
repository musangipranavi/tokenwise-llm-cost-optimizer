
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  parseWorkloadDescription,
  type IntakeDefaults,
} from "../../lib/intake-parser";

const initialValues: IntakeDefaults = {
  name: "New workload",
  provider: "OpenAI",
  model: "GPT-5.2",
  requests: 40000,
  inputTokens: 2000,
  outputTokens: 500,
};

export default function IntakeAssistant() {
  const router = useRouter();

  const [description, setDescription] = useState("");
  const [values, setValues] = useState<IntakeDefaults>(initialValues);
  const [parsed, setParsed] = useState(false);

  function handleParse() {
    const result = parseWorkloadDescription(description);

    setValues((previous) => ({
      ...previous,
      ...result,
    }));

    setParsed(true);
  }

  function updateField(
    field: keyof IntakeDefaults,
    value: string | number
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function useWorkload() {
    if (
      !values.name.trim() ||
      values.requests <= 0 ||
      values.inputTokens < 0 ||
      values.outputTokens < 0
    ) {
      alert("Please enter valid workload details.");
      return;
    }

    const workload = {
      id: Date.now(),
      ...values,
      task: "Chat",
      quality: "Good enough is fine",
      cache: 0,
      batch: 0,
    };

    sessionStorage.setItem(
      "tokenwise-calculation-input",
      JSON.stringify([workload])
    );

    router.push("/results");
  }

  return (
    <section className="mx-auto my-12 max-w-4xl rounded-2xl border border-teal-500/30 bg-[#101827] p-6 text-white sm:p-8">
      <p className="mb-2 text-xs font-semibold tracking-widest text-teal-400">
        INTELLIGENT WORKLOAD INTAKE
      </p>

      <h2 className="text-2xl font-bold">
        Describe your AI workload
      </h2>

      <p className="mt-2 text-sm text-slate-400">
        Explain your usage in plain English. TokenWise will extract
        the workload details for you to review.
      </p>

      <textarea
        value={description}
        onChange={(event) => {
          setDescription(event.target.value);
          setParsed(false);
        }}
        placeholder="Example: I use GPT-5.2 for 40,000 monthly requests, with 2,000 input tokens and 500 output tokens per request."
        rows={4}
        className="mt-5 w-full rounded-xl border border-white/10 bg-[#0b1220] p-4 text-sm text-white outline-none focus:border-teal-400"
      />

      <button
        type="button"
        onClick={handleParse}
        disabled={!description.trim()}
        className="mt-4 rounded-xl bg-teal-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-teal-300 disabled:opacity-40"
      >
        Extract workload details
      </button>

      {parsed && (
        <div className="mt-7 border-t border-white/10 pt-6">
          <h3 className="text-lg font-semibold">
            Review extracted details
          </h3>

          <p className="mt-1 text-sm text-slate-400">
            Check and edit these values before continuing.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm text-slate-300">
              Workload name
              <input
                value={values.name}
                onChange={(e) => updateField("name", e.target.value)}
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b1220] p-3 text-white"
              />
            </label>

            <label className="text-sm text-slate-300">
              Provider
              <input
                value={values.provider}
                onChange={(e) => updateField("provider", e.target.value)}
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b1220] p-3 text-white"
              />
            </label>

            <label className="text-sm text-slate-300">
              Model
              <input
                value={values.model}
                onChange={(e) => updateField("model", e.target.value)}
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b1220] p-3 text-white"
              />
            </label>

            <label className="text-sm text-slate-300">
              Monthly requests
              <input
                type="number"
                min="1"
                value={values.requests}
                onChange={(e) =>
                  updateField("requests", Number(e.target.value))
                }
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b1220] p-3 text-white"
              />
            </label>

            <label className="text-sm text-slate-300">
              Average input tokens
              <input
                type="number"
                min="0"
                value={values.inputTokens}
                onChange={(e) =>
                  updateField("inputTokens", Number(e.target.value))
                }
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b1220] p-3 text-white"
              />
            </label>

            <label className="text-sm text-slate-300">
              Average output tokens
              <input
                type="number"
                min="0"
                value={values.outputTokens}
                onChange={(e) =>
                  updateField("outputTokens", Number(e.target.value))
                }
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#0b1220] p-3 text-white"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={useWorkload}
            className="mt-6 w-full rounded-xl bg-gradient-to-r from-teal-400 to-cyan-500 px-6 py-4 font-bold text-slate-950"
          >
            Analyze this workload →
          </button>
        </div>
      )}
    </section>
  );
}
