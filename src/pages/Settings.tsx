import { useState, useEffect } from "react";
import { useBudgets } from "@/hooks/useBudgets";
import { useCategories } from "@/hooks/useCategories";
import { useExpenses } from "@/hooks/useExpenses";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { 
  Lock, 
  Plus, 
  X, 
  Tag, 
  PiggyBank, 
  Home, 
  Utensils, 
  Zap, 
  Car,
  TrendingDown
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function Settings() {
  const currentMonthStr = format(new Date(), "yyyy-MM");
  const { budget, setBudget } = useBudgets(currentMonthStr);
  const { categories, addCategory, removeCategory } = useCategories();
  const { expenses } = useExpenses();
  const { isAuthenticated, user } = useAuth();
  const { profile } = useProfile();
  
  const [limit, setLimit] = useState<number>(0);
  const [newCat, setNewCat] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (budget) {
      setLimit(budget.limit);
    }
  }, [budget]);

  // Calculations for categories
  const monthData = expenses?.find(e => format(e.date.toDate(), "yyyy-MM") === currentMonthStr);

  const totalSpent = monthData?.total || 0;
  const remainingTotal = (budget?.limit || 0) - totalSpent;
  const spentPercent = budget?.limit ? Math.min(Math.round((totalSpent / budget.limit) * 100), 100) : 0;

  const handleSaveBudget = async () => {
    if (!isAuthenticated) return;
    try {
      setIsSaving(true);
      await setBudget(limit);
      alert("Đã cập nhật ngân sách thành công!");
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const getIcon = (category: string) => {
    switch (category) {
      case "Tiền phòng": case "Chi phí": return <Home size={18} />;
      case "Điện": case "Điện nước": return <Zap size={18} />;
      case "Ăn uống": return <Utensils size={18} />;
      case "Di chuyển": return <Car size={18} />;
      default: return <Tag size={18} />;
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 py-6 animate-in fade-in duration-500 text-left pb-20">
      <header className="space-y-1">
        <h1 className="text-4xl font-extrabold text-primary-mint dark:text-white">Xin chào, {profile?.fullName?.split(' ')[0] || user?.displayName?.split(' ')[0] || 'Minh'}!</h1>
        <p className="text-slate-500 font-medium">Hôm nay bạn đang kiểm soát tốt ngân sách của mình.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Total Budget Card */}
        <Card className="border-none shadow-premium bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Tổng ngân sách còn lại</p>
                <div className="text-3xl font-extrabold text-slate-800 dark:text-white">
                  {remainingTotal.toLocaleString()}đ
                </div>
              </div>
              <div className="w-12 h-12 bg-primary-mint-bg rounded-2xl flex items-center justify-center text-primary-mint">
                <PiggyBank size={24} />
              </div>
            </div>

            <div className="flex justify-between text-xs font-bold pt-4">
              <span className="text-slate-400">Đã chi tiêu</span>
              <span className="text-slate-800 dark:text-white">{totalSpent.toLocaleString()}đ</span>
            </div>
            
            <div className="h-3 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
               <div 
                 className="h-full bg-primary-mint transition-all duration-1000" 
                 style={{ width: `${spentPercent}%` }}
               />
            </div>
            <p className="text-[10px] text-slate-400 italic text-center">Bạn đã sử dụng {spentPercent}% hạn mức tháng này</p>
          </div>
        </Card>

        {/* Category Budget Grid (Top 4) */}
        <div className="lg:col-span-2 grid gap-6 sm:grid-cols-2">
          {categories.slice(0, 4).map((cat) => {
            let catSpent = 0;
            if (monthData) {
              const name = cat.name.toLowerCase();
              if (name.includes("phòng") || name.includes("nhà")) catSpent = monthData.rent;
              else if (name.includes("điện")) catSpent = (monthData.elecNew - monthData.elecOld) * monthData.elecPrice;
              else if (name.includes("nước")) catSpent = (monthData.waterNew - monthData.waterOld) * monthData.waterPrice;
              else if (name.includes("internet")) catSpent = monthData.internet;
              else if (name.includes("rác")) catSpent = monthData.trash;
              else if (name.includes("khác")) catSpent = monthData.other;
            }
            const mockLimit = 5000000; // Mock limit per category
            const percent = Math.min(Math.round((catSpent / mockLimit) * 100), 100);
            return (
              <Card key={cat.id} className="border-none shadow-premium bg-white dark:bg-slate-900 p-6 rounded-[2rem] flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-600">
                      {getIcon(cat.name)}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 dark:text-white text-sm">{cat.name}</h4>
                      <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Cố định</span>
                    </div>
                  </div>
                  <span className={cn("text-xs font-bold", percent > 90 ? "text-rose-500" : "text-primary-mint")}>{percent}%</span>
                </div>
                
                <div className="space-y-2">
                   <div className="flex justify-between text-[10px] font-bold text-slate-400">
                    <span>Đã dùng {catSpent.toLocaleString()}đ</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className={cn("h-full transition-all duration-1000", percent > 90 ? "bg-rose-500" : "bg-primary-mint")} 
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Motivation Banner */}
      <div className="relative h-64 rounded-[3rem] overflow-hidden shadow-2xl group cursor-pointer">
        <img 
          src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=1200" 
          alt="Motivation" 
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col items-center justify-center text-center p-8">
          <h2 className="text-3xl font-extrabold text-white mb-2">Tiết kiệm là bước đầu của tự do</h2>
          <p className="text-white/80 font-medium max-w-md">Bạn đang làm rất tốt! Hãy duy trì thói quen này để đạt được mục tiêu tài chính nhanh hơn.</p>
        </div>
      </div>

      {/* Settings Sections (Budget Limit & Category Management) */}
      <section className="grid gap-6 md:grid-cols-2">
        {/* Set Budget */}
        <Card className="border-none shadow-premium bg-white dark:bg-slate-900 rounded-[2.5rem]">
          <CardContent className="p-8 space-y-6">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <TrendingDown size={20} className="text-primary-mint" /> Cài đặt hạn mức
            </h3>
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase text-slate-400">Ngân sách hàng tháng (VNĐ)</Label>
              <div className="flex gap-2">
                <Input 
                  type="number" 
                  value={limit}
                  onChange={e => setLimit(Number(e.target.value))}
                  className="h-12 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold"
                  disabled={!isAuthenticated}
                />
                <Button onClick={handleSaveBudget} className="h-12 bg-primary-mint rounded-2xl px-6 font-bold" disabled={!isAuthenticated || isSaving}>
                  Lưu
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Categories */}
        <Card className="border-none shadow-premium bg-white dark:bg-slate-900 rounded-[2.5rem]">
          <CardContent className="p-8 space-y-6">
            <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Tag size={20} className="text-primary-mint" /> Quản lý danh mục
            </h3>
            <div className="flex gap-2">
              <Input 
                placeholder="Thêm danh mục mới..." 
                value={newCat}
                onChange={e => setNewCat(e.target.value)}
                className="h-12 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold"
                disabled={!isAuthenticated}
              />
              <Button onClick={() => { addCategory(newCat); setNewCat(""); }} className="h-12 bg-slate-900 dark:bg-white dark:text-slate-900 rounded-2xl px-4" disabled={!isAuthenticated}>
                <Plus size={20} />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              {categories.map((cat) => (
                <div key={cat.id} className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-[11px] font-bold">
                  {cat.name}
                  {isAuthenticated && (
                    <button onClick={() => removeCategory(cat.id)} className="text-slate-300 hover:text-red-500">
                      <X size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {!isAuthenticated && (
        <div className="flex items-center gap-3 p-5 bg-amber-50 dark:bg-amber-900/20 rounded-3xl text-amber-700 dark:text-amber-400 text-sm font-bold border border-amber-100 dark:border-amber-900/40 shadow-sm">
          <Lock size={18} /> Đăng nhập Admin để thay đổi cấu hình hệ thống.
        </div>
      )}
    </div>
  );
}
