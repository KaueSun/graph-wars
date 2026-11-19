CREATE TABLE edu_classes(id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES profiles(user_id),name TEXT NOT NULL,code TEXT NOT NULL UNIQUE,created_at INTEGER NOT NULL);
CREATE TABLE edu_members(class_id TEXT NOT NULL REFERENCES edu_classes(id),user_id TEXT NOT NULL REFERENCES profiles(user_id),joined_at INTEGER NOT NULL,PRIMARY KEY(class_id,user_id));
CREATE TABLE edu_activities(id TEXT PRIMARY KEY,class_id TEXT NOT NULL REFERENCES edu_classes(id),title TEXT NOT NULL,config_json TEXT NOT NULL,questions_json TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created_at INTEGER NOT NULL,due_at INTEGER);
CREATE TABLE edu_sessions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES profiles(user_id),mode TEXT NOT NULL,lesson_id TEXT,activity_id TEXT REFERENCES edu_activities(id),config_json TEXT NOT NULL,questions_json TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'active',created_at INTEGER NOT NULL,deadline INTEGER,finished_at INTEGER);
CREATE INDEX edu_sessions_user_idx ON edu_sessions(user_id,created_at);
CREATE INDEX edu_sessions_activity_idx ON edu_sessions(activity_id,user_id);
CREATE UNIQUE INDEX edu_sessions_participation_unique ON edu_sessions(activity_id,user_id);
CREATE TABLE edu_answers(session_id TEXT NOT NULL REFERENCES edu_sessions(id),question_index INTEGER NOT NULL,attempt INTEGER NOT NULL,answer_json TEXT NOT NULL,correct INTEGER NOT NULL,hints INTEGER NOT NULL,submitted_at INTEGER NOT NULL,PRIMARY KEY(session_id,question_index,attempt));
CREATE TABLE edu_hints(session_id TEXT NOT NULL REFERENCES edu_sessions(id),question_index INTEGER NOT NULL,level INTEGER NOT NULL CHECK(level BETWEEN 1 AND 3),used_at INTEGER NOT NULL,PRIMARY KEY(session_id,question_index,level));
