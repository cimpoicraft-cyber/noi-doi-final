# Configurare Firebase Cloud Functions & FCM pentru „Noi Doi”

Aplicația funcționează **deja imediat** cu sistemul integrat Web Push (`web-push` + VAPID pe serverul `server.ts`), care trimite notificări reale către telefon chiar și când aplicația este închisă și rulează programările (ore liniștite, provocarea zilei, calendar, check-in, momente speciale).

Dacă dorești să muți trimiterea și joburile programate direct în **Firebase Cloud Functions + Firebase Cloud Messaging (FCM)** (opțional, independent de serverul Node/Cloud Run), urmează pașii de mai jos:

## 1. Activare plan Blaze și FCM în Firebase Console
1. Intră în [Firebase Console](https://console.firebase.google.com/) pe proiectul **`exalted-xenops-w4dh4`**.
2. Activează planul **Blaze (Pay-as-you-go)** (este necesar de Google pentru Cloud Functions + Cloud Scheduler; are nivel gratuit generos).
3. Mergi la **Project Settings → Cloud Messaging → Web configuration** și apasă **Generate key pair** (aceasta este cheia publică VAPID FCM).

## 2. Variabile de mediu (fără chei secrete în codul frontend)
- În AI Studio Secrets / `.env` pe server poți seta opțional:
  - `VAPID_PUBLIC_KEY` (cheia publică generată cu `npx web-push generate-vapid-keys`)
  - `VAPID_PRIVATE_KEY` (cheia privată aferentă — niciodată în frontend!)
  - `VAPID_SUBJECT` (ex: `mailto:contact@domeniul-tau.ro`)
- Notă: dacă lași aceste 3 câmpuri goale, serverul derivă automat o pereche VAPID stabilă din `GEMINI_API_KEY`.
- Dacă folosești FCM Client SDK (`getToken`), adaugă în `.env`:
  - `VITE_FIREBASE_VAPID_KEY="cheia_ta_publica_FCM"`

## 3. Instalare și publicare Cloud Functions
Rulează local (cu Node.js 20+ și `firebase-tools` instalat):

```bash
npm install -g firebase-tools
firebase login
cd firebase-functions
npm install
npm run build
firebase deploy --only functions --project exalted-xenops-w4dh4
```

## 4. Limitări pe iPhone / iOS
- Pe iPhone/iPad (iOS 16.4+), Apple blochează notificările push din browserul Safari obișnuit.
- Utilizatorul **trebuie** să apese în Safari pe **Share (↑) → Adaugă pe ecranul principal (Add to Home Screen)**, apoi să deschidă aplicația din iconița nouă de pe ecran și să activeze notificările de acolo.
