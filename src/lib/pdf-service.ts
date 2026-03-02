import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";

export interface Attendee {
  student_number: string | null;
  full_name: string;
  course: string;
  time: string;
}

export interface EventInfo {
  name: string;
  date: string;
}

export class PDFService {
  static async generateAttendancePDF(event: EventInfo, attendees: Attendee[]) {
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    // Header
    doc.setFontSize(20);
    doc.text("Event Attendance Report", 14, 22);
    
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`Event: ${event.name}`, 14, 32);
    doc.text(`Date: ${format(new Date(event.date), "MMMM dd, yyyy")}`, 14, 38);
    doc.text(`Total Attendees: ${attendees.length}`, 14, 44);

    // Table
    autoTable(doc, {
      startY: 50,
      head: [["Student Number", "Full Name", "Course", "Time"]],
      body: attendees.map((a) => [
        a.student_number || "N/A",
        a.full_name,
        a.course,
        a.time,
      ]),
      theme: "grid",
      headStyles: { fillColor: [63, 81, 181] },
      styles: { fontSize: 10, cellPadding: 3 },
    });

    // Save
    const fileName = `Attendance_${event.name.replace(/\s+/g, "_")}_${event.date}.pdf`;
    doc.save(fileName);
  }
}
