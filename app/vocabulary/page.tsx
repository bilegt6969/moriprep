"use client";

import { isDue, isNew, type SrsCard } from "@/lib/vocabulary-srs";
import { HUES, MpIcon, MpPage, MpSection, MpStat, Rise, type Hue } from "components/mp/kit";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  FileText,
  Layers3,
  Plus,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  loadVocabularyProgress,
  VOCABULARY_DECKS,
  type VocabularyDeck,
  type VocabularyProgress,
} from "./data";

const DECK_ICONS = [FileText, BookOpen, Sparkles, Layers3, Clock3];
const DECK_HUES: Hue[] = ["pink", "purple", "blue", "teal", "orange"];
const ACTIVE_DECKS_STORAGE_KEY = "activeVocabDecks";

function getStudyCounts(
  deck: VocabularyDeck,
  savedCards: SrsCard[],
): { newCount: number; dueCount: number } {
  const savedById = new Map(savedCards.map((card) => [card.id, card]));
  const now = Date.now();
  return deck.cards.reduce(
    (counts, term) => {
      const saved = savedById.get(term.id);
      if (!saved || isNew(saved)) counts.newCount += 1;
      else if (isDue(saved, now)) counts.dueCount += 1;
      return counts;
    },
    { newCount: 0, dueCount: 0 },
  );
}

function DeckCard({
  deck,
  icon,
  hue,
  newCount,
  dueCount,
  isActive,
  onToggle,
}: {
  deck: VocabularyDeck;
  icon: (typeof DECK_ICONS)[number];
  hue: Hue;
  newCount: number;
  dueCount: number;
  isActive: boolean;
  onToggle: () => void;
}) {
  const h = HUES[hue];
  const total = deck.cards.length;
  const learned = Math.max(0, total - newCount);
  return (
    <Rise as="article" className="mp-card flex h-full flex-col">
      <div className="flex items-start justify-between gap-4">
        <MpIcon icon={icon} hue={hue} size={40} />
        <button
          type="button"
          onClick={onToggle}
          aria-label={`${isActive ? "Remove" : "Add"} ${deck.name} ${isActive ? "from" : "to"} active decks`}
          aria-pressed={isActive}
          className="mp-press flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-blue)]"
          style={
            isActive
              ? { background: h.c, color: "#fff" }
              : { background: "#fff", color: "var(--mp-muted)", boxShadow: "0 0 0 1px var(--mp-line)" }
          }
        >
          {isActive ? <Check className="h-3.5 w-3.5" strokeWidth={2.6} /> : <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />}
          {isActive ? "Active" : "Add"}
        </button>
      </div>

      <h2 className="mt-6 text-[22px] font-semibold leading-tight tracking-[-0.03em]">{deck.name}</h2>
      <p className="mt-1.5 min-h-10 text-[14px] leading-snug text-[var(--mp-muted)]">{deck.description}</p>

      <dl className="mp-inset mt-5 space-y-3 p-4">
        {deck.cards.slice(0, 2).map((term) => (
          <div key={term.id}>
            <dt className="text-[14px] font-semibold" style={{ color: h.d }}>
              {term.word}
            </dt>
            <dd className="mt-0.5 text-[13px] leading-snug text-[var(--mp-muted)]">{term.definition}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-[13px]">
          <span className="text-[var(--mp-muted)]">
            <span className="font-semibold text-[var(--mp-ink)]">{learned}</span> of {total} started
          </span>
          <span className="flex items-center gap-3 text-[var(--mp-muted)]">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" style={{ color: h.c }} /> {newCount} new
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3.5 w-3.5" style={{ color: HUES.orange.c }} /> {dueCount} due
            </span>
          </span>
        </div>
        <div className="mp-track !h-1.5">
          <span style={{ width: `${total ? (learned / total) * 100 : 0}%`, background: h.c }} />
        </div>
      </div>

      <div className="mt-auto pt-6">
        <Link
          href={`/vocabulary/study?deck=${deck.id}`}
          className="mp-btn mp-btn--ink mp-press w-full justify-between"
        >
          {dueCount > 0 ? `Review ${dueCount} due` : newCount === total ? "Start this deck" : "Keep studying"}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </Rise>
  );
}

export default function VocabularyPage() {
  const [mounted, setMounted] = useState(false);
  const [activeDecks, setActiveDecks] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState<VocabularyProgress>({});
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedDecks = localStorage.getItem(ACTIVE_DECKS_STORAGE_KEY);
      if (savedDecks) {
        const parsed: unknown = JSON.parse(savedDecks);
        if (
          !Array.isArray(parsed) ||
          !parsed.every((deckId) => typeof deckId === "string")
        ) {
          throw new Error(
            "Saved active vocabulary decks have an invalid format.",
          );
        }
        const availableDecks = new Set(VOCABULARY_DECKS.map((deck) => deck.id));
        setActiveDecks(
          new Set(parsed.filter((deckId) => availableDecks.has(deckId))),
        );
      }
      setProgress(loadVocabularyProgress());
      setStorageError(null);
    } catch (error) {
      console.error("Could not load vocabulary progress.", error);
      setStorageError(
        error instanceof Error
          ? error.message
          : "Could not load saved progress.",
      );
    } finally {
      setMounted(true);
    }
  }, []);

  const toggleDeck = (deckId: string) => {
    const next = new Set(activeDecks);
    if (next.has(deckId)) next.delete(deckId);
    else next.add(deckId);
    try {
      localStorage.setItem(ACTIVE_DECKS_STORAGE_KEY, JSON.stringify([...next]));
      setActiveDecks(next);
      setStorageError(null);
    } catch (error) {
      console.error("Could not save active vocabulary decks.", error);
      setStorageError(
        error instanceof Error
          ? error.message
          : "Could not save deck selection.",
      );
    }
  };

  const totalCards = VOCABULARY_DECKS.reduce(
    (total, deck) => total + deck.cards.length,
    0,
  );
  const totalStudyCounts = VOCABULARY_DECKS.reduce(
    (totals, deck) => {
      const counts = getStudyCounts(deck, progress[deck.id] ?? []);
      return {
        newCount: totals.newCount + counts.newCount,
        dueCount: totals.dueCount + counts.dueCount,
      };
    },
    { newCount: 0, dueCount: 0 },
  );

  if (!mounted) {
    return (
      <div className="mx-auto w-full max-w-[1120px] pt-6" aria-busy="true">
        <div className="h-14 w-full max-w-md animate-pulse rounded-2xl bg-[#f5f5f7]" />
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-96 animate-pulse rounded-[28px] bg-[#f5f5f7]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <MpPage>
      {storageError && (
        <p role="alert" className="mb-5 rounded-2xl px-4 py-3 text-sm" style={{ background: HUES.yellow.t, color: HUES.yellow.d }}>
          Saved progress could not be loaded or updated: {storageError}
        </p>
      )}
      <Rise as="header" className="mb-10 flex items-end justify-between gap-6 md:mb-14">
        <div className="min-w-0 max-w-[42rem]">
          <p className="mp-eyebrow mb-3 flex items-center gap-2" style={{ color: HUES.pink.c }}>
            Vocabulary
            <span className="mp-chip !h-[22px] !px-2 !text-[11px]" style={{ background: HUES.pink.t }}>
              Beta
            </span>
          </p>
          <h1 className="mp-display">Make every word stick.</h1>
          <p className="mp-lede mt-4 max-w-[32rem]">
            Pick a deck, review a few words a day, and let spaced repetition decide what comes back
            and when.
          </p>
        </div>
        <img
          src="/character/tutor.png"
          alt=""
          className="pointer-events-none hidden w-[200px] shrink-0 select-none object-contain lg:block"
        />
      </Rise>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <MpStat label="Due now" value={totalStudyCounts.dueCount} hue="orange" icon={Clock3} foot="Words ready to review" />
        <MpStat label="New" value={totalStudyCounts.newCount} hue="pink" icon={Sparkles} foot="Not studied yet" />
        <MpStat label="Active decks" value={activeDecks.size} hue="purple" icon={Layers3} foot={`of ${VOCABULARY_DECKS.length} decks`} />
        <MpStat label="Words" value={totalCards.toLocaleString()} hue="blue" icon={BookOpen} foot="Across every deck" />
      </div>

      <MpSection title="Your decks." sub="Add the ones you're working on. Each deck saves its own progress.">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {VOCABULARY_DECKS.map((deck, index) => (
            <DeckCard
              key={deck.id}
              deck={deck}
              icon={DECK_ICONS[index] ?? BookOpen}
              hue={DECK_HUES[index % DECK_HUES.length]}
              {...getStudyCounts(deck, progress[deck.id] ?? [])}
              isActive={activeDecks.has(deck.id)}
              onToggle={() => toggleDeck(deck.id)}
            />
          ))}
        </div>
      </MpSection>
    </MpPage>
  );
}
