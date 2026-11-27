import { useState, useMemo } from "react";
import { useExpenses } from "@/hooks/useExpenses";
import { useSfx } from "@/hooks/useSfx";
import { getMonth, getYear } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Home, Zap, Droplets, Wifi, Trash2, Save, Pencil, ChevronLeft, ChevronRight, ChevronDown, PlusCircle } from "lucide-react";
import { Timestamp } from "firebase/firestore";
import { useEffect } from "react";
import { cn, formatCurrency, parseCurrency } from "@/lib/utils";
import { toast } from "sonner";

const categoryColors: Record<string, string> = {
  'Chi phí': 'text-[var(--cat-room)]',
  'Tiền phòng': 'text-[var(--cat-room)]',
  'Tiền điện': 'text-[var(--cat-elec)]',
  'Tiền nước': 'text-[var(--cat-water)]',
  'Internet': 'text-[var(--cat-internet)]',
  'Rác': 'text-[var(--cat-trash)]',
  'Khác': 'text-[var(--cat-other)]',
};

export default function Expenses() {
  const { expenses, setExpense, deleteExpense } = useExpenses();
  const { play } = useSfx();

  // Form State
  const [selectedMonth, setSelectedMonth] = useState(getMonth(new Date()));
  const [selectedYear, setSelectedYear] = useState(getYear(new Date()));
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const toggleGroup = (key: string) => {
    play('click');
    const next = new Set(expandedGroups);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setExpandedGroups(next);
  };

  const [billForm, setBillForm] = useState({
    rent: 0,
    elecOld: 0,
    elecNew: 0,
    elecPrice: 0,
    waterOld: 0,
    waterNew: 0,
    waterPrice: 0,
    internet: 0,
    trash: 0,
    other: 0,
    note: "",
    customExpenses: [] as { id: string; name: string; amount: number; note: string }[]
  });

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const addCustomExpense = () => {
    play('click');
    setBillForm(prev => ({
      ...prev,
      customExpenses: [
        ...prev.customExpenses,
        { id: Math.random().toString(36).substr(2, 9), name: "", amount: 0, note: "" }
      ]
    }));
  };

  const removeCustomExpense = (id: string) => {
    play('delete');
    setBillForm(prev => ({
      ...prev,
      customExpenses: prev.customExpenses.filter(e => e.id !== id)
    }));
  };

  const updateCustomExpense = (id: string, field: "name" | "amount" | "note", value: string | number) => {
    setBillForm(prev => ({
      ...prev,
      customExpenses: prev.customExpenses.map(e => e.id === id ? { ...e, [field]: value } : e)
    }));
  };


  const handleInputChange = (field: keyof typeof billForm, value: string) => {
    const numeric = parseCurrency(value);
    setBillForm(prev => ({ ...prev, [field]: numeric }));
  };

  const months = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

  // Extended range: From 2000 to 2045
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; group: any | null }>({
    isOpen: false,
    group: null,
  });

  const years = Array.from({ length: 2045 - 2000 + 1 }, (_, i) => 2000 + i).reverse();

  const groupedExpenses = useMemo(() => {
    if (!expenses) return [];

    // Support both old and new format for history
    const groups: Record<string, {
      items: any[],
      total: number,
      month: number,
      year: number,
      isConsolidated?: boolean,
      raw?: any,
      id?: string
    }> = {};

    expenses.forEach(exp => {
      const d = exp.date.toDate();
      const m = getMonth(d);
      const y = getYear(d);
      const key = `${m}-${y}`;

      if (!groups[key]) {
        groups[key] = { items: [], total: 0, month: m, year: y };
      }

      // If it's the new consolidated format (has 'rent' field)
      if ('rent' in exp) {
        groups[key].isConsolidated = true;
        groups[key].raw = exp;
        groups[key].total = exp.total;
        groups[key].id = exp.id; // Store ID for deletion
        // Create virtual items for rendering logic that expects a list
        groups[key].items = [
          { id: exp.id + '-rent', category: 'Tiền phòng', amount: exp.rent, note: `Tiền phòng tháng ${m + 1}` },
          { id: exp.id + '-elec', category: 'Tiền điện', amount: (exp.elecNew - exp.elecOld) * exp.elecPrice, note: `Điện: ${exp.elecOld} -> ${exp.elecNew}` },
          { id: exp.id + '-water', category: 'Tiền nước', amount: (exp.waterNew - exp.waterOld) * exp.waterPrice, note: `Nước: ${exp.waterOld} -> ${exp.waterNew}` },
          { id: exp.id + '-internet', category: 'Internet', amount: exp.internet, note: `Cước Internet tháng ${m + 1}` },
          { id: exp.id + '-trash', category: 'Rác', amount: exp.trash, note: `Tiền rác tháng ${m + 1}` },
          ...(exp.other > 0 ? [{ id: exp.id + '-other', category: 'Khác', amount: exp.other, note: exp.note || 'Mục khác' }] : []),
          ...(exp.customExpenses || []).map(ce => ({ 
            id: ce.id, 
            category: ce.name || 'Chi phí khác', 
            amount: ce.amount, 
            note: ce.note 
          }))
        ].filter(i => i.amount > 0);
      } else {
        // Old format
        groups[key].items.push(exp);
        groups[key].total += (exp as any).amount;
      }
    });

    return Object.values(groups).sort((a, b) => b.year - a.year || b.month - a.month);
  }, [expenses]);

  // Load data when month/year changes
  useEffect(() => {
    if (!expenses) return;

    const existing = expenses?.find(exp => {
      const d = exp.date.toDate();
      return getMonth(d) === selectedMonth && getYear(d) === selectedYear;
    });

    if (existing && 'rent' in existing) {
      setBillForm({
        rent: existing.rent,
        elecOld: existing.elecOld,
        elecNew: existing.elecNew,
        elecPrice: existing.elecPrice,
        waterOld: existing.waterOld,
        waterNew: existing.waterNew,
        waterPrice: existing.waterPrice,
        internet: existing.internet,
        trash: existing.trash,
        other: existing.other,
        note: existing.note,
        customExpenses: (existing as any).customExpenses || []
      });
    } else if (existing) {
      // Handle loading from old data if necessary (simplified)
      const monthItems = expenses?.filter(exp => {
        const d = exp.date.toDate();
        return getMonth(d) === selectedMonth && getYear(d) === selectedYear;
      });
      if (monthItems) {
        const newForm = { ...billForm };
        monthItems.forEach((item: any) => {
          if (item.category === "Tiền phòng") newForm.rent = item.amount;
          if (item.category === "Internet") newForm.internet = item.amount;
          if (item.category === "Rác") newForm.trash = item.amount;
          if (item.category === "Khác") newForm.other = item.amount;
          if (item.category === "Tiền điện") {
            newForm.elecOld = item.old_index || 0;
            newForm.elecNew = item.new_index || 0;
            newForm.elecPrice = item.unit_price || 0;
          }
          if (item.category === "Tiền nước") {
            newForm.waterOld = item.old_index || 0;
            newForm.waterNew = item.new_index || 0;
            newForm.waterPrice = item.unit_price || 0;
          }
          if (item.category === "Khác" && item.note) newForm.note = item.note;
        });
        setBillForm(newForm);
      }
    } else {
      // If NOT found, we DO NOT reset, keeping current values as template per user request
      // but we can smartly update the OLD indices if we find the latest month
      const sorted = [...(expenses || [])].filter(e => 'rent' in e).sort((a, b) => b.date.toMillis() - a.date.toMillis());
      const latest = sorted[0];
      if (latest) {
        setBillForm(prev => ({
          ...prev,
          elecOld: latest.elecNew || 0,
          waterOld: latest.waterNew || 0,
          // If the form is currently all zeros (first load), copy everything
          ...(prev.rent === 0 ? {
            rent: latest.rent || 0,
            elecPrice: latest.elecPrice || 0,
            waterPrice: latest.waterPrice || 0,
            internet: latest.internet || 0,
            trash: latest.trash || 0
          } : {})
        }));
      }
    }
  }, [selectedMonth, selectedYear, expenses]);

  const handleSaveBill = async () => {
    // Validation
    const errors: string[] = [];
    if (billForm.rent < 0) errors.push("Tiền phòng");
    if (billForm.internet <= 0) errors.push("Internet");
    if (billForm.trash <= 0) errors.push("Rác");
    if (billForm.elecPrice <= 0) errors.push("Giá điện");
    if (billForm.waterPrice <= 0) errors.push("Giá nước");

    if (errors.length > 0) {
      toast.error(`Vui lòng nhập: ${errors.join(", ")}`);
      return;
    }

    // Index validation
    if (billForm.elecNew <= billForm.elecOld) {
      toast.error("Số điện mới phải lớn hơn số cũ");
      return;
    }
    if (billForm.waterNew <= billForm.waterOld) {
      toast.error("Số nước mới phải lớn hơn số cũ");
      return;
    }

    const id = `${selectedYear}-${(selectedMonth + 1).toString().padStart(2, '0')}`;
    const billDate = new Date(selectedYear, selectedMonth, 15);
    const timestamp = Timestamp.fromDate(billDate);

    const elecAmount = (billForm.elecNew - billForm.elecOld) * billForm.elecPrice;
    const waterAmount = (billForm.waterNew - billForm.waterOld) * billForm.waterPrice;
    const customTotal = billForm.customExpenses.reduce((sum, e) => sum + e.amount, 0);
    const total = billForm.rent + (elecAmount > 0 ? elecAmount : 0) + (waterAmount > 0 ? waterAmount : 0) + billForm.internet + billForm.trash + billForm.other + customTotal;

    const finalNote = billForm.note.trim() || "Mục khác";

    try {
      await setExpense({
        id,
        ...billForm,
        note: finalNote,
        total,
        month: selectedMonth,
        year: selectedYear,
        date: timestamp
      });
      toast.success(`Đã lưu hóa đơn tháng ${selectedMonth + 1}/${selectedYear}`);
    } catch (err) {
      console.error(err);
      toast.error("Không thể lưu hóa đơn. Vui lòng thử lại!");
    }
  };

  const handleEdit = (month: number, year: number) => {
    play('click');
    setSelectedMonth(month);
    setSelectedYear(year);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const confirmDelete = (group: any) => {
    play('delete');
    setDeleteConfirm({ isOpen: true, group });
  };

  const handleConfirmedDelete = async () => {
    if (!deleteConfirm.group) return;
    play('delete');
    const group = deleteConfirm.group;
    try {
      if (group.id) {
        await deleteExpense(group.id);
      } else {
        for (const item of group.items) {
          await deleteExpense(item.id);
        }
      }
      toast.success(`Đã xóa hóa đơn tháng ${group.month + 1}/${group.year}`);
      setDeleteConfirm({ isOpen: false, group: null });
    } catch (err) {
      toast.error("Lỗi khi xóa hóa đơn");
    }
  };

  const categoryOrder: Record<string, number> = {
    "Tiền phòng": 1,
    "Tiền điện": 2,
    "Tiền nước": 3,
    "Internet": 4,
    "Rác": 5,
    "Khác": 6
  };

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;
  const totalPages = Math.ceil(groupedExpenses.length / itemsPerPage);
  
  // Get current page data
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedGroups = groupedExpenses.slice(startIndex, startIndex + itemsPerPage);

  // Pagination Helper: generate numbers like [1, '...', 5, 6, 7, 8, 9, '...', 29]
  const getPageNumbers = () => {
    const pages = [];
    const delta = 2; // numbers around current page
    
    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 || 
        i === totalPages || 
        (i >= currentPage - delta && i <= currentPage + delta)
      ) {
        pages.push(i);
      } else if (
        (i === currentPage - delta - 1) || 
        (i === currentPage + delta + 1)
      ) {
        pages.push("...");
      }
    }
    return pages.filter((v, i, a) => v !== "..." || a[i-1] !== "...");
  };


  return (
    <div className="max-w-6xl mx-auto space-y-4 md:space-y-8 pt-0 md:pt-6 pb-20 text-left px-0 md:px-4">
      {/* Input Form Card */}
      <Card className="border-none md:border-2 border-[var(--card-border)] shadow-premium bg-[var(--card-bg-glass)] backdrop-blur-md rounded-none md:rounded-[2.5rem] overflow-hidden">
        <CardHeader className="px-4 py-2 md:p-6 md:pb-3 border-b border-[var(--card-border)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-0.5 text-left">
              <CardTitle className="text-2xl md:text-3xl font-black text-[var(--text-vibrant)] tracking-tight">Chi phí hàng tháng</CardTitle>
              <p className="text-[var(--text-muted)] text-xs md:text-sm font-medium">Nhập hóa đơn và chỉ số điện nước</p>
            </div>
            <Button 
              onClick={addCustomExpense}
              className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-bold px-6 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all flex items-center gap-2"
            >
              <PlusCircle size={18} />
              Thêm mới
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-4 md:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-10">
            {/* Column 1: Core Expenses */}
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 items-end">
                {/* Rent Input - Takes 50% on Desktop */}
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase text-[var(--label-color)] ml-1">Tiền phòng (VNĐ)</Label>
                  <div className="relative group">
                    <Input
                      type="text"
                      value={formatCurrency(billForm.rent)}
                      onChange={(e) => handleInputChange("rent", e.target.value)}
                      className="h-12 bg-[var(--input-bg)] border-2 border-[var(--card-border)] focus:border-[var(--btn-primary)] focus:bg-white dark:focus:bg-slate-900 rounded-xl font-bold text-lg pl-3 pr-10 transition-all"
                    />
                    <Home className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#0096d6]" size={18} />
                  </div>
                </div>

                {/* Month/Year Input - Split the remaining 50% */}
                <div className="grid grid-cols-2 gap-3 md:gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase text-[var(--label-color)] ml-1">Tháng</Label>
                    <Select value={selectedMonth.toString()} onValueChange={(v) => { play('click'); setSelectedMonth(parseInt(v)); }}>
                      <SelectTrigger className="w-full h-12 bg-[var(--input-bg)] border-2 border-[var(--card-border)] rounded-xl font-bold text-[var(--text-vibrant)] text-base px-2 text-center">
                        <SelectValue placeholder="Tháng" />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-none shadow-2xl">
                        {months.map((m, i) => (
                          <SelectItem key={i} value={i.toString()} className="font-bold py-2 text-sm">{m}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase text-[var(--label-color)] ml-1">Năm</Label>
                    <Select value={selectedYear.toString()} onValueChange={(v) => { play('click'); setSelectedYear(parseInt(v)); }}>
                      <SelectTrigger className="w-full h-12 bg-[var(--input-bg)] border-2 border-[var(--card-border)] rounded-xl font-bold text-slate-700 dark:text-slate-300 text-base px-2 text-center">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-none shadow-2xl">
                        {years.map(y => (
                          <SelectItem key={y} value={y.toString()} className="font-bold py-2 text-sm">{y}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase text-[var(--label-color)] ml-1">Internet</Label>
                  <div className="relative group">
                    <Input
                      type="text"
                      value={formatCurrency(billForm.internet)}
                      onChange={(e) => handleInputChange("internet", e.target.value)}
                      className="h-12 bg-[var(--input-bg)] border-2 border-[var(--card-border)] focus:border-[var(--btn-primary)] focus:bg-white dark:focus:bg-slate-900 rounded-xl font-medium px-4 transition-all"
                    />
                    <Wifi className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#0096d6]" size={16} />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase text-[var(--label-color)] ml-1">Rác</Label>
                  <div className="relative group">
                    <Input
                      type="text"
                      value={formatCurrency(billForm.trash)}
                      onChange={(e) => handleInputChange("trash", e.target.value)}
                      className="h-12 bg-[var(--input-bg)] border-2 border-[var(--card-border)] focus:border-[var(--btn-primary)] focus:bg-white dark:focus:bg-slate-900 rounded-xl font-medium px-4 transition-all"
                    />
                    <Trash2 className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#0096d6]" size={16} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase text-[var(--label-color)] ml-1">Mục khác (VNĐ)</Label>
                  <div className="relative group">
                    <Input
                      type="text"
                      value={formatCurrency(billForm.other)}
                      onChange={(e) => handleInputChange("other", e.target.value)}
                      className="pl-10 h-12 bg-[var(--input-bg)] border-2 border-[var(--card-border)] focus:border-[var(--btn-primary)] focus:bg-white dark:focus:bg-slate-900 rounded-xl font-bold text-lg transition-all"
                    />
                    <Plus className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-[#0096d6]" size={18} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase text-[var(--label-color)] ml-1">Ghi chú</Label>
                  <Input
                    placeholder="..."
                    value={billForm.note}
                    onChange={(e) => setBillForm({ ...billForm, note: e.target.value })}
                    className="h-12 bg-[var(--input-bg)] border-2 border-[var(--card-border)] focus:border-[var(--btn-primary)] focus:bg-white dark:focus:bg-slate-900 rounded-xl font-medium px-4 transition-all md:text-center"
                  />
                </div>
              </div>

              {/* Custom Expenses Area */}
              {billForm.customExpenses.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-[var(--card-border)] animate-in fade-in slide-in-from-top-4 duration-300">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-sky-500 ml-1">Chi phí bổ sung</p>
                  {billForm.customExpenses.map((expense) => (
                    <div key={expense.id} className="p-4 bg-sky-500/5 rounded-2xl border border-sky-500/10 space-y-3 relative group animate-in zoom-in-95 duration-200">
                      <div className="flex items-center justify-between gap-2 border-b border-sky-500/10 pb-2">
                        <div className="flex-1">
                          <Input
                            placeholder="NHẤN ĐỂ ĐẶT TÊN CHI PHÍ (VÍ DỤ: SỬA XE)"
                            value={expense.name}
                            onChange={(e) => updateCustomExpense(expense.id, "name", e.target.value.toUpperCase())}
                            className="h-auto p-0 bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0 font-black text-sky-600 text-[11px] tracking-widest placeholder:text-sky-400/5"
                          />
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => { play('click'); setDeleteConfirmId(expense.id); }}
                          className="text-rose-400 hover:text-rose-600 hover:bg-rose-500/10 h-7 w-7 rounded-lg transition-colors"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-black uppercase text-sky-600/40 ml-1 tracking-wider">Số tiền</Label>
                          <Input
                            type="text"
                            value={formatCurrency(expense.amount)}
                            onChange={(e) => updateCustomExpense(expense.id, "amount", parseCurrency(e.target.value))}
                            className="h-10 bg-white/50 dark:bg-slate-900/50 border-sky-200/50 dark:border-sky-500/20 rounded-xl font-bold text-sky-600 focus:border-sky-500/50 transition-all"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-black uppercase text-sky-600/40 ml-1 tracking-wider">Ghi chú</Label>
                          <Input
                            placeholder="..."
                            value={expense.note}
                            onChange={(e) => updateCustomExpense(expense.id, "note", e.target.value)}
                            className="h-10 bg-white/50 dark:bg-slate-900/50 border-sky-200/50 dark:border-sky-500/20 rounded-xl font-medium italic focus:border-sky-500/50 transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Column 2: Utilities */}
            <div className="space-y-6">
              <div className="p-6 bg-[var(--electricity-bg)] rounded-[2rem] border-2 border-amber-200/50 dark:border-amber-800/30 shadow-sm transition-all hover:shadow-md">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                    <Zap size={16} className="text-amber-600" />
                  </div>
                  <span className="font-bold text-amber-900 dark:text-amber-400 uppercase text-xs tracking-wider">Tiền điện</span>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-amber-700/70 uppercase text-center block w-full tracking-tighter">Số cũ</Label>
                    <Input value={formatCurrency(billForm.elecOld)} onChange={(e) => handleInputChange("elecOld", e.target.value)} className="h-12 bg-white/80 dark:bg-slate-950 border-2 border-amber-200/50 focus:border-amber-400 rounded-xl font-bold text-center text-base shadow-sm transition-all" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-amber-700/70 uppercase text-center block w-full tracking-tighter">Số mới</Label>
                    <Input value={formatCurrency(billForm.elecNew)} onChange={(e) => handleInputChange("elecNew", e.target.value)} className="h-12 bg-white/80 dark:bg-slate-950 border-2 border-amber-200/50 focus:border-amber-400 rounded-xl font-bold text-center text-base shadow-sm transition-all" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-amber-700/70 uppercase text-center block w-full tracking-tighter">Giá</Label>
                    <Input value={formatCurrency(billForm.elecPrice)} onChange={(e) => handleInputChange("elecPrice", e.target.value)} className="h-12 bg-white/80 dark:bg-slate-950 border-2 border-amber-200/50 focus:border-amber-400 rounded-xl font-bold text-center text-sm shadow-sm transition-all" />
                  </div>
                </div>
              </div>

              <div className="p-6 bg-[var(--water-bg)] rounded-[2rem] border-2 border-blue-200/50 dark:border-blue-800/30 shadow-sm transition-all hover:shadow-md">
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                    <Droplets size={16} className="text-blue-600" />
                  </div>
                  <span className="font-bold text-blue-900 dark:text-blue-400 uppercase text-xs tracking-wider">Tiền nước</span>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-blue-700/70 uppercase text-center block w-full tracking-tighter">Số cũ</Label>
                    <Input value={formatCurrency(billForm.waterOld)} onChange={(e) => handleInputChange("waterOld", e.target.value)} className="h-12 bg-white/80 dark:bg-slate-950 border-2 border-blue-200/50 focus:border-blue-400 rounded-xl font-bold text-center text-base shadow-sm transition-all" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-blue-700/70 uppercase text-center block w-full tracking-tighter">Số mới</Label>
                    <Input value={formatCurrency(billForm.waterNew)} onChange={(e) => handleInputChange("waterNew", e.target.value)} className="h-12 bg-white/80 dark:bg-slate-950 border-2 border-blue-200/50 focus:border-blue-400 rounded-xl font-bold text-center text-base shadow-sm transition-all" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-blue-700/70 uppercase text-center block w-full tracking-tighter">Giá</Label>
                    <Input value={formatCurrency(billForm.waterPrice)} onChange={(e) => handleInputChange("waterPrice", e.target.value)} className="h-12 bg-white/80 dark:bg-slate-950 border-2 border-blue-200/50 focus:border-blue-400 rounded-xl font-bold text-center text-sm shadow-sm transition-all" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Button
            onClick={() => { play('save'); handleSaveBill(); }}
            className="w-full h-14 mt-6 bg-[var(--btn-primary)] hover:opacity-90 text-white rounded-2xl font-bold text-lg shadow-lg shadow-[var(--btn-primary)]/20 transition-all active:scale-[0.98]"
          >
            <Save className="mr-2" size={20} /> Lưu hóa đơn tháng {selectedMonth + 1}/{selectedYear}
          </Button>
        </CardContent>
      </Card>

      {/* History Section Grouped by Month */}
      <div className="space-y-4 pt-0">
        <h2 className="text-2xl font-bold text-[var(--heading-color)] px-2 transition-colors duration-500">
          Lịch sử hóa đơn
        </h2>

        <div className="space-y-4">
          {paginatedGroups.map((group, index) => {
            const actualIndex = startIndex + index;
            const prevGroup = groupedExpenses[actualIndex + 1];
            const diff = prevGroup ? group.total - prevGroup.total : 0;

             const isExpanded = expandedGroups.has(`${group.month}-${group.year}`);

            return (
              <div key={`${group.month}-${group.year}`} className="bg-[var(--card-bg-glass)] backdrop-blur-md rounded-none md:rounded-[2.5rem] shadow-premium overflow-hidden border-none md:border-2 border-[var(--card-border)]">
                {/* Month Header */}
                <div 
                  className="p-4 md:p-6 bg-gradient-to-r from-[#0284c7] to-[#0369a1] flex items-center justify-between gap-4 cursor-pointer select-none active:brightness-90 transition-all"
                  onClick={() => toggleGroup(`${group.month}-${group.year}`)}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex flex-col items-center justify-center text-white shadow-inner relative">
                      <span className="font-black text-3xl leading-none mt-1">{group.month + 1}</span>
                      <span className="text-[10px] font-black opacity-80 uppercase tracking-widest mt-0.5">{group.year}</span>
                    </div>
                    <div>
                      {prevGroup && (
                        <p className={cn(
                          "font-bold text-[10px] md:text-xs uppercase tracking-wider",
                          diff > 0 ? "text-rose-300" : diff < 0 ? "text-emerald-300" : "text-blue-200/60"
                        )}>
                          {diff === 0 ? "▬ Không đổi" :
                            (diff > 0 ? "▲ Tăng " : "▼ Giảm ") + formatCurrency(Math.abs(diff)) + "đ"}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-blue-100 uppercase tracking-widest mb-0.5 opacity-60">Tổng cộng</p>
                      <p className="text-xl md:text-3xl font-extrabold text-white tracking-tighter drop-shadow-md">
                        {formatCurrency(group.total)}
                        <span className="text-sm ml-1 opacity-60">đ</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 ml-2" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleGroup(`${group.month}-${group.year}`)}
                        className={cn(
                          "w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all shadow-sm active:scale-90",
                          isExpanded && "rotate-180"
                        )}
                      >
                        <ChevronDown size={18} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(group.month, group.year)}
                        className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all shadow-sm active:scale-90"
                      >
                        <Pencil size={18} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => confirmDelete(group)}
                        className="w-10 h-10 rounded-xl bg-white/10 hover:bg-rose-500/30 text-white hover:text-rose-100 transition-all shadow-sm active:scale-90"
                      >
                        <Trash2 size={18} />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Items List - Collapsible */}
                <div className={cn(
                  "bg-transparent transition-all duration-300 ease-in-out overflow-hidden",
                  isExpanded ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
                )}>
                  <div>
                    {group.items
                      .sort((a, b) => (categoryOrder[a.category] || 99) - (categoryOrder[b.category] || 99))
                      .map((item) => (
                        <div key={item.id} className="px-4 py-3 md:px-6 md:py-4 flex items-center justify-between hover:bg-[var(--item-hover-bg)] transition-colors border-b border-[var(--card-border)] last:border-none">
                          <div className="flex items-center gap-4">
                            <div>
                              <p className={cn("font-bold text-sm md:text-lg leading-none mb-1", categoryColors[item.category] || "text-sky-500")}>{item.category}</p>
                              {item.note && (
                                <p className="text-[10px] md:text-xs font-bold text-[var(--text-muted)] uppercase tracking-wide leading-relaxed italic line-clamp-2 mt-1 opacity-70 md:text-center">
                                  {item.note}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <p className={cn("font-bold text-base md:text-xl", categoryColors[item.category] || "text-sky-500")}>{formatCurrency(item.amount)}đ</p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Floating Pagination for Mobile - Above Bottom Nav */}
        {totalPages > 1 && (
          <div className="md:hidden fixed bottom-16 left-0 right-0 z-30 px-4 py-3 bg-gradient-to-t from-white/95 to-white/60 dark:from-slate-900/95 dark:to-slate-900/60 backdrop-blur-md flex items-center justify-center border-t border-slate-200/50 dark:border-white/5">
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                disabled={currentPage === 1}
                onClick={() => { play('click'); setCurrentPage(p => Math.max(1, p - 1)); }}
                className="w-8 h-8 rounded-lg"
              >
                <ChevronLeft size={16} />
              </Button>
              
              <div className="flex items-center gap-0.5">
                {getPageNumbers().map((num, i) => (
                  num === "..." ? (
                    <span key={`ellipsis-${i}`} className="px-1 text-slate-400 text-xs font-bold">...</span>
                  ) : (
                    <Button
                      key={`page-${num}`}
                      variant={currentPage === num ? "default" : "ghost"}
                      onClick={() => { play('click'); setCurrentPage(num as number); }}
                      className={cn(
                        "w-8 h-8 p-0 text-xs font-black rounded-lg transition-all",
                        currentPage === num 
                          ? "bg-[#0096d6] text-white shadow-md shadow-blue-500/20" 
                          : "text-slate-600 dark:text-slate-400"
                      )}
                    >
                      {num}
                    </Button>
                  )
                ))}
              </div>

              <Button
                variant="ghost"
                size="icon"
                disabled={currentPage === totalPages}
                onClick={() => { play('click'); setCurrentPage(p => Math.min(totalPages, p + 1)); }}
                className="w-8 h-8 rounded-lg"
              >
                <ChevronRight size={16} />
              </Button>
            </div>
          </div>
        )}

        {/* Desktop Pagination - Inline */}
        {totalPages > 1 && (
          <div className="hidden md:flex items-center justify-center gap-2 mt-8 pb-4">
             <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => { play('click'); setCurrentPage(p => Math.max(1, p - 1)); }}
                className="gap-2 font-bold rounded-xl"
              >
                <ChevronLeft size={16} /> Trước
              </Button>
              <div className="flex items-center gap-1">
                 {getPageNumbers().map((num, i) => (
                   num === "..." ? (
                     <span key={`ell-${i}`} className="px-2 text-slate-400">...</span>
                   ) : (
                     <Button
                       key={`p-${num}`}
                       variant={currentPage === num ? "default" : "outline"}
                       onClick={() => { play('click'); setCurrentPage(num as number); }}
                       className={cn(
                         "w-10 h-10 p-0 font-black rounded-xl",
                         currentPage === num && "bg-[#0096d6] shadow-lg shadow-blue-500/20"
                       )}
                     >
                       {num}
                     </Button>
                   )
                 ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => { play('click'); setCurrentPage(p => Math.min(totalPages, p + 1)); }}
                className="gap-2 font-bold rounded-xl"
              >
                Kế tiếp <ChevronRight size={16} />
              </Button>
          </div>
        )}
      </div>

      <Dialog open={deleteConfirm.isOpen} onOpenChange={(open) => !open && setDeleteConfirm({ isOpen: false, group: null })}>
        <DialogContent className="sm:max-w-[425px] bg-slate-900/95 backdrop-blur-xl border border-white/10 text-white rounded-[2.5rem] p-8 shadow-2xl">
          <DialogHeader className="items-center">
            <div className="w-16 h-16 rounded-full bg-rose-500/10 flex items-center justify-center mb-4">
              <Trash2 className="w-8 h-8 text-rose-500" />
            </div>
            <DialogTitle className="text-2xl font-black text-center">Xác nhận xóa?</DialogTitle>
            <DialogDescription className="text-slate-400 text-center text-base mt-2">
              Bạn có chắc chắn muốn xóa hóa đơn tháng <span className="text-white font-bold">{deleteConfirm.group?.month + 1}/{deleteConfirm.group?.year}</span>? Hành động này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-row gap-3 mt-8">
            <Button
              variant="ghost"
              onClick={() => { play('click'); setDeleteConfirm({ isOpen: false, group: null }); }}
              className="flex-1 h-12 rounded-xl border border-white/10 hover:bg-white/5 text-white font-bold transition-all"
            >
              Hủy
            </Button>
            <Button
              onClick={handleConfirmedDelete}
              className="flex-1 h-12 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black shadow-lg shadow-rose-900/20 transition-all"
            >
              Xác nhận xóa
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteConfirmId} onOpenChange={(open) => !open && setDeleteConfirmId(null)}>
        <DialogContent className="max-w-[320px] rounded-[2rem] p-6 text-center">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-slate-900 dark:text-white">Xác nhận xóa</DialogTitle>
            <DialogDescription className="text-slate-500 dark:text-slate-400 pt-2 font-medium">
              Bạn có chắc chắn muốn xóa chi phí này không?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-row gap-3 mt-6">
            <Button 
              variant="ghost" 
              onClick={() => { play('click'); setDeleteConfirmId(null); }}
              className="flex-1 rounded-xl font-bold h-11"
            >
              Hủy
            </Button>
            <Button 
              variant="destructive"
              onClick={() => {
                play('delete');
                if (deleteConfirmId) {
                  removeCustomExpense(deleteConfirmId);
                  setDeleteConfirmId(null);
                }
              }}
              className="flex-1 rounded-xl font-bold h-11 shadow-lg shadow-rose-500/20"
            >
              Xác nhận
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
