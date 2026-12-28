<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../config/auth.php";

requireRole(["Librarian", "GPM"]);   // student/teacher akan kena 403

$result = $conn->query(
    "SELECT r.Request_id, r.Requested_at, u.Name, u.User_type, u.Contact
     FROM password_reset_request r
     JOIN `user` u ON u.User_id = r.User_id
     WHERE r.Status = 'Pending'
     ORDER BY r.Requested_at"
);

echo json_encode([
    "success"  => true,
    "requests" => $result->fetch_all(MYSQLI_ASSOC)
]);