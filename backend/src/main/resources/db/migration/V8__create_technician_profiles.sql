-- Create technician profiles table

CREATE TABLE technician_profiles (
    id BIGSERIAL PRIMARY KEY,

    user_id BIGINT NOT NULL UNIQUE,

    specialization VARCHAR(100) NOT NULL,

    qualification TEXT NOT NULL,

    experience_years INTEGER NOT NULL DEFAULT 0,

    qualification_document_path TEXT,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_technician_profile_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT ck_technician_experience
        CHECK (experience_years >= 0)
);