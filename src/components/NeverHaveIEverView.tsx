import React, {useMemo, useState} from 'react';
import {
  Check,
  EyeOff,
  Flame,
  HeartHandshake,
  ListChecks,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  UserCheck,
  WifiOff,
  X,
} from 'lucide-react';
import {INTENSITY_LABELS} from '../data/categories';
import {
  NEVER_CATEGORIES,
  NEVER_CATEGORY_MAP,
  PREDEFINED_NEVER_STATEMENTS,
} from '../data/neverHaveIEver';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {getEffectiveMaxIntensity} from '../lib/storage';
import {
  AppState,
  BucketListItem,
  CategoryId,
  Challenge,
  IntensityLevel,
  NeverAnswer,
  NeverCategoryId,
  NeverStatement,
} from '../types';

interface Props {
  state: AppState;
  onAnswer: (
    partnerKey: 'p1' | 'p2',
    statementId: string,
    answer: NeverAnswer
  ) => void;
  onDismissStatement: (statementId: string) => void;
  onAddCustomStatements: (statements: NeverStatement[]) => void;
  onAddToBucketList: (item: Omit<BucketListItem, 'id' | 'completed'>) => void;
  onConvertToChallenge: (challenge: Challenge, launchNow?: boolean) => void;
}

const ANSWER_OPTIONS: {
  id: NeverAnswer;
  label: string;
  shortLabel: string;
  tone: string;
}[] = [
  {
    id: 'facut',
    label: 'Am făcut',
    shortLabel: 'Am făcut',
    tone: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200',
  },
  {
    id: 'nu',
    label: 'Nu am făcut',
    shortLabel: 'Nu am făcut',
    tone: 'border-white/15 bg-white/5 text-rose-100/85',
  },
  {
    id: 'vreau',
    label: 'Aș vrea să încerc',
    shortLabel: 'Vreau să încerc',
    tone: 'border-[#E11D48]/55 bg-[#E11D48]/20 text-rose-100',
  },
  {
    id: 'prefer_nu',
    label: 'Prefer să nu răspund',
    shortLabel: 'Prefer să nu',
    tone: 'border-amber-500/35 bg-amber-500/10 text-amber-200',
  },
];

function mapNeverCategoryToChallengeCategory(cat: NeverCategoryId): CategoryId {
  switch (cat) {
    case 'locuri':
      return 'locuri-riscante';
    case 'pozitii':
      return 'pozitii';
    case 'roleplay':
      return 'roleplay';
    case 'dirty-talk':
      return 'dirty-talk';
    case 'jucarii':
      return 'senzorial';
    case 'indraznete':
      return 'seara-weekend';
    case 'trecut-fantezii':
      return 'adevar-provocare';
  }
}

function statementToActionTitle(text: string): string {
  const cleaned = text
    .replace(/^Nu am făcut niciodată\s+/i, '')
    .replace(/^Nu am încercat niciodată\s+/i, '')
    .replace(/^Nu am avut niciodată\s+/i, '')
    .replace(/^Nu am primit sau oferit niciodată\s+/i, '')
    .replace(/^Nu am\s+/i, '')
    .replace(/^Nu ne-am\s+/i, '')
    .replace(/^Nu i-am\s+/i, '')
    .replace(/^Nu m-am\s+/i, '')
    .replace(/\.$/, '')
    .trim();
  if (!cleaned) return 'Experiență nouă în doi';
  const capitalized = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return capitalized.length > 72 ? `${capitalized.slice(0, 69)}...` : capitalized;
}

export const NeverHaveIEverView: React.FC<Props> = ({
  state,
  onAnswer,
  onDismissStatement,
  onAddCustomStatements,
  onAddToBucketList,
  onConvertToChallenge,
}) => {
  const isOnline = useOnlineStatus();
  const effectiveMax = getEffectiveMaxIntensity(state);

  const isSyncedDevice = Boolean(state.sync.enabled && state.sync.pairCode);
  const syncedPartnerKey: 'p1' | 'p2' =
    state.sync.partnerSlot === 1 ? 'p2' : 'p1';

  const [localPartnerKey, setLocalPartnerKey] = useState<'p1' | 'p2'>('p1');
  const [privacyShieldOpen, setPrivacyShieldOpen] = useState(false);

  const activePartnerKey: 'p1' | 'p2' = isSyncedDevice
    ? syncedPartnerKey
    : localPartnerKey;
  const otherPartnerKey: 'p1' | 'p2' = activePartnerKey === 'p1' ? 'p2' : 'p1';

  const activePartnerName =
    activePartnerKey === 'p1' ? state.partners[0].name : state.partners[1].name;
  const otherPartnerName =
    otherPartnerKey === 'p1' ? state.partners[0].name : state.partners[1].name;

  const [innerTab, setInnerTab] = useState<'joaca' | 'rezultate' | 'adauga'>(
    'joaca'
  );
  const [selectedCategory, setSelectedCategory] = useState<
    NeverCategoryId | 'all'
  >('all');
  const [intensityFilter, setIntensityFilter] = useState<number>(5);
  const [onlyUnanswered, setOnlyUnanswered] = useState<boolean>(true);
  const [currentIndex, setCurrentIndex] = useState<number>(0);

  // Custom manual statement
  const [customText, setCustomText] = useState('');
  const [customCategory, setCustomCategory] =
    useState<NeverCategoryId>('indraznete');
  const [customIntensity, setCustomIntensity] = useState<IntensityLevel>(3);
  const [customFeedback, setCustomFeedback] = useState('');

  // AI Generator
  const [aiCategory, setAiCategory] = useState<NeverCategoryId>('indraznete');
  const [aiIntensity, setAiIntensity] = useState<IntensityLevel>(3);
  const [aiTopic, setAiTopic] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiSuccessMsg, setAiSuccessMsg] = useState('');

  // Track converted items locally so buttons give instant feedback
  const [addedBucketTexts, setAddedBucketTexts] = useState<string[]>([]);
  const [convertedChallengeIds, setConvertedChallengeIds] = useState<string[]>(
    []
  );

  const allStatements = useMemo(() => {
    const combined = [
      ...state.neverHaveIEver.customStatements,
      ...PREDEFINED_NEVER_STATEMENTS,
    ];
    return combined.filter(
      (s) => !state.neverHaveIEver.dismissedIds.includes(s.id)
    );
  }, [
    state.neverHaveIEver.customStatements,
    state.neverHaveIEver.dismissedIds,
  ]);

  const myAnswers =
    activePartnerKey === 'p1'
      ? state.neverHaveIEver.p1Answers
      : state.neverHaveIEver.p2Answers;
  const partnerAnswers =
    otherPartnerKey === 'p1'
      ? state.neverHaveIEver.p1Answers
      : state.neverHaveIEver.p2Answers;

  const filteredStatements = useMemo(() => {
    return allStatements.filter((s) => {
      if (selectedCategory !== 'all' && s.category !== selectedCategory) {
        return false;
      }
      if (s.intensity > intensityFilter) return false;
      if (onlyUnanswered && myAnswers[s.id]) return false;
      return true;
    });
  }, [
    allStatements,
    selectedCategory,
    intensityFilter,
    onlyUnanswered,
    myAnswers,
  ]);

  const safeIndex =
    filteredStatements.length > 0
      ? currentIndex % filteredStatements.length
      : 0;
  const currentStatement = filteredStatements[safeIndex] ?? null;

  // Compute revealed results ONLY for statements where BOTH partners have answered
  const revealedData = useMemo(() => {
    const p1Ans = state.neverHaveIEver.p1Answers;
    const p2Ans = state.neverHaveIEver.p2Answers;

    const bothWant: NeverStatement[] = [];
    const oneDidOneWants: Array<{
      statement: NeverStatement;
      whoDid: string;
      whoWants: string;
    }> = [];
    const bothDid: NeverStatement[] = [];
    const onlyOneDid: Array<{statement: NeverStatement; whoDid: string}> = [];
    let totalRevealed = 0;
    let hiddenPendingCount = 0;

    for (const s of allStatements) {
      const a1 = p1Ans[s.id];
      const a2 = p2Ans[s.id];

      if ((a1 && !a2) || (!a1 && a2)) {
        hiddenPendingCount++;
      }

      if (!a1 || !a2) continue;
      totalRevealed++;

      if (a1 === 'prefer_nu' || a2 === 'prefer_nu') {
        continue;
      }

      if (a1 === 'vreau' && a2 === 'vreau') {
        bothWant.push(s);
      } else if (a1 === 'facut' && a2 === 'vreau') {
        oneDidOneWants.push({
          statement: s,
          whoDid: state.partners[0].name,
          whoWants: state.partners[1].name,
        });
      } else if (a2 === 'facut' && a1 === 'vreau') {
        oneDidOneWants.push({
          statement: s,
          whoDid: state.partners[1].name,
          whoWants: state.partners[0].name,
        });
      } else if (a1 === 'facut' && a2 === 'facut') {
        bothDid.push(s);
      } else if (a1 === 'facut' && a2 === 'nu') {
        onlyOneDid.push({statement: s, whoDid: state.partners[0].name});
      } else if (a2 === 'facut' && a1 === 'nu') {
        onlyOneDid.push({statement: s, whoDid: state.partners[1].name});
      }
    }

    return {
      bothWant,
      oneDidOneWants,
      bothDid,
      onlyOneDid,
      totalRevealed,
      hiddenPendingCount,
    };
  }, [
    allStatements,
    state.neverHaveIEver.p1Answers,
    state.neverHaveIEver.p2Answers,
    state.partners,
  ]);

  const handleSelectAnswer = (ans: NeverAnswer) => {
    if (!currentStatement) return;
    onAnswer(activePartnerKey, currentStatement.id, ans);
    if (!onlyUnanswered) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customText.trim();
    if (!trimmed) return;
    const normalized = trimmed.toLowerCase().startsWith('nu am')
      ? trimmed
      : `Nu am făcut niciodată ${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`;
    const newItem: NeverStatement = {
      id: `nh-c-${Date.now()}`,
      category: customCategory,
      intensity: customIntensity,
      text: normalized,
      isCustom: true,
    };
    onAddCustomStatements([newItem]);
    setCustomText('');
    setCustomFeedback('Afirmația a fost adăugată în pachetul vostru!');
    window.setTimeout(() => setCustomFeedback(''), 3000);
  };

  const handleGenerateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiError('');
    setAiSuccessMsg('');
    setAiLoading(true);
    try {
      const catMeta = NEVER_CATEGORY_MAP[aiCategory];
      const res = await fetch('/api/never-have-i-ever', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          category: catMeta?.name || aiCategory,
          intensity: aiIntensity,
          partner1: state.partners[0].name,
          partner2: state.partners[1].name,
          customTopic: aiTopic.trim(),
          existingTexts: allStatements.slice(0, 20).map((s) => s.text),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Eroare la generare.');
      }
      const list = Array.isArray(data?.statements) ? data.statements : [];
      if (list.length === 0) {
        throw new Error('Nu s-au primit afirmații noi. Încearcă din nou.');
      }
      const created: NeverStatement[] = list
        .map((item: {text?: string}, idx: number) => ({
          id: `nh-ai-${Date.now()}-${idx}`,
          category: aiCategory,
          intensity: aiIntensity,
          text: String(item?.text || '').trim(),
          isAI: true,
        }))
        .filter((s: NeverStatement) => s.text.length > 5);

      if (created.length === 0) {
        throw new Error('Format invalid primit de la AI.');
      }
      onAddCustomStatements(created);
      setAiTopic('');
      setAiSuccessMsg(
        `S-au adăugat ${created.length} afirmații noi în categoria ${catMeta?.name}!`
      );
    } catch (err: unknown) {
      setAiError(
        err instanceof Error ? err.message : 'Eroare la generare cu AI.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddBucketFromStatement = (s: NeverStatement) => {
    const title = statementToActionTitle(s.text);
    onAddToBucketList({
      title,
      description: `Dorință comună din „Nu am făcut niciodată”: ${s.text}`,
      intensity: s.intensity,
      isCustom: true,
    });
    setAddedBucketTexts((prev) => (prev.includes(s.id) ? prev : [...prev, s.id]));
  };

  const handleConvertFromStatement = (
    s: NeverStatement,
    launchNow: boolean
  ) => {
    const actionTitle = statementToActionTitle(s.text);
    const challenge: Challenge = {
      id: `nh-ch-${Date.now()}`,
      category: mapNeverCategoryToChallengeCategory(s.category),
      intensity: s.intensity,
      title: `Dorință comună: ${actionTitle}`,
      description: `{active} și {target}, amândoi ați bifat că vreți să încercați asta: „${actionTitle}”. Pregătiți atmosfera, comunicați limitele cu blândețe și transformați curiozitatea în realitate în această seară.`,
      ruleOrTimer: 'Creat din Nu am făcut niciodată · Respectați ritmul amândurora',
      isAI: true,
      createdAt: new Date().toISOString(),
    };
    setConvertedChallengeIds((prev) =>
      prev.includes(s.id) ? prev : [...prev, s.id]
    );
    onConvertToChallenge(challenge, launchNow);
  };

  const currentMyAns = currentStatement ? myAnswers[currentStatement.id] : undefined;
  const currentOtherAns = currentStatement
    ? partnerAnswers[currentStatement.id]
    : undefined;
  const bothAnsweredCurrent = Boolean(currentMyAns && currentOtherAns);

  return (
    <div className="space-y-5">
      {/* Header & Secret Identity Bar */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-2xl font-semibold text-white">
                Nu am făcut niciodată
              </h2>
              <span className="text-[11px] font-mono-nums px-2 py-0.5 rounded-lg bg-[#E11D48]/20 text-rose-200 border border-[#E11D48]/30">
                {allStatements.length} afirmații
              </span>
            </div>
            <p className="text-xs text-rose-200/70 mt-1">
              Răspunsurile tale rămân secrete până răspundeți amândoi la aceeași afirmație. Fără presiune, fără judecată.
            </p>
          </div>

          {/* Inner sub-navigation */}
          <div className="flex gap-1 p-1 rounded-2xl bg-[#0A0608] border border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => setInnerTab('joaca')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-medium transition-colors ${
                innerTab === 'joaca'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-rose-200/75 hover:text-white'
              }`}
            >
              Răspunde
            </button>
            <button
              type="button"
              onClick={() => setInnerTab('rezultate')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 ${
                innerTab === 'rezultate'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-rose-200/75 hover:text-white'
              }`}
            >
              <span>Rezultate</span>
              {revealedData.bothWant.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-black/30 text-[#FDE68A] font-mono-nums text-[10px]">
                  {revealedData.bothWant.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setInnerTab('adauga')}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-medium transition-colors flex items-center gap-1 ${
                innerTab === 'adauga'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-rose-200/75 hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Idei & AI</span>
            </button>
          </div>
        </div>

        {/* Partner slot selector / indicator */}
        <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs text-rose-100/90">
            <Lock className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>
              Răspunzi ca:{' '}
              <strong className="text-white">{activePartnerName}</strong>
              {isSyncedDevice ? ' (blocat pe acest telefon)' : ''}
            </span>
          </div>

          {!isSyncedDevice && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (localPartnerKey !== 'p1') {
                    setLocalPartnerKey('p1');
                    setPrivacyShieldOpen(true);
                  }
                }}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-medium transition-colors ${
                  localPartnerKey === 'p1'
                    ? 'bg-[#E11D48] text-white'
                    : 'bg-white/5 text-rose-200/75 hover:text-white'
                }`}
              >
                {state.partners[0].name} ({Object.keys(state.neverHaveIEver.p1Answers).length})
              </button>
              <button
                type="button"
                onClick={() => {
                  if (localPartnerKey !== 'p2') {
                    setLocalPartnerKey('p2');
                    setPrivacyShieldOpen(true);
                  }
                }}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-medium transition-colors ${
                  localPartnerKey === 'p2'
                    ? 'bg-[#E11D48] text-white'
                    : 'bg-white/5 text-rose-200/75 hover:text-white'
                }`}
              >
                {state.partners[1].name} ({Object.keys(state.neverHaveIEver.p2Answers).length})
              </button>
            </div>
          )}

          {isSyncedDevice && (
            <div className="text-[11px] text-emerald-300/80 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5" />
              <span>
                {otherPartnerName}: {Object.keys(partnerAnswers).length} răspunsuri secrete
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Privacy transition shield on single-device switch */}
      {privacyShieldOpen && !isSyncedDevice && (
        <div className="rounded-3xl border border-[#D4AF37]/40 bg-[#180C12] p-7 text-center space-y-4">
          <EyeOff className="w-8 h-8 text-[#FDE68A] mx-auto" />
          <h3 className="font-display text-xl font-semibold text-white">
            Ecran privat pentru {activePartnerName}
          </h3>
          <p className="text-xs text-rose-200/75 max-w-md mx-auto leading-relaxed">
            Asigură-te că doar {activePartnerName} privește ecranul acum. Răspunsurile celuilalt rămân ascunse până bifați amândoi.
          </p>
          <button
            type="button"
            onClick={() => setPrivacyShieldOpen(false)}
            className="min-h-[46px] px-6 rounded-2xl bg-[#E11D48] text-white text-sm font-semibold"
          >
            Sunt {activePartnerName} · Continuă
          </button>
        </div>
      )}

      {/* TAB 1: PLAY / ANSWER */}
      {innerTab === 'joaca' && !privacyShieldOpen && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Filters */}
          <div className="lg:col-span-4 rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white">
                Filtre joc
              </h3>
              <span className="text-xs font-mono-nums text-rose-200/65">
                {filteredStatements.length} afirmații
              </span>
            </div>

            <div>
              <label
                htmlFor="nh-cat"
                className="block text-xs text-rose-200/70 mb-1.5"
              >
                Categorie
              </label>
              <select
                id="nh-cat"
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(
                    e.target.value as NeverCategoryId | 'all'
                  );
                  setCurrentIndex(0);
                }}
                className="w-full min-h-[44px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-sm text-white focus:outline-none focus:border-[#E11D48]"
              >
                <option value="all">Toate categoriile ({allStatements.length})</option>
                {NEVER_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-rose-200/70">Intensitate maximă</span>
                <span className="text-[#D4AF37] font-medium">
                  1–{intensityFilter} ({INTENSITY_LABELS[intensityFilter]?.name})
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setIntensityFilter(lvl);
                      setCurrentIndex(0);
                    }}
                    className={`min-h-[40px] rounded-xl text-sm font-mono-nums font-semibold transition-all ${
                      intensityFilter === lvl
                        ? 'bg-[#E11D48] text-white'
                        : 'bg-[#1D0C14] text-rose-100/80 hover:bg-[#2A111D]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-rose-200/80 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={onlyUnanswered}
                onChange={(e) => {
                  setOnlyUnanswered(e.target.checked);
                  setCurrentIndex(0);
                }}
                className="accent-[#E11D48] w-4 h-4"
              />
              <span>Arată doar afirmațiile la care nu am răspuns</span>
            </label>

            <div className="rounded-2xl border border-white/10 bg-[#0A0608] p-3.5 text-xs text-rose-200/75 space-y-1">
              <div className="flex items-center justify-between">
                <span>Răspunsuri {activePartnerName}:</span>
                <span className="font-mono-nums text-white">
                  {Object.keys(myAnswers).length}/{allStatements.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Dezvăluite amândurora:</span>
                <span className="font-mono-nums text-emerald-300">
                  {revealedData.totalRevealed}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Încă secrete (așteaptă):</span>
                <span className="font-mono-nums text-[#FDE68A]">
                  {revealedData.hiddenPendingCount}
                </span>
              </div>
            </div>
          </div>

          {/* Active Card */}
          <div className="lg:col-span-8">
            {currentStatement ? (
              <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#190B12] to-[#11080C] p-6 sm:p-7 space-y-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-lg bg-[#E11D48]/15 border border-[#E11D48]/30 text-[11px] font-medium text-rose-200">
                      {NEVER_CATEGORY_MAP[currentStatement.category]?.name}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[11px] font-mono-nums text-[#FDE68A]">
                      Intensitate {currentStatement.intensity}/5
                    </span>
                  </div>
                  <span className="text-xs font-mono-nums text-rose-200/60">
                    {safeIndex + 1} / {filteredStatements.length}
                  </span>
                </div>

                <p className="font-display text-2xl sm:text-3xl font-semibold text-white leading-snug">
                  „{currentStatement.text}”
                </p>

                {/* Secret status indicator */}
                {!bothAnsweredCurrent ? (
                  <div className="rounded-2xl border border-white/10 bg-[#0A0608]/80 px-4 py-3 flex items-center gap-2.5 text-xs text-rose-200/75">
                    <Lock className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>
                      {currentOtherAns
                        ? `${otherPartnerName} a răspuns deja în secret — răspunde și tu ca să vedeți potrivirea!`
                        : `Răspunsul tău va rămâne ascuns față de ${otherPartnerName} până răspunde și el/ea.`}
                    </span>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-100 space-y-1">
                    <div className="font-semibold text-emerald-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Amândoi ați răspuns la această afirmație:</span>
                    </div>
                    <div className="flex flex-wrap gap-3 pt-1">
                      <span>
                        {activePartnerName}:{' '}
                        <strong>
                          {ANSWER_OPTIONS.find((o) => o.id === currentMyAns)?.label}
                        </strong>
                      </span>
                      <span>·</span>
                      <span>
                        {otherPartnerName}:{' '}
                        <strong>
                          {ANSWER_OPTIONS.find((o) => o.id === currentOtherAns)?.label}
                        </strong>
                      </span>
                    </div>
                  </div>
                )}

                {/* Answer buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ANSWER_OPTIONS.map((opt) => {
                    const selected = currentMyAns === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectAnswer(opt.id)}
                        className={`min-h-[50px] px-4 rounded-2xl border text-sm font-medium flex items-center justify-between gap-2 transition-all active:scale-[0.98] ${
                          selected
                            ? 'ring-2 ring-white/40 ' + opt.tone
                            : opt.tone + ' hover:brightness-110'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {/* Navigation & Non-judgmental dismiss */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => onDismissStatement(currentStatement.id)}
                    className="min-h-[42px] px-3.5 rounded-xl border border-white/10 bg-white/[0.03] text-xs text-rose-200/70 hover:text-white flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Nu e pentru mine (ascunde definitiv)</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentIndex((prev) =>
                          prev === 0 ? filteredStatements.length - 1 : prev - 1
                        )
                      }
                      className="min-h-[42px] px-4 rounded-xl border border-white/10 bg-[#0A0608] text-xs text-rose-100"
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentIndex((prev) => prev + 1)}
                      className="min-h-[42px] px-4 rounded-xl border border-[#D4AF37]/40 bg-[#1B0B11] text-xs text-[#FDE68A] font-medium"
                    >
                      Următoarea
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-3xl border border-white/10 bg-[#12090D] p-8 text-center space-y-3">
                <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" />
                <h3 className="font-display text-xl font-semibold text-white">
                  Ai parcurs toate afirmațiile din acest filtru
                </h3>
                <p className="text-xs text-rose-200/70 max-w-md mx-auto">
                  Poți schimba categoria, poți debifa „doar fără răspuns” ca să îți revezi alegerile, sau poți vedea rezultatele comune.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setOnlyUnanswered(false)}
                    className="min-h-[42px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs text-white"
                  >
                    Arată și cele răspunse
                  </button>
                  <button
                    type="button"
                    onClick={() => setInnerTab('rezultate')}
                    className="min-h-[42px] px-4 rounded-xl bg-[#E11D48] text-xs font-semibold text-white"
                  >
                    Vezi rezultatele voastre
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: RESULTS */}
      {innerTab === 'rezultate' && (
        <div className="space-y-6">
          {/* Privacy reassurance banner */}
          <div className="rounded-2xl border border-white/10 bg-[#12090D] px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-200/80">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>
                Se afișează exclusiv afirmațiile la care ați răspuns <strong>amândoi</strong> ({revealedData.totalRevealed}). Celelalte {revealedData.hiddenPendingCount} rămân ascunse.
              </span>
            </div>
          </div>

          {/* 1. HIGHLIGHTED: BOTH WANT TO TRY */}
          <section className="rounded-3xl border border-[#E11D48]/45 bg-gradient-to-br from-[#240B15] to-[#12090D] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#E11D48]" />
                <h3 className="font-display text-xl font-semibold text-white">
                  Ce vă doriți amândoi să încercați ({revealedData.bothWant.length})
                </h3>
              </div>
              <span className="text-[11px] font-medium text-[#FDE68A]">
                Potrivire 100%
              </span>
            </div>

            {revealedData.bothWant.length === 0 ? (
              <p className="text-xs text-rose-200/70">
                Încă nu aveți afirmații comune marcate cu „Aș vrea să încerc” de amândoi. Continuați să răspundeți în secret!
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {revealedData.bothWant.map((s) => {
                  const inBucket = addedBucketTexts.includes(s.id);
                  const converted = convertedChallengeIds.includes(s.id);
                  return (
                    <div
                      key={s.id}
                      className="rounded-2xl border border-[#D4AF37]/35 bg-[#0A0608]/85 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#FDE68A]">
                            {NEVER_CATEGORY_MAP[s.category]?.name}
                          </span>
                          <span className="text-rose-200/60 font-mono-nums">
                            Nivel {s.intensity}/5
                          </span>
                        </div>
                        <p className="text-sm font-medium text-white leading-relaxed">
                          „{s.text}”
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          disabled={inBucket}
                          onClick={() => handleAddBucketFromStatement(s)}
                          className="min-h-[38px] px-3 rounded-xl border border-white/15 bg-white/5 disabled:opacity-60 text-xs text-rose-100 flex items-center gap-1.5 hover:bg-white/10"
                        >
                          <ListChecks className="w-3.5 h-3.5 text-[#D4AF37]" />
                          <span>
                            {inBucket
                              ? 'Adăugat în Bucket list'
                              : 'Adaugă în Bucket list'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConvertFromStatement(s, true)}
                          className="min-h-[38px] px-3 rounded-xl bg-[#E11D48] text-xs font-semibold text-white flex items-center gap-1.5 hover:brightness-110"
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>
                            {converted
                              ? 'Deschide provocarea'
                              : 'Transformă în provocare'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Bonus highlight: One already did it & the other wants to try */}
            {revealedData.oneDidOneWants.length > 0 && (
              <div className="pt-3 border-t border-white/10 space-y-2.5">
                <p className="text-xs font-semibold text-[#FDE68A]">
                  Unul a făcut deja, celălalt vrea să încerce ({revealedData.oneDidOneWants.length}):
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {revealedData.oneDidOneWants.map(({statement: s, whoDid, whoWants}) => (
                    <div
                      key={s.id}
                      className="rounded-2xl border border-white/10 bg-[#0A0608]/70 p-3.5 space-y-2"
                    >
                      <p className="text-xs text-white leading-relaxed">
                        „{s.text}”
                      </p>
                      <p className="text-[11px] text-rose-200/75">
                        {whoDid}: <strong>Am făcut</strong> · {whoWants}:{' '}
                        <strong className="text-[#FB7185]">Vreau să încerc</strong>
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddBucketFromStatement(s)}
                          className="min-h-[34px] px-2.5 rounded-lg border border-white/15 bg-white/5 text-[11px] text-rose-100"
                        >
                          Adaugă în Bucket list
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConvertFromStatement(s, true)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#E11D48]/80 text-[11px] font-medium text-white"
                        >
                          Transformă în provocare
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 2. BOTH DID & ONLY ONE DID */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-5 h-5 text-emerald-400" />
                <h3 className="font-display text-lg font-semibold text-white">
                  Ce ați făcut amândoi ({revealedData.bothDid.length})
                </h3>
              </div>
              {revealedData.bothDid.length === 0 ? (
                <p className="text-xs text-rose-200/60">
                  Nicio afirmație comună bifată cu „Am făcut” încă.
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {revealedData.bothDid.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-rose-100"
                    >
                      „{s.text}”
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="font-display text-lg font-semibold text-white">
                  Ce a făcut doar unul ({revealedData.onlyOneDid.length})
                </h3>
              </div>
              {revealedData.onlyOneDid.length === 0 ? (
                <p className="text-xs text-rose-200/60">
                  Nicio diferență descoperită încă între răspunsurile complete.
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {revealedData.onlyOneDid.map(({statement: s, whoDid}) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-white/10 bg-[#0A0608] p-3 space-y-1"
                    >
                      <p className="text-xs text-white">„{s.text}”</p>
                      <span className="inline-block text-[11px] text-[#FDE68A]">
                        A făcut: {whoDid}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: ADD CUSTOM + GEMINI AI GENERATOR */}
      {innerTab === 'adauga' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Manual statement */}
          <form
            onSubmit={handleCreateCustom}
            className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4"
          >
            <div>
              <h3 className="font-display text-xl font-semibold text-white">
                Adaugă afirmația voastră
              </h3>
              <p className="text-xs text-rose-200/70 mt-1">
                Scrieți curiozități personale. Se salvează local și se sincronizează automat dacă sunteți asociați.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-rose-200/70 mb-1">
                  Categorie
                </label>
                <select
                  value={customCategory}
                  onChange={(e) =>
                    setCustomCategory(e.target.value as NeverCategoryId)
                  }
                  className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white"
                >
                  {NEVER_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-rose-200/70 mb-1">
                  Intensitate (max cuplu {effectiveMax})
                </label>
                <select
                  value={customIntensity}
                  onChange={(e) =>
                    setCustomIntensity(Number(e.target.value) as IntensityLevel)
                  }
                  className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white"
                >
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Nivel {lvl} — {INTENSITY_LABELS[lvl]?.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-rose-200/70 mb-1">
                Afirmație
              </label>
              <textarea
                rows={3}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="Ex: Nu am făcut niciodată sex pe terasa unei cabane..."
                className="w-full rounded-xl border border-white/15 bg-[#0A0608] p-3 text-sm text-white placeholder:text-rose-200/35 focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            {customFeedback && (
              <p className="text-xs text-emerald-300">{customFeedback}</p>
            )}

            <button
              type="submit"
              disabled={!customText.trim()}
              className="w-full min-h-[46px] rounded-2xl border border-[#D4AF37]/40 bg-[#1B0B11] text-[#FDE68A] text-sm font-semibold disabled:opacity-50"
            >
              Adaugă afirmație în joc
            </button>
          </form>

          {/* Gemini AI generator */}
          <form
            onSubmit={handleGenerateAI}
            className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4"
          >
            <div>
              <h3 className="font-display text-xl font-semibold text-white">
                Generator AI de afirmații
              </h3>
              <p className="text-xs text-rose-200/70 mt-1">
                Generează 5 afirmații noi în română, adaptate categoriei și intensității alese.
              </p>
            </div>

            {!isOnline && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-center gap-2 text-xs text-amber-200">
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>Ești offline. Generatorul AI necesită conexiune la internet.</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-rose-200/70 mb-1">
                  Categorie
                </label>
                <select
                  value={aiCategory}
                  onChange={(e) =>
                    setAiCategory(e.target.value as NeverCategoryId)
                  }
                  className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white"
                >
                  {NEVER_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-rose-200/70 mb-1">
                  Intensitate
                </label>
                <select
                  value={aiIntensity}
                  onChange={(e) =>
                    setAiIntensity(Number(e.target.value) as IntensityLevel)
                  }
                  className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white"
                >
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Nivel {lvl} — {INTENSITY_LABELS[lvl]?.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-rose-200/70 mb-1">
                Temă opțională
              </label>
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="Ex: vacanță la mare, jucării noi, preludiu lung..."
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-sm text-white placeholder:text-rose-200/35 focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            {aiError && (
              <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-xl p-3">
                {aiError}
              </p>
            )}
            {aiSuccessMsg && (
              <p className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 rounded-xl p-3">
                {aiSuccessMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={aiLoading || !isOnline}
              className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              {aiLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Se generează...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generează 5 afirmații cu AI</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
