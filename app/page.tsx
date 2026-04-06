"use client";

import { useEffect, useMemo, useState } from "react";
import "./page.css";

const STEPS = ["Resume", "Job Details", "Result"];

type ProviderModel = {
  id: string;
  name: string;
};

type Provider = {
  id: string;
  name: string;
  badge: string;
  badgeColor: string;
  icon: string;
  enabled: boolean;
  models: ProviderModel[];
};

type ProviderApiResponse = {
  providers: Provider[];
  preferredProviderId?: string;
  error?: string;
};

type TailorHistoryItem = {
  id: string;
  createdAt: string;
  company: string;
  role: string;
  providerId: string;
  providerName: string;
  modelId: string;
  modelName: string;
  latex: string;
  jd: string;
  result: string;
};

const DRAFT_STORAGE_KEY = "resume-tailor:draft:v1";
const HISTORY_STORAGE_KEY = "resume-tailor:history:v1";
const HISTORY_LIMIT = 5;

const STARTER_RESUME = String.raw`\documentclass{article}
\begin{document}
\section*{Summary}
Software engineer with experience in web development and product delivery.

\section*{Skills}
JavaScript, TypeScript, React, Node.js

\section*{Experience}
\begin{itemize}
  \item Built responsive web apps and improved performance.
\end{itemize}
\end{document}`;

export default function Home() {
  const [step, setStep] = useState(0);
  const [latex, setLatex] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jd, setJd] = useState("");
  const [result, setResult] = useState("");
  const [providers, setProviders] = useState<Provider[]>([]);
  const [providersLoading, setProvidersLoading] = useState(true);
  const [providersError, setProvidersError] = useState("");
  const [selectedProviderId, setSelectedProviderId] = useState("");
  const [selectedModelId, setSelectedModelId] = useState("");
  const [history, setHistory] = useState<TailorHistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const selectedProvider = useMemo(
    () => providers.find((p) => p.id === selectedProviderId),
    [providers, selectedProviderId]
  );

  const selectedModel = useMemo(
    () => selectedProvider?.models.find((m) => m.id === selectedModelId),
    [selectedProvider, selectedModelId]
  );

  const latexLineCount = useMemo(() => {
    if (!latex.trim()) return 0;
    return latex.split(/\r?\n/).length;
  }, [latex]);

  const jdWordCount = useMemo(() => {
    return jd.trim() ? jd.trim().split(/\s+/).length : 0;
  }, [jd]);

  const completionScore = useMemo(() => {
    const checks = [latex.trim(), company.trim(), role.trim(), jd.trim(), selectedProvider?.enabled && selectedModel];
    const complete = checks.filter(Boolean).length;
    return Math.round((complete / checks.length) * 100);
  }, [latex, company, role, jd, selectedProvider, selectedModel]);

  useEffect(() => {
    const loadProviders = async () => {
      try {
        const res = await fetch("/api/tailor", { cache: "no-store" });
        const data: ProviderApiResponse = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load providers");

        const fetchedProviders: Provider[] = data.providers || [];
        setProviders(fetchedProviders);

        const preferred = fetchedProviders.find((p) => p.id === data.preferredProviderId && p.enabled);
        const defaultProvider = preferred || fetchedProviders.find((p) => p.enabled) || fetchedProviders[0];
        if (defaultProvider) {
          setSelectedProviderId((current) => {
            if (current === "groq" && data.preferredProviderId === "xai") {
              return "xai";
            }
            return current || defaultProvider.id;
          });
          setSelectedModelId((current) => {
            if (data.preferredProviderId === "xai") {
              return defaultProvider.models[0]?.id || "";
            }
            return current || defaultProvider.models[0]?.id || "";
          });
        }
      } catch (e: any) {
        setProvidersError(e.message || "Failed to load providers");
      } finally {
        setProvidersLoading(false);
      }
    };

    loadProviders();
  }, []);

  useEffect(() => {
    try {
      const rawDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (rawDraft) {
        const parsed = JSON.parse(rawDraft);
        setLatex(parsed.latex || "");
        setCompany(parsed.company || "");
        setRole(parsed.role || "");
        setJd(parsed.jd || "");
        setSelectedProviderId(parsed.selectedProviderId || "");
        setSelectedModelId(parsed.selectedModelId || "");
      }

      const rawHistory = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (rawHistory) {
        const parsedHistory = JSON.parse(rawHistory);
        if (Array.isArray(parsedHistory)) {
          setHistory(parsedHistory);
        }
      }
    } catch {
      // Ignore malformed localStorage payloads.
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        latex,
        company,
        role,
        jd,
        selectedProviderId,
        selectedModelId,
      })
    );
  }, [latex, company, role, jd, selectedProviderId, selectedModelId]);

  useEffect(() => {
    if (!selectedProvider) return;
    const modelExists = selectedProvider.models.some((m) => m.id === selectedModelId);
    if (!modelExists) {
      setSelectedModelId(selectedProvider.models[0]?.id || "");
    }
  }, [selectedProvider, selectedModelId]);

  const handleGenerate = async () => {
    if (!selectedProvider || !selectedModel) {
      setError("Please select a provider and model.");
      return;
    }
    if (!selectedProvider.enabled) {
      setError(`Set the API key for ${selectedProvider.name} in .env.local first.`);
      return;
    }

    setLoading(true);
    setError("");
    setResult("");

    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latex,
          company,
          role,
          jd,
          provider: selectedProvider.id,
          model: selectedModel.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong");

      setResult(data.tailoredLatex);
      setStep(2);

      const newItem: TailorHistoryItem = {
        id: `${Date.now()}`,
        createdAt: new Date().toISOString(),
        company,
        role,
        providerId: selectedProvider.id,
        providerName: selectedProvider.name,
        modelId: selectedModel.id,
        modelName: selectedModel.name,
        latex,
        jd,
        result: data.tailoredLatex,
      };

      setHistory((prev) => {
        const updated = [newItem, ...prev.filter((item) => item.result !== newItem.result)].slice(0, HISTORY_LIMIT);
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadHistory = (item: TailorHistoryItem) => {
    setCompany(item.company);
    setRole(item.role);
    setLatex(item.latex);
    setJd(item.jd);
    setSelectedProviderId(item.providerId);
    setSelectedModelId(item.modelId);
    setResult(item.result);
    setStep(2);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOverleaf = () => {
    const encoded = encodeURIComponent(result);
    window.open(
      `https://www.overleaf.com/docs?snip=${encoded}`,
      "_blank"
    );
  };

  const handleDownload = () => {
    const blob = new Blob([result], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${company}-${role}-resume.tex`.replace(/\s+/g, "-").toLowerCase();
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearDraft = () => {
    setLatex("");
    setCompany("");
    setRole("");
    setJd("");
    setResult("");
    setStep(0);
  };

  const providerUsage = useMemo(() => {
    const usage = history.reduce<Record<string, number>>((acc, item) => {
      acc[item.providerName] = (acc[item.providerName] || 0) + 1;
      return acc;
    }, {});

    return Object.entries(usage)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [history]);

  return (
    <main className="rt-app">
      <div className="rt-bg-orb rt-bg-orb-a" />
      <div className="rt-bg-orb rt-bg-orb-b" />

      <div className="rt-shell">
        <header className="rt-hero">
          <div className="rt-badge">Model-aware resume tailoring</div>
          <h1>Resume Tailor Studio</h1>
          <p>
            Dynamic AI routing, autosave drafts, and one-click Overleaf delivery. Built for faster, smarter
            applications.
          </p>
          <div className="rt-chip-row">
            <span>Autosave</span>
            <span>Provider health</span>
            <span>History restore</span>
            <span>Export-ready output</span>
          </div>
        </header>

        <section className="rt-score-card">
          <div className="rt-score-title">Readiness Score</div>
          <progress className="rt-meter" aria-label="Readiness score" max={100} value={completionScore} />
          <div className="rt-score-meta">{completionScore}% complete</div>
          <div className="rt-kpis">
            <div>
              <strong>{latexLineCount}</strong>
              <span>Resume lines</span>
            </div>
            <div>
              <strong>{jdWordCount}</strong>
              <span>JD words</span>
            </div>
            <div>
              <strong>{history.length}</strong>
              <span>Saved runs</span>
            </div>
          </div>
        </section>

        <div className="rt-layout">
          <section className="rt-main-card">
            <div className="rt-stepper">
              {STEPS.map((label, i) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => i <= step && setStep(i)}
                  className={`rt-step ${i === step ? "is-active" : ""} ${i < step ? "is-done" : ""}`}
                >
                  <span>{i + 1}</span>
                  {label}
                </button>
              ))}
            </div>

            {step === 0 && (
              <div className="rt-pane">
                <div className="rt-pane-head">
                  <h2>Import your LaTeX resume</h2>
                  <div className="rt-actions-inline">
                    <button type="button" className="rt-ghost-btn" onClick={() => setLatex(STARTER_RESUME)}>
                      Use starter
                    </button>
                    <button type="button" className="rt-ghost-btn" onClick={clearDraft}>
                      Clear draft
                    </button>
                  </div>
                </div>

                <div className="rt-option-card">
                  <div className="rt-option-header">
                    <span className="rt-option-number">1</span>
                    <div className="rt-option-title">
                      <h3>Paste your LaTeX code here</h3>
                      <p>
                        Copy the <code>.tex</code> source from Overleaf and paste it below. I&apos;ll edit the LaTeX
                        directly and give you back the updated code to paste into Overleaf.
                      </p>
                    </div>
                  </div>

                  <textarea
                    value={latex}
                    onChange={(e) => setLatex(e.target.value)}
                    placeholder={`\\documentclass{article}\n\\begin{document}\n  % Paste your full .tex file from Overleaf here...\n\\end{document}`}
                    aria-label="Your LaTeX resume"
                    className="rt-textarea rt-textarea-large"
                  />
                </div>

                <div className="rt-footer-row">
                  <p>Tip: include summary, skills, and experience sections for the best rewrite quality.</p>
                  <button type="button" className="rt-primary-btn" onClick={() => setStep(1)} disabled={!latex.trim()}>
                    Continue
                  </button>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="rt-pane">
                <h2>Target role details</h2>

                <div className="rt-two-col">
                  <label>
                    Company
                    <input
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Ex: Stripe"
                      className="rt-input"
                    />
                  </label>
                  <label>
                    Role
                    <input
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Ex: Frontend Engineer"
                      className="rt-input"
                    />
                  </label>
                </div>

                <label>
                  Job description
                  <textarea
                    value={jd}
                    onChange={(e) => setJd(e.target.value)}
                    placeholder="Paste responsibilities, required skills, and qualifications"
                    className="rt-textarea rt-textarea-mid"
                  />
                </label>

                <div className="rt-model-section">
                  <div className="rt-model-head">
                    <h3>Select AI provider</h3>
                    <small>Only providers with configured keys are selectable</small>
                  </div>

                  {providersLoading && <div className="rt-note">Loading providers...</div>}
                  {providersError && <div className="rt-note rt-note-error">{providersError}</div>}

                  <div className="rt-provider-grid">
                    {providers.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedProviderId(p.id);
                          setSelectedModelId(p.models[0]?.id || "");
                        }}
                        disabled={!p.enabled}
                        className={`rt-provider ${selectedProvider?.id === p.id ? "is-active" : ""}`}
                      >
                        <div className="rt-provider-top">
                          <span className="rt-provider-name">{p.icon} {p.name}</span>
                          <span className="rt-provider-badge">{p.badge}</span>
                        </div>
                        <div className="rt-provider-meta">{p.enabled ? "Ready" : "Missing API key"}</div>
                      </button>
                    ))}
                  </div>

                  <label>
                    Model
                    <select
                      value={selectedModelId}
                      onChange={(e) => setSelectedModelId(e.target.value)}
                      aria-label="Select AI model"
                      disabled={!selectedProvider || selectedProvider.models.length === 0}
                      className="rt-input"
                    >
                      {(selectedProvider?.models || []).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="rt-checks">
                  <div className={latex.trim() ? "ok" : ""}>Resume pasted</div>
                  <div className={company.trim() && role.trim() ? "ok" : ""}>Target role set</div>
                  <div className={jd.trim() ? "ok" : ""}>JD provided</div>
                  <div className={selectedProvider?.enabled ? "ok" : ""}>Provider key ready</div>
                </div>

                {error && <div className="rt-note rt-note-error">{error}</div>}

                <div className="rt-footer-row">
                  <button type="button" className="rt-ghost-btn" onClick={() => setStep(0)}>
                    Back
                  </button>
                  <button
                    type="button"
                    className="rt-primary-btn"
                    onClick={handleGenerate}
                    disabled={!company.trim() || !role.trim() || !jd.trim() || loading || !selectedProvider?.enabled || !selectedModel}
                  >
                    {loading ? `Tailoring with ${selectedProvider?.name || "AI"}...` : `Tailor with ${selectedProvider?.name || "AI"}`}
                  </button>
                </div>
              </div>
            )}

            {step === 2 && result && (
              <div className="rt-pane">
                <div className="rt-pane-head">
                  <h2>
                    Tailored for {role} @ {company}
                  </h2>
                  <div className="rt-actions-inline">
                    <button type="button" className="rt-ghost-btn" onClick={handleCopy}>
                      {copied ? "Copied" : "Copy"}
                    </button>
                    <button type="button" className="rt-ghost-btn" onClick={handleDownload}>
                      Download .tex
                    </button>
                    <button type="button" className="rt-overleaf-btn" onClick={handleOverleaf}>
                      Open in Overleaf
                    </button>
                  </div>
                </div>

                <div className="rt-note">
                  Tailored by {selectedProvider?.name || "AI"} with {selectedModel?.name || "selected model"}.
                </div>

                <textarea
                  value={result}
                  onChange={(e) => setResult(e.target.value)}
                  aria-label="Tailored LaTeX result"
                  className="rt-textarea rt-textarea-large"
                />

                <div className="rt-footer-row">
                  <button
                    type="button"
                    className="rt-ghost-btn"
                    onClick={() => {
                      setStep(1);
                      setResult("");
                    }}
                  >
                    Try another version
                  </button>
                  <button
                    type="button"
                    className="rt-primary-btn"
                    onClick={() => {
                      clearDraft();
                    }}
                  >
                    Start new application
                  </button>
                </div>
              </div>
            )}
          </section>

          <aside className="rt-side-card">
            <div className="rt-side-section">
              <h3>Recent generations</h3>
              {history.length === 0 && <p>No generations yet.</p>}
              {history.map((item) => (
                <button key={item.id} type="button" className="rt-history-item" onClick={() => handleLoadHistory(item)}>
                  <strong>{item.role} @ {item.company}</strong>
                  <span>{item.providerName} • {new Date(item.createdAt).toLocaleString()}</span>
                </button>
              ))}
            </div>

            <div className="rt-side-section">
              <h3>Provider usage</h3>
              {providerUsage.length === 0 && <p>Generate a few resumes to see trends.</p>}
              {providerUsage.map(([name, count]) => (
                <div key={name} className="rt-usage-row">
                  <span>{name}</span>
                  <strong>{count}</strong>
                </div>
              ))}
            </div>

            <div className="rt-side-section">
              <h3>Important checklist</h3>
              <ul>
                <li>Mirror keywords from the JD naturally.</li>
                <li>Keep metrics and outcomes visible in bullets.</li>
                <li>Do not add unverified tools or experience.</li>
                <li>Compile your final .tex in Overleaf before sending.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
