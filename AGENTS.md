# AGENTS.md — TULPAR-FB Mühendislik, Mimari ve Çalışma Kuralları

Bu kurallar, **TULPAR-FB (Frontend + Backend)** ve TULPAR-FB'ten türetilen PostgreSQL tabanlı harici REST backend (Node.js, Rust, Go, Python) projelerinde istisnasız uygulanır. Mimari, güvenlik, API sözleşmeleri, BFF proxy, UI/UX, i18n, TypeScript, dosya modülerliği ve production checklist standartları oluşturulan veya değiştirilen tüm kodlar için zorunludur.

**Temel İlke:** **Güvenlik > Veri Bütünlüğü > Doğruluk > Performans & CWV > Modülerlik > Estetik**.

---

## 1. Görev Planlama, `tasks/todo.md` ve `tasks/lessons.md`

- Üç veya daha fazla adım içeren ya da mimari karar gerektiren her görevde uygulamaya başlamadan önce plan yapın (kapsam, varsayımlar, riskler, doğrulama adımları).
- Planı `tasks/todo.md` dosyasına işaretlenebilir maddeler halinde yazın ve ilerledikçe güncelleyin.
- **`tasks/todo.md` Tek Görev Odaklılığı:** `tasks/todo.md` her yeni kullanıcı isteğinde yalnızca o anki görevin maddelerini barındırmalıdır; yeni göreve başlarken önceki tamamlanmış maddeler temizlenmelidir. Görev sonunda yapılan değişiklikler ve doğrulama sonuçlarını içeren kısa bir inceleme özeti bırakılır.
- **Kalıcı Öğrenimler (`tasks/lessons.md`):** Oturum başında `tasks/lessons.md` gözden geçirilir. Mimari kararlar, hata çözümleri ve kullanıcı geri bildirimlerinden çıkarılan kalıcı kurallar `tasks/todo.md` yerine `tasks/lessons.md`'ye eklenir.
- Bir adım başarısız olursa hata ve logları inceleyip kök nedeni giderin; körü körüne devam etmeyin.

---

## 2. Proje Dizin Haritası, İsimlendirme ve Modülerlik

```text
src/
├── app/                      # Yalnızca App Router dosyaları (page, layout, loading, error, not-found, route.ts)
│   ├── (public)/             # Herkese açık sayfalar (/, /login)
│   ├── (auth)/               # Korumalı kullanıcı sayfaları (/home, /workspace, /settings)
│   ├── (admin)/admin/        # Yönetim paneli (/admin/login ve (shell)/ altında /admin, /admin/users, /admin/settings)
│   └── api/                  # BFF REST Route Handlers (/api/auth/{login,register,logout,me})
├── components/
│   ├── core/                 # 60+ atomik temel UI bileşeni (button, input, table, card, link, drawer vb.)
│   ├── forms/                # RHF + Zod destekli form alanları (Form, TextField, SelectField, SubmitButton vb.)
│   ├── layout/               # Kabuk düzenleri (ApplicationShell, AppShellLayout, AdminAppShellLayout, ThemeToggle, LanguageSwitcher, LogoutButton, page-header)
│   ├── providers/            # React context provider'ları (ClientLocaleProvider, LocaleHtmlSync, QueryProvider, ThemeProvider)
│   └── shared/               # Birden fazla özellikte kullanılan bileşik yapılar (EnterpriseErrorBoundary, StandardCard vb.)
├── constants/                # Sabitler ve domain veri setleri
├── features/
│   └── routes/               # Ekran modülleri (_shared/layouts, public/, auth/, admin/) + modül i18n/types dosyaları
├── hooks/                    # Custom React hook'ları (useApiQuery, useApiMutation, useAuthHooks, useI18n, useMobile, useMounted)
├── i18n/                     # Locale yönlendirme ve desteklenen diller (routing.ts)
├── lib/
│   ├── api/                  # apiClient (client/), backend-proxy.ts (BFF), ApiEnvelope (response/), withApiRoute (server/)
│   ├── auth/                 # JWT, HttpOnly cookie session, admin-auth, request-user, auth-schema, demo-credentials
│   ├── i18n/                 # Sunucu ve istek locale yardımcıları
│   ├── metadata/             # SEO, OG, site-metadata ve createStaticMetadata/createDynamicMetadata
│   ├── pagination/           # Sunucu tarafı sayfalama ve sıralama yardımcıları
│   ├── rate-limit/           # Hız sınırlama politikaları ve store
│   ├── security/             # İstek başına nonce tabanlı CSP (csp.ts)
│   └── utils/                # Saf yardımcılar (classnames, menu-styles, number-format vb.)
├── services/                 # API servis nesneleri ve CACHE_STRATEGIES
├── stores/                   # Zustand durum depoları (use-auth-store.ts)
├── types/                    # Ortak TypeScript tip ve arayüz tanımları
└── proxy.ts                  # Next.js 16 route guard, locale header ve güvenlik başlıkları
```

### Değişmez Modülerlik Kuralları

- **250 Satır Sınırı:** `src/`, `tests/` ve `scripts/` altındaki hiçbir kaynak dosya (bileşen, hook, yardımcı, şema, CSS ve tip dosyaları dahil) **250 satırı geçmemelidir**.
- **Klasör ve İndeksleme Yapısı:** Modülerleştirilen her dosya, **ana dosya adında kebab-case bir klasör** açılarak içine yerleştirilmeli ve klasör kökündeki `index.ts` üzerinden dışa aktarılmalıdır.
- **Mantıksal Ayrıştırma:** Bölme işlemi `types.ts`, `constants.ts`, `use-*.ts`, `*-utils.ts` ve odaklı alt bileşenler (`sub-components`) biçiminde sorumluluklara göre yapılır.
- **İsimlendirme Standartları:** Klasörler ve atomik UI/form dosyaları `kebab-case` (`text-field.tsx`, `date-picker`) olmalıdır. Çift uzantılı dosya adları (`.type.ts`, `.constants.ts`) kullanılmaz; düz `types.ts`, `constants.ts` kullanılır.
- **`src/app` Sınırı:** `src/app/` altında yalnızca Next.js App Router dosyaları bulunur; hiçbir ekran bileşeni veya form `src/app/` içinde tanımlanmaz, `src/features/routes/` altında tutulur.

---

## 3. Alt-Ajan Kullanımı ve Tamamlama Ölçütü

- Bağımsız araştırma ve paralel analizler için alt-ajanları kullanarak ana bağlamı sade tutun; küçük veya sıkı bağımlı işlerde gereksiz delegasyondan kaçının.
- Çalıştığı kanıtlanmadan (tip kontrolü, lint, format, metadata kontrolü, test, build) hiçbir görevi tamamlandı olarak işaretlemeyin.

---

## 4. Tasarım, Core Bileşenler, A11y ve React 19 Kuralları

- **Mevcut Tasarım Dili:** Yeni renk, tipografi, boşluk veya etkileşim yalnızca mevcut tema tokenları (`src/app/palette.css`, `src/app/globals.css`, `tailwind.config.mjs`) ile uyumluysa eklenebilir. Bileşenlerde ham hex renk yerine semantik CSS değişkenleri kullanılır.
- **Core Bileşen Zorunluluğu (HTML / Primitive Yasak):** Ham HTML öğeleri ve `next/link` (`<button>`, `<input>`, `<textarea>`, `<select>`, `<label>`, `<table>`, `<tr>`, `<td>`, `<hr>`, `next/link` vb.) doğrudan yazılmaz; karşılık gelen `@/components/core/*` bileşenleri (`button`, `input`, `textarea`, `select`, `label`, `table`, `card`, `badge`, `separator`, `link` vb.) kullanılır.
- **Tablo Semantiği:** Veri listelerinde `div` grid simülasyonları yerine `@/components/core/table` (`Table`, `TableHeader`, `TableBody`, `TableRow`, `TableCell`, `TableHead`) kullanılır.
- **Alias Zorunluluğu:** Göreceli derin yollar (`../../`) yerine daima `@/` alias'ı (`@/components/core/...`, `@/features/...`, `@/lib/...`) kullanılır.
- **React 19 Uyumu:** `react-hooks/set-state-in-effect` ve `rules-of-hooks` kuralları ihlal edilmez; `useEffect` içinde senkron `setState` ve render prop içinde hook çağrısı yapılmaz.
- **Erişilebilirlik (A11y):** Semantik landmarklar (`<main>`, `<nav>`, `<header>`, `<footer>`), mantıksal başlık hiyerarşisi (`h1`–`h6`), görünür `focus-visible` halkası, `prefers-reduced-motion` desteği, modal/drawer'larda odak hapsetme (focus trap), mobilde minimum `44x44px` dokunma hedefi ve `≥16px` input fontu sağlanır.
- **Font, Medya & Sayı Biçimlendirme:** Harici CSS `@import url(...)` yasaktır; `next/font/google` ve `next/image` (`sizes`, `priority`, `alt`) kullanılır. Para birimi, yüzde, süre ve sayı biçimlendirmelerinde `src/lib/utils/number-format/` (`Intl.NumberFormat`) kullanılır.

---

## 5. Formlar ve Doğrulama

- Tüm form alanları `@/components/forms` altındaki standart bileşenlerle (`Form`, `TextField`, `SelectField`, `DateField`, `AmountField`, `FileField`, `SwitchField`, `SubmitButton` vb.) kurulur; eksik alan bileşeni varsa bu dizinde oluşturulur.
- Tüm formlarda `react-hook-form` + `zod` + `@hookform/resolvers/zod` kullanılır.
- İstemci doğrulaması tek başına yeterli değildir: API Route Handler'lar da aynı kuralları sunucu tarafında `withApiRoute({ bodySchema })` ile doğrulamalıdır.

---

## 6. TypeScript Standartları

- Açık, dar ve yeniden kullanılabilir tipler tanımlayın; API istekleri, yanıtları, bileşen props'ları ve form verileri tipli olmalıdır.
- `any` kullanımı kesinlikle yasaktır. Bilinmeyen dış veriler (API gövdeleri, backend yanıtları, JSON) `unknown` ile karşılanıp Zod (`safeParse`) veya type guard ile daraltılır.
- `@ts-ignore`, `@ts-nocheck` ve gereksiz `as` type assertion kullanılmaz.

---

## 7. API Sözleşmesi, BFF Proxy ve İstemci Mimarisi

- **Sunucu Route Handler (`withApiRoute`):** Tüm API endpoint'leri `src/lib/api/server/route-handler.ts` içindeki `withApiRoute` wrapper'ını kullanmalıdır (`requireAuth`, `requireAdmin`, `rateLimitPolicy`, `bodySchema`, `x-request-id`).
- **Standart Yanıt Zarfı (`ApiEnvelope`):** Route handler'lar `src/lib/api/response/` içindeki `apiSuccess`, `apiError` ve `apiRateLimited` yardımcılarını kullanır:
  - Başarı: `{ ok: true, data, meta: { requestId } }` (`Cache-Control: no-store`, `X-Request-Id`)
  - Hata: `{ ok: false, error: { code, message, retryable, retryAfterSeconds? }, meta: { requestId } }`
- **Harici Backend Proxy (`backend-proxy.ts`):** `BACKEND_API_URL` tanımlı olduğunda `/api/auth/{login,register,logout,me}` rotaları istekleri `src/lib/api/backend-proxy.ts` üzerinden harici PostgreSQL REST API'ye (`BACKEND_LOGIN_PATH`, `BACKEND_REGISTER_PATH`, `BACKEND_ME_PATH`, `BACKEND_LOGOUT_PATH`) yönlendirir, upstream yanıtları (`{ data: { user, accessToken } }` veya düz `{ token, user }`) normalize eder ve upstream token'ı `HttpOnly` `backend_token` çerezinde saklar.
- **İstemci HTTP (`apiClient`):** Bileşenler ve servisler doğrudan `fetch` yerine `src/lib/api/client/` (`apiClient`) kullanır. `apiClient`; Zustand auth store token enjeksiyonu, `401` otomatik oturum temizliği, timeout (`AbortController`), `/api` önek normalizasyonu ve opsiyonel Zod doğrulaması sağlar.
- **Veri & Önbellek:** TanStack React Query (`useApiQuery`, `useApiMutation`) kullanılır; global `staleTime: 0` korunur ve önbellek süreleri `src/services/` katmanında (`CACHE_STRATEGIES`) belirlenir.

---

## 8. Kimlik Doğrulama ve Güvenlik

- **Çerezler & JWT (`src/lib/auth/`):** Oturumlar `HttpOnly`, `Secure` (prod), `SameSite=lax` çerezler (`session`, `admin_session`, `backend_token`) ve HS256 JWT (`timingSafeEqual`, `src/lib/auth/jwt.ts`) ile yönetilir (`src/lib/auth/session.ts`).
- **Demo Auth:** Demo kimlik bilgileri yalnızca `src/lib/auth/demo-credentials.ts` (`pilot@tulpar.space` / `admin@tulpar.space`) içinde tutulur ve `BACKEND_API_URL` tanımsız + `ALLOW_DEMO_AUTH=true` olduğunda çalışır; production'da `ALLOW_DEMO_AUTH=false` olmalıdır. Admin erişimleri `src/lib/auth/admin-auth.ts` (`authenticateAdmin`) ile doğrulanır.
- **Rate Limiting:** Kimlik doğrulama ve mutasyon uçlarında `src/lib/rate-limit/` politikaları zorunludur.
- **CSP & Güvenlik Başlıkları:** `src/proxy.ts` istek başına kriptografik nonce'lu CSP (`src/lib/security/csp.ts`) ve güvenlik başlıklarını enjekte eder; `next.config.mjs` ile uyumlu tutulur.
- **Sırlar:** `.env*` secret değerleri (`JWT_SECRET`, `CRON_SECRET`) asla istemciye (`NEXT_PUBLIC_` dışına) veya git geçmişine sızdırılmaz.

---

## 9. i18n, Metadata, Hata Yönetimi ve Test Stratejisi

- **Çoklu Dil (`tr` / `en`):** Tüm metinler ilgili modülün `i18n/{tr.json, en.json, types.ts, index.ts}` dosyalarında tutulur; aktif dil `NEXT_LOCALE` çerezi, sunucuda `getCurrentLocale()` ve istemcide `useI18n()` ile okunur (`tests/i18n/i18n-dictionaries.test.ts`).
- **SEO & Rota Metadata:** Her `page.tsx`, `createStaticMetadata` veya `createDynamicMetadata` export etmelidir (`src/lib/metadata/site-metadata/routes.ts` merkezi rota kaynağıdır ve `npm run metadata:check` ile doğrulanır).
- **Hata Yönetimi:** Tüm route gruplarında `error.tsx`, `loading.tsx` ve kök `not-found.tsx` tanımlıdır; istemci ağaçlarında `EnterpriseErrorBoundary` kullanılır.
- **Test Piramidi (`tests/`):** Vitest (`npm test`) ile saf yardımcılar, Zod şemaları, JWT, rate-limit, `withApiRoute`, `ApiClient`, `backend-proxy` ve i18n sözlükleri test edilir. `tests/security/csp-http.test.mjs` production CSP nonce rotasyonunu doğrular.

---

## 10. Kalite Kontrolü & Production Pre-Flight Checklist

Her değişiklik sonrasında aşağıdaki doğrulama adımları sırasıyla ve hatasız geçmelidir:

```bash
npm run type-check      # TypeScript strict denetimi (tsc --noEmit)
npm run lint            # ESLint 9 denetimi
npm run format:check    # Prettier biçim kontrolü
npm run metadata:check  # Tüm App Router sayfalarında metadata kontrolü
npm test                # Vitest birim ve entegrasyon testleri
npm run build           # Next.js production derlemesi
```

### Production Pre-Flight Kontrol Listesi

- [ ] **Mimari & App Router:** Server/Client boundary bilinçli; `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx` eksiksiz; `src/app` yalnızca route dosyalarını içeriyor; tüm dosyalar ≤250 satır.
- [ ] **Kod Kalitesi:** Sıfır `any`, sıfır `@ts-ignore`, dead code ve `console.log` temizlenmiş; magic değerler sabitlere taşınmış.
- [ ] **Auth & Güvenlik:** Tüm API uçları `withApiRoute` + `ApiEnvelope` kullanıyor; `authenticateAdmin`, rate-limiting, `HttpOnly`/`Secure` çerezler, BFF proxy (`backend_token`) ve nonce CSP aktif; `ALLOW_DEMO_AUTH=false`.
- [ ] **Performans & CWV:** LCP, CLS, INP optimize; ağır modüller lazy-loaded; `next/image` ve `next/font` aktif.
- [ ] **Erişilebilirlik (A11y) & SEO:** Semantik HTML, `h1`–`h6` sırası, `focus-visible`, `robots.ts`, `sitemap.ts`, `llms.txt`, `tr`/`en` sözlük anahtarları eksiksiz.
- [ ] **CI/CD:** `.github/workflows/security.yml` yeşil.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
