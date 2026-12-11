-- 講義を14週間分保存する

USE calendar_db;


CREATE TABLE lecture_schedules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    lecture_id INT,
    title VARCHAR(255),
    date DATE,
    start_time TIME,
    end_time TIME
);