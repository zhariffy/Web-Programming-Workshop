<?php
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require_once __DIR__ . "/PHPMailer/Exception.php";
require_once __DIR__ . "/PHPMailer/PHPMailer.php";
require_once __DIR__ . "/PHPMailer/SMTP.php";

function sendOtpMail(string $to, string $otp): bool {
    $cfgFile = __DIR__ . "/../config/mail_config.php";
    $cfg = file_exists($cfgFile) ? require $cfgFile : ["driver" => "log"];

    // Mod log: untuk test tanpa SMTP
    if (($cfg["driver"] ?? "log") === "log") {
        $dir = __DIR__ . "/../logs";
        if (!is_dir($dir)) mkdir($dir, 0755, true);
        $line = date("Y-m-d H:i:s") . " | TO: $to | OTP: $otp\n";
        return file_put_contents($dir . "/mail.log", $line, FILE_APPEND) !== false;
    }

    $m = new PHPMailer(true);
    try {
        $m->isSMTP();
        $m->Host       = $cfg["host"];
        $m->Port       = $cfg["port"];
        $m->SMTPAuth   = true;
        $m->Username   = $cfg["username"];
        $m->Password   = $cfg["password"];
        $m->SMTPSecure = $cfg["secure"];

        $m->setFrom($cfg["from"], $cfg["from_name"]);
        $m->addAddress($to);

        $m->Subject = "LibreSchool password reset code";
        $m->Body    = "Your LibreSchool verification code is: $otp\n\n"
                    . "It expires in 10 minutes. If you did not request this, ignore this email.";
        $m->send();
        return true;
    } catch (Exception $e) {
        error_log("Mail error: " . $m->ErrorInfo);   // jangan papar ralat kepada user
        return false;
    }
}