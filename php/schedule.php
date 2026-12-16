<?php

// =================================
// 予定
// ・追加
// ・取得
// ・変更
// ・削除
// 担当：C
// ================================= 

// SESSIONの開始
session_start();

// JSON形式で返す
header('Content-Type: application/json; charset=UTF-8');

// ログインセッションを確認
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);

    echo json_encode(
        array(
            "status" => "login_required",
            "message" => "ログインしてください"
        ),
        JSON_UNESCAPED_UNICODE
    );

    exit;
}

// セッションからユーザーIDを取得
$user_id = (int)$_SESSION['user_id'];

// データベース接続
include "db.php";

// JSONデータを取得（jsから取得）
$data = json_decode(file_get_contents('php://input'), true);

$action = $data['action'] ?? '';  //アクションを取得（追加、取得、変更、削除）

if($action == "insert"){
    // 予定の追加
    $title = $data['title'];  //予定のタイトルを取得
    $description = $data['description'];  //予定の詳細を取得
    $start_time = $data['start_time'];  //予定の開始時間を取得
    $end_time = $data['end_time'];  //予定の終了時間を取得
    $created_at = date('Y-m-d H:i:s');  //現在の日時を取得
    $category = $data['category'];  //予定のカテゴリを取得
    $all_day = !empty($data['all_day']) ? 1 : 0;  //終日かどうか

    $stmt = $conn->prepare("INSERT INTO schedule (user_id, title, description, start_time, end_time, created_at, category, all_day) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("issssssi", $user_id, $title, $description, $start_time, $end_time, $created_at, $category, $all_day);
    $result = $stmt->execute();

    if($result){
        $response = array("status" => "success", "message" => "予定が追加されました");
    }else{
        $response = array("status" => "error", "message" => "予定の追加に失敗しました");
    }

    echo json_encode($response, JSON_UNESCAPED_UNICODE);

}else if($action == "select"){
    // 予定の取得

    $stmt = $conn->prepare("SELECT * FROM schedule WHERE user_id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    $schedules = array();

    while($row = $result->fetch_assoc()){
        $schedules[] = $row;
    }

    echo json_encode($schedules, JSON_UNESCAPED_UNICODE);
    
}else if($action == "update"){
    // 予定の変更
    $schedule_id = (int)$data['schedule_id'];  //予定IDを取得
    $title = $data['title'];  //予定のタイトルを取得
    $description = $data['description'];  //予定の詳細を取得
    $start_time = $data['start_time'];  //予定の開始時間を取得
    $end_time = $data['end_time'];  //予定の終了時間を取得
    $category = $data['category'];  //予定のカテゴリを取得
    $all_day = !empty($data['all_day']) ? 1 : 0;  //終日かどうか

    $stmt = $conn->prepare("UPDATE schedule SET title = ?, description = ?, start_time = ?, end_time = ?, category = ?, all_day = ? WHERE id = ? AND user_id = ?");
    $stmt->bind_param("sssssiii", $title, $description, $start_time, $end_time, $category, $all_day, $schedule_id, $user_id);
    $result = $stmt->execute();

    if($result){
        $response = array("status" => "success", "message" => "予定が更新されました");
    }else{
        $response = array("status" => "error", "message" => "予定の更新に失敗しました");
    }

    echo json_encode($response, JSON_UNESCAPED_UNICODE);

}else if($action == "delete"){
    // 予定の削除
    $schedule_id = (int)$data['schedule_id'];  //予定IDを取得

    $stmt = $conn->prepare("DELETE FROM schedule WHERE id = ? AND user_id = ?");
    $stmt->bind_param("ii", $schedule_id, $user_id);
    $result = $stmt->execute();

    if($result){
        $response = array("status" => "success", "message" => "予定が削除されました");
    }else{
        $response = array("status" => "error", "message" => "予定の削除に失敗しました");
    }

    echo json_encode($response, JSON_UNESCAPED_UNICODE);
}

?>