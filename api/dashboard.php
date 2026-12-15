<?php
// api/dashboard.php
// Returns dashboard data as JSON, scoped by the logged-in user's role.
//
// Needs:
//   includes/db.php   -> creates $conn (mysqli)
//   includes/auth.php -> calls session_start()
//   login.php must set: $_SESSION['user_id'], $_SESSION['name'], $_SESSION['role']
//   role values: student | teacher | librarian | admin
//
// Table/column names below are assumptions - match them to schema.sql.

require __DIR__ . '/../includes/db.php';
require __DIR__ . '/../includes/auth.php';

header('Content-Type: application/json; charset=utf-8');

// Return 401 JSON (not a redirect) so dashboard.js can send the user to login.html
if (!isset($_SESSION['user_id'], $_SESSION['role'])) {
    http_response_code(401);
    exit(json_encode(['error' => 'login required']));
}

$uid   = (int)$_SESSION['user_id'];
$role  = $_SESSION['role'];
$ops   = in_array($role, ['librarian', 'admin'], true);   // sees all records
$admin = $role === 'admin';

$jsRole = [
    'student'   => 'STUDENT',
    'teacher'   => 'TEACHER',
    'librarian' => 'LIBRARIAN',
    'admin'     => 'GPM',
];
$label = [
    'student'   => 'Student',
    'teacher'   => 'Teacher',
    'librarian' => 'Librarian',
    'admin'     => 'Administrator (GPM)',
];

if (!isset($jsRole[$role])) {
    http_response_code(403);
    exit(json_encode(['error' => 'invalid role']));
}

// Run a prepared query. Pass $bindUid only when the SQL has one "?" for user id.
function rows(mysqli $conn, string $sql, ?int $bindUid = null): array
{
    $stmt = $conn->prepare($sql);
    if ($bindUid !== null) {
        $stmt->bind_param('i', $bindUid);
    }
    $stmt->execute();
    return $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
}

// ---- Loans: librarian/admin = all active loans, others = own loans ----
$loans = rows($conn,
    "SELECT u.name AS user, b.title, br.due_date AS due,
            IF(br.returned_at IS NULL, 'Active', 'Returned') AS state
     FROM borrowings br
     JOIN users u ON u.id = br.user_id
     JOIN books b ON b.id = br.book_id
     WHERE " . ($ops ? "br.returned_at IS NULL" : "br.user_id = ?") . "
     ORDER BY br.due_date",
    $ops ? null : $uid
);

// ---- Room bookings: librarian/admin = today's, others = own upcoming ----
$bookings = rows($conn,
    "SELECT u.name AS user, r.name AS room, rb.booking_date AS date,
            CONCAT(TIME_FORMAT(rb.start_time, '%H:%i'), ' - ',
                   TIME_FORMAT(rb.end_time,   '%H:%i')) AS slot,
            rb.status
     FROM room_bookings rb
     JOIN users u ON u.id = rb.user_id
     JOIN rooms r ON r.id = rb.room_id
     WHERE rb.status = 'Active' AND " .
     ($ops
        ? "rb.booking_date = CURDATE()"
        : "rb.user_id = ? AND rb.booking_date >= CURDATE()") . "
     ORDER BY rb.booking_date, rb.start_time",
    $ops ? null : $uid
);

// ---- Fines: librarian/admin = all unpaid, others = own unpaid ----
$fines = rows($conn,
    "SELECT u.name AS user, f.amount, f.status
     FROM fines f
     JOIN users u ON u.id = f.user_id
     WHERE f.status = 'Unpaid'" . ($ops ? "" : " AND f.user_id = ?"),
    $ops ? null : $uid
);

// ---- Chart data (admin only): books issued per day, last 7 days ----
$daily = [];
if ($admin) {
    $counts = [];
    $result = rows($conn,
        "SELECT DATE(borrowed_at) AS d, COUNT(*) AS n
         FROM borrowings
         WHERE borrowed_at >= CURDATE() - INTERVAL 6 DAY
         GROUP BY DATE(borrowed_at)"
    );
    foreach ($result as $r) {
        $counts[$r['d']] = (int)$r['n'];
    }
    for ($i = 6; $i >= 0; $i--) {
        $d = date('Y-m-d', strtotime("-$i day"));
        $daily[] = ['date' => $d, 'count' => $counts[$d] ?? 0];
    }
}

echo json_encode([
    'today'    => date('Y-m-d'),
    'user'     => [
        'name'  => $_SESSION['name'] ?? '',
        'role'  => $jsRole[$role],
        'label' => $label[$role],
    ],
    'loans'    => $loans,
    'bookings' => $bookings,
    'fines'    => $fines,
    'daily'    => $daily,
]);