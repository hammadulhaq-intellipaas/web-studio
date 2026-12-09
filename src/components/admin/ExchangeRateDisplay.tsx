import { getExchangeRate } from '@/lib/exchange-rate';

export async function ExchangeRateDisplay() {
  const rate = await getExchangeRate();
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

  return (
    <div className="mb-4 flex items-center justify-between gap-6 rounded-lg border border-slate-200 bg-white px-4 py-3.5">
      <div>
        <div className="mb-1 text-[13px] font-medium text-slate-500">Live Dollar Rate</div>
        <div className="text-xl font-bold tracking-tight text-slate-900">€1 = ${rate.toFixed(2)}</div>
      </div>
      <div className="border-l border-slate-300 pl-6 text-right">
        <div className="mb-1 text-[11px] font-medium uppercase tracking-wide text-slate-400">Updated at</div>
        <div className="text-[13px] font-semibold text-slate-900">{dateStr}</div>
        <div className="mt-0.5 text-xs font-medium text-slate-500">{timeStr}</div>
      </div>
    </div>
  );
}
