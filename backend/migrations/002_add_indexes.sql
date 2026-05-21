-- Migration 002: Add Indexes
-- Creates indexes for better query performance

-- Appointments indexes
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_dept ON appointments(department_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);

-- Queue positions indexes
CREATE INDEX IF NOT EXISTS idx_queue_patient ON queue_positions(patient_id);
CREATE INDEX IF NOT EXISTS idx_queue_dept ON queue_positions(department_id);
CREATE INDEX IF NOT EXISTS idx_queue_status ON queue_positions(status);

-- Doctors index
CREATE INDEX IF NOT EXISTS idx_doctors_dept ON doctors(department_id);

-- Schedules index
CREATE INDEX IF NOT EXISTS idx_schedules_doctor ON schedules(doctor_id);
CREATE INDEX IF NOT EXISTS idx_schedules_date ON schedules(date);