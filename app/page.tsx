"use client";

import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { MessageCircle, Plus, CheckCircle, Trash2, X, AlertCircle } from "lucide-react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Seat = {
  id: number;
  seat_number: number;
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

export default function LibraryDashboard() {
  const [seats, setSeats] = useState<Seat[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "MORNING" | "EVENING" | "FULL_DAY">("ALL");
  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);

  const [bookingType, setBookingType] = useState<"MORNING" | "EVENING" | "FULL_DAY">("MORNING");
  const [studentName, setStudentName] = useState("");
  const [studentPhone, setStudentPhone] = useState("");
  const [feeAmount, setFeeAmount] = useState("800");
  const [dueDate, setDueDate] = useState("");

  const fetchSeats = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("seats")
      .select("*")
      .order("seat_number", { ascending: true });
    if (error) {
      alert("Database Error: " + error.message);
    } else if (data) {
      setSeats(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchSeats();
    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 30);
    setDueDate(nextMonth.toISOString().split("T")[0]);
  }, []);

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
    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 30);
    setDueDate(nextMonth.toISOString().split("T")[0]);

    if (!seat.morning_student && !seat.evening_student) {
      setBookingType("MORNING");
      setFeeAmount("800");
    } else if (!seat.morning_student) {
      setBookingType("MORNING");
      setFeeAmount("800");
    } else if (!seat.evening_student) {
      setBookingType("EVENING");
      setFeeAmount("800");
    }
  };

  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeat || !studentName || !studentPhone) return;

    let updateData: Partial<Seat> = {};
    if (bookingType === "FULL_DAY") {
      updateData = {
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
        is_full_day: false,
        morning_student: studentName,
        morning_phone: studentPhone,
        morning_due: dueDate,
        morning_fee: Number(feeAmount),
      };
    } else {
      updateData = {
        is_full_day: false,
        evening_student: studentName,
        evening_phone: studentPhone,
        evening_due: dueDate,
        evening_fee: Number(feeAmount),
      };
    }

    await supabase.from("seats").update(updateData).eq("id", selectedSeat.id);
    setSelectedSeat(null);
    fetchSeats();
  };

  const handleRenew = async (seat: Seat, shift: "MORNING" | "EVENING" | "FULL_DAY") => {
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
    fetchSeats();
  };

  const handleVacate = async (seat: Seat, shift: "MORNING" | "EVENING" | "FULL_DAY") => {
    let updateData: Partial<Seat> = {};
    if (shift === "FULL_DAY") {
      updateData = {
        is_full_day: false,
        morning_student: null,
        morning_phone: null,
        morning_due: null,
        evening_student: null,
        evening_phone: null,
        evening_due: null,
      };
    } else if (shift === "MORNING") {
      updateData = { morning_student: null, morning_phone: null, morning_due: null };
    } else {
      updateData = { evening_student: null, evening_phone: null, evening_due: null };
    }

    await supabase.from("seats").update(updateData).eq("id", seat.id);
    setSelectedSeat(null);
    fetchSeats();
  };

  const sendWhatsApp = (phone: string | null, name: string | null, seatNo: number, shift: string, fee: number) => {
    if (!phone || !name) return;
    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    const msg = `Hello ${name}, your monthly library fee of ₹${fee} for Seat No. ${seatNo} (${shift}) at Lakshya Self-Study Library is due. Kindly clear the dues to keep your seat reserved. Thank you!`;
    window.open(`https://wa.me{cleanPhone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const morningFree = seats.filter((s) => !s.morning_student).length;
  const eveningFree = seats.filter((s) => !s.evening_student).length;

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
    if (filter === "MORNING") return !s.morning_student;
    if (filter === "EVENING") return !s.evening_student;
    if (filter === "FULL_DAY") return s.is_full_day;
    return true;
  });

  return (
    <div className="max-w-6xl mx-auto p-4 pb-20">
      {/* Branded Header with SeatMitra Logo */}
      <header className="bg-gradient-to-r from-blue-700 to-blue-600 text-white p-4 rounded-2xl shadow-md mb-6 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <div className="bg-white p-1.5 rounded-xl shadow-sm shrink-0">
            <img src="/icon.svg" alt="SeatMitra Logo" className="w-9 h-9" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl md:text-2xl font-extrabold tracking-tight">SeatMitra</h1>
              <span className="bg-emerald-500 text-white text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-bold">
                Pro
              </span>
            </div>
            <p className="text-blue-100 text-xs md:text-sm">Lakshya Self-Study Library • Indira Nagar, Lucknow</p>
          </div>
        </div>
        <div className="bg-blue-800/70 border border-blue-400/30 px-3.5 py-1.5 rounded-xl text-right">
          <p className="text-[10px] text-blue-200 uppercase font-semibold">Capacity</p>
          <p className="text-sm font-bold">{seats.length} Seats</p>
        </div>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 font-medium">Total Capacity</p>
          <p className="text-2xl font-bold text-slate-800">{seats.length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 font-medium">Morning Available (7am–3pm)</p>
          <p className="text-2xl font-bold text-emerald-600">{morningFree}</p>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 font-medium">Evening Available (3pm–10pm)</p>
          <p className="text-2xl font-bold text-emerald-600">{eveningFree}</p>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 font-medium">Fees Due / Expiring</p>
          <p className="text-2xl font-bold text-rose-600">{urgentList.length}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {[
          { id: "ALL", label: "All Seats" },
          { id: "MORNING", label: "Morning Available (7am–3pm)" },
          { id: "EVENING", label: "Evening Available (3pm–10pm)" },
          { id: "FULL_DAY", label: "Full Day Occupied" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id as typeof filter)}
            className={`px-3 py-1.5 rounded-lg text-xs md:text-sm font-medium transition ${
              filter === tab.id ? "bg-blue-700 text-white" : "bg-white text-slate-700 border border-slate-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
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
              <div className="bg-slate-800 text-white text-center text-xs font-bold py-1">
                SEAT {seat.seat_number.toString().padStart(2, "0")}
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
                <button
                  onClick={() => sendWhatsApp(item.phone, item.name, item.seat.seat_number, item.shift, item.fee)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-2 rounded-lg flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" /> Send WhatsApp Reminder
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Branding */}
      <footer className="text-center text-xs text-slate-400 mt-8">
        Powered by <span className="font-semibold text-slate-600">SeatMitra</span> • Smart Library Management System
      </footer>

      {/* Seat Details & Booking Modal */}
      {selectedSeat && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-lg font-bold">Seat No. {selectedSeat.seat_number}</h3>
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

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">WhatsApp Mobile Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="10-digit mobile number"
                    value={studentPhone}
                    onChange={(e) => setStudentPhone(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                  />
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
