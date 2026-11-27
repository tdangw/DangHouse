import React, { useState } from "react";
import { useEvents, type CalendarEvent } from "@/hooks/useEvents";
import { format, isSameDay } from "date-fns";
import { vi } from "date-fns/locale";
import { Calendar as CalendarUI } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Bell, Calendar as CalendarIcon, StickyNote, Trash2 } from "lucide-react";
import { Timestamp } from "firebase/firestore";
import { cn } from "@/lib/utils";

export default function Calendar() {
  const { events, isLoading, addEvent, deleteEvent } = useEvents();
  const { isAuthenticated } = useAuth();
  const [date, setDate] = useState<Date | undefined>(new Date());
  
  // Form State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: "",
    description: "",
    type: "event" as CalendarEvent['type'],
  });

  const selectedDayEvents = events?.filter(e => 
    date && isSameDay(e.date.toDate(), date)
  ) || [];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    try {
      await addEvent({
        ...newEvent,
        date: Timestamp.fromDate(date)
      });
      setIsAddOpen(false);
      setNewEvent({ title: "", description: "", type: "event" });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 text-left">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight font-outfit dark:text-white">Lịch & Kế hoạch</h1>
          <p className="text-slate-500">Quản lý ngày đóng tiền và các sự kiện trong phòng.</p>
        </div>
        
        {isAuthenticated && (
          <Button 
            className="gap-2 bg-slate-900 dark:bg-white dark:text-slate-900 shadow-lg w-full md:w-auto"
            onClick={() => setIsAddOpen(true)}
          >
            <Plus size={18} />
            Thêm kế hoạch
          </Button>
        )}

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogContent className="sm:max-w-[425px] dark:bg-slate-900 dark:border-slate-800">
            <DialogHeader>
              <DialogTitle className="dark:text-white">Thêm kế hoạch mới</DialogTitle>
              <DialogDescription className="dark:text-slate-400">
                Nhập thông tin cho sự kiện hoặc kế hoạch mới của bạn.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title" className="dark:text-slate-300">Tiêu đề</Label>
                <Input 
                  id="title" 
                  value={newEvent.title}
                  onChange={e => setNewEvent({...newEvent, title: e.target.value})}
                  placeholder="Ví dụ: Đóng tiền phòng"
                  className="dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type" className="dark:text-slate-300">Loại</Label>
                <select 
                  id="type"
                  className="w-full h-10 rounded-md border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-white px-3 py-2 text-sm"
                  value={newEvent.type}
                  onChange={e => setNewEvent({...newEvent, type: e.target.value as any})}
                >
                  <option value="expense_due">Đến hạn chi tiêu</option>
                  <option value="event">Sự kiện phòng</option>
                  <option value="note">Ghi chú kế hoạch</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="desc" className="dark:text-slate-300">Chi tiết</Label>
                <Input 
                  id="desc" 
                  value={newEvent.description}
                  onChange={e => setNewEvent({...newEvent, description: e.target.value})}
                  className="dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="Thêm mô tả..."
                />
              </div>
              <div className="pt-2 text-sm text-slate-500">
                Ngày: {date ? format(date, "PPP", { locale: vi }) : "Chọn một ngày trước"}
              </div>
              <DialogFooter>
                <Button type="submit" className="w-full bg-slate-900 dark:bg-white dark:text-slate-900">Lưu kế hoạch</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-[auto_1fr]">
        <Card className="border-none shadow-sm p-4 h-fit flex justify-center dark:bg-slate-900">
          <CalendarUI
            mode="single"
            selected={date}
            onSelect={setDate}
            className="rounded-md border-none dark:text-white"
            locale={vi}
          />
        </Card>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2 font-outfit text-slate-800 dark:text-slate-200">
            Kế hoạch cho ngày {date ? format(date, "dd/MM", { locale: vi }) : "..."}
          </h3>
          
          <div className="space-y-3">
            {isLoading ? (
              <p className="text-slate-400">Đang tải kế hoạch...</p>
            ) : selectedDayEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 bg-white dark:bg-slate-900 rounded-xl border border-dashed dark:border-slate-800 text-slate-400">
                <CalendarIcon className="mb-2 opacity-20" size={48} />
                <p className="text-sm">Không có kế hoạch cho ngày này.</p>
              </div>
            ) : (
              selectedDayEvents.map((event) => (
                <Card key={event.id} className="border-none shadow-sm group overflow-hidden dark:bg-slate-900">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-start gap-4">
                      <div className={cn(
                        "p-2.5 rounded-xl",
                        event.type === 'expense_due' ? "bg-red-50 dark:bg-red-900/20 text-red-600" :
                        event.type === 'note' ? "bg-amber-50 dark:bg-amber-900/20 text-amber-600" :
                        "bg-blue-50 dark:bg-blue-900/20 text-blue-600"
                      )}>
                        {event.type === 'expense_due' ? <Bell size={18} /> : 
                         event.type === 'note' ? <StickyNote size={18} /> : 
                         <CalendarIcon size={18} />}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">{event.title}</h4>
                        <p className="text-xs sm:text-sm text-slate-500">{event.description || "Không có chi tiết"}</p>
                      </div>
                    </div>
                    {isAuthenticated && (
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-slate-400 hover:text-red-500 transition-opacity"
                        onClick={() => deleteEvent(event.id)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
