import React, { useState, useMemo, useEffect } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Trash2, 
  Edit3, 
  X, 
  Check,
  Save,
  Plus,
  StickyNote
} from 'lucide-react';

// Google Fonts - Montserrat
const fontLink = document.createElement('link');
fontLink.href = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap';
fontLink.rel = 'stylesheet';
document.head.appendChild(fontLink);

const App = () => {
  // --- States cho Lịch ---
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [events, setEvents] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [modalInput, setModalInput] = useState("");

  // --- States cho Ghi chú tự do (General Notes) ---
  const [generalNotes, setGeneralNotes] = useState([]);
  const [newGeneralNote, setNewGeneralNote] = useState("");
  const [selectedColor, setSelectedColor] = useState("#FFF9DB"); // Mặc định vàng nhạt
  const [editingGeneralNoteId, setEditingGeneralNoteId] = useState(null);

  const colors = [
    { name: 'Vàng', value: '#FFF9DB' },
    { name: 'Xanh dương', value: '#D0EBFF' },
    { name: 'Xanh lá', value: '#D3F9D8' },
    { name: 'Hồng', value: '#FFF0F6' },
    { name: 'Tím', value: '#F3F0FF' },
  ];

  // Mảng năm từ 2100 về 2000
  const years = useMemo(() => {
    return Array.from({ length: 2100 - 2000 + 1 }, (_, i) => 2100 - i);
  }, []);

  const months = [
    "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
    "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"
  ];

  const daysOfWeek = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

  const getDateKey = (date) => {
    if (!date) return "";
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const daysInMonth = lastDayOfMonth.getDate();
    let startDay = firstDayOfMonth.getDay();
    startDay = startDay === 0 ? 6 : startDay - 1;

    const days = [];
    for (let i = 0; i < startDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(new Date(year, month, i));
    return days;
  }, [currentDate]);

  // --- Handlers cho Lịch ---
  const handleDayClick = (date) => {
    setSelectedDate(date);
    const dateKey = getDateKey(date);
    if (events[dateKey]) {
      setModalInput(events[dateKey]);
      setIsModalOpen(true);
    }
  };

  const saveQuickEvent = () => {
    if (!noteInput.trim()) return;
    const dateKey = getDateKey(selectedDate);
    setEvents(prev => ({ ...prev, [dateKey]: noteInput }));
    setNoteInput("");
  };

  const updateModalEvent = () => {
    if (!modalInput.trim()) return;
    const dateKey = getDateKey(selectedDate);
    setEvents(prev => ({ ...prev, [dateKey]: modalInput }));
    setIsModalOpen(false);
  };

  const deleteEvent = () => {
    const dateKey = getDateKey(selectedDate);
    const newEvents = { ...events };
    delete newEvents[dateKey];
    setEvents(newEvents);
    setIsModalOpen(false);
  };

  // --- Handlers cho Ghi chú tự do ---
  const saveGeneralNote = () => {
    if (!newGeneralNote.trim()) return;

    if (editingGeneralNoteId) {
      setGeneralNotes(prev => prev.map(note => 
        note.id === editingGeneralNoteId 
          ? { ...note, text: newGeneralNote, color: selectedColor } 
          : note
      ));
      setEditingGeneralNoteId(null);
    } else {
      const note = {
        id: Date.now(),
        text: newGeneralNote,
        color: selectedColor,
      };
      setGeneralNotes(prev => [note, ...prev]);
    }
    setNewGeneralNote("");
  };

  const editGeneralNote = (note) => {
    setNewGeneralNote(note.text);
    setSelectedColor(note.color);
    setEditingGeneralNoteId(note.id);
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  const deleteGeneralNote = (id) => {
    setGeneralNotes(prev => prev.filter(note => note.id !== id));
  };

  return (
    <div className="min-h-screen w-full bg-[#e0f2f1] p-4 md:p-8 font-['Montserrat'] flex flex-col items-center bg-[url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=80')] bg-cover bg-fixed bg-center">
      
      {/* KHỐI LỊCH CHÍNH */}
      <div className="max-w-md w-full bg-white/90 backdrop-blur-md rounded-[2rem] shadow-2xl border border-white/50 overflow-hidden mb-8">
        <div className="p-6 pb-0">
          <div className="flex gap-3 mb-6">
            <select 
              value={currentDate.getMonth()} 
              onChange={(e) => setCurrentDate(new Date(currentDate.getFullYear(), parseInt(e.target.value), 1))}
              className="flex-1 bg-[#F0F4F8] border-none rounded-xl px-4 py-2 text-[#102A43] font-semibold outline-none cursor-pointer"
            >
              {months.map((m, i) => <option key={m} value={i}>{m}</option>)}
            </select>
            <select 
              value={currentDate.getFullYear()} 
              onChange={(e) => setCurrentDate(new Date(parseInt(e.target.value), currentDate.getMonth(), 1))}
              className="w-28 bg-[#F0F4F8] border-none rounded-xl px-4 py-2 text-[#102A43] font-semibold outline-none cursor-pointer text-center"
            >
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-4">
            {daysOfWeek.map((day, idx) => (
              <div key={day} className={`text-center text-[10px] font-bold py-2 ${idx === 6 ? 'text-red-500' : 'text-[#486581]'}`}>
                {day}
              </div>
            ))}
            {calendarDays.map((date, idx) => {
              const dateKey = date ? getDateKey(date) : null;
              const hasEvent = dateKey && events[dateKey];
              const isSelected = dateKey === getDateKey(selectedDate);
              const isSunday = idx % 7 === 6;

              return (
                <div 
                  key={idx} 
                  onClick={() => date && handleDayClick(date)}
                  className={`
                    relative aspect-square flex items-center justify-center rounded-xl cursor-pointer transition-all duration-200 text-sm font-semibold
                    ${!date ? 'pointer-events-none' : 'hover:bg-blue-50'}
                    ${isSelected ? 'bg-blue-500 text-white shadow-lg z-10' : 'text-[#102A43]'}
                  `}
                >
                  {date && (
                    <>
                      <span className={`${isSunday && !isSelected ? 'text-red-500' : ''}`}>
                        {date.getDate()}
                      </span>
                      {hasEvent && (
                        <div className={`absolute bottom-1.5 w-1 h-1 rounded-full ${isSelected ? 'bg-white' : 'bg-orange-500'}`}></div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-6 pt-2 border-t border-gray-100 bg-white/50">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-[#486581] uppercase tracking-wider">
              Sự kiện ngày {selectedDate.getDate()}/{selectedDate.getMonth() + 1}
            </span>
          </div>
          
          <div className="relative">
            <textarea
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={events[getDateKey(selectedDate)] ? "Ngày này đã có sự kiện (click để xem)" : "Nhập sự kiện mới..."}
              disabled={!!events[getDateKey(selectedDate)]}
              className={`w-full bg-[#F0F4F8] border-none rounded-2xl p-4 pr-12 text-sm text-[#102A43] outline-none transition-all focus:ring-2 focus:ring-blue-400 resize-none h-24 placeholder:text-gray-400 ${events[getDateKey(selectedDate)] ? 'opacity-60 cursor-not-allowed' : ''}`}
            />
            {!events[getDateKey(selectedDate)] && noteInput.trim() && (
              <button 
                onClick={saveQuickEvent}
                className="absolute bottom-3 right-3 p-2 bg-blue-500 text-white rounded-xl shadow-md hover:bg-blue-600 active:scale-90 transition-all"
              >
                <Save size={18} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KHỐI GHI CHÚ TỰ DO (GENERAL NOTES) */}
      <div className="max-w-md w-full bg-white/90 backdrop-blur-md rounded-[2rem] shadow-2xl border border-white/50 overflow-hidden p-6">
        <div className="flex items-center gap-2 mb-4">
          <StickyNote className="text-orange-500" size={20} />
          <h2 className="text-lg font-bold text-[#102A43]">Ghi chú khác</h2>
        </div>

        {/* Form nhập ghi chú mới */}
        <div className="bg-[#F0F4F8] rounded-2xl p-4 mb-6 shadow-inner">
          <textarea
            value={newGeneralNote}
            onChange={(e) => setNewGeneralNote(e.target.value)}
            placeholder="Nội dung ghi chú cần lưu..."
            className="w-full bg-transparent border-none text-sm text-[#102A43] outline-none resize-none h-20 placeholder:text-gray-400"
          />
          
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200">
            <div className="flex gap-2">
              {colors.map(color => (
                <button
                  key={color.value}
                  onClick={() => setSelectedColor(color.value)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${selectedColor === color.value ? 'border-blue-500 scale-110 shadow-sm' : 'border-transparent hover:scale-105'}`}
                  style={{ backgroundColor: color.value }}
                  title={color.name}
                />
              ))}
            </div>
            <button
              onClick={saveGeneralNote}
              disabled={!newGeneralNote.trim()}
              className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md hover:bg-blue-600 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none"
            >
              {editingGeneralNoteId ? <Check size={16} /> : <Plus size={16} />}
              {editingGeneralNoteId ? "Cập nhật" : "Lưu ngay"}
            </button>
          </div>
        </div>

        {/* Danh sách ghi chú đã lưu */}
        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {generalNotes.length === 0 ? (
            <p className="text-center text-xs text-gray-400 py-4 italic">Chưa có ghi chú nào được lưu</p>
          ) : (
            generalNotes.map(note => (
              <div 
                key={note.id}
                style={{ backgroundColor: note.color }}
                className="p-4 rounded-2xl shadow-sm border border-black/5 group animate-in slide-in-from-bottom-2 duration-300"
              >
                <p className="text-sm text-[#102A43] whitespace-pre-wrap leading-relaxed mb-3">
                  {note.text}
                </p>
                <div className="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => editGeneralNote(note)}
                    className="p-1.5 bg-white/50 rounded-lg text-blue-600 hover:bg-white transition-colors"
                  >
                    <Edit3 size={14} />
                  </button>
                  <button 
                    onClick={() => deleteGeneralNote(note.id)}
                    className="p-1.5 bg-white/50 rounded-lg text-red-500 hover:bg-white transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* MODAL SỰ KIỆN LỊCH */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-[2rem] shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-[#102A43]">Thông tin sự kiện</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 hover:bg-gray-100 rounded-full text-gray-400">
                <X size={20} />
              </button>
            </div>
            
            <div className="mb-4">
              <span className="text-xs font-bold text-blue-500 uppercase tracking-tighter">NGÀY ĐÃ CHỌN</span>
              <p className="text-[#102A43] font-semibold">{selectedDate.getDate()} {months[selectedDate.getMonth()]} {selectedDate.getFullYear()}</p>
            </div>

            <textarea
              value={modalInput}
              onChange={(e) => setModalInput(e.target.value)}
              className="w-full h-32 bg-[#F0F4F8] border-none rounded-2xl p-4 text-sm text-[#102A43] outline-none focus:ring-2 focus:ring-blue-400 resize-none mb-6"
            />

            <div className="flex gap-2">
              <button 
                onClick={deleteEvent}
                className="p-3 bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-colors"
                title="Xóa"
              >
                <Trash2 size={20} />
              </button>
              <button 
                onClick={updateModalEvent}
                className="flex-1 bg-blue-500 text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition-colors shadow-lg shadow-blue-100 flex items-center justify-center gap-2"
              >
                <Check size={18} /> Cập nhật
              </button>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-3 bg-gray-100 text-gray-500 font-bold rounded-xl hover:bg-gray-200 transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;