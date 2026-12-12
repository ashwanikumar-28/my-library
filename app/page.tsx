"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  MessageCircle,
  Plus,
  CheckCircle,
  Trash2,
  X,
  AlertCircle,
  Search,
  Lock,
  LogOut,
  ShieldCheck,
  KeyRound,
  IndianRupee,
  RefreshCw,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Library = {
  id: number;
  library_name: string;
  location: string;
  login_id: string;
  password: string;
  total_seats: number;
  trial_end_date: string;
  locked_device_id: string | null;
  is_active: boolean;
};

type Seat = {
  id: number;
  library_id: number;
  seat_number: number;
  locker_no: string | null;
  morning_student: string | null;
  morning_phone: string | null;
  morning_due: string | null;
  morning_fee: number;
  evening_student: string | null;
  evening_phone: string | null;
  evening_due: string | null;
  evening_fee: number;
  is_full_day: boolean;
};

export default function SeatMitraApp() {
  // Auth & Device Lock states
  const [currentLibrary, setCurrentLibrary] = useState<Library | null>(null);
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(true);

  // Super Admin states
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPin, setAdminPin] = useState("");
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [allLibraries, setAllLibraries] = useState<Library[]>([]);
  const [newLibName, setNewLibName] = useState("");
  const [newLibLocation, setNewLibLocation] = useState("Indira Nagar, Lucknow");
  const [newLibLogin, setNewLibLogin] = useState("");
  const [newLibPass, setNewLibPass] = useState("");
  const [newLibSeats, setNewLibSeats] = useState("60");

  // Dashboard states
  const [seats, setSeats] = useState<Seat[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "MORNING" | "EVENING" | "FULL_DAY">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);

  // Booking form states
  const [bookingType, setBookingType] = useState<"MORNING" | "EVENING" | "FULL_DAY">("MORNING");
  const [studentName, setStudentName] = useState("");
  const [studentPhone, setStudentPhone] = useState("");
  const [lockerNo, setLockerNo] = useState("");
  const [feeAmount, setFeeAmount] = useState("800");
  const [dueDate, setDueDate] = useState("");

  const getDeviceId = () => {
    let devId = localStorage.getItem("seatmitra_device_id");
    if (!devId) {
      devId = "DEV-" + Math.random().toString(36).substring(2, 12).toUpperCase();
      localStorage.setItem("seatmitra_device_id", devId);
    }
    return devId;
  };

  // Check saved session on load
  useEffect(() => {
    const savedLibId = localStorage.getItem("seatmitra_lib_id");
    if (savedLibId) {
      verifySession(Number(savedLibId));
    } else {
      setAuthLoading(false);
    }
  }, []);

  const verifySession = async (libId: number) => {
    const { data, error } = await supabase
      .from("libraries")
      .select("*")
      .eq("id", libId)
      .single();

    if (!error && data) {
      const myDevId = getDeviceId();
      if (data.locked_device_id && data.locked_device_id !== myDevId) {
        localStorage.removeItem("seatmitra_lib_id");
        setAuthError("This account is locked to another device. Contact SeatMitra Admin.");
      } else {
        setCurrentLibrary(data);
        fetchSeats(data.id);
      }
    }
    setAuthLoading(false);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    const { data, error } = await supabase
      .from("libraries")
      .select("*")
      .eq("login_id", loginId.trim())
      .eq("password", password.trim())
      .single();

    if (error || !data) {
      setAuthError("Invalid Login ID or Password.");
      setAuthLoading(false);
      return;
    }

    if (!data.is_active) {
      setAuthError("Your library subscription is paused. Please contact SeatMitra support.");
      setAuthLoading(false);
      return;
    }

    const myDevId = getDeviceId();
    if (data.locked_device_id && data.locked_device_id !== myDevId) {
      setAuthError("Access Denied: Account is already locked to another registered device.");
      setAuthLoading(false);
      return;
    }

    // Bind this device on first login
    if (!data.locked_device_id) {
      await supabase.from("libraries").update({ locked_device_id: myDevId }).eq("id", data.id);
      data.locked_device_id = myDevId;
    }

    localStorage.setItem("seatmitra_lib_id", String(data.id));
    setCurrentLibrary(data);
    fetchSeats(data.id);
    setAuthLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("seatmitra_lib_id");
    setCurrentLibrary(null);
    setSeats([]);
  };

  const fetchSeats = async (libId: number) => {
    setLoading(true);
    const { data, error } = await supabase
      .from("seats")
      .select("*")
      .eq("library_id", libId)
      .order("seat_number", { ascending: true });
    if (!error && data) setSeats(data);
    setLoading(false);
  };

  // Admin functions
  const fetchAllLibraries = async () => {
    const { data } = await supabase.from("libraries").select("*").order("id", { ascending: true });
    if (data) setAllLibraries(data);
  };

  const handleCreateLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    const seatCount = Number(newLibSeats) || 60;
    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + 30);

    const { data: libData, error } = await supabase
      .from("libraries")
      .insert({
        library_name: newLibName,
        location: newLibLocation,
        login_id: newLibLogin.trim(),
        password: newLibPass.trim(),
        total_seats: seatCount,
        trial_end_date: trialEnd.toISOString().split("T")[0],
      })
      .select()
      .single();

    if (error || !libData) {
      alert("Error creating library: " + (error?.message || "Duplicate Login ID"));
      return;
    }

    const seatRows = Array.from({ length: seatCount }, (_, i) => ({
      library_id: libData.id,
      seat_number: i + 1,
    }));
    await supabase.from("seats").insert(seatRows);

    setNewLibName("");
    setNewLibLogin("");
    setNewLibPass("");
    fetchAllLibraries();
    alert(`Library "${libData.library_name}" created with ${seatCount} seats!`);
  };

  const resetDeviceLock = async (libId: number) => {
    await supabase.from("libraries").update({ locked_device_id: null }).eq("id", libId);
    fetchAllLibraries();
    alert("Device lock cleared! Owner can now login on a new device.");
  };

  const extendTrial = async (lib: Library) => {
    const base = new Date(lib.trial_end_date) > new Date() ? new Date(lib.trial_end_date) : new Date();
    base.setDate(base.getDate() + 30);
    await supabase
      .from("libraries")
      .update({ trial_end_date: base.toISOString().split("T")[0], is_active: true })
      .eq("id", lib.id);
    fetchAllLibraries();
  };
  const deleteLibrary = async (lib: Library) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete "${lib.library_name}" and all its seats?`
    );
    if (!confirmDelete) return;
    await supabase.from("libraries").delete().eq("id", lib.id);
    fetchAllLibraries();
  };

  // Helper calculations
  const getDaysDiff = (dateStr: string | null) => {
    if (!dateStr) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dateStr);
    return Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  const getStatusColor = (student: string | null, due: string | null) => {
    if (!student) return "bg-emerald-100 text-emerald-800 border-emerald-300";
    const diff = getDaysDiff(due);
    if (diff !== null && diff < 0) return "bg-rose-100 text-rose-800 border-rose-400";
    if (diff !== null && diff <= 3) return "bg-amber-100 text-amber-800 border-amber-400";
    return "bg-blue-100 text-blue-800 border-blue-300";
  };

  const openSeatModal = (seat: Seat) => {
    setSelectedSeat(seat);
    setStudentName("");
    setStudentPhone("");
    setLockerNo(seat.locker_no || "");
    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 30);
    setDueDate(nextMonth.toISOString().split("T")[0]);

    if (!seat.morning_student) {
      setBookingType("MORNING");
      setFeeAmount("800");
    } else if (!seat.evening_student) {
      setBookingType("EVENING");
      setFeeAmount("800");
    }
  };

  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeat || !currentLibrary || !studentName || !studentPhone) return;

    let updateData: Partial<Seat> = { locker_no: lockerNo.trim() || null };
    if (bookingType === "FULL_DAY") {
      updateData = {
        ...updateData,
        is_full_day: true,
        morning_student: studentName,
        morning_phone: studentPhone,
        morning_due: dueDate,
        morning_fee: Number(feeAmount),
        evening_student: studentName,
        evening_phone: studentPhone,
        evening_due: dueDate,
        evening_fee: Number(feeAmount),
      };
    } else if (bookingType === "MORNING") {
      updateData = {
        ...updateData,
        is_full_day: false,
        morning_student: studentName,
        morning_phone: studentPhone,
        morning_due: dueDate,
        morning_fee: Number(feeAmount),
      };
    } else {
      updateData = {
        ...updateData,
        is_full_day: false,
        evening_student: studentName,
        evening_phone: studentPhone,
        evening_due: dueDate,
        evening_fee: Number(feeAmount),
      };
    }

    await supabase.from("seats").update(updateData).eq("id", selectedSeat.id);
    setSelectedSeat(null);
    fetchSeats(currentLibrary.id);
  };

  const handleRenew = async (seat: Seat, shift: "MORNING" | "EVENING" | "FULL_DAY") => {
    if (!currentLibrary) return;
    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 30);
    const newDue = nextMonth.toISOString().split("T")[0];

    let updateData: Partial<Seat> = {};
    if (shift === "FULL_DAY") {
      updateData = { morning_due: newDue, evening_due: newDue };
    } else if (shift === "MORNING") {
      updateData = { morning_due: newDue };
    } else {
      updateData = { evening_due: newDue };
    }

    await supabase.from("seats").update(updateData).eq("id", seat.id);
    setSelectedSeat(null);
    fetchSeats(currentLibrary.id);
  };

  const handleVacate = async (seat: Seat, shift: "MORNING" | "EVENING" | "FULL_DAY") => {
    if (!currentLibrary) return;
    let updateData: Partial<Seat> = {};
    if (shift === "FULL_DAY") {
      updateData = {
        is_full_day: false,
        locker_no: null,
        morning_student: null,
        morning_phone: null,
        morning_due: null,
        evening_student: null,
        evening_phone: null,
        evening_due: null,
      };
    } else if (shift === "MORNING") {
      updateData = {
        morning_student: null,
        morning_phone: null,
        morning_due: null,
        locker_no: seat.evening_student ? seat.locker_no : null,
      };
    } else {
      updateData = {
        evening_student: null,
        evening_phone: null,
        evening_due: null,
        locker_no: seat.morning_student ? seat.locker_no : null,
      };
    }

    await supabase.from("seats").update(updateData).eq("id", seat.id);
    setSelectedSeat(null);
    fetchSeats(currentLibrary.id);
  };

  const getReminderText = (name: string | null, seatNo: number, shift: string, fee: number) => {
    const libName = currentLibrary?.library_name || "Our Library";
    return `Hello ${name}, your monthly library fee of ₹${fee} for Seat No. ${seatNo} (${shift}) at ${libName} is due. Kindly clear the dues to keep your seat reserved. Thank you!`;
  };

  const sendWhatsApp = (phone: string | null, name: string | null, seatNo: number, shift: string, fee: number) => {
    if (!phone || !name) return;
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    const msg = getReminderText(name, seatNo, shift, fee);
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const url = isMobile
      ? `https://wa.me{cleanPhone}?text=${encodeURIComponent(msg)}`
      : `https://whatsapp.com{cleanPhone}&text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank");
  };

  const copyReminder = (name: string | null, seatNo: number, shift: string, fee: number) => {
    if (!name) return;
    navigator.clipboard.writeText(getReminderText(name, seatNo, shift, fee));
    alert("Reminder text copied!");
  };

  // 1. LOADING SCREEN
  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading SeatMitra...</div>;
  }

  // 2. LOGIN & SUPER ADMIN SCREEN
  if (!currentLibrary) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-100">
        <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg max-w-md w-full border border-slate-200">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="bg-blue-50 p-3 rounded-2xl mb-3">
              <svg viewBox="0 0 512 512" className="w-12 h-12">
                <rect width="512" height="512" rx="112" fill="#1d4ed8" />
                <path d="M128 168c0-18 14-32 32-32h76c12 0 20 8 20 20v168c0-12-8-20-20-20h-76c-18 0-32-14-32-32V168z" fill="#ffffff" />
                <path d="M384 168c0-18-14-32-32-32h-76c-12 0-20 8-20 20v168c0-12 8-20 20-20h76c18 0 32-14 32-32V168z" fill="#93c5fd" />
                <path d="M256 324v64M196 388h120" stroke="#ffffff" strokeWidth="24" strokeLinecap="round" />
                <path d="M292 224l36 36 72-76" fill="none" stroke="#10b981" strokeWidth="32" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-800">SeatMitra</h1>
            <p className="text-xs text-slate-500 mt-1">Smart Self-Study Library Management System</p>
          </div>

          {authError && (
            <div className="bg-rose-50 border border-rose-300 text-rose-700 text-xs p-3 rounded-xl mb-4 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Library Login ID</label>
              <input
                type="text"
                required
                placeholder="Enter your Login ID"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                className="w-full border border-slate-300 rounded-xl p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-xl p-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold py-2.5 rounded-xl text-sm shadow-sm"
            >
              Login to Library Dashboard
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 flex justify-between items-center text-xs text-slate-400">
            <span>Single-Device Protected</span>
            <button
              onClick={() => {
                setShowAdminModal(true);
                setIsAdminUnlocked(false);
                setAdminPin("");
              }}
              className="text-slate-500 hover:text-blue-700 font-medium underline"
            >
              Founder Admin
            </button>
          </div>
        </div>

        {/* Super Admin Modal */}
        {showAdminModal && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center border-b pb-3 mb-4">
                <h3 className="text-lg font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-5 h-5 text-blue-700" /> SeatMitra Founder Panel
                </h3>
                <button onClick={() => setShowAdminModal(false)}><X className="w-5 h-5" /></button>
              </div>

              {!isAdminUnlocked ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">Enter Founder Master PIN to manage client libraries:</p>
                  <input
                    type="password"
                    placeholder="MASTER PIN"
                    value={adminPin}
                    onChange={(e) => setAdminPin(e.target.value)}
                    className="w-full border rounded-lg p-2 text-sm"
                  />
                  <button
                    onClick={() => {
                      if (adminPin === "AJ@2220") {
                        setIsAdminUnlocked(true);
                        fetchAllLibraries();
                      } else {
                        alert("Wrong PIN");
                      }
                    }}
                    className="w-full bg-slate-800 text-white py-2 rounded-lg text-sm font-semibold"
                  >
                    Unlock Admin Panel
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <form onSubmit={handleCreateLibrary} className="bg-slate-50 p-3 rounded-xl border space-y-2.5">
                    <p className="text-xs font-bold text-slate-700 uppercase">+ Onboard New Client Library (30-Day Trial)</p>
                    <input type="text" required placeholder="Library Name (e.g. Shiksha Library)" value={newLibName} onChange={(e) => setNewLibName(e.target.value)} className="w-full border rounded p-2 text-xs bg-white" />
                    <input type="text" required placeholder="Area / City" value={newLibLocation} onChange={(e) => setNewLibLocation(e.target.value)} className="w-full border rounded p-2 text-xs bg-white" />
                    <div className="grid grid-cols-3 gap-2">
                      <input type="text" required placeholder="Login ID" value={newLibLogin} onChange={(e) => setNewLibLogin(e.target.value)} className="border rounded p-2 text-xs bg-white" />
                      <input type="text" required placeholder="Password" value={newLibPass} onChange={(e) => setNewLibPass(e.target.value)} className="border rounded p-2 text-xs bg-white" />
                      <input type="number" required placeholder="Seats" value={newLibSeats} onChange={(e) => setNewLibSeats(e.target.value)} className="border rounded p-2 text-xs bg-white" />
                    </div>
                    <button type="submit" className="w-full bg-blue-700 text-white py-2 rounded-lg text-xs font-semibold">
                      Create Account & Generate Seats
                    </button>
                  </form>

                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-700 uppercase">Active Client Libraries</p>
                    {allLibraries.map((lib) => (
                      <div key={lib.id} className="border rounded-xl p-3 text-xs flex flex-col gap-2 bg-white">
                        <div className="flex justify-between">
                          <div>
                            <p className="font-bold text-sm">{lib.library_name} ({lib.total_seats} Seats)</p>
                            <p className="text-slate-500">ID: <b>{lib.login_id}</b> | Pass: <b>{lib.password}</b></p>
                            <p className="text-slate-500">Trial Ends: <b>{lib.trial_end_date}</b> | Device: {lib.locked_device_id ? "Locked" : "Open"}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => resetDeviceLock(lib.id)} className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded font-medium flex items-center gap-1">
                            <KeyRound className="w-3 h-3" /> Reset Device Lock
                          </button>
                          <button onClick={() => extendTrial(lib)} className="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded font-medium flex items-center gap-1">
                            <RefreshCw className="w-3 h-3" /> +30 Days Trial
                          </button>
                          <button onClick={() => deleteLibrary(lib)} className="bg-rose-100 text-rose-700 px-2.5 py-1 rounded font-medium flex items-center gap-1">
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. TRIAL EXPIRED LOCK SCREEN
  const trialDaysLeft = getDaysDiff(currentLibrary.trial_end_date) ?? 0;
  if (trialDaysLeft < 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-100">
        <div className="bg-white p-6 rounded-2xl shadow-lg max-w-md w-full text-center border border-rose-200">
          <Lock className="w-12 h-12 text-rose-600 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800">30-Day Free Trial Expired</h2>
          <p className="text-sm text-slate-600 mt-2">
            Your free trial for <b>{currentLibrary.library_name}</b> ended on {currentLibrary.trial_end_date}. All your student records are safely stored.
          </p>
          <div className="bg-blue-50 p-3 rounded-xl mt-4 text-xs text-blue-900">
            To unlock unlimited access, please complete your monthly subscription (<b>₹999/month</b>) with the SeatMitra team.
          </div>
          <button onClick={handleLogout} className="mt-5 text-xs text-slate-500 underline">
            Logout
          </button>
        </div>
      </div>
    );
  }

  // 4. MAIN LIBRARY DASHBOARD
  const morningFree = seats.filter((s) => !s.morning_student).length;
  const eveningFree = seats.filter((s) => !s.evening_student).length;

  const monthlyExpectedCollection = seats.reduce((sum, s) => {
    if (s.is_full_day && s.morning_student) return sum + (s.morning_fee || 0);
    let seatSum = 0;
    if (s.morning_student) seatSum += s.morning_fee || 0;
    if (s.evening_student) seatSum += s.evening_fee || 0;
    return sum + seatSum;
  }, 0);

  const urgentList: { seat: Seat; shift: string; name: string; phone: string; fee: number; days: number }[] = [];
  seats.forEach((s) => {
    if (s.is_full_day && s.morning_student) {
      const d = getDaysDiff(s.morning_due);
      if (d !== null && d <= 3) {
        urgentList.push({ seat: s, shift: "Full Day", name: s.morning_student, phone: s.morning_phone || "", fee: s.morning_fee, days: d });
      }
    } else {
      if (s.morning_student) {
        const d = getDaysDiff(s.morning_due);
        if (d !== null && d <= 3) {
          urgentList.push({ seat: s, shift: "Morning (7am-3pm)", name: s.morning_student, phone: s.morning_phone || "", fee: s.morning_fee, days: d });
        }
      }
      if (s.evening_student) {
        const d = getDaysDiff(s.evening_due);
        if (d !== null && d <= 3) {
          urgentList.push({ seat: s, shift: "Evening (3pm-10pm)", name: s.evening_student, phone: s.evening_phone || "", fee: s.evening_fee, days: d });
        }
      }
    }
  });

  const filteredSeats = seats.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      String(s.seat_number).includes(q) ||
      (s.locker_no && s.locker_no.toLowerCase().includes(q)) ||
      (s.morning_student && s.morning_student.toLowerCase().includes(q)) ||
      (s.morning_phone && s.morning_phone.includes(q)) ||
      (s.evening_student && s.evening_student.toLowerCase().includes(q)) ||
      (s.evening_phone && s.evening_phone.includes(q));

    if (!matchesSearch) return false;
    if (filter === "MORNING") return !s.morning_student;
    if (filter === "EVENING") return !s.evening_student;
    if (filter === "FULL_DAY") return s.is_full_day;
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto p-4 pb-20">
      {/* Branded Header */}
      <header className="bg-gradient-to-r from-blue-700 to-blue-600 text-white p-4 rounded-2xl shadow-md mb-6 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="bg-white p-1.5 rounded-xl shadow-sm shrink-0">
            <svg viewBox="0 0 512 512" className="w-9 h-9">
              <rect width="512" height="512" rx="112" fill="#1d4ed8" />
              <path d="M128 168c0-18 14-32 32-32h76c12 0 20 8 20 20v168c0-12-8-20-20-20h-76c-18 0-32-14-32-32V168z" fill="#ffffff" />
              <path d="M384 168c0-18-14-32-32-32h-76c-12 0-20 8-20 20v168c0-12 8-20 20-20h76c18 0 32-14 32-32V168z" fill="#93c5fd" />
              <path d="M256 324v64M196 388h120" stroke="#ffffff" strokeWidth="24" strokeLinecap="round" />
              <path d="M292 224l36 36 72-76" fill="none" stroke="#10b981" strokeWidth="32" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl md:text-2xl font-extrabold tracking-tight">{currentLibrary.library_name}</h1>
              <span className="bg-emerald-500 text-white text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-bold">
                SeatMitra
              </span>
            </div>
            <p className="text-blue-100 text-xs">{currentLibrary.location} • Trial: {trialDaysLeft} days left</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="bg-blue-800/80 hover:bg-blue-900 border border-blue-400/30 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" /> Logout
        </button>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <div className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-[11px] text-slate-500 font-medium">Total Capacity</p>
          <p className="text-xl font-bold text-slate-800">{seats.length}</p>
        </div>
        <div className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-[11px] text-slate-500 font-medium">Morning Available</p>
          <p className="text-xl font-bold text-emerald-600">{morningFree}</p>
        </div>
        <div className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-[11px] text-slate-500 font-medium">Evening Available</p>
          <p className="text-xl font-bold text-emerald-600">{eveningFree}</p>
        </div>
        <div className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200">
          <p className="text-[11px] text-slate-500 font-medium">Fees Due / Expiring</p>
          <p className="text-xl font-bold text-rose-600">{urgentList.length}</p>
        </div>
        <div className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200 col-span-2 md:col-span-1">
          <p className="text-[11px] text-slate-500 font-medium">Monthly Revenue</p>
          <p className="text-xl font-bold text-blue-700 flex items-center">
            <IndianRupee className="w-4 h-4" />{monthlyExpectedCollection.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Search & Filter Row */}
      <div className="flex flex-col md:flex-row justify-between gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "ALL", label: "All Seats" },
            { id: "MORNING", label: "Morning Available (7am–3pm)" },
            { id: "EVENING", label: "Evening Available (3pm–10pm)" },
            { id: "FULL_DAY", label: "Full Day Occupied" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filter === tab.id ? "bg-blue-700 text-white" : "bg-white text-slate-700 border border-slate-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search name, phone, seat, locker..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
          />
        </div>
      </div>

      {/* Color Legend */}
      <div className="flex flex-wrap gap-4 text-xs mb-4 bg-white p-3 rounded-xl border border-slate-200">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-400"></span> Available</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-blue-500"></span> Occupied</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-400"></span> Due in 3 Days</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-rose-500"></span> Overdue</span>
      </div>

      {/* Live Seat Grid */}
      {loading ? (
        <p className="text-center py-10 text-slate-500">Loading seat map...</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3 mb-8">
          {filteredSeats.map((seat) => (
            <div
              key={seat.id}
              onClick={() => openSeatModal(seat)}
              className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition cursor-pointer overflow-hidden"
            >
              <div className="bg-slate-800 text-white text-xs font-bold py-1 px-2 flex justify-between items-center">
                <span>SEAT {seat.seat_number.toString().padStart(2, "0")}</span>
                {seat.locker_no && (
                  <span className="bg-amber-500 text-slate-900 text-[9px] px-1.5 rounded font-extrabold">
                    L-{seat.locker_no}
                  </span>
                )}
              </div>

              {seat.is_full_day ? (
                <div className={`p-3 text-center border-t ${getStatusColor(seat.morning_student, seat.morning_due)}`}>
                  <p className="text-[10px] font-bold uppercase tracking-wider">FULL DAY (7am–10pm)</p>
                  <p className="text-xs font-semibold truncate mt-1">{seat.morning_student}</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  <div className={`p-2 ${getStatusColor(seat.morning_student, seat.morning_due)}`}>
                    <div className="flex justify-between text-[10px] font-bold">
                      <span>7am–3pm</span>
                      <span>{seat.morning_student ? "Booked" : "Available"}</span>
                    </div>
                    <p className="text-xs font-medium truncate mt-0.5">
                      {seat.morning_student || "+ Assign"}
                    </p>
                  </div>
                  <div className={`p-2 ${getStatusColor(seat.evening_student, seat.evening_due)}`}>
                    <div className="flex justify-between text-[10px] font-bold">
                      <span>3pm–10pm</span>
                      <span>{seat.evening_student ? "Booked" : "Available"}</span>
                    </div>
                    <p className="text-xs font-medium truncate mt-0.5">
                      {seat.evening_student || "+ Assign"}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Urgent Fee Reminders Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <h2 className="text-base md:text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600" />
          Pending & Upcoming Fee Renewals (Due Within 3 Days)
        </h2>
        {urgentList.length === 0 ? (
          <p className="text-sm text-slate-500">All student fees are up to date. No pending dues.</p>
        ) : (
          <div className="space-y-2">
            {urgentList.map((item, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 gap-2">
                <div>
                  <p className="font-semibold text-sm text-slate-800">
                    {item.name} <span className="text-xs text-slate-500">(Seat {item.seat.seat_number} • {item.shift})</span>
                  </p>
                  <p className="text-xs text-rose-600 font-medium">
                    Fee: ₹{item.fee} • {item.days < 0 ? `${Math.abs(item.days)} days overdue` : item.days === 0 ? "Due today" : `Due in ${item.days} days`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => copyReminder(item.name, item.seat.seat_number, item.shift, item.fee)}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-3 py-2 rounded-lg"
                  >
                    Copy Text
                  </button>
                  <button
                    onClick={() => sendWhatsApp(item.phone, item.name, item.seat.seat_number, item.shift, item.fee)}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" /> Send WhatsApp
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <footer className="text-center text-xs text-slate-400 mt-8">
        Powered by <span className="font-semibold text-slate-600">SeatMitra</span> • Device-Locked SaaS Edition
      </footer>

      {/* Seat Details & Booking Modal */}
      {selectedSeat && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-lg font-bold">
                Seat No. {selectedSeat.seat_number} {selectedSeat.locker_no && `(Locker ${selectedSeat.locker_no})`}
              </h3>
              <button onClick={() => setSelectedSeat(null)} className="p-1 text-slate-500 hover:text-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedSeat.is_full_day ? (
              <div className="bg-blue-50 p-3 rounded-xl border border-blue-200 mb-4">
                <p className="text-xs font-bold text-blue-800">FULL DAY OCCUPIED (7:00 AM – 10:00 PM)</p>
                <p className="font-semibold text-sm mt-1">{selectedSeat.morning_student} ({selectedSeat.morning_phone})</p>
                <p className="text-xs text-slate-600">Next Due: {selectedSeat.morning_due} • Fee: ₹{selectedSeat.morning_fee}</p>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => handleRenew(selectedSeat, "FULL_DAY")} className="bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> Renew (+30d)
                  </button>
                  <button onClick={() => sendWhatsApp(selectedSeat.morning_phone, selectedSeat.morning_student, selectedSeat.seat_number, "Full Day", selectedSeat.morning_fee)} className="bg-blue-600 text-white text-xs px-3 py-1.5 rounded-lg">
                    WhatsApp
                  </button>
                  <button onClick={() => handleVacate(selectedSeat, "FULL_DAY")} className="bg-rose-600 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1">
                    <Trash2 className="w-3.5 h-3.5" /> Vacate
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 mb-4">
                {selectedSeat.morning_student && (
                  <div className="bg-blue-50 p-3 rounded-xl border border-blue-200">
                    <p className="text-xs font-bold text-blue-800">MORNING SHIFT (7:00 AM – 3:00 PM)</p>
                    <p className="font-semibold text-sm">{selectedSeat.morning_student} ({selectedSeat.morning_phone})</p>
                    <p className="text-xs text-slate-600">Next Due: {selectedSeat.morning_due} • ₹{selectedSeat.morning_fee}</p>
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => handleRenew(selectedSeat, "MORNING")} className="bg-emerald-600 text-white text-xs px-2.5 py-1 rounded">Renew (+30d)</button>
                      <button onClick={() => sendWhatsApp(selectedSeat.morning_phone, selectedSeat.morning_student, selectedSeat.seat_number, "Morning 7am-3pm", selectedSeat.morning_fee)} className="bg-blue-600 text-white text-xs px-2.5 py-1 rounded">WhatsApp</button>
                      <button onClick={() => handleVacate(selectedSeat, "MORNING")} className="bg-rose-600 text-white text-xs px-2.5 py-1 rounded">Vacate</button>
                    </div>
                  </div>
                )}

                {selectedSeat.evening_student && (
                  <div className="bg-blue-50 p-3 rounded-xl border border-blue-200">
                    <p className="text-xs font-bold text-blue-800">EVENING SHIFT (3:00 PM – 10:00 PM)</p>
                    <p className="font-semibold text-sm">{selectedSeat.evening_student} ({selectedSeat.evening_phone})</p>
                    <p className="text-xs text-slate-600">Next Due: {selectedSeat.evening_due} • ₹{selectedSeat.evening_fee}</p>
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => handleRenew(selectedSeat, "EVENING")} className="bg-emerald-600 text-white text-xs px-2.5 py-1 rounded">Renew (+30d)</button>
                      <button onClick={() => sendWhatsApp(selectedSeat.evening_phone, selectedSeat.evening_student, selectedSeat.seat_number, "Evening 3pm-10pm", selectedSeat.evening_fee)} className="bg-blue-600 text-white text-xs px-2.5 py-1 rounded">WhatsApp</button>
                      <button onClick={() => handleVacate(selectedSeat, "EVENING")} className="bg-rose-600 text-white text-xs px-2.5 py-1 rounded">Vacate</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!selectedSeat.is_full_day && (!selectedSeat.morning_student || !selectedSeat.evening_student) && (
              <form onSubmit={handleSaveBooking} className="space-y-3 border-t pt-3">
                <p className="text-sm font-bold text-slate-700 flex items-center gap-1">
                  <Plus className="w-4 h-4" /> Assign New Student
                </p>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Select Shift</label>
                  <select
                    value={bookingType}
                    onChange={(e) => {
                      const val = e.target.value as "MORNING" | "EVENING" | "FULL_DAY";
                      setBookingType(val);
                      setFeeAmount(val === "FULL_DAY" ? "1400" : "800");
                    }}
                    className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                  >
                    {!selectedSeat.morning_student && <option value="MORNING">Morning (7:00 AM – 3:00 PM)</option>}
                    {!selectedSeat.evening_student && <option value="EVENING">Evening (3:00 PM – 10:00 PM)</option>}
                    {!selectedSeat.morning_student && !selectedSeat.evening_student && (
                      <option value="FULL_DAY">Full Day (7:00 AM – 10:00 PM)</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Student Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">WhatsApp Mobile</label>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit number"
                      value={studentPhone}
                      onChange={(e) => setStudentPhone(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Locker No. (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. L-12"
                      value={lockerNo}
                      onChange={(e) => setLockerNo(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Monthly Fee (₹)</label>
                    <input
                      type="number"
                      required
                      value={feeAmount}
                      onChange={(e) => setFeeAmount(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Next Due Date</label>
                    <input
                      type="date"
                      required
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold py-2.5 rounded-lg text-sm"
                >
                  Confirm Seat Booking
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
