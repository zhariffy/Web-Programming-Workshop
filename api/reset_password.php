<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../config/auth.php";

requireRole(["Librarian", "GPM"]);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Use POST."]);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true) ?? [];
$requestId = (int)($data["request_id"] ?? 0);

// Cari request yang masih Pending
$stmt = $conn->prepare(
    "SELECT r.User_id, u.Name, u.Role
     FROM password_reset_request r
     JOIN `user` u ON u.User_id = r.User_id
     WHERE r.Request_id = ? AND r.Status = 'Pending'"
);
$stmt->bind_param("i", $requestId);
$stmt->execute();
$req = $stmt->get_result()->fetch_assoc();

if (!$req) {
    http_response_code(404);
    echo json_encode(["success" => false, "message" => "Request not found or already done."]);
    exit;
}

// Librarian cuma boleh reset akaun biasa (student/teacher)
$callerRole = strtolower($_SESSION["role"] ?? "");
if ($req["Role"] !== "General User" && $callerRole !== "gpm") {
    http_response_code(403);
    echo json_encode(["success" => false, "message" => "Only GPM can reset staff accounts."]);
    exit;
}

// Password sementara 8 aksara, hash sebelum simpan
$temp = bin2hex(random_bytes(4));
$hash = password_hash($temp, PASSWORD_DEFAULT);

$conn->begin_transaction();
$up = $conn->prepare("UPDATE `user` SET Credentials_hash = ? WHERE User_id = ?");
$up->bind_param("si", $hash, $req["User_id"]);
$up->execute();

$done = $conn->prepare("UPDATE password_reset_request SET Status = 'Done' WHERE Request_id = ?");
$done->bind_param("i", $requestId);
$done->execute();
$conn->commit();

// Password sementara dipapar SEKALI ini sahaja, tak disimpan dalam bentuk asal
echo json_encode([
    "success"       => true,
    "name"          => $req["Name"],
    "temp_password" => $temp
]);