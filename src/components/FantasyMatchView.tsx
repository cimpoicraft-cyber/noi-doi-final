import React, {useMemo, useState} from 'react';
import {
  Check,
  Eye,
  Flame,
  HelpCircle,
  Loader2,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import {FANTASY_CATALOG} from '../data/fantasies';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {getEffectiveMaxIntensity} from '../lib/storage';
import {AppState, FantasyChoice, FantasyCombo} from '../types';

interface Props {
  state: AppState;
  onVoteFantasy: (
    partnerKey: 'p1' | 'p2',
    fantasyId: string,
    choice: FantasyChoice
  ) => void;
  onSaveCombos: (combos: FantasyCombo[]) => void;
}

type FantasyTab = 'matches' | 'p1' | 'p2';

export const FantasyMatchView: React.FC<Props> = ({
  state,
  onVoteFantasy,
  onSaveCombos,
}) => {
  const isOnline = useOnlineStatus();
  const isSyncedDevice = Boolean(state.sync.enabled && state.sync.pairCode);
  const syncedPartnerKey: 'p1' | 'p2' =
    state.sync.partnerSlot === 1 ? 'p2' : 'p1';
  const [tab, setTab] = useState<FantasyTab>('matches');
  const [unlockedVoter, setUnlockedVoter] = useState<'p1' | 'p2' | null>(null);
  const [groupFilter, setGroupFilter] = useState<string>('Toate');
  const [comboLoading, setComboLoading] = useState(false);
  const [comboError, setComboError] = useState('');

  const groups = useMemo(
    () => ['Toate', ...Array.from(new Set(FANTASY_CATALOG.map((f) => f.group)))],
    []
  );

  const p1Votes = state.fantasyVotes.p1;
  const p2Votes = state.fantasyVotes.p2;

  const matches = useMemo(() => {
    return FANTASY_CATALOG.filter((item) => {
      const v1 = p1Votes[item.id];
      const v2 = p2Votes[item.id];
      return (v1 === 'da' || v1 === 'poate') && (v2 === 'da' || v2 === 'poate');
    }).map((item) => {
      const v1 = p1Votes[item.id];
      const v2 = p2Votes[item.id];
      const bothYes = v1 === 'da' && v2 === 'da';
      return {item, bothYes};
    });
  }, [p1Votes, p2Votes]);

  const filteredCatalog = useMemo(
    () =>
      groupFilter === 'Toate'
        ? FANTASY_CATALOG
        : FANTASY_CATALOG.filter((f) => f.group === groupFilter),
    [groupFilter]
  );

  const handleSelectTab = (next: FantasyTab) => {
    setTab(next);
    // Lock voter view until the right partner confirms phone handoff
    if (next !== 'matches') {
      setUnlockedVoter(null);
    }
  };

  const buildLocalCombos = () => {
    if (matches.length < 2) {
      setComboError(
        'Bifați amândoi cel puțin 2 fantezii comune cu „Da” sau „Poate” pentru combinații.'
      );
      return;
    }
    setComboError('');
    const shuffled = [...matches].sort(() => Math.random() - 0.5);
    const a = shuffled[0]?.item;
    const b = shuffled[1]?.item;
    const c = shuffled[2]?.item ?? shuffled[0]?.item;
    const offlineCombos: FantasyCombo[] = [
      {
        title: 'Combinația nopții',
        scenario: `${state.partners[0].name} și ${state.partners[1].name} încep cu „${a.title}” timp de 10 minute, apoi trec direct la „${b.title}”.`,
        rule: 'Fără pauze între etape · Respectați cuvântul de oprire',
        usedFantasies: [a.title, b.title],
      },
      {
        title: 'Escaladare în 2 acte',
        scenario: `Începeți într-un ritm senzual cu „${b.title}”, iar în a doua jumătate a serii integrați „${c.title}” până la finalizare.`,
        rule: 'Schimbați rolurile la jumătatea serii',
        usedFantasies: [b.title, c.title],
      },
    ];
    onSaveCombos(offlineCombos);
  };

  const handleGenerateCombos = async () => {
    if (matches.length < 2) {
      setComboError(
        'Bifați amândoi cel puțin 2 fantezii comune cu „Da” sau „Poate” pentru combinații.'
      );
      return;
    }
    setComboError('');

    if (!isOnline) {
      buildLocalCombos();
      return;
    }

    setComboLoading(true);
    try {
      const resp = await fetch('/api/fantasy-combo', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          partner1: state.partners[0].name,
          partner2: state.partners[1].name,
          matches: matches.map((m) => m.item.title),
          maxIntensity: getEffectiveMaxIntensity(state),
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(
          data.error || 'Serviciul AI este momentan ocupat. Încearcă din nou.'
        );
      }
      onSaveCombos(data.combos ?? []);
    } catch (err: unknown) {
      setComboError(
        err instanceof Error ? err.message : 'Eroare la generarea combinațiilor.'
      );
    } finally {
      setComboLoading(false);
    }
  };

  const renderVoterSection = (partnerKey: 'p1' | 'p2') => {
    const partner = partnerKey === 'p1' ? state.partners[0] : state.partners[1];
    const votes = partnerKey === 'p1' ? p1Votes : p2Votes;
    const votedCount = Object.keys(votes).length;

    if (isSyncedDevice && partnerKey !== syncedPartnerKey) {
      return (
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-8 text-center max-w-md mx-auto space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#1D0B13] border border-[#D4AF37]/30 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-[#D4AF37]" />
          </div>
          <h3 className="font-display text-2xl font-semibold text-white">
            Vot secret pe telefonul lui {partner.name}
          </h3>
          <p className="text-sm text-rose-100/75 leading-relaxed">
            Pe telefoane sincronizate, voturile individuale ale lui <strong>{partner.name}</strong> rămân complet private. Vedeți automat în „Potriviri” doar fanteziile bifate cu „Da” sau „Poate” de amândoi!
          </p>
          <p className="font-mono-nums text-xs text-[#D4AF37]">
            Progres {partner.name}: {votedCount} / {FANTASY_CATALOG.length} votate
          </p>
          <button
            type="button"
            onClick={() => setTab('matches')}
            className="w-full min-h-[48px] rounded-2xl bg-white/10 text-white text-sm font-semibold hover:bg-white/15"
          >
            Înapoi la Potriviri
          </button>
        </div>
      );
    }

    if (unlockedVoter !== partnerKey) {
      return (
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-8 text-center max-w-md mx-auto space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#1D0B13] border border-[#E11D48]/30 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-[#E11D48]" />
          </div>
          <h3 className="font-display text-2xl font-semibold text-white">
            Vot secret: {partner.name}
          </h3>
          <p className="text-sm text-rose-100/75 leading-relaxed">
            Predă telefonul lui <strong>{partner.name}</strong>. Voturile cu „Nu” rămân complet ascunse — partenerul tău vede doar fanteziile la care amândoi spuneți „Da” sau „Poate”.
          </p>
          <p className="font-mono-nums text-xs text-[#D4AF37]">
            Completat până acum: {votedCount} / {FANTASY_CATALOG.length}
          </p>
          <button
            type="button"
            onClick={() => setUnlockedVoter(partnerKey)}
            className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold active:scale-[0.98] transition-transform"
          >
            Sunt {partner.name} · Încep votul secret
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#180A10] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">
              Votează în secret: {partner.name}
            </p>
            <p className="text-xs text-rose-200/70">
              {votedCount} din {FANTASY_CATALOG.length} bifate
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setUnlockedVoter(null);
              setTab('matches');
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#E11D48] text-white text-xs font-semibold"
          >
            Gata · Ascunde alegerile
          </button>
        </div>

        {/* Group filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {groups.map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setGroupFilter(grp)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                groupFilter === grp
                  ? 'bg-white text-[#070507]'
                  : 'bg-[#12090D] border border-white/10 text-rose-200/75'
              }`}
            >
              {grp}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredCatalog.map((item) => {
            const current = votes[item.id];
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-white/10 bg-[#12090D] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-[11px] text-[#D4AF37]">
                    {item.group} · Nivel {item.intensity}/5
                  </div>
                  <h4 className="mt-1 text-base font-semibold text-white">
                    {item.title}
                  </h4>
                  <p className="mt-1 text-xs text-rose-100/75 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onVoteFantasy(partnerKey, item.id, 'da')}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
                      current === 'da'
                        ? 'bg-[#E11D48] text-white'
                        : 'bg-[#1B0C13] text-rose-200/75 hover:text-white'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Da</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onVoteFantasy(partnerKey, item.id, 'poate')}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
                      current === 'poate'
                        ? 'bg-[#D4AF37] text-[#070507]'
                        : 'bg-[#1B0C13] text-rose-200/75 hover:text-white'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Poate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onVoteFantasy(partnerKey, item.id, 'nu')}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
                      current === 'nu'
                        ? 'bg-white/20 text-white'
                        : 'bg-[#1B0C13] text-rose-200/75 hover:text-white'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Nu</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top switcher */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#12090D] border border-white/10">
        <button
          type="button"
          onClick={() => handleSelectTab('matches')}
          className={`min-h-[44px] rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
            tab === 'matches'
              ? 'bg-[#E11D48] text-white'
              : 'text-rose-200/75 hover:text-white'
          }`}
        >
          <Flame className="w-3.5 h-3.5" />
          <span>Potriviri ({matches.length})</span>
        </button>
        <button
          type="button"
          onClick={() => handleSelectTab('p1')}
          className={`min-h-[44px] rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors truncate px-2 ${
            tab === 'p1'
              ? 'bg-[#E11D48] text-white'
              : 'text-rose-200/75 hover:text-white'
          }`}
        >
          <Eye className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{state.partners[0].name}</span>
        </button>
        <button
          type="button"
          onClick={() => handleSelectTab('p2')}
          className={`min-h-[44px] rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors truncate px-2 ${
            tab === 'p2'
              ? 'bg-[#E11D48] text-white'
              : 'text-rose-200/75 hover:text-white'
          }`}
        >
          <Eye className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{state.partners[1].name}</span>
        </button>
      </div>

      {tab === 'p1' && renderVoterSection('p1')}
      {tab === 'p2' && renderVoterSection('p2')}

      {tab === 'matches' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Matched List */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between px-1">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Fantezii aprobate de amândoi
                </h2>
                <p className="text-xs text-rose-200/65 mt-0.5">
                  Afișăm exclusiv ce ați bifat amândoi cu Da sau Poate.
                </p>
              </div>
              <span className="font-mono-nums text-sm font-semibold text-[#D4AF37]">
                {matches.length} potriviri
              </span>
            </div>

            {matches.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-[#12090D] p-7 text-center space-y-3">
                <p className="text-sm text-rose-100/80">
                  Încă nu aveți potriviri descoperite. Fiecare partener trebuie să își voteze în secret lista folosind tab-urile cu numele voastre de mai sus.
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSelectTab('p1')}
                    className="min-h-[44px] px-4 rounded-xl bg-[#E11D48] text-white text-xs font-semibold"
                  >
                    Votează {state.partners[0].name}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('p2')}
                    className="min-h-[44px] px-4 rounded-xl border border-white/15 bg-white/5 text-white text-xs font-semibold"
                  >
                    Votează {state.partners[1].name}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {matches.map(({item, bothYes}) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-white/10 bg-[#12090D] p-4 flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs text-[#D4AF37] font-medium">
                        {bothYes ? 'Amândoi: Da' : 'Deschiși: Da / Poate'} · Nivel{' '}
                        {item.intensity}/5
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-rose-100/75 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Fantasy Combiner */}
          <div className="lg:col-span-5 rounded-3xl border border-[#E11D48]/30 bg-gradient-to-b from-[#1A0B12] to-[#12090D] p-5 space-y-4">
            <div>
              <h3 className="font-display text-xl font-semibold text-white">
                Propune combinații noi
              </h3>
              <p className="text-xs text-rose-200/75 mt-1 leading-relaxed">
                Combină fanteziile voastre comune într-un scenariu complet pentru o singură seară.
              </p>
            </div>

            {comboError && (
              <div className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-xl p-3 space-y-2.5">
                <p>{comboError}</p>
                {matches.length >= 2 && (
                  <button
                    type="button"
                    onClick={buildLocalCombos}
                    className="w-full min-h-[40px] rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs font-medium"
                  >
                    Combină instant offline (fără AI)
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleGenerateCombos}
              disabled={comboLoading}
              className="w-full min-h-[48px] rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#E11D48]/20 active:scale-[0.98] transition-all"
            >
              {comboLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Se creează combinații...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Combină fanteziile noastre</span>
                </>
              )}
            </button>

            {state.savedCombos.length > 0 && (
              <div className="space-y-3 pt-2">
                {state.savedCombos.map((combo, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-white/10 bg-[#0B0608] p-4 space-y-2"
                  >
                    <h4 className="font-display text-base font-semibold text-[#FDE68A]">
                      {combo.title}
                    </h4>
                    <p className="text-xs text-rose-50/90 leading-relaxed">
                      {combo.scenario}
                    </p>
                    <p className="text-[11px] text-rose-200/65 pt-1 border-t border-white/10">
                      Regulă: {combo.rule}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
