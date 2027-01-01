"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { jsPDF } from "jspdf";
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
  FileText,
  Printer,
  Crown,
  Clock,
  UserPlus,
  LogIn,
  Sparkles,
  QrCode,
  Image as ImageIcon,
  Wallet,
  LayoutGrid,
  Bell,
  Copy,
} from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const ADMIN_LOGIN_ID = "AJ2220";
const ADMIN_PASSWORD = "AJ@2220";
const FOUNDER_UPI_ID = "rs3751993@oksbi";

type Library = {
  id: number;
  library_name: string;
  location: string;
  owner_phone?: string | null;
  login_id: string;
  password: string;
  total_seats: number;
  trial_end_date: string;
  locked_device_id: string | null;
  is_active: boolean;
  plan_type: "BASIC" | "PRO";
  billing_cycle?: string | null;
  last_payment_ref?: string | null;
  plan_status?: string | null;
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
  morning_timing: string | null;
  evening_student: string | null;
  evening_phone: string | null;
  evening_due: string | null;
  evening_fee: number;
  evening_timing: string | null;
  full_day_timing: string | null;
  is_full_day: boolean;
};

type AdmissionRequest = {
  id: number;
  library_id: number;
  student_name: string;
  student_phone: string;
  preferred_shift: "MORNING" | "EVENING" | "FULL_DAY";
  joining_date: string;
  status: string;
};

type ExpenseItem = {
  id: number;
  library_id: number;
  title: string;
  amount: number;
  expense_date: string;
};

type ReceiptData = {
  receiptNo: string;
  libraryName: string;
  location: string;
  studentName: string;
  studentPhone: string;
  seatNumber: number;
  lockerNo: string | null;
  shiftLabel: string;
  timing: string;
  amount: number;
  nextDueDate: string;
  issuedOn: string;
};

export default function SeatMitraApp() {
  // Public Student Admission Form Mode (?join=library_login_id)
  const [joinLibCode, setJoinLibCode] = useState<string | null>(null);
  const [joinLibraryInfo, setJoinLibraryInfo] = useState<Library | null>(null);
  const [pubName, setPubName] = useState("");
  const [pubPhone, setPubPhone] = useState("");
  const [pubShift, setPubShift] = useState<"MORNING" | "EVENING" | "FULL_DAY">("MORNING");
  const [pubJoinDate, setPubJoinDate] = useState("");
  const [pubSubmitted, setPubSubmitted] = useState(false);

  // Role & Auth states
  const [role, setRole] = useState<"GUEST" | "LIBRARY" | "ADMIN">("GUEST");
  const [authMode, setAuthMode] = useState<"LOGIN" | "REGISTER" | "STUDENT">("LOGIN");
  const [stuSearchPhone, setStuSearchPhone] = useState("");
  const [stuResults, setStuResults] = useState<{ libraryName: string; seatNo: number; lockerNo: string | null; shift: string; timing: string; due: string; fee: number; studentName: string }[]>([]);
  const [stuSearched, setStuSearched] = useState(false);
  const [currentLibrary, setCurrentLibrary] = useState<Library | null>(null);
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(true);

  // Login Form states
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");

  // Self-Registration Form states
  const [regLibName, setRegLibName] = useState("");
  const [regLocation, setRegLocation] = useState("Indira Nagar, Lucknow");
  const [regPhone, setRegPhone] = useState("");
  const [regSeats, setRegSeats] = useState("60");
  const [regLoginId, setRegLoginId] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regSubmitting, setRegSubmitting] = useState(false);

  // Admin Dashboard states
  const [allLibraries, setAllLibraries] = useState<Library[]>([]);
  const [adminSearch, setAdminSearch] = useState("");

  // Library Dashboard states
  const [mobileTab, setMobileTab] = useState<"SEATS" | "DUES" | "EXPENSES">("SEATS");
  const [seats, setSeats] = useState<Seat[]>([]);
  const [requests, setRequests] = useState<AdmissionRequest[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "MORNING" | "EVENING" | "FULL_DAY">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<ReceiptData | null>(null);

  // QR & Approval Modal states
  const [showQrModal, setShowQrModal] = useState(false);
  const [approvingReq, setApprovingReq] = useState<AdmissionRequest | null>(null);
  const [approveSeatId, setApproveSeatId] = useState<number>(0);
  const [approveFee, setApproveFee] = useState("800");
  const [approveTiming, setApproveTiming] = useState("7:00 AM - 3:00 PM");

  // Expense Form states
  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");

  // Self-Service Plan Modal states
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [chosenPlan, setChosenPlan] = useState<"BASIC" | "PRO">("PRO");
  const [chosenCycle, setChosenCycle] = useState<"MONTHLY" | "QUARTERLY">("MONTHLY");
  const [utrNumber, setUtrNumber] = useState("");

  // Booking form states
  const [bookingType, setBookingType] = useState<"MORNING" | "EVENING" | "FULL_DAY">("MORNING");
  const [customTiming, setCustomTiming] = useState("7:00 AM - 3:00 PM");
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

  useEffect(() => {
    // Check if opened via Student Admission QR (?join=...)
    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get("join");
    if (joinCode) {
      setJoinLibCode(joinCode);
      setPubJoinDate(new Date().toISOString().split("T")[0]);
      loadPublicLibrary(joinCode);
      return;
    }

    const savedRole = localStorage.getItem("seatmitra_role");
    const savedLibId = localStorage.getItem("seatmitra_lib_id");

    if (savedRole === "ADMIN") {
      setRole("ADMIN");
      fetchAllLibraries();
      setAuthLoading(false);
    } else if (savedRole === "LIBRARY" && savedLibId) {
      verifyLibrarySession(Number(savedLibId));
    } else {
      setAuthLoading(false);
    }
  }, []);

  const loadPublicLibrary = async (code: string) => {
    const { data } = await supabase
      .from("libraries")
      .select("*")
      .eq("login_id", code.trim())
      .single();
    if (data) setJoinLibraryInfo(data);
    setAuthLoading(false);
  };

  const handlePublicFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinLibraryInfo) return;
    await supabase.from("admission_requests").insert({
      library_id: joinLibraryInfo.id,
      student_name: pubName.trim(),
      student_phone: pubPhone.trim(),
      preferred_shift: pubShift,
      joining_date: pubJoinDate,
      status: "PENDING",
    });
    setPubSubmitted(true);
  };

  const verifyLibrarySession = async (libId: number) => {
    const { data, error } = await supabase
      .from("libraries")
      .select("*")
      .eq("id", libId)
      .single();

    if (!error && data) {
      const myDevId = getDeviceId();
      const isAdminPreview = localStorage.getItem("seatmitra_admin_preview") === "true";
      if (!isAdminPreview && data.locked_device_id && data.locked_device_id !== myDevId) {
        localStorage.removeItem("seatmitra_role");
        localStorage.removeItem("seatmitra_lib_id");
        setAuthError("This account is locked to another device. Contact SeatMitra support.");
      } else {
        setCurrentLibrary({ ...data, plan_type: data.plan_type || "PRO" });
        setRole("LIBRARY");
        loadDashboardData(data.id);
      }
    }
    setAuthLoading(false);
  };

  const handleUnifiedLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    const cleanId = loginId.trim();
    const cleanPass = password.trim();

    if (cleanId === ADMIN_LOGIN_ID && cleanPass === ADMIN_PASSWORD) {
      localStorage.setItem("seatmitra_role", "ADMIN");
      setRole("ADMIN");
      await fetchAllLibraries();
      setAuthLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("libraries")
      .select("*")
      .eq("login_id", cleanId)
      .eq("password", cleanPass)
      .single();

    if (error || !data) {
      setAuthError("Invalid Login ID or Password. New library? Switch to Register tab.");
      setAuthLoading(false);
      return;
    }

    if (!data.is_active) {
      setAuthError("Your account is paused. Contact SeatMitra support (+91 7880752411).");
      setAuthLoading(false);
      return;
    }

    const myDevId = getDeviceId();
    if (data.locked_device_id && data.locked_device_id !== myDevId) {
      setAuthError("Access Denied: Account is locked to another registered device.");
      setAuthLoading(false);
      return;
    }

    if (!data.locked_device_id) {
      await supabase.from("libraries").update({ locked_device_id: myDevId }).eq("id", data.id);
      data.locked_device_id = myDevId;
    }

    const normalizedLib = { ...data, plan_type: data.plan_type || "PRO" };
    localStorage.setItem("seatmitra_role", "LIBRARY");
    localStorage.setItem("seatmitra_lib_id", String(data.id));
    setCurrentLibrary(normalizedLib);
    setRole("LIBRARY");
    loadDashboardData(data.id);
    setAuthLoading(false);
  };

  const handleSelfRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setRegSubmitting(true);

    const seatCount = Math.min(Math.max(Number(regSeats) || 60, 10), 300);
    const trialEnd = new Date();
    trialEnd.setDate(trialEnd.getDate() + 30);
    const myDevId = getDeviceId();

    const { data: libData, error } = await supabase
      .from("libraries")
      .insert({
        library_name: regLibName.trim(),
        location: regLocation.trim(),
        owner_phone: regPhone.trim(),
        login_id: regLoginId.trim(),
        password: regPassword.trim(),
        total_seats: seatCount,
        trial_end_date: trialEnd.toISOString().split("T")[0],
        locked_device_id: myDevId,
        plan_type: "PRO",
        plan_status: "TRIAL",
      })
      .select()
      .single();

    if (error || !libData) {
      setAuthError("Login ID already taken or invalid details. Try a different Login ID.");
      setRegSubmitting(false);
      return;
    }

    const seatRows = Array.from({ length: seatCount }, (_, i) => ({
      library_id: libData.id,
      seat_number: i + 1,
    }));
    await supabase.from("seats").insert(seatRows);

    localStorage.setItem("seatmitra_role", "LIBRARY");
    localStorage.setItem("seatmitra_lib_id", String(libData.id));
    setCurrentLibrary({ ...libData, plan_type: "PRO" });
    setRole("LIBRARY");
    loadDashboardData(libData.id);
    setRegSubmitting(false);
  };
  const handleStudentLookup = async (e: React.FormEvent) => {
  e.preventDefault();
  const cleanPhone = stuSearchPhone.replace(/\D/g, "").slice(-10);
  if (cleanPhone.length < 10) {
    alert("Please enter a valid 10-digit mobile number.");
    return;
  }

  const { data: allSeats } = await supabase
    .from("seats")
    .select("*, libraries(library_name)")
    .or(`morning_phone.ilike.%${cleanPhone}%,evening_phone.ilike.%${cleanPhone}%`);

  const foundList: typeof stuResults = [];
  if (allSeats) {
    allSeats.forEach((s: any) => {
      const libName = s.libraries?.library_name || "Self-Study Library";
      if (s.is_full_day && s.morning_phone?.includes(cleanPhone)) {
        foundList.push({
          libraryName: libName,
          seatNo: s.seat_number,
          lockerNo: s.locker_no,
          shift: "Full Day",
          timing: s.full_day_timing || "7:00 AM - 10:00 PM",
          due: s.morning_due || "",
          fee: s.morning_fee,
          studentName: s.morning_student || "Student",
        });
      } else {
        if (s.morning_phone?.includes(cleanPhone)) {
          foundList.push({
            libraryName: libName,
            seatNo: s.seat_number,
            lockerNo: s.locker_no,
            shift: "Morning Shift",
            timing: s.morning_timing || "7:00 AM - 3:00 PM",
            due: s.morning_due || "",
            fee: s.morning_fee,
            studentName: s.morning_student || "Student",
          });
        }
        if (s.evening_phone?.includes(cleanPhone)) {
          foundList.push({
            libraryName: libName,
            seatNo: s.seat_number,
            lockerNo: s.locker_no,
            shift: "Evening Shift",
            timing: s.evening_timing || "3:00 PM - 10:00 PM",
            due: s.evening_due || "",
            fee: s.evening_fee,
            studentName: s.evening_student || "Student",
          });
        }
      }
    });
  }

  setStuResults(foundList);
  setStuSearched(true);
};


  const handleLogout = () => {
    localStorage.removeItem("seatmitra_role");
    localStorage.removeItem("seatmitra_lib_id");
    localStorage.removeItem("seatmitra_admin_preview");
    setCurrentLibrary(null);
    setSeats([]);
    setRole("GUEST");
    setLoginId("");
    setPassword("");
  };

  const loadDashboardData = async (libId: number) => {
    setLoading(true);
    const [seatRes, reqRes, expRes] = await Promise.all([
      supabase.from("seats").select("*").eq("library_id", libId).order("seat_number", { ascending: true }),
      supabase.from("admission_requests").select("*").eq("library_id", libId).eq("status", "PENDING").order("id", { ascending: false }),
      supabase.from("expenses").select("*").eq("library_id", libId).order("id", { ascending: false }),
    ]);
    if (seatRes.data) setSeats(seatRes.data);
    if (reqRes.data) setRequests(reqRes.data);
    if (expRes.data) setExpenses(expRes.data);
    setLoading(false);
  };

  // Approve Admission Request & Assign Seat
  const openApproveModal = (req: AdmissionRequest) => {
    setApprovingReq(req);
    setApproveFee(req.preferred_shift === "FULL_DAY" ? "1400" : "800");
    setApproveTiming(
      req.preferred_shift === "FULL_DAY"
        ? "7:00 AM - 10:00 PM"
        : req.preferred_shift === "MORNING"
        ? "7:00 AM - 3:00 PM"
        : "3:00 PM - 10:00 PM"
    );
    const firstAvailable = seats.find((s) => {
      if (req.preferred_shift === "FULL_DAY") return !s.is_full_day && !s.morning_student && !s.evening_student;
      if (req.preferred_shift === "MORNING") return !s.is_full_day && !s.morning_student;
      return !s.is_full_day && !s.evening_student;
    });
    setApproveSeatId(firstAvailable ? firstAvailable.id : 0);
  };

  const handleApproveAdmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingReq || !currentLibrary || !approveSeatId) return;

    const nextDue = new Date(approvingReq.joining_date || new Date());
    nextDue.setDate(nextDue.getDate() + 30);
    const dueStr = nextDue.toISOString().split("T")[0];

    let updateData: Partial<Seat> = {};
    if (approvingReq.preferred_shift === "FULL_DAY") {
      updateData = {
        is_full_day: true,
        full_day_timing: approveTiming,
        morning_student: approvingReq.student_name,
        morning_phone: approvingReq.student_phone,
        morning_due: dueStr,
        morning_fee: Number(approveFee),
        evening_student: approvingReq.student_name,
        evening_phone: approvingReq.student_phone,
        evening_due: dueStr,
        evening_fee: Number(approveFee),
      };
    } else if (approvingReq.preferred_shift === "MORNING") {
      updateData = {
        is_full_day: false,
        morning_timing: approveTiming,
        morning_student: approvingReq.student_name,
        morning_phone: approvingReq.student_phone,
        morning_due: dueStr,
        morning_fee: Number(approveFee),
      };
    } else {
      updateData = {
        is_full_day: false,
        evening_timing: approveTiming,
        evening_student: approvingReq.student_name,
        evening_phone: approvingReq.student_phone,
        evening_due: dueStr,
        evening_fee: Number(approveFee),
      };
    }

    await supabase.from("seats").update(updateData).eq("id", approveSeatId);
    await supabase.from("admission_requests").update({ status: "APPROVED" }).eq("id", approvingReq.id);

    setApprovingReq(null);
    loadDashboardData(currentLibrary.id);
  };

  const handleRejectAdmission = async (reqId: number) => {
    if (!currentLibrary) return;
    await supabase.from("admission_requests").delete().eq("id", reqId);
    loadDashboardData(currentLibrary.id);
  };

  // Expenses handlers
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentLibrary || !expTitle || !expAmount) return;
    await supabase.from("expenses").insert({
      library_id: currentLibrary.id,
      title: expTitle.trim(),
      amount: Number(expAmount),
    });
    setExpTitle("");
    setExpAmount("");
    loadDashboardData(currentLibrary.id);
  };

  const handleDeleteExpense = async (id: number) => {
    if (!currentLibrary) return;
    await supabase.from("expenses").delete().eq("id", id);
    loadDashboardData(currentLibrary.id);
  };

  // SELF-SERVICE PLAN ACTIVATION
  const handleSelfActivatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentLibrary) return;

    const daysToAdd = chosenCycle === "QUARTERLY" ? 90 : 30;
    const baseDate =
      new Date(currentLibrary.trial_end_date) > new Date()
        ? new Date(currentLibrary.trial_end_date)
        : new Date();
    baseDate.setDate(baseDate.getDate() + daysToAdd);
    const newExpiry = baseDate.toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("libraries")
      .update({
        plan_type: chosenPlan,
        billing_cycle: chosenCycle,
        last_payment_ref: utrNumber.trim(),
        plan_status: "PAID_ACTIVE",
        trial_end_date: newExpiry,
        is_active: true,
      })
      .eq("id", currentLibrary.id)
      .select()
      .single();

    if (!error && data) {
      setCurrentLibrary({ ...data, plan_type: data.plan_type || "PRO" });
      setShowPlanModal(false);
      setUtrNumber("");
      alert(`SeatMitra ${chosenPlan} (${chosenCycle}) activated till ${newExpiry}!`);
    }
  };

  // ADMIN FUNCTIONS
  const fetchAllLibraries = async () => {
    const { data } = await supabase.from("libraries").select("*").order("id", { ascending: false });
    if (data) setAllLibraries(data.map((d) => ({ ...d, plan_type: d.plan_type || "PRO" })));
  };

  const resetDeviceLock = async (libId: number) => {
    await supabase.from("libraries").update({ locked_device_id: null }).eq("id", libId);
    fetchAllLibraries();
    alert("Device lock cleared!");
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

  const togglePlan = async (lib: Library) => {
    const nextPlan = lib.plan_type === "PRO" ? "BASIC" : "PRO";
    await supabase.from("libraries").update({ plan_type: nextPlan }).eq("id", lib.id);
    fetchAllLibraries();
  };

  const toggleActiveStatus = async (lib: Library) => {
    await supabase.from("libraries").update({ is_active: !lib.is_active }).eq("id", lib.id);
    fetchAllLibraries();
  };

  const deleteLibrary = async (lib: Library) => {
    const ok = window.confirm(`Permanently delete "${lib.library_name}" and all its seats?`);
    if (!ok) return;
    await supabase.from("libraries").delete().eq("id", lib.id);
    fetchAllLibraries();
  };
    // HELPER FUNCTIONS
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
      setCustomTiming("7:00 AM - 3:00 PM");
      setFeeAmount("800");
    } else if (!seat.evening_student) {
      setBookingType("EVENING");
      setCustomTiming("3:00 PM - 10:00 PM");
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
        full_day_timing: customTiming.trim() || "7:00 AM - 10:00 PM",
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
        morning_timing: customTiming.trim() || "7:00 AM - 3:00 PM",
        morning_student: studentName,
        morning_phone: studentPhone,
        morning_due: dueDate,
        morning_fee: Number(feeAmount),
      };
    } else {
      updateData = {
        ...updateData,
        is_full_day: false,
        evening_timing: customTiming.trim() || "3:00 PM - 10:00 PM",
        evening_student: studentName,
        evening_phone: studentPhone,
        evening_due: dueDate,
        evening_fee: Number(feeAmount),
      };
    }

    await supabase.from("seats").update(updateData).eq("id", selectedSeat.id);
    setSelectedSeat(null);
    loadDashboardData(currentLibrary.id);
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
    loadDashboardData(currentLibrary.id);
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
    loadDashboardData(currentLibrary.id);
  };

  const openDigitalReceipt = (seat: Seat, shift: "MORNING" | "EVENING" | "FULL_DAY") => {
    if (!currentLibrary) return;
    if (currentLibrary.plan_type !== "PRO") {
      setSelectedSeat(null);
      setShowPlanModal(true);
      return;
    }

    const isMorning = shift === "MORNING";
    const isFull = shift === "FULL_DAY";

    const rData: ReceiptData = {
      receiptNo: `SM-${currentLibrary.id}${seat.seat_number}-${Math.floor(1000 + Math.random() * 9000)}`,
      libraryName: currentLibrary.library_name,
      location: currentLibrary.location,
      studentName: (isMorning || isFull ? seat.morning_student : seat.evening_student) || "Student",
      studentPhone: (isMorning || isFull ? seat.morning_phone : seat.evening_phone) || "",
      seatNumber: seat.seat_number,
      lockerNo: seat.locker_no,
      shiftLabel: isFull ? "Full Day" : isMorning ? "Morning Shift" : "Evening Shift",
      timing: isFull
        ? seat.full_day_timing || "7:00 AM - 10:00 PM"
        : isMorning
        ? seat.morning_timing || "7:00 AM - 3:00 PM"
        : seat.evening_timing || "3:00 PM - 10:00 PM",
      amount: isMorning || isFull ? seat.morning_fee : seat.evening_fee,
      nextDueDate: (isMorning || isFull ? seat.morning_due : seat.evening_due) || "",
      issuedOn: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
    };

    setSelectedSeat(null);
    setActiveReceipt(rData);
  };

  // Share Receipt as PNG Image
  const shareReceiptImage = async (r: ReceiptData) => {
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = 920;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // White card background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 720, 920);

    // Outer border
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, 672, 872);

    // Blue Header
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(24, 24, 672, 140);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText(r.libraryName.toUpperCase(), 52, 86);
    ctx.font = "20px sans-serif";
    ctx.fillStyle = "#dbeafe";
    ctx.fillText(r.location, 52, 126);

    // PAID Badge
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 4;
    ctx.strokeRect(520, 190, 140, 46);
    ctx.fillStyle = "#059669";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("PAID ✓", 546, 222);

    // Rows
    let y = 280;
    const items = [
      ["Receipt No:", r.receiptNo],
      ["Issued Date:", r.issuedOn],
      ["Student Name:", r.studentName],
      ["Mobile No:", r.studentPhone],
      ["Seat & Locker:", `Seat ${r.seatNumber}${r.lockerNo ? ` (Locker ${r.lockerNo})` : ""}`],
      ["Shift:", r.shiftLabel],
      ["Timing:", r.timing],
      ["Valid Till:", r.nextDueDate],
    ];

    items.forEach(([label, val]) => {
      ctx.fillStyle = "#64748b";
      ctx.font = "22px sans-serif";
      ctx.fillText(label, 52, y);

      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 23px sans-serif";
      ctx.fillText(String(val), 270, y);
      y += 56;
    });

    // Divider
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(52, y);
    ctx.lineTo(668, y);
    ctx.stroke();

    y += 60;
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("Total Fee Paid:", 52, y);
    ctx.fillStyle = "#059669";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText(`₹${r.amount}`, 490, y);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "18px sans-serif";
    ctx.fillText("Generated via SeatMitra • Smart Library Management", 135, 860);

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const fileName = `Receipt-Seat${r.seatNumber}-${r.studentName.replace(/\s+/g, "_")}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `${r.libraryName} Fee Receipt`,
            text: `Fee Receipt for ${r.studentName} (Seat ${r.seatNumber})`,
          });
          return;
        } catch {
          // Fallback to download
        }
      }

      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      link.click();
    }, "image/png");
  };

  const shareOrDownloadPDF = async (r: ReceiptData) => {
    const doc = new jsPDF({ unit: "mm", format: "a5" });

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(0.8);
    doc.rect(8, 8, 132, 190);

    doc.setFillColor(29, 78, 216);
    doc.rect(8, 8, 132, 26, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text(r.libraryName.toUpperCase(), 14, 20);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(r.location, 14, 27);

    doc.setTextColor(16, 185, 129);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("STATUS: PAID", 105, 43);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    let y = 52;
    const rows = [
      ["Receipt No:", r.receiptNo],
      ["Issued Date:", r.issuedOn],
      ["Student Name:", r.studentName],
      ["Mobile No:", r.studentPhone],
      ["Seat & Locker:", `Seat ${r.seatNumber}${r.lockerNo ? ` (Locker ${r.lockerNo})` : ""}`],
      ["Shift:", r.shiftLabel],
      ["Timing:", r.timing],
      ["Valid Till:", r.nextDueDate],
    ];

    rows.forEach(([label, val]) => {
      doc.setFont("helvetica", "normal");
      doc.text(label, 14, y);
      doc.setFont("helvetica", "bold");
      doc.text(String(val), 55, y);
      y += 10;
    });

    doc.line(14, y, 134, y);
    y += 10;
    doc.setFontSize(13);
    doc.text("Total Fee Paid:", 14, y);
    doc.setTextColor(16, 185, 129);
    doc.text(`Rs. ${r.amount}`, 95, y);

    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("Generated via SeatMitra • Smart Library Management", 32, 190);

    const fileName = `Receipt-Seat${r.seatNumber}-${r.studentName.replace(/\s+/g, "_")}.pdf`;
    const pdfBlob = doc.output("blob");
    const pdfFile = new File([pdfBlob], fileName, { type: "application/pdf" });

    if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
      try {
        await navigator.share({
          files: [pdfFile],
          title: `${r.libraryName} Fee Receipt`,
          text: `Fee Receipt for ${r.studentName} (Seat ${r.seatNumber})`,
        });
        return;
      } catch {
        // Fallback to download
      }
    }

    doc.save(fileName);
  };

  const getReminderText = (name: string | null, seatNo: number, shift: string, fee: number) => {
    const libName = currentLibrary?.library_name || "Our Library";
    return `Hello ${name}, your monthly library fee of ₹${fee} for Seat No. ${seatNo} (${shift}) at ${libName} is due. Kindly clear the dues to keep your seat reserved. Thank you!`;
  };

  const getWhatsAppUrl = (phone: string | null, name: string | null, seatNo: number, shift: string, fee: number) => {
    if (!phone || !name) return "#";
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    const msg = getReminderText(name, seatNo, shift, fee);
    return ["https:/", "wa.me", "91" + cleanPhone + "?text=" + encodeURIComponent(msg)].join("/");
  };

  const getReceiptWhatsAppUrl = (r: ReceiptData) => {
    const cleanPhone = r.studentPhone.replace(/\D/g, "").slice(-10);
    const msg = `*FEE RECEIPT - ${r.libraryName.toUpperCase()}*\nReceipt No: ${r.receiptNo}\nStudent: ${r.studentName}\nSeat No: ${r.seatNumber}${r.lockerNo ? ` (Locker: ${r.lockerNo})` : ""}\nShift: ${r.shiftLabel} (${r.timing})\nAmount Paid: ₹${r.amount} (PAID)\nNext Due Date: ${r.nextDueDate}\nIssued On: ${r.issuedOn}\n\nThank you for studying with us!`;
    return ["https:/", "wa.me", "91" + cleanPhone + "?text=" + encodeURIComponent(msg)].join("/");
  };

  const copyReminder = (name: string | null, seatNo: number, shift: string, fee: number) => {
    if (!name) return;
    navigator.clipboard.writeText(getReminderText(name, seatNo, shift, fee));
    alert("Reminder text copied!");
  };

  // =========================================================================
  // VIEW 0: PUBLIC STUDENT ADMISSION FORM (?join=library_code)
  // =========================================================================
  if (joinLibCode) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-100 text-slate-900">
        <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg max-w-md w-full border border-slate-200">
          {!joinLibraryInfo ? (
            <p className="text-center text-sm text-slate-600">Loading library admission form...</p>
          ) : pubSubmitted ? (
            <div className="text-center py-6">
              <CheckCircle className="w-14 h-14 text-emerald-600 mx-auto mb-3" />
              <h2 className="text-xl font-extrabold text-slate-900">Form Submitted!</h2>
              <p className="text-sm text-slate-600 mt-2">
                Thank you, <b>{pubName}</b>. Your details have been sent to <b>{joinLibraryInfo.library_name}</b>. Please show this screen at the reception desk to get your seat number.
              </p>
            </div>
          ) : (
            <>
              <div className="text-center border-b border-slate-200 pb-4 mb-5">
                <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase">
                  Student Admission Form
                </span>
                <h1 className="text-xl font-extrabold text-slate-900 mt-2">{joinLibraryInfo.library_name}</h1>
                <p className="text-xs text-slate-500">{joinLibraryInfo.location}</p>
              </div>

              <form onSubmit={handlePublicFormSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter your full name"
                    value={pubName}
                    onChange={(e) => setPubName(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2.5 text-sm text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Mobile Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit WhatsApp number"
                    value={pubPhone}
                    onChange={(e) => setPubPhone(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2.5 text-sm text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Shift</label>
                  <select
                    value={pubShift}
                    onChange={(e) => setPubShift(e.target.value as typeof pubShift)}
                    className="w-full border border-slate-300 rounded-xl p-2.5 text-sm text-slate-900 bg-white"
                  >
                    <option value="MORNING">Morning Shift</option>
                    <option value="EVENING">Evening Shift</option>
                    <option value="FULL_DAY">Full Day</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Joining Date</label>
                  <input
                    type="date"
                    required
                    value={pubJoinDate}
                    onChange={(e) => setPubJoinDate(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2.5 text-sm text-slate-900 bg-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold py-3 rounded-xl text-sm shadow-sm"
                >
                  Submit Admission Form
                </button>
              </form>
              <p className="text-center text-[10px] text-slate-400 mt-4">Powered by SeatMitra</p>
            </>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: LOADING
  // =========================================================================
  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-600 font-medium">Loading SeatMitra...</div>;
  }

  // =========================================================================
  // VIEW 2: UNIFIED LOGIN & SELF-REGISTRATION SCREEN
  // =========================================================================
  if (role === "GUEST") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-100 text-slate-900">
        <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg max-w-md w-full border border-slate-200">
          <div className="flex flex-col items-center text-center mb-5">
            <div className="bg-blue-50 p-3 rounded-2xl mb-2.5">
              <svg viewBox="0 0 512 512" className="w-12 h-12">
                <rect width="512" height="512" rx="112" fill="#1d4ed8" />
                <path d="M128 168c0-18 14-32 32-32h76c12 0 20 8 20 20v168c0-12-8-20-20-20h-76c-18 0-32-14-32-32V168z" fill="#ffffff" />
                <path d="M384 168c0-18-14-32-32-32h-76c-12 0-20 8-20 20v168c0-12 8-20 20-20h76c18 0 32-14 32-32V168z" fill="#93c5fd" />
                <path d="M256 324v64M196 388h120" stroke="#ffffff" strokeWidth="24" strokeLinecap="round" />
                <path d="M292 224l36 36 72-76" fill="none" stroke="#10b981" strokeWidth="32" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">SeatMitra</h1>
            <p className="text-xs text-slate-600 mt-0.5">Smart Self-Study Library Management</p>
          </div>

          <div className="grid grid-cols-3 bg-slate-100 p-1 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode("LOGIN");
                setAuthError("");
              }}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition ${
                authMode === "LOGIN" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"
              }`}
            >
              <LogIn className="w-3.5 h-3.5" /> Owner Login
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("REGISTER");
                setAuthError("");
              }}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition ${
                authMode === "REGISTER" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" /> Register
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("STUDENT");
                setAuthError("");
                setStuSearched(false);
              }}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition ${
                authMode === "STUDENT" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"
              }`}
            >
              <Search className="w-3.5 h-3.5" /> Student
            </button>
          </div>

          {authError && (
            <div className="bg-rose-50 border border-rose-300 text-rose-700 text-xs p-3 rounded-xl mb-4 flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}
          {authMode === "LOGIN" && (
            <form onSubmit={handleUnifiedLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Login ID</label>
                <input
                  type="text"
                  required
                  placeholder="Enter Library or Admin ID"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2.5 text-sm text-slate-900 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2.5 text-sm text-slate-900 bg-white"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-blue-700 hover:bg-blue-800 text-white font-semibold py-2.5 rounded-xl text-sm shadow-sm"
              >
                Sign In
              </button>
            </form>
          )}

          {authMode === "REGISTER" && (
            <form onSubmit={handleSelfRegister} className="space-y-3">
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] p-2.5 rounded-xl font-medium text-center">
                Start with a <b>30-Day FREE PRO Trial</b> • Instant Setup
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Library Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shiksha Central Library"
                  value={regLibName}
                  onChange={(e) => setRegLibName(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Owner WhatsApp</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit mobile"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Total Seats</label>
                  <input
                    type="number"
                    required
                    min="10"
                    max="300"
                    value={regSeats}
                    onChange={(e) => setRegSeats(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Area / City</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Munshi Pulia, Indira Nagar"
                  value={regLocation}
                  onChange={(e) => setRegLocation(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Create Login ID</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. shiksha01"
                    value={regLoginId}
                    onChange={(e) => setRegLoginId(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Create Password</label>
                  <input
                    type="text"
                    required
                    placeholder="Min 4 chars"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={regSubmitting}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl text-sm shadow-sm mt-1"
              >
                {regSubmitting ? "Creating Your Library..." : "Register & Start 30-Day Free Trial"}
              </button>
            </form>
          )}

          {authMode === "STUDENT" && (
            <div className="space-y-4">
              <form onSubmit={handleStudentLookup} className="space-y-3">
                <p className="text-xs text-slate-600 text-center">
                  Enter your registered WhatsApp mobile number to check your seat number, shift timing, and fee validity.
                </p>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Registered Mobile Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9876543210"
                    value={stuSearchPhone}
                    onChange={(e) => setStuSearchPhone(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2.5 text-sm text-slate-900 bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm shadow-sm"
                >
                  Check My Seat & Fee Status
                </button>
              </form>

              {stuSearched && (
                <div className="space-y-2.5 pt-2 border-t border-slate-200">
                  {stuResults.length === 0 ? (
                    <p className="text-xs text-center text-rose-600 font-semibold py-2">
                      No active seat found for this number. Please check with your library desk.
                    </p>
                  ) : (
                    stuResults.map((item, i) => {
                      const daysLeft = getDaysDiff(item.due) ?? 0;
                      return (
                        <div key={i} className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="font-extrabold text-blue-700 text-sm">{item.libraryName}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${daysLeft < 0 ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>
                              {daysLeft < 0 ? "Fee Overdue" : `${daysLeft} days left`}
                            </span>
                          </div>
                          <p className="text-slate-800">Student: <b>{item.studentName}</b></p>
                          <p className="text-slate-800">
                            Seat No: <b>{item.seatNo}</b> {item.lockerNo ? `• Locker: ${item.lockerNo}` : ""}
                          </p>
                          <p className="text-slate-700">Shift: <b>{item.shift}</b> ({item.timing})</p>
                          <p className="text-slate-700">Next Due Date: <b>{item.due}</b> • Fee: <b>₹{item.fee}</b></p>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}: (
            <form onSubmit={handleSelfRegister} className="space-y-3">
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] p-2.5 rounded-xl font-medium text-center">
                Start with a <b>30-Day FREE PRO Trial</b> • Instant Setup
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Library Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Shiksha Central Library"
                  value={regLibName}
                  onChange={(e) => setRegLibName(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Owner WhatsApp</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit mobile"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Total Seats</label>
                  <input
                    type="number"
                    required
                    min="10"
                    max="300"
                    value={regSeats}
                    onChange={(e) => setRegSeats(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Area / City</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Munshi Pulia, Indira Nagar"
                  value={regLocation}
                  onChange={(e) => setRegLocation(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Create Login ID</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. shiksha01"
                    value={regLoginId}
                    onChange={(e) => setRegLoginId(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Create Password</label>
                  <input
                    type="text"
                    required
                    placeholder="Min 4 chars"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2 text-sm text-slate-900 bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={regSubmitting}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl text-sm shadow-sm mt-1"
              >
                {regSubmitting ? "Creating Your Library..." : "Register & Start 30-Day Free Trial"}
              </button>
            </form>
          )}

          <p className="text-center text-[11px] text-slate-400 mt-5 pt-3 border-t border-slate-100">
            Single-Device Protected • SeatMitra SaaS
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: FOUNDER ADMIN DASHBOARD
  // =========================================================================
  if (role === "ADMIN") {
    const filteredLibs = allLibraries.filter(
      (l) =>
        l.library_name.toLowerCase().includes(adminSearch.toLowerCase()) ||
        l.login_id.toLowerCase().includes(adminSearch.toLowerCase()) ||
        l.location.toLowerCase().includes(adminSearch.toLowerCase())
    );

    const paidCount = allLibraries.filter((l) => l.plan_status === "PAID_ACTIVE").length;
    const trialCount = allLibraries.filter((l) => l.plan_status !== "PAID_ACTIVE").length;

    return (
      <div className="max-w-6xl mx-auto p-4 pb-20 text-slate-900">
        <header className="bg-slate-900 text-white p-4 rounded-2xl shadow-md mb-6 flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-xl">
              <ShieldCheck className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white">SeatMitra Founder Control</h1>
              <p className="text-slate-300 text-xs">Master SaaS Admin • All Registered Libraries</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 text-white"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout Admin
          </button>
        </header>

        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs text-slate-500 font-medium">Total Libraries</p>
            <p className="text-2xl font-bold text-slate-900">{allLibraries.length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs text-slate-500 font-medium">Paid Active Plans</p>
            <p className="text-2xl font-bold text-emerald-600">{paidCount}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-xs text-slate-500 font-medium">On 30-Day Trial</p>
            <p className="text-2xl font-bold text-blue-600">{trialCount}</p>
          </div>
        </div>

        <div className="relative mb-4">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search library name, area, or login ID..."
            value={adminSearch}
            onChange={(e) => setAdminSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900"
          />
        </div>

        <div className="space-y-3">
          {filteredLibs.map((lib) => (
            <div key={lib.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col gap-3">
              <div className="flex flex-wrap justify-between items-start gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-base text-slate-900">{lib.library_name}</h3>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${lib.plan_type === "PRO" ? "bg-blue-100 text-blue-800" : "bg-slate-200 text-slate-800"}`}>
                      {lib.plan_type}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${lib.plan_status === "PAID_ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                      {lib.plan_status || "TRIAL"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {lib.location} • <b>{lib.total_seats} Seats</b> {lib.owner_phone ? `• 📱 ${lib.owner_phone}` : ""}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Login ID: <b>{lib.login_id}</b> | Pass: <b>{lib.password}</b> | Valid Till: <b>{lib.trial_end_date}</b>
                  </p>
                  {lib.last_payment_ref && (
                    <p className="text-xs text-emerald-700 font-semibold mt-1">
                      Last Self-Activation UTR: {lib.last_payment_ref} ({lib.billing_cycle})
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => {
                    localStorage.setItem("seatmitra_admin_preview", "true");
                    setCurrentLibrary({ ...lib, plan_type: lib.plan_type || "PRO" });
                    setRole("LIBRARY");
                    loadDashboardData(lib.id);
                  }}
                  className="bg-slate-900 text-white text-xs px-3 py-1.5 rounded-lg font-semibold"
                >
                  View Live Dashboard
                </button>
                <button onClick={() => togglePlan(lib)} className="bg-blue-100 text-blue-800 text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5" /> Switch to {lib.plan_type === "PRO" ? "BASIC" : "PRO"}
                </button>
                <button onClick={() => resetDeviceLock(lib.id)} className="bg-amber-100 text-amber-800 text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5" /> Reset Device Lock
                </button>
                                <button onClick={() => extendTrial(lib)} className="bg-emerald-100 text-emerald-800 text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1">
                  <RefreshCw className="w-3.5 h-3.5" /> +30 Days Validity
                </button>
                <button onClick={() => toggleActiveStatus(lib)} className="bg-slate-200 text-slate-800 text-xs px-3 py-1.5 rounded-lg font-semibold">
                  {lib.is_active ? "Pause Account" : "Unpause"}
                </button>
                <button onClick={() => deleteLibrary(lib)} className="bg-rose-100 text-rose-700 text-xs px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1">
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 4: LIBRARY DASHBOARD
  // =========================================================================
  if (!currentLibrary) return null;

  const trialDaysLeft = getDaysDiff(currentLibrary.trial_end_date) ?? 0;
  const isExpired = trialDaysLeft < 0;
  const isProPlan = currentLibrary.plan_type === "PRO";

  const morningFree = seats.filter((s) => !s.morning_student).length;
  const eveningFree = seats.filter((s) => !s.evening_student).length;

  const monthlyExpectedCollection = seats.reduce((sum, s) => {
    if (s.is_full_day && s.morning_student) return sum + (s.morning_fee || 0);
    let seatSum = 0;
    if (s.morning_student) seatSum += s.morning_fee || 0;
    if (s.evening_student) seatSum += s.evening_fee || 0;
    return sum + seatSum;
  }, 0);

  const totalExpenses = expenses.reduce((sum, item) => sum + (item.amount || 0), 0);
  const netProfit = monthlyExpectedCollection - totalExpenses;

  const admissionLink =
    typeof window !== "undefined"
      ? window.location.origin + "/?join=" + encodeURIComponent(currentLibrary.login_id)
      : "";

  const urgentList: { seat: Seat; shift: string; name: string; phone: string; fee: number; days: number }[] = [];
  seats.forEach((s) => {
    if (s.is_full_day && s.morning_student) {
      const d = getDaysDiff(s.morning_due);
      if (d !== null && d <= 3) {
        urgentList.push({
          seat: s,
          shift: `Full Day (${s.full_day_timing || "7am-10pm"})`,
          name: s.morning_student,
          phone: s.morning_phone || "",
          fee: s.morning_fee,
          days: d,
        });
      }
    } else {
      if (s.morning_student) {
        const d = getDaysDiff(s.morning_due);
        if (d !== null && d <= 3) {
          urgentList.push({
            seat: s,
            shift: `Morning (${s.morning_timing || "7am-3pm"})`,
            name: s.morning_student,
            phone: s.morning_phone || "",
            fee: s.morning_fee,
            days: d,
          });
        }
      }
      if (s.evening_student) {
        const d = getDaysDiff(s.evening_due);
        if (d !== null && d <= 3) {
          urgentList.push({
            seat: s,
            shift: `Evening (${s.evening_timing || "3pm-10pm"})`,
            name: s.evening_student,
            phone: s.evening_phone || "",
            fee: s.evening_fee,
            days: d,
          });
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
    <div className="max-w-6xl mx-auto p-4 pb-24 text-slate-900">
      {/* Branded Header */}
      <header className="bg-gradient-to-r from-blue-700 to-blue-600 text-white p-4 rounded-2xl shadow-md mb-5 flex flex-wrap justify-between items-center gap-3">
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
              <h1 className="text-xl md:text-2xl font-extrabold tracking-tight text-white">{currentLibrary.library_name}</h1>
              <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-bold ${isProPlan ? "bg-emerald-500 text-white" : "bg-amber-300 text-slate-900"}`}>
                {currentLibrary.plan_type}
              </span>
            </div>
            <p className="text-blue-100 text-xs">
              {currentLibrary.location} • {isExpired ? "Plan Expired" : `${trialDaysLeft} days left`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {typeof window !== "undefined" && localStorage.getItem("seatmitra_admin_preview") === "true" && (
            <button
              onClick={() => {
                localStorage.removeItem("seatmitra_admin_preview");
                setCurrentLibrary(null);
                setRole("ADMIN");
                fetchAllLibraries();
              }}
              className="bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-xl text-xs font-semibold"
            >
              ← Back to Admin
            </button>
          )}
          <button
            onClick={() => setShowQrModal(true)}
            className="bg-white text-blue-800 hover:bg-blue-50 px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 shadow-sm"
          >
            <QrCode className="w-3.5 h-3.5" /> Admission QR
          </button>
          <button
            onClick={() => {
              setChosenPlan(currentLibrary.plan_type);
              setShowPlanModal(true);
            }}
            className="bg-amber-400 hover:bg-amber-300 text-slate-900 px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" /> Plans
          </button>
          <button
            onClick={handleLogout}
            className="bg-blue-800/80 hover:bg-blue-900 border border-blue-400/30 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 text-white"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </header>

      {isExpired ? (
        <div className="bg-white p-6 rounded-2xl shadow-lg max-w-md mx-auto text-center border border-rose-200 my-10">
          <Lock className="w-12 h-12 text-rose-600 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-900">Your SeatMitra Plan Has Expired</h2>
          <p className="text-sm text-slate-600 mt-2">
            All student records for <b>{currentLibrary.library_name}</b> are safely stored. Choose a plan below to reactivate immediately.
          </p>
          <button
            onClick={() => setShowPlanModal(true)}
            className="mt-4 w-full bg-blue-700 hover:bg-blue-800 text-white font-bold py-2.5 rounded-xl text-sm"
          >
            Choose & Activate Plan Now
          </button>
        </div>
      ) : (
        <>
          {/* New Admission Requests Banner */}
          {requests.length > 0 && (
            <div className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 mb-5 shadow-sm">
              <h2 className="text-sm font-extrabold text-amber-900 flex items-center gap-1.5 mb-2.5">
                <Bell className="w-4 h-4 text-amber-600" />
                New Student Admission Requests ({requests.length}) — Filled via QR / Link
              </h2>
              <div className="space-y-2">
                {requests.map((req) => (
                  <div key={req.id} className="bg-white p-3 rounded-xl border border-amber-200 flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {req.student_name} <span className="text-xs font-normal text-slate-600">({req.student_phone})</span>
                      </p>
                      <p className="text-xs text-blue-700 font-semibold">
                        Requested: {req.preferred_shift} • Joining: {req.joining_date}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => openApproveModal(req)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg"
                      >
                        Approve & Assign Seat
                      </button>
                      <button
                        onClick={() => handleRejectAdmission(req.id)}
                        className="bg-rose-100 text-rose-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
            <div className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200">
              <p className="text-[11px] text-slate-500 font-medium">Morning Available</p>
              <p className="text-xl font-bold text-emerald-600">{morningFree} / {seats.length}</p>
            </div>
            <div className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200">
              <p className="text-[11px] text-slate-500 font-medium">Evening Available</p>
              <p className="text-xl font-bold text-emerald-600">{eveningFree} / {seats.length}</p>
            </div>
            <div className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200">
              <p className="text-[11px] text-slate-500 font-medium">Fees Due / Expiring</p>
              <p className="text-xl font-bold text-rose-600">{urgentList.length}</p>
            </div>
            <div className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200">
              <p className="text-[11px] text-slate-500 font-medium">Monthly Revenue</p>
              {isProPlan ? (
                <p className="text-xl font-bold text-blue-700 flex items-center">
                  <IndianRupee className="w-4 h-4" />{monthlyExpectedCollection.toLocaleString("en-IN")}
                </p>
              ) : (
                <button onClick={() => setShowPlanModal(true)} className="text-xs font-bold text-amber-700 mt-1 underline">
                  Unlock PRO
                </button>
              )}
            </div>
            <div
              onClick={() => setMobileTab("EXPENSES")}
              className="bg-white p-3.5 rounded-xl shadow-sm border border-slate-200 col-span-2 md:col-span-1 cursor-pointer hover:border-blue-400"
            >
              <p className="text-[11px] text-slate-500 font-medium">Net Profit (Rev - Exp)</p>
              {isProPlan ? (
                <p className={`text-xl font-bold flex items-center ${netProfit >= 0 ? "text-emerald-700" : "text-rose-600"}`}>
                  <IndianRupee className="w-4 h-4" />{netProfit.toLocaleString("en-IN")}
                </p>
              ) : (
                <p className="text-xs font-bold text-slate-500 mt-1 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> PRO Feature
                </p>
              )}
            </div>
          </div>

          {/* SECTION 1: SEATS VIEW */}
          <div className={mobileTab === "SEATS" ? "block" : "hidden md:block"}>
            <div className="flex flex-col md:flex-row justify-between gap-3 mb-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "ALL", label: "All Seats" },
                  { id: "MORNING", label: "Morning Free" },
                  { id: "EVENING", label: "Evening Free" },
                  { id: "FULL_DAY", label: "Full Day" },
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
                  className="w-full pl-9 pr-3 py-1.5 bg-white text-slate-900 border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs mb-4 bg-white p-3 rounded-xl border border-slate-200 text-slate-700">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-emerald-400"></span> Available</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-blue-500"></span> Occupied</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-amber-400"></span> Due in 3 Days</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-rose-500"></span> Overdue</span>
            </div>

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
                        <span className="bg-amber-400 text-slate-900 text-[9px] px-1.5 rounded font-extrabold">
                          L-{seat.locker_no}
                        </span>
                      )}
                    </div>

                    {seat.is_full_day ? (
                      <div className={`p-3 text-center border-t ${getStatusColor(seat.morning_student, seat.morning_due)}`}>
                        <p className="text-[10px] font-bold uppercase tracking-wider">FULL DAY</p>
                        <p className="text-[9px] opacity-80 truncate">{seat.full_day_timing || "7:00 AM - 10:00 PM"}</p>
                        <p className="text-xs font-bold truncate mt-1">{seat.morning_student}</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200">
                        <div className={`p-2 ${getStatusColor(seat.morning_student, seat.morning_due)}`}>
                          <div className="flex justify-between text-[9px] font-bold gap-1">
                            <span className="truncate">{seat.morning_timing || "7am–3pm"}</span>
                            <span>{seat.morning_student ? "Booked" : "Free"}</span>
                          </div>
                          <p className="text-xs font-semibold truncate mt-0.5">
                            {seat.morning_student || "+ Assign"}
                          </p>
                        </div>
                        <div className={`p-2 ${getStatusColor(seat.evening_student, seat.evening_due)}`}>
                          <div className="flex justify-between text-[9px] font-bold gap-1">
                            <span className="truncate">{seat.evening_timing || "3pm–10pm"}</span>
                            <span>{seat.evening_student ? "Booked" : "Free"}</span>
                          </div>
                          <p className="text-xs font-semibold truncate mt-0.5">
                            {seat.evening_student || "+ Assign"}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECTION 2: DUE FEES & WHATSAPP REMINDERS */}
          <div className={`${mobileTab === "DUES" ? "block" : "hidden md:block"} bg-white rounded-2xl border border-slate-200 shadow-sm p-4 mb-6`}>
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-600" />
                Pending & Upcoming Fee Renewals (Due Within 3 Days)
              </h2>
              {!isProPlan && (
                <button onClick={() => setShowPlanModal(true)} className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2.5 py-1 rounded-full underline">
                  Upgrade to PRO
                </button>
              )}
            </div>

            {urgentList.length === 0 ? (
              <p className="text-sm text-slate-500">All student fees are up to date. No pending dues.</p>
            ) : (
              <div className="space-y-2">
                {urgentList.map((item, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 gap-2">
                    <div>
                      <p className="font-semibold text-sm text-slate-900">
                        {item.name} <span className="text-xs text-slate-500">(Seat {item.seat.seat_number} • {item.shift})</span>
                      </p>
                      <p className="text-xs text-rose-600 font-medium">
                        Fee: ₹{item.fee} • {item.days < 0 ? `${Math.abs(item.days)} days overdue` : item.days === 0 ? "Due today" : `Due in ${item.days} days`}
                      </p>
                    </div>
                    {isProPlan ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => copyReminder(item.name, item.seat.seat_number, item.shift, item.fee)}
                          className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold px-3 py-2 rounded-lg"
                        >
                          Copy Text
                        </button>
                        <a
                          href={getWhatsAppUrl(item.phone, item.name, item.seat.seat_number, item.shift, item.fee)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center justify-center gap-1.5"
                        >
                          <MessageCircle className="w-4 h-4" /> Send WhatsApp
                        </a>
                      </div>
                    ) : (
                      <button onClick={() => setShowPlanModal(true)} className="bg-amber-100 text-amber-800 text-xs font-bold px-3 py-2 rounded-lg flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" /> Unlock in PRO
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECTION 3: EXPENSE & NET PROFIT TRACKER */}
          <div className={`${mobileTab === "EXPENSES" ? "block" : "hidden md:block"} bg-white rounded-2xl border border-slate-200 shadow-sm p-4`}>
            <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
              <h2 className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
                <Wallet className="w-5 h-5 text-blue-700" />
                Library Expenses & Net Profit Tracker
              </h2>
              <div className="text-xs font-bold bg-slate-100 px-3 py-1.5 rounded-lg">
                Total Expenses: <span className="text-rose-600">₹{totalExpenses.toLocaleString("en-IN")}</span> • Net Profit:{" "}
                <span className={netProfit >= 0 ? "text-emerald-700" : "text-rose-600"}>
                  ₹{netProfit.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <form onSubmit={handleAddExpense} className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
              <input
                type="text"
                required
                placeholder="Expense title (e.g. Electricity Bill, Rent, Staff)"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                className="border border-slate-300 rounded-xl p-2.5 text-xs text-slate-900 bg-white"
              />
              <input
                type="number"
                required
                placeholder="Amount (₹)"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                className="border border-slate-300 rounded-xl p-2.5 text-xs text-slate-900 bg-white"
              />
              <button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl">
                + Add Expense
              </button>
            </form>

            {expenses.length === 0 ? (
              <p className="text-xs text-slate-500">No expenses added yet. Add rent, electricity, or staff salary to calculate net profit.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {expenses.map((exp) => (
                  <div key={exp.id} className="py-2.5 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-800">{exp.title}</span>
                      <span className="text-slate-400 ml-2">({exp.expense_date})</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-rose-600">-₹{exp.amount}</span>
                      <button onClick={() => handleDeleteExpense(exp.id)} className="text-slate-400 hover:text-rose-600">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      {!isExpired && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-2 py-2 flex justify-around items-center z-40 shadow-lg">
          <button
            onClick={() => setMobileTab("SEATS")}
            className={`flex flex-col items-center text-[10px] font-bold px-3 py-1 rounded-xl ${
              mobileTab === "SEATS" ? "text-blue-700 bg-blue-50" : "text-slate-500"
            }`}
          >
            <LayoutGrid className="w-5 h-5 mb-0.5" />
            Seats
          </button>
          <button
            onClick={() => setMobileTab("DUES")}
            className={`flex flex-col items-center text-[10px] font-bold px-3 py-1 rounded-xl relative ${
              mobileTab === "DUES" ? "text-blue-700 bg-blue-50" : "text-slate-500"
            }`}
          >
            <AlertCircle className="w-5 h-5 mb-0.5" />
            Due Fees
            {urgentList.length > 0 && (
              <span className="absolute top-0.5 right-2 bg-rose-600 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
                {urgentList.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setMobileTab("EXPENSES")}
            className={`flex flex-col items-center text-[10px] font-bold px-3 py-1 rounded-xl ${
              mobileTab === "EXPENSES" ? "text-blue-700 bg-blue-50" : "text-slate-500"
            }`}
          >
            <Wallet className="w-5 h-5 mb-0.5" />
            Expenses
          </button>
          <button
            onClick={() => setShowQrModal(true)}
            className="flex flex-col items-center text-[10px] font-bold px-3 py-1 rounded-xl text-slate-500"
          >
            <QrCode className="w-5 h-5 mb-0.5" />
            Desk QR
          </button>
        </nav>
      )}

      {/* STUDENT ADMISSION QR MODAL */}
      {showQrModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white text-slate-900 rounded-2xl max-w-sm w-full p-5 shadow-2xl text-center">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-extrabold text-slate-900">Student Self-Admission QR</h3>
              <button onClick={() => setShowQrModal(false)} className="text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-slate-600 mb-3">
              Print this QR code for your reception desk. New students scan it to fill their admission form directly into your dashboard!
            </p>
            <div className="bg-white p-3 rounded-2xl border-2 border-slate-800 inline-block mb-3">
              <img
                src={`https://qrserver.com{encodeURIComponent(admissionLink)}`}
                alt="Student Admission QR"
                className="w-44 h-44 mx-auto"
              />
            </div>
            <p className="text-[11px] font-mono bg-slate-100 p-2 rounded-lg break-all text-slate-700 mb-3">
              {admissionLink}
            </p>
            <button
              onClick={() => {
                navigator.clipboard.writeText(admissionLink);
                alert("Student Admission Form Link copied! Share it on WhatsApp.");
              }}
              className="w-full bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5"
            >
              <Copy className="w-4 h-4" /> Copy Admission Form Link
            </button>
          </div>
        </div>
      )}

      {/* APPROVE ADMISSION REQUEST MODAL */}
      {approvingReq && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white text-slate-900 rounded-2xl max-w-md w-full p-5 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold">Assign Seat to {approvingReq.student_name}</h3>
              <button onClick={() => setApprovingReq(null)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleApproveAdmission} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Available Seat</label>
                <select
                  required
                  value={approveSeatId}
                  onChange={(e) => setApproveSeatId(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded-xl p-2.5 text-sm text-slate-900 bg-white"
                >
                  <option value={0}>-- Choose Seat --</option>
                  {seats
                    .filter((s) => {
                      if (approvingReq.preferred_shift === "FULL_DAY") return !s.is_full_day && !s.morning_student && !s.evening_student;
                      if (approvingReq.preferred_shift === "MORNING") return !s.is_full_day && !s.morning_student;
                      return !s.is_full_day && !s.evening_student;
                    })
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        Seat No. {s.seat_number}
                      </option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Shift Timing</label>
                  <input
                    type="text"
                    required
                    value={approveTiming}
                    onChange={(e) => setApproveTiming(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2 text-xs text-slate-900 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Monthly Fee (₹)</label>
                  <input
                    type="number"
                    required
                    value={approveFee}
                    onChange={(e) => setApproveFee(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl p-2 text-xs text-slate-900 bg-white"
                  />
                </div>
              </div>
              <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm">
                Confirm & Assign Seat
              </button>
            </form>
          </div>
        </div>
      )}

      {/* SELF-SERVICE PLAN & ACTIVATION MODAL */}
      {showPlanModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white text-slate-900 rounded-2xl max-w-lg w-full p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-1.5">
                <Crown className="w-5 h-5 text-amber-500" /> Choose & Activate Your Plan
              </h3>
              <button onClick={() => setShowPlanModal(false)} className="text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl mb-4">
              <button
                type="button"
                onClick={() => setChosenCycle("MONTHLY")}
                className={`py-1.5 rounded-lg text-xs font-bold ${chosenCycle === "MONTHLY" ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"}`}
              >
                Monthly (30 Days)
              </button>
              <button
                type="button"
                onClick={() => setChosenCycle("QUARTERLY")}
                className={`py-1.5 rounded-lg text-xs font-bold ${chosenCycle === "QUARTERLY" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"}`}
              >
                Quarterly (90 Days • Save ₹300)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div
                onClick={() => setChosenPlan("BASIC")}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition ${
                  chosenPlan === "BASIC" ? "border-blue-600 bg-blue-50/50" : "border-slate-200"
                }`}
              >
                <p className="text-xs font-extrabold text-slate-800">BASIC PLAN</p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">
                  {chosenCycle === "MONTHLY" ? "₹499" : "₹1,299"}
                  <span className="text-[10px] font-normal text-slate-500">/{chosenCycle === "MONTHLY" ? "mo" : "3 mo"}</span>
                </p>
                <ul className="text-[11px] text-slate-600 mt-2 space-y-1">
                  <li>• Live 2-Slot Seat Map</li>
                  <li>• Student QR Form</li>
                  <li>• Custom Shift Timings</li>
                </ul>
              </div>

              <div
                onClick={() => setChosenPlan("PRO")}
                className={`p-3.5 rounded-xl border-2 cursor-pointer transition relative ${
                  chosenPlan === "PRO" ? "border-emerald-600 bg-emerald-50/50" : "border-slate-200"
                }`}
              >
                <span className="absolute -top-2.5 right-2 bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                  BEST VALUE
                </span>
                <p className="text-xs font-extrabold text-emerald-800">PRO PLAN</p>
                <p className="text-xl font-extrabold text-slate-900 mt-1">
                  {chosenCycle === "MONTHLY" ? "₹899" : "₹2,399"}
                  <span className="text-[10px] font-normal text-slate-500">/{chosenCycle === "MONTHLY" ? "mo" : "3 mo"}</span>
                </p>
                <ul className="text-[11px] text-slate-700 mt-2 space-y-1">
                  <li>• Everything in BASIC</li>
                  <li>• 1-Click WhatsApp Alerts</li>
                  <li>• Image & PDF Receipts</li>
                  <li>• Revenue & Profit Report</li>
                </ul>
              </div>
            </div>

            <form onSubmit={handleSelfActivatePlan} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
              <div className="text-xs text-slate-700">
                <p className="font-bold text-slate-900">Step 1: Pay via UPI (PhonePe / GPay / Paytm)</p>
                <p className="mt-1">
                  UPI ID: <span className="font-mono font-bold bg-white px-2 py-0.5 rounded border">{FOUNDER_UPI_ID}</span>
                </p>
                <p className="mt-1 text-emerald-700 font-bold">
                  Amount to Pay: {chosenPlan === "BASIC" ? (chosenCycle === "MONTHLY" ? "₹499" : "₹1,299") : chosenCycle === "MONTHLY" ? "₹899" : "₹2,399"}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Step 2: Enter 12-Digit UPI Transaction ID (UTR)
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  placeholder="e.g. 436512890412"
                  value={utrNumber}
                  onChange={(e) => setUtrNumber(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2 text-sm text-slate-900 bg-white"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm shadow-sm"
              >
                Verify & Activate {chosenPlan} Plan Instantly
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DIGITAL RECEIPT MODAL */}
      {activeReceipt && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white text-slate-900 rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3 mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700">Digital Fee Receipt</span>
              <button onClick={() => setActiveReceipt(null)} className="text-slate-600 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div id="printable-receipt" className="border-2 border-slate-800 rounded-xl p-4 bg-slate-50 relative overflow-hidden">
              <div className="flex justify-between items-start border-b border-slate-300 pb-3 mb-3">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">{activeReceipt.libraryName}</h3>
                  <p className="text-xs text-slate-600">{activeReceipt.location}</p>
                </div>
                <span className="border-2 border-emerald-600 text-emerald-700 font-extrabold text-xs px-2.5 py-0.5 rounded uppercase rotate-[-4deg]">
                  PAID
                </span>
              </div>

              <div className="space-y-2 text-xs text-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-500">Receipt No:</span>
                  <span className="font-bold">{activeReceipt.receiptNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Issued Date:</span>
                  <span className="font-semibold">{activeReceipt.issuedOn}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Student Name:</span>
                  <span className="font-bold text-sm">{activeReceipt.studentName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Mobile No:</span>
                  <span className="font-semibold">{activeReceipt.studentPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Seat & Locker:</span>
                  <span className="font-bold">
                    Seat {activeReceipt.seatNumber} {activeReceipt.lockerNo ? `(Locker ${activeReceipt.lockerNo})` : ""}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Shift & Timing:</span>
                  <span className="font-semibold">{activeReceipt.shiftLabel} ({activeReceipt.timing})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Valid Till (Next Due):</span>
                  <span className="font-bold text-blue-700">{activeReceipt.nextDueDate}</span>
                </div>
                <div className="border-t border-slate-300 pt-2 mt-2 flex justify-between items-center">
                  <span className="font-bold text-sm">Total Fee Paid:</span>
                  <span className="text-lg font-extrabold text-emerald-700">₹{activeReceipt.amount}</span>
                </div>
              </div>

              <p className="text-[10px] text-center text-slate-400 mt-4 pt-2 border-t border-slate-200">
                Generated via SeatMitra • Digital Library Register
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-4">
              <button
                onClick={() => shareReceiptImage(activeReceipt)}
                className="bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5"
              >
                <ImageIcon className="w-4 h-4" /> Share Image (PNG)
              </button>
              <button
                onClick={() => shareOrDownloadPDF(activeReceipt)}
                className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Share 1-Page PDF
              </button>
              <a
                href={getReceiptWhatsAppUrl(activeReceipt)}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" /> Send Direct Text on WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* SEAT DETAILS & BOOKING MODAL */}
      {selectedSeat && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white text-slate-900 rounded-2xl max-w-md w-full p-5 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                Seat No. {selectedSeat.seat_number} {selectedSeat.locker_no && `(Locker ${selectedSeat.locker_no})`}
              </h3>
              <button onClick={() => setSelectedSeat(null)} className="p-1 text-slate-600 hover:text-slate-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedSeat.is_full_day ? (
              <div className="bg-blue-50 p-3 rounded-xl border border-blue-200 mb-4">
                <p className="text-xs font-bold text-blue-800">
                  FULL DAY ({selectedSeat.full_day_timing || "7:00 AM - 10:00 PM"})
                </p>
                <p className="font-bold text-sm mt-1 text-slate-900">{selectedSeat.morning_student} ({selectedSeat.morning_phone})</p>
                <p className="text-xs text-slate-700">Next Due: {selectedSeat.morning_due} • Fee: ₹{selectedSeat.morning_fee}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  <button onClick={() => handleRenew(selectedSeat, "FULL_DAY")} className="bg-emerald-600 text-white text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1 font-medium">
                    <CheckCircle className="w-3.5 h-3.5" /> Renew (+30d)
                  </button>
                  <button onClick={() => openDigitalReceipt(selectedSeat, "FULL_DAY")} className="bg-indigo-600 text-white text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1 font-medium">
                    <FileText className="w-3.5 h-3.5" /> Receipt
                  </button>
                  {isProPlan && (
                    <a href={getWhatsAppUrl(selectedSeat.morning_phone, selectedSeat.morning_student, selectedSeat.seat_number, "Full Day", selectedSeat.morning_fee)} target="_blank" rel="noopener noreferrer" className="bg-blue-600 text-white text-xs px-2.5 py-1.5 rounded-lg font-medium">
                      WhatsApp
                    </a>
                  )}
                  <button onClick={() => handleVacate(selectedSeat, "FULL_DAY")} className="bg-rose-600 text-white text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1 font-medium">
                    <Trash2 className="w-3.5 h-3.5" /> Vacate
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 mb-4">
                {selectedSeat.morning_student && (
                  <div className="bg-blue-50 p-3 rounded-xl border border-blue-200">
                    <p className="text-xs font-bold text-blue-800">
                      MORNING ({selectedSeat.morning_timing || "7:00 AM - 3:00 PM"})
                    </p>
                    <p className="font-bold text-sm text-slate-900">{selectedSeat.morning_student} ({selectedSeat.morning_phone})</p>
                    <p className="text-xs text-slate-700">Next Due: {selectedSeat.morning_due} • ₹{selectedSeat.morning_fee}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <button onClick={() => handleRenew(selectedSeat, "MORNING")} className="bg-emerald-600 text-white text-xs px-2.5 py-1 rounded font-medium">Renew (+30d)</button>
                      <button onClick={() => openDigitalReceipt(selectedSeat, "MORNING")} className="bg-indigo-600 text-white text-xs px-2.5 py-1 rounded font-medium flex items-center gap-1">
                        <FileText className="w-3 h-3" /> Receipt
                      </button>
                      {isProPlan && (
                        <a href={getWhatsAppUrl(selectedSeat.morning_phone, selectedSeat.morning_student, selectedSeat.seat_number, "Morning", selectedSeat.morning_fee)} target="_blank" rel="noopener noreferrer" className="bg-blue-600 text-white text-xs px-2.5 py-1 rounded font-medium">WhatsApp</a>
                      )}
                      <button onClick={() => handleVacate(selectedSeat, "MORNING")} className="bg-rose-600 text-white text-xs px-2.5 py-1 rounded font-medium">Vacate</button>
                    </div>
                  </div>
                )}

                {selectedSeat.evening_student && (
                  <div className="bg-blue-50 p-3 rounded-xl border border-blue-200">
                    <p className="text-xs font-bold text-blue-800">
                      EVENING ({selectedSeat.evening_timing || "3:00 PM - 10:00 PM"})
                    </p>
                    <p className="font-bold text-sm text-slate-900">{selectedSeat.evening_student} ({selectedSeat.evening_phone})</p>
                    <p className="text-xs text-slate-700">Next Due: {selectedSeat.evening_due} • ₹{selectedSeat.evening_fee}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <button onClick={() => handleRenew(selectedSeat, "EVENING")} className="bg-emerald-600 text-white text-xs px-2.5 py-1 rounded font-medium">Renew (+30d)</button>
                      <button onClick={() => openDigitalReceipt(selectedSeat, "EVENING")} className="bg-indigo-600 text-white text-xs px-2.5 py-1 rounded font-medium flex items-center gap-1">
                        <FileText className="w-3 h-3" /> Receipt
                      </button>
                      {isProPlan && (
                        <a href={getWhatsAppUrl(selectedSeat.evening_phone, selectedSeat.evening_student, selectedSeat.seat_number, "Evening", selectedSeat.evening_fee)} target="_blank" rel="noopener noreferrer" className="bg-blue-600 text-white text-xs px-2.5 py-1 rounded font-medium">WhatsApp</a>
                      )}
                      <button onClick={() => handleVacate(selectedSeat, "EVENING")} className="bg-rose-600 text-white text-xs px-2.5 py-1 rounded font-medium">Vacate</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {!selectedSeat.is_full_day && (!selectedSeat.morning_student || !selectedSeat.evening_student) && (
              <form onSubmit={handleSaveBooking} className="space-y-3 border-t border-slate-200 pt-3">
                <p className="text-sm font-bold text-slate-800 flex items-center gap-1">
                  <Plus className="w-4 h-4" /> Assign New Student
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Select Shift</label>
                    <select
                      value={bookingType}
                      onChange={(e) => {
                        const val = e.target.value as "MORNING" | "EVENING" | "FULL_DAY";
                        setBookingType(val);
                        if (val === "FULL_DAY") {
                          setCustomTiming("7:00 AM - 10:00 PM");
                          setFeeAmount("1400");
                        } else if (val === "MORNING") {
                          setCustomTiming("7:00 AM - 3:00 PM");
                          setFeeAmount("800");
                        } else {
                          setCustomTiming("3:00 PM - 10:00 PM");
                          setFeeAmount("800");
                        }
                      }}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm text-slate-900 bg-white"
                    >
                      {!selectedSeat.morning_student && <option value="MORNING">Morning Shift</option>}
                      {!selectedSeat.evening_student && <option value="EVENING">Evening Shift</option>}
                      {!selectedSeat.morning_student && !selectedSeat.evening_student && (
                        <option value="FULL_DAY">Full Day</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-blue-600" /> Custom Timing
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 6:00 AM - 2:00 PM"
                      value={customTiming}
                      onChange={(e) => setCustomTiming(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm text-slate-900 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Student Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 text-sm text-slate-900 bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">WhatsApp Mobile</label>
                    <input
                      type="tel"
                      required
                      placeholder="10-digit number"
                      value={studentPhone}
                      onChange={(e) => setStudentPhone(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm text-slate-900 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Locker No. (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. L-12"
                      value={lockerNo}
                      onChange={(e) => setLockerNo(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm text-slate-900 bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Monthly Fee (₹)</label>
                    <input
                      type="number"
                      required
                      value={feeAmount}
                      onChange={(e) => setFeeAmount(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm text-slate-900 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Next Due Date</label>
                    <input
                      type="date"
                      required
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm text-slate-900 bg-white"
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

