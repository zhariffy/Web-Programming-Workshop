<?php
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed. Use POST."]);
    exit;
}

require_once __DIR__ . "/../config/database.php";

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

$rawInput = file_get_contents("php://input");
$data = json_decode($rawInput, true);
if (!is_array($data)) {
    $data = $_POST;
}

$name = trim($data["name"] ?? $data["Name"] ?? "");
$password = $data["password"] ?? "";

if ($name === "" || $password === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Name and password are required."]);
    exit;
}

$stmt = $conn->prepare("SELECT `User_id`, `Name`, `User_type`, `Role`, `Credentials_hash`, `Account_Status` FROM `user` WHERE `Name` = ? LIMIT 1");
$stmt->bind_param("s", $name);
$stmt->execute();
$result = $stmt->get_result();
$user = $result->fetch_assoc();

if (!$user || !password_verify($password, $user["Credentials_hash"])) {
    http_response_code(401);
    echo json_encode(["success" => false, "message" => "Invalid username or password."]);
    exit;
}


if ($user["Account_Status"] !== "Active") {
    http_response_code(403);
    echo json_encode(["success" => false, "message" => "Account is not active."]);
    exit;
}

session_regenerate_id(true);
$_SESSION["user_id"] = (int) $user["User_id"];
$_SESSION["name"] = $user["Name"];
$_SESSION["user_type"] = $user["User_type"];
$_SESSION["role"] = $user["Role"];

echo json_encode([
    "success" => true,
    "message" => "Login successful.",
    "user" => [
        "user_id"   => (int)$user["User_id"],
        "name"      => $user["Name"],
        "user_type" => $user["User_type"],
        "role"      => $user["Role"],
    ]
]);

$conn->close();