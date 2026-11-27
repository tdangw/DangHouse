import { useState, useMemo } from "react";
import { useExpenses } from "@/hooks/useExpenses";
import { format, getYear, subMonths } from "date-fns";
import { useSfx } from "@/hooks/useSfx";
import { 
  ComposedChart,
  Bar, 
  Area,
  Tooltip, 
  ResponsiveContainer,
  XAxis,
  YAxis
} from "recharts";
import { 
  Plus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Dashboard() {
  const { expenses, isLoading: loadingExpenses, isError: errorExpenses } = useExpenses();
  const { play } = useSfx();
  
  const [selectedYear, setSelectedYear] = useState(getYear(new Date()));

  const calculateMonthStats = (monthExpenses: any[]) => {
    const stats = { room: 0, elec: 0, water: 0, internet: 0, trash: 0, other: 0, manualOther: 0, customTotal: 0, total: 0, customItems: [] as any[] };
    if (!monthExpenses.length) return stats;

    monthExpenses.forEach(e => {
      if ('rent' in e) {
        stats.room += e.rent || 0;
        stats.elec += Math.max(0, (e.elecNew - e.elecOld) * e.elecPrice);
        stats.water += Math.max(0, (e.waterNew - e.waterOld) * e.waterPrice);
        stats.internet += e.internet || 0;
        stats.trash += e.trash || 0;
        const customItems = (e as any).customExpenses || [];
        const cTotal = customItems.reduce((sum: number, ce: any) => sum + (ce.amount || 0), 0) || 0;
        stats.manualOther += (e.other || 0);
        stats.customTotal += cTotal;
        stats.other += (e.other || 0) + cTotal;
        stats.total += e.total || 0;
        stats.customItems.push(...customItems);
      } else {
        const cat = (e as any).category;
        const amt = (e as any).amount || 0;
        if (cat === "Tiền phòng" || cat === "Chi phí") stats.room += amt;
        else if (cat === "Tiền điện") stats.elec += amt;
        else if (cat === "Tiền nước") stats.water += amt;
        else if (cat === "Internet") stats.internet += amt;
        else if (cat === "Rác") stats.trash += amt;
        else {
          stats.manualOther += amt;
          stats.other += amt;
        }
        stats.total += amt;
      }
    });
    return stats;
  };

  const yearlyData = useMemo(() => {
    return Array.from({ length: 12 }).map((_, i) => {
      const month = i + 1;
      const monthStr = `${selectedYear}-${month.toString().padStart(2, '0')}`;
      const monthName = `T${month}`;
      const monthExpenses = expenses?.filter(e => format(e.date.toDate(), "yyyy-MM") === monthStr) || [];
      
      const stats = calculateMonthStats(monthExpenses);
      
      return { 
        name: monthName, 
        ...stats,
        // For Recharts to handle nulls correctly if needed
        total: stats.total || null
      };
    });
  }, [expenses, selectedYear]);

  if (loadingExpenses) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-[#0096d6] border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 font-medium animate-pulse">Đang chuẩn bị không gian của bạn...</p>
      </div>
    );
  }

  if (errorExpenses) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-6 px-4 text-center">
        <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center text-rose-500">
           <Plus size={40} className="rotate-45" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-slate-800 dark:text-white">Ối! Lỗi kết nối dữ liệu</h2>
          <p className="text-slate-500 max-w-xs">
            {(errorExpenses as any) instanceof Error ? (errorExpenses as any).message : "Có vẻ như quyền truy cập Firebase của bạn chưa được thiết lập hoặc đã hết hạn."}
          </p>
          <p className="text-[10px] text-slate-400 mt-2 font-mono">Debug: Check your Firebase Console rules and index status.</p>
        </div>
        <Button onClick={() => window.location.reload()} className="bg-slate-900 text-white rounded-2xl px-8 h-12 font-black">Thử lại</Button>
      </div>
    );
  }

  // Current Month Data
  const currentMonthStr = format(new Date(), "yyyy-MM");
  const monthExpenses = expenses?.filter(e => format(e.date.toDate(), "yyyy-MM") === currentMonthStr) || [];
  const currentStats = calculateMonthStats(monthExpenses);

  // Previous Month Data
  const prevMonthDate = subMonths(new Date(), 1);
  const prevMonthStr = format(prevMonthDate, "yyyy-MM");
  const prevMonthExpenses = expenses?.filter(e => format(e.date.toDate(), "yyyy-MM") === prevMonthStr) || [];
  const prevStats = calculateMonthStats(prevMonthExpenses);

  // Month Before Previous Data (N-2)
  const n2MonthDate = subMonths(new Date(), 2);
  const n2MonthStr = format(n2MonthDate, "yyyy-MM");
  const n2MonthExpenses = expenses?.filter(e => format(e.date.toDate(), "yyyy-MM") === n2MonthStr) || [];
  const n2Stats = calculateMonthStats(n2MonthExpenses);



  return (
    <div className="space-y-6 md:py-6 animate-in fade-in duration-500 text-left pb-24 overflow-x-hidden">
      {/* Summary Section */}
      <div className="grid gap-6 lg:grid-cols-2">
          {/* Current Month */}
          <Card className="border-none md:border-2 border-[var(--card-border)] shadow-2xl bg-[var(--card-bg-glass)] backdrop-blur-xl rounded-none md:rounded-[2rem] overflow-hidden transition-all hover:shadow-3xl">
            <CardContent className="p-4 md:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1 text-center md:text-left">
                  <span className="text-sm md:text-lg font-bold text-[var(--text-muted)] uppercase tracking-[0.2em]">Tháng {format(new Date(), "M/yyyy")}</span>
                  <div className="flex items-center justify-center md:justify-start gap-3 mt-1">
                    <span className="text-4xl font-extrabold text-[var(--text-vibrant)] font-outfit">{currentStats.total.toLocaleString()}đ</span>
                    <div className={cn(
                      "inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold",
                      currentStats.total > prevStats.total ? "bg-rose-50 text-rose-600 shadow-sm border border-rose-100" : 
                      "bg-emerald-50 text-emerald-600 shadow-sm border border-emerald-100"
                    )}>
                      {currentStats.total === prevStats.total ? "0 đ" : 
                       (currentStats.total > prevStats.total ? "▲ Tăng " : "▼ Giảm ") + Math.abs(currentStats.total - prevStats.total).toLocaleString() + "đ"}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-6">
                  {[
                    { label: "Tiền phòng", value: currentStats.room, color: "text-indigo-700", bg: "bg-indigo-50/80 dark:bg-indigo-900/40", borderColor: "border-indigo-200 dark:border-indigo-500/50" },
                    { label: "Điện", value: currentStats.elec, color: "text-amber-700", bg: "bg-amber-50/80 dark:bg-amber-900/40", borderColor: "border-amber-200 dark:border-amber-500/50" },
                    { label: "Nước", value: currentStats.water, color: "text-cyan-700", bg: "bg-cyan-50/80 dark:bg-cyan-900/40", borderColor: "border-cyan-200 dark:border-cyan-500/50" },
                    { label: "Internet", value: currentStats.internet, color: "text-purple-700 dark:text-purple-400", bg: "bg-purple-50/80 dark:bg-purple-900/40", borderColor: "border-purple-200 dark:border-purple-500/50" },
                    { label: "Rác", value: currentStats.trash, color: "text-slate-600 dark:text-slate-400", bg: "bg-slate-100/80 dark:bg-slate-800/60", borderColor: "border-slate-200 dark:border-slate-500/50" },
                    ...(currentStats.manualOther > 0 ? [{ label: "Mục khác", value: currentStats.manualOther, color: "text-zinc-600 dark:text-zinc-400", bg: "bg-zinc-100/80 dark:bg-zinc-800/60", borderColor: "border-zinc-200 dark:border-zinc-500/50" }] : []),
                    ...currentStats.customItems.map(ce => ({
                      label: ce.name || "Chi phí khác",
                      value: ce.amount,
                      color: "text-sky-700 dark:text-sky-400",
                      bg: "bg-sky-50/80 dark:bg-sky-900/40",
                      borderColor: "border-sky-200 dark:border-sky-500/50"
                    }))
                   ].map((item, idx) => (
                    <div key={idx} className={cn("p-2 rounded-2xl border-2 transition-all hover:scale-[1.02] shadow-sm hover:shadow-md", (item as any).bg, (item as any).borderColor)}>
                       <p className="text-[8px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-tighter opacity-90">{item.label}</p>
                       <p className={cn("text-[11px] font-black mt-0.5", item.color)}>{item.value.toLocaleString()}đ</p>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          {/* Previous Month */}
          <Card className="border-none md:border-2 border-[var(--card-border)] shadow-2xl bg-[var(--card-bg-glass)] backdrop-blur-xl rounded-none md:rounded-[2rem] overflow-hidden transition-all hover:shadow-3xl">
            <CardContent className="p-4 md:p-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1 text-center md:text-left">
                  <span className="text-sm md:text-lg font-bold text-[var(--text-muted)] uppercase tracking-[0.2em]">Tháng {format(prevMonthDate, "M/yyyy")}</span>
                  <div className="flex items-center justify-center md:justify-start gap-3 mt-1">
                    <span className="text-4xl font-extrabold text-foreground font-outfit">{prevStats.total.toLocaleString()}đ</span>
                    {n2Stats.total > 0 && (
                        <div className={cn(
                          "inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold",
                          prevStats.total > n2Stats.total ? "bg-rose-50 text-rose-600 shadow-sm border border-rose-100" : 
                          "bg-emerald-50 text-emerald-600 shadow-sm border border-emerald-100"
                        )}>
                          {prevStats.total === n2Stats.total ? "0 đ" : 
                           (prevStats.total > n2Stats.total ? "▲ Tăng " : "▼ Giảm ") + Math.abs(prevStats.total - n2Stats.total).toLocaleString() + "đ"}
                        </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-6">
                 {[
                   { label: "Tiền phòng", value: prevStats.room, color: "text-indigo-700", bg: "bg-indigo-50/80 dark:bg-indigo-900/40", borderColor: "border-indigo-200 dark:border-indigo-500/50" },
                   { label: "Điện", value: prevStats.elec, color: "text-amber-700", bg: "bg-amber-50/80 dark:bg-amber-900/40", borderColor: "border-amber-200 dark:border-amber-500/50" },
                   { label: "Nước", value: prevStats.water, color: "text-cyan-700", bg: "bg-cyan-50/80 dark:bg-cyan-900/40", borderColor: "border-cyan-200 dark:border-cyan-500/50" },
                   { label: "Internet", value: prevStats.internet, color: "text-purple-700 dark:text-purple-400", bg: "bg-purple-50/80 dark:bg-purple-900/40", borderColor: "border-purple-200 dark:border-purple-500/50" },
                   { label: "Rác", value: prevStats.trash, color: "text-slate-600 dark:text-slate-400", bg: "bg-slate-100/80 dark:bg-slate-800/60", borderColor: "border-slate-200 dark:border-slate-500/50" },
                   ...(prevStats.manualOther > 0 ? [{ label: "Mục khác", value: prevStats.manualOther, color: "text-zinc-600 dark:text-zinc-400", bg: "bg-zinc-100/80 dark:bg-zinc-800/60", borderColor: "border-zinc-200 dark:border-zinc-500/50" }] : []),
                   ...prevStats.customItems.map(ce => ({
                     label: ce.name || "Chi phí khác",
                     value: ce.amount,
                     color: "text-sky-700 dark:text-sky-400",
                     bg: "bg-sky-50/80 dark:bg-sky-900/40",
                     borderColor: "border-sky-200 dark:border-sky-500/50"
                   }))
                  ].map((item, idx) => (
                   <div key={idx} className={cn("p-2 rounded-2xl border-2 transition-all hover:scale-[1.02] shadow-sm hover:shadow-md", (item as any).bg, (item as any).borderColor)}>
                      <p className="text-[8px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-tighter opacity-90">{item.label}</p>
                      <p className={cn("text-[11px] font-black mt-0.5", item.color)}>{item.value.toLocaleString()}đ</p>
                   </div>
                 ))}
              </div>
            </CardContent>
          </Card>


      </div>

      {/* Chart Section */}
      <Card className="border-none md:border-2 border-[var(--card-border)] shadow-2xl bg-[var(--card-bg-glass)] backdrop-blur-xl rounded-none md:rounded-[2rem] overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between p-8 pb-0">
          <div className="space-y-1">
             <CardTitle className="text-lg font-extrabold text-[var(--foreground)]">Xu hướng chi phí năm {selectedYear}</CardTitle>
             <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Dữ liệu phân tích từ tháng 1 - tháng 12</p>
          </div>
          <div className="flex items-center gap-3">
            <Select 
              value={selectedYear.toString()} 
              onValueChange={(val) => { play('click'); setSelectedYear(parseInt(val)); }}
            >
              <SelectTrigger className="w-auto h-auto border-none bg-transparent p-0 text-xs font-black text-blue-600 dark:text-blue-400 focus:ring-0 shadow-none hover:opacity-80 transition-opacity gap-1">
                <SelectValue placeholder={selectedYear} />
              </SelectTrigger>
              <SelectContent className="bg-[var(--card-bg-glass)] backdrop-blur-2xl border-[var(--card-border)] rounded-2xl shadow-premium min-w-[100px] max-h-[300px] scrollbar-hide">
                {Array.from({ length: 2045 - 2000 + 1 }).map((_, i) => {
                  const year = 2045 - i;
                  return (
                    <SelectItem 
                      key={year} 
                      value={year.toString()}
                      className="text-xs font-bold text-[var(--foreground)] focus:bg-sky-500/10 focus:text-sky-500 rounded-lg cursor-pointer"
                    >
                      {year}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-1 md:p-6">
          <div className="w-full mt-4 relative block" style={{ height: '350px', minHeight: '350px' }}>
            <ResponsiveContainer width="100%" height={350} debounce={100}>
              <ComposedChart data={yearlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                   <linearGradient id="colorRoom" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#4338ca" stopOpacity={0.1}/><stop offset="95%" stopColor="#4338ca" stopOpacity={0}/></linearGradient>
                   <linearGradient id="colorElec" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#b45309" stopOpacity={0.1}/><stop offset="95%" stopColor="#b45309" stopOpacity={0}/></linearGradient>
                   <linearGradient id="colorWater" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0e7490" stopOpacity={0.1}/><stop offset="95%" stopColor="#0e7490" stopOpacity={0}/></linearGradient>
                   <linearGradient id="colorOther" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#71717a" stopOpacity={0.1}/><stop offset="95%" stopColor="#71717a" stopOpacity={0}/></linearGradient>
                   <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0096d6" stopOpacity={0.2}/><stop offset="95%" stopColor="#0096d6" stopOpacity={0}/></linearGradient>
                </defs>
                {/* CartesianGrid removed for cleaner look */}
                <XAxis 
                  dataKey="name" 
                  axisLine={{ stroke: '#3b82f6', strokeWidth: 1.5 }} 
                  tickLine={false} 
                  tick={{fontSize: 10, fontWeight: 900, fill: '#3b82f6'}} 
                  padding={{ left: 10, right: 10 }}
                  interval={0}
                />
                <YAxis 
                  axisLine={{ stroke: '#10b981', strokeWidth: 1.5 }} 
                  tickLine={false} 
                  tick={{fontSize: 10, fontWeight: 900, fill: '#10b981'}} 
                  tickFormatter={(v) => `${(v/1000).toLocaleString()}k`}
                  width={60}
                  domain={[0, 'auto']}
                  allowDataOverflow={true}
                />
                
                <Tooltip 
                  cursor={{fill: 'rgba(255, 255, 255, 0.05)'}}
                  content={({ active, payload }) => {
                    if (active && payload?.length) {
                      const data = payload[0].payload;
                      const standardCats = [
                        { key: 'room', label: 'Tiền phòng', color: '#4338ca' },
                        { key: 'elec', label: 'Tiền điện', color: '#b45309' },
                        { key: 'water', label: 'Tiền nước', color: '#0e7490' },
                        { key: 'internet', label: 'Internet', color: '#7e22ce' },
                        { key: 'trash', label: 'Rác', color: '#64748b' }
                      ];

                      return (
                        <div className="bg-[var(--background)] p-4 rounded-2xl shadow-2xl border border-[var(--card-border)] min-w-[220px] backdrop-blur-2xl">
                          <p className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-3 border-b border-white/5 pb-2">{data.name} / {selectedYear}</p>
                          <div className="space-y-2">
                             {/* Standard Categories */}
                             {standardCats.map((cat, i) => {
                               const value = data[cat.key];
                               if (!value) return null;
                               return (
                                 <div key={i} className="flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-2">
                                       <div className="w-1.5 h-1.5 rounded-full" style={{ background: cat.color }} />
                                       <span className="text-[9px] font-black uppercase text-[var(--text-muted)]">{cat.label}</span>
                                    </div>
                                    <span className="text-[10px] font-black text-[var(--foreground)]">
                                      {value.toLocaleString()}đ
                                    </span>
                                 </div>
                               );
                             })}

                             {/* Manual Other Field */}
                             {data.manualOther > 0 && (
                               <div className="flex items-center justify-between gap-4">
                                  <div className="flex items-center gap-2">
                                     <div className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
                                     <span className="text-[9px] font-black uppercase text-zinc-400">Mục khác</span>
                                  </div>
                                  <span className="text-[10px] font-black text-[var(--foreground)]">
                                    {data.manualOther.toLocaleString()}đ
                                  </span>
                               </div>
                             )}

                             {/* Custom Items Added via "Create New" */}
                             {data.customItems?.map((ce: any, i: number) => (
                               <div key={`custom-${i}`} className="flex items-center justify-between gap-4">
                                  <div className="flex items-center gap-2">
                                     <div className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                                     <span className="text-[9px] font-black uppercase text-sky-400/80">{ce.name || "Chi phí khác"}</span>
                                  </div>
                                  <span className="text-[10px] font-black text-sky-400">
                                    {(ce.amount || 0).toLocaleString()}đ
                                  </span>
                               </div>
                             ))}

                             {/* Total */}
                             <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-4">
                                <div className="flex items-center gap-2">
                                   <div className="w-1.5 h-1.5 rounded-full bg-[#0096d6]" />
                                   <span className="text-[9px] font-black uppercase text-[var(--text-vibrant)]">TỔNG CỘNG</span>
                                </div>
                                <span className="text-[10px] font-black text-[var(--text-vibrant)]">
                                  {(data.total || 0).toLocaleString()}đ
                                </span>
                             </div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                
                {/* Total Trend Wave */}
                <Area type="monotone" dataKey="total" stroke="#0096d6" fill="url(#colorTotal)" strokeWidth={3} dot={{r: 4, fill: '#0096d6'}} legendType="none" />
                
                {/* Stacked Bars - ALWAYS VISIBLE */}
                <Bar dataKey="room" name="Tiền phòng" stackId="a" fill="#4338ca" barSize={window.innerWidth < 768 ? 20 : 32} radius={4} />
                <Bar dataKey="elec" name="Tiền điện" stackId="a" fill="#b45309" barSize={window.innerWidth < 768 ? 20 : 32} radius={4} />
                <Bar dataKey="water" name="Tiền nước" stackId="a" fill="#0e7490" barSize={window.innerWidth < 768 ? 20 : 32} radius={4} />
                <Bar dataKey="internet" name="Internet" stackId="a" fill="#7e22ce" barSize={window.innerWidth < 768 ? 20 : 32} radius={4} />
                <Bar dataKey="trash" name="Rác" stackId="a" fill="#64748b" barSize={window.innerWidth < 768 ? 20 : 32} radius={4} />
                <Bar dataKey="other" name="Mục khác" stackId="a" fill="#71717a" barSize={window.innerWidth < 768 ? 20 : 32} radius={[4, 4, 0, 0]} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Sections Removed as requested */}
    </div>
  );
}
