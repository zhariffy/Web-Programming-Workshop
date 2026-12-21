<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function requireLogin(): void {
    if (empty($_SESSION["user_id"])) {
        http_response_code(401);
        echo json_encode([
            "success" => false,
            "message" => "Unauthorized. Please log in first."
        ]);
        exit;
    }
}

function requireRole(array $allowedRoles): void {
    requireLogin();
    $role = $_SESSION["role"] ?? "";
    if (!in_array($role, $allowedRoles, true)) {
        http_response_code(403);
        echo json_encode([
            "success" => false,
            "message" => "Forbidden. Insufficient permissions."
        ]);
        exit;
    }
}