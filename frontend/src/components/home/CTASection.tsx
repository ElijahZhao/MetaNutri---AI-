"use client";
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import ScrollReveal from '@/components/ScrollReveal';
import { useLanguage } from '@/lib/i18n';

export default function CTASection() {
  const { t } = useLanguage();

  return (
    <section className="relative isolate overflow-hidden bg-slate-950 px-4 py-24">
      {/* 极光光斑 */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-1/2 h-[26rem] w-[26rem] -translate-y-1/2 rounded-full bg-emerald-500/20 blur-[110px] animate-float" />
        <div
          className="absolute -right-20 -top-24 h-[24rem] w-[24rem] rounded-full bg-cyan-500/20 blur-[100px] animate-float"
          style={{ animationDelay: '-6s' }}
        />
        <div className="absolute bottom-0 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[90px]" />
      </div>

      {/* 网格纹理，向中心聚焦 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,rgba(148,163,184,0.18)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.18)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"
      />

      {/* 与上方浅色区块之间的过渡高光 */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent"
      />

      <div className="relative z-10 mx-auto max-w-4xl text-center">
        <ScrollReveal>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" />
            MetaNutri
          </span>

          <h2 className="mt-6 text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {t.ctaSectionTitle}
          </h2>
          <p className="mx-auto mb-10 mt-5 max-w-xl text-base text-slate-300 sm:text-lg">
            {t.ctaSectionSubtitle}
          </p>

          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              href="/login"
              className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-white px-8 py-4 text-base font-semibold text-emerald-700 shadow-[0_0_40px_-12px_rgba(16,185,129,0.9)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-50 hover:shadow-[0_0_52px_-8px_rgba(16,185,129,0.9)]"
            >
              <span className="relative z-10">{t.ctaFree}</span>
              <ArrowRight className="relative z-10 h-5 w-5 transition-transform group-hover:translate-x-1" />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-emerald-300/40 to-transparent transition-transform duration-700 group-hover:translate-x-full"
              />
            </Link>

            <Link
              href="/datasets"
              className="group inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-8 py-4 text-base font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/10"
            >
              <span>{t.ctaExplore}</span>
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
