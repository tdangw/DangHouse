import { useState, useMemo, useRef } from "react";
import { useNotes } from "@/hooks/useNotes";
import { useSfx } from "@/hooks/useSfx";
import { Timestamp, writeBatch, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { isSameDay, format } from "date-fns";
import {
  Trash2, 
  Edit3, 
  X, 
  Check,
  Save,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Pin,
  ArrowUp,
  ArrowDown,
  Pen,
  Palette,
  RotateCcw,
  ListTodo,
  Circle,
  ListOrdered,
  Bold,
  Italic,
  Underline,
  Type
} from "lucide-react";
import { cn } from "@/lib/utils";




export default function Notes() {
  const { notes, addNote, updateNote, deleteNote } = useNotes();
  const { play } = useSfx();

  // --- States cho Lịch ---
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [modalInput, setModalInput] = useState("");
  const [editingCalendarNoteId, setEditingCalendarNoteId] = useState<string | null>(null);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isMonthDropdownOpen, setIsMonthDropdownOpen] = useState(false);

  // --- Checklist Logic ---
  const toggleChecklistItem = (note: any, lineIdx: number) => {
    const lines = note.content.split('\n');
    const line = lines[lineIdx];
    
    let newLine = line;
    if (line.trim().startsWith('[ ]')) newLine = line.replace('[ ]', '[x]');
    else if (line.trim().startsWith('[x]')) newLine = line.replace('[x]', '[ ]');
    else if (line.trim().startsWith('( )')) newLine = line.replace('( )', '(x)');
    else if (line.trim().startsWith('(x)')) newLine = line.replace('(x)', '( )');
    
    if (newLine !== line) {
      lines[lineIdx] = newLine;
      updateNote({ id: note.id, content: lines.join('\n') });
      play('click');
    }
  };

  const renderFormattedText = (text: string) => {
    if (!text) return null;
    
    // Simple parser for <b>, <i>, <u>, and <span style="font-size:Xpx">
    // We'll use dangerouslySetInnerHTML for simplicity, but we should be careful.
    // For a more robust React way, we could parse into elements, but this is a quick WOW.
    return (
      <span 
        dangerouslySetInnerHTML={{ __html: text }} 
      />
    );
  };
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const [activeListMenu, setActiveListMenu] = useState<'main' | 'edit' | null>(null);

  // --- Automatic List Continuation Logic ---
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    content: string,
    setContent: (val: string) => void
  ) => {
    if (e.key === 'Enter') {
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      
      const beforeCursor = content.substring(0, start);
      const lines = beforeCursor.split('\n');
      const currentLine = lines[lines.length - 1];
      
      const squareMatch = currentLine.match(/^(\s*)\[[ x]\]\s*(.*)/);
      const circleMatch = currentLine.match(/^(\s*)\([ x)]\)\s*(.*)/);
      const numberMatch = currentLine.match(/^(\s*)(\d+)\.\s*(.*)/);
      
      let prefix = '';
      let isLineEmpty = false;
      
      if (squareMatch) {
        prefix = '[ ] ';
        isLineEmpty = !squareMatch[2].trim();
      } else if (circleMatch) {
        prefix = '( ) ';
        isLineEmpty = !circleMatch[2].trim();
      } else if (numberMatch) {
        const nextNum = parseInt(numberMatch[2]) + 1;
        prefix = `${nextNum}. `;
        isLineEmpty = !numberMatch[3].trim();
      }
      
      if (prefix) {
        e.preventDefault();
        if (isLineEmpty) {
          // Remove prefix on empty line
          const newContent = content.substring(0, start - currentLine.length) + content.substring(end);
          setContent(newContent);
          setTimeout(() => {
            textarea.selectionStart = textarea.selectionEnd = start - currentLine.length;
          }, 0);
        } else {
          // Continue list
          const newContent = content.substring(0, start) + '\n' + prefix + content.substring(end);
          setContent(newContent);
          setTimeout(() => {
            textarea.selectionStart = textarea.selectionEnd = start + 1 + prefix.length;
          }, 0);
        }
      }
    }
  };

  // --- States cho Ghi chú tự do (General Notes) ---
  const [newGeneralNote, setNewGeneralNote] = useState("");
  const [selectedColor, setSelectedColor] = useState("#FFF9DB"); // Mặc định vàng nhạt
  const [selectedFontColor, setSelectedFontColor] = useState("#102A43"); // Mặc định chữ xanh đậm
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteContent, setEditingNoteContent] = useState("");
  const [editingNoteTitle, setEditingNoteTitle] = useState("");
  const [editingNoteColor, setEditingNoteColor] = useState("#FFF9DB");
  const [editingFontColor, setEditingFontColor] = useState("#102A43");
  const [editingFontSize, setEditingFontSize] = useState<number>(14);
  const [isFontSizeOpen, setIsFontSizeOpen] = useState(false);
  const [editingIsBold, setEditingIsBold] = useState(false);
  const [editingIsItalic, setEditingIsItalic] = useState(false);
  const [editingIsUnderline, setEditingIsUnderline] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [deleteNoteConfirmId, setDeleteNoteConfirmId] = useState<string | null>(null);
  const [reorderingNoteId, setReorderingNoteId] = useState<string | null>(null);
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [tempTitle, setTempTitle] = useState("");
  const pressTimer = useRef<number | ReturnType<typeof setTimeout> | null>(null);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // Mảng năm: hiển thị 20 năm trước và 20 năm sau năm hiện tại
  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 41 }, (_, i) => currentYear - 20 + i);
  }, []);

  const months = [
    "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4", "Tháng 5", "Tháng 6",
    "Tháng 7", "Tháng 8", "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12"
  ];

  const daysOfWeek = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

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

  // Lấy dữ liệu từ Firebase
  const calendarNotes = notes?.filter(n => n.isCalendarNote) || [];
  const generalNotes = useMemo(() => {
    return (notes?.filter(n => !n.isCalendarNote) || []).sort((a, b) => {
      // 1. Pinned first
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      
      // 2. Order logic - handle undefined consistently
      const orderA = a.order !== undefined ? a.order : 999999;
      const orderB = b.order !== undefined ? b.order : 999999;
      
      if (orderA !== orderB) return orderA - orderB;
      
      // 3. Date fallback (newest first for same order)
      return b.date.toMillis() - a.date.toMillis();
    });
  }, [notes]);

  const getEventForDate = (date: Date) => {
    return calendarNotes.find(n => isSameDay(n.date.toDate(), date));
  };

  // --- Handlers cho Lịch ---
  const handleDayClick = (date: Date) => {
    play('click');
    setSelectedDate(date);
    const event = getEventForDate(date);
    if (event) {
      setModalInput(event.content);
      setEditingCalendarNoteId(event.id);
      setIsModalOpen(true);
    } else {
      setNoteInput("");
    }
  };

  const saveQuickEvent = async () => {
    if (!noteInput.trim()) return;
    play('click');
    await addNote({
      title: "",
      content: noteInput,
      type: "general",
      date: Timestamp.fromDate(selectedDate),
      color: "#f8fafc",
      isCalendarNote: true
    });
    setNoteInput("");
  };

  const updateModalEvent = async () => {
    if (!modalInput.trim() || !editingCalendarNoteId) return;
    play('save');
    await updateNote({
      id: editingCalendarNoteId,
      content: modalInput
    });
    setIsModalOpen(false);
  };

  const deleteEvent = () => {
    if (!editingCalendarNoteId) return;
    play('delete');
    setShowDeleteConfirm(true);
  };

  const confirmDeleteEvent = async () => {
    if (!editingCalendarNoteId) return;
    play('delete');
    await deleteNote(editingCalendarNoteId);
    setShowDeleteConfirm(false);
    setIsModalOpen(false);
  };

  // --- Handlers cho Ghi chú tự do ---
  const saveGeneralNote = async () => {
    if (!newGeneralNote.trim()) return;
    play('save');
    await addNote({
      title: "",
      content: newGeneralNote,
      type: "general",
      date: Timestamp.fromDate(new Date()),
      color: selectedColor,
      fontColor: selectedFontColor,
      isCalendarNote: false,
      isPinned: false,
      order: generalNotes.length > 0 ? (generalNotes[0].order !== undefined ? generalNotes[0].order - 1 : 0) : 0
    });
    setNewGeneralNote("");
  };

  const handleTogglePin = async (note: any) => {
    play('click');
    await updateNote({ id: note.id, isPinned: !note.isPinned });
  };

  const handleEditClick = (note: any) => {
    play('click');
    setEditingNoteId(note.id);
    setEditingNoteContent(note.content);
    setEditingNoteTitle(note.title || "");
    setEditingNoteColor(note.color || '#FFF9DB');
    setEditingFontColor(note.fontColor || '#102A43');
    // Convert legacy string sizes to numbers
    const sizeMap: Record<string, number> = { 'xs': 10, 'sm': 12, 'base': 14, 'lg': 16, 'xl': 18 };
    const fontSize = typeof note.fontSize === 'number' ? note.fontSize : (sizeMap[note.fontSize as string] || 14);
    
    setEditingFontSize(fontSize);
    setEditingIsBold(note.isBold || false);
    setEditingIsItalic(note.isItalic || false);
    setEditingIsUnderline(note.isUnderline || false);
  };

  const saveEditedNote = async () => {
    if (!editingNoteId || !editingNoteContent.trim()) {
      setEditingNoteId(null);
      return;
    }
    const noteToEdit = generalNotes.find(n => n.id === editingNoteId);
    if (noteToEdit && (
      noteToEdit.content !== editingNoteContent || 
      noteToEdit.title !== editingNoteTitle ||
      noteToEdit.color !== editingNoteColor || 
      noteToEdit.fontColor !== editingFontColor ||
      String(noteToEdit.fontSize) !== String(editingFontSize) ||
      noteToEdit.isBold !== editingIsBold ||
      noteToEdit.isItalic !== editingIsItalic ||
      noteToEdit.isUnderline !== editingIsUnderline
    )) {
      play('save');
      await updateNote({ 
        id: editingNoteId, 
        content: editingNoteContent, 
        title: editingNoteTitle,
        color: editingNoteColor, 
        fontColor: editingFontColor,
        fontSize: editingFontSize,
        isBold: editingIsBold,
        isItalic: editingIsItalic,
        isUnderline: editingIsUnderline
      });
    }
    setEditingNoteId(null);
  };

  const fontSizes = [6, 8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64];

  const applyFormatting = (type: 'bold' | 'italic' | 'underline' | 'size', value?: any) => {
    if (!textareaRef.current) return;
    
    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = editingNoteContent.substring(start, end);
    
    let newText = "";

    if (selectedText.length > 0) {
      // Apply to selection - wrap each line in the selection to maintain compatibility with line-by-line rendering
      const wrapText = (text: string) => {
        if (!text.trim()) return text;
        if (type === 'bold') return `<b>${text}</b>`;
        if (type === 'italic') return `<i>${text}</i>`;
        if (type === 'underline') return `<u>${text}</u>`;
        if (type === 'size') return `<span style="font-size:${value}px">${text}</span>`;
        return text;
      };

      const wrappedSelection = selectedText.split('\n').map(wrapText).join('\n');
      const newContent = editingNoteContent.substring(0, start) + wrappedSelection + editingNoteContent.substring(end);
      setEditingNoteContent(newContent);
    } else {
      // Apply to current line
      const lines = editingNoteContent.split('\n');
      let currentPos = 0;
      let targetLineIdx = -1;
      
      for (let i = 0; i < lines.length; i++) {
        const lineEnd = currentPos + lines[i].length;
        if (start >= currentPos && start <= lineEnd) {
          targetLineIdx = i;
          break;
        }
        currentPos = lineEnd + 1; // +1 for \n
      }

      if (targetLineIdx !== -1) {
        const line = lines[targetLineIdx];
        if (type === 'bold') lines[targetLineIdx] = `<b>${line}</b>`;
        else if (type === 'italic') lines[targetLineIdx] = `<i>${line}</i>`;
        else if (type === 'underline') lines[targetLineIdx] = `<u>${line}</u>`;
        else if (type === 'size') lines[targetLineIdx] = `<span style="font-size:${value}px">${line}</span>`;
        
        setEditingNoteContent(lines.join('\n'));
      }
    }
    
    play('click');
    textarea.focus();
  };

  const saveQuickTitle = async (noteId: string) => {
    if (!tempTitle.trim() || tempTitle.length > 12) {
      setEditingTitleId(null);
      return;
    }
    play('save');
    await updateNote({ id: noteId, title: tempTitle });
    setEditingTitleId(null);
  };

  const startPress = (id: string) => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = setTimeout(() => {
      setReorderingNoteId(id);
      if (navigator.vibrate) navigator.vibrate(50);
    }, 600);
  };

  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  };

  const initializeOrderIfNeeded = async (groupNotes: any[]) => {
    const hasEmptyOrder = groupNotes.some(n => n.order === undefined);
    if (hasEmptyOrder) {
      const batch = writeBatch(db);
      groupNotes.forEach((note, i) => {
        batch.update(doc(db, "generalNotes", note.id), { order: i * 10 });
      });
      await batch.commit();
    }
  };

  const handleMove = async (noteId: string, direction: 'up' | 'down') => {
    const currentNote = generalNotes.find(n => n.id === noteId);
    if (!currentNote) return;
    
    play('click');
    const groupNotes = generalNotes.filter(n => n.isPinned === currentNote.isPinned);
    
    // Ensure everyone has an order for swapping
    await initializeOrderIfNeeded(groupNotes);
    
    // Find index in the group again after potential initialization
    const groupIndex = groupNotes.findIndex(n => n.id === noteId);
    if (direction === 'up' && groupIndex > 0) {
      const targetNote = groupNotes[groupIndex - 1];
      const currentOrder = currentNote.order ?? groupIndex * 10;
      const targetOrder = targetNote.order ?? (groupIndex - 1) * 10;
      
      await updateNote({ id: currentNote.id, order: targetOrder });
      await updateNote({ id: targetNote.id, order: currentOrder });
    } else if (direction === 'down' && groupIndex < groupNotes.length - 1) {
      const targetNote = groupNotes[groupIndex + 1];
      const currentOrder = currentNote.order ?? groupIndex * 10;
      const targetOrder = targetNote.order ?? (groupIndex + 1) * 10;
      
      await updateNote({ id: currentNote.id, order: targetOrder });
      await updateNote({ id: targetNote.id, order: currentOrder });
    }
  };

  const confirmDeleteGeneralNote = async () => {
    if (deleteNoteConfirmId) {
      play('delete');
      await deleteNote(deleteNoteConfirmId);
      setDeleteNoteConfirmId(null);
      // Giảm page nếu xóa hết note ở page cuối
      const newTotalPages = Math.ceil((generalNotes.length - 1) / itemsPerPage);
      if (currentPage > newTotalPages && newTotalPages > 0) {
        setCurrentPage(newTotalPages);
      }
    }
  };

  // --- Pagination Logic ---
  const itemsPerPage = 10;
  const totalPages = Math.ceil(generalNotes.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedNotes = generalNotes.slice(startIndex, startIndex + itemsPerPage);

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

  const selectedEvent = getEventForDate(selectedDate);

  return (
    <div className="w-full font-['Outfit'] flex flex-col items-center gap-6 pb-32 px-4">
      
      {/* KHỐI LỊCH CHÍNH */}
      <div className="w-full max-w-md bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-[2rem] shadow-2xl border border-white/50 dark:border-slate-800/50 overflow-hidden">
        <div className="p-6 pb-0">
          <div className="flex gap-3 mb-6 relative z-20 justify-center">
            {/* Custom Month Dropdown */}
            <div className="relative w-36">
              <div 
                onClick={() => { setIsMonthDropdownOpen(!isMonthDropdownOpen); setIsYearDropdownOpen(false); }}
                className="flex items-center justify-center bg-[#F0F4F8] dark:bg-slate-800 rounded-[1rem] px-4 py-2.5 text-[#102A43] dark:text-white font-semibold cursor-pointer shadow-sm relative"
              >
                <span>{months[currentDate.getMonth()]}</span>
                <ChevronDown size={16} className={`absolute right-3 transition-transform duration-200 text-muted-foreground ${isMonthDropdownOpen ? 'rotate-180' : ''}`} />
              </div>
              {isMonthDropdownOpen && (
                <div className="absolute top-full left-0 w-full mt-2 bg-white dark:bg-slate-800 rounded-[1rem] shadow-xl border border-gray-100 dark:border-slate-700 overflow-hidden z-30">
                  <div className="max-h-56 overflow-y-auto py-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-gray-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-thumb]:rounded-full">
                    {months.map((m, i) => (
                      <div 
                        key={m} 
                        onClick={() => {
                          setCurrentDate(new Date(currentDate.getFullYear(), i, 1));
                          setIsMonthDropdownOpen(false);
                        }}
                        className={`px-4 py-2.5 cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors text-sm text-center ${currentDate.getMonth() === i ? 'text-blue-500 font-bold bg-blue-50/50 dark:bg-slate-700/50' : 'text-[#102A43] dark:text-slate-300'}`}
                      >
                        {m}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Custom Year Dropdown */}
            <div className="relative w-28">
              <div 
                onClick={() => { setIsYearDropdownOpen(!isYearDropdownOpen); setIsMonthDropdownOpen(false); }}
                className="flex items-center justify-center bg-[#F0F4F8] dark:bg-slate-800 rounded-[1rem] px-4 py-2.5 text-[#102A43] dark:text-white font-semibold cursor-pointer shadow-sm relative"
              >
                <span>{currentDate.getFullYear()}</span>
                <ChevronDown size={16} className={`absolute right-3 transition-transform duration-200 text-muted-foreground ${isYearDropdownOpen ? 'rotate-180' : ''}`} />
              </div>
              {isYearDropdownOpen && (
                <div className="absolute top-full right-0 w-full mt-2 bg-white dark:bg-slate-800 rounded-[1rem] shadow-xl border border-gray-100 dark:border-slate-700 overflow-hidden z-30">
                  <div className="max-h-56 overflow-y-auto py-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-gray-300 dark:[&::-webkit-scrollbar-thumb]:bg-slate-600 [&::-webkit-scrollbar-thumb]:rounded-full">
                    {years.map(y => (
                      <div 
                        key={y} 
                        onClick={() => {
                          setCurrentDate(new Date(y, currentDate.getMonth(), 1));
                          setIsYearDropdownOpen(false);
                        }}
                        className={`px-4 py-2.5 cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors text-sm text-center ${currentDate.getFullYear() === y ? 'text-blue-500 font-bold bg-blue-50/50 dark:bg-slate-700/50' : 'text-[#102A43] dark:text-slate-300'}`}
                      >
                        {y}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-4">
            {daysOfWeek.map((day, idx) => (
              <div key={day} className={`text-center text-[10px] font-bold py-2 ${idx === 6 ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}>
                {day}
              </div>
            ))}
            {calendarDays.map((date, idx) => {
              const hasEvent = date ? !!getEventForDate(date) : false;
              const isSelected = date ? isSameDay(date, selectedDate) : false;
              const isSunday = idx % 7 === 6;

              return (
                <div 
                  key={idx} 
                  onClick={() => date && handleDayClick(date)}
                  className={`
                    relative aspect-square flex items-center justify-center rounded-xl cursor-pointer transition-all duration-200 text-sm font-semibold
                    ${!date ? 'pointer-events-none' : 'hover:bg-blue-50 dark:hover:bg-slate-800'}
                    ${isSelected ? 'bg-blue-500 text-white shadow-lg z-10' : 'text-[#102A43] dark:text-slate-300'}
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

        <div className="p-6 pt-2 border-t border-gray-100 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50">
          <div className="flex items-center justify-between md:justify-center mb-3">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Sự kiện ngày {selectedDate.getDate()}/{selectedDate.getMonth() + 1}
            </span>
          </div>
          
          <div className="relative">
            <textarea
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder={selectedEvent ? "Ngày này đã có sự kiện (click vào ngày để xem)" : "Nhập sự kiện mới..."}
              disabled={!!selectedEvent}
              className={`w-full bg-[#F0F4F8] dark:bg-slate-800 border-none rounded-2xl p-4 pr-12 text-sm md:text-center text-[#102A43] dark:text-white outline-none transition-all focus:ring-2 focus:ring-blue-400 resize-none h-24 placeholder:text-gray-400 dark:placeholder:text-gray-500 ${selectedEvent ? 'opacity-60 cursor-not-allowed' : ''}`}
            />
            {!selectedEvent && noteInput.trim() && (
              <button 
                onClick={() => { play('save'); saveQuickEvent(); }}
                className="absolute bottom-3 right-3 p-2 bg-blue-500 text-white rounded-xl shadow-md hover:bg-blue-600 active:scale-90 transition-all"
              >
                <Save size={18} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* DANH SÁCH GHI CHÚ TỰ DO */}
      <div className="w-full max-w-md md:max-w-2xl flex flex-col gap-3">
        {generalNotes.length === 0 ? (
          <p className="text-center text-xs text-gray-400 py-8 italic bg-white/50 dark:bg-slate-900/50 rounded-3xl backdrop-blur-sm border border-white/50 dark:border-slate-800/50 shadow-sm">Chưa có ghi chú nào được lưu</p>
        ) : (
          paginatedNotes.map(note => (
            <div 
              key={note.id}
              style={{ backgroundColor: editingNoteId === note.id ? editingNoteColor : (note.color || '#FFF9DB') }}
              className={`p-0 rounded-xl shadow-premium border group animate-in slide-in-from-bottom-2 duration-300 relative transition-all overflow-hidden ${reorderingNoteId === note.id ? 'border-blue-500 scale-[1.02] shadow-2xl z-20 ring-4 ring-blue-500/20' : 'border-black/5'}`}
              onPointerDown={() => startPress(note.id)}
              onPointerUp={cancelPress}
              onPointerMove={cancelPress}
              onPointerCancel={cancelPress}
              onContextMenu={(e) => {
                if (reorderingNoteId === note.id) e.preventDefault(); 
              }}
            >
              {/* Note Menu Header */}
              <div className="flex items-center justify-between px-4 py-2 border-b border-black/5 bg-black/5 backdrop-blur-sm">
                <div className="flex items-center gap-1.5 min-w-[80px]">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tight">
                    {note.date ? format(note.date.toDate(), "HH:mm") : ""}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tight">
                    {note.date ? format(note.date.toDate(), "dd/MM") : ""}
                  </span>
                </div>

                <div className="flex-1 flex justify-center px-2">
                  {editingTitleId === note.id ? (
                    <input
                      autoFocus
                      type="text"
                      maxLength={12}
                      value={tempTitle}
                      onChange={(e) => setTempTitle(e.target.value)}
                      onBlur={() => saveQuickTitle(note.id)}
                      onKeyDown={(e) => e.key === 'Enter' && saveQuickTitle(note.id)}
                      className="bg-white/50 dark:bg-slate-800/50 border-none rounded-lg px-2 py-0.5 text-[11px] font-black text-center w-full max-w-[120px] outline-none ring-2 ring-blue-400"
                    />
                  ) : (
                    <div 
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        setEditingTitleId(note.id); 
                        setTempTitle(note.title || ""); 
                      }}
                      className="text-[11px] font-black text-center truncate max-w-[120px] cursor-pointer hover:text-blue-500 transition-colors uppercase tracking-tight"
                      style={{ color: note.fontColor || '#102A43' }}
                    >
                      {note.title || "Đặt tên..."}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 min-w-[80px] justify-end">
                  {editingNoteId !== note.id && (
                    <div className="flex gap-1">
                      <button 
                        onClick={(e) => { e.stopPropagation(); play('click'); handleTogglePin(note); }}
                        className={`p-1 rounded-lg transition-colors ${note.isPinned ? 'text-blue-600' : 'text-gray-400 hover:text-blue-500'}`}
                        title={note.isPinned ? "Bỏ ghim" : "Ghim"}
                      >
                        <Pin size={12} className={note.isPinned ? "fill-current" : ""} />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); play('click'); setReorderingNoteId(note.id); }}
                        className="p-1 text-amber-500 hover:text-amber-600 transition-colors"
                        title="Di chuyển"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); play('click'); handleEditClick(note); }}
                        className="p-1 text-blue-500 hover:text-blue-600 transition-colors"
                        title="Sửa"
                      >
                        <Edit3 size={12} />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); play('delete'); setDeleteNoteConfirmId(note.id); }}
                        className="p-1 text-red-500 hover:text-red-600 transition-colors"
                        title="Xóa"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-4">
                {editingNoteId === note.id ? (
                  <div className="space-y-3">
                    <textarea
                      ref={textareaRef}
                      autoFocus
                      value={editingNoteContent}
                      onChange={(e) => setEditingNoteContent(e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, editingNoteContent, setEditingNoteContent)}
                      className={cn(
                        "w-full bg-white/40 dark:bg-slate-900/40 border-none rounded-2xl p-4 outline-none ring-2 ring-blue-400/30 resize-none min-h-[100px] transition-all"
                      )}
                      style={{ 
                        color: editingFontColor,
                        fontSize: `${editingFontSize}px`,
                        fontWeight: editingIsBold ? 'bold' : 'normal',
                        fontStyle: editingIsItalic ? 'italic' : 'normal',
                        textDecoration: editingIsUnderline ? 'underline' : 'none'
                      }}
                    />
                    
                    <div className="flex items-center gap-3 animate-in fade-in slide-in-from-top-1 duration-300">
                      <label className="relative w-8 h-8 rounded-full flex items-center justify-center bg-white/60 hover:bg-white transition-colors shadow-sm cursor-pointer border border-black/5" title="Màu nền">
                        <Palette size={16} className="text-gray-500" />
                        <input 
                          type="color" 
                          value={editingNoteColor}
                          onChange={(e) => setEditingNoteColor(e.target.value)}
                          className="absolute opacity-0 w-full h-full cursor-pointer"
                        />
                      </label>

                      <label className="relative w-8 h-8 rounded-full flex items-center justify-center bg-white/60 hover:bg-white transition-colors shadow-sm cursor-pointer border border-black/5" title="Màu chữ">
                        <Pen size={14} className="text-gray-500" />
                        <input 
                          type="color" 
                          value={editingFontColor}
                          onChange={(e) => setEditingFontColor(e.target.value)}
                          className="absolute opacity-0 w-full h-full cursor-pointer"
                        />
                      </label>

                      <div className="h-6 w-[1px] bg-black/10 dark:bg-white/10 mx-1" />

                      <div className="relative">
                        <button 
                          onClick={() => setIsFontSizeOpen(!isFontSizeOpen)}
                          className="w-12 h-8 rounded-lg flex items-center justify-center bg-white/60 hover:bg-white transition-colors shadow-sm text-gray-500 gap-1"
                          title="Kích thước chữ"
                        >
                          <Type size={14} />
                          <span className="text-xs font-bold">{editingFontSize}</span>
                          <ChevronDown size={10} className={cn("transition-transform", isFontSizeOpen && "rotate-180")} />
                        </button>
                        
                        {isFontSizeOpen && (
                          <div className="absolute bottom-full left-0 mb-2 w-16 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-black/5 py-1 z-50 max-h-48 overflow-y-auto">
                            {fontSizes.map(size => (
                              <button
                                key={size}
                                onClick={() => {
                                  setEditingFontSize(size);
                                  applyFormatting('size', size);
                                  setIsFontSizeOpen(false);
                                }}
                                className={cn(
                                  "w-full px-3 py-1.5 text-xs text-left hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors",
                                  editingFontSize === size ? "text-blue-600 font-bold" : "text-gray-600 dark:text-gray-300"
                                )}
                              >
                                {size}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <button 
                        onClick={() => applyFormatting('bold')}
                        className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center transition-colors shadow-sm bg-white/60 text-gray-500 hover:bg-white"
                        )}
                        title="In đậm"
                      >
                        <Bold size={14} />
                      </button>

                      <button 
                        onClick={() => applyFormatting('italic')}
                        className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center transition-colors shadow-sm bg-white/60 text-gray-500 hover:bg-white"
                        )}
                        title="In nghiêng"
                      >
                        <Italic size={14} />
                      </button>

                      <button 
                        onClick={() => applyFormatting('underline')}
                        className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center transition-colors shadow-sm bg-white/60 text-gray-500 hover:bg-white"
                        )}
                        title="Gạch chân"
                      >
                        <Underline size={14} />
                      </button>

                      <div className="relative">
                        <button 
                          onClick={() => { play('click'); setActiveListMenu(activeListMenu === 'edit' ? null : 'edit'); }}
                          className={cn(
                            "w-8 h-8 flex items-center justify-center rounded-full transition-all",
                            activeListMenu === 'edit' ? "bg-blue-100 text-blue-600" : "text-gray-500 hover:bg-white/60"
                          )}
                          title="Danh sách"
                        >
                          <ListTodo size={16} />
                        </button>

                        {activeListMenu === 'edit' && (
                          <div className="absolute bottom-full left-0 mb-2 p-1 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-100 dark:border-slate-700 flex gap-1 z-50 animate-in fade-in slide-in-from-bottom-2">
                            <button 
                              onClick={() => {
                                setEditingNoteContent(prev => prev + (prev.endsWith('\n') || prev === '' ? '[ ] ' : '\n[ ] '));
                                setActiveListMenu(null);
                              }}
                              className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                              title="Ô vuông"
                            >
                              <ListTodo size={14} />
                            </button>
                            <button 
                              onClick={() => {
                                setEditingNoteContent(prev => prev + (prev.endsWith('\n') || prev === '' ? '( ) ' : '\n( ) '));
                                setActiveListMenu(null);
                              }}
                              className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                              title="Ô tròn"
                            >
                              <Circle size={14} />
                            </button>
                            <button 
                              onClick={() => {
                                const lines = editingNoteContent.split('\n');
                                const lastLine = lines[lines.length - 1];
                                const match = lastLine.match(/^(\d+)\./);
                                const nextNum = match ? parseInt(match[1]) + 1 : 1;
                                setEditingNoteContent(prev => prev + (prev.endsWith('\n') || prev === '' ? `${nextNum}. ` : `\n${nextNum}. `));
                                setActiveListMenu(null);
                              }}
                              className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                              title="Số thứ tự"
                            >
                              <ListOrdered size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteColor('#FFF9DB');
                          setEditingFontColor('#102A43');
                        }}
                        className="w-8 h-8 rounded-full bg-white/60 hover:bg-white flex items-center justify-center transition-colors shadow-sm cursor-pointer shrink-0"
                        title="Mặc định"
                      >
                        <RotateCcw size={16} className="text-gray-500" />
                      </button>

                      <div className="flex-1" />

                      <button 
                        onClick={(e) => { e.stopPropagation(); play('save'); saveEditedNote(); }}
                        className="h-8 px-4 flex items-center justify-center bg-blue-500 rounded-xl text-white hover:bg-blue-600 transition-all shadow-md active:scale-95 font-bold text-xs"
                      >
                        <Check size={14} className="mr-1" /> Lưu
                      </button>
                    </div>
                  </div>
                ) : (
                  <div 
                    className={cn(
                      "w-full bg-transparent border-none text-left outline-none whitespace-pre-wrap leading-relaxed min-h-[1.5rem] cursor-text",
                      note.isBold && "font-bold",
                      note.isItalic && "italic",
                      note.isUnderline && "underline"
                    )}
                    style={{ 
                      color: note.fontColor || '#102A43',
                      fontSize: typeof note.fontSize === 'number' ? `${note.fontSize}px` : (note.fontSize === 'xs' ? '12px' : '14px')
                    }}
                  >
                    {note.content ? (
                      note.content.split('\n').map((line, idx) => {
                        const trimmedLine = line.trim();
                        const isSquare = trimmedLine.startsWith('[ ]') || trimmedLine.startsWith('[x]');
                        const isCircle = trimmedLine.startsWith('( )') || trimmedLine.startsWith('(x)');
                        const isChecked = trimmedLine.startsWith('[x]') || trimmedLine.startsWith('(x)');

                        if (isSquare || isCircle) {
                          return (
                            <div key={idx} className="flex items-center gap-3 group/line py-1.5 justify-start">
                              <button 
                                onClick={(e) => { e.stopPropagation(); toggleChecklistItem(note, idx); }}
                                className={cn(
                                  "flex-shrink-0 transition-all duration-200 active:scale-90",
                                  isChecked ? "text-blue-500" : "text-slate-400 hover:text-blue-400"
                                )}
                              >
                                {isSquare ? (
                                  <div className={cn(
                                    "w-[18px] h-[18px] border-2 rounded flex items-center justify-center transition-all",
                                    isChecked ? "bg-blue-500 border-blue-500 shadow-sm" : "border-slate-300 bg-white/50"
                                  )}>
                                    {isChecked && <Check size={12} className="text-white stroke-[3]" />}
                                  </div>
                                ) : (
                                  <div className={cn(
                                    "w-[18px] h-[18px] border-2 rounded-full flex items-center justify-center transition-all",
                                    isChecked ? "bg-blue-500 border-blue-500 shadow-sm" : "border-slate-300 bg-white/50"
                                  )}>
                                    {isChecked && <Check size={12} className="text-white stroke-[3]" />}
                                  </div>
                                )}
                              </button>
                                <span className={cn(
                                  "transition-all duration-200 flex-1", 
                                  isChecked ? "line-through text-slate-400 opacity-60" : "text-inherit"
                                )}>
                                  {renderFormattedText(line.replace(/^\[[ x]\]|^\[[x]\]|^\([ x)]\)|^\(x\)/, '').trim())}
                                </span>
                            </div>
                          );
                        }
                        return <div key={idx} className="py-0.5">{renderFormattedText(line)}</div>;
                      })
                    ) : (
                      <span className="opacity-40 italic">Nhấp để thêm nội dung...</span>
                    )}
                  </div>
                )}
              </div>

              {reorderingNoteId === note.id && (
                <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm flex items-center justify-center gap-6 z-30">
                  <button 
                    onClick={() => { play('click'); handleMove(note.id, 'up'); }}
                    className="w-14 h-14 rounded-full bg-white dark:bg-slate-800 shadow-lg flex items-center justify-center text-blue-500 hover:scale-110 active:scale-90 transition-all border border-blue-100 dark:border-blue-900"
                    title="Lên trên"
                  >
                    <ArrowUp size={24} />
                  </button>
                  <button 
                    onClick={() => { play('click'); handleMove(note.id, 'down'); }}
                    className="w-14 h-14 rounded-full bg-white dark:bg-slate-800 shadow-lg flex items-center justify-center text-amber-500 hover:scale-110 active:scale-90 transition-all border border-amber-100 dark:border-amber-900"
                    title="Xuống dưới"
                  >
                    <ArrowDown size={24} />
                  </button>
                  <button 
                    onClick={() => { play('click'); setReorderingNoteId(null); }}
                    className="w-14 h-14 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-lg flex items-center justify-center hover:scale-110 active:scale-90 transition-all"
                    title="Hoàn tất"
                  >
                    <Check size={24} />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Phân trang */}
      {totalPages > 1 && (
        <div className="w-full max-w-md md:max-w-2xl mx-auto flex items-center justify-between gap-1 bg-white/50 dark:bg-slate-900/50 p-2 rounded-2xl backdrop-blur-sm shadow-sm border border-gray-100 dark:border-slate-800">
          <button
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            className="flex items-center justify-center p-2 rounded-xl text-gray-500 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          
          <div className="flex items-center gap-1">
            {getPageNumbers().map((num, i) => (
              num === "..." ? (
                <span key={`ell-${i}`} className="px-2 text-slate-400 text-xs">...</span>
              ) : (
                <button
                  key={`p-${num}`}
                  onClick={() => setCurrentPage(num as number)}
                  className={cn(
                    "w-8 h-8 rounded-xl text-sm font-bold transition-all",
                    currentPage === num 
                      ? "bg-blue-500 text-white shadow-md shadow-blue-500/20" 
                      : "text-gray-500 hover:bg-white dark:hover:bg-slate-800 hover:text-blue-500"
                  )}
                >
                  {num}
                </button>
              )
            ))}
          </div>

          <button
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            className="flex items-center justify-center p-2 rounded-xl text-gray-500 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      {/* FIXED INPUT BAR */}
      <div className="fixed bottom-16 md:bottom-0 left-0 md:left-72 w-full md:w-[calc(100%-18rem)] bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border-t border-gray-200 dark:border-slate-800 p-2 z-40">
        <div className="max-w-md md:max-w-2xl mx-auto flex items-center bg-[#F0F4F8] dark:bg-slate-800 rounded-full p-1.5 shadow-inner border border-gray-200/50 dark:border-slate-700/50">
          <textarea
            value={newGeneralNote}
            onChange={(e) => setNewGeneralNote(e.target.value)}
            onKeyDown={(e) => handleKeyDown(e, newGeneralNote, setNewGeneralNote)}
            placeholder="Nội dung ghi chú cần lưu..."
            className="flex-1 bg-transparent border-none text-sm text-gray-700 dark:text-white outline-none py-2 resize-none h-10 focus:h-24 transition-all px-4"
          />
          
          <div className="flex items-center gap-1.5 pr-1">
            <label className="relative w-9 h-9 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors shadow-sm cursor-pointer overflow-hidden border border-gray-100 dark:border-slate-600" title="Đổi màu nền">
              <Palette size={18} className="text-gray-500 dark:text-gray-400" />
              <input 
                type="color" 
                value={selectedColor === '#FFF9DB' ? '#fde047' : selectedColor}
                onChange={(e) => setSelectedColor(e.target.value)}
                className="absolute opacity-0 w-full h-full cursor-pointer"
              />
            </label>
            
            <label className="relative w-9 h-9 rounded-full flex items-center justify-center bg-white dark:bg-slate-700 hover:bg-gray-50 dark:hover:bg-slate-600 transition-colors shadow-sm cursor-pointer overflow-hidden border border-gray-100 dark:border-slate-600" title="Màu chữ">
              <Pen size={16} className="text-gray-500 dark:text-gray-400" />
              <input 
                type="color" 
                value={selectedFontColor}
                onChange={(e) => setSelectedFontColor(e.target.value)}
                className="absolute opacity-0 w-full h-full cursor-pointer"
              />
            </label>

            <div className="relative">
              <button 
                onClick={() => { play('click'); setActiveListMenu(activeListMenu === 'main' ? null : 'main'); }}
                className={cn(
                  "w-8 h-8 flex items-center justify-center rounded-full transition-all",
                  activeListMenu === 'main' ? "bg-blue-100 text-blue-600" : "text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-600"
                )}
                title="Danh sách"
              >
                <ListTodo size={16} />
              </button>

              {activeListMenu === 'main' && (
                <div className="absolute bottom-full left-0 mb-2 p-1 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-gray-100 dark:border-slate-700 flex gap-1 z-50 animate-in fade-in slide-in-from-bottom-2">
                  <button 
                    onClick={() => {
                      setNewGeneralNote(prev => prev + (prev.endsWith('\n') || prev === '' ? '[ ] ' : '\n[ ] '));
                      setActiveListMenu(null);
                    }}
                    className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                    title="Ô vuông"
                  >
                    <ListTodo size={14} />
                  </button>
                  <button 
                    onClick={() => {
                      setNewGeneralNote(prev => prev + (prev.endsWith('\n') || prev === '' ? '( ) ' : '\n( ) '));
                      setActiveListMenu(null);
                    }}
                    className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                    title="Ô tròn"
                  >
                    <Circle size={14} />
                  </button>
                  <button 
                    onClick={() => {
                      const lines = newGeneralNote.split('\n');
                      const lastLine = lines[lines.length - 1];
                      const match = lastLine.match(/^(\d+)\./);
                      const nextNum = match ? parseInt(match[1]) + 1 : 1;
                      setNewGeneralNote(prev => prev + (prev.endsWith('\n') || prev === '' ? `${nextNum}. ` : `\n${nextNum}. `));
                      setActiveListMenu(null);
                    }}
                    className="w-8 h-8 flex items-center justify-center text-gray-500 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"
                    title="Số thứ tự"
                  >
                    <ListOrdered size={14} />
                  </button>
                </div>
              )}
            </div>
            
            {/* Save Button */}
            <button
              onClick={() => { play('save'); saveGeneralNote(); }}
              disabled={!newGeneralNote.trim()}
              className="w-9 h-9 bg-blue-500 text-white rounded-full shadow-md hover:bg-blue-600 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 transition-all flex items-center justify-center ml-1"
              title="Lưu ghi chú"
            >
              <Save size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL SỰ KIỆN LỊCH */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2rem] shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-[#102A43] dark:text-white">Thông tin sự kiện</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full text-gray-400">
                <X size={20} />
              </button>
            </div>
            
            <div className="mb-4">
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-tighter">NGÀY ĐÃ CHỌN</span>
              <p className="text-[#102A43] dark:text-slate-300 font-semibold">{selectedDate.getDate()} {months[selectedDate.getMonth()]} {selectedDate.getFullYear()}</p>
            </div>

            <textarea
              value={modalInput}
              onChange={(e) => setModalInput(e.target.value)}
              className="w-full h-32 bg-[#F0F4F8] dark:bg-slate-800 border-none rounded-2xl p-4 text-sm text-[#102A43] dark:text-white outline-none focus:ring-2 focus:ring-blue-400 resize-none mb-6"
            />

            <div className="flex gap-3 mt-2">
              <button 
                onClick={deleteEvent}
                className="flex-1 bg-red-50 dark:bg-rose-900/30 text-red-500 font-bold py-3 rounded-xl hover:bg-red-100 dark:hover:bg-rose-900/50 transition-colors shadow-sm flex items-center justify-center gap-2"
                title="Xóa"
              >
                <Trash2 size={18} /> Xóa
              </button>
              <button 
                onClick={updateModalEvent}
                className="flex-1 bg-blue-500 text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition-colors shadow-lg shadow-blue-100 dark:shadow-none flex items-center justify-center gap-2"
              >
                <Check size={18} /> Cập nhật
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL XÁC NHẬN XÓA */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2rem] shadow-2xl p-6 text-center animate-in zoom-in-95 duration-200 border border-gray-100 dark:border-slate-800">
            <h3 className="text-lg font-bold text-[#102A43] dark:text-white mb-2">Xác nhận xóa</h3>
            <p className="text-sm text-gray-500 dark:text-slate-400 mb-6">Bạn có chắc chắn muốn xóa sự kiện này không? Hành động này không thể hoàn tác.</p>
            <div className="flex gap-3">
              <button 
                onClick={() => { play('click'); setShowDeleteConfirm(false); }}
                className="flex-1 px-4 py-3 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={confirmDeleteEvent}
                className="flex-1 bg-red-500 text-white font-bold py-3 rounded-xl hover:bg-red-600 transition-colors shadow-lg shadow-red-100 dark:shadow-none"
              >
                Xóa ngay
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL XÁC NHẬN XÓA GHI CHÚ */}
      {deleteNoteConfirmId && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2rem] shadow-2xl p-6 text-center animate-in zoom-in-95 duration-200 border border-gray-100 dark:border-slate-800">
            <div className="w-16 h-16 rounded-full bg-rose-500/10 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-8 h-8 text-rose-500" />
            </div>
            <h3 className="text-xl font-bold text-[#102A43] dark:text-white mb-2">Xác nhận xóa?</h3>
            <p className="text-sm text-gray-500 dark:text-slate-400 mb-6">Bạn có chắc chắn muốn xóa ghi chú này không? Hành động này không thể hoàn tác.</p>
            <div className="flex gap-3">
              <button 
                onClick={() => { play('click'); setDeleteNoteConfirmId(null); }}
                className="flex-1 px-4 py-3 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={confirmDeleteGeneralNote}
                className="flex-1 bg-red-500 text-white font-bold py-3 rounded-xl hover:bg-red-600 transition-colors shadow-lg shadow-red-100 dark:shadow-none"
              >
                Xóa ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
