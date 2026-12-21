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
}<?php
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

    $role = trim((string)($_SESSION['role'] ?? $_SESSION['Role'] ?? ''));
    $normalizedAllowed = array_map('strtolower', $allowedRoles);

    if ($role === '' || !in_array(strtolower($role), $normalizedAllowed, true)) {
        http_response_code(403);
        echo json_encode(['error' => 'invalid role']);
        exit;
    }
}


