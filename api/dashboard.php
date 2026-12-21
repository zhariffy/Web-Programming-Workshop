<?php
// api/dashboard.php - data dashboard dalam JSON, ikut user yang login
require __DIR__ . '/../config/database.php';
require __DIR__ . '/../config/auth.php';   // start session

header('Content-Type: application/json; charset=utf-8');
requireLogin();                            // belum login = 401

$uid  = (int)$_SESSION['user_id'];
$type = $_SESSION['user_type'] ?? '';      // Student / Teacher
$dbRole = strtolower($_SESSION['role'] ?? '');

if ($dbRole === 'librarian') {
    $role = 'LIBRARIAN'; $label = 'Librarian';
} elseif (in_array($dbRole, ['admin', 'administrator', 'gpm'], true)) {
    $role = 'GPM'; $label = 'Administrator (GPM)';
} else {                                   // General User
    $role  = $type === 'Teacher' ? 'TEACHER' : 'STUDENT';
    $label = $type === 'Teacher' ? 'Teacher' : 'Student';
}
$ops = $role === 'LIBRARIAN' || $role === 'GPM';   // nampak semua rekod

// $ops = tiada "?", user biasa = satu "?" untuk user id
function rows(mysqli $conn, string $sql, ?int $uid = null): array {
    $stmt = $conn->prepare($sql);
    if ($uid !== null) $stmt->bind_param('i', $uid);
    $stmt->execute();
    return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
}
$own = $ops ? null : $uid;

$loans = rows($conn,
    "SELECT u.Name AS user, b.Tittle AS title, l.Due_date AS due,
            IF(l.Return_date IS NULL, 'Active', 'Returned') AS state
     FROM loan_transaction l
     JOIN `user` u ON u.User_id = l.User_id
     JOIN book_catalog b ON b.Book_id = l.Book_id
     WHERE " . ($ops ? "l.Return_date IS NULL" : "l.User_id = ?") . "
     ORDER BY l.Due_date", $own);

$bookings = rows($conn,
    "SELECT u.Name AS user, f.Name AS room, DATE(r.Start_time) AS date,
            CONCAT(TIME_FORMAT(r.Start_time, '%H:%i'), ' - ',
                   TIME_FORMAT(r.End_time, '%H:%i')) AS slot,
            r.Booking_status AS status
     FROM facility_reservation r
     JOIN `user` u ON u.User_id = r.User_id
     JOIN facilities f ON f.Facility_id = r.Facility_id
     WHERE r.Booking_status = 'Active' AND " .
     ($ops ? "DATE(r.Start_time) = CURDATE()"
           : "r.User_id = ? AND DATE(r.Start_time) >= CURDATE()") . "
     ORDER BY r.Start_time", $own);

$fines = rows($conn,
    "SELECT u.Name AS user, p.Amount AS amount, p.Payment_status AS status
     FROM fine_payment p    
     JOIN loan_transaction l ON l.Loan_id = p.Loan_id
     JOIN `user` u ON u.User_id = l.User_id
     WHERE p.Payment_status = 'Unpaid'" . ($ops ? "" : " AND l.User_id = ?"), $own);

$daily = [];
if ($role === 'GPM') {
    $counts = array_column(rows($conn,
        "SELECT Checkout_date AS d, COUNT(*) AS n FROM loan_transaction
         WHERE Checkout_date >= CURDATE() - INTERVAL 6 DAY
         GROUP BY Checkout_date"), 'n', 'd');
    for ($i = 6; $i >= 0; $i--) {
        $d = date('Y-m-d', strtotime("-$i day"));
        $daily[] = ['date' => $d, 'count' => (int)($counts[$d] ?? 0)];
    }
}

echo json_encode([
    'today'    => date('Y-m-d'),
    'user'     => ['name' => $_SESSION['name'] ?? '', 'role' => $role, 'label' => $label],
    'loans'    => $loans,
    'bookings' => $bookings,
    'fines'    => $fines,
    'daily'    => $daily,
]);