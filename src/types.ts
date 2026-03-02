export interface Event {
  id: string;
  name: string;
  date: string;
}

export interface Attendee {
  id?: number;
  event_id: string;
  student_number: string | null;
  full_name: string;
  course: string;
  date: string;
  time: string;
  status: string;
}
