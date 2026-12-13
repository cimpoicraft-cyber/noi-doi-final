import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  Camera,
  Cloud,
  Download,
  Eye,
  EyeOff,
  FileUp,
  Film,
  Fingerprint,
  FolderPlus,
  Heart,
  Image as ImageIcon,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  addMediaFileToVault,
  DecryptedVaultItem,
  decryptFullVaultMediaUrl,
  deleteVaultItem,
  disableVaultBiometrics,
  enableVaultBiometrics,
  exportEncryptedVaultBackup,
  getVaultConfigSummary,
  importEncryptedVaultBackup,
  initializeVaultWithPin,
  loadDecryptedVaultItems,
  readDecryptedVaultRecord,
  saveVaultAlbums,
  unlockVaultWithBiometrics,
  unlockVaultWithPin,
  updateVaultItemMetadata,
  upsertVaultItemFromSync,
  VaultVisibility,
  wipeEntireVaultDb,
} from '../lib/mediaVaultCrypto';
import {
  clearSyncedVaultIds,
  CloudVaultHeader,
  deleteSyncedVaultItem,
  deriveCoupleVaultKey,
  fetchDecryptedCloudVaultMedia,
  getLocalVaultSyncSecret,
  getSyncedVaultIdSet,
  markVaultIdSynced,
  pushVaultItemToCloud,
  setLocalVaultSyncSecret,
  subscribeSyncedVaultItems,
  unmarkVaultIdSynced,
  updateSyncedVaultMeta,
} from '../lib/vaultSync';

import {sendPartnerWebPush} from '../lib/notifications';
import {PushSubscriptionData} from '../types';

interface Props {
  appPinCode: string;
  appPinEnabled: boolean;
  onTriggerDisguise: () => void;
  pairCode?: string;
  isPaired?: boolean;
  partnerSlot?: 0 | 1;
  partnerPushSub?: PushSubscriptionData;
}

const AUTO_LOCK_MS = 30000;

export const MediaVaultView: React.FC<Props> = ({
  appPinCode,
  appPinEnabled,
  onTriggerDisguise,
  pairCode = '',
  isPaired = false,
  partnerSlot = 0,
  partnerPushSub,
}) => {
  const [loadingInit, setLoadingInit] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const [biometricConfigured, setBiometricConfigured] = useState(false);

  // Active unlocked session state (strictly in memory!)
  const [dek, setDek] = useState<CryptoKey | null>(null);
  const [items, setItems] = useState<DecryptedVaultItem[]>([]);
  const [albums, setAlbums] = useState<string[]>([
    'Noi Doi',
    'Momente speciale',
    'Fantezii',
  ]);
  const [inactivitySecondsLeft, setInactivitySecondsLeft] = useState(30);
  const [privacyBlur, setPrivacyBlur] = useState(false);

  // Setup & Unlock inputs
  const [warningAccepted, setWarningAccepted] = useState(false);
  const [setupPin, setSetupPin] = useState('');
  const [setupPinConfirm, setSetupPinConfirm] = useState('');
  const [unlockPin, setUnlockPin] = useState('');
  const [authError, setAuthError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Vault UI filters & modals
  const [visibilityFilter, setVisibilityFilter] = useState<
    'all' | 'mine' | 'both'
  >('all');
  const [selectedAlbum, setSelectedAlbum] = useState<string>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [showThumbnails, setShowThumbnails] = useState(true);

  // Upload state
  const [uploadAlbum, setUploadAlbum] = useState('Noi Doi');
  const [uploadVisibility, setUploadVisibility] =
    useState<VaultVisibility>('both');
  const [uploadTitle, setUploadTitle] = useState('');
  const [newAlbumName, setNewAlbumName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [galleryDeleteNotice, setGalleryDeleteNotice] = useState(false);

  // Viewer Modal
  const [viewingItem, setViewingItem] = useState<DecryptedVaultItem | null>(
    null
  );
  const [viewingMediaUrl, setViewingMediaUrl] = useState<string | null>(null);
  const [loadingMedia, setLoadingMedia] = useState(false);

  // Backup Export/Import & Double-Confirm Wipe
  const [showBackupPanel, setShowBackupPanel] = useState(false);
  const [backupPassword, setBackupPassword] = useState('');
  const [backupWarningConfirmed, setBackupWarningConfirmed] = useState(false);
  const [backupBusy, setBackupBusy] = useState(false);
  const [wipeStep, setWipeStep] = useState<0 | 1 | 2>(0);

  // Cloud E2EE Vault Sync state
  const [vaultSyncKey, setVaultSyncKey] = useState<CryptoKey | null>(null);
  const [syncSecretInput, setSyncSecretInput] = useState(() =>
    getLocalVaultSyncSecret(pairCode)
  );
  const [activeSyncSecret, setActiveSyncSecret] = useState(() =>
    getLocalVaultSyncSecret(pairCode)
  );
  const [showSyncKeyPanel, setShowSyncKeyPanel] = useState(false);
  const [cloudSyncBusy, setCloudSyncBusy] = useState(false);
  const [cloudSyncNote, setCloudSyncNote] = useState('');

  const thumbUrlsRef = useRef<string[]>([]);
  const lastActivityRef = useRef<number>(Date.now());
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const cameraVideoInputRef = useRef<HTMLInputElement | null>(null);
  const backupImportInputRef = useRef<HTMLInputElement | null>(null);
  const itemsRef = useRef<DecryptedVaultItem[]>(items);
  itemsRef.current = items;
  const syncingIdsRef = useRef<Set<string>>(new Set());

  const revokeAllThumbUrls = useCallback(() => {
    thumbUrlsRef.current.forEach((u) => {
      try {
        URL.revokeObjectURL(u);
      } catch {
        // Ignore
      }
    });
    thumbUrlsRef.current = [];
  }, []);

  const lockVault = useCallback(() => {
    if (viewingMediaUrl) {
      URL.revokeObjectURL(viewingMediaUrl);
    }
    revokeAllThumbUrls();
    setViewingMediaUrl(null);
    setViewingItem(null);
    setDek(null);
    setVaultSyncKey(null);
    setItems([]);
    setUnlockPin('');
    setShowBackupPanel(false);
    setShowSyncKeyPanel(false);
  }, [revokeAllThumbUrls, viewingMediaUrl]);

  // Initial metadata check
  useEffect(() => {
    let mounted = true;
    getVaultConfigSummary()
      .then((summary) => {
        if (!mounted) return;
        setInitialized(summary.initialized);
        setAlbums(summary.albums);
        setBiometricConfigured(summary.biometricEnabled);
      })
      .finally(() => {
        if (mounted) setLoadingInit(false);
      });
    return () => {
      mounted = false;
      revokeAllThumbUrls();
    };
  }, [revokeAllThumbUrls]);

  // Lock & blur on visibilitychange / window blur + 30s inactivity timer
  useEffect(() => {
    if (!dek) return;

    const resetTimer = () => {
      lastActivityRef.current = Date.now();
      setInactivitySecondsLeft(30);
    };

    const handleBlur = () => {
      setPrivacyBlur(true);
    };
    const handleFocus = () => {
      setPrivacyBlur(false);
    };
    const handleVisibility = () => {
      if (document.hidden) {
        setPrivacyBlur(true);
        lockVault();
      } else {
        setPrivacyBlur(false);
      }
    };

    const events = ['pointerdown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, {passive: true}));
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      const left = Math.max(0, Math.ceil((AUTO_LOCK_MS - elapsed) / 1000));
      setInactivitySecondsLeft(left);
      if (elapsed >= AUTO_LOCK_MS) {
        lockVault();
      }
    }, 1000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(interval);
    };
  }, [dek, lockVault]);

  const hydrateItems = useCallback(
    async (activeKey: CryptoKey) => {
      revokeAllThumbUrls();
      const loaded = await loadDecryptedVaultItems(activeKey);
      thumbUrlsRef.current = loaded
        .map((it) => it.thumbUrl)
        .filter((u): u is string => Boolean(u));
      setItems(loaded);
    },
    [revokeAllThumbUrls]
  );

  // Sync passphrase input when pairCode changes
  useEffect(() => {
    const saved = getLocalVaultSyncSecret(pairCode);
    setSyncSecretInput(saved);
    setActiveSyncSecret(saved);
  }, [pairCode]);

  // Derive Couple Vault E2EE key whenever vault is unlocked and room is paired
  useEffect(() => {
    if (!dek || !isPaired || !pairCode) {
      setVaultSyncKey(null);
      return;
    }
    let active = true;
    deriveCoupleVaultKey(pairCode, activeSyncSecret)
      .then((key) => {
        if (active) setVaultSyncKey(key);
      })
      .catch(() => {
        if (active) setVaultSyncKey(null);
      });
    return () => {
      active = false;
    };
  }, [dek, isPaired, pairCode, activeSyncSecret]);

  // Helper to push any local 'both' items missing from cloud
  const syncLocalBothItemsToCloud = useCallback(
    async (
      activeDek: CryptoKey,
      activeVaultKey: CryptoKey,
      cloudIds: Set<string>,
      forceAllLocalBoth = false
    ) => {
      if (!isPaired || !pairCode) return 0;
      const syncedBefore = getSyncedVaultIdSet(pairCode);
      let pushed = 0;
      const localBoth = itemsRef.current.filter(
        (it) => it.meta.visibility === 'both'
      );
      for (const it of localBoth) {
        const cleanId = it.meta.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
        if (cloudIds.has(cleanId)) continue;
        // Skip items already synced previously unless explicitly forced (means partner deleted them!)
        if (!forceAllLocalBoth && syncedBefore.has(cleanId)) continue;
        if (syncingIdsRef.current.has(cleanId)) continue;
        syncingIdsRef.current.add(cleanId);
        try {
          const rec = await readDecryptedVaultRecord(activeDek, it.meta.id);
          if (rec) {
            await pushVaultItemToCloud(pairCode, activeVaultKey, partnerSlot, rec);
            pushed++;
          }
        } catch (err) {
          setCloudSyncNote(
            err instanceof Error
              ? err.message
              : 'Eroare la urcarea fișierelor în cloud.'
          );
        } finally {
          syncingIdsRef.current.delete(cleanId);
        }
      }
      return pushed;
    },
    [isPaired, pairCode, partnerSlot]
  );

  // Live subscription to shared E2EE cloud vault items
  useEffect(() => {
    if (!dek || !vaultSyncKey || !isPaired || !pairCode) return;
    let cancelled = false;
    let firstSnapshotHandled = false;

    const handleCloudHeaders = async (headers: CloudVaultHeader[]) => {
      if (cancelled) return;
      const cloudIds = new Set(headers.map((h) => h.id));
      const syncedBefore = getSyncedVaultIdSet(pairCode);
      const localById = new Map<string, DecryptedVaultItem>();
      itemsRef.current.forEach((it) => {
        const clean = it.meta.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
        localById.set(clean, it);
        localById.set(it.meta.id, it);
      });

      let needsRehydrate = false;

      // 1. Download new cloud 'both' items or apply remote metadata updates
      for (const h of headers) {
        if (cancelled) break;
        if (h.decryptionError || !h.meta) continue;
        const existingLocal = localById.get(h.id);
        if (!existingLocal) {
          if (syncingIdsRef.current.has(h.id)) continue;
          syncingIdsRef.current.add(h.id);
          try {
            setCloudSyncNote(`Se descarcă criptat: ${h.meta.title}...`);
            const blobBytes = await fetchDecryptedCloudVaultMedia(
              pairCode,
              vaultSyncKey,
              h.id
            );
            await upsertVaultItemFromSync(
              dek,
              h.meta,
              h.thumbBytes ?? null,
              blobBytes
            );
            markVaultIdSynced(pairCode, h.id);
            needsRehydrate = true;
          } catch (err) {
            setCloudSyncNote(
              err instanceof Error
                ? err.message
                : 'Nu am putut descărca un element din seiful sincronizat.'
            );
          } finally {
            syncingIdsRef.current.delete(h.id);
          }
        } else {
          markVaultIdSynced(pairCode, h.id);
          const sameMeta =
            existingLocal.meta.favorite === h.meta.favorite &&
            existingLocal.meta.title === h.meta.title &&
            existingLocal.meta.album === h.meta.album &&
            existingLocal.meta.visibility === h.meta.visibility;
          if (!sameMeta) {
            await updateVaultItemMetadata(dek, {
              ...existingLocal.meta,
              favorite: h.meta.favorite,
              title: h.meta.title,
              album: h.meta.album,
              visibility: h.meta.visibility,
            });
            needsRehydrate = true;
          }
        }
      }

      // 2. Remove local 'both' items that were deleted remotely by partner
      for (const localItem of itemsRef.current) {
        const clean = localItem.meta.id
          .replace(/[^a-zA-Z0-9_-]/g, '_')
          .slice(0, 120);
        if (
          localItem.meta.visibility === 'both' &&
          syncedBefore.has(clean) &&
          !cloudIds.has(clean) &&
          !syncingIdsRef.current.has(clean)
        ) {
          await deleteVaultItem(localItem.meta.id);
          unmarkVaultIdSynced(pairCode, clean);
          needsRehydrate = true;
        }
      }

      if (needsRehydrate && !cancelled) {
        await hydrateItems(dek);
        const cfg = await getVaultConfigSummary();
        setAlbums(cfg.albums);
      }

      if (!cancelled) {
        setCloudSyncNote('');
      }

      // 3. On first cloud snapshot after unlock, push any unsynced local 'both' items
      if (!firstSnapshotHandled && !cancelled) {
        firstSnapshotHandled = true;
        await syncLocalBothItemsToCloud(dek, vaultSyncKey, cloudIds, false);
      }
    };

    const unsub = subscribeSyncedVaultItems(pairCode, vaultSyncKey, {
      onHeaders: (headers) => {
        handleCloudHeaders(headers).catch(() => {});
      },
      onError: (err) => {
        setCloudSyncNote(err.message);
      },
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, [dek, vaultSyncKey, isPaired, pairCode, hydrateItems, syncLocalBothItemsToCloud]);

  const handleSetupVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!warningAccepted) {
      setAuthError('Confirmă mai întâi că ai citit avertismentele de securitate.');
      return;
    }
    if (!/^\d{4,6}$/.test(setupPin)) {
      setAuthError('PIN-ul seifului trebuie să conțină 4–6 cifre.');
      return;
    }
    if (setupPin !== setupPinConfirm) {
      setAuthError('Cele două PIN-uri nu coincid.');
      return;
    }
    if (setupPin === appPinCode || (appPinEnabled && setupPin === appPinCode)) {
      setAuthError(
        `PIN-ul seifului trebuie să fie DIFERIT de PIN-ul aplicației (${appPinCode}).`
      );
      return;
    }
    try {
      const {dek: createdDek, albums: defaultAlbums} =
        await initializeVaultWithPin(setupPin);
      setInitialized(true);
      setAlbums(defaultAlbums);
      setDek(createdDek);
      lastActivityRef.current = Date.now();
      setSetupPin('');
      setSetupPinConfirm('');
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error ? err.message : 'Eroare la inițializarea seifului.'
      );
    }
  };

  const handleUnlockPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await unlockVaultWithPin(unlockPin);
      setAlbums(res.albums);
      setBiometricConfigured(res.biometricEnabled);
      setDek(res.dek);
      lastActivityRef.current = Date.now();
      setUnlockPin('');
      await hydrateItems(res.dek);
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error ? err.message : 'PIN incorect pentru seif.'
      );
    }
  };

  const handleUnlockBiometric = async () => {
    setAuthError('');
    try {
      const res = await unlockVaultWithBiometrics();
      setAlbums(res.albums);
      setDek(res.dek);
      lastActivityRef.current = Date.now();
      await hydrateItems(res.dek);
    } catch (err: unknown) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Verificarea biometrică a fost anulată. Folosește PIN-ul seifului.'
      );
    }
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0 || !dek) return;
    setUploading(true);
    setStatusMsg('');
    setCloudSyncNote('');
    try {
      const added: DecryptedVaultItem[] = [];
      let cloudPushed = 0;
      for (const file of Array.from(files)) {
        const item = await addMediaFileToVault(dek, file, {
          title: uploadTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
          album: uploadAlbum,
          visibility: uploadVisibility,
        });
        if (item.thumbUrl) thumbUrlsRef.current.push(item.thumbUrl);
        added.push(item);

        if (item.meta.visibility === 'both' && isPaired && pairCode && vaultSyncKey) {
          try {
            const rec = await readDecryptedVaultRecord(dek, item.meta.id);
            if (rec) {
              await pushVaultItemToCloud(pairCode, vaultSyncKey, partnerSlot, rec);
              cloudPushed++;
            }
          } catch (syncErr) {
            setCloudSyncNote(
              syncErr instanceof Error
                ? syncErr.message
                : 'Salvat local, dar nu s-a putut urca în cloud.'
            );
          }
        }
      }
      setItems((prev) => [...added, ...prev]);
      setUploadTitle('');
      setGalleryDeleteNotice(true);
      if (uploadVisibility === 'both' && isPaired && cloudPushed > 0) {
        const targetSlot: 0 | 1 = partnerSlot === 0 ? 1 : 0;
        const hasVideo = added.some((it) => it.meta.kind === 'video');
        void sendPartnerWebPush({
          pairCode,
          targetSlot,
          partnerSubscription: partnerPushSub,
          title: 'Noi Doi · Seif privat',
          body:
            cloudPushed === 1
              ? `Partenerul a adăugat ${hasVideo ? 'un video nou' : 'o poză nouă'} pentru amândoi.`
              : `Partenerul a adăugat ${cloudPushed} fișiere noi în seiful comun.`,
          tag: `vault-${Date.now()}`,
          url: '/?tab=maimult&sub=vault',
          notifType: 'partnerActivity',
        });
        setStatusMsg(
          `${added.length} ${added.length === 1 ? 'fișier criptat' : 'fișiere criptate'} local și sincronizate E2EE cu partenerul!`
        );
      } else {
        setStatusMsg(
          `${added.length} ${added.length === 1 ? 'fișier criptat' : 'fișiere criptate'} și salvate local.`
        );
      }
      lastActivityRef.current = Date.now();
    } catch (err: unknown) {
      setStatusMsg(
        err instanceof Error ? err.message : 'Eroare la criptarea fișierului.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleOpenViewer = async (item: DecryptedVaultItem) => {
    if (!dek) return;
    lastActivityRef.current = Date.now();
    setViewingItem(item);
    setLoadingMedia(true);
    if (viewingMediaUrl) {
      URL.revokeObjectURL(viewingMediaUrl);
      setViewingMediaUrl(null);
    }
    try {
      const url = await decryptFullVaultMediaUrl(
        dek,
        item.meta.id,
        item.meta.mimeType
      );
      setViewingMediaUrl(url);
    } catch (err: unknown) {
      setStatusMsg(
        err instanceof Error ? err.message : 'Nu s-a putut decripta fișierul.'
      );
      setViewingItem(null);
    } finally {
      setLoadingMedia(false);
    }
  };

  const closeViewer = () => {
    if (viewingMediaUrl) {
      URL.revokeObjectURL(viewingMediaUrl);
    }
    setViewingMediaUrl(null);
    setViewingItem(null);
  };

  const handleToggleFavorite = async (item: DecryptedVaultItem) => {
    if (!dek) return;
    const nextMeta = {...item.meta, favorite: !item.meta.favorite};
    await updateVaultItemMetadata(dek, nextMeta);
    setItems((prev) =>
      prev.map((it) =>
        it.meta.id === item.meta.id ? {...it, meta: nextMeta} : it
      )
    );
    if (viewingItem?.meta.id === item.meta.id) {
      setViewingItem({...viewingItem, meta: nextMeta});
    }
    if (nextMeta.visibility === 'both' && isPaired && pairCode && vaultSyncKey) {
      updateSyncedVaultMeta(pairCode, vaultSyncKey, nextMeta).catch((err) => {
        setCloudSyncNote(
          err instanceof Error ? err.message : 'Eroare sincronizare favorit.'
        );
      });
    }
  };

  const handleToggleVisibility = async (item: DecryptedVaultItem) => {
    if (!dek) return;
    const nextVis: VaultVisibility =
      item.meta.visibility === 'mine' ? 'both' : 'mine';
    const nextMeta = {...item.meta, visibility: nextVis};
    await updateVaultItemMetadata(dek, nextMeta);
    setItems((prev) =>
      prev.map((it) =>
        it.meta.id === item.meta.id ? {...it, meta: nextMeta} : it
      )
    );
    if (viewingItem?.meta.id === item.meta.id) {
      setViewingItem({...viewingItem, meta: nextMeta});
    }

    if (isPaired && pairCode) {
      if (nextVis === 'both' && vaultSyncKey) {
        try {
          setCloudSyncBusy(true);
          const rec = await readDecryptedVaultRecord(dek, item.meta.id);
          if (rec) {
            await pushVaultItemToCloud(pairCode, vaultSyncKey, partnerSlot, {
              ...rec,
              meta: nextMeta,
            });
            const targetSlot: 0 | 1 = partnerSlot === 0 ? 1 : 0;
            void sendPartnerWebPush({
              pairCode,
              targetSlot,
              partnerSubscription: partnerPushSub,
              title: 'Noi Doi · Seif privat',
              body:
                nextMeta.kind === 'video'
                  ? 'Partenerul a partajat un videoclip în seiful comun.'
                  : 'Partenerul a partajat o fotografie în seiful comun.',
              tag: `vault-${Date.now()}`,
              url: '/?tab=maimult&sub=vault',
              notifType: 'partnerActivity',
            });
            setStatusMsg('Acum este partajat criptat E2EE și pe telefonul partenerului.');
          }
        } catch (err) {
          setCloudSyncNote(
            err instanceof Error ? err.message : 'Eroare la partajarea în cloud.'
          );
        } finally {
          setCloudSyncBusy(false);
        }
      } else if (nextVis === 'mine') {
        deleteSyncedVaultItem(pairCode, item.meta.id)
          .then(() => {
            setStatusMsg('Mutat în „Doar pentru mine” (șters din cloud, păstrat local).');
          })
          .catch(() => {});
      }
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    const target = items.find((it) => it.meta.id === itemId);
    await deleteVaultItem(itemId);
    setItems((prev) => prev.filter((it) => it.meta.id !== itemId));
    if (viewingItem?.meta.id === itemId) {
      closeViewer();
    }
    if (isPaired && pairCode && target?.meta.visibility === 'both') {
      deleteSyncedVaultItem(pairCode, itemId).catch(() => {});
    }
  };

  const handleManualVaultSync = async () => {
    if (!dek || !vaultSyncKey || !isPaired || !pairCode) return;
    setCloudSyncBusy(true);
    setCloudSyncNote('');
    try {
      const pushed = await syncLocalBothItemsToCloud(
        dek,
        vaultSyncKey,
        new Set(),
        true
      );
      setStatusMsg(
        pushed > 0
          ? `${pushed} ${pushed === 1 ? 'element sincronizat' : 'elemente sincronizate'} criptat E2EE cu partenerul.`
          : 'Seiful este deja complet sincronizat cu partenerul.'
      );
    } catch (err) {
      setCloudSyncNote(
        err instanceof Error ? err.message : 'Eroare la sincronizarea seifului.'
      );
    } finally {
      setCloudSyncBusy(false);
    }
  };

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newAlbumName.trim();
    if (!cleaned || albums.includes(cleaned)) return;
    const next = [...albums, cleaned];
    setAlbums(next);
    setUploadAlbum(cleaned);
    setNewAlbumName('');
    await saveVaultAlbums(next);
  };

  const handleWipeConfirm = async () => {
    if (wipeStep === 0) {
      setWipeStep(1);
      return;
    }
    if (wipeStep === 1) {
      setWipeStep(2);
      return;
    }
    await wipeEntireVaultDb();
    if (pairCode) {
      clearSyncedVaultIds(pairCode);
    }
    lockVault();
    setInitialized(false);
    setBiometricConfigured(false);
    setWipeStep(0);
    setStatusMsg('Tot conținutul seifului a fost șters ireversibil.');
  };

  const handleExportBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dek || !backupWarningConfirmed) return;
    setBackupBusy(true);
    setStatusMsg('');
    try {
      const archiveText = await exportEncryptedVaultBackup(dek, backupPassword);
      const blob = new Blob([archiveText], {type: 'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `noi-doi-seif-criptat-${new Date().toISOString().slice(0, 10)}.ndvault`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupPassword('');
      setBackupWarningConfirmed(false);
      setStatusMsg('Backup criptat exportat. Păstrează-l într-un loc sigur!');
    } catch (err: unknown) {
      setStatusMsg(
        err instanceof Error ? err.message : 'Eroare la exportul backup-ului.'
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportBackup = async (files: FileList | null) => {
    if (!files || !files[0] || !dek) return;
    if (!backupPassword) {
      setStatusMsg('Introdu mai întâi parola backup-ului în câmpul de mai sus.');
      return;
    }
    setBackupBusy(true);
    try {
      const text = await files[0].text();
      const count = await importEncryptedVaultBackup(dek, text, backupPassword);
      await hydrateItems(dek);
      setBackupPassword('');
      setStatusMsg(`Au fost importate și recriptate ${count} fișiere în seif.`);
    } catch (err: unknown) {
      setStatusMsg(
        err instanceof Error ? err.message : 'Eroare la importul backup-ului.'
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (visibilityFilter !== 'all' && it.meta.visibility !== visibilityFilter) {
        return false;
      }
      if (selectedAlbum !== 'all' && it.meta.album !== selectedAlbum) {
        return false;
      }
      if (onlyFavorites && !it.meta.favorite) return false;
      return true;
    });
  }, [items, visibilityFilter, selectedAlbum, onlyFavorites]);

  if (loadingInit) {
    return (
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-8 text-center text-xs text-rose-200/70">
        Se verifică starea seifului criptat local...
      </div>
    );
  }

  // =========================================================================
  // STATE 1: FIRST TIME SETUP (NOT INITIALIZED YET)
  // =========================================================================
  if (!initialized) {
    return (
      <div className="max-w-xl mx-auto space-y-5">
        <div className="rounded-3xl border border-amber-500/40 bg-gradient-to-br from-[#231407] to-[#12090D] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0" />
            <h2 className="font-display text-xl font-semibold text-white">
              Avertisment important înainte de activarea Seifului
            </h2>
          </div>

          <ul className="space-y-2.5 text-xs text-amber-100/85 leading-relaxed list-disc pl-5">
            <li>
              <strong>Fără recuperare dacă uiți PIN-ul:</strong> Tot conținutul este criptat local cu AES-256 (cheie derivată din PIN-ul seifului). Dacă pierzi PIN-ul, fișierele NU pot fi recuperate.
            </li>
            <li>
              <strong>Stocare strict pe acest telefon (IndexedDB):</strong> Nimic nu pleacă în cloud, spre server sau spre AI. Totuși, sistemul telefonului poate șterge datele browserului dacă rămâi fără spațiu sau ștergi datele site-ului — fă backup criptat periodic.
            </li>
            <li>
              <strong>Consimțământ adulți:</strong> Conținutul salvat aici aparține exclusiv celor doi parteneri adulți, cu acordul deplin al amândurora.
            </li>
          </ul>

          <label className="flex items-start gap-2.5 rounded-2xl border border-amber-500/25 bg-[#0A0608]/80 p-3 text-xs text-white cursor-pointer">
            <input
              type="checkbox"
              checked={warningAccepted}
              onChange={(e) => setWarningAccepted(e.target.checked)}
              className="accent-[#E11D48] w-4 h-4 mt-0.5 shrink-0"
            />
            <span>
              Am înțeles că PIN-ul nu poate fi recuperat, că fișierele rămân exclusiv pe acest dispozitiv și că trebuie să fac backup periodic.
            </span>
          </label>
        </div>

        <form
          onSubmit={handleSetupVault}
          className="rounded-3xl border border-white/10 bg-[#12090D] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#E11D48]" />
            <h3 className="font-display text-xl font-semibold text-white">
              Setează PIN-ul Seifului Privat
            </h3>
          </div>
          <p className="text-xs text-rose-200/70">
            Alege un PIN de 4–6 cifre <strong>diferit</strong> de PIN-ul general al aplicației.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-rose-200/75 mb-1">
                PIN nou seif (4–6 cifre)
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={setupPin}
                onChange={(e) => setSetupPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-4 text-center font-mono-nums text-lg tracking-widest text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-rose-200/75 mb-1">
                Confirmă PIN-ul seifului
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={setupPinConfirm}
                onChange={(e) =>
                  setSetupPinConfirm(e.target.value.replace(/\D/g, ''))
                }
                placeholder="••••"
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#0A0608] px-4 text-center font-mono-nums text-lg tracking-widest text-white"
              />
            </div>
          </div>

          {authError && (
            <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-xl p-3">
              {authError}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl bg-[#E11D48] text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Activează și criptează Seiful</span>
          </button>
        </form>
      </div>
    );
  }

  // =========================================================================
  // STATE 2: LOCKED SCREEN
  // =========================================================================
  if (!dek) {
    return (
      <div className="max-w-md mx-auto rounded-3xl border border-white/10 bg-[#12090D] p-6 space-y-5 text-center">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onTriggerDisguise}
            className="min-h-[38px] px-3 rounded-xl border border-white/10 bg-[#0A0608] text-xs text-rose-200/80 flex items-center gap-1.5"
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>Ascundere rapidă</span>
          </button>
        </div>

        <div className="w-14 h-14 rounded-2xl bg-[#240B15] border border-[#E11D48]/35 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7 text-[#E11D48]" />
        </div>

        <div>
          <h2 className="font-display text-2xl font-semibold text-white">
            Seif Privat Blocat
          </h2>
          <p className="text-xs text-rose-200/70 mt-1">
            Introdu PIN-ul dedicat al seifului (diferit de cel al aplicației). Seiful se blochează automat după 30s de inactivitate.
          </p>
        </div>

        <form onSubmit={handleUnlockPin} className="space-y-3">
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={unlockPin}
            onChange={(e) => {
              setAuthError('');
              setUnlockPin(e.target.value.replace(/\D/g, ''));
            }}
            placeholder="Introdu PIN-ul seifului"
            className="w-full min-h-[48px] rounded-2xl border border-white/15 bg-[#0A0608] px-4 text-center font-mono-nums text-lg tracking-widest text-white focus:outline-none focus:border-[#E11D48]"
          />

          {authError && (
            <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-xl p-2.5">
              {authError}
            </p>
          )}
          {statusMsg && (
            <p className="text-xs text-emerald-300">{statusMsg}</p>
          )}

          <button
            type="submit"
            disabled={unlockPin.length < 4}
            className="w-full min-h-[48px] rounded-2xl bg-[#E11D48] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Unlock className="w-4 h-4" />
            <span>Deblochează Seiful</span>
          </button>
        </form>

        {biometricConfigured && (
          <button
            type="button"
            onClick={handleUnlockBiometric}
            className="w-full min-h-[46px] rounded-2xl border border-[#D4AF37]/40 bg-[#1B0B11] text-[#FDE68A] text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Fingerprint className="w-4 h-4" />
            <span>Deblochează cu Amprentă / Face ID</span>
          </button>
        )}

        {/* Emergency Wipe option even if PIN forgotten */}
        <div className="pt-3 border-t border-white/10">
          {wipeStep === 0 ? (
            <button
              type="button"
              onClick={() => setWipeStep(1)}
              className="text-[11px] text-rose-200/55 underline underline-offset-4 hover:text-rose-200"
            >
              Ai uitat PIN-ul seifului? Șterge complet seiful
            </button>
          ) : (
            <div className="rounded-2xl border border-rose-500/35 bg-rose-950/30 p-3 space-y-2 text-xs">
              <p className="text-rose-100">
                {wipeStep === 1
                  ? 'Fără PIN, datele nu pot fi recuperate. Ștergi definitiv toate fișierele?'
                  : 'Confirmare finală: toate pozele și clipurile criptate vor fi șterse acum.'}
              </p>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={handleWipeConfirm}
                  className="min-h-[36px] px-3 rounded-xl bg-rose-600 text-white font-semibold"
                >
                  {wipeStep === 1 ? 'Da, continuă' : 'Confirm ștergerea'}
                </button>
                <button
                  type="button"
                  onClick={() => setWipeStep(0)}
                  className="min-h-[36px] px-3 rounded-xl bg-white/10 text-white"
                >
                  Anulează
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // STATE 3: UNLOCKED VAULT
  // =========================================================================
  return (
    <div
      className="space-y-5 select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Blur veil when window loses focus */}
      {privacyBlur && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl flex items-center justify-center p-6 text-center">
          <div className="space-y-2">
            <EyeOff className="w-8 h-8 text-[#E11D48] mx-auto" />
            <p className="text-sm font-semibold text-white">
              Conținut ascuns automat
            </p>
          </div>
        </div>
      )}

      {/* Top Bar: Auto-lock countdown, Biometric toggle, Disguise, Lock */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-2xl font-semibold text-white">
                Seif Privat Criptat
              </h2>
              <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-mono-nums text-emerald-300">
                Auto-blocare {inactivitySecondsLeft}s
              </span>
            </div>
            <p className="text-xs text-rose-200/70 mt-1">
              {isPaired
                ? 'Criptare AES-GCM locală + sincronizare E2EE în cuplu pentru „Pentru amândoi”. „Doar pentru mine” nu părăsește telefonul.'
                : 'Stocare locală AES-GCM în IndexedDB. Conectează sincronizarea din Setări pentru partajare E2EE între conturi.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isPaired && (
              <button
                type="button"
                disabled={cloudSyncBusy || !vaultSyncKey}
                onClick={handleManualVaultSync}
                className="min-h-[38px] px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-xs font-medium text-emerald-200 flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${cloudSyncBusy ? 'animate-spin' : ''}`}
                />
                <span>Sincronizează</span>
              </button>
            )}

            {isPaired && (
              <button
                type="button"
                onClick={() => setShowSyncKeyPanel((s) => !s)}
                className="min-h-[38px] px-3 rounded-xl border border-white/15 bg-white/5 text-xs text-rose-100 flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#FDE68A]" />
                <span>Cheie E2EE</span>
              </button>
            )}

            <button
              type="button"
              onClick={async () => {
                try {
                  if (biometricConfigured) {
                    await disableVaultBiometrics();
                    setBiometricConfigured(false);
                    setStatusMsg('Biometria pentru seif a fost dezactivată.');
                  } else {
                    await enableVaultBiometrics(dek);
                    setBiometricConfigured(true);
                    setStatusMsg('Deblocarea biometrică a fost activată pentru seif!');
                  }
                } catch (err: unknown) {
                  setStatusMsg(
                    err instanceof Error ? err.message : 'Eroare biometrie.'
                  );
                }
              }}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium flex items-center gap-1.5 ${
                biometricConfigured
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-white/15 bg-white/5 text-rose-100'
              }`}
            >
              <Fingerprint className="w-3.5 h-3.5" />
              <span>{biometricConfigured ? 'Biometrie ON' : 'Activează amprenta'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                lockVault();
                onTriggerDisguise();
              }}
              className="min-h-[38px] px-3 rounded-xl border border-white/15 bg-[#0A0608] text-xs text-rose-100 flex items-center gap-1.5"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Ascunde</span>
            </button>

            <button
              type="button"
              onClick={lockVault}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#E11D48] text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Blochează</span>
            </button>
          </div>
        </div>

        {/* Shared Vault E2EE Secret Passphrase drawer */}
        {isPaired && showSyncKeyPanel && (
          <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#0A0608] p-3.5 space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-amber-100/85">
              <Cloud className="w-4 h-4 text-[#FDE68A] shrink-0 mt-0.5" />
              <span>
                Implicit, fișierele „Pentru amândoi” sunt criptate E2EE cu o cheie derivată din codul vostru de asociere (<strong>{pairCode}</strong>). Opțional, puteți introduce aceeași frază secretă pe ambele telefoane pentru un strat suplimentar.
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="password"
                value={syncSecretInput}
                onChange={(e) => setSyncSecretInput(e.target.value)}
                placeholder="Frază secretă comună opțională..."
                className="flex-1 min-w-[200px] min-h-[40px] rounded-xl border border-white/15 bg-[#12090D] px-3 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  setLocalVaultSyncSecret(pairCode, syncSecretInput);
                  setActiveSyncSecret(syncSecretInput);
                  setShowSyncKeyPanel(false);
                  setStatusMsg(
                    syncSecretInput.trim()
                      ? 'Frază secretă comună salvată local pentru Seif.'
                      : 'S-a revenit la cheia derivată automat din codul camerei.'
                  );
                }}
                className="min-h-[40px] px-4 rounded-xl bg-[#D4AF37] text-[#070507] text-xs font-semibold"
              >
                Aplică cheia
              </button>
            </div>
          </div>
        )}

        {cloudSyncNote && (
          <div className="rounded-2xl border border-amber-500/35 bg-amber-950/30 px-3.5 py-2 text-xs text-amber-100">
            {cloudSyncNote}
          </div>
        )}

        {/* Anti-screenshot & storage honest notice */}
        <div className="rounded-2xl border border-white/10 bg-[#0A0608] px-3.5 py-2.5 text-[11px] text-rose-200/70 flex flex-wrap items-center justify-between gap-2">
          <span>
            {isPaired
              ? '„Pentru amândoi” se sincronizează criptat E2EE (max. 12 MB/fișier) între telefoanele asociate. „Doar pentru mine” rămâne strict pe acest telefon.'
              : 'Mod „Pentru amândoi” afișează pozele pe acest telefon și le pregătește pentru sincronizare imediat ce asociezi cele două conturi.'}
          </span>
          <button
            type="button"
            onClick={() => setShowThumbnails((s) => !s)}
            className="text-[#FDE68A] font-medium underline underline-offset-2"
          >
            {showThumbnails ? 'Ascunde previzualizările' : 'Arată previzualizările'}
          </button>
        </div>
      </div>

      {/* Add Photo/Video Card */}
      <div className="rounded-3xl border border-white/10 bg-[#12090D] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-white">
            Adaugă în seiful criptat
          </h3>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setShowBackupPanel((s) => !s)}
              className="min-h-[36px] px-3 rounded-xl border border-[#D4AF37]/35 bg-[#1B0B11] text-xs text-[#FDE68A] flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup criptat</span>
            </button>
            <button
              type="button"
              onClick={() => setWipeStep((prev) => (prev === 0 ? 1 : 0))}
              className="min-h-[36px] px-3 rounded-xl border border-rose-500/35 bg-rose-950/30 text-xs text-rose-200 flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Șterge tot</span>
            </button>
          </div>
        </div>

        {/* Double-confirm Wipe Panel */}
        {wipeStep > 0 && (
          <div className="rounded-2xl border border-rose-500/45 bg-rose-950/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-rose-100">
              <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
              <span>
                {wipeStep === 1
                  ? 'Pasul 1/2: Ești sigur că vrei să ștergi definitiv toate pozele și clipurile din seif?'
                  : 'Pasul 2/2: Confirmare finală — acțiunea este ireversibilă!'}
              </span>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={handleWipeConfirm}
                className="min-h-[38px] px-4 rounded-xl bg-rose-600 text-xs font-semibold text-white"
              >
                {wipeStep === 1 ? 'Da, mergi la confirmare' : 'ȘTERGE TOT ACUM'}
              </button>
              <button
                type="button"
                onClick={() => setWipeStep(0)}
                className="min-h-[38px] px-3 rounded-xl bg-white/10 text-xs text-white"
              >
                Renunță
              </button>
            </div>
          </div>
        )}

        {/* Optional Encrypted Backup Export / Import Panel */}
        {showBackupPanel && (
          <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#0A0608] p-4 space-y-3">
            <div className="flex items-start gap-2 text-xs text-amber-100/85">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Exportă o arhivă protejată cu parolă doar la cererea ta. Dacă o trimiți sau o salvezi pe alt suport, șterge fișierul după utilizare dacă împarți telefonul.
              </span>
            </div>

            <form onSubmit={handleExportBackup} className="space-y-3">
              <input
                type="password"
                value={backupPassword}
                onChange={(e) => setBackupPassword(e.target.value)}
                placeholder="Parolă puternică pentru fișierul de backup (min. 6 caractere)"
                className="w-full min-h-[42px] rounded-xl border border-white/15 bg-[#12090D] px-3 text-xs text-white"
              />
              <label className="flex items-center gap-2 text-xs text-rose-100 cursor-pointer">
                <input
                  type="checkbox"
                  checked={backupWarningConfirmed}
                  onChange={(e) => setBackupWarningConfirmed(e.target.checked)}
                  className="accent-[#E11D48] w-4 h-4"
                />
                <span>
                  Confirm că export acest backup criptat doar pe dispozitiv sigur.
                </span>
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={
                    backupBusy || !backupWarningConfirmed || backupPassword.length < 6
                  }
                  className="min-h-[40px] px-4 rounded-xl bg-[#D4AF37] disabled:opacity-45 text-black text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Exportă backup (.ndvault)</span>
                </button>

                <button
                  type="button"
                  disabled={backupBusy}
                  onClick={() => backupImportInputRef.current?.click()}
                  className="min-h-[40px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs text-white flex items-center gap-1.5"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Importă backup (.ndvault)</span>
                </button>
                <input
                  ref={backupImportInputRef}
                  type="file"
                  accept=".ndvault,application/json"
                  className="hidden"
                  onChange={(e) => {
                    handleImportBackup(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>
            </form>
          </div>
        )}

        {/* Import metadata fields */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={uploadTitle}
            onChange={(e) => setUploadTitle(e.target.value)}
            placeholder="Titlu opțional (ex: Seara de vineri)"
            className="min-h-[42px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white"
          />
          <select
            value={uploadAlbum}
            onChange={(e) => setUploadAlbum(e.target.value)}
            className="min-h-[42px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white"
          >
            {albums.map((alb) => (
              <option key={alb} value={alb}>
                Album: {alb}
              </option>
            ))}
          </select>
          <select
            value={uploadVisibility}
            onChange={(e) =>
              setUploadVisibility(e.target.value as VaultVisibility)
            }
            className="min-h-[42px] rounded-xl border border-white/15 bg-[#0A0608] px-3 text-xs text-white"
          >
            <option value="both">
              {isPaired
                ? 'Mod: Pentru amândoi (sincronizat E2EE)'
                : 'Mod: Pentru amândoi (pregătit de sincronizare)'}
            </option>
            <option value="mine">Mod: Vizibil doar pentru mine (strict local)</option>
          </select>
        </div>

        {/* Upload buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            disabled={uploading}
            onClick={() => galleryInputRef.current?.click()}
            className="min-h-[46px] px-4 rounded-2xl bg-[#E11D48] disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Se criptează...' : 'Din galerie (Poze / Video)'}</span>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => cameraPhotoInputRef.current?.click()}
            className="min-h-[46px] px-4 rounded-2xl border border-[#D4AF37]/40 bg-[#1B0B11] text-[#FDE68A] text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Camera className="w-4 h-4" />
            <span>Fă o poză acum</span>
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => cameraVideoInputRef.current?.click()}
            className="min-h-[46px] px-4 rounded-2xl border border-white/15 bg-[#0A0608] text-rose-100 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Film className="w-4 h-4" />
            <span>Filmează acum</span>
          </button>

          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={cameraPhotoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={cameraVideoInputRef}
            type="file"
            accept="video/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        {/* Honest reminder after gallery import */}
        {galleryDeleteNotice && (
          <div className="rounded-2xl border border-amber-500/35 bg-amber-950/30 p-3 flex items-start justify-between gap-3 text-xs text-amber-100">
            <span>
              <strong>Notă importantă:</strong> Din motive de securitate ale sistemului Android/iOS, aplicațiile web nu pot șterge automat fișierele originale din Galeria telefonului. După import, șterge manual originalul din Galerie dacă dorești să rămână exclusiv aici.
            </span>
            <button
              type="button"
              onClick={() => setGalleryDeleteNotice(false)}
              className="text-amber-300 shrink-0"
              aria-label="Închide notificarea"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {statusMsg && (
          <p className="text-xs text-emerald-300">{statusMsg}</p>
        )}

        {/* New album quick add */}
        <form onSubmit={handleCreateAlbum} className="flex gap-2 pt-1">
          <input
            type="text"
            value={newAlbumName}
            onChange={(e) => setNewAlbumName(e.target.value)}
            placeholder="Album nou..."
            className="flex-1 min-h-[38px] rounded-xl border border-white/10 bg-[#0A0608] px-3 text-xs text-white"
          />
          <button
            type="submit"
            disabled={!newAlbumName.trim()}
            className="min-h-[38px] px-3 rounded-xl border border-white/15 bg-white/5 text-xs text-rose-100 flex items-center gap-1 disabled:opacity-45"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Creează album</span>
          </button>
        </form>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              {id: 'all', label: `Toate (${items.length})`},
              {id: 'mine', label: 'Doar pentru mine'},
              {id: 'both', label: 'Pentru amândoi'},
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setVisibilityFilter(f.id)}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-medium transition-colors ${
                visibilityFilter === f.id
                  ? 'bg-[#E11D48] text-white'
                  : 'bg-[#12090D] border border-white/10 text-rose-200/75'
              }`}
            >
              {f.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setOnlyFavorites((s) => !s)}
            className={`min-h-[36px] px-3 rounded-xl border text-xs font-medium flex items-center gap-1 ${
              onlyFavorites
                ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#FDE68A]'
                : 'border-white/10 bg-[#12090D] text-rose-200/75'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Favorite</span>
          </button>
        </div>

        <select
          value={selectedAlbum}
          onChange={(e) => setSelectedAlbum(e.target.value)}
          className="min-h-[36px] rounded-xl border border-white/10 bg-[#12090D] px-3 text-xs text-white"
        >
          <option value="all">Toate albumele</option>
          {albums.map((alb) => (
            <option key={alb} value={alb}>
              {alb}
            </option>
          ))}
        </select>
      </div>

      {/* Encrypted Media Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-[#12090D] p-8 text-center space-y-2">
          <ImageIcon className="w-8 h-8 text-rose-300/50 mx-auto" />
          <p className="text-sm font-medium text-white">
            Seiful este gol pentru filtrul curent
          </p>
          <p className="text-xs text-rose-200/65">
            Adaugă poze sau clipuri mai sus. Toate previzualizările și fișierele sunt criptate AES-256 local.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filteredItems.map((item) => (
            <div
              key={item.meta.id}
              className="rounded-2xl border border-white/10 bg-[#12090D] overflow-hidden flex flex-col justify-between"
            >
              <button
                type="button"
                onClick={() => handleOpenViewer(item)}
                className="relative aspect-square w-full bg-[#0A0608] flex items-center justify-center overflow-hidden group"
              >
                {showThumbnails && item.thumbUrl ? (
                  <img
                    src={item.thumbUrl}
                    alt={item.meta.title}
                    draggable={false}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-rose-200/60 p-3 text-center">
                    {item.meta.kind === 'video' ? (
                      <Film className="w-7 h-7 text-[#D4AF37]" />
                    ) : (
                      <Lock className="w-7 h-7 text-[#E11D48]" />
                    )}
                    <span className="text-[11px]">
                      {showThumbnails ? 'Video criptat' : 'Previzualizare ascunsă'}
                    </span>
                  </div>
                )}

                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-[10px] text-white flex items-center gap-1">
                  {item.meta.visibility === 'both' ? (
                    <>
                      <Users className="w-3 h-3 text-emerald-300" />
                      <span>Amândoi</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3 text-amber-300" />
                      <span>Doar eu</span>
                    </>
                  )}
                </span>

                {item.meta.kind === 'video' && (
                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-black/75 text-[10px] text-[#FDE68A]">
                    VIDEO
                  </span>
                )}
              </button>

              <div className="p-2.5 space-y-1.5">
                <div className="flex items-start justify-between gap-1">
                  <p className="text-xs font-medium text-white truncate">
                    {item.meta.title}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleToggleFavorite(item)}
                    className={`shrink-0 ${
                      item.meta.favorite ? 'text-[#E11D48]' : 'text-rose-200/40'
                    }`}
                    aria-label="Favorit"
                  >
                    <Heart
                      className="w-4 h-4"
                      fill={item.meta.favorite ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
                <div className="flex items-center justify-between text-[10px] text-rose-200/60">
                  <span className="truncate">{item.meta.album}</span>
                  <span className="font-mono-nums shrink-0">
                    {new Date(item.meta.date).toLocaleDateString('ro-RO')}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen Viewer Modal */}
      {viewingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6 select-none"
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-white">
                {viewingItem.meta.title}
              </h4>
              <p className="text-[11px] text-rose-200/65">
                {viewingItem.meta.album} ·{' '}
                {viewingItem.meta.visibility === 'both'
                  ? 'Pentru amândoi (fără export direct)'
                  : 'Doar pentru mine'}
              </p>
            </div>
            <button
              type="button"
              onClick={closeViewer}
              className="min-h-[42px] min-w-[42px] rounded-xl bg-white/10 text-white flex items-center justify-center"
              aria-label="Închide"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center my-4 overflow-hidden">
            {loadingMedia ? (
              <p className="text-xs text-rose-200/70">Se decriptează local...</p>
            ) : viewingMediaUrl ? (
              viewingItem.meta.kind === 'video' ? (
                <video
                  src={viewingMediaUrl}
                  controls
                  controlsList="nodownload"
                  playsInline
                  className="max-h-[75vh] max-w-full rounded-2xl"
                />
              ) : (
                <img
                  src={viewingMediaUrl}
                  alt={viewingItem.meta.title}
                  draggable={false}
                  className="max-h-[75vh] max-w-full object-contain rounded-2xl"
                />
              )
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => handleToggleFavorite(viewingItem)}
              className="min-h-[42px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs text-white flex items-center gap-1.5"
            >
              <Heart
                className={`w-4 h-4 ${viewingItem.meta.favorite ? 'text-[#E11D48]' : ''}`}
                fill={viewingItem.meta.favorite ? 'currentColor' : 'none'}
              />
              <span>{viewingItem.meta.favorite ? 'Favorit' : 'Adaugă la favorite'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleToggleVisibility(viewingItem)}
              className="min-h-[42px] px-4 rounded-xl border border-white/15 bg-white/5 text-xs text-white flex items-center gap-1.5"
            >
              <Users className="w-4 h-4 text-[#D4AF37]" />
              <span>
                Comută în „
                {viewingItem.meta.visibility === 'mine'
                  ? 'Pentru amândoi'
                  : 'Doar pentru mine'}
                ”
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleDeleteItem(viewingItem.meta.id)}
              className="min-h-[42px] px-4 rounded-xl bg-rose-700/80 text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>Șterge din seif</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
