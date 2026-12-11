
<?php

// =================================
// 講義スケジュール管理
// ・追加
// ・取得
// 担当：C
// =================================

// 講義スケジュールを追加する関数
function insert_lecture_schedule($conn, $user_id, $lecture_id) {

    // 講義情報を取得
    $stmt = $conn->prepare(
        "SELECT * FROM lectures WHERE id = ? AND user_id = ?"
    );

    $stmt->bind_param("ii", $lecture_id, $user_id);
    $stmt->execute();

    $result = $stmt->get_result();
    $lecture = $result->fetch_assoc();

    if (!$lecture || empty($lecture['first_date'])) {
        return false;
    }

    // 時限ごとの開始・終了時間
    $periods = [
        1 => ['08:50:00', '10:30:00'],
        2 => ['10:45:00', '12:25:00'],
        3 => ['13:15:00', '14:55:00'],
        4 => ['15:10:00', '16:50:00'],
        5 => ['17:05:00', '18:45:00'],
        6 => ['19:00:00', '20:40:00']
    ];

    $period = (int)$lecture['period'];

    if (!isset($periods[$period])) {
        return false;
    }

    // 開始・終了時間を取得
    $start_time = $periods[$period][0];
    $end_time = $periods[$period][1];

    // 初回の日付を取得
    $date = new DateTime($lecture['first_date']);

    // 14週間分の予定を登録
    $stmt = $conn->prepare(
        "INSERT INTO lecture_schedules
        (user_id, lecture_id, title, date, start_time, end_time)
        VALUES (?, ?, ?, ?, ?, ?)"
    );

    $stmt->bind_param(
        "iissss",
        $user_id,
        $lecture_id,
        $lecture['subject'],
        $schedule_date,
        $start_time,
        $end_time
    );

    // 14回繰り返す
    for ($i = 0; $i < 14; $i++) {

        $schedule_date = $date->format('Y-m-d');

        if (!$stmt->execute()) {
            return false;
        }

        // 7日後に進める
        $date->modify('+7 days');
    }

    return true;
}


// 講義スケジュールを取得する関数
function select_lecture_schedule($conn, $user_id) {

    $stmt = $conn->prepare(
        "SELECT * FROM lecture_schedules WHERE user_id = ?"
    );

    $stmt->bind_param("i", $user_id);
    $stmt->execute();

    $result = $stmt->get_result();

    $lecture_schedules = [];

    while ($row = $result->fetch_assoc()) {
        $lecture_schedules[] = $row;
    }

    return $lecture_schedules;
}

?>
