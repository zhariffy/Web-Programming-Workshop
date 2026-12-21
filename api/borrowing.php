<?php
// api/borrowing.php
// Handles GET (loans + fines) and POST (borrow, renew, return, pay_fine).

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../config/auth.php';

header('Content-Type: application/json; charset=utf-8');

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$userId  = isset($_SESSION['user_id']) ? (int) $_SESSION['user_id'] : 0;
$role    = trim((string) ($_SESSION['role'] ?? 'General User'));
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
    $baseSql = 'SELECT l.Loan_id, l.User_id, u.Name AS User_name,
                       l.Book_id, b.Tittle, b.Author,
                       l.Checkout_date, l.Due_date, l.Return_date,
                       l.Renewal_count, l.Status,
                       f.Fine_id,
                       COALESCE(f.Overdue_days, 0) AS Overdue_days,
                       COALESCE(f.Amount, 0.00) AS Fine_amount,
                       COALESCE(f.Payment_status, "None") AS Payment_status
                FROM loan_transaction l
                JOIN book_catalog b ON l.Book_id = b.Book_id
                JOIN `user` u ON l.User_id = u.User_id
                LEFT JOIN fine_payment f ON f.Loan_id = l.Loan_id';

    if ($isStaff) {
        $stmt = $conn->prepare($baseSql . ' ORDER BY l.Loan_id DESC');
    } else {
        $stmt = $conn->prepare($baseSql . ' WHERE l.User_id = ? ORDER BY l.Loan_id DESC');
        $stmt->bind_param('i', $userId);
    }

    $loans = [];
    if ($stmt && $stmt->execute()) {
        $res = $stmt->get_result();
        while ($row = $res->fetch_assoc()) {
            $loans[] = $row;
        }
    }

    echo json_encode([
        'success' => true,
        'loans'   => $loans,
    ]);
    exit;
}

if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $input = json_decode($raw, true);
    if (!is_array($input)) {
        $input = $_POST;
    }

    $action = strtolower(trim((string) ($input['action'] ?? 'borrow')));
    $conn->begin_transaction();

    try {
        if ($action === 'borrow') {
            $bookId = (int) ($input['book_id'] ?? 0);
            $days   = max(1, min(30, (int) ($input['days'] ?? 14)));

            if ($bookId <= 0) {
                throw new InvalidArgumentException('Valid book_id is required.');
            }

            // Prevent duplicate active loan for the same book & user
            $dup = $conn->prepare(
                "SELECT Loan_id FROM loan_transaction
                 WHERE User_id = ? AND Book_id = ? AND Status = 'Active'
                 LIMIT 1 FOR UPDATE"
            );
            $dup->bind_param('ii', $userId, $bookId);
            $dup->execute();
            $dup->store_result();
            if ($dup->num_rows > 0) {
                throw new RuntimeException('You already have an active loan for this book.');
            }

            $dec = $conn->prepare(
                "UPDATE book_catalog
                 SET Available_quantity = Available_quantity - 1
                 WHERE Book_id = ? AND Available_quantity > 0 AND Record_status = 'Active'"
            );
            $dec->bind_param('i', $bookId);
            $dec->execute();
            if ($dec->affected_rows === 0) {
                throw new RuntimeException('Book is currently unavailable.');
            }

            $checkout = date('Y-m-d');
            $due      = date('Y-m-d', strtotime("+{$days} days"));

            $ins = $conn->prepare(
                "INSERT INTO loan_transaction
                 (User_id, Book_id, Checkout_date, Due_date, Renewal_count, Status)
                 VALUES (?, ?, ?, ?, 0, 'Active')"
            );
            $ins->bind_param('iiss', $userId, $bookId, $checkout, $due);
            $ins->execute();

            $loanId = (int) $conn->insert_id;
            $conn->commit();

            http_response_code(201);
            echo json_encode([
                'success'  => true,
                'loan_id'  => $loanId,
                'due_date' => $due,
                'message'  => 'Book borrowed successfully.',
            ]);
            exit;
        }

        if ($action === 'renew') {
            $loanId = (int) ($input['loan_id'] ?? 0);
            $maxRenewals = 2;

            if ($loanId <= 0) {
                throw new InvalidArgumentException('Valid loan_id is required.');
            }

            $sql = 'SELECT Loan_id, User_id, Due_date, Renewal_count, Status
                    FROM loan_transaction
                    WHERE Loan_id = ?' . ($isStaff ? '' : ' AND User_id = ?') . '
                    FOR UPDATE';
            $sel = $conn->prepare($sql);
            if ($isStaff) {
                $sel->bind_param('i', $loanId);
            } else {
                $sel->bind_param('ii', $loanId, $userId);
            }
            $sel->execute();
            $loan = $sel->get_result()->fetch_assoc();

            if (!$loan || $loan['Status'] !== 'Active') {
                throw new RuntimeException('Active loan not found.');
            }
            if ((int) $loan['Renewal_count'] >= $maxRenewals) {
                throw new RuntimeException('Renewal limit reached.');
            }

            $newDue = date('Y-m-d', strtotime($loan['Due_date'] . ' +7 days'));
            $upd = $conn->prepare(
                'UPDATE loan_transaction
                 SET Due_date = ?, Renewal_count = Renewal_count + 1
                 WHERE Loan_id = ?'
            );
            $upd->bind_param('si', $newDue, $loanId);
            $upd->execute();

            $conn->commit();
            echo json_encode([
                'success'  => true,
                'due_date' => $newDue,
                'message'  => 'Loan renewed by 7 days.',
            ]);
            exit;
        }

        if ($action === 'return') {
            $loanId = (int) ($input['loan_id'] ?? 0);
            if ($loanId <= 0) {
                throw new InvalidArgumentException('Valid loan_id is required.');
            }

            $sql = 'SELECT Book_id, Due_date, Status
                    FROM loan_transaction
                    WHERE Loan_id = ?' . ($isStaff ? '' : ' AND User_id = ?') . '
                    FOR UPDATE';
            $sel = $conn->prepare($sql);
            if ($isStaff) {
                $sel->bind_param('i', $loanId);
            } else {
                $sel->bind_param('ii', $loanId, $userId);
            }
            $sel->execute();
            $loan = $sel->get_result()->fetch_assoc();

            if (!$loan || $loan['Status'] === 'Returned') {
                throw new RuntimeException('Invalid or already returned loan.');
            }

            $today = date('Y-m-d');
            $upd = $conn->prepare(
                "UPDATE loan_transaction
                 SET Return_date = ?, Status = 'Returned'
                 WHERE Loan_id = ?"
            );
            $upd->bind_param('si', $today, $loanId);
            $upd->execute();

            $inc = $conn->prepare(
                'UPDATE book_catalog
                 SET Available_quantity = Available_quantity + 1
                 WHERE Book_id = ?'
            );
            $inc->bind_param('i', $loan['Book_id']);
            $inc->execute();

            $overdueDays = max(0, (int) floor((strtotime($today) - strtotime($loan['Due_date'])) / 86400));
            if ($overdueDays > 0) {
                $amount = number_format($overdueDays * 0.50, 2, '.', '');
                $fine = $conn->prepare(
                    "INSERT INTO fine_payment (Loan_id, Overdue_days, Amount, Payment_status)
                     VALUES (?, ?, ?, 'Unpaid')
                     ON DUPLICATE KEY UPDATE
                       Overdue_days = VALUES(Overdue_days),
                       Amount = VALUES(Amount)"
                );
                $fine->bind_param('iis', $loanId, $overdueDays, $amount);
                $fine->execute();
            }

            $conn->commit();
            echo json_encode([
                'success'      => true,
                'overdue_days' => $overdueDays,
                'message'      => $overdueDays > 0 ? "Returned with {$overdueDays} overdue day(s)." : 'Book returned.',
            ]);
            exit;
        }

        if ($action === 'pay_fine') {
            $loanId = (int) ($input['loan_id'] ?? 0);
            if ($loanId <= 0) {
                throw new InvalidArgumentException('Valid loan_id is required.');
            }

            $sql = 'SELECT f.Fine_id
                    FROM fine_payment f
                    JOIN loan_transaction l ON f.Loan_id = l.Loan_id
                    WHERE f.Loan_id = ? AND f.Payment_status = "Unpaid"'
                    . ($isStaff ? '' : ' AND l.User_id = ?') . '
                    FOR UPDATE';
            $stmt = $conn->prepare($sql);
            if ($isStaff) {
                $stmt->bind_param('i', $loanId);
            } else {
                $stmt->bind_param('ii', $loanId, $userId);
            }
            $stmt->execute();
            $fineRow = $stmt->get_result()->fetch_assoc();
            if (!$fineRow) {
                throw new RuntimeException('No unpaid fine found for this loan.');
            }

            $paidAt = date('Y-m-d H:i:s');
            $upd = $conn->prepare(
                "UPDATE fine_payment
                 SET Payment_status = 'Paid', Paid_at = ?
                 WHERE Fine_id = ?"
            );
            $upd->bind_param('si', $paidAt, $fineRow['Fine_id']);
            $upd->execute();

            $conn->commit();
            echo json_encode(['success' => true, 'message' => 'Fine marked as paid.']);
            exit;
        }

        throw new InvalidArgumentException('Unsupported action.');
    } catch (InvalidArgumentException $e) {
        $conn->rollback();
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    } catch (Throwable $e) {
        $conn->rollback();
        http_response_code(409);
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
