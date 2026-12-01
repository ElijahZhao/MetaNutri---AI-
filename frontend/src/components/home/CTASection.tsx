"use client";
import Link from 'next/link';
import { ArrowRight, Dna, Leaf, Sparkles } from 'lucide-react';
import ScrollReveal from '@/components/ScrollReveal';
import { useLanguage } from '@/lib/i18n';

export default function CTASection() {
  const { t } = useLanguage();

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-emerald-50/60 to-teal-50/80 px-4 py-20">
      {/* 浅色光晕，延续整站的生机感 */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-emerald-300/25 blur-[100px] animate-float" />
        <div
          className="absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-cyan-300/25 blur-[110px] animate-float"
          style={{ animationDelay: '-6s' }}
        />
        <div className="absolute left-1/2 top-0 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-lime-200/20 blur-[90px]" />
      </div>

      {/* 点阵纹理 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.28] [background-image:radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_72%)]"
      />

      <div className="relative z-10 mx-auto max-w-5xl">
        <ScrollReveal>
          <div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-gradient-to-br from-white/95 via-emerald-50/80 to-cyan-50/70 px-6 py-16 shadow-2xl shadow-emerald-900/10 backdrop-blur-xl sm:px-12">
            {/* 顶部渐变高光边 */}
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-400"
            />
            {/* 面板内部的柔和光斑 */}
            <div aria-hidden className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-emerald-300/30 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-28 -right-16 h-72 w-72 rounded-full bg-cyan-300/25 blur-3xl" />

            {/* 与营养 / 生命科学 / AI 呼应的小徽章 */}
            <div
              aria-hidden
              className="absolute left-8 top-10 hidden h-12 w-12 animate-float items-center justify-center rounded-2xl bg-white/85 shadow-lg shadow-emerald-200/50 ring-1 ring-emerald-100 backdrop-blur lg:flex"
            >
              <Leaf className="h-5 w-5 text-emerald-600" />
            </div>
            <div
              aria-hidden
              className="absolute right-10 top-16 hidden h-12 w-12 animate-float items-center justify-center rounded-2xl bg-white/85 shadow-lg shadow-cyan-200/50 ring-1 ring-cyan-100 backdrop-blur lg:flex"
              style={{ animationDelay: '-5s' }}
            >
              <Dna className="h-5 w-5 text-cyan-600" />
            </div>
            <div
              aria-hidden
              className="absolute bottom-8 right-8 hidden h-10 w-10 animate-float items-center justify-center rounded-xl bg-white/85 shadow-lg shadow-blue-200/50 ring-1 ring-blue-100 backdrop-blur lg:flex"
              style={{ animationDelay: '-9s' }}
            >
              <Sparkles className="h-4 w-4 text-blue-500" />
            </div>

            <div className="relative mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-100/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" />
                MetaNutri
              </span>

              <h2 className="mt-6 bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-5xl">
                {t.ctaSectionTitle}
              </h2>
              <p className="mx-auto mb-10 mt-5 max-w-xl text-base text-slate-600 sm:text-lg">
                {t.ctaSectionSubtitle}
              </p>

              <div className="flex flex-col justify-center gap-4 sm:flex-row">
                <Link
                  href="/login"
                  className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-emerald-500/25 transition-all duration-300 hover:-translate-y-0.5 hover:from-emerald-600 hover:to-teal-600 hover:shadow-xl hover:shadow-emerald-500/35"
                >
                  <span className="relative z-10">{t.ctaFree}</span>
                  <ArrowRight className="relative z-10 h-5 w-5 transition-transform group-hover:translate-x-1" />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  />
                </Link>

                <Link
                  href="/datasets"
                  className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl border border-slate-200 bg-white/85 px-8 py-4 text-base font-semibold text-slate-700 shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-300 hover:text-emerald-700 hover:shadow-md"
                >
                  <span className="relative z-10">{t.ctaExplore}</span>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-emerald-200/40 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                  />
                </Link>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
