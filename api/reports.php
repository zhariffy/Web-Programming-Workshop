<?php
// api/reports.php
// Returns aggregated summary metrics and recent rows for reports.html.

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/auth.php';

header('Content-Type: application/json; charset=utf-8');

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

if (empty($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'error'   => 'login required',
        'message' => 'Please log in first.',
    ]);
    exit;
}

if (function_exists('requireRole')) {
    // Pass normalized roles; if your auth.php is case-sensitive, keep exact DB casing
    requireRole(['Admin', 'Librarian']);
} else {
    $role = strtolower(trim((string) ($_SESSION['role'] ?? '')));
    if (!in_array($role, ['admin', 'librarian'], true)) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'forbidden']);
        exit;
    }
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

function scalarInt(mysqli $conn, string $sql): int
{
    $res = $conn->query($sql);
    if (!$res) {
        return 0;
    }
    $row = $res->fetch_row();
    return $row ? (int) $row[0] : 0;
}

function scalarFloat(mysqli $conn, string $sql): float
{
    $res = $conn->query($sql);
    if (!$res) {
        return 0.0;
    }
    $row = $res->fetch_row();
    return $row ? (float) $row[0] : 0.0;
}

$summary = [
    'total_users'        => scalarInt($conn, 'SELECT COUNT(*) FROM `user`'),
    'total_titles'       => scalarInt($conn, 'SELECT COUNT(*) FROM book_catalog'),
    'total_copies'       => scalarInt($conn, 'SELECT COALESCE(SUM(Total_quantity), 0) FROM book_catalog'),
    'available_copies'   => scalarInt($conn, 'SELECT COALESCE(SUM(Available_quantity), 0) FROM book_catalog'),
    'active_loans'       => scalarInt($conn, "SELECT COUNT(*) FROM loan_transaction WHERE Status = 'Active'"),
    'overdue_loans'      => scalarInt($conn, "SELECT COUNT(*) FROM loan_transaction WHERE Status = 'Active' AND Due_date < CURDATE()"),
    'active_bookings'    => scalarInt($conn, "SELECT COUNT(*) FROM facility_reservation WHERE Booking_status = 'Active'"),
    'unpaid_fines_total' => round(scalarFloat($conn, "SELECT COALESCE(SUM(Amount), 0) FROM fine_payment WHERE Payment_status = 'Unpaid'"), 2),
    'paid_fines_total'   => round(scalarFloat($conn, "SELECT COALESCE(SUM(Amount), 0) FROM fine_payment WHERE Payment_status = 'Paid'"), 2),
];

$topBooks = [];
$resTop = $conn->query(
    'SELECT b.Book_id, b.Tittle, b.Author, COUNT(l.Loan_id) AS borrow_count
     FROM book_catalog b
     LEFT JOIN loan_transaction l ON l.Book_id = b.Book_id
     GROUP BY b.Book_id, b.Tittle, b.Author
     ORDER BY borrow_count DESC, b.Tittle ASC
     LIMIT 10'
);
if ($resTop) {
    while ($row = $resTop->fetch_assoc()) {
        $topBooks[] = $row;
    }
}

$dailyLoans = [];
$resDaily = $conn->query(
    'SELECT Checkout_date AS day, COUNT(*) AS loans
     FROM loan_transaction
     WHERE Checkout_date >= CURDATE() - INTERVAL 6 DAY
     GROUP BY Checkout_date
     ORDER BY Checkout_date ASC'
);
if ($resDaily) {
    while ($row = $resDaily->fetch_assoc()) {
        $dailyLoans[] = $row;
    }
}

echo json_encode([
    'success'     => true,
    'generated_at'=> date('Y-m-d H:i:s'),
    'summary'     => $summary,
    'top_books'   => $topBooks,
    'daily_loans' => $dailyLoans,
]);
