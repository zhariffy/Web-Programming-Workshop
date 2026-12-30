<?php

header("Content-Type: application/json; charset=utf-8");

// Only allow POST requests
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Method not allowed. Use POST."
    ]);

    exit;
}

try {

    // Database connection
    require_once __DIR__ . "/../config/database.php";

    // Receive JSON or form data
    $rawInput = file_get_contents("php://input");
    $data = json_decode($rawInput, true);

    if (!is_array($data)) {
        $data = $_POST;
    }

    // Get user input
    $name = trim($data["name"] ?? "");
    $password = $data["password"] ?? "";
    $contact = trim($data["user_email"] ?? "");
    $userType = trim($data["user_type"] ?? "");

    // Assign role automatically
    $role = "General User";

    // Validate name
    if ($name === "" || strlen($name) > 100) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Please enter a valid full name."
        ]);

        exit;
    }

    // Only Student and Teacher can register
    if (!in_array($userType, ["Student", "Teacher"], true)) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Invalid user type."
        ]);

        exit;
    }

    // Validate password
    if (!is_string($password) || strlen($password) < 8) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Password must have at least 8 characters."
        ]);

        exit;
    }

    // Validate contact
    if (strlen($contact) > 100) {
        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Email is too long."
        ]);

        exit;
    }

    // Check duplicate name
    $checkStmt = $conn->prepare(
        "SELECT `User_id` FROM `user`
         WHERE `Name` = ? LIMIT 1"
    );

    $checkStmt->bind_param("s", $name);
    $checkStmt->execute();
    $checkStmt->store_result();

    if ($checkStmt->num_rows > 0) {

        $checkStmt->close();

        http_response_code(409);

        echo json_encode([
            "success" => false,
            "message" => "A user with that name already exists."
        ]);

        exit;
    }

    $checkStmt->close();

    // Hash password
    $hashedPassword = password_hash(
        $password,
        PASSWORD_DEFAULT
    );

    // Contact is optional
    $contactOrNull = ($contact === "") ? null : $contact;

    // Insert new user
    $insertStmt = $conn->prepare(
        "INSERT INTO `user`
        (`Name`, `User_type`, `Role`,
         `Credentials_hash`, `user_email`, `Account_Status`)
        VALUES (?, ?, ?, ?, ?, 'Active')"
    );

    $insertStmt->bind_param(
        "sssss",
        $name,
        $userType,
        $role,
        $hashedPassword,
        $contactOrNull
    );

    $insertStmt->execute();

    // Registration successful
    http_response_code(201);

    echo json_encode([
        "success" => true,
        "message" => "User registered successfully.",
        "user_id" => $insertStmt->insert_id,
        "role" => $role
    ]);

    $insertStmt->close();
    $conn->close();

} catch (Throwable $error) {

    error_log($error->getMessage());

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "An error occurred during registration."
    ]);
}