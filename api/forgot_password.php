<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../config/database.php";

$data    = json_decode(file_get_contents("php://input"), true) ?? [];
$name    = trim($data["name"] ?? "");
$contact = trim($data["contact"] ?? "");

if ($name !== "" && $contact !== "") {
    $stmt = $conn->prepare(
        "SELECT User_id FROM `user` WHERE Name = ? AND Contact = ? LIMIT 1"
    );
    $stmt->bind_param("ss", $name, $contact);
    $stmt->execute();
    $u = $stmt->get_result()->fetch_assoc();

    if ($u) {
        $uid = (int)$u["User_id"];

        // Elak request Pending berganda untuk user yang sama
        $chk = $conn->prepare(
            "SELECT 1 FROM password_reset_request
             WHERE User_id = ? AND Status = 'Pending' LIMIT 1"
        );
        $chk->bind_param("i", $uid);
        $chk->execute();

        if (!$chk->get_result()->fetch_assoc()) {
            $ins = $conn->prepare(
                "INSERT INTO password_reset_request (User_id) VALUES (?)"
            );
            $ins->bind_param("i", $uid);
            $ins->execute();
        }
    }
}

// Jawapan SAMA walaupun username atau contact salah,
// supaya orang luar tak boleh teka username yang wujud
echo json_encode([
    "success" => true,
    "message" => "If the details match, your request has been sent to the library counter."
]);