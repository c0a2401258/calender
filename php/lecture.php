
<?php

// =================================
// 講義管理
// ・追加
// ・取得
// 担当：C
// =================================

// SESSIONの開始
session_start();

// データベース接続
include "db.php";

// 講義スケジュール管理
include "lecture_schedule.php";

// JSONデータを取得
$data = json_decode(file_get_contents('php://input'), true);

$action = $data['action'] ?? '';

header('Content-Type: application/json');

// ログイン確認
if (!isset($_SESSION['user_id'])) {
    echo json_encode([
        "status" => "error",
        "message" => "ログインしてください"
    ]);
    exit;
}

$user_id = (int)$_SESSION['user_id'];

if ($action == "insert") {

    // 講義情報を取得
    $subject = $data['subject'] ?? '';
    $day_of_week = (int)($data['day_of_week'] ?? 0);
    $period = (int)($data['period'] ?? 0);
    $room = $data['room'] ?? '';
    $teacher = $data['teacher'] ?? '';
    $first_date = $data['first_date'] ?? '';

    // 入力確認
    if (
        $subject == '' ||
        $day_of_week < 1 || $day_of_week > 7 ||
        $period < 1 || $period > 6 ||
        $first_date == ''
    ) {
        echo json_encode([
            "status" => "error",
            "message" => "入力内容を確認してください"
        ]);
        exit;
    }

    // 講義を追加
    $sql = "INSERT INTO lectures
            (user_id, subject, day_of_week, period, room, teacher, first_date)
            VALUES (?, ?, ?, ?, ?, ?, ?)";

    $stmt = $conn->prepare($sql);

    $stmt->bind_param(
        "isiisss",
        $user_id,
        $subject,
        $day_of_week,
        $period,
        $room,
        $teacher,
        $first_date
    );

    $result = $stmt->execute();

    if ($result) {

        // 登録した講義のIDを取得
        $lecture_id = $conn->insert_id;

        // 14週間分の講義スケジュールを追加
        $schedule_result = insert_lecture_schedule(
            $conn,
            $user_id,
            $lecture_id
        );

        if ($schedule_result) {
            $response = array(
                "status" => "success",
                "message" => "講義と14週間分のスケジュールが追加されました"
            );
        } else {
            $response = array(
                "status" => "error",
                "message" => "講義は追加されましたが、スケジュールの追加に失敗しました"
            );
        }

    } else {

        $response = array(
            "status" => "error",
            "message" => "講義の追加に失敗しました"
        );
    }

    echo json_encode($response);

} else if ($action == "select") {

    // 講義を取得
    $sql = "SELECT * FROM lectures WHERE user_id = ?";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $user_id);
    $stmt->execute();

    $result = $stmt->get_result();

    $lectures = array();

    while ($row = $result->fetch_assoc()) {
        $lectures[] = $row;
    }

    echo json_encode($lectures);
  
}else if($action == 'delete'){   // 講義の削除

    $user_id = $_SESSION['user_id'];

    $lecture_id = $data['lecture_id'];

    $sql =
        "DELETE FROM lectures
         WHERE id = '$lecture_id'
         AND user_id = '$user_id'";

    $result = $conn->query($sql);

    if($result){

        $response = array(
            "status" => "success",
            "message" => "講義を削除しました"
        );

    }else{

        $response = array(
            "status" => "error",
            "message" => "講義の削除に失敗しました"
        );

    }

    header('Content-Type: application/json');
    echo json_encode($response);
  
  } else {

    echo json_encode([
        "status" => "error",
        "message" => "不正なアクションです"
    ]);

}

?>
