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
} from "lucide-react";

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

type AppMode = "landing" | "voice" | "text" | "result";

function generatePrompt(voiceInput: string, answers: Answers): string {
  const parts: string[] = [];

  parts.push(
    "Erstelle mir eine vollständige, funktionale Webapplikation mit folgendem Briefing:\n"
  );

  if (voiceInput) {
    parts.push(`## Idee\n${voiceInput}\n`);
  }

  if (answers.name) {
    parts.push(`## Projektname\n${answers.name}\n`);
  }

  if (answers.problem) {
    parts.push(`## Problem & Lösung\n${answers.problem}\n`);
  }

  if (answers.target) {
    parts.push(`## Zielgruppe\n${answers.target}\n`);
  }

  if (answers.features) {
    parts.push(`## Kernfunktionen\n${answers.features}\n`);
  }

  if (answers.tech) {
    parts.push(`## Technische Anforderungen\n${answers.tech}\n`);
  }

  if (answers.style) {
    parts.push(`## Design & UX\n${answers.style}\n`);
  }

  parts.push(`## Anforderungen an die Umsetzung
- Erstelle eine vollständig funktionale Web-App (kein Mockup)
- Verwende einen modernen Tech-Stack (React, Tailwind CSS bevorzugt)
- Responsives Design (Mobile-first)
- Cleane, professionelle UI mit konsistentem Design-System
- Sinnvolle Fehlerbehandlung und Loading-States
- Barrierefreiheit (WCAG AA)
- Gut strukturierter, wartbarer Code`);

  return parts.join("\n");
}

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
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const hasSpeechSupport =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  const startRecording = useCallback(() => {
    if (!hasSpeechSupport) return;

    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "de-DE";

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let final = "";
      let interim = "";

      for (let i = 0; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += transcript + " ";
        } else {
          interim += transcript;
        }
      }

      if (final) {
        setVoiceInput((prev) => (prev + " " + final).trim());
      }
      setInterimText(interim);
    };

    recognition.onerror = () => {
      setIsRecording(false);
    };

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

  const handleNextStep = () => {
    if (currentStep < QUESTIONS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      const prompt = generatePrompt(voiceInput || textIdea, answers);
      setGeneratedPrompt(prompt);
      setMode("result");
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkipToResult = () => {
    const prompt = generatePrompt(voiceInput || textIdea, answers);
    setGeneratedPrompt(prompt);
    setMode("result");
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

  const handleReset = () => {
    setMode("landing");
    setVoiceInput("");
    setTextIdea("");
    setInterimText("");
    setCurrentStep(0);
    setAnswers({});
    setGeneratedPrompt("");
    setCopied(false);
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

  useEffect(() => {
    if (mode === "text" && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [mode, currentStep]);

  const currentQuestion = QUESTIONS[currentStep];
  const currentAnswer = answers[currentQuestion?.id] || "";

  const filledAnswers = QUESTIONS.filter((q) => answers[q.id]?.trim()).length;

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
          {/* Landing */}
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
                  Sprich deine Idee ein oder beschreibe sie schriftlich.
                  IdeaForge erstellt daraus einen optimalen Prompt für
                  Perplexity Computer.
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
              </div>
            </div>
          )}

          {/* Voice Recording */}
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
                    setGeneratedPrompt(prompt);
                    setMode("result");
                  }}
                  className="w-full mt-3 text-xs text-muted-foreground hover:text-foreground transition-colors text-center py-2"
                  data-testid="button-voice-skip"
                >
                  Direkt Prompt generieren (ohne Fragenkatalog)
                </button>
              )}
            </div>
          )}

          {/* Text Input + Questionnaire */}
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
                  {/* Progress */}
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

          {/* Result */}
          {mode === "result" && (
            <div className="animate-fade-in-up">
              <div className="text-center mb-8">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary text-muted-foreground text-xs font-medium mb-4">
                  <Check className="w-3 h-3" />
                  Prompt erstellt
                </div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground mb-2">
                  Dein Prompt ist fertig
                </h2>
                <p className="text-sm text-muted-foreground">
                  Kopiere ihn oder öffne ihn direkt in Perplexity.
                </p>
              </div>

              {/* Prompt display */}
              <div className="rounded-xl bg-card border border-border/50 overflow-hidden mb-6">
                <div className="px-5 py-3 border-b border-border/30 flex items-center justify-between gap-4">
                  <span className="text-xs font-medium text-muted-foreground">
                    Generierter Prompt
                  </span>
                  <span className="text-xs text-muted-foreground/50 tabular-nums">
                    {generatedPrompt.length} Zeichen
                  </span>
                </div>
                <div className="p-5 max-h-[320px] overflow-y-auto">
                  <pre className="text-[13px] leading-relaxed text-foreground whitespace-pre-wrap font-sans">
                    {generatedPrompt}
                  </pre>
                </div>
              </div>

              {/* Actions */}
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

              <Button
                variant="ghost"
                onClick={handleReset}
                className="w-full text-muted-foreground h-11"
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
