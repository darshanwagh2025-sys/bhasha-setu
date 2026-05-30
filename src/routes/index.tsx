import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Copy, Check, Loader2, Languages, Sparkles, Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { translateText } from "@/lib/translate.functions";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BhashaSetu — AI translator for Indian languages" },
      {
        name: "description",
        content:
          "Translate text between English and nine Indian languages with AI. Fast, accurate, and free.",
      },
      { property: "og:title", content: "BhashaSetu — AI Indian language translator" },
      {
        property: "og:description",
        content: "Translate between English, Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Kannada, Malayalam and Punjabi.",
      },
    ],
  }),
  component: Index,
});

type Lang = {
  code: string;
  name: string;
  native: string;
  sample: string;
  bcp47: string;
};

const LANGUAGES: Lang[] = [
  { code: "en", name: "English", native: "English", sample: "Aa", bcp47: "en-IN" },
  { code: "hi", name: "Hindi", native: "हिन्दी", sample: "अ", bcp47: "hi-IN" },
  { code: "mr", name: "Marathi", native: "मराठी", sample: "अ", bcp47: "mr-IN" },
  { code: "ta", name: "Tamil", native: "தமிழ்", sample: "அ", bcp47: "ta-IN" },
  { code: "te", name: "Telugu", native: "తెలుగు", sample: "అ", bcp47: "te-IN" },
  { code: "bn", name: "Bengali", native: "বাংলা", sample: "অ", bcp47: "bn-IN" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી", sample: "અ", bcp47: "gu-IN" },
  { code: "kn", name: "Kannada", native: "ಕನ್ನಡ", sample: "ಅ", bcp47: "kn-IN" },
  { code: "ml", name: "Malayalam", native: "മലയാളം", sample: "അ", bcp47: "ml-IN" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ", sample: "ਅ", bcp47: "pa-IN" },
];

const MAX_CHARS = 5000;

function Index() {
  const translate = useServerFn(translateText);
  const [source, setSource] = useState("en");
  const [target, setTarget] = useState("hi");
  const [text, setText] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      try { recognitionRef.current?.stop(); } catch {}
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  const sourceLang = useMemo(() => LANGUAGES.find((l) => l.code === source)!, [source]);
  const targetLang = useMemo(() => LANGUAGES.find((l) => l.code === target)!, [target]);

  const handleSwap = () => {
    setSource(target);
    setTarget(source);
    setText(output);
    setOutput(text);
  };

  const handleTranslate = async () => {
    if (!text.trim() || loading) return;
    setLoading(true);
    setOutput("");
    try {
      const result = await translate({
        data: {
          text: text.trim(),
          sourceLang: sourceLang.name,
          targetLang: targetLang.name,
        },
      });
      if (result.error) {
        toast.error(result.error);
      } else {
        setOutput(result.translation);
      }
    } catch (e) {
      console.error(e);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 1500);
  };

  const handleMic = () => {
    if (listening) {
      try { recognitionRef.current?.stop(); } catch {}
      setListening(false);
      return;
    }
    const SR: any =
      (typeof window !== "undefined" &&
        ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) ||
      null;
    if (!SR) {
      toast.error("Voice input is not supported in this browser.");
      return;
    }
    const rec = new SR();
    rec.lang = sourceLang.bcp47;
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = "";
    rec.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      setText(((finalText + interim) as string).slice(0, MAX_CHARS));
    };
    rec.onerror = (e: any) => {
      console.error("speech error", e);
      toast.error(`Mic error: ${e.error ?? "unknown"}`);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch (err) {
      console.error(err);
      setListening(false);
    }
  };

  const handleSpeak = () => {
    if (!output) return;
    const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
    if (!synth) {
      toast.error("Speech is not supported in this browser.");
      return;
    }
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(output);
    u.lang = targetLang.bcp47;
    const voices = synth.getVoices();
    const match = voices.find((v) => v.lang?.toLowerCase().startsWith(targetLang.bcp47.toLowerCase()))
      || voices.find((v) => v.lang?.toLowerCase().startsWith(targetLang.code));
    if (match) u.voice = match;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.cancel();
    synth.speak(u);
    setSpeaking(true);
  };

  return (
    <main className="min-h-screen w-full">
      <Toaster position="top-center" richColors />

      {/* Tricolor stripe */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[var(--saffron)] via-white to-[var(--india-green)]" />

      <header className="mx-auto max-w-6xl px-6 pt-10 pb-6 sm:pt-14">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[var(--saffron)] to-[var(--india-green)] text-white shadow-lg shadow-[color:color-mix(in_oklab,var(--saffron)_25%,transparent)]">
            <Languages className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Bhasha<span className="text-gradient-tri">Setu</span>
            </h1>
            <p className="text-sm text-muted-foreground">
              A bridge across India's languages, powered by AI.
            </p>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        {/* Language selectors */}
        <div className="mb-4 grid grid-cols-1 items-stretch gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <LangPicker label="Translate from" value={source} onChange={setSource} exclude={target} />
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap languages"
              className="group grid h-11 w-11 place-items-center rounded-full border border-border bg-card text-foreground shadow-sm transition hover:bg-secondary hover:rotate-180 hover:duration-300"
            >
              <ArrowLeftRight className="h-4 w-4 transition-transform" />
            </button>
          </div>
          <LangPicker label="Translate to" value={target} onChange={setTarget} exclude={source} />
        </div>

        {/* Panels */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Input */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {sourceLang.native}
              </span>
              <span
                className={`text-xs tabular-nums ${
                  text.length > MAX_CHARS ? "text-destructive" : "text-muted-foreground"
                }`}
              >
                {text.length} / {MAX_CHARS}
              </span>
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
              placeholder={`Type or paste text in ${sourceLang.name}…`}
              className="h-64 w-full resize-none bg-transparent text-lg leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/60"
            />
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleMic}
                  aria-label={listening ? "Stop recording" : "Start voice input"}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${
                    listening
                      ? "border-transparent bg-[var(--saffron)] text-white shadow-md animate-pulse"
                      : "border-border bg-card text-foreground hover:bg-secondary"
                  }`}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setText("");
                    setOutput("");
                  }}
                  className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  Clear
                </button>
              </div>
              <button
                type="button"
                onClick={handleTranslate}
                disabled={loading || !text.trim()}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[var(--saffron)] to-[oklch(0.68_0.2_40)] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[color:color-mix(in_oklab,var(--saffron)_30%,transparent)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Translating…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" /> Translate
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Output */}
          <div className="relative rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {targetLang.native}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSpeak}
                  disabled={!output}
                  aria-label={speaking ? "Stop speech" : "Read translation aloud"}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    speaking
                      ? "border-transparent bg-[var(--india-green)] text-white"
                      : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  {speaking ? "Stop" : "Listen"}
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!output}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="relative h-64 w-full overflow-auto text-lg leading-relaxed">
              {loading ? (
                <LoadingDots />
              ) : output ? (
                <p className="whitespace-pre-wrap text-foreground">{output}</p>
              ) : (
                <p className="text-muted-foreground/60">
                  Translation will appear here.
                </p>
              )}
            </div>
            <div className="mt-3 flex h-[34px] items-center text-xs text-muted-foreground">
              {output && !loading && <span>{output.length} characters</span>}
            </div>
          </div>
        </div>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            Made with <span className="text-[var(--saffron)]">♥</span> for India's many tongues.
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--india-green)]" />
            AI translation • Always review for nuance
          </span>
        </footer>
      </section>
    </main>
  );
}

function LangPicker({
  label,
  value,
  onChange,
  exclude,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  exclude?: string;
}) {
  const current = LANGUAGES.find((l) => l.code === value)!;
  return (
    <label className="group relative block rounded-2xl border border-border bg-card p-3 shadow-sm transition focus-within:ring-2 focus-within:ring-[var(--ring)]">
      <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div className="mt-1 flex items-center gap-3">
        <span className="font-display grid h-9 w-9 place-items-center rounded-lg bg-secondary text-base font-bold text-secondary-foreground">
          {current.sample}
        </span>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none bg-transparent text-base font-medium text-foreground outline-none"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code} disabled={l.code === exclude}>
              {l.name} — {l.native}
            </option>
          ))}
        </select>
      </div>
    </label>
  );
}

function LoadingDots() {
  return (
    <div className="flex h-full items-center gap-1.5">
      <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--saffron)] [animation-delay:-0.3s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--chakra)] [animation-delay:-0.15s]" />
      <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--india-green)]" />
    </div>
  );
}
