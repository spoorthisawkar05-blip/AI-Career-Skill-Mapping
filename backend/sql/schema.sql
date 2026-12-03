-- MySQL Schema for AI-Driven Career & Skill Mapping Ecosystem (Team FARMS)
CREATE DATABASE IF NOT EXISTS ai_career_mapping;
USE ai_career_mapping;

-- Legacy table preserved for /api/profiles compatibility
CREATE TABLE IF NOT EXISTS profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  education VARCHAR(120) NULL,
  interests TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Authenticated accounts
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  role ENUM('student', 'company', 'admin') NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_profiles (
  user_id VARCHAR(64) PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) DEFAULT '',
  institution VARCHAR(190) DEFAULT '',
  education VARCHAR(100) DEFAULT '',
  field_study VARCHAR(120) DEFAULT '',
  year_term VARCHAR(80) DEFAULT '',
  preferred_domain VARCHAR(100) DEFAULT 'Still Exploring',
  weekly_hours INT DEFAULT 6,
  learning_style VARCHAR(120) DEFAULT 'Project-first (build & learn)',
  github_url VARCHAR(255) DEFAULT '',
  linkedin_url VARCHAR(255) DEFAULT '',
  bio TEXT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_student_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS company_accounts (
  user_id VARCHAR(64) PRIMARY KEY,
  company_name VARCHAR(190) NOT NULL,
  contact_name VARCHAR(150) NOT NULL,
  work_email VARCHAR(190) NOT NULL,
  phone VARCHAR(40) DEFAULT '',
  industry VARCHAR(120) DEFAULT '',
  website_url VARCHAR(255) DEFAULT '',
  description TEXT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_company_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS admin_accounts (
  user_id VARCHAR(64) PRIMARY KEY,
  display_name VARCHAR(150) NOT NULL,
  work_email VARCHAR(190) NOT NULL,
  department VARCHAR(150) DEFAULT '',
  scope_label VARCHAR(190) DEFAULT '',
  notes TEXT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_admin_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS assessments (
  user_id VARCHAR(64) PRIMARY KEY,
  education VARCHAR(100) DEFAULT '',
  field_study VARCHAR(120) DEFAULT '',
  preferred_domain VARCHAR(100) DEFAULT 'Still Exploring',
  interests_json JSON NOT NULL,
  skills_json JSON NOT NULL,
  work_style_json JSON NOT NULL,
  weekly_hours INT DEFAULT 6,
  learning_style VARCHAR(120) DEFAULT '',
  completed BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_assessment_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS progress_states (
  user_id VARCHAR(64) PRIMARY KEY,
  target_career_id VARCHAR(80) DEFAULT 'fullstack-dev',
  compare_career_ids_json JSON NOT NULL,
  completed_milestones_json JSON NOT NULL,
  study_logs_json JSON NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS company_postings (
  id VARCHAR(64) PRIMARY KEY,
  owner_user_id VARCHAR(64) NULL,
  title VARCHAR(190) NOT NULL,
  domain VARCHAR(100) NOT NULL,
  work_mode VARCHAR(40) NOT NULL,
  required_skills_json JSON NOT NULL,
  status ENUM('Approved', 'Pending Review', 'Archived') DEFAULT 'Pending Review',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS platform_skills (
  id VARCHAR(80) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(100) NOT NULL,
  created_by VARCHAR(64) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS career_overrides (
  career_id VARCHAR(80) PRIMARY KEY,
  outlook_label VARCHAR(120) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
