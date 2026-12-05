CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    cpf VARCHAR(11) NOT NULL UNIQUE CHECK (cpf ~ '^[0-9]{11}$'),
    phone VARCHAR(30) NOT NULL,
    password_hash TEXT,
    role VARCHAR(20) NOT NULL DEFAULT 'patient'
        CHECK (role IN ('patient', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS specialties (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS doctors (
    id SERIAL PRIMARY KEY,
    specialty_id INTEGER NOT NULL REFERENCES specialties(id),
    name VARCHAR(150) NOT NULL,
    crm VARCHAR(30) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    doctor_id INTEGER NOT NULL REFERENCES doctors(id),
    patient_name VARCHAR(150) NOT NULL,
    patient_cpf VARCHAR(11) NOT NULL CHECK (patient_cpf ~ '^[0-9]{11}$'),
    patient_phone VARCHAR(30) NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS appointments_doctor_slot_active
    ON appointments (doctor_id, appointment_date, appointment_time)
    WHERE status = 'scheduled';

CREATE INDEX IF NOT EXISTS appointments_patient_cpf
    ON appointments (patient_cpf);

CREATE INDEX IF NOT EXISTS appointments_user_id
    ON appointments (user_id);

INSERT INTO specialties (name) VALUES
    ('Cardiologia'),
    ('Dermatologia'),
    ('Neurologia')
ON CONFLICT (name) DO NOTHING;

INSERT INTO doctors (specialty_id, name, crm)
SELECT specialties.id, doctors.name, doctors.crm
FROM (VALUES
    ('Cardiologia', 'Dr. Joao Silva', '12345'),
    ('Cardiologia', 'Dr. Miguel Santos', '75486'),
    ('Dermatologia', 'Dra. Maria Oliveira', '67890'),
    ('Neurologia', 'Dr. Ricardo Lima', '54321')
) AS doctors(specialty_name, name, crm)
JOIN specialties ON specialties.name = doctors.specialty_name
ON CONFLICT (crm) DO NOTHING;
