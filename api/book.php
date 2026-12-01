<?php
header("Content-Type: application/json; charset=utf-8");

require_once __DIR__ . "/../config/database.php";

$method = $_SERVER["REQUEST_METHOD"];

if ($method === "GET") {
    $search = trim($_GET["search"] ?? "");
    $category = trim($_GET["category"] ?? "");

    $sql = "SELECT `book_id`, `Tittle`, `Author`, `ISBN`, `Category`, `Rack_location`,
                   `Total_quantity`, `Available_quantity`, `Record_status`
            FROM `Book_catalog`
            WHERE 1=1";
    $params = [];
    $types = "";

    if ($search !== "") {
        $sql .= " AND (`Tittle` LIKE ? OR `Author` LIKE ? OR `ISBN` LIKE ?)";
        $like = "%" . $search . "%";
        $params[] = $like;
        $params[] = $like;
        $params[] = $like;
        $types .= "sss";
    }

    if ($category !== "" && strtolower($category) !== "all") {
        $sql .= " AND `Category` = ?";
        $params[] = $category;
        $types .= "s";
    }

    $sql .= " ORDER BY `book_id` DESC";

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

    echo json_encode([
        "success" => true,
        "books" => $books
    ]);

    $stmt->close();
    $conn->close();
    exit;
}

if ($method === "POST") {
    require_once __DIR__ . "/../middleware/auth.php";
    requireLogin();

    $rawInput = file_get_contents("php://input");
    $data = json_decode($rawInput, true);
    if (!is_array($data)) {
        $data = $_POST;
    }

    $title = trim($data["Tittle"] ?? $data["title"] ?? "");
    $author = trim($data["Author"] ?? $data["author"] ?? "");
    $isbn = trim($data["ISBN"] ?? $data["isbn"] ?? "");
    $category = trim($data["Category"] ?? $data["category"] ?? "");
    $rackLocation = trim($data["Rack_location"] ?? $data["rack_location"] ?? "");
    $totalQty = isset($data["Total_quantity"]) ? (int) $data["Total_quantity"] : (int) ($data["total_quantity"] ?? 0);
    $availQty = isset($data["Available_quantity"]) ? (int) $data["Available_quantity"] : $totalQty;
    $status = trim($data["Record_status"] ?? $data["record_status"] ?? "Active");

    if ($title === "" || $author === "" || $category === "" || $rackLocation === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Title, Author, Category, and Rack location are required."]);
        exit;
    }

    if ($totalQty < 0 || $availQty < 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Quantities cannot be negative."]);
        exit;
    }

    $isbnOrNull = ($isbn === "") ? null : $isbn;

    $stmt = $conn->prepare(
        "INSERT INTO `Book_catalog`
         (`Tittle`, `Author`, `ISBN`, `Category`, `Rack_location`, `Total_quantity`, `Available_quantity`, `Record_status`)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $stmt->bind_param("sssssiis", $title, $author, $isbnOrNull, $category, $rackLocation, $totalQty, $availQty, $status);

    if ($stmt->execute()) {
        http_response_code(201);
        echo json_encode([
            "success" => true,
            "message" => "Book added successfully.",
            "book_id" => $stmt->insert_id
        ]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Failed to add book: " . $stmt->error]);
    }

    $stmt->close();
    $conn->close();
    exit;
}

http_response_code(405);
echo json_encode(["success" => false, "message" => "Method not allowed."]);
$conn->close();