


// new code

<?php
header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed. Use POST."]);
    exit;
}

require_once __DIR__ . "/../config/database.php";

// Support both JSON body and form POST data
$rawInput = file_get_contents("php://input");
$data = json_decode($rawInput, true);
if (!is_array($data)) {
    $data = $_POST;
}

$name = trim($data["name"] ?? $data["Name"] ?? "");
$password = $data["password"] ?? "";
$contact = trim($data["contact"] ?? $data["Contact"] ?? "");
$userType = trim($data["user_type"] ?? $data["User_type"] ?? "Student");
$role = trim($data["role"] ?? $data["Role"] ?? "Librarian");

if ($name === "" || $password === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Name and password are required."]);
    exit;
}

// Check if a user with the same Name already exists
$checkStmt = $conn->prepare("SELECT `user_id` FROM `user` WHERE `Name` = ? LIMIT 1");
$checkStmt->bind_param("s", $name);
$checkStmt->execute();
$checkStmt->store_result();

if ($checkStmt->num_rows > 0) {
    $checkStmt->close();
    http_response_code(409);
    echo json_encode(["success" => false, "message" => "A user with that name already exists."]);
    exit;
}
$checkStmt->close();

$hashedPassword = password_hash($password, PASSWORD_DEFAULT);
$contactOrNull = ($contact === "") ? null : $contact;

$insertStmt = $conn->prepare(
    "INSERT INTO `user` (`Name`, `User_type`, `Role`, `Credentials_hash`, `Contact`, `Account_Status`)
     VALUES (?, ?, ?, ?, ?, 'Active')"
);
$insertStmt->bind_param("sssss", $name, $userType, $role, $hashedPassword, $contactOrNull);

if ($insertStmt->execute()) {
    http_response_code(201);
    echo json_encode([
        "success" => true,
        "message" => "User registered successfully.",
        "user_id" => $insertStmt->insert_id
    ]);
} else {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Failed to register user: " . $insertStmt->error
    ]);
}

$insertStmt->close();
$conn->close();