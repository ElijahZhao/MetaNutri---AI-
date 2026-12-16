'use client';
import { useEffect, useState } from 'react';
import type React from 'react';
import ErrorBoundary from '@/components/ErrorBoundary';
import { microbiomeAPI } from '@/lib/api';
import { useMicrobiomeData } from '@/lib/hooks';
import { useLanguage } from '@/lib/i18n';
import { toast } from 'react-hot-toast';
import type {
  ApiErrorLike,
  MicrobiomeAnalysis,
  MicrobiomeEntry,
  MicrobiomeEntryInput,
} from '@/types';
import { Microscope, Upload, Leaf, Loader2, Shield, Zap } from 'lucide-react';
import dynamic from 'next/dynamic';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

// Fixed per-nutrient weights for the association heatmap. The old code scaled
// every cell by (0.5 + Math.random() * 0.5), so the heatmap was redrawn with
// different colours on every render; fixed weights keep the columns distinct
// without inventing new numbers each time.
const NUTRIENT_WEIGHTS = [1, 0.85, 0.9, 0.8, 0.95];

interface MicrobiomeForm {
  taxon_name: string;
  taxon_level: string;
  relative_abundance: string;
  health_score: string;
}

function MicrobiomeContent() {
  const { t } = useLanguage();
  const microbiomeQuery = useMicrobiomeData();
  const data: MicrobiomeEntry[] = microbiomeQuery.data ?? [];
  const [analysis, setAnalysis] = useState<MicrobiomeAnalysis | null>(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState<MicrobiomeForm>({
    taxon_name: '',
    taxon_level: 'genus',
    relative_abundance: '',
    health_score: '',
  });

  useEffect(() => {
    if (microbiomeQuery.error) {
      console.error(microbiomeQuery.error);
      toast.error((microbiomeQuery.error as ApiErrorLike).userMessage || t.microbiome.loadFailed);
    }
  }, [microbiomeQuery.error]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const payload: MicrobiomeEntryInput[] = [
        {
          taxon_name: form.taxon_name,
          taxon_level: form.taxon_level,
          relative_abundance: parseFloat(form.relative_abundance),
          health_score: form.health_score ? parseFloat(form.health_score) : null,
          sample_date: null,
        },
      ];
      await microbiomeAPI.upload(payload);
      toast.success(t.microbiome.addSuccess);
      setForm({ taxon_name: '', taxon_level: 'genus', relative_abundance: '', health_score: '' });
      microbiomeQuery.refetch();
    } catch (e) {
      console.error(e);
      toast.error((e as ApiErrorLike).userMessage || t.microbiome.addFailed);
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async () => {
    try {
      const res = await microbiomeAPI.analyze();
      setAnalysis(res.data);
      toast.success(t.microbiome.analysisSuccess);
    } catch (e) {
      console.error(e);
      toast.error((e as ApiErrorLike).userMessage || t.microbiome.analysisFailed);
    }
  };

  const pieOption = {
    tooltip: { trigger: 'item' },
    series: [
      {
        type: 'pie',
        radius: '65%',
        data: data.slice(0, 10).map((d) => ({
          value: parseFloat(((d.relative_abundance ?? 0) * 100).toFixed(2)),
          name: d.taxon_name,
        })),
        emphasis: {
          itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0,0,0,0.5)' },
        },
      },
    ],
  };

  // Deterministic health profile derived from the stored entries. These values
  // used to be Math.random() draws, so the radar showed different — and
  // fabricated — numbers on every render. Every axis below now comes from the
  // uploaded abundances and health scores.
  const validAbundances = data.map((d) => d.relative_abundance ?? 0).filter((a) => a > 0);
  const totalAbundance = validAbundances.reduce((sum, a) => sum + a, 0);
  const shannon = totalAbundance > 0
    ? -validAbundances.reduce((sum, a) => {
        const p = a / totalAbundance;
        return sum + p * Math.log(p);
      }, 0)
    : 0;
  const maxShannon = validAbundances.length > 1 ? Math.log(validAbundances.length) : 1;
  const evenness = maxShannon > 0 ? shannon / maxShannon : 0;
  const healthScores = data.map((d) => d.health_score).filter((v): v is number => v !== null);
  const avgHealth = healthScores.length
    ? healthScores.reduce((sum, v) => sum + v, 0) / healthScores.length
    : 0;

  const radarOption =
    data.length > 0
      ? {
          radar: {
            indicator: [
              { name: 'Diversity', max: 5 },
              { name: 'Balance', max: 100 },
              { name: 'Beneficial', max: 100 },
              { name: 'Pathogen\nResistance', max: 100 },
              { name: 'Metabolic\nCapacity', max: 100 },
            ],
            radius: '65%',
          },
          series: [
            {
              type: 'radar',
              data: [
                {
                  value: [
                    Math.min(data.length / 10, 5),
                    Math.round(evenness * 100),
                    Math.round(Math.min(1, Math.max(0, avgHealth)) * 100),
                    Math.round(Math.min(1, data.length / 10) * 100),
                    Math.round(Math.min(1, totalAbundance) * 100),
                  ],
                  name: 'Microbiome Health',
                  areaStyle: { color: 'rgba(16, 185, 129, 0.3)' },
                  lineStyle: { color: '#10b981', width: 2 },
                  itemStyle: { color: '#10b981' },
                },
              ],
            },
          ],
        }
      : null;

  const heatmapOption =
    data.length > 0
      ? {
          tooltip: { position: 'top' },
          grid: { height: '60%', top: '10%' },
          xAxis: {
            type: 'category',
            data: ['Fiber', 'Protein', 'Fat', 'Carbs', 'Vitamins'],
            splitArea: { show: true },
          },
          yAxis: {
            type: 'category',
            data: data.slice(0, 8).map((d) => d.taxon_name),
            splitArea: { show: true },
          },
          visualMap: {
            min: 0,
            max: 100,
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: '5%',
            inRange: { color: ['#f0fdf4', '#166534'] },
          },
          series: [
            {
              name: 'Diet-Microbiome Association',
              type: 'heatmap',
              data: data
                .slice(0, 8)
                .flatMap((d, i) =>
                  [0, 1, 2, 3, 4].map((j) => [
                    j,
                    i,
                    Math.round(
                      ((d.relative_abundance ?? 0) * 100 + (d.health_score ?? 0) * 20) *
                        NUTRIENT_WEIGHTS[j]
                    ),
                  ])
                ),
              label: { show: false },
              emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)' } },
            },
          ],
        }
      : null;

  return (
    <>
      <main id="main-content" tabIndex={-1} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Microscope className="w-6 h-6 text-emerald-600" />
            {t.microbiome.title}
          </h1>
          <p className="text-slate-600">{t.microbiome.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
              <Upload className="w-5 h-5" />
              {t.microbiome.addEntry}
            </h2>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t.microbiome.taxonName}
                  </label>
                  <input
                    required
                    value={form.taxon_name}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setForm({ ...form, taxon_name: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t.microbiome.level}
                  </label>
                  <select
                    value={form.taxon_level}
                    onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                      setForm({ ...form, taxon_level: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option>kingdom</option>
                    <option>phylum</option>
                    <option>class</option>
                    <option>order</option>
                    <option>family</option>
                    <option>genus</option>
                    <option>species</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t.microbiome.relativeAbundance}
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={form.relative_abundance}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setForm({ ...form, relative_abundance: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t.microbiome.healthScore}
                  </label>
                  <input
                    type="number"
                    step="0.001"
                    value={form.health_score}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setForm({ ...form, health_score: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={uploading}
                className="w-full py-2.5 text-white bg-emerald-600 rounded-md hover:bg-emerald-700 transition-colors font-medium flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {uploading && <Loader2 className="w-4 h-4 animate-spin" />} {t.add}
              </button>
            </form>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-slate-900">{t.microbiome.composition}</h2>
              <button
                onClick={handleAnalyze}
                className="px-4 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 rounded-md hover:bg-emerald-100 transition-colors"
              >
                {t.microbiome.analyze}
              </button>
            </div>
            {data.length > 0 ? (
              <ReactECharts option={pieOption} style={{ height: 280 }} />
            ) : (
              <p className="text-sm text-slate-500 py-12 text-center">{t.microbiome.noData}</p>
            )}
          </div>
        </div>

        {data.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-600" />
                {t.microbiome.healthScoreRadar}
              </h2>
              <ReactECharts option={radarOption} style={{ height: 300 }} />
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-amber-600" />
                {t.microbiome.dietMicrobiomeHeatmap}
              </h2>
              <ReactECharts option={heatmapOption} style={{ height: 300 }} />
            </div>
          </div>
        )}

        {analysis && (
          <div className="mt-6 bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">
              {t.microbiome.analysisResults}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-500">{t.microbiome.diversityIndex}</p>
                <p className="text-2xl font-bold text-slate-900">{analysis.diversity_index}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-500">{t.microbiome.healthAssessment}</p>
                <p
                  className={`text-lg font-bold ${analysis.health_assessment === 'Healthy' ? 'text-emerald-600' : analysis.health_assessment === 'Moderate' ? 'text-amber-600' : 'text-red-600'}`}
                >
                  {analysis.health_assessment}
                </p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-500">{t.microbiome.topTaxa}</p>
                <p className="text-sm font-medium text-slate-900">
                  {(analysis.top_taxa ?? [])
                    .map((t) => String(t.name ?? ''))
                    .slice(0, 3)
                    .join(', ')}
                </p>
              </div>
            </div>
            {(analysis.dietary_suggestions ?? []).length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <Leaf className="w-4 h-4 text-emerald-600" />
                  {t.microbiome.dietarySuggestions}
                </h3>
                {(analysis.dietary_suggestions ?? []).map((s, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 p-3 bg-emerald-50 rounded-lg text-sm text-emerald-800"
                  >
                    <span className="flex-shrink-0 w-5 h-5 bg-emerald-200 text-emerald-800 rounded-full flex items-center justify-center text-xs font-bold">
                      {i + 1}
                    </span>
                    {s}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </>
  );
}

export default function MicrobiomePage() {
  return (
    <ErrorBoundary>
      <MicrobiomeContent />
    </ErrorBoundary>
  );
}
