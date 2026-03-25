import { useState, useRef, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { PerplexityAttribution } from "@/components/PerplexityAttribution";
import {
  Mic,
  MicOff,
  ArrowRight,
  ArrowLeft,
  Copy,
  ExternalLink,
  Check,
  Sparkles,
  Lightbulb,
  RotateCcw,
  ChevronDown,
  MessageCircle,
  Send,
  Plug,
  Wrench,
  Route,
  Zap,
  ChevronRight,
  FileText,
  Map,
} from "lucide-react";
import { buildOptimizedPrompt, buildBauplan, type Bauplan } from "@/lib/promptEngine";

// ─── Static questionnaire ────────────────────────────────────────────
const QUESTIONS = [
  {
    id: "name",
    label: "Projektname",
    question: "Wie soll dein Projekt heißen?",
    placeholder: "z.B. TaskFlow, MealPlanner, BudgetTracker...",
    hint: "Ein kurzer, einprägsamer Name für deine Idee.",
  },
  {
    id: "problem",
    label: "Problem",
    question: "Welches Problem löst deine Idee?",
    placeholder: "Beschreibe das Problem, das du angehen möchtest...",
    hint: "Je konkreter, desto besser der Prompt.",
  },
  {
    id: "target",
    label: "Zielgruppe",
    question: "Für wen ist das gedacht?",
    placeholder: "z.B. Freelancer, Studenten, kleine Unternehmen...",
    hint: "Wer wird das Tool oder die App nutzen?",
  },
  {
    id: "features",
    label: "Funktionen",
    question: "Welche Kernfunktionen soll es haben?",
    placeholder: "Liste die wichtigsten Features auf...",
    hint: "Fokussiere dich auf die 3–5 wichtigsten Funktionen.",
  },
  {
    id: "tech",
    label: "Technik",
    question: "Gibt es technische Präferenzen?",
    placeholder: "z.B. React, API-Anbindung, Datenbank, Mobile-first...",
    hint: "Optional: Technologien, Integrationen oder Plattform-Wünsche.",
  },
  {
    id: "style",
    label: "Design",
    question: "Wie soll es aussehen und sich anfühlen?",
    placeholder: "z.B. minimalistisch, dunkel, verspielt, professionell...",
    hint: "Beschreibe den visuellen Stil oder nenne Referenzen.",
  },
];

// ─── Guided Interview logic ──────────────────────────────────────────
interface InterviewStep {
  id: string;
  question: string;
  answer: string;
  category: string;
}

const INTERVIEW_FLOW: {
  id: string;
  category: string;
  question: string;
  followUp: (answer: string) => string;
}[] = [
  {
    id: "intro",
    category: "Idee",
    question:
      "Erzähl mir in ein bis zwei Sätzen: Was schwebt dir vor? Was möchtest du bauen oder umsetzen?",
    followUp: (a) =>
      `Spannend! „${a.length > 80 ? a.slice(0, 80) + "…" : a}" — das klingt nach einem konkreten Vorhaben. Für wen genau soll das sein? Wer würde es täglich nutzen?`,
  },
  {
    id: "audience",
    category: "Zielgruppe",
    question: "", // filled dynamically via followUp
    followUp: (a) =>
      `Verstanden — ${a.length > 60 ? a.slice(0, 60) + "…" : a}. Welches Problem oder welchen Schmerz löst dein Projekt für diese Nutzer? Was nervt sie heute am meisten?`,
  },
  {
    id: "pain",
    category: "Problem",
    question: "",
    followUp: (_a) =>
      "Jetzt wird es konkret: Welche 3–5 Kernfunktionen muss das Produkt haben, damit es dieses Problem wirklich löst?",
  },
  {
    id: "features",
    category: "Funktionen",
    question: "",
    followUp: (_a) =>
      "Super. Gibt es einen bestimmten Stil oder Look, den du dir vorstellst? Zum Beispiel minimalistisch, bunt, dunkel, wie eine bestimmte App? Oder bestimmte Farben?",
  },
  {
    id: "design",
    category: "Design",
    question: "",
    followUp: (_a) =>
      `Fast fertig! Hast du technische Wünsche? Zum Beispiel bestimmte Technologien (React, Vue, etc.), Integrationen (API, Datenbank), oder soll es besonders mobil-optimiert sein? Wenn nicht, schreib einfach „keine“.`,
  },
  {
    id: "tech",
    category: "Technik",
    question: "",
    followUp: (_a) =>
      `Letzte Frage: Gibt es noch etwas Wichtiges, das ich wissen sollte? Besondere Anforderungen, Einschränkungen oder Details? Wenn nicht, schreib „fertig“.`,
  },
  {
    id: "extra",
    category: "Sonstiges",
    question: "",
    followUp: (_a) => "",
  },
];

function generateInterviewPrompt(steps: InterviewStep[]): string {
  // Map interview categories to PromptInputs fields
  const categoryToField: Record<string, string> = {
    Idee: "idea",
    Zielgruppe: "target",
    Problem: "problem",
    Funktionen: "features",
    Design: "style",
    Technik: "tech",
    Sonstiges: "extra",
  };

  const inputs: Record<string, string> = {};
  for (const step of steps) {
    const val = step.answer.trim();
    if (val && !/^(keine|nein|fertig|nix|nichts|no)$/i.test(val)) {
      const field = categoryToField[step.category] || "extra";
      inputs[field] = inputs[field] ? `${inputs[field]}. ${val}` : val;
    }
  }

  return buildOptimizedPrompt(inputs);
}

// ─── Types ───────────────────────────────────────────────────────────
type Answers = Record<string, string>;

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

type AppMode = "landing" | "voice" | "text" | "interview" | "result";

function generatePrompt(voiceInput: string, answers: Answers): string {
  return buildOptimizedPrompt({
    idea: voiceInput || undefined,
    projectName: answers.name || undefined,
    problem: answers.problem || undefined,
    target: answers.target || undefined,
    features: answers.features || undefined,
    tech: answers.tech || undefined,
    style: answers.style || undefined,
  });
}

// ─── Component ───────────────────────────────────────────────────────
export default function Home() {
  const [mode, setMode] = useState<AppMode>("landing");
  const [voiceInput, setVoiceInput] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [copied, setCopied] = useState(false);
  const [textIdea, setTextIdea] = useState("");
  const [resultTab, setResultTab] = useState<"prompt" | "bauplan">("prompt");
  const [bauplan, setBauplan] = useState<Bauplan | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Interview state ──
  const [interviewSteps, setInterviewSteps] = useState<InterviewStep[]>([]);
  const [interviewIndex, setInterviewIndex] = useState(0);
  const [interviewInput, setInterviewInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const interviewInputRef = useRef<HTMLTextAreaElement>(null);

  const hasSpeechSupport =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  // ── Speech Recognition ──
  const startRecording = useCallback(() => {
    if (!hasSpeechSupport) return;
    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "de-DE";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let newFinal = "";
      let interim = "";
      // Only process results starting from resultIndex to avoid duplicates
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          newFinal += transcript + " ";
        } else {
          interim += transcript;
        }
      }
      if (newFinal) {
        setVoiceInput((prev) => (prev + " " + newFinal).trim());
      }
      setInterimText(interim);
    };
    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => {
      setIsRecording(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  }, [hasSpeechSupport]);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
      setInterimText("");
    }
  }, []);

  // ── Text questionnaire handlers ──
  const handleNextStep = () => {
    if (currentStep < QUESTIONS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      const inputs = {
        idea: voiceInput || textIdea || undefined,
        projectName: answers.name || undefined,
        problem: answers.problem || undefined,
        target: answers.target || undefined,
        features: answers.features || undefined,
        tech: answers.tech || undefined,
        style: answers.style || undefined,
      };
      goToResult(generatePrompt(voiceInput || textIdea, answers), inputs);
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };

  const handleSkipToResult = () => {
    const inputs = {
      idea: voiceInput || textIdea || undefined,
      projectName: answers.name || undefined,
      problem: answers.problem || undefined,
      target: answers.target || undefined,
      features: answers.features || undefined,
      tech: answers.tech || undefined,
      style: answers.style || undefined,
    };
    goToResult(generatePrompt(voiceInput || textIdea, answers), inputs);
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenPerplexity = () => {
    const encoded = encodeURIComponent(generatedPrompt);
    window.open(
      `https://www.perplexity.ai/search?q=${encoded}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  // Helper: generate prompt + bauplan and navigate to result
  const goToResult = (prompt: string, inputs: Parameters<typeof buildBauplan>[0]) => {
    setGeneratedPrompt(prompt);
    setBauplan(buildBauplan(inputs));
    setResultTab("prompt");
    setMode("result");
  };

  const handleReset = () => {
    setMode("landing");
    setVoiceInput("");
    setTextIdea("");
    setInterimText("");
    setCurrentStep(0);
    setAnswers({});
    setGeneratedPrompt("");
    setBauplan(null);
    setCopied(false);
    setResultTab("prompt");
    setInterviewSteps([]);
    setInterviewIndex(0);
    setInterviewInput("");
    setIsTyping(false);
  };

  const handleVoiceDone = () => {
    stopRecording();
    if (voiceInput.trim()) {
      setCurrentStep(0);
      setMode("text");
    }
  };

  const handleTextDone = () => {
    if (textIdea.trim()) {
      setCurrentStep(0);
      setMode("text");
    }
  };

  // ── Interview handlers ──
  const startInterview = () => {
    setInterviewSteps([]);
    setInterviewIndex(0);
    setInterviewInput("");
    setMode("interview");
  };

  const handleInterviewSubmit = () => {
    const answer = interviewInput.trim();
    if (!answer) return;

    const currentFlowStep = INTERVIEW_FLOW[interviewIndex];

    // Record this step
    const newStep: InterviewStep = {
      id: currentFlowStep.id,
      category: currentFlowStep.category,
      question:
        interviewIndex === 0
          ? currentFlowStep.question
          : interviewSteps.length > 0
            ? "" // question already shown in chat
            : currentFlowStep.question,
      answer,
    };

    const updatedSteps = [...interviewSteps, newStep];
    setInterviewSteps(updatedSteps);
    setInterviewInput("");

    const nextIndex = interviewIndex + 1;

    if (nextIndex >= INTERVIEW_FLOW.length) {
      // All done — generate prompt
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        const prompt = generateInterviewPrompt(updatedSteps);
        const categoryToField: Record<string, string> = { Idee: "idea", Zielgruppe: "target", Problem: "problem", Funktionen: "features", Design: "style", Technik: "tech", Sonstiges: "extra" };
        const inputs: Record<string, string> = {};
        for (const s of updatedSteps) {
          const v = s.answer.trim();
          if (v && !/^(keine|nein|fertig|nix|nichts|no)$/i.test(v)) {
            const f = categoryToField[s.category] || "extra";
            inputs[f] = inputs[f] ? `${inputs[f]}. ${v}` : v;
          }
        }
        goToResult(prompt, inputs);
      }, 600);
    } else {
      // Show typing indicator, then next question
      setIsTyping(true);
      setInterviewIndex(nextIndex);
      setTimeout(() => {
        setIsTyping(false);
      }, 500 + Math.random() * 400);
    }
  };

  // Auto-focus and scroll
  useEffect(() => {
    if (mode === "text" && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [mode, currentStep]);

  useEffect(() => {
    if (mode === "interview" && chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [mode, interviewSteps, isTyping]);

  useEffect(() => {
    if (mode === "interview" && !isTyping && interviewInputRef.current) {
      interviewInputRef.current.focus();
    }
  }, [mode, isTyping, interviewIndex]);

  const currentQuestion = QUESTIONS[currentStep];
  const currentAnswer = answers[currentQuestion?.id] || "";
  const filledAnswers = QUESTIONS.filter((q) => answers[q.id]?.trim()).length;

  // Build the current interview question from the flow
  const currentInterviewQuestion =
    interviewIndex < INTERVIEW_FLOW.length
      ? interviewIndex === 0
        ? INTERVIEW_FLOW[0].question
        : interviewSteps.length > 0
          ? INTERVIEW_FLOW[interviewIndex - 1].followUp(
              interviewSteps[interviewSteps.length - 1].answer
            )
          : INTERVIEW_FLOW[interviewIndex].question
      : "";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="w-full border-b border-border/40 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <button
            onClick={handleReset}
            className="flex items-center gap-2.5 text-foreground hover:opacity-70 transition-opacity"
            data-testid="logo-home"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 32 32"
              fill="none"
              aria-label="IdeaForge Logo"
            >
              <rect
                x="2"
                y="2"
                width="28"
                height="28"
                rx="8"
                fill="currentColor"
                opacity="0.08"
              />
              <path
                d="M16 8L16 24M10 12L16 8L22 12M10 20L16 24L22 20"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-sm font-semibold tracking-tight">
              IdeaForge
            </span>
          </button>

          {mode !== "landing" && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="text-muted-foreground text-xs h-8"
              data-testid="button-reset"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Neu starten
            </Button>
          )}
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-lg">
          {/* ═══ Landing ═══ */}
          {mode === "landing" && (
            <div className="animate-fade-in-up">
              <div className="text-center mb-12">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-muted-foreground text-xs font-medium mb-6">
                  <Sparkles className="w-3 h-3" />
                  Idea to Prompt
                </div>
                <h1 className="text-xl font-semibold tracking-tight text-foreground mb-3">
                  Deine Idee. Strukturiert.
                  <br />
                  <span className="text-muted-foreground font-normal">
                    Als perfekter Prompt.
                  </span>
                </h1>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
                  Sprich deine Idee ein, beschreibe sie schriftlich oder lass
                  dich durch intelligente Fragen zum Ziel führen.
                </p>
              </div>

              <div className="space-y-3">
                {hasSpeechSupport && (
                  <button
                    onClick={() => setMode("voice")}
                    className="w-full group relative flex items-center gap-4 p-4 rounded-xl bg-card border border-border/50 hover:border-border/80 transition-all duration-200 text-left"
                    data-testid="button-voice-mode"
                  >
                    <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                      <Mic className="w-[18px] h-[18px] text-foreground/60" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground">
                        Sprachaufnahme
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        Sprich deine Idee frei ein
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-muted-foreground/70 transition-colors" />
                  </button>
                )}

                <button
                  onClick={() => {
                    setTextIdea("");
                    setCurrentStep(-1);
                    setMode("text");
                  }}
                  className="w-full group relative flex items-center gap-4 p-4 rounded-xl bg-card border border-border/50 hover:border-border/80 transition-all duration-200 text-left"
                  data-testid="button-text-mode"
                >
                  <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                    <Lightbulb className="w-[18px] h-[18px] text-foreground/60" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground">
                      Text eingeben
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      Beschreibe deine Idee schriftlich
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-muted-foreground/70 transition-colors" />
                </button>

                <button
                  onClick={startInterview}
                  className="w-full group relative flex items-center gap-4 p-4 rounded-xl bg-card border border-border/50 hover:border-border/80 transition-all duration-200 text-left"
                  data-testid="button-interview-mode"
                >
                  <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                    <MessageCircle className="w-[18px] h-[18px] text-foreground/60" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground">
                      Geführtes Interview
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      Intelligente Fragen führen dich zum Prompt
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground/40 group-hover:text-muted-foreground/70 transition-colors" />
                </button>
              </div>
            </div>
          )}

          {/* ═══ Voice Recording ═══ */}
          {mode === "voice" && (
            <div className="animate-fade-in-up">
              <div className="text-center mb-8">
                <h2 className="text-lg font-semibold tracking-tight text-foreground mb-2">
                  Sprich deine Idee ein
                </h2>
                <p className="text-sm text-muted-foreground">
                  Drücke den Button und beschreibe deine Idee frei.
                </p>
              </div>

              <div className="flex justify-center mb-8">
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ${
                    isRecording
                      ? "bg-destructive text-white scale-110"
                      : "bg-foreground text-background hover:scale-105"
                  }`}
                  data-testid="button-record"
                >
                  {isRecording && (
                    <div className="absolute inset-0 rounded-full bg-destructive/20 animate-pulse-ring" />
                  )}
                  {isRecording ? (
                    <MicOff className="w-7 h-7 relative z-10" />
                  ) : (
                    <Mic className="w-7 h-7 relative z-10" />
                  )}
                </button>
              </div>

              <div className="min-h-[140px] rounded-xl bg-card border border-border/50 p-5 mb-6">
                {!voiceInput && !interimText && !isRecording && (
                  <p className="text-sm text-muted-foreground/40 text-center mt-10">
                    Deine Spracheingabe erscheint hier...
                  </p>
                )}
                {(voiceInput || interimText) && (
                  <p className="text-sm text-foreground leading-relaxed">
                    {voiceInput}
                    {interimText && (
                      <span className="text-muted-foreground/50">
                        {" "}
                        {interimText}
                      </span>
                    )}
                  </p>
                )}
                {isRecording && !voiceInput && !interimText && (
                  <p className="text-sm text-muted-foreground text-center mt-10 animate-pulse">
                    Höre zu...
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setMode("landing")}
                  className="flex-1 h-11"
                  data-testid="button-voice-back"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Zurück
                </Button>
                <Button
                  onClick={handleVoiceDone}
                  disabled={!voiceInput.trim()}
                  className="flex-1 h-11"
                  data-testid="button-voice-continue"
                >
                  Weiter verfeinern
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>

              {voiceInput.trim() && (
                <button
                  onClick={() => {
                    stopRecording();
                    const prompt = generatePrompt(voiceInput, answers);
                    goToResult(prompt, { idea: voiceInput || undefined });
                  }}
                  className="w-full mt-3 text-xs text-muted-foreground hover:text-foreground transition-colors text-center py-2"
                  data-testid="button-voice-skip"
                >
                  Direkt Prompt generieren (ohne Fragenkatalog)
                </button>
              )}
            </div>
          )}

          {/* ═══ Text Input + Questionnaire ═══ */}
          {mode === "text" && (
            <div className="animate-fade-in-up" key={currentStep}>
              {currentStep === -1 && (
                <>
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold tracking-tight text-foreground mb-2">
                      Beschreibe deine Idee
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Was möchtest du bauen? Beschreibe deine Vision.
                    </p>
                  </div>

                  <Textarea
                    ref={textareaRef}
                    value={textIdea}
                    onChange={(e) => setTextIdea(e.target.value)}
                    placeholder="Ich möchte eine App bauen, die..."
                    className="min-h-[140px] text-sm resize-none rounded-xl border-border/50 bg-card placeholder:text-muted-foreground/40 focus-visible:ring-1 focus-visible:ring-foreground/10 focus-visible:border-foreground/20 mb-6"
                    data-testid="input-idea"
                  />

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={() => setMode("landing")}
                      className="flex-1 h-11"
                      data-testid="button-text-back"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Zurück
                    </Button>
                    <Button
                      onClick={handleTextDone}
                      disabled={!textIdea.trim()}
                      className="flex-1 h-11"
                      data-testid="button-text-continue"
                    >
                      Verfeinern
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </>
              )}

              {currentStep >= 0 && currentQuestion && (
                <>
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex gap-1.5">
                        {QUESTIONS.map((q, i) => (
                          <button
                            key={q.id}
                            onClick={() => setCurrentStep(i)}
                            className={`h-1 rounded-full transition-all duration-300 ${
                              i <= currentStep
                                ? "bg-foreground w-6"
                                : answers[q.id]?.trim()
                                  ? "bg-foreground/25 w-4"
                                  : "bg-foreground/8 w-4"
                            }`}
                            data-testid={`progress-step-${i}`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-muted-foreground/60 tabular-nums">
                        {currentStep + 1} / {QUESTIONS.length}
                      </span>
                    </div>
                  </div>

                  <Badge
                    variant="secondary"
                    className="mb-3 text-xs font-medium"
                  >
                    {currentQuestion.label}
                  </Badge>

                  <h2 className="text-lg font-semibold tracking-tight text-foreground mb-1.5">
                    {currentQuestion.question}
                  </h2>
                  <p className="text-xs text-muted-foreground mb-5">
                    {currentQuestion.hint}
                  </p>

                  <Textarea
                    ref={textareaRef}
                    value={currentAnswer}
                    onChange={(e) =>
                      setAnswers({
                        ...answers,
                        [currentQuestion.id]: e.target.value,
                      })
                    }
                    placeholder={currentQuestion.placeholder}
                    className="min-h-[120px] text-sm resize-none rounded-xl border-border/50 bg-card placeholder:text-muted-foreground/40 focus-visible:ring-1 focus-visible:ring-foreground/10 focus-visible:border-foreground/20 mb-6"
                    data-testid={`input-${currentQuestion.id}`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && e.metaKey) {
                        handleNextStep();
                      }
                    }}
                  />

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      onClick={handlePrevStep}
                      disabled={currentStep === 0}
                      className="flex-shrink-0 h-11 w-11 p-0"
                      data-testid="button-prev"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      onClick={handleNextStep}
                      className="flex-1 h-11"
                      data-testid="button-next"
                    >
                      {currentStep === QUESTIONS.length - 1
                        ? "Prompt generieren"
                        : "Weiter"}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>

                  {filledAnswers >= 2 && (
                    <button
                      onClick={handleSkipToResult}
                      className="w-full mt-4 text-xs text-muted-foreground/60 hover:text-muted-foreground transition-colors text-center py-2 flex items-center justify-center gap-1"
                      data-testid="button-skip-to-result"
                    >
                      <ChevronDown className="w-3 h-3" />
                      Prompt jetzt generieren ({filledAnswers}/
                      {QUESTIONS.length} ausgefüllt)
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          {/* ═══ Guided Interview ═══ */}
          {mode === "interview" && (
            <div className="animate-fade-in-up flex flex-col h-[calc(100vh-180px)] max-h-[640px]">
              {/* Chat header */}
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Geführtes Interview
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Schritt {Math.min(interviewIndex + 1, INTERVIEW_FLOW.length)}{" "}
                    von {INTERVIEW_FLOW.length}
                  </p>
                </div>
                {interviewSteps.length >= 3 && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-8"
                    onClick={() => {
                      const prompt = generateInterviewPrompt(interviewSteps);
                      const catMap: Record<string, string> = { Idee: "idea", Zielgruppe: "target", Problem: "problem", Funktionen: "features", Design: "style", Technik: "tech", Sonstiges: "extra" };
                      const inp: Record<string, string> = {};
                      for (const s of interviewSteps) {
                        const v = s.answer.trim();
                        if (v && !/^(keine|nein|fertig)$/i.test(v)) {
                          const f = catMap[s.category] || "extra";
                          inp[f] = inp[f] ? `${inp[f]}. ${v}` : v;
                        }
                      }
                      goToResult(prompt, inp);
                    }}
                    data-testid="button-interview-finish-early"
                  >
                    Prompt generieren
                  </Button>
                )}
              </div>

              {/* Chat messages area */}
              <div className="flex-1 overflow-y-auto rounded-xl bg-card border border-border/50 p-4 mb-4 space-y-4">
                {/* Render the conversation */}
                {interviewSteps.map((step, i) => {
                  // Get the question that was asked for this step
                  const questionText =
                    i === 0
                      ? INTERVIEW_FLOW[0].question
                      : INTERVIEW_FLOW[i - 1].followUp(
                          interviewSteps[i - 1].answer
                        );
                  return (
                    <div key={step.id + "-" + i}>
                      {/* Question bubble */}
                      <div className="flex gap-3 mb-3">
                        <div className="w-7 h-7 rounded-full bg-foreground/8 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Sparkles className="w-3.5 h-3.5 text-foreground/50" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] leading-relaxed text-foreground">
                            {questionText}
                          </p>
                        </div>
                      </div>
                      {/* Answer bubble */}
                      <div className="flex justify-end mb-1">
                        <div className="max-w-[85%] bg-foreground text-background rounded-2xl rounded-br-md px-4 py-2.5">
                          <p className="text-[13px] leading-relaxed">
                            {step.answer}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Current question (if not answered yet) */}
                {!isTyping &&
                  interviewIndex < INTERVIEW_FLOW.length &&
                  currentInterviewQuestion && (
                    <div className="flex gap-3 animate-fade-in-up">
                      <div className="w-7 h-7 rounded-full bg-foreground/8 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Sparkles className="w-3.5 h-3.5 text-foreground/50" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] leading-relaxed text-foreground">
                          {currentInterviewQuestion}
                        </p>
                      </div>
                    </div>
                  )}

                {/* Typing indicator */}
                {isTyping && (
                  <div className="flex gap-3">
                    <div className="w-7 h-7 rounded-full bg-foreground/8 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Sparkles className="w-3.5 h-3.5 text-foreground/50" />
                    </div>
                    <div className="flex items-center gap-1 py-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:0ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:150ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40 animate-bounce [animation-delay:300ms]" />
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>

              {/* Input area */}
              {interviewIndex < INTERVIEW_FLOW.length && (
                <div className="flex gap-2">
                  <Textarea
                    ref={interviewInputRef}
                    value={interviewInput}
                    onChange={(e) => setInterviewInput(e.target.value)}
                    placeholder="Deine Antwort..."
                    className="flex-1 min-h-[44px] max-h-[100px] text-sm resize-none rounded-xl border-border/50 bg-card placeholder:text-muted-foreground/40 focus-visible:ring-1 focus-visible:ring-foreground/10 focus-visible:border-foreground/20"
                    data-testid="input-interview"
                    disabled={isTyping}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleInterviewSubmit();
                      }
                    }}
                  />
                  <Button
                    onClick={handleInterviewSubmit}
                    disabled={!interviewInput.trim() || isTyping}
                    className="h-11 w-11 p-0 flex-shrink-0 rounded-xl"
                    data-testid="button-interview-send"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              )}

              {/* Back button */}
              {interviewSteps.length === 0 && !isTyping && (
                <Button
                  variant="ghost"
                  onClick={() => setMode("landing")}
                  className="mt-3 text-muted-foreground text-xs h-9"
                  data-testid="button-interview-back"
                >
                  <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                  Zurück zur Übersicht
                </Button>
              )}
            </div>
          )}

          {/* ═══ Result ═══ */}
          {mode === "result" && (
            <div className="animate-fade-in-up">
              <div className="text-center mb-6">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-muted-foreground text-xs font-medium mb-4">
                  <Check className="w-3 h-3" />
                  Prompt erstellt
                </div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground mb-2">
                  Dein Prompt ist fertig
                </h2>
                <p className="text-sm text-muted-foreground">
                  Kopiere den Prompt und nutze den Bauplan für optimale Ergebnisse.
                </p>
              </div>

              {/* Tab switcher */}
              <div className="flex gap-1 p-1 rounded-lg bg-secondary/50 mb-5" data-testid="result-tabs">
                <button
                  onClick={() => setResultTab("prompt")}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all ${
                    resultTab === "prompt"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  data-testid="tab-prompt"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Prompt
                </button>
                <button
                  onClick={() => setResultTab("bauplan")}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all ${
                    resultTab === "bauplan"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  data-testid="tab-bauplan"
                >
                  <Map className="w-3.5 h-3.5" />
                  Bauplan
                </button>
              </div>

              {/* Prompt tab */}
              {resultTab === "prompt" && (
                <>
                  <div className="rounded-xl bg-card border border-border/50 overflow-hidden mb-6">
                    <div className="px-5 py-3 border-b border-border/30 flex items-center justify-between gap-4">
                      <span className="text-xs font-medium text-muted-foreground">
                        Generierter Prompt
                      </span>
                      <span className="text-xs text-muted-foreground/50 tabular-nums">
                        {generatedPrompt.length} Zeichen
                      </span>
                    </div>
                    <div className="p-5 max-h-[360px] overflow-y-auto">
                      <pre className="text-[13px] leading-relaxed text-foreground whitespace-pre-wrap font-sans">
                        {generatedPrompt}
                      </pre>
                    </div>
                  </div>

                  <div className="flex gap-3 mb-3">
                    <Button
                      onClick={handleCopy}
                      variant="outline"
                      className="flex-1 h-11"
                      data-testid="button-copy"
                    >
                      {copied ? (
                        <Check className="w-4 h-4 mr-2" />
                      ) : (
                        <Copy className="w-4 h-4 mr-2" />
                      )}
                      {copied ? "Kopiert" : "Kopieren"}
                    </Button>
                    <Button
                      onClick={handleOpenPerplexity}
                      className="flex-1 h-11"
                      data-testid="button-open-perplexity"
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      In Perplexity öffnen
                    </Button>
                  </div>
                </>
              )}

              {/* Bauplan tab */}
              {resultTab === "bauplan" && bauplan && (
                <div className="space-y-5">
                  {/* Connectors */}
                  <div className="rounded-xl bg-card border border-border/50 overflow-hidden">
                    <div className="px-5 py-3 border-b border-border/30 flex items-center gap-2">
                      <Plug className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground">
                        Empfohlene Konnektoren
                      </span>
                    </div>
                    <div className="divide-y divide-border/20">
                      {bauplan.connectors.map((c, i) => (
                        <div key={i} className="px-5 py-4">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-sm">{c.icon}</span>
                              <span className="text-sm font-medium text-foreground">{c.name}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-amber-500 text-xs tracking-wider" title={`Priorität: ${c.rating}/5`}>
                                {"★".repeat(c.rating)}{"☆".repeat(5 - c.rating)}
                              </span>
                              <span className="text-[10px] text-muted-foreground/50">
                                {c.rating === 5 ? "Unverzichtbar" : c.rating === 4 ? "Sehr empfohlen" : c.rating === 3 ? "Empfohlen" : "Optional"}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-foreground/80 mb-1.5 pl-6">
                            {c.reason}
                          </p>
                          <p className="text-[11px] text-muted-foreground leading-relaxed pl-6 mb-1">
                            <span className="font-medium text-foreground/60">Aufgabe:</span> {c.task}
                          </p>
                          <p className="text-[11px] text-muted-foreground leading-relaxed pl-6">
                            <span className="font-medium text-foreground/60">Mehrwert:</span> {c.benefit}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Skills */}
                  <div className="rounded-xl bg-card border border-border/50 overflow-hidden">
                    <div className="px-5 py-3 border-b border-border/30 flex items-center gap-2">
                      <Wrench className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground">
                        Empfohlene Skills
                      </span>
                    </div>
                    <div className="divide-y divide-border/20">
                      {bauplan.skills.map((s, i) => (
                        <div key={i} className="px-5 py-4">
                          <div className="flex items-start gap-2 mb-1.5">
                            <code className="text-xs font-mono bg-secondary px-1.5 py-0.5 rounded text-foreground shrink-0 mt-px">
                              {s.name}
                            </code>
                          </div>
                          <p className="text-xs text-foreground/80 mb-1.5">{s.description}</p>
                          <p className="text-[11px] text-muted-foreground leading-relaxed mb-1">
                            <span className="font-medium text-foreground/60">Warum:</span> {s.reason}
                          </p>
                          <p className="text-[11px] text-foreground/70 leading-relaxed">
                            <Zap className="w-3 h-3 inline mr-1 text-amber-500" />
                            {s.impact}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Phases */}
                  <div className="rounded-xl bg-card border border-border/50 overflow-hidden">
                    <div className="px-5 py-3 border-b border-border/30 flex items-center gap-2">
                      <Route className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground">
                        Umsetzungsphasen
                      </span>
                    </div>
                    <div className="divide-y divide-border/20">
                      {bauplan.phases.map((p, i) => (
                        <div key={i} className="px-5 py-3.5">
                          <p className="text-sm font-medium text-foreground mb-2">{p.phase}</p>
                          <ul className="space-y-1">
                            {p.steps.map((step, j) => (
                              <li key={j} className="flex items-start gap-2 text-xs text-muted-foreground">
                                <ChevronRight className="w-3 h-3 mt-0.5 shrink-0 text-muted-foreground/40" />
                                {step}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tips */}
                  <div className="rounded-xl bg-secondary/30 border border-border/30 p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                      <span className="text-xs font-medium text-foreground">Profi-Tipps</span>
                    </div>
                    <ul className="space-y-2">
                      {bauplan.tips.map((tip, i) => (
                        <li key={i} className="text-xs text-muted-foreground leading-relaxed">
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <Button
                variant="ghost"
                onClick={handleReset}
                className="w-full text-muted-foreground h-11 mt-4"
                data-testid="button-new-idea"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-2" />
                Neue Idee starten
              </Button>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-border/20 py-4 px-6">
        <div className="max-w-2xl mx-auto flex items-center justify-center">
          <PerplexityAttribution />
        </div>
      </footer>
    </div>
  );
}
