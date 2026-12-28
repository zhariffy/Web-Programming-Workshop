<?php
session_start();

// Kosongkan data session
$_SESSION = [];

// Buang cookie session dari browser
if (ini_get("session.use_cookies")) {
    $p = session_get_cookie_params();
    setcookie(
        session_name(),
        "",
        time() - 42000,
        $p["path"],
        $p["domain"],
        $p["secure"],
        $p["httponly"]
    );
}

// Musnahkan session kat server
session_destroy();

// ../ sebab file ni duduk dalam folder api
header("Location: ../login.html");
exit;