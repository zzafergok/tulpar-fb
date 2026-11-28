# TULPAR-FB

**TULPAR-FB (Frontend + Backend)**; TULPAR şablon ailesinin **PostgreSQL** kullanan Node.js, Rust, Go veya Python tabanlı herhangi bir REST API backend ile sorunsuz çalışması için tasarlanmış Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Zustand, TanStack React Query ve Radix UI tabanlı kurumsal web uygulaması altyapısı ve şablonudur.

- **Teknoloji Bağımsız Backend Uyumu (`BACKEND_API_URL`):** `.env.local` içinde `BACKEND_API_URL` tanımlandığında Next.js BFF (`/api/auth/*`) rotaları kimlik doğrulama ve kullanıcı isteklerini doğrudan harici REST backend'e yönlendirir; hem düz (`{ token, user }`) hem zarflı (`{ data: { user, accessToken } }`) yanıtları otomatik normalize eder.
- **Bağımsız Demo Modu:** `BACKEND_API_URL` tanımlı değilse `ALLOW_DEMO_AUTH=true` ile yerel geliştirme ortamında tek başına da çalışır.

Public sayfalar (Landing, Login), korumalı kullanıcı alanları (Home, Workspace, Settings) ve yönetim panelleri (Admin Login, Overview, Users, Settings) için hazır uygulama kabukları (Shells), güvenlik katmanı, BFF proxy, API interceptor mimarisi, form altyapısı ve durum yönetimi sunar.

---

## 📚 İçindekiler

- [TULPAR-FB](#tulpar-fb)
  - [📚 İçindekiler](#-i̇çindekiler)
  - [🚀 Öne Çıkan Özellikler ve Mimari](#-öne-çıkan-özellikler-ve-mimari)
  - [🛠️ Teknoloji Yığını](#️-teknoloji-yığını)
  - [📁 Proje Dizin Yapısı](#-proje-dizin-yapısı)
  - [🎓 Eğitici Mimari Rehber](#-eğitici-mimari-rehber)
    - [1. API Client ve Interceptor Kullanımı](#1-api-client-ve-interceptor-kullanımı)
    - [2. Servis ve Önbellekleme Katmanı (`CACHE_STRATEGIES`)](#2-servis-ve-önbellekleme-katmanı-cache_strategies)
    - [3. Zustand ve React Query Auth Hook'ları](#3-zustand-ve-react-query-auth-hookları)
    - [4. Güvenlik ve Oturum Yapılandırması](#4-güvenlik-ve-oturum-yapılandırması)
  - [⚙️ Ortam Değişkenleri (`.env.local`)](#️-ortam-değişkenleri-envlocal)
  - [⚡ Kurulum ve Komutlar](#-kurulum-ve-komutlar)
    - [1. Kurulum](#1-kurulum)
    - [2. Kullanılabilir Komutlar](#2-kullanılabilir-komutlar)
  - [📄 Lisans](#-lisans)

---

## 🚀 Öne Çıkan Özellikler ve Mimari

- **Next.js 16 App Router & Native Proxy (`src/proxy.ts`):**
  - Rota koruması (Route Guard), locale yönlendirmesi, nonce tabanlı CSP ve HTTP güvenlik başlıkları (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`).
- **BFF Proxy & Güvenlik Katmanı:**
  - `HttpOnly`, `Secure` (prod), `SameSite=lax` çerezler ([session.ts](src/lib/auth/session.ts)), JWT imzalama/doğrulama ([jwt.ts](src/lib/auth/jwt.ts)), `backend-proxy.ts` ve Next.js Route Handler'ları (`/api/auth/login`, `/api/auth/register`, `/api/auth/logout`, `/api/auth/me`).
- **İstemci Durum Yönetimi & Tip Güvenli API Client:**
  - `useAuthStore` (`tulpar-auth-storage`) ve `apiClient` ([client.ts](src/lib/api/client/client.ts)) üzerinden Bearer token enjeksiyonu, `401` otomatik oturum temizliği ve `ApiEnvelope` çözümleme.
- **TanStack React Query & `CACHE_STRATEGIES`:**
  - `QueryProvider` içinde `staleTime: 0`; servis bazlı TTL yönetimi [example-service.ts](src/services/example-service.ts) içindedir.
- **Arayüz, Form ve i18n:**
  - Brutalist tema paleti, 60+ atomik `@/components/core/*` bileşeni, RHF + Zod `@/components/forms/*` alanları, Türkçe (TR) ve İngilizce (EN) i18n.

---

## 🛠️ Teknoloji Yığını

- **Framework:** Next.js 16 (App Router), React 19, TypeScript (strict)
- **State & Data:** Zustand v5, TanStack React Query v5
- **Stil & UI:** Tailwind CSS, `next-themes`, Framer Motion, `@base-ui/react`, Radix UI, `@tanstack/react-table`, Recharts, Lucide Icons
- **Form & Validasyon:** React Hook Form, `@hookform/resolvers`, Zod
- **Test & Kalite:** Vitest, Testing Library, ESLint 9, Prettier

---

## 📁 Proje Dizin Yapısı

```text
src/
├── app/                      # App Router sayfaları & BFF API uçları
│   ├── (public)/             # Landing ve Login (/, /login)
│   ├── (auth)/               # Korumalı kullanıcı sayfaları (/home, /workspace, /settings)
│   ├── (admin)/admin/        # Yönetim paneli (/admin/login ve (shell)/ altı)
│   └── api/auth/             # login, register, logout, me route handler'ları
├── features/routes/          # Ekran modülleri (_shared/layouts, public, auth, admin)
├── components/
│   ├── core/                 # Atomik UI bileşenleri (button, card, badge, dialog vb.)
│   ├── forms/                # RHF + Zod form alanları (form, text-field, select vb.)
│   ├── layout/               # ApplicationShell, AppShellLayout, AdminAppShellLayout, LanguageSwitcher, ThemeToggle, LogoutButton, page-header
│   ├── providers/            # ClientLocaleProvider, LocaleHtmlSync, QueryProvider, ThemeProvider
│   └── shared/               # EnterpriseErrorBoundary, StandardCard vb.
├── stores/                   # use-auth-store.ts
├── lib/
│   ├── api/                  # apiClient (client/), backend-proxy.ts, response/, server/ (withApiRoute)
│   ├── auth/                 # jwt.ts, session.ts, admin-auth.ts, demo-credentials.ts, auth-schema.ts, request-user.ts
│   ├── i18n/                 # Sunucu ve istek locale yardımcıları
│   ├── metadata/             # SEO, OG ve site-metadata/routes.ts
│   ├── pagination/           # Sunucu tarafı sayfalama yardımcıları
│   ├── rate-limit/           # Hız sınırlama politikaları ve store
│   ├── security/             # csp.ts (nonce tabanlı CSP)
│   └── utils/                # classnames, menu-styles, number-format
├── services/                 # auth-service.ts, example-service.ts
├── hooks/                    # use-api-query.ts, use-auth-hooks.ts, use-i18n.ts, use-mobile.ts, use-mounted.ts
└── proxy.ts                  # Route Guard ve güvenlik başlıkları
```

---

## 🎓 Eğitici Mimari Rehber

### 1. API Client ve Interceptor Kullanımı

```typescript
import { apiClient } from '@/lib/api';

const me = await apiClient.get<{ user: AuthUser }>('/api/auth/me');

const response = await apiClient.post<LoginResponse>('/api/auth/login', {
  email: 'pilot@tulpar.space',
  password: 'securePassword123',
});
```

### 2. Servis ve Önbellekleme Katmanı (`CACHE_STRATEGIES`)

```typescript
import { useApiQuery } from '@/hooks/use-api-query';

export const CACHE_STRATEGIES = {
  REALTIME: { staleTime: 0, gcTime: 0 },
  SHORT: { staleTime: 1000 * 30, gcTime: 1000 * 60 * 5 },
  MEDIUM: { staleTime: 1000 * 60 * 5, gcTime: 1000 * 60 * 15 },
  LONG: { staleTime: 1000 * 60 * 60, gcTime: 1000 * 60 * 60 * 24 },
} as const;
```

### 3. Zustand ve React Query Auth Hook'ları

Projede ham `<button>` yerine daima `@/components/core/button` bileşeni kullanılır:

```typescript
'use client';

import { Button } from '@/components/core/button';
import { useCurrentUserQuery, useLoginMutation, useLogoutMutation } from '@/hooks/use-auth-hooks';

export function LoginFormComponent() {
  const loginMutation = useLoginMutation();
  const logoutMutation = useLogoutMutation();
  const { data: userData } = useCurrentUserQuery();

  const handleLogin = async () => {
    await loginMutation.mutateAsync({
      email: 'admin@tulpar.space',
      password: 'securePassword123',
      isAdmin: true,
    });
  };

  return (
    <div className="flex gap-2">
      <Button onClick={handleLogin} disabled={loginMutation.isPending}>
        {userData ? 'Yenile' : 'Giriş Yap'}
      </Button>
      <Button variant="outline" onClick={() => logoutMutation.mutate()}>
        Çıkış Yap
      </Button>
    </div>
  );
}
```

### 4. Güvenlik ve Oturum Yapılandırması

`src/proxy.ts`, korumalı `/home` ve `/admin` rotalarını kontrol eder ve her yanıta CSP + güvenlik başlıkları ekler (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`).

---

## ⚙️ Ortam Değişkenleri (`.env.local`)

| Değişken                                                           | Açıklama                                                    | Varsayılan                  |
| :----------------------------------------------------------------- | :---------------------------------------------------------- | :-------------------------- |
| `NEXT_PUBLIC_SITE_URL` / `SITE_URL`                                | Uygulama temel URL'si                                       | `http://localhost:3000`     |
| `NEXT_PUBLIC_API_URL`                                              | İstemci API adresi                                          | `http://localhost:3000/api` |
| `BACKEND_API_URL`                                                  | Harici REST API adresi (ör. `http://localhost:3001/api/v1`) | boş (demo modu)             |
| `BACKEND_LOGIN_PATH` / `REGISTER_PATH` / `ME_PATH` / `LOGOUT_PATH` | BFF proxy hedef endpoint yolları                            | `/auth/*`                   |
| `JWT_SECRET` / `CRON_SECRET`                                       | Sunucu imzalama ve cron anahtarları                         | zorunlu (prod)              |
| `ALLOW_DEMO_AUTH`                                                  | Demo giriş endpoint izni (prod'da `false`)                  | `true`                      |

---

## ⚡ Kurulum ve Komutlar

### 1. Kurulum

```bash
cp .env.example .env.local
npm install
npm run dev
```

Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışır.

### 2. Kullanılabilir Komutlar

```bash
npm run dev             # Geliştirme sunucusu
npm run build           # Production build
npm run start           # Derlenmiş sunucuyu başlatır
npm run type-check      # tsc --noEmit
npm run lint            # ESLint denetimi
npm run format          # Prettier ile formatlar
npm run format:check    # Prettier kontrolü
npm run metadata:check  # Rota metadata kontrolü
npm test                # Vitest testleri
npm run test:watch      # Watch modunda Vitest
```

---

## 🚀 CLI Kullanımı ve Sürümleme (Roadmap)

Bu şablon doğrudan klonlanabileceği gibi **`create-tulpar` CLI** üzerinden tekli proje veya full-stack kombinasyon (Backend + Web + Mobil) olarak da başlatılabilir:

```bash
npx create-tulpar my-app --template tulpar-fb
```

- **Mevcut Durum:** CLI şu aşamada doğrudan `main` dalının en güncel halini çeker.
- **Planlanan Geliştirme (Tag Bazlı Sürümleme):** İleriki geliştirme aşamasında tüm `tulpar-*` repolarında Git tag/release bazlı sürümleme (`v1.0.0` vb.) devreye alınacak; CLI üzerinden belirli bir sürüm etiketine sabitleme desteği eklenecektir.

---

## 📄 Lisans

Bu proje [MIT Lisansı](LICENSE) altında lisanslanmıştır.
