
CREATE TABLE users (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 full_name VARCHAR(150) NOT NULL,
 email VARCHAR(190) NOT NULL UNIQUE,
 registration_number VARCHAR(80) UNIQUE,
 password_hash VARCHAR(255) NOT NULL,
 role VARCHAR(20) NOT NULL,
 active BOOLEAN NOT NULL DEFAULT TRUE,
 created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE student_profiles (
 id BIGINT PRIMARY KEY AUTO_INCREMENT,
 user_id BIGINT NOT NULL UNIQUE,
 phone VARCHAR(30), department VARCHAR(30), graduation_year INT,
 date_of_birth DATE, gender VARCHAR(20), address VARCHAR(500),
 tenth_percentage DECIMAL(5,2), twelfth_percentage DECIMAL(5,2), diploma_percentage DECIMAL(5,2),
 cgpa DECIMAL(4,2), active_backlogs INT, total_backlogs INT,
 technical_skills TEXT, programming_languages TEXT, projects TEXT, certifications TEXT, internships TEXT,
 resume_file_name VARCHAR(255), resume_content_type VARCHAR(120), resume_data LONGBLOB,
 CONSTRAINT fk_profile_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE companies (
 id BIGINT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(180) NOT NULL, logo_text VARCHAR(30), logo_color VARCHAR(30),
 industry VARCHAR(120), website VARCHAR(255), location VARCHAR(180), hr_email VARCHAR(190),
 description TEXT, active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE job_roles (
 id BIGINT PRIMARY KEY AUTO_INCREMENT, company_id BIGINT NOT NULL, title VARCHAR(180) NOT NULL,
 description TEXT, required_skills TEXT, location VARCHAR(180), package_lpa DECIMAL(8,2),
 openings INT, deadline DATETIME, selection_process TEXT, min_cgpa DECIMAL(4,2),
 min_tenth DECIMAL(5,2), min_twelfth DECIMAL(5,2), min_diploma DECIMAL(5,2),
 max_active_backlogs INT, max_total_backlogs INT, allowed_departments TEXT, graduation_years TEXT,
 active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_role_company FOREIGN KEY(company_id) REFERENCES companies(id)
);
CREATE TABLE applications (
 id BIGINT PRIMARY KEY AUTO_INCREMENT, student_id BIGINT NOT NULL, job_role_id BIGINT NOT NULL,
 status VARCHAR(40) NOT NULL, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 interview_score DECIMAL(6,2), remarks TEXT,
 CONSTRAINT fk_app_student FOREIGN KEY(student_id) REFERENCES users(id),
 CONSTRAINT fk_app_role FOREIGN KEY(job_role_id) REFERENCES job_roles(id),
 CONSTRAINT uq_student_role UNIQUE(student_id, job_role_id)
);
CREATE TABLE application_history (
 id BIGINT PRIMARY KEY AUTO_INCREMENT, application_id BIGINT NOT NULL, status VARCHAR(40) NOT NULL,
 note TEXT, changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_history_app FOREIGN KEY(application_id) REFERENCES applications(id) ON DELETE CASCADE
);
CREATE TABLE notifications (
 id BIGINT PRIMARY KEY AUTO_INCREMENT, type VARCHAR(30) NOT NULL, title VARCHAR(200) NOT NULL,
 message TEXT NOT NULL, audience VARCHAR(100) NOT NULL, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE notification_reads (
 id BIGINT PRIMARY KEY AUTO_INCREMENT, notification_id BIGINT NOT NULL, user_id BIGINT NOT NULL,
 read_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_read_notification FOREIGN KEY(notification_id) REFERENCES notifications(id) ON DELETE CASCADE,
 CONSTRAINT fk_read_user FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
 CONSTRAINT uq_notification_user UNIQUE(notification_id,user_id)
);
