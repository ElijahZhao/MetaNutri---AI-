'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { HeartHandshake, X } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';

const DISMISS_KEY = 'metanutri-maintenance-notice-dismissed';

const copy = {
  zh: {
    kicker: '开发者说明',
    title: '关于本站的一点说明',
    intro: '👋 你好，我是这个项目的作者，一名普通的在校大学生。',
    budget:
      '💸 因为预算有限，网站的后端、数据库和部署都尽量使用免费套餐，所以部分页面在加载速度和使用体验上可能不如付费方案。',
    windowLabel: '停服窗口',
    window: '2026 年 11 月 13 日 – 12 月 1 日',
    outage:
      '🛠️ 受免费额度影响，后端与数据库在上述窗口暂停服务；期间登录、搜索等功能暂时不可用。',
    thanks: '🙏 个人开发不易，感谢你的理解与耐心。',
    cta: '我知道了',
    signature: '— 本站作者',
    close: '关闭',
  },
  en: {
    kicker: 'A note from the developer',
    title: 'About this site',
    intro: "👋 Hi, I'm the developer of this project — an ordinary university student.",
    budget:
      '💸 With a limited budget, the backend, database and deployment all run on free-tier services, so some pages may load more slowly or feel less polished than a paid setup.',
    windowLabel: 'Outage window',
    window: '13 November – 1 December 2026',
    outage:
      '🛠️ Because the free quota ran out, the backend and database are paused for the window above; login, search and other API features are unavailable during this period.',
    thanks: '🙏 Thank you for your patience and understanding.',
    cta: 'Got it',
    signature: '— The developer',
    close: 'Close',
  },
} as const;

export default function MaintenanceNotice() {
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const dismiss = useCallback(() => {
    setOpen(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Storage can be unavailable in private mode; the notice still closes.
    }
  }, []);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === '1') return;
    } catch {
      // Fall through and show the notice for this session.
    }
    const timer = window.setTimeout(() => setOpen(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, dismiss]);

  if (!open) return null;

  const t = copy[language];

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/45 p-4 backdrop-blur-sm sm:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="maintenance-notice-title"
        className="animate-slide-up relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/70 bg-white/95 shadow-2xl shadow-slate-900/25 backdrop-blur-xl"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-500" />

        <button
          ref={closeRef}
          type="button"
          onClick={dismiss}
          aria-label={t.close}
          className="absolute right-4 top-5 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-3 pr-10">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
              <HeartHandshake className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
                {t.kicker}
              </p>
              <h2 id="maintenance-notice-title" className="text-lg font-semibold text-slate-900">
                {t.title}
              </h2>
            </div>
          </div>

          <div className="mt-5 space-y-3 text-sm leading-relaxed text-slate-600">
            <p>{t.intro}</p>
            <p>{t.budget}</p>

            <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                {t.windowLabel}
              </p>
              <p className="mt-1 text-sm font-medium text-slate-700">{t.window}</p>
            </div>

            <p>{t.outage}</p>
            <p>{t.thanks}</p>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <p className="text-xs text-slate-400">{t.signature}</p>
            <button
              type="button"
              onClick={dismiss}
              className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-700"
            >
              {t.cta}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
