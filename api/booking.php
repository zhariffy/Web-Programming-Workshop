<?php
// api/booking.php
// Handles GET (facilities + reservations) and POST (create / cancel reservation).

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/auth.php';

header('Content-Type: application/json; charset=utf-8');

// Require a logged-in session for all booking API actions
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$userId = isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : 0;
$role   = trim((string) ($_SESSION['role'] ?? 'General User'));
$isStaff = in_array(strtolower($role), ['admin', 'librarian'], true);

if ($userId <= 0) {
    http_response_code(401);
    echo json_encode([
        'success' => false,
        'error'   => 'login required',
        'message' => 'Please log in first.',
    ]);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $facilities = [];
    $facSql = 'SELECT Facility_id, Name, Type, Available_status, Approved_slot_configuration
               FROM facilities
               ORDER BY Name ASC';
    $facResult = $conn->query($facSql);
    if ($facResult) {
        while ($row = $facResult->fetch_assoc()) {
            $facilities[] = $row;
        }
    }

    $reservations = [];
    if ($isStaff) {
        $resSql = 'SELECT r.Booking_id, r.User_id, u.Name AS User_name,
                          r.Facility_id, f.Name AS Facility_name,
                          r.Start_time, r.End_time, r.Booking_status
                   FROM facility_reservation r
                   JOIN facilities f ON r.Facility_id = f.Facility_id
                   JOIN `user` u ON r.User_id = u.User_id
                   ORDER BY r.Start_time DESC';
        $stmt = $conn->prepare($resSql);
    } else {
        $resSql = 'SELECT r.Booking_id, r.User_id, u.Name AS User_name,
                          r.Facility_id, f.Name AS Facility_name,
                          r.Start_time, r.End_time, r.Booking_status
                   FROM facility_reservation r
                   JOIN facilities f ON r.Facility_id = f.Facility_id
                   JOIN `user` u ON r.User_id = u.User_id
                   WHERE r.User_id = ?
                   ORDER BY r.Start_time DESC';
        $stmt = $conn->prepare($resSql);
        $stmt->bind_param('i', $userId);
    }

    if ($stmt && $stmt->execute()) {
        $res = $stmt->get_result();
        while ($row = $res->fetch_assoc()) {
            $reservations[] = $row;
        }
    }

    echo json_encode([
        'success'      => true,
        'facilities'   => $facilities,
        'reservations' => $reservations,
    ]);
    exit;
}

if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $input = json_decode($raw, true);
    if (!is_array($input)) {
        $input = $_POST;
    }

    $action = strtolower(trim((string) ($input['action'] ?? 'create')));

    if ($action === 'cancel') {
        $bookingId = (int) ($input['booking_id'] ?? 0);
        if ($bookingId <= 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid booking_id.']);
            exit;
        }

        if ($isStaff) {
            $stmt = $conn->prepare(
                "UPDATE facility_reservation
                 SET Booking_status = 'Cancelled'
                 WHERE Booking_id = ?"
            );
            $stmt->bind_param('i', $bookingId);
        } else {
            $stmt = $conn->prepare(
                "UPDATE facility_reservation
                 SET Booking_status = 'Cancelled'
                 WHERE Booking_id = ? AND User_id = ?"
            );
            $stmt->bind_param('ii', $bookingId, $userId);
        }

        $stmt->execute();
        if ($stmt->affected_rows === 0) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Reservation not found or not permitted.']);
            exit;
        }

        echo json_encode(['success' => true, 'message' => 'Reservation cancelled.']);
        exit;
    }

    $facilityId = (int) ($input['facility_id'] ?? 0);
    $startTime  = trim((string) ($input['start_time'] ?? ''));
    $endTime    = trim((string) ($input['end_time'] ?? ''));

    if ($facilityId <= 0 || $startTime === '' || $endTime === '') {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'facility_id, start_time, and end_time are required.',
        ]);
        exit;
    }

    if (strtotime($endTime) === false || strtotime($startTime) === false || strtotime($endTime) <= strtotime($startTime)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'End time must be after start time.']);
        exit;
    }

    $conn->begin_transaction();

    try {
        // Lock overlapping active bookings for this facility to avoid race conditions
        $overlapSql = "SELECT Booking_id
                       FROM facility_reservation
                       WHERE Facility_id = ?
                         AND Booking_status = 'Active'
                         AND Start_time < ?
                         AND End_time > ?
                       LIMIT 1
                       FOR UPDATE";
        $overlap = $conn->prepare($overlapSql);
        $overlap->bind_param('iss', $facilityId, $endTime, $startTime);
        $overlap->execute();
        $overlap->store_result();

        if ($overlap->num_rows > 0) {
            $conn->rollback();
            http_response_code(409);
            echo json_encode(['success' => false, 'message' => 'Selected time slot is already booked.']);
            exit;
        }

        $insertSql = "INSERT INTO facility_reservation
                        (User_id, Facility_id, Start_time, End_time, Booking_status)
                      VALUES (?, ?, ?, ?, 'Active')";
        $stmt = $conn->prepare($insertSql);
        $stmt->bind_param('iiss', $userId, $facilityId, $startTime, $endTime);
        $stmt->execute();

        $bookingId = (int) $conn->insert_id;
        $conn->commit();

        http_response_code(201);
        echo json_encode([
            'success'    => true,
            'booking_id' => $bookingId,
            'message'    => 'Facility reservation created.',
        ]);
    } catch (Throwable $e) {
        $conn->rollback();
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to create reservation.']);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
