import React, {useEffect, useMemo, useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {
  Camera,
  Check,
  Download,
  Eye,
  EyeOff,
  Flame,
  Image as ImageIcon,
  KeyRound,
  Lock,
  Mic,
  Paperclip,
  Play,
  RefreshCw,
  Reply,
  Send,
  ShieldCheck,
  SmilePlus,
  Square,
  Trash2,
  Video,
  Vault,
  X,
} from 'lucide-react';
import {formatChallengeText} from '../data/challenges';
import {
  DISTANCE_CHALLENGES,
  DistanceChallenge,
} from '../data/couponsAndRewards';
import {
  consumeViewOnceMessage,
  deleteDistanceChatMessage,
  deriveChatRoomKey,
  DistanceChatKind,
  DistanceChatMessageView,
  fetchDistanceChatNow,
  generateVideoThumbDataUrl,
  getLocalChatPassphrase,
  loadDecryptedChatMedia,
  MAX_CHAT_MEDIA_BYTES,
  prepareImageForChat,
  sendDistanceChatMessage,
  setLocalChatPassphrase,
  subscribeDistanceChat,
  toggleChatReaction,
  wipeDistanceChat,
} from '../lib/distanceChat';
import {
  addMediaFileToVault,
  getVaultConfigSummary,
  readDecryptedVaultRecord,
  unlockVaultWithPin,
} from '../lib/mediaVaultCrypto';
import {
  deriveCoupleVaultKey,
  getLocalVaultSyncSecret,
  pushVaultItemToCloud,
} from '../lib/vaultSync';
import {sendPartnerWebPush} from '../lib/notifications';
import {getEffectiveMaxIntensity} from '../lib/storage';
import {AppState} from '../types';

interface Props {
  state: AppState;
  firebaseUser: User | null;
  authReady: boolean;
  onOpenSync?: () => void;
}

interface StagedMedia {
  file: File;
  kind: 'image' | 'video' | 'audio';
  bytes: Uint8Array;
  mimeType: string;
  previewUrl: string;
  thumbDataUrl?: string;
  durationSec?: number;
}

interface ActiveLightbox {
  msg: DistanceChatMessageView;
  url: string;
  mimeType: string;
  kind: 'image' | 'video';
}

const REACTION_CHOICES = ['❤️', '🔥', '😈', '💋', '👀'];

function formatSize(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(sec?: number): string {
  if (sec === undefined || sec === null) return '';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('ro-RO', {hour: '2-digit', minute: '2-digit'});
  } catch {
    return '';
  }
}

export const DistanceChatPanel: React.FC<Props> = ({
  state,
  firebaseUser,
  authReady,
  onOpenSync,
}) => {
  const pairCode = state.sync.pairCode;
  const isPaired = Boolean(
    authReady && firebaseUser && state.sync.enabled && pairCode
  );
  const mySlot: 0 | 1 = state.sync.enabled
    ? state.sync.partnerSlot
    : state.activePartnerIndex;
  const myPartnerKey: 'p1' | 'p2' = mySlot === 0 ? 'p1' : 'p2';
  const effectiveMax = getEffectiveMaxIntensity(state);

  const [passphraseInput, setPassphraseInput] = useState(() =>
    getLocalChatPassphrase(pairCode)
  );
  const [activePassphrase, setActivePassphrase] = useState(() =>
    getLocalChatPassphrase(pairCode)
  );
  const [showKeyModal, setShowKeyModal] = useState(false);

  const [aesKey, setAesKey] = useState<CryptoKey | null>(null);
  const [messages, setMessages] = useState<DistanceChatMessageView[]>([]);
  const [chatError, setChatError] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const initialChatLoadedRef = useRef(false);
  const seenChatIdsRef = useRef<Set<string>>(new Set());

  // Composer state
  const [textInput, setTextInput] = useState('');
  const [replyTo, setReplyTo] = useState<DistanceChatMessageView | null>(null);
  const [stagedMedia, setStagedMedia] = useState<StagedMedia | null>(null);
  const [viewOnceToggle, setViewOnceToggle] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendProgress, setSendProgress] = useState(0);

  // Pickers & drawers
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showMissionPicker, setShowMissionPicker] = useState(false);
  const [reactionTargetId, setReactionTargetId] = useState<string | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = useState<string | null>(
    null
  );

  // Decrypted media cache (msgId -> { url, blob, mimeType })
  const [mediaCache, setMediaCache] = useState<
    Record<string, {url: string; blob: Blob; mimeType: string}>
  >({});
  const [loadingMediaIds, setLoadingMediaIds] = useState<Record<string, boolean>>(
    {}
  );
  const [activeLightbox, setActiveLightbox] = useState<ActiveLightbox | null>(
    null
  );

  // Save-to-Vault modal state
  const [vaultSaveTarget, setVaultSaveTarget] = useState<{
    blob: Blob;
    mimeType: string;
    kind: 'image' | 'video';
    title: string;
  } | null>(null);
  const [vaultPinInput, setVaultPinInput] = useState('');
  const [vaultSaveBusy, setVaultSaveBusy] = useState(false);
  const [vaultSaveError, setVaultSaveError] = useState('');

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);

  // File inputs
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraPhotoInputRef = useRef<HTMLInputElement>(null);
  const cameraVideoInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const createdUrlsRef = useRef<Set<string>>(new Set());

  const trackUrl = (url: string) => {
    createdUrlsRef.current.add(url);
    return url;
  };

  useEffect(() => {
    setPassphraseInput(getLocalChatPassphrase(pairCode));
    setActivePassphrase(getLocalChatPassphrase(pairCode));
  }, [pairCode]);

  // Cleanup all ObjectURLs on unmount
  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
      }
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Derive AES-GCM key whenever pairCode or activePassphrase changes
  useEffect(() => {
    let active = true;
    if (!pairCode) {
      setAesKey(null);
      return;
    }
    deriveChatRoomKey(pairCode, activePassphrase)
      .then((key) => {
        if (active) setAesKey(key);
      })
      .catch((err) => {
        if (active) {
          setChatError(
            err instanceof Error
              ? err.message
              : 'Nu am putut inițializa cheia criptată.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, [pairCode, activePassphrase]);

  // Subscribe to real-time encrypted Firestore chat
  useEffect(() => {
    if (!isPaired || !aesKey || !pairCode) {
      setMessages([]);
      initialChatLoadedRef.current = false;
      seenChatIdsRef.current.clear();
      return;
    }
    setChatError('');
    initialChatLoadedRef.current = false;
    seenChatIdsRef.current.clear();

    const unsub = subscribeDistanceChat(
      pairCode,
      aesKey,
      (list) => {
        setChatError('');
        setMessages(list);
        if (!initialChatLoadedRef.current) {
          list.forEach((m) => seenChatIdsRef.current.add(m.id));
          initialChatLoadedRef.current = true;
          return;
        }
        list.forEach((m) => seenChatIdsRef.current.add(m.id));
      },
      (err) => {
        setChatError(
          err.message || 'Eroare la sincronizarea chatului criptat.'
        );
      }
    );
    return unsub;
  }, [isPaired, aesKey, pairCode]);

  const handleManualRefreshChat = async () => {
    if (!aesKey || !pairCode || refreshing) return;
    setRefreshing(true);
    setChatError('');
    try {
      const fresh = await fetchDistanceChatNow(pairCode, aesKey);
      setMessages(fresh);
      fresh.forEach((m) => seenChatIdsRef.current.add(m.id));
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : 'Nu am putut reîmprospăta mesajele acum.'
      );
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages.length]);

  const availableMissions = useMemo(
    () =>
      DISTANCE_CHALLENGES.filter(
        (d) => !state.dismissedIds.includes(d.id) && d.intensity <= effectiveMax
      ),
    [state.dismissedIds, effectiveMax]
  );

  const stageFile = async (file: File) => {
    setChatError('');
    setShowAttachMenu(false);

    if (file.type.startsWith('image/')) {
      try {
        const prepared = await prepareImageForChat(file);
        if (prepared.bytes.length > MAX_CHAT_MEDIA_BYTES) {
          setChatError('Imaginea depășește limita maximă de 12 MB.');
          return;
        }
        const blob = new Blob([prepared.bytes as unknown as BlobPart], {
          type: prepared.mimeType,
        });
        const previewUrl = trackUrl(URL.createObjectURL(blob));
        setStagedMedia({
          file,
          kind: 'image',
          bytes: prepared.bytes,
          mimeType: prepared.mimeType,
          previewUrl,
          thumbDataUrl: prepared.thumbDataUrl,
        });
      } catch (err) {
        setChatError(
          err instanceof Error ? err.message : 'Eroare la procesarea imaginii.'
        );
      }
      return;
    }

    if (file.type.startsWith('video/')) {
      if (file.size > MAX_CHAT_MEDIA_BYTES) {
        setChatError(
          'Videoclipul este mai mare de 12 MB. Alege un clip mai scurt sau mai comprimat.'
        );
        return;
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const previewUrl = trackUrl(URL.createObjectURL(file));
      const {thumbDataUrl, durationSec} = await generateVideoThumbDataUrl(file);
      setStagedMedia({
        file,
        kind: 'video',
        bytes,
        mimeType: file.type || 'video/mp4',
        previewUrl,
        thumbDataUrl,
        durationSec,
      });
      return;
    }

    if (file.type.startsWith('audio/')) {
      if (file.size > MAX_CHAT_MEDIA_BYTES) {
        setChatError('Fișierul audio depășește limita de 12 MB.');
        return;
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const previewUrl = trackUrl(URL.createObjectURL(file));
      setStagedMedia({
        file,
        kind: 'audio',
        bytes,
        mimeType: file.type || 'audio/webm',
        previewUrl,
      });
      return;
    }

    setChatError('Tip de fișier nesuportat. Alege o poză, un video sau audio.');
  };

  const handleStartVoiceRecord = async () => {
    setChatError('');
    setShowAttachMenu(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setChatError('Browserul nu suportă înregistrarea audio din microfon.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, {mimeType})
        : new MediaRecorder(stream);

      recordChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordChunksRef.current.push(ev.data);
        }
      };

      const startedAt = Date.now();
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recordTimerRef.current) {
          window.clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setIsRecording(false);
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - startedAt) / 1000)
        );
        const blob = new Blob(recordChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        if (blob.size < 200) return;
        if (blob.size > MAX_CHAT_MEDIA_BYTES) {
          setChatError('Mesajul vocal depășește 12 MB.');
          return;
        }
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const file = new File([blob], `voce-${Date.now()}.webm`, {
          type: blob.type,
        });
        const previewUrl = trackUrl(URL.createObjectURL(blob));
        setStagedMedia({
          file,
          kind: 'audio',
          bytes,
          mimeType: blob.type,
          previewUrl,
          durationSec,
        });
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setChatError(
        'Accesul la microfon a fost refuzat. Permite microfonul din browser pentru mesaje vocale.'
      );
    }
  };

  const handleStopVoiceRecord = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!aesKey || !pairCode || sending) return;

    const trimmed = textInput.trim();
    if (!trimmed && !stagedMedia) return;

    setSending(true);
    setSendProgress(0);
    setChatError('');

    try {
      const replyPreview = replyTo?.payload
        ? replyTo.payload.text ||
          replyTo.payload.caption ||
          replyTo.payload.missionTitle ||
          (replyTo.kind === 'image'
            ? '📷 Poză'
            : replyTo.kind === 'video'
              ? '🎥 Video'
              : replyTo.kind === 'audio'
                ? '🎙️ Mesaj vocal'
                : 'Mesaj')
        : undefined;

      if (stagedMedia) {
        const kind: DistanceChatKind = stagedMedia.kind;
        await sendDistanceChatMessage({
          pairCode,
          aesKey,
          senderSlot: mySlot,
          kind,
          mediaBytes: stagedMedia.bytes,
          viewOnce: viewOnceToggle,
          payload: {
            caption: trimmed || undefined,
            fileName: stagedMedia.file.name,
            mimeType: stagedMedia.mimeType,
            fileSize: stagedMedia.bytes.length,
            durationSec: stagedMedia.durationSec,
            thumbDataUrl: stagedMedia.thumbDataUrl,
            replyToId: replyTo?.id,
            replyPreview: replyPreview?.slice(0, 80),
          },
          onProgress: setSendProgress,
        });
        setStagedMedia(null);
        setViewOnceToggle(false);
        setTextInput('');
        setReplyTo(null);

        const targetSlot: 0 | 1 = mySlot === 0 ? 1 : 0;
        const targetKey: 'p1' | 'p2' = targetSlot === 0 ? 'p1' : 'p2';
        const senderName = state.partners[mySlot].name;
        const bodyByKind: Record<string, string> = {
          image: viewOnceToggle
            ? 'Ți-a trimis o fotografie privată (o singură vizualizare).'
            : 'Ți-a trimis o fotografie privată în chat.',
          video: viewOnceToggle
            ? 'Ți-a trimis un videoclip privat (o singură vizualizare).'
            : 'Ți-a trimis un videoclip privat în chat.',
          audio: 'Ți-a trimis un mesaj vocal.',
        };
        void sendPartnerWebPush({
          pairCode,
          targetSlot,
          partnerSubscription: state.pushSubs?.[targetKey],
          title: `Noi Doi · Mesaj de la ${senderName}`,
          body: bodyByKind[kind] || 'Ți-a trimis un mesaj privat.',
          tag: `chat-${Date.now()}`,
          url: '/?tab=maimult&sub=distanta',
          notifType: 'partnerActivity',
        }).then((pushRes) => {
          if (pushRes.sent === 0 && pushRes.totalTargets === 0) {
            setStatusNote(
              'Trimis criptat! Notificarea în fundal nu a plecat deoarece partenerul nu a activat încă Push din Setări.'
            );
          } else if (pushRes.sent === 0 && pushRes.errors.length > 0) {
            setStatusNote(
              'Trimis criptat! Notificarea Push nu a putut fi livrată către telefonul partenerului.'
            );
          }
        });
      } else {
        await sendDistanceChatMessage({
          pairCode,
          aesKey,
          senderSlot: mySlot,
          kind: 'text',
          payload: {
            text: trimmed,
            replyToId: replyTo?.id,
            replyPreview: replyPreview?.slice(0, 80),
          },
          onProgress: setSendProgress,
        });
        setTextInput('');
        setReplyTo(null);

        const targetSlot: 0 | 1 = mySlot === 0 ? 1 : 0;
        const targetKey: 'p1' | 'p2' = targetSlot === 0 ? 'p1' : 'p2';
        const senderName = state.partners[mySlot].name;
        void sendPartnerWebPush({
          pairCode,
          targetSlot,
          partnerSubscription: state.pushSubs?.[targetKey],
          title: `Noi Doi · Mesaj de la ${senderName}`,
          body: 'Ți-a trimis un mesaj nou în chatul criptat.',
          tag: `chat-${Date.now()}`,
          url: '/?tab=maimult&sub=distanta',
          notifType: 'partnerActivity',
        }).then((pushRes) => {
          if (pushRes.sent === 0 && pushRes.totalTargets === 0) {
            setStatusNote(
              'Trimis criptat! Notificarea în fundal nu a plecat deoarece partenerul nu a activat încă Push din Setări.'
            );
          } else if (pushRes.sent === 0 && pushRes.errors.length > 0) {
            setStatusNote(
              'Trimis criptat! Notificarea Push nu a putut fi livrată către telefonul partenerului.'
            );
          }
        });
      }
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Eroare la trimiterea mesajului.'
      );
    } finally {
      setSending(false);
      setSendProgress(0);
    }
  };

  const handleSendMission = async (mission: DistanceChallenge) => {
    if (!aesKey || !pairCode || sending) return;
    setShowMissionPicker(false);
    setSending(true);
    setChatError('');
    try {
      const activeP = state.partners[mySlot];
      const otherP = state.partners[mySlot === 0 ? 1 : 0];
      await sendDistanceChatMessage({
        pairCode,
        aesKey,
        senderSlot: mySlot,
        kind: 'mission',
        payload: {
          missionTitle: mission.title,
          missionDescription: formatChallengeText(
            mission.description,
            activeP.name,
            otherP.name
          ),
          missionIntensity: mission.intensity,
        },
      });
      const targetSlot: 0 | 1 = mySlot === 0 ? 1 : 0;
      const targetKey: 'p1' | 'p2' = targetSlot === 0 ? 'p1' : 'p2';
      void sendPartnerWebPush({
        pairCode,
        targetSlot,
        partnerSubscription: state.pushSubs?.[targetKey],
        title: `Noi Doi · Misiune de la ${activeP.name}`,
        body: 'Ți-a trimis o misiune nouă la distanță!',
        tag: `chat-mission-${Date.now()}`,
        url: '/?tab=maimult&sub=distanta',
        notifType: 'partnerActivity',
      }).then((pushRes) => {
        if (pushRes.sent === 0 && pushRes.totalTargets === 0) {
          setStatusNote(
            'Misiune trimisă! Partenerul trebuie să apese «Activează notificările» ca să primească alerte în fundal.'
          );
        }
      });
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Nu am putut trimite misiunea.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleOpenMedia = async (msg: DistanceChatMessageView) => {
    if (!aesKey || !pairCode) return;
    if (msg.viewOnce && msg.viewOnceConsumed) return;

    const cached = mediaCache[msg.id];
    if (cached) {
      if (msg.kind === 'image' || msg.kind === 'video') {
        setActiveLightbox({
          msg,
          url: cached.url,
          mimeType: cached.mimeType,
          kind: msg.kind,
        });
      }
      return;
    }

    setLoadingMediaIds((prev) => ({...prev, [msg.id]: true}));
    setChatError('');
    try {
      const mimeType =
        msg.payload?.mimeType ||
        (msg.kind === 'image'
          ? 'image/jpeg'
          : msg.kind === 'video'
            ? 'video/mp4'
            : 'audio/webm');
      const blob = await loadDecryptedChatMedia({
        pairCode,
        msgId: msg.id,
        aesKey,
        mimeType,
      });
      const url = trackUrl(URL.createObjectURL(blob));
      setMediaCache((prev) => ({
        ...prev,
        [msg.id]: {url, blob, mimeType},
      }));

      if (msg.kind === 'image' || msg.kind === 'video') {
        setActiveLightbox({
          msg,
          url,
          mimeType,
          kind: msg.kind,
        });
      }
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : 'Nu am putut decripta fișierul media.'
      );
    } finally {
      setLoadingMediaIds((prev) => ({...prev, [msg.id]: false}));
    }
  };

  const handleCloseLightbox = async () => {
    const current = activeLightbox;
    setActiveLightbox(null);

    if (
      current &&
      current.msg.viewOnce &&
      !current.msg.viewOnceConsumed &&
      current.msg.senderSlot !== mySlot &&
      aesKey &&
      pairCode
    ) {
      try {
        await consumeViewOnceMessage(pairCode, current.msg.id, aesKey);
        setMediaCache((prev) => {
          const copy = {...prev};
          delete copy[current.msg.id];
          return copy;
        });
        URL.revokeObjectURL(current.url);
      } catch {
        // ignore if already consumed
      }
    }
  };

  const handleSavePassphrase = () => {
    if (!pairCode) return;
    setLocalChatPassphrase(pairCode, passphraseInput);
    setActivePassphrase(passphraseInput.trim());
    setShowKeyModal(false);
    setStatusNote(
      passphraseInput.trim()
        ? 'Cheia secretă de chat a fost actualizată local.'
        : 'Se folosește cheia automată a camerei de cuplu.'
    );
    window.setTimeout(() => setStatusNote(''), 3500);
  };

  const handleSaveMediaToVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultSaveTarget) return;
    setVaultSaveError('');
    setVaultSaveBusy(true);
    try {
      const summary = await getVaultConfigSummary();
      if (!summary.initialized) {
        setVaultSaveError(
          'Seiful Privat nu este configurat încă. Deschide întâi „Mai mult → Seif privat” și setează un PIN.'
        );
        setVaultSaveBusy(false);
        return;
      }
      const {dek} = await unlockVaultWithPin(vaultPinInput);
      const ext = vaultSaveTarget.kind === 'image' ? 'jpg' : 'mp4';
      const file = new File(
        [vaultSaveTarget.blob],
        `chat-noidoi-${Date.now()}.${ext}`,
        {type: vaultSaveTarget.mimeType}
      );
      const added = await addMediaFileToVault(dek, file, {
        title: vaultSaveTarget.title,
        album: 'Noi Doi',
        visibility: 'both',
      });
      let syncedCloud = false;
      if (isPaired && pairCode && firebaseUser) {
        try {
          const rec = await readDecryptedVaultRecord(dek, added.meta.id);
          if (rec) {
            const vKey = await deriveCoupleVaultKey(
              pairCode,
              getLocalVaultSyncSecret(pairCode)
            );
            await pushVaultItemToCloud(
              pairCode,
              vKey,
              state.sync.partnerSlot,
              rec
            );
            syncedCloud = true;
          }
        } catch {
          // Non-fatal: remains saved locally and syncs automatically on next Vault unlock
        }
      }
      setVaultSaveTarget(null);
      setVaultPinInput('');
      setStatusNote(
        syncedCloud
          ? 'Salvat în Seiful Privat și sincronizat criptat E2EE cu partenerul!'
          : 'Salvat și criptat local în Seiful Privat!'
      );
      window.setTimeout(() => setStatusNote(''), 3500);
    } catch (err) {
      setVaultSaveError(
        err instanceof Error ? err.message : 'Eroare la salvarea în seif.'
      );
    } finally {
      setVaultSaveBusy(false);
    }
  };

  if (!isPaired) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-6 sm:p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#E11D48]/15 border border-[#E11D48]/30 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6 text-[#E11D48]" />
        </div>
        <div className="space-y-2 max-w-md mx-auto">
          <h3 className="font-display text-xl font-semibold text-white">
            Chat privat criptat cap-la-cap
          </h3>
          <p className="text-xs text-rose-200/75 leading-relaxed">
            Pentru a vorbi în timp real și a trimite poze, videoclipuri sau mesaje vocale criptate între cele două telefoane, conectați amândoi același cod de cuplu.
          </p>
        </div>
        {onOpenSync && (
          <button
            type="button"
            onClick={onOpenSync}
            className="min-h-[46px] px-5 rounded-2xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-lg shadow-[#E11D48]/25"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Mergi la Asociere & Sincronizare</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-[#12090D] overflow-hidden flex flex-col">
      {/* Top E2EE Security Header */}
      <div className="px-4 py-3.5 border-b border-white/10 bg-[#160A10] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white flex items-center gap-1.5">
              <span>Chat criptat · AES-GCM 256</span>
              {activePassphrase && (
                <span className="text-[10px] text-emerald-300 font-medium">
                  · Cheie personală activă
                </span>
              )}
            </div>
            <div className="text-[11px] text-rose-200/65 truncate">
              Doar voi doi ({state.partners[0].name} &amp; {state.partners[1].name})
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleManualRefreshChat}
            disabled={refreshing || !aesKey}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-white/10 bg-white/5 text-rose-100 hover:bg-white/10 disabled:opacity-50"
            aria-label="Actualizează mesajele"
            title="Actualizează mesajele acum"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
            />
          </button>

          <button
            type="button"
            onClick={() => setShowKeyModal((v) => !v)}
            className="min-h-[38px] px-3 rounded-xl border border-white/10 bg-white/5 text-[11px] font-medium text-rose-100 hover:bg-white/10 flex items-center gap-1.5"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Cheie secretă</span>
          </button>

          {confirmWipe ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={async () => {
                  setConfirmWipe(false);
                  await wipeDistanceChat(pairCode);
                  Object.values(mediaCache).forEach((entry) =>
                    URL.revokeObjectURL(entry.url)
                  );
                  setMediaCache({});
                  setStatusNote('Tot istoricul chatului a fost șters.');
                  window.setTimeout(() => setStatusNote(''), 3000);
                }}
                className="min-h-[38px] px-2.5 rounded-xl bg-[#E11D48] text-white text-[11px] font-semibold"
              >
                Confirmă ștergerea
              </button>
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="min-h-[38px] px-2 rounded-xl bg-white/10 text-rose-200 text-[11px]"
              >
                Anulează
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmWipe(true)}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-white/10 bg-white/5 text-rose-200/70 hover:text-rose-100"
              aria-label="Șterge tot chatul"
              title="Șterge tot chatul"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Optional Custom Shared E2EE Passphrase Drawer */}
      {showKeyModal && (
        <div className="p-4 border-b border-white/10 bg-[#1B0D14] space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold text-white">
                Cheie secretă comună de chat (opțională, recomandată)
              </h4>
              <p className="text-[11px] text-rose-200/70 mt-0.5 leading-relaxed">
                Stabiliți amândoi același cuvânt secret (în persoană sau vocal). Nu se salvează în cloud — rămâne doar pe telefonul fiecăruia. Dacă amândoi lăsați gol, se folosește cheia automată a camerei.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowKeyModal(false)}
              className="p-1 text-rose-200/70 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="password"
              value={passphraseInput}
              onChange={(e) => setPassphraseInput(e.target.value)}
              placeholder="Cuvântul / fraza voastră secretă..."
              className="flex-1 min-w-[200px] min-h-[42px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white focus:outline-none focus:border-[#D4AF37]"
            />
            <button
              type="button"
              onClick={handleSavePassphrase}
              className="min-h-[42px] px-4 rounded-xl bg-[#D4AF37] text-[#14080C] text-xs font-semibold"
            >
              Salvează cheia
            </button>
          </div>
        </div>
      )}

      {statusNote && (
        <div className="px-4 py-2 bg-emerald-500/15 border-b border-emerald-500/25 text-[11px] text-emerald-200 flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{statusNote}</span>
        </div>
      )}

      {chatError && (
        <div className="px-4 py-2.5 bg-rose-500/15 border-b border-rose-500/30 text-xs text-rose-100 flex items-center justify-between gap-2">
          <span>{chatError}</span>
          <button
            type="button"
            onClick={() => setChatError('')}
            className="text-rose-200 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Messages Feed */}
      <div className="p-4 space-y-3 min-h-[340px] max-h-[540px] overflow-y-auto bg-[#0B0609]">
        {messages.length === 0 ? (
          <div className="py-12 text-center space-y-2.5 max-w-sm mx-auto">
            <Lock className="w-6 h-6 text-[#D4AF37]/80 mx-auto" />
            <p className="text-sm font-medium text-white">
              Spațiul vostru privat este pregătit
            </p>
            <p className="text-xs text-rose-200/65 leading-relaxed">
              Orice text, poză, video, mesaj vocal sau misiune trimisă aici se criptează pe telefonul tău înainte să ajungă la partener.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderSlot === mySlot;
            const senderName = state.partners[msg.senderSlot].name;
            const cached = mediaCache[msg.id];
            const isLoadingMedia = Boolean(loadingMediaIds[msg.id]);

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 px-1 mb-1 text-[10px] text-rose-200/55">
                  <span>{isMine ? 'Tu' : senderName}</span>
                  <span>·</span>
                  <span className="font-mono-nums">{formatTime(msg.createdAtIso)}</span>
                </div>

                <div
                  className={`relative group max-w-[88%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-sm ${
                    isMine
                      ? 'bg-gradient-to-br from-[#3A0F20] to-[#240B14] border border-[#E11D48]/35 text-white'
                      : 'bg-[#170C12] border border-white/10 text-rose-50'
                  }`}
                >
                  {msg.decryptionError ? (
                    <div className="flex items-center gap-2 text-xs text-amber-200/90 py-1">
                      <Lock className="w-4 h-4 shrink-0 text-amber-300" />
                      <span>
                        Mesaj criptat cu altă cheie secretă. Verifică „Cheie secretă”.
                      </span>
                    </div>
                  ) : (
                    <>
                      {/* Reply Quote */}
                      {msg.payload?.replyPreview && (
                        <div className="mb-2 pl-2.5 border-l-2 border-[#D4AF37]/60 text-[11px] text-rose-200/75 line-clamp-2">
                          {msg.payload.replyPreview}
                        </div>
                      )}

                      {/* Consumed View Once */}
                      {msg.viewOnce && msg.viewOnceConsumed ? (
                        <div className="flex items-center gap-2 text-xs italic text-rose-200/70 py-1">
                          <EyeOff className="w-4 h-4 text-[#D4AF37] shrink-0" />
                          <span>
                            {msg.payload?.text ||
                              'Conținut cu vizualizare unică deschis și șters.'}
                          </span>
                        </div>
                      ) : msg.kind === 'mission' ? (
                        <div className="space-y-1.5">
                          <div className="text-[11px] font-semibold text-[#FDE68A] flex items-center gap-1.5">
                            <Flame className="w-3.5 h-3.5 text-[#E11D48]" />
                            <span>
                              MISIUNE LA DISTANȚĂ · Nivel {msg.payload?.missionIntensity || 3}/5
                            </span>
                          </div>
                          <div className="font-display font-semibold text-base text-white">
                            {msg.payload?.missionTitle}
                          </div>
                          <p className="text-xs text-rose-100/90 leading-relaxed">
                            {msg.payload?.missionDescription}
                          </p>
                        </div>
                      ) : msg.kind === 'image' ? (
                        <div className="space-y-2">
                          {msg.viewOnce && (
                            <div className="text-[11px] font-semibold text-[#FDE68A] flex items-center gap-1">
                              <EyeOff className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {isMine
                                  ? `Poză 1× · Așteaptă ca ${state.partners[mySlot === 0 ? 1 : 0].name} să o deschidă`
                                  : 'Poză cu vizualizare unică (1×)'}
                              </span>
                            </div>
                          )}

                          {cached ? (
                            <button
                              type="button"
                              onClick={() => handleOpenMedia(msg)}
                              className="block rounded-xl overflow-hidden border border-white/10 focus:outline-none"
                            >
                              <img
                                src={cached.url}
                                alt="Poză criptată"
                                className="max-h-[260px] w-auto object-cover select-none"
                                draggable={false}
                              />
                            </button>
                          ) : (
                            <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#0D070A] min-w-[200px]">
                              {msg.payload?.thumbDataUrl && !msg.viewOnce ? (
                                <img
                                  src={msg.payload.thumbDataUrl}
                                  alt="Previzualizare criptată"
                                  className="max-h-[200px] w-full object-cover blur-md opacity-70 scale-105"
                                />
                              ) : (
                                <div className="h-32 flex items-center justify-center">
                                  <ImageIcon className="w-8 h-8 text-rose-200/40" />
                                </div>
                              )}
                              <div className="absolute inset-0 flex items-center justify-center bg-black/35 p-3">
                                <button
                                  type="button"
                                  disabled={isLoadingMedia}
                                  onClick={() => handleOpenMedia(msg)}
                                  className="min-h-[40px] px-3.5 rounded-xl bg-black/75 border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5 hover:bg-black"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#FDE68A]" />
                                  <span>
                                    {isLoadingMedia
                                      ? 'Se decriptează...'
                                      : msg.viewOnce
                                        ? isMine
                                          ? 'Previzualizează (1× activ)'
                                          : 'Deschide o singură dată'
                                        : `Vezi poza (${formatSize(msg.payload?.fileSize)})`}
                                  </span>
                                </button>
                              </div>
                            </div>
                          )}

                          {msg.payload?.caption && (
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">
                              {msg.payload.caption}
                            </p>
                          )}
                        </div>
                      ) : msg.kind === 'video' ? (
                        <div className="space-y-2">
                          {msg.viewOnce && (
                            <div className="text-[11px] font-semibold text-[#FDE68A] flex items-center gap-1">
                              <EyeOff className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {isMine
                                  ? `Video 1× · Așteaptă ca ${state.partners[mySlot === 0 ? 1 : 0].name} să îl deschidă`
                                  : 'Video cu vizualizare unică (1×)'}
                              </span>
                            </div>
                          )}

                          {cached && !msg.viewOnce ? (
                            <div className="space-y-1.5">
                              <video
                                src={cached.url}
                                controls
                                playsInline
                                className="max-h-[260px] w-full rounded-xl bg-black"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleOpenMedia(msg)}
                                  className="text-[11px] text-[#FDE68A] hover:underline"
                                >
                                  Mărește / Salvează
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#0D070A] min-w-[210px]">
                              {msg.payload?.thumbDataUrl && !msg.viewOnce ? (
                                <img
                                  src={msg.payload.thumbDataUrl}
                                  alt="Video criptat"
                                  className="max-h-[190px] w-full object-cover blur-sm opacity-65"
                                />
                              ) : (
                                <div className="h-32 flex items-center justify-center">
                                  <Video className="w-8 h-8 text-rose-200/40" />
                                </div>
                              )}
                              <div className="absolute inset-0 flex items-center justify-center bg-black/40 p-3">
                                <button
                                  type="button"
                                  disabled={isLoadingMedia}
                                  onClick={() => handleOpenMedia(msg)}
                                  className="min-h-[40px] px-3.5 rounded-xl bg-black/75 border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5"
                                >
                                  <Play className="w-3.5 h-3.5 text-[#E11D48] fill-[#E11D48]" />
                                  <span>
                                    {isLoadingMedia
                                      ? 'Se decriptează...'
                                      : msg.viewOnce
                                        ? isMine
                                          ? 'Previzualizează video (1× activ)'
                                          : `Deschide o singură dată${msg.payload?.durationSec ? ` · ${formatDuration(msg.payload.durationSec)}` : ''}`
                                        : `Redă video${msg.payload?.durationSec ? ` · ${formatDuration(msg.payload.durationSec)}` : ''} (${formatSize(msg.payload?.fileSize)})`}
                                  </span>
                                </button>
                              </div>
                            </div>
                          )}

                          {msg.payload?.caption && (
                            <p className="text-sm leading-relaxed whitespace-pre-wrap">
                              {msg.payload.caption}
                            </p>
                          )}
                        </div>
                      ) : msg.kind === 'audio' ? (
                        <div className="space-y-2 min-w-[210px]">
                          <div className="text-[11px] font-medium text-[#FDE68A] flex items-center gap-1.5">
                            <Mic className="w-3.5 h-3.5 text-[#E11D48]" />
                            <span>
                              Mesaj vocal criptat
                              {msg.payload?.durationSec
                                ? ` · ${formatDuration(msg.payload.durationSec)}`
                                : ''}
                            </span>
                          </div>
                          {cached ? (
                            <audio
                              src={cached.url}
                              controls
                              className="w-full max-w-[260px] h-9"
                            />
                          ) : (
                            <button
                              type="button"
                              disabled={isLoadingMedia}
                              onClick={() => handleOpenMedia(msg)}
                              className="min-h-[38px] px-3 rounded-xl bg-black/40 border border-white/15 text-xs font-medium text-white flex items-center gap-1.5"
                            >
                              <Play className="w-3.5 h-3.5 text-[#E11D48]" />
                              <span>
                                {isLoadingMedia
                                  ? 'Se încarcă...'
                                  : `Ascultă (${formatSize(msg.payload?.fileSize)})`}
                              </span>
                            </button>
                          )}
                          {msg.payload?.caption && (
                            <p className="text-xs text-rose-100/90">
                              {msg.payload.caption}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="leading-relaxed whitespace-pre-wrap break-words">
                          {msg.payload?.text}
                        </p>
                      )}
                    </>
                  )}

                  {/* Reactions Display */}
                  {Object.keys(msg.reactions || {}).length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {Object.entries(msg.reactions).map(([pk, emoji]) => (
                        <span
                          key={pk}
                          className="inline-flex items-center px-1.5 py-0.5 rounded-lg bg-black/35 border border-white/10 text-xs"
                        >
                          {emoji}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Message Action Row */}
                {!msg.decryptionError && (
                  <div className="flex items-center gap-1 mt-1 px-1">
                    <button
                      type="button"
                      onClick={() =>
                        setReactionTargetId(
                          reactionTargetId === msg.id ? null : msg.id
                        )
                      }
                      className="p-1 text-rose-200/50 hover:text-rose-100"
                      aria-label="Reacționează"
                    >
                      <SmilePlus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyTo(msg)}
                      className="p-1 text-rose-200/50 hover:text-rose-100"
                      aria-label="Răspunde"
                    >
                      <Reply className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteMsgId === msg.id ? (
                      <div className="flex items-center gap-1 text-[10px]">
                        <button
                          type="button"
                          onClick={async () => {
                            setConfirmDeleteMsgId(null);
                            await deleteDistanceChatMessage(pairCode, msg.id);
                            const existingEntry = mediaCache[msg.id];
                            if (existingEntry) {
                              URL.revokeObjectURL(existingEntry.url);
                              setMediaCache((prev) => {
                                const copy = {...prev};
                                delete copy[msg.id];
                                return copy;
                              });
                            }
                          }}
                          className="px-2 py-0.5 rounded bg-[#E11D48] text-white font-semibold"
                        >
                          Șterge
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMsgId(null)}
                          className="px-1.5 py-0.5 text-rose-200/70"
                        >
                          Nu
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteMsgId(msg.id)}
                        className="p-1 text-rose-200/40 hover:text-rose-200"
                        aria-label="Șterge mesajul"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}

                {reactionTargetId === msg.id && (
                  <div className="flex items-center gap-1 bg-[#1B0D14] border border-white/15 rounded-xl px-2 py-1 mt-1">
                    {REACTION_CHOICES.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={async () => {
                          setReactionTargetId(null);
                          await toggleChatReaction(
                            pairCode,
                            msg.id,
                            myPartnerKey,
                            msg.reactions,
                            emoji
                          );
                        }}
                        className="px-1.5 py-0.5 text-base hover:scale-110 transition-transform"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Staged Media Pre-send Bar */}
      {stagedMedia && (
        <div className="px-4 py-3 border-t border-white/10 bg-[#190B12] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {stagedMedia.kind === 'image' ? (
              <img
                src={stagedMedia.previewUrl}
                alt="Previzualizare"
                className="w-12 h-12 rounded-xl object-cover border border-white/15 shrink-0"
              />
            ) : stagedMedia.kind === 'video' ? (
              <div className="w-12 h-12 rounded-xl bg-[#0B0608] border border-white/15 flex items-center justify-center shrink-0">
                <Video className="w-5 h-5 text-[#E11D48]" />
              </div>
            ) : (
              <div className="w-12 h-12 rounded-xl bg-[#0B0608] border border-white/15 flex items-center justify-center shrink-0">
                <Mic className="w-5 h-5 text-[#D4AF37]" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-medium text-white truncate max-w-[180px]">
                {stagedMedia.file.name}
              </div>
              <div className="text-[11px] text-rose-200/70">
                {formatSize(stagedMedia.bytes.length)}
                {stagedMedia.durationSec
                  ? ` · ${formatDuration(stagedMedia.durationSec)}`
                  : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(stagedMedia.kind === 'image' || stagedMedia.kind === 'video') && (
              <button
                type="button"
                onClick={() => setViewOnceToggle((v) => !v)}
                className={`min-h-[36px] px-2.5 rounded-xl text-[11px] font-medium flex items-center gap-1.5 border ${
                  viewOnceToggle
                    ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#FDE68A]'
                    : 'bg-white/5 border-white/15 text-rose-200/75'
                }`}
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>Vizualizare unică (1×)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setStagedMedia(null);
                setViewOnceToggle(false);
              }}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl bg-white/5 text-rose-200"
              aria-label="Renunță la atașament"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Reply Indicator */}
      {replyTo && (
        <div className="px-4 py-2 border-t border-white/10 bg-[#170A10] flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0 text-rose-200/80">
            <Reply className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span className="truncate">
              Răspuns către {state.partners[replyTo.senderSlot].name}:{' '}
              {replyTo.payload?.text ||
                replyTo.payload?.caption ||
                replyTo.payload?.missionTitle ||
                'Media'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setReplyTo(null)}
            className="text-rose-200/70 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick Mission Picker Drawer */}
      {showMissionPicker && (
        <div className="p-3 border-t border-white/10 bg-[#180B12] max-h-56 overflow-y-auto space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#FDE68A]">
              Trimite o misiune la distanță în chat (Nivel ≤ {effectiveMax}/5)
            </span>
            <button
              type="button"
              onClick={() => setShowMissionPicker(false)}
              className="text-rose-200/70 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {availableMissions.slice(0, 12).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSendMission(m)}
                className="p-2.5 rounded-xl border border-white/10 bg-[#0D070A] hover:border-[#E11D48]/50 text-left space-y-0.5"
              >
                <div className="text-xs font-semibold text-white line-clamp-1">
                  {m.title}
                </div>
                <div className="text-[10px] text-[#D4AF37]">
                  Nivel {m.intensity}/5
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Attachment Options Menu */}
      {showAttachMenu && (
        <div className="px-4 py-3 border-t border-white/10 bg-[#180B12] grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            className="min-h-[44px] px-3 rounded-xl border border-white/10 bg-[#0D070A] text-xs font-medium text-white flex items-center justify-center gap-2 hover:border-[#E11D48]/50"
          >
            <ImageIcon className="w-4 h-4 text-[#FB7185]" />
            <span>Galerie poză/video</span>
          </button>
          <button
            type="button"
            onClick={() => cameraPhotoInputRef.current?.click()}
            className="min-h-[44px] px-3 rounded-xl border border-white/10 bg-[#0D070A] text-xs font-medium text-white flex items-center justify-center gap-2 hover:border-[#E11D48]/50"
          >
            <Camera className="w-4 h-4 text-[#D4AF37]" />
            <span>Fă o poză</span>
          </button>
          <button
            type="button"
            onClick={() => cameraVideoInputRef.current?.click()}
            className="min-h-[44px] px-3 rounded-xl border border-white/10 bg-[#0D070A] text-xs font-medium text-white flex items-center justify-center gap-2 hover:border-[#E11D48]/50"
          >
            <Video className="w-4 h-4 text-[#E11D48]" />
            <span>Filmează video</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAttachMenu(false);
              setShowMissionPicker((v) => !v);
            }}
            className="min-h-[44px] px-3 rounded-xl border border-white/10 bg-[#0D070A] text-xs font-medium text-white flex items-center justify-center gap-2 hover:border-[#D4AF37]/50"
          >
            <Flame className="w-4 h-4 text-[#FDE68A]" />
            <span>Trimite misiune</span>
          </button>
        </div>
      )}

      {/* Hidden File Inputs */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*,video/*,audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) stageFile(f);
        }}
      />
      <input
        ref={cameraPhotoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) stageFile(f);
        }}
      />
      <input
        ref={cameraVideoInputRef}
        type="file"
        accept="video/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) stageFile(f);
        }}
      />

      {/* Send Progress Bar */}
      {sending && sendProgress > 0 && (
        <div className="px-4 py-1.5 border-t border-white/10 bg-[#14090E]">
          <div className="flex items-center justify-between text-[11px] text-rose-200 mb-1">
            <span>Se criptează și se trimite...</span>
            <span className="font-mono-nums">{sendProgress}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#E11D48] to-[#D4AF37] transition-all"
              style={{width: `${sendProgress}%`}}
            />
          </div>
        </div>
      )}

      {/* Bottom Composer */}
      <form
        onSubmit={handleSend}
        className="p-3 border-t border-white/10 bg-[#15090F] flex items-end gap-2"
      >
        <button
          type="button"
          onClick={() => {
            setShowMissionPicker(false);
            setShowAttachMenu((v) => !v);
          }}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-white/10 bg-white/5 text-rose-100 hover:bg-white/10 shrink-0"
          aria-label="Atașează poză, video sau misiune"
          title="Poză, video, cameră sau misiune"
        >
          <Paperclip className="w-4 h-4" />
        </button>

        {isRecording ? (
          <button
            type="button"
            onClick={handleStopVoiceRecord}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#E11D48] text-white text-xs font-semibold flex items-center justify-between animate-pulse"
          >
            <span className="flex items-center gap-2">
              <Mic className="w-4 h-4" />
              <span>Înregistrare vocală... {formatDuration(recordSeconds)}</span>
            </span>
            <span className="flex items-center gap-1">
              <Square className="w-3.5 h-3.5 fill-white" />
              <span>Oprește</span>
            </span>
          </button>
        ) : (
          <>
            <textarea
              rows={1}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={
                stagedMedia
                  ? 'Adaugă un mesaj opțional lângă media...'
                  : 'Scrie un mesaj criptat...'
              }
              className="flex-1 min-h-[44px] max-h-28 rounded-xl border border-white/15 bg-[#0A0608] px-3.5 py-2.5 text-sm text-white placeholder:text-rose-200/40 focus:outline-none focus:border-[#E11D48] resize-none"
            />

            <button
              type="button"
              onClick={handleStartVoiceRecord}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-white/10 bg-white/5 text-rose-100 hover:bg-white/10 shrink-0"
              aria-label="Înregistrează mesaj vocal"
              title="Mesaj vocal"
            >
              <Mic className="w-4 h-4" />
            </button>

            <button
              type="submit"
              disabled={sending || (!textInput.trim() && !stagedMedia)}
              className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-[#E11D48] to-[#9F1239] disabled:opacity-40 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Trimite</span>
            </button>
          </>
        )}
      </form>

      {/* Fullscreen Decrypted Media Lightbox */}
      {activeLightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-between p-4 select-none"
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="w-full max-w-4xl flex items-center justify-between gap-3">
            <div className="text-xs text-rose-100/80 flex items-center gap-2">
              {activeLightbox.msg.viewOnce ? (
                <span className="text-[#FDE68A] font-semibold flex items-center gap-1">
                  <EyeOff className="w-4 h-4" />
                  <span>
                    {activeLightbox.msg.senderSlot === mySlot
                      ? 'Previzualizare 1× (nu se șterge până nu o vede partenerul)'
                      : 'Vizualizare unică · Se șterge la închidere'}
                  </span>
                </span>
              ) : (
                <span>
                  {state.partners[activeLightbox.msg.senderSlot].name} ·{' '}
                  {formatTime(activeLightbox.msg.createdAtIso)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!activeLightbox.msg.viewOnce && mediaCache[activeLightbox.msg.id] && (
                <>
                  <a
                    href={activeLightbox.url}
                    download={
                      activeLightbox.msg.payload?.fileName ||
                      `noidoi-${activeLightbox.msg.id}.${activeLightbox.kind === 'image' ? 'jpg' : 'mp4'}`
                    }
                    className="min-h-[40px] px-3 rounded-xl border border-white/15 bg-white/10 text-xs font-medium text-white flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Descarcă</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const entry = mediaCache[activeLightbox.msg.id];
                      if (!entry) return;
                      setVaultSaveTarget({
                        blob: entry.blob,
                        mimeType: entry.mimeType,
                        kind: activeLightbox.kind,
                        title:
                          activeLightbox.msg.payload?.caption ||
                          `Din chat · ${state.partners[activeLightbox.msg.senderSlot].name}`,
                      });
                    }}
                    className="min-h-[40px] px-3 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-xs font-medium text-[#FDE68A] flex items-center gap-1.5"
                  >
                    <Vault className="w-3.5 h-3.5" />
                    <span>Salvează în Seif</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleCloseLightbox}
                className="min-h-[40px] px-3.5 rounded-xl bg-white/15 text-white text-xs font-semibold flex items-center gap-1"
              >
                <X className="w-4 h-4" />
                <span>Închide</span>
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center w-full max-w-4xl overflow-hidden my-3">
            {activeLightbox.kind === 'image' ? (
              <img
                src={activeLightbox.url}
                alt="Imagine criptată"
                className="max-h-full max-w-full object-contain rounded-xl"
                draggable={false}
              />
            ) : (
              <video
                src={activeLightbox.url}
                controls
                autoPlay
                playsInline
                className="max-h-full max-w-full rounded-xl bg-black"
              />
            )}
          </div>

          {activeLightbox.msg.payload?.caption && (
            <p className="text-sm text-rose-100 max-w-xl text-center">
              {activeLightbox.msg.payload.caption}
            </p>
          )}
        </div>
      )}

      {/* Save-to-Vault PIN Prompt Modal */}
      {vaultSaveTarget && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveMediaToVault}
            className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#12090D] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-display text-lg font-semibold text-white">
                Salvează în Seiful Privat
              </h4>
              <button
                type="button"
                onClick={() => {
                  setVaultSaveTarget(null);
                  setVaultPinInput('');
                  setVaultSaveError('');
                }}
                className="text-rose-200/70 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-rose-200/75 leading-relaxed">
              Introdu PIN-ul Seifului Privat pentru a cripta și salva acest fișier strict local pe dispozitivul tău.
            </p>
            {vaultSaveError && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs text-rose-200">
                {vaultSaveError}
              </div>
            )}
            <input
              type="password"
              inputMode="numeric"
              value={vaultPinInput}
              onChange={(e) => setVaultPinInput(e.target.value)}
              placeholder="PIN Seif Privat..."
              className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-3.5 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              autoFocus
            />
            <button
              type="submit"
              disabled={vaultSaveBusy || !vaultPinInput}
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#B48A1E] text-[#14080C] text-xs font-semibold disabled:opacity-50"
            >
              {vaultSaveBusy ? 'Se criptează în seif...' : 'Criptează și salvează'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
