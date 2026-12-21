<?php
header("Content-Type: application/json; charset=utf-8");

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../config/auth.php";

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$method = strtoupper($_SERVER["REQUEST_METHOD"] ?? "GET");

$rawInput = file_get_contents("php://input");
$jsonBody = json_decode($rawInput, true);
$inputData = is_array($jsonBody) ? $jsonBody : $_POST;

if ($method === "POST" && strtoupper((string) ($inputData["_method"] ?? $_GET["_method"] ?? "")) === "PUT") {
    $method = "PUT";
}

function requireStaffRole(): string {
    if (empty($_SESSION["user_id"])) {
        http_response_code(401);
        echo json_encode(["success" => false, "message" => "Please log in first."]);
        exit;
    }

    $role = strtolower(trim((string) ($_SESSION["role"] ?? "")));
    $allowedRoles = ["admin", "librarian", "gpm"];
    if (!in_array($role, $allowedRoles, true)) {
        http_response_code(403);
        echo json_encode([
            "success" => false,
            "message" => "Only Admin, GPM, and Librarian accounts can manage books.",
        ]);
        exit;
    }

    return $role;
}

if ($method === "GET") {
    $search = trim($_GET["search"] ?? "");
    $category = trim($_GET["category"] ?? "");
    $availability = strtolower(trim($_GET["availability"] ?? "all"));

    $sql = "SELECT `Book_id`, `Tittle`, `Author`, `ISBN`, `Category`, `Rack_location`,
                   `Total_quantity`, `Available_quantity`, `Record_status`
            FROM `book_catalog`
            WHERE 1=1";
    $params = [];
    $types = "";

    if ($search !== "") {
        $sql .= " AND (`Tittle` LIKE ? OR `Author` LIKE ? OR `ISBN` LIKE ? OR CAST(`Book_id` AS CHAR) LIKE ?)";
        $like = "%" . $search . "%";
        $params[] = $like;
        $params[] = $like;
        $params[] = $like;
        $params[] = $like;
        $types .= "ssss";
    }

    if ($category !== "" && strtolower($category) !== "all") {
        $sql .= " AND `Category` = ?";
        $params[] = $category;
        $types .= "s";
    }

    if ($availability === "available") {
        $sql .= " AND `Available_quantity` > 0 AND `Record_status` = 'Active'";
    } elseif ($availability === "unavailable") {
        $sql .= " AND (`Available_quantity` <= 0 OR `Record_status` <> 'Active')";
    }

    $sql .= " ORDER BY `Book_id` DESC";

    $stmt = $conn->prepare($sql);
    if ($types !== "") {
        $stmt->bind_param($types, ...$params);
    }
    $stmt->execute();
    $result = $stmt->get_result();

    $books = [];
    while ($row = $result->fetch_assoc()) {
        $books[] = $row;
    }

    $role = strtolower(trim((string) ($_SESSION["role"] ?? "")));
    $canManageBooks = in_array($role, ["admin", "librarian", "gpm"], true);

    echo json_encode([
        "success" => true,
        "books" => $books,
        "can_add_book" => $canManageBooks,
        "can_edit_book" => $canManageBooks,
        "user" => [
            "name" => $_SESSION["name"] ?? "Guest",
            "role" => $_SESSION["role"] ?? "Guest",
        ],
    ]);

    $stmt->close();
    $conn->close();
    exit;
}

if ($method === "POST") {
    requireStaffRole();

    $title = trim((string) ($inputData["Tittle"] ?? $inputData["title"] ?? ""));
    $author = trim((string) ($inputData["Author"] ?? $inputData["author"] ?? ""));
    $isbn = trim((string) ($inputData["ISBN"] ?? $inputData["isbn"] ?? ""));
    $category = trim((string) ($inputData["Category"] ?? $inputData["category"] ?? ""));
    $rackLocation = trim((string) ($inputData["Rack_location"] ?? $inputData["rack_location"] ?? ""));
    $totalQty = isset($inputData["Total_quantity"]) ? (int) $inputData["Total_quantity"] : (int) ($inputData["total_quantity"] ?? 0);
    $availQty = isset($inputData["Available_quantity"]) ? (int) $inputData["Available_quantity"] : $totalQty;
    $status = trim((string) ($inputData["Record_status"] ?? $inputData["record_status"] ?? "Active"));

    if ($title === "" || $author === "" || $category === "" || $rackLocation === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Title, Author, Category, and Rack location are required."]);
        exit;
    }

    if ($totalQty < 0 || $availQty < 0 || $availQty > $totalQty) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Check quantities (0 <= available <= total)."]);
        exit;
    }

    $isbnOrNull = ($isbn === "") ? null : $isbn;

    $stmt = $conn->prepare(
        "INSERT INTO `book_catalog`
         (`Tittle`, `Author`, `ISBN`, `Category`, `Rack_location`, `Total_quantity`, `Available_quantity`, `Record_status`)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $stmt->bind_param("sssssiis", $title, $author, $isbnOrNull, $category, $rackLocation, $totalQty, $availQty, $status);

    if ($stmt->execute()) {
        http_response_code(201);
        echo json_encode([
            "success" => true,
            "message" => "Book added successfully.",
            "Book_id" => $stmt->insert_id,
        ]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Failed to add book: " . $stmt->error]);
    }

    $stmt->close();
    $conn->close();
    exit;
}

if ($method === "PUT") {
    requireStaffRole();

    $bookId = (int) ($inputData["Book_id"] ?? $inputData["book_id"] ?? $_GET["book_id"] ?? 0);
    $title = trim((string) ($inputData["Tittle"] ?? $inputData["title"] ?? ""));
    $author = trim((string) ($inputData["Author"] ?? $inputData["author"] ?? ""));
    $isbn = trim((string) ($inputData["ISBN"] ?? $inputData["isbn"] ?? ""));
    $category = trim((string) ($inputData["Category"] ?? $inputData["category"] ?? ""));
    $rackLocation = trim((string) ($inputData["Rack_location"] ?? $inputData["rack_location"] ?? ""));
    $totalQty = isset($inputData["Total_quantity"]) ? (int) $inputData["Total_quantity"] : (int) ($inputData["total_quantity"] ?? -1);
    $availQty = isset($inputData["Available_quantity"]) ? (int) $inputData["Available_quantity"] : (int) ($inputData["available_quantity"] ?? -1);
    $status = trim((string) ($inputData["Record_status"] ?? $inputData["record_status"] ?? "Active"));

    if ($bookId <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Valid Book_id is required."]);
        exit;
    }

    if ($title === "" || $author === "" || $category === "" || $rackLocation === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Title, Author, Category, and Rack location are required."]);
        exit;
    }

    if ($totalQty < 0 || $availQty < 0 || $availQty > $totalQty) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Check quantities (0 <= available <= total)."]);
        exit;
    }

    $allowedStatuses = ["Active", "Reference", "Archived"];
    if (!in_array($status, $allowedStatuses, true)) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Invalid Record_status."]);
        exit;
    }

    $check = $conn->prepare("SELECT `Book_id` FROM `book_catalog` WHERE `Book_id` = ? LIMIT 1");
    $check->bind_param("i", $bookId);
    $check->execute();
    if (!$check->get_result()->fetch_assoc()) {
        http_response_code(404);
        echo json_encode(["success" => false, "message" => "Book not found."]);
        $check->close();
        exit;
    }
    $check->close();

    $isbnOrNull = ($isbn === "") ? null : $isbn;

    $stmt = $conn->prepare(
        "UPDATE `book_catalog`
         SET `Tittle` = ?,
             `Author` = ?,
             `ISBN` = ?,
             `Category` = ?,
             `Rack_location` = ?,
             `Total_quantity` = ?,
             `Available_quantity` = ?,
             `Record_status` = ?
         WHERE `Book_id` = ?"
    );
    $stmt->bind_param("sssssiisi", $title, $author, $isbnOrNull, $category, $rackLocation, $totalQty, $availQty, $status, $bookId);

    if ($stmt->execute()) {
        echo json_encode([
            "success" => true,
            "message" => "Book updated successfully.",
            "Book_id" => $bookId,
        ]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Failed to update book: " . $stmt->error]);
    }

    $stmt->close();
    $conn->close();
    exit;
}

http_response_code(405);
echo json_encode(["success" => false, "message" => "Method not allowed."]);
$conn->close();
