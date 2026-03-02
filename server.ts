import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database("attendance.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    date TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS attendees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id TEXT NOT NULL,
    student_number TEXT,
    full_name TEXT NOT NULL,
    course TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    status TEXT DEFAULT 'Present',
    FOREIGN KEY (event_id) REFERENCES events(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/events", (req, res) => {
    const events = db.prepare("SELECT * FROM events ORDER BY date DESC").all();
    res.json(events);
  });

  app.post("/api/events", (req, res) => {
    const { id, name, date } = req.body;
    db.prepare("INSERT INTO events (id, name, date) VALUES (?, ?, ?)").run(id, name, date);
    res.json({ success: true });
  });

  app.get("/api/events/:id/attendees", (req, res) => {
    const attendees = db.prepare("SELECT * FROM attendees WHERE event_id = ? ORDER BY time DESC").all(req.params.id);
    res.json(attendees);
  });

  app.post("/api/attendees", (req, res) => {
    const { event_id, student_number, full_name, course, date, time } = req.body;
    
    // Duplicate check
    let duplicate;
    if (student_number) {
      duplicate = db.prepare("SELECT id FROM attendees WHERE event_id = ? AND student_number = ?").get(event_id, student_number);
    } else {
      duplicate = db.prepare("SELECT id FROM attendees WHERE event_id = ? AND full_name = ?").get(event_id, full_name);
    }

    if (duplicate) {
      return res.status(400).json({ error: "Already marked present" });
    }

    db.prepare(`
      INSERT INTO attendees (event_id, student_number, full_name, course, date, time)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(event_id, student_number, full_name, course, date, time);
    
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
