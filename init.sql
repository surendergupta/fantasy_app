-- Initial Database Schema for Fantasy Sports Application

CREATE TABLE Users (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'registered',
    wallet_balance DECIMAL(10, 2) DEFAULT 0.00,
    preferences JSONB
);

CREATE TABLE Contests (
    contest_id SERIAL PRIMARY KEY,
    type VARCHAR(50) NOT NULL,
    entry_fee DECIMAL(10, 2) NOT NULL,
    prize_pool DECIMAL(10, 2) NOT NULL,
    max_participants INT NOT NULL,
    start_time TIMESTAMP NOT NULL
);

CREATE TABLE Teams (
    team_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES Users(user_id),
    contest_id INT REFERENCES Contests(contest_id),
    selected_players JSONB NOT NULL,
    total_points DECIMAL(10, 2) DEFAULT 0.00
);

CREATE TABLE Transactions (
    transaction_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES Users(user_id),
    type VARCHAR(50) NOT NULL, -- deposit/withdrawal
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Performance Indexes
CREATE INDEX idx_users_user_id ON Users(user_id);
CREATE INDEX idx_contests_contest_id ON Contests(contest_id);
CREATE INDEX idx_teams_team_id ON Teams(team_id);