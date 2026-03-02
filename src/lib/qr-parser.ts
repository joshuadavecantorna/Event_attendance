export interface QRData {
  student_number: string | null;
  full_name: string;
  course: string;
}

export class QRParser {
  static parse(data: string): QRData | null {
    if (!data || data.trim() === "") return null;

    // Try Format B (Newline Separated)
    const lines = data.split("\n").map(l => l.trim()).filter(l => l !== "");
    if (lines.length >= 3) {
      // Check if first line looks like a student number (often has hyphens or numbers)
      // or just assume the 3-line format
      return {
        student_number: lines[0],
        full_name: lines[1],
        course: lines[2]
      };
    }

    // Try Format A (Comma Separated)
    const parts = data.split(",").map(p => p.trim());
    if (parts.length >= 2) {
      const name = parts[0];
      const course = parts[1];
      
      if (!name || !course) return null;

      return {
        student_number: null,
        full_name: name,
        course: course
      };
    }

    return null;
  }

  static validate(data: QRData | null): boolean {
    if (!data) return false;
    if (!data.full_name || data.full_name.length < 2) return false;
    if (!data.course || data.course.length < 2) return false;
    return true;
  }
}
