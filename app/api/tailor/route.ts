import { NextRequest, NextResponse } from "next/server";

type ModelConfig = {
  id: string;
  name: string;
};

type ProviderConfig = {
  id: "groq" | "xai" | "gemini" | "claude" | "openai";
  name: string;
  badge: "FREE" | "PAID";
  badgeColor: string;
  icon: string;
  models: ModelConfig[];
  envKeys: string[];
};

const PROVIDERS: ProviderConfig[] = [
  {
    id: "groq",
    name: "Groq",
    badge: "FREE",
    badgeColor: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
    icon: "⚡",
    envKeys: ["GROQ_API_KEY"],
    models: [
      { id: "llama-3.3-70b-versatile", name: "Llama 3.3 70B" },
      { id: "llama-3.1-8b-instant", name: "Llama 3.1 8B (Fastest)" },
      { id: "mixtral-8x7b-32768", name: "Mixtral 8x7B" },
    ],
  },
  {
    id: "xai",
    name: "xAI Grok",
    badge: "PAID",
    badgeColor: "text-amber-400 border-amber-500/30 bg-amber-500/10",
    icon: "✶",
    envKeys: ["XAI_API_KEY", "GROK_API_KEY", "GROQ_API_KEY"],
    models: [
      { id: "grok-3-mini", name: "Grok 3 Mini" },
      { id: "grok-3", name: "Grok 3" },
      { id: "grok-4-1-fast", name: "Grok 4.1 Fast" },
    ],
  },
  {
    id: "gemini",
    name: "Google Gemini",
    badge: "FREE",
    badgeColor: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
    icon: "✦",
    envKeys: ["GEMINI_API_KEY"],
    models: [
      { id: "gemini-3.1-pro-preview", name: "Gemini 3.1 Pro Preview (Latest)" },
      { id: "gemini-3-flash-preview", name: "Gemini 3 Flash Preview" },
      { id: "gemini-3.1-flash-lite-preview", name: "Gemini 3.1 Flash-Lite Preview" },
      { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro" },
      { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash" },
      { id: "gemini-2.5-flash-lite", name: "Gemini 2.5 Flash-Lite (Budget)" },
    ],
  },
  {
    id: "claude",
    name: "Anthropic Claude",
    badge: "PAID",
    badgeColor: "text-amber-400 border-amber-500/30 bg-amber-500/10",
    icon: "◆",
    envKeys: ["ANTHROPIC_API_KEY"],
    models: [
      { id: "claude-sonnet-4-20250514", name: "Claude Sonnet 4 (Best)" },
      { id: "claude-haiku-4-5-20251001", name: "Claude Haiku 4.5 (Fast)" },
    ],
  },
  {
    id: "openai",
    name: "OpenAI",
    badge: "PAID",
    badgeColor: "text-amber-400 border-amber-500/30 bg-amber-500/10",
    icon: "◎",
    envKeys: ["OPENAI_API_KEY"],
    models: [
      { id: "gpt-4o-mini", name: "GPT-4o Mini (Cheap)" },
      { id: "gpt-4o", name: "GPT-4o" },
      { id: "gpt-4-turbo", name: "GPT-4 Turbo" },
    ],
  },
];

const systemPrompt = `You are an expert resume writer and LaTeX specialist. Your job is to tailor a candidate's LaTeX resume specifically for a job application.

Rules:
1. Return ONLY valid LaTeX code — no markdown, no explanation, no backticks, no code fences.
2. Preserve the original LaTeX document structure, packages, and formatting commands exactly.
3. Do NOT hallucinate or add skills/experiences the candidate doesn't have.
4. DO reorder, reword, and emphasize existing content to best match the job requirements.
5. Incorporate keywords from the job description naturally into bullet points.
6. Adjust the professional summary/objective (if present) to mention the company and role.
7. Reorder skills sections to prioritize technologies mentioned in the JD.
8. Rewrite bullet points using strong action verbs that align with the company's culture.
9. Keep all personal information (name, email, phone, links) exactly as-is.
10. The output must compile successfully in Overleaf without errors.
11. CRITICAL: You must escape special LaTeX characters in regular text properly (e.g. write \\& instead of &, \\% instead of %, \\$ instead of $).
12. CRITICAL: Preserve the EXACT formatting, alignment, tabular environments, and spacing commands (like \\hfill, \\hspace, \\textwidth, or custom macros) used in the original resume. Do not ruin the visual indentation of the Skills or Experience sections.`;

function buildUserPrompt(company: string, role: string, jd: string, latex: string) {
  return `Tailor the following LaTeX resume for this job application:

COMPANY: ${company}
ROLE: ${role}

JOB DESCRIPTION:
${jd}

ORIGINAL LATEX RESUME:
${latex}

Return the complete tailored LaTeX code only. No explanations.`;
}

function cleanLatex(text: string) {
  return text
    .replace(/^```latex\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

async function callClaude(model: string, userPrompt: string, apiKey: string) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err?.error?.message || "Claude API error");
  }
  const data = await res.json();
  return data.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
}

async function callOpenAI(model: string, userPrompt: string, apiKey: string) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err?.error?.message || "OpenAI API error");
  }
  const data = await res.json();
  return data.choices[0].message.content;
}

async function callGemini(model: string, userPrompt: string, apiKey: string) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ parts: [{ text: userPrompt }] }],
        generationConfig: { maxOutputTokens: 4096 },
      }),
    }
  );
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err?.error?.message || "Gemini API error");
  }
  const data = await res.json();
  return data.candidates[0].content.parts[0].text;
}

async function callGroq(model: string, userPrompt: string, apiKey: string) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err?.error?.message || "Groq API error");
  }
  const data = await res.json();
  return data.choices[0].message.content;
}

async function callXAI(model: string, userPrompt: string, apiKey: string) {
  const res = await fetch("https://api.x.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err?.error?.message || "xAI API error");
  }
  const data = await res.json();
  return data.choices[0].message.content;
}

function resolveProviderKey(provider: ProviderConfig): string | undefined {
  for (const keyName of provider.envKeys) {
    const value = process.env[keyName];
    if (value) return value;
  }
  return undefined;
}

function resolvePreferredProviderId(): ProviderConfig["id"] | undefined {
  const explicitXaiKey = process.env.XAI_API_KEY || process.env.GROK_API_KEY;
  if (explicitXaiKey) return "xai";

  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey?.startsWith("xai-")) return "xai";
  if (groqKey) return "groq";

  const firstEnabled = PROVIDERS.find((provider) => Boolean(resolveProviderKey(provider)));
  return firstEnabled?.id;
}

export async function GET() {
  const providers = PROVIDERS.map((provider) => ({
    ...provider,
    enabled: Boolean(resolveProviderKey(provider)),
  }));

  return NextResponse.json({
    providers,
    preferredProviderId: resolvePreferredProviderId(),
  });
}

export async function POST(req: NextRequest) {
  const { latex, company, role, jd, provider, model } = await req.json();

  if (!latex || !company || !role || !jd || !provider || !model) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const providerConfig = PROVIDERS.find((p) => p.id === provider);
  if (!providerConfig) {
    return NextResponse.json({ error: "Unknown provider" }, { status: 400 });
  }

  const modelExists = providerConfig.models.some((m) => m.id === model);
  if (!modelExists) {
    return NextResponse.json({ error: "Invalid model for selected provider" }, { status: 400 });
  }

  const apiKey = resolveProviderKey(providerConfig);
  if (!apiKey) {
    return NextResponse.json(
      { error: `API key for "${providerConfig.name}" is not configured in environment variables` },
      { status: 500 }
    );
  }

  if (provider === "groq" && apiKey.startsWith("xai-")) {
    return NextResponse.json(
      {
        error:
          "Detected an xAI/Grok key for the Groq provider. Select xAI Grok in the UI for this key, or set a real GROQ_API_KEY for Llama models.",
      },
      { status: 400 }
    );
  }

  const userPrompt = buildUserPrompt(company, role, jd, latex);

  try {
    let raw = "";
    if (provider === "claude") raw = await callClaude(model, userPrompt, apiKey);
    else if (provider === "openai") raw = await callOpenAI(model, userPrompt, apiKey);
    else if (provider === "gemini") raw = await callGemini(model, userPrompt, apiKey);
    else if (provider === "groq") raw = await callGroq(model, userPrompt, apiKey);
    else if (provider === "xai") raw = await callXAI(model, userPrompt, apiKey);
    else throw new Error("Unknown provider");

    return NextResponse.json({ tailoredLatex: cleanLatex(raw) });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
