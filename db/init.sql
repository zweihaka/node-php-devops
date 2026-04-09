CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS servers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    host VARCHAR(255) NOT NULL,
    port INT DEFAULT 80,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS checks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    server_id INT NOT NULL,
    status ENUM('up', 'down') NOT NULL,
    response_time INT,
    checked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (server_id) REFERENCES servers(id)
);

INSERT INTO users (username, password_hash) 
VALUES ('zweihaka', '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGGa31LS')
ON DUPLICATE KEY UPDATE username=username;

INSERT INTO servers (name, host, port, user_id) VALUES 
('Alpha', 'target-alpha', 80, (SELECT id FROM users WHERE username = 'zweihaka' LIMIT 1)),
('Beta', 'target-beta', 80, (SELECT id FROM users WHERE username = 'zweihaka' LIMIT 1)),
('Gamma', 'target-gamma', 80, (SELECT id FROM users WHERE username = 'zweihaka' LIMIT 1));
