import React, { useEffect, useMemo, useState, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Wallet,
  StickyNote,
  LogOut,
  Bell,
  Moon,
  Sun,
  Home,
  Cloud,
  CloudRain,
  CloudSun,
  Droplets,
  Thermometer,
  Umbrella,
  Wind,
  Check,
  Music,
  Activity,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useThemeStore } from "@/store/themeStore";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { HouseLogo } from "./HouseLogo";
import { useExpenses } from "@/hooks/useExpenses";
import { getMonth, getYear } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { getLunarDate, formatLunarDate } from "@/lib/lunar";
import { useSfx } from "@/hooks/useSfx";

const navItems = [
  { label: "Tổng quan", href: "/", icon: LayoutDashboard },
  { label: "Chi phí", href: "/expenses", icon: Wallet },
  { label: "Ghi chú", href: "/calendar", icon: StickyNote },
];

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const { profile, updateProfile } = useProfile();
  const { isDarkMode, toggleDarkMode } = useThemeStore();
  const { play } = useSfx();
  const location = useLocation();
  const { expenses } = useExpenses();
  const [time, setTime] = React.useState(new Date());
  const [showNotifDialog, setShowNotifDialog] = React.useState(false);
  const [editingProfile, setEditingProfile] = React.useState(false);
  const [editingName, setEditingName] = React.useState(false);
  const [editHouseName, setEditHouseName] = React.useState("");
  const [editRoomName, setEditRoomName] = React.useState("");
  const [editFullName, setEditFullName] = React.useState("");
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);
  const tooltipTimer = useRef<any>(null);

  const handleWeatherHover = (text: string | null) => {
    if (window.innerWidth >= 1024) {
      setActiveTooltip(text);
    }
  };

  const handleWeatherInteraction = (text: string) => {
    play('click');
    if (tooltipTimer.current) clearTimeout(tooltipTimer.current);
    setActiveTooltip(text);
    tooltipTimer.current = setTimeout(() => setActiveTooltip(null), 3000);
  };

  const getAqiStatus = (aqi: number) => {
    if (aqi <= 50) return "Tốt";
    if (aqi <= 100) return "Trung bình";
    if (aqi <= 150) return "Kém";
    if (aqi <= 200) return "Xấu";
    return "Rất xấu";
  };

  const getUvStatus = (uv: number) => {
    if (uv <= 2) return "Thấp";
    if (uv <= 5) return "Trung bình";
    if (uv <= 7) return "Cao";
    if (uv <= 10) return "Rất cao";
    return "Nguy hại";
  };

  const handleEditProfile = () => {
    play('click');
    setEditHouseName(profile?.houseName || "Tên nhà");
    setEditRoomName(profile?.roomName || "Số phòng");
    setEditingProfile(true);
  };

  const handleEditName = () => {
    play('click');
    setEditFullName(profile?.fullName || user?.displayName || "");
    setEditingName(true);
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    play('save');
    await updateProfile({ ...profile, houseName: editHouseName, roomName: editRoomName });
    setEditingProfile(false);
  };

  const handleSaveName = async () => {
    if (!profile) return;
    play('save');
    await updateProfile({ ...profile, fullName: editFullName });
    setEditingName(false);
  };

  const [weather, setWeather] = React.useState<{ 
    temp: number; 
    code: number; 
    uv: number;
    uvMax: number;
    humidity: number;
    apparent: number;
    rainProb: number;
    aqi: number;
    windSpeed: number;
  } | null>(null);

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Background Music Logic
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(Math.floor(Math.random() * 2));
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const longPressTimer = useRef<any>(null);

  const tracks = [
    "/assets/music/bgm_1.mp3",
    "/assets/music/bgm_2.mp3"
  ];

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio(tracks[currentTrackIndex]);
      audioRef.current.loop = true;
      audioRef.current.volume = 0.15;
      
      // Sync state with actual audio element
      audioRef.current.onplay = () => setIsPlaying(true);
      audioRef.current.onpause = () => setIsPlaying(false);
    } else {
      audioRef.current.src = tracks[currentTrackIndex];
      if (isPlaying) {
        audioRef.current.play().catch(() => setIsPlaying(false));
      }
    }

    const handleFirstInteraction = () => {
      if (audioRef.current && audioRef.current.paused) {
        audioRef.current.play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
      window.removeEventListener('pointerdown', handleFirstInteraction);
    };

    window.addEventListener('pointerdown', handleFirstInteraction);
    return () => window.removeEventListener('pointerdown', handleFirstInteraction);
  }, [currentTrackIndex]);

  const toggleBgm = () => {
    if (!audioRef.current) return;
    
    if (audioRef.current.paused) {
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.error("Playback failed", err);
          setIsPlaying(false);
        });
    } else {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const nextBgm = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % tracks.length);
    play('click');
  };

  const handleMusicPressStart = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    longPressTimer.current = setTimeout(() => {
      nextBgm();
      longPressTimer.current = null;
    }, 700);
  };

  const handleMusicPressEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
      toggleBgm();
    }
  };

  // Fetch weather for HCM City (10.8231, 106.6297)
  useEffect(() => {
    const fetchWeather = async () => {
      try {
        const [wRes, aRes] = await Promise.all([
          fetch("https://api.open-meteo.com/v1/forecast?latitude=10.8231&longitude=106.6297&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,uv_index,wind_speed_10m&daily=uv_index_max,precipitation_probability_max&timezone=auto"),
          fetch("https://air-quality-api.open-meteo.com/v1/air-quality?latitude=10.8231&longitude=106.6297&current=us_aqi&timezone=auto")
        ]);
        const wData = await wRes.json();
        const aData = await aRes.json();
        
        if (wData.current && wData.daily && aData.current) {
          setWeather({
            temp: wData.current.temperature_2m,
            code: wData.current.weather_code,
            uv: wData.current.uv_index,
            uvMax: wData.daily.uv_index_max[0],
            humidity: wData.current.relative_humidity_2m,
            apparent: wData.current.apparent_temperature,
            rainProb: wData.daily.precipitation_probability_max[0],
            aqi: aData.current.us_aqi,
            windSpeed: wData.current.wind_speed_10m,
          });
        }
      } catch (e) {
        console.error("Failed to fetch weather", e);
      }
    };
    fetchWeather();
    const weatherTimer = setInterval(fetchWeather, 1800000); // 30 mins
    return () => clearInterval(weatherTimer);
  }, []);

  const getWeatherIcon = (code: number) => {
    if (code === 0) return <Sun size={14} className="text-amber-400" />;
    if (code <= 3) return <CloudSun size={14} className="text-slate-400" />;
    if (code >= 51 && code <= 67) return <CloudRain size={14} className="text-blue-400" />;
    if (code >= 80 && code <= 82) return <CloudRain size={14} className="text-blue-500" />;
    return <Cloud size={14} className="text-slate-400" />;
  };


  const lunarDate = useMemo(() => {
    return getLunarDate(time.getDate(), time.getMonth() + 1, time.getFullYear());
  }, [time.getDate(), time.getMonth(), time.getFullYear()]);

  // Notification logic: Check if current month is missing after 10th
  const now = new Date();
  const currentDay = now.getDate();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const isCurrentMonthMissing = useMemo(() => {
    if (!expenses) return false;
    return !expenses.some(exp => {
      const d = exp.date.toDate();
      return getMonth(d) === currentMonth && getYear(d) === currentYear;
    });
  }, [expenses, currentMonth, currentYear]);

  const hasReminder = currentDay >= 10 && isCurrentMonthMissing;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Chào buổi sáng";
    if (hour < 18) return "Chào buổi chiều";
    return "Chào buổi tối";
  };

  useEffect(() => {
    // Determine if it's evening
    const hour = new Date().getHours();
    const isEveningTime = hour >= 18 || hour < 6;

    // Apply dark class based on manual toggle
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    // Set background based on time
    document.documentElement.style.setProperty(
      "--bg-image",
      `url('/${isEveningTime ? "bg_evening.png" : "bg_morning.png"}')`
    );
    document.documentElement.setAttribute("data-time", isEveningTime ? "evening" : "morning");
  }, [isDarkMode]);

  const activeLabel = navItems.find(item => item.href === location.pathname)?.label || "Quản lý Chi tiêu";

  return (
    <div className="min-h-screen bg-transparent flex flex-col md:flex-row font-sans antialiased text-left transition-colors duration-500">
      {/* Sidebar */}
      <aside className="hidden md:flex w-72 bg-[var(--sidebar-bg)] backdrop-blur-xl border-r border-white/10 flex-col sticky top-0 h-screen transition-all z-40">
        <div className="p-8 pb-4">
          <p className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest mb-0.5">{getGreeting()}</p>
          {editingName ? (
            <div className="relative group">
              <input 
                autoFocus
                className="w-full bg-white/50 dark:bg-black/20 border border-[var(--text-vibrant)] rounded px-1.5 py-0.5 text-base font-extrabold text-[var(--text-vibrant)] outline-none pr-8"
                value={editFullName}
                onChange={e => setEditFullName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') handleSaveName() }}
              />
              <button 
                onClick={handleSaveName}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 bg-[var(--text-vibrant)] hover:scale-110 transition-transform rounded-full text-white flex items-center justify-center shadow-lg"
              >
                <Check size={14} strokeWidth={3} />
              </button>
            </div>
          ) : (
            <h1 
              className="text-base font-extrabold text-[var(--text-vibrant)] tracking-tight capitalize transition-colors drop-shadow-sm cursor-pointer hover:opacity-80"
              onClick={handleEditName}
            >
              {profile?.fullName || user?.displayName || user?.email?.split('@')[0] || "Bạn"}
            </h1>
          )}
        </div>

        <div className="px-6 mb-8">
          <div className="flex items-center gap-3 p-3 bg-slate-400/10 dark:bg-slate-800/50 rounded-[1.5rem] border border-white/20 shadow-sm relative group">
            <div className="w-12 h-12 rounded-2xl overflow-hidden bg-white flex items-center justify-center shadow-inner p-1.5 shrink-0">
              <HouseLogo className="w-full h-full" />
            </div>
            {editingProfile ? (
              <div className="flex flex-col gap-1 overflow-hidden w-full pr-4">
                <input 
                  autoFocus
                  className="w-full bg-white/50 dark:bg-black/20 border border-white/20 rounded px-1.5 py-0.5 text-sm font-black text-slate-800 dark:text-white outline-none"
                  value={editHouseName}
                  onChange={e => setEditHouseName(e.target.value)}
                />
                <input 
                  className="w-full bg-white/50 dark:bg-black/20 border border-white/20 rounded px-1.5 py-0.5 text-[10px] font-bold text-[#0096d6] uppercase tracking-tighter outline-none"
                  value={editRoomName}
                  onChange={e => setEditRoomName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleSaveProfile() }}
                />
              </div>
            ) : (
              <div className="overflow-hidden cursor-pointer w-full group-hover:opacity-80 transition-opacity" onClick={handleEditProfile} title="Nhấn để đổi tên">
                <p className="text-sm font-black text-slate-800 dark:text-white truncate">{profile?.houseName || "DangHouse"}</p>
                <p className="text-[10px] font-bold text-[#0096d6] truncate uppercase tracking-tighter">{profile?.roomName || "Số phòng"}</p>
              </div>
            )}

            {editingProfile && (
              <button 
                onClick={handleSaveProfile} 
                className="absolute -right-2 -top-2 w-7 h-7 bg-emerald-500 hover:bg-emerald-600 transition-colors rounded-full text-white flex items-center justify-center shadow-lg border-2 border-white dark:border-slate-800"
              >
                <Check size={14} strokeWidth={3} />
              </button>
            )}
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => play('click')}
                className={cn(
                  "flex items-center gap-4 px-5 py-3.5 rounded-xl text-sm font-bold transition-all",
                  isActive
                    ? "bg-[var(--text-vibrant)] text-white shadow-lg shadow-[var(--text-vibrant)]/20"
                    : "text-[var(--text-muted)] hover:bg-white/10"
                )}
              >
                <item.icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-gradient-to-r from-[#0ea5e9] to-[#0369a1] flex items-center justify-between px-4 md:px-8 sticky top-0 z-30 border-b border-white/10 shadow-2xl transition-all">
          <h2 className="text-base font-extrabold text-white md:block hidden tracking-tight">{activeLabel}</h2>

          {/* PC Weather HUD */}
          <div className="hidden lg:flex items-center gap-6 ml-6 mr-auto border-l border-white/20 pl-6 py-1">
            <div className="flex items-center gap-4 text-white/90 text-[11px] font-bold">
              <div className="flex items-center gap-3">
                <span className="text-white font-mono text-xs">{time.toLocaleTimeString('en-GB', { hour12: false })}</span>
                <div className="w-[1px] h-3 bg-white/20" />
                <span className="font-mono">{time.toLocaleDateString('en-GB')}</span>
                <div className="w-[1px] h-3 bg-white/20" />
                <span className="text-white font-mono opacity-80">{formatLunarDate(lunarDate)}</span>
              </div>
              {weather && (
                <div className="flex items-center gap-3 border-l border-white/20 pl-4">
                  <div className="flex items-center gap-2">
                    <div 
                      className="flex items-center gap-1 cursor-help hover:scale-110 transition-transform"
                      onMouseEnter={() => handleWeatherHover(`Độ ẩm: ${weather.humidity}%`)}
                      onMouseLeave={() => handleWeatherHover(null)}
                      onClick={() => handleWeatherInteraction(`Độ ẩm: ${weather.humidity}%`)}
                    >
                      <Droplets size={12} className="text-blue-200 opacity-70" />
                      <span className="font-mono">{weather.humidity}%</span>
                    </div>

                    <div 
                      className="flex items-center gap-1 cursor-help hover:scale-110 transition-transform"
                      onMouseEnter={() => handleWeatherHover(`Khả năng mưa: ${weather.rainProb || 0}%`)}
                      onMouseLeave={() => handleWeatherHover(null)}
                      onClick={() => handleWeatherInteraction(`Khả năng mưa: ${weather.rainProb || 0}%`)}
                    >
                      <Umbrella size={12} className="text-indigo-200 opacity-70" />
                      <span className="font-mono">{weather.rainProb || 0}%</span>
                    </div>

                    <div 
                      className="flex items-center gap-1 cursor-help hover:scale-110 transition-transform"
                      onMouseEnter={() => handleWeatherHover(`Tốc độ gió: ${Math.round(weather.windSpeed)}km/h`)}
                      onMouseLeave={() => handleWeatherHover(null)}
                      onClick={() => handleWeatherInteraction(`Tốc độ gió: ${Math.round(weather.windSpeed)}km/h`)}
                    >
                      <Wind size={12} className="text-slate-200 opacity-70" />
                      <span className="font-mono">{Math.round(weather.windSpeed)}</span>
                    </div>

                    <div 
                      className="flex items-center gap-1 cursor-help hover:scale-110 transition-transform"
                      onMouseEnter={() => handleWeatherHover(`Chất lượng KK: ${weather.aqi} (${getAqiStatus(weather.aqi)})`)}
                      onMouseLeave={() => handleWeatherHover(null)}
                      onClick={() => handleWeatherInteraction(`Chất lượng KK: ${weather.aqi} (${getAqiStatus(weather.aqi)})`)}
                    >
                      <Activity size={12} className={cn(
                        "opacity-70",
                        (weather.aqi || 0) > 100 ? "text-rose-200" : (weather.aqi || 0) > 50 ? "text-amber-200" : "text-emerald-200"
                      )} />
                      <span className="font-mono">{weather.aqi || 0}</span>
                    </div>

                    <div 
                      className="flex items-center gap-1 cursor-help hover:scale-110 transition-transform"
                      onMouseEnter={() => handleWeatherHover(`Cảm giác như: ${Math.round(weather.apparent)}°C`)}
                      onMouseLeave={() => handleWeatherHover(null)}
                      onClick={() => handleWeatherInteraction(`Cảm giác như: ${Math.round(weather.apparent)}°C`)}
                    >
                      <Thermometer size={12} className="text-orange-200 opacity-70" />
                      <span className="font-mono">{Math.round(weather.apparent)}°</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 bg-white/10 px-2 py-0.5 rounded-lg border border-white/10">
                    <div 
                      className="flex items-center gap-1 cursor-help"
                      onMouseEnter={() => handleWeatherHover("Thời tiết hiện tại")}
                      onMouseLeave={() => handleWeatherHover(null)}
                      onClick={() => handleWeatherInteraction("Thời tiết hiện tại")}
                    >
                      {getWeatherIcon(weather.code)}
                      <span className="font-mono">{Math.round(weather.temp)}°C</span>
                    </div>
                    
                    <div 
                      className="ml-1 pl-2 border-l border-white/20 flex items-center gap-1 cursor-help"
                      onMouseEnter={() => handleWeatherHover(`Chỉ số UV: ${weather.uv.toFixed(1)} (${getUvStatus(weather.uv)})`)}
                      onMouseLeave={() => handleWeatherHover(null)}
                      onClick={() => handleWeatherInteraction(`Chỉ số UV: ${weather.uv.toFixed(1)} (${getUvStatus(weather.uv)})`)}
                    >
                      <span className="uppercase tracking-tighter opacity-70 text-[9px]">UV</span>
                      <span className={cn(
                        "font-mono",
                        weather.uv > 7 ? "text-rose-300" : weather.uv > 3 ? "text-amber-300" : "text-emerald-300"
                      )}>
                        {weather.uv.toFixed(1)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Header: Only Greeting */}
          <div className="flex md:hidden flex-col justify-center gap-0.5 flex-1 min-w-0">
            <p className="text-[11px] font-bold text-white uppercase tracking-wider leading-none drop-shadow-md opacity-90">{getGreeting()}</p>
            {editingName ? (
              <div className="relative flex items-center w-full pr-8">
                <input 
                  autoFocus
                  className="w-full bg-white/20 border border-white/40 rounded px-2 py-1 text-sm font-extrabold text-white outline-none"
                  value={editFullName}
                  onChange={e => setEditFullName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleSaveName() }}
                />
                <button 
                  onClick={handleSaveName}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 bg-emerald-500 rounded-full text-white flex items-center justify-center shadow-lg border border-white/20"
                >
                  <Check size={16} strokeWidth={3} />
                </button>
              </div>
            ) : (
              <h1 
                className="text-sm font-extrabold text-white tracking-normal leading-tight capitalize cursor-pointer" 
                style={{ textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}
                onClick={handleEditName}
              >
                {profile?.fullName || user?.displayName || user?.email?.split('@')[0] || "Bạn"}
              </h1>
            )}
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            <Button 
              variant="ghost" 
              size="icon" 
              className={cn(
                "rounded-xl h-10 w-10 transition-all",
                isPlaying ? "text-emerald-300 bg-emerald-500/10" : "text-white/60"
              )}
              onPointerDown={handleMusicPressStart}
              onPointerUp={handleMusicPressEnd}
            >
              {isPlaying ? <Music size={18} className="animate-pulse" /> : <Music size={18} className="opacity-40" />}
            </Button>

            <Button variant="ghost" size="icon" className="text-white/80 hover:text-white hover:bg-white/20 rounded-xl h-10 w-10 transition-all" onClick={() => { play(isDarkMode ? 'toggle_off' : 'toggle_on'); toggleDarkMode(); }}>
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </Button>
            
            <Button 
              variant="ghost" 
              size="icon" 
              className="text-white hover:text-white hover:bg-white/20 rounded-xl h-10 w-10 transition-all relative"
              onClick={() => { play('click'); setShowNotifDialog(true); }}
            >
              <Bell size={18} />
              {hasReminder && (
                <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-rose-500 border-2 border-[#0ea5e9] rounded-full animate-pulse" />
              )}
            </Button>
            <div className="w-[1px] h-4 bg-white/20 mx-0.5" />
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:text-rose-100 hover:bg-rose-500/20 rounded-xl h-10 w-10 transition-all"
              onClick={() => logout()}
            >
              <LogOut size={18} />
            </Button>
          </div>
        </header>

        {/* Mobile Brand Section Below Header - Only shown on Dashboard */}
        {location.pathname === "/" && (
          <div className="md:hidden sticky top-16 z-20 bg-[var(--card-bg-glass)] backdrop-blur-lg border-b border-[var(--card-border)] shadow-sm">
            {/* Brand Row */}
            <div className="py-3 px-6 flex items-center gap-3 relative">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center p-1.5 shadow-md border border-slate-100 shrink-0">
                <HouseLogo className="w-full h-full" />
              </div>
              
              {editingProfile ? (
                <div className="flex-1 flex flex-col gap-1 pr-10">
                  <input 
                    autoFocus
                    className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded px-2 py-1 text-sm font-bold text-slate-800 dark:text-white outline-none"
                    value={editHouseName}
                    onChange={e => setEditHouseName(e.target.value)}
                  />
                  <input 
                    className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded px-2 py-1 text-xs font-bold text-slate-500 uppercase tracking-widest outline-none"
                    value={editRoomName}
                    onChange={e => setEditRoomName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') handleSaveProfile() }}
                  />
                  <button 
                    onClick={handleSaveProfile} 
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-emerald-500 hover:bg-emerald-600 transition-colors rounded-full text-white flex items-center justify-center shadow-lg"
                  >
                    <Check size={16} strokeWidth={3} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex-1 overflow-hidden cursor-pointer" onClick={handleEditProfile}>
                    <p className="text-lg font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
                      <span className="truncate">{profile?.houseName || "DangHouse"}</span>
                      <span className="text-[var(--text-vibrant)] opacity-40 shrink-0">|</span> 
                      <span className="text-sm font-extrabold text-slate-500 dark:text-slate-300 uppercase tracking-widest truncate">{profile?.roomName || "Số phòng"}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[var(--text-vibrant)] font-mono tracking-wider">
                      {time.toLocaleTimeString('en-GB', { hour12: false })}
                    </p>
                  </div>
                </>
              )}
            </div>
            
            {/* Full-width HUD Strip */}
            <div className="bg-slate-500/10 dark:bg-black/20 border-t border-white/10 px-2 py-1.5 flex items-center justify-between text-[10px] font-bold transition-all">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <span className="text-slate-700 dark:text-white font-mono">{time.toLocaleDateString('en-GB')}</span>
                </div>
                <div className="w-[1px] h-3 bg-white/10" />
                <div className="flex items-center gap-1">
                <span className="text-blue-600 dark:text-[var(--text-vibrant)] font-bold font-mono">{formatLunarDate(lunarDate)}</span>
                </div>
              </div>

              {weather && (
                <div className="flex items-center gap-1">
                  {/* Additional Weather Details - Always show if space allows */}
                  <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 border-r border-white/10 pr-1.5">
                    <div className="flex items-center gap-0.5" onClick={() => handleWeatherInteraction(`Độ ẩm: ${weather.humidity}%`)}>
                      <Droplets size={10} className="text-blue-400 opacity-70" />
                      <span className="font-mono text-slate-700 dark:text-slate-300">{weather.humidity}%</span>
                    </div>
                    <div className="flex items-center gap-0.5" onClick={() => handleWeatherInteraction(`Khả năng mưa: ${weather.rainProb || 0}%`)}>
                      <Umbrella size={10} className="text-indigo-400 opacity-70" />
                      <span className="font-mono">{weather.rainProb || 0}%</span>
                    </div>
                    <div className="flex items-center gap-0.5" onClick={() => handleWeatherInteraction(`Tốc độ gió: ${Math.round(weather.windSpeed)}km/h`)}>
                      <Wind size={10} className="text-slate-400 opacity-70" />
                      <span className="font-mono">{Math.round(weather.windSpeed)}</span>
                    </div>
                    <div className="flex items-center gap-0.5" onClick={() => handleWeatherInteraction(`Chất lượng KK: ${weather.aqi} (${getAqiStatus(weather.aqi)})`)}>
                      <Activity size={10} className={cn(
                        "opacity-70",
                        (weather.aqi || 0) > 100 ? "text-rose-500" : (weather.aqi || 0) > 50 ? "text-amber-500" : "text-emerald-500"
                      )} />
                      <span className="font-mono">{weather.aqi || 0}</span>
                    </div>
                    <div className="flex items-center gap-0.5" onClick={() => handleWeatherInteraction(`Cảm giác như: ${Math.round(weather.apparent)}°C`)}>
                      <Thermometer size={10} className="text-orange-400 opacity-70" />
                      <span className="font-mono whitespace-nowrap">{Math.round(weather.apparent)}°</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-0.5 text-slate-500 dark:text-slate-400" onClick={() => handleWeatherInteraction(`Chỉ số UV: ${weather.uv.toFixed(1)} (${getUvStatus(weather.uv)})`)}>
                      <span className="uppercase tracking-tighter opacity-70 text-[8px]">UV</span>
                      <span className={cn(
                        "font-mono",
                        weather.uv > 7 ? "text-rose-500" : weather.uv > 3 ? "text-amber-500" : "text-emerald-500"
                      )}>
                        {weather.uv.toFixed(1)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 bg-white/5 dark:bg-white/5 px-1 py-0.5 rounded border border-white/10 shadow-sm" onClick={() => handleWeatherInteraction("Thời tiết hiện tại")}>
                      {getWeatherIcon(weather.code)}
                      <span className="text-slate-800 dark:text-white font-mono">{Math.round(weather.temp)}°C</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Content */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-transparent py-0 md:py-4 px-0 md:px-8 pb-20 md:pb-8 relative">
          <div className="w-full max-w-6xl mx-auto">
            {/* Weather Tooltip */}
            {activeTooltip && (
              <div className="fixed top-20 left-1/2 -translate-x-1/2 px-4 py-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 z-[100] flex items-center gap-2 animate-in fade-in zoom-in slide-in-from-top-2 duration-300">
                <div className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                <span className="text-[11px] font-bold text-slate-700 dark:text-white whitespace-nowrap">
                  {activeTooltip}
                </span>
              </div>
            )}
            {children}
          </div>
        </main>

        <Dialog open={showNotifDialog} onOpenChange={setShowNotifDialog}>
          <DialogContent className="max-w-[90vw] md:max-w-md rounded-[2rem] p-0 overflow-hidden border-none shadow-2xl">
            <DialogHeader className="p-6 bg-gradient-to-br from-[#0ea5e9] to-[#0369a1] text-white">
              <DialogTitle className="text-xl font-black flex items-center gap-3">
                <Bell className="animate-bounce" /> Thông báo
              </DialogTitle>
              <DialogDescription className="sr-only">
                Danh sách các thông báo quan trọng từ hệ thống DangHouse.
              </DialogDescription>
            </DialogHeader>
            <div className="p-8 bg-[var(--card-bg-glass)] backdrop-blur-xl">
              {hasReminder ? (
                <div className="space-y-4">
                  <div className="w-16 h-16 bg-rose-100 dark:bg-rose-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Wallet size={32} className="text-rose-500" />
                  </div>
                  <div className="text-center">
                    <h3 className="text-lg font-black text-slate-800 dark:text-white mb-2">Nhắc nhở nhập liệu</h3>
                    <p className="text-sm font-bold text-slate-500 dark:text-slate-400 leading-relaxed">
                      Đã qua ngày 10 của tháng {currentMonth + 1}/{currentYear} nhưng hệ thống chưa thấy hóa đơn được ghi nhận.
                    </p>
                    <p className="text-[10px] uppercase tracking-widest font-bold text-rose-500 mt-4 bg-rose-50 dark:bg-rose-900/20 py-2 px-4 rounded-full inline-block">
                      Vui lòng cập nhật ngay!
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10">
                  <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Home size={32} className="text-emerald-500" />
                  </div>
                  <p className="text-sm font-bold text-slate-500 dark:text-slate-400">
                    Bạn hiện không có thông báo quan trọng nào. Mọi thứ đều ổn!
                  </p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-gradient-to-t from-[#0369a1] to-[#0ea5e9] border-t border-white/10 flex items-center justify-around h-16 z-40 px-0 shadow-[0_-10px_50px_rgba(3,105,161,0.5)]">
        {navItems.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link 
              key={item.href} 
              to={item.href} 
              onClick={() => play('click')}
              className={cn(
                "flex flex-col items-center justify-center gap-1 transition-all",
                isActive ? "text-white scale-110" : "text-white/60"
              )}
            >
              <div className={cn(
                "p-3 rounded-2xl transition-all",
                isActive ? "bg-white/20 shadow-[inset_0_2px_4px_rgba(255,255,255,0.2)]" : "bg-transparent"
              )}>
                <item.icon size={22} strokeWidth={isActive ? 3 : 2} />
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
