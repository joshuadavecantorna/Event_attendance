import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Calendar, 
  Users, 
  Search, 
  Download, 
  ArrowLeft, 
  QrCode,
  CheckCircle2,
  AlertCircle,
  Clock,
  GraduationCap,
  Hash
} from 'lucide-react';
import { format } from 'date-fns';
import { Scanner } from './components/Scanner';
import { QRParser } from './lib/qr-parser';
import { PDFService } from './lib/pdf-service';
import { Event, Attendee } from './types';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [view, setView] = useState<'events' | 'attendance'>('events');
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('All');
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [newEvent, setNewEvent] = useState({ name: '', date: format(new Date(), 'yyyy-MM-dd') });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (selectedEvent) {
      fetchAttendees(selectedEvent.id);
    }
  }, [selectedEvent]);

  const fetchEvents = async () => {
    const res = await fetch('/api/events');
    const data = await res.json();
    setEvents(data);
  };

  const fetchAttendees = async (eventId: string) => {
    const res = await fetch(`/api/events/${eventId}/attendees`);
    const data = await res.json();
    setAttendees(data);
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.name) return;
    const id = crypto.randomUUID();
    await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newEvent, id }),
    });
    setNewEvent({ name: '', date: format(new Date(), 'yyyy-MM-dd') });
    setShowAddEvent(false);
    fetchEvents();
    showToast("Event created successfully", "success");
  };

  const handleScan = async (data: { student_number: string | null; full_name: string; course: string }) => {
    if (!selectedEvent) return;

    const attendeeData = {
      event_id: selectedEvent.id,
      ...data,
      date: format(new Date(), 'yyyy-MM-dd'),
      time: format(new Date(), 'hh:mm a'),
    };

    const res = await fetch('/api/attendees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(attendeeData),
    });

    if (res.ok) {
      if ('vibrate' in navigator) {
        navigator.vibrate(100); // Short vibration
      }
      showToast(`Marked present: ${data.full_name}`, "success");
      fetchAttendees(selectedEvent.id);
    } else {
      const err = await res.json();
      showToast(err.error || "Failed to record attendance", "error");
    }
  };

  const exportPDF = async () => {
    if (!selectedEvent || attendees.length === 0) return;
    showToast("Generating PDF...", "info");
    await PDFService.generateAttendancePDF(selectedEvent, attendees);
    showToast("PDF exported successfully", "success");
  };

  const filteredAttendees = attendees.filter(a => {
    const matchesSearch = a.full_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (a.student_number?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    const matchesCourse = courseFilter === 'All' || a.course === courseFilter;
    return matchesSearch && matchesCourse;
  });

  const uniqueCourses = ['All', ...new Set(attendees.map(a => a.course))];

  return (
    <div className="min-h-screen max-w-2xl mx-auto pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-surface/80 backdrop-blur-md px-4 py-4 safe-top">
        <div className="flex items-center justify-between">
          {view === 'attendance' ? (
            <div className="flex items-center gap-3">
              <button 
                onClick={() => { setView('events'); setSelectedEvent(null); }}
                className="p-2 rounded-full hover:bg-surface-variant active:bg-primary/10 transition-colors"
              >
                <ArrowLeft size={24} />
              </button>
              <div className="min-w-0">
                <h1 className="text-lg font-bold text-neutral-900 truncate max-w-[180px]">
                  {selectedEvent?.name}
                </h1>
                <p className="text-xs text-neutral-500 font-medium">
                  {selectedEvent && format(new Date(selectedEvent.date), 'MMM dd, yyyy')}
                </p>
              </div>
            </div>
          ) : (
            <div className="py-2">
              <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Attendance</h1>
              <p className="text-xs text-neutral-500 font-medium uppercase tracking-widest">Event Manager</p>
            </div>
          )}
          
          {view === 'attendance' && (
            <button 
              onClick={exportPDF}
              className="p-2 rounded-full bg-primary-container text-on-primary-container hover:shadow-md"
            >
              <Download size={20} />
            </button>
          )}
        </div>
      </header>

      <main className="px-4">
        <AnimatePresence mode="wait">
          {view === 'events' ? (
            <motion.div 
              key="events-list"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              {events.length === 0 ? (
                <div className="text-center py-20 text-neutral-400">
                  <Calendar size={48} className="mx-auto mb-4 opacity-20" />
                  <p>No events created yet.</p>
                </div>
              ) : (
                events.map(event => (
                  <div
                    key={event.id}
                    className="w-full m3-card hover:bg-surface-variant transition-colors group"
                  >
                    <div className="p-4 flex justify-between items-start">
                      <button 
                        onClick={() => { setSelectedEvent(event); setView('attendance'); }}
                        className="flex-1 text-left"
                      >
                        <h3 className="font-bold text-lg group-hover:text-primary">{event.name}</h3>
                        <p className="text-sm text-neutral-500 flex items-center gap-1 mt-1">
                          <Calendar size={14} /> {format(new Date(event.date), 'MMMM dd, yyyy')}
                        </p>
                      </button>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => { setSelectedEvent(event); setView('attendance'); setIsScannerOpen(true); }}
                          className="p-2 rounded-xl bg-primary text-on-primary shadow-sm hover:shadow-md transition-all active:scale-95 flex items-center gap-2 px-4"
                        >
                          <QrCode size={18} />
                          <span className="text-sm font-bold">Scan</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="attendance-list"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Stats & Filters */}
              <div className="grid grid-cols-2 gap-4">
                <div className="m3-card p-4 bg-primary-container/30 border-none">
                  <p className="text-xs uppercase tracking-wider font-bold text-primary opacity-70">Total Present</p>
                  <p className="text-3xl font-bold text-primary">{attendees.length}</p>
                </div>
                <div className="m3-card p-4 bg-secondary/10 border-none">
                  <p className="text-xs uppercase tracking-wider font-bold text-secondary opacity-70">Filtered</p>
                  <p className="text-3xl font-bold text-secondary">{filteredAttendees.length}</p>
                </div>
              </div>

              {attendees.length === 0 ? (
                <div className="m3-card p-8 text-center bg-primary/5 border-dashed border-2 border-primary/20">
                  <QrCode size={48} className="mx-auto mb-4 text-primary opacity-40" />
                  <h3 className="text-lg font-bold text-neutral-800">No Attendance Yet</h3>
                  <p className="text-sm text-neutral-500 mb-6">Start scanning QR codes to record attendance for this event.</p>
                  <button 
                    onClick={() => setIsScannerOpen(true)}
                    className="m3-button-filled inline-flex items-center gap-2"
                  >
                    <QrCode size={20} />
                    Start Scanning
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
                      <input 
                        type="text" 
                        placeholder="Search by name or ID..."
                        className="w-full pl-10 pr-4 py-3 rounded-2xl bg-surface-variant border-none focus:ring-2 focus:ring-primary"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                    
                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                      {uniqueCourses.map(course => (
                        <button
                          key={course}
                          onClick={() => setCourseFilter(course)}
                          className={cn(
                            "px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
                            courseFilter === course 
                              ? "bg-primary text-on-primary" 
                              : "bg-surface-variant text-neutral-600 hover:bg-neutral-200"
                          )}
                        >
                          {course}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* List */}
                  <div className="space-y-3">
                    {filteredAttendees.length === 0 ? (
                      <div className="text-center py-10 text-neutral-400">
                        <p>No records found.</p>
                      </div>
                    ) : (
                      filteredAttendees.map(attendee => (
                        <div key={attendee.id} className="m3-card p-4 flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                            <CheckCircle2 size={20} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold truncate">{attendee.full_name}</h4>
                            <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                              <span className="text-xs text-neutral-500 flex items-center gap-1">
                                <Hash size={12} /> {attendee.student_number || 'N/A'}
                              </span>
                              <span className="text-xs text-neutral-500 flex items-center gap-1">
                                <GraduationCap size={12} /> {attendee.course}
                              </span>
                              <span className="text-xs text-neutral-500 flex items-center gap-1">
                                <Clock size={12} /> {attendee.time}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FABs */}
      {view === 'events' ? (
        <button onClick={() => setShowAddEvent(true)} className="m3-fab">
          <Plus size={24} />
        </button>
      ) : (
        <button onClick={() => setIsScannerOpen(true)} className="m3-fab">
          <QrCode size={24} />
        </button>
      )}

      {/* Add Event Modal */}
      <AnimatePresence>
        {showAddEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setShowAddEvent(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm m3-card p-6"
            >
              <h2 className="text-xl font-bold mb-6">New Event</h2>
              <form onSubmit={handleCreateEvent} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-600 mb-1">Event Name</label>
                  <input 
                    autoFocus
                    type="text" 
                    required
                    className="w-full px-4 py-3 rounded-xl bg-surface-variant border-none focus:ring-2 focus:ring-primary"
                    value={newEvent.name}
                    onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-600 mb-1">Date</label>
                  <input 
                    type="date" 
                    required
                    className="w-full px-4 py-3 rounded-xl bg-surface-variant border-none focus:ring-2 focus:ring-primary"
                    value={newEvent.date}
                    onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button 
                    type="button" 
                    onClick={() => setShowAddEvent(false)}
                    className="flex-1 px-4 py-3 rounded-full font-medium text-neutral-600 hover:bg-surface-variant"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 m3-button-filled"
                  >
                    Create
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Scanner Overlay */}
      {isScannerOpen && (
        <Scanner 
          onScan={handleScan}
          onClose={() => setIsScannerOpen(false)}
          onError={(msg) => showToast(msg, "error")}
        />
      )}

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-24 left-4 right-4 z-[60] flex justify-center"
          >
            <div className={cn(
              "px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 text-white font-medium",
              toast.type === 'success' ? 'bg-emerald-600' : 
              toast.type === 'error' ? 'bg-rose-600' : 'bg-neutral-800'
            )}>
              {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              {toast.message}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
