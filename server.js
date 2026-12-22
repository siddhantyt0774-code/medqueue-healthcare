const express = require("express");
const cors = require("cors");
const path = require("path");
const Database = require("better-sqlite3");

const app = express();
const PORT = process.env.PORT || 3000;

const db = new Database("medqueue.db");

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));


// =========================
// DATABASE SETUP
// =========================

db.prepare(`
    CREATE TABLE IF NOT EXISTS patients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        doctor TEXT NOT NULL,
        token INTEGER NOT NULL,
        status TEXT DEFAULT 'waiting',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`).run();


// =========================
// HOME
// =========================

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});


// =========================
// GET PATIENTS
// =========================

app.get("/api/patients", (req, res) => {

    const doctor = req.query.doctor;

    let patients;

    if (doctor) {

        patients = db.prepare(`
            SELECT *
            FROM patients
            WHERE doctor = ?
            ORDER BY token ASC
        `).all(doctor);

    } else {

        patients = db.prepare(`
            SELECT *
            FROM patients
            ORDER BY doctor, token ASC
        `).all();

    }

    res.json(patients);
});


// =========================
// ADD PATIENT
// =========================

app.post("/api/patients", (req, res) => {

    const { name, doctor } = req.body;

    if (!name || !doctor) {

        return res.status(400).json({
            error: "Name and doctor are required"
        });

    }


    const lastPatient = db.prepare(`
        SELECT MAX(token) AS lastToken
        FROM patients
        WHERE doctor = ?
    `).get(doctor);


    const token =
        (lastPatient.lastToken || 0) + 1;


    const result = db.prepare(`
        INSERT INTO patients
        (name, doctor, token, status)
        VALUES (?, ?, ?, 'waiting')
    `).run(
        name,
        doctor,
        token
    );


    res.json({

        success: true,

        id: result.lastInsertRowid,

        token,

        name,

        doctor,

        status: "waiting"

    });

});


// =========================
// CALL NEXT PATIENT
// =========================

app.post("/api/call-next", (req, res) => {

    const { doctor } = req.body;

    if (!doctor) {

        return res.status(400).json({
            error: "Doctor is required"
        });

    }


    const current = db.prepare(`
        SELECT *
        FROM patients
        WHERE doctor = ?
        AND status = 'waiting'
        ORDER BY token ASC
        LIMIT 1
    `).get(doctor);


    if (!current) {

        return res.json({
            success: false,
            message: "No waiting patients"
        });

    }


    db.prepare(`
        UPDATE patients
        SET status = 'completed'
        WHERE id = ?
    `).run(current.id);


    const next = db.prepare(`
        SELECT *
        FROM patients
        WHERE doctor = ?
        AND status = 'waiting'
        ORDER BY token ASC
        LIMIT 1
    `).get(doctor);


    res.json({

        success: true,

        completed: current,

        next: next || null

    });

});


// =========================
// SERVER
// =========================

app.listen(PORT, "0.0.0.0", () => {

    console.log(
        `MedQueue server running at http://localhost:${PORT}`
    );

    console.log(
        "Database connected successfully ✅"
    );

});
