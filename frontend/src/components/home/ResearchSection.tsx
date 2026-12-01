"use client";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Code2,
  FileText,
  Globe2,
  Play,
} from 'lucide-react';
import ScrollReveal from '@/components/ScrollReveal';
import { useLanguage } from '@/lib/i18n';

/**
 * 落地页的「研究线」区块。
 *
 * 目的：访客通常不读论文、也不翻仓库代码，这里用最少的文字说清项目做了什么、
 * 结论是什么、结论能去哪里核（DOI + 公开仓库 + 在线演示）。
 */

const PAPERS = [
  {
    id: 'ppgr',
    title:
      'Measurement Reliability Confounds Cross-Regime Comparisons of Postprandial Glucose Prediction: Evidence from Bidirectional Cross-Cohort Transfer',
    doi: '10.21203/rs.3.rs-11558064/v1',
    href: 'https://doi.org/10.21203/rs.3.rs-11558064/v1',
    metaKey: 'researchPaper1Meta',
  },
  {
    id: 'nutriqa',
    title:
      'NutriQA: A Traceable RAG Question-Answering Benchmark and Empirical Study on Official Chinese Nutrition Data',
    doi: '10.21203/rs.3.rs-11565315/v1',
    href: 'https://doi.org/10.21203/rs.3.rs-11565315/v1',
    metaKey: 'researchPaper2Meta',
  },
] as const;

const STATS = [
  {
    valueKey: 'researchStat1Value',
    labelKey: 'researchStat1Label',
    delay: 'md:delay-100',
  },
  {
    valueKey: 'researchStat2Value',
    labelKey: 'researchStat2Label',
    delay: 'md:delay-200',
  },
  {
    valueKey: 'researchStat3Value',
    labelKey: 'researchStat3Label',
    delay: 'md:delay-300',
  },
] as const;

const LINKS = [
  {
    labelKey: 'researchLinkPlatform',
    href: 'https://github.com/ElijahZhao/MetaNutri---AI-',
    icon: Globe2,
    iconClass: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  },
  {
    labelKey: 'researchLinkRag',
    href: 'https://github.com/ElijahZhao/MetaNutri-Ai-RAG',
    icon: BookOpen,
    iconClass: 'bg-blue-50 text-blue-600 ring-blue-100',
  },
  {
    labelKey: 'researchLinkPpgr',
    href: 'https://github.com/ElijahZhao/MetaNutri-Ai-ppgr-predictor',
    icon: Activity,
    iconClass: 'bg-amber-50 text-amber-600 ring-amber-100',
  },
] as const;

const DEMOS = [
  {
    labelKey: 'researchDemoPpgr',
    href: 'https://metanutri-ai-ppgr-predictor.streamlit.app/',
  },
  {
    labelKey: 'researchDemoRag',
    href: 'https://metanutri-ai-rag-question-answering.streamlit.app/',
  },
] as const;

export default function ResearchSection() {
  const { t } = useLanguage();

  return (
    <section className="relative overflow-hidden py-20 px-4 bg-gradient-to-b from-emerald-50/40 via-white to-white">
      {/* 底部点阵：避免整块区域退化成一片纯白 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-72 opacity-[0.35] [background-image:radial-gradient(#10b981_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_top,black,transparent)]"
      />

      <div className="relative max-w-7xl mx-auto">
        <ScrollReveal>
          <div className="text-center mb-14">
            <p className="text-emerald-600 font-semibold tracking-[0.2em] text-xs uppercase mb-4">
              {t.researchEyebrow}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">
              {t.researchTitle}
            </h2>
            <p className="text-slate-600 max-w-3xl mx-auto">{t.researchSubtitle}</p>
          </div>
        </ScrollReveal>

        <div className="grid md:grid-cols-3 gap-6 mb-14">
          {STATS.map((stat) => (
            <ScrollReveal key={stat.valueKey} className={stat.delay}>
              <div className="h-full p-6 rounded-2xl bg-white/85 backdrop-blur-xl border border-white/80 border-b-slate-300/60 shadow-lg shadow-slate-300/40 text-center">
                <div className="text-2xl sm:text-3xl font-bold text-emerald-700 mb-2">
                  {t[stat.valueKey]}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{t[stat.labelKey]}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {PAPERS.map((paper) => (
            <ScrollReveal key={paper.id} className="md:delay-100">
              <article className="h-full p-7 rounded-2xl bg-white/85 backdrop-blur-xl border border-white/80 border-b-slate-300/60 shadow-lg shadow-slate-300/40 flex flex-col">
                <div className="w-12 h-12 bg-gradient-to-br from-emerald-100 to-emerald-50 rounded-xl flex items-center justify-center mb-5 shadow-md shadow-slate-200/50">
                  <FileText className="w-6 h-6 text-emerald-600" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 mb-2 leading-snug">
                  {paper.title}
                </h3>
                <p className="text-sm text-slate-600 mb-5">{t[paper.metaKey]}</p>
                <a
                  href={paper.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 hover:text-emerald-800 transition-colors"
                >
                  <span className="font-mono">{paper.doi}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              </article>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal>
          <div className="relative overflow-hidden rounded-2xl border border-white/80 bg-gradient-to-br from-white/90 via-emerald-50/60 to-blue-50/50 p-4 shadow-lg shadow-emerald-900/5 backdrop-blur-xl sm:p-6">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-emerald-300/25 blur-3xl"
            />

            <div className="relative space-y-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                  <Code2 className="h-4 w-4 text-slate-400" />
                  {t.researchLinksLabel}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {LINKS.map((link) => {
                    const Icon = link.icon;
                    return (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/85 py-1.5 pl-1.5 pr-3 text-sm font-medium text-slate-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-200 hover:text-emerald-700 hover:shadow-md"
                      >
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-lg ring-1 ${link.iconClass}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        {t[link.labelKey]}
                        <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-emerald-600" />
                      </a>
                    );
                  })}
                </div>
              </div>

              <div className="h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-600">
                  <Play className="h-4 w-4 fill-blue-600" />
                  {t.researchDemosLabel}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {DEMOS.map((demo) => (
                    <a
                      key={demo.href}
                      href={demo.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-cyan-500/35"
                    >
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/80" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
                      </span>
                      {t[demo.labelKey]}
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                      />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
