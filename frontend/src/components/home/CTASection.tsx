"use client";
import Link from 'next/link';
import { ArrowRight, Leaf } from 'lucide-react';
import ScrollReveal from '@/components/ScrollReveal';
import { useLanguage } from '@/lib/i18n';

export default function CTASection() {
  const { t } = useLanguage();

  return (
    <section className="relative overflow-hidden rounded-t-[2.5rem] bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700 px-4 pb-20 pt-16 sm:rounded-t-[3rem] sm:pt-20">
      {/* 极光层：让整块绿色不再是一块平涂 */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-0 h-80 w-80 rounded-full bg-lime-300/20 blur-[100px] animate-float" />
        <div
          className="absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-cyan-300/25 blur-[110px] animate-float"
          style={{ animationDelay: '-6s' }}
        />
        <div className="absolute left-1/2 top-1/2 h-64 w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/5 blur-[80px]" />
      </div>

      {/* 点阵纹理，延续上方研究区的语言 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.18] [background-image:radial-gradient(#ffffff_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"
      />

      {/* 同心圆环：健康数据 / 轨道感 */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-32 top-1/2 hidden h-[26rem] w-[26rem] -translate-y-1/2 rounded-full border border-white/10 xl:block"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-16 top-1/2 hidden h-72 w-72 -translate-y-1/2 rounded-full border border-white/10 xl:block"
      />

      {/* 浮光掠影：一道很慢的斜向光带，约 22 秒扫过一次 */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -inset-y-24 left-0 w-[60%] animate-sheen rounded-full bg-gradient-to-r from-transparent via-white/15 to-transparent blur-2xl" />
      </div>

      <div className="relative z-10 mx-auto max-w-4xl text-center">
        <ScrollReveal>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-50 backdrop-blur-sm">
            <Leaf className="h-3.5 w-3.5" />
            MetaNutri
          </span>

          <h2 className="mt-6 text-balance text-3xl font-bold tracking-tight text-white sm:text-5xl">
            {t.ctaSectionTitle}
          </h2>
          <p className="mx-auto mb-10 mt-5 max-w-xl text-base text-emerald-50/85 sm:text-lg">
            {t.ctaSectionSubtitle}
          </p>

          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              href="/login"
              className="group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-white px-8 py-4 text-base font-semibold text-emerald-700 shadow-lg shadow-emerald-950/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-emerald-50 hover:shadow-xl hover:shadow-emerald-950/25"
            >
              <span className="relative z-10">{t.ctaFree}</span>
              <ArrowRight className="relative z-10 h-5 w-5 transition-transform group-hover:translate-x-1" />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-emerald-200/50 to-transparent transition-transform duration-700 group-hover:translate-x-full"
              />
            </Link>

            <Link
              href="/datasets"
              className="group inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-8 py-4 text-base font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/15"
            >
              <span>{t.ctaExplore}</span>
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
