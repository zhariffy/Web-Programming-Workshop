<?php
$host = "localhost";
$username = "root";
$password = ""; // Default XAMPP MySQL password is empty
$dbname = "libreschool: library digital learning system";

$conn = new mysqli($host, $username, $password, $dbname);

if ($conn->connect_error) {
    http_response_code(500);
    die(json_encode([
        "success" => false,
        "message" => "Database connection failed: " . $conn->connect_error
    ]));
}

$conn->set_charset("utf8mb4");