<?php
$api = getenv('API_URL') ?: 'http://backend:4000';
$error = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = $_POST['username'] ?? '';
    $password = $_POST['password'] ?? '';

    $ch = curl_init("$api/api/auth/login");
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
        'username' => $username,
        'password' => $password
    ]));
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
    $response = curl_exec($ch);
    curl_close($ch);

    $data = json_decode($response, true);

    if (isset($data['token'])) {
        setcookie('token', $data['token'], time() + 86400, '/');
        header('Location: /');
        exit;
    } else {
        $error = 'Invalid credentials';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Login — Server Monitor</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            background: #0a0a0f;
            color: #e0e0e0;
            font-family: 'Courier New', monospace;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .box {
            background: #0f0f1a;
            border: 1px solid #1a1a2e;
            border-top: 3px solid #00ff41;
            border-radius: 8px;
            padding: 40px;
            width: 100%;
            max-width: 400px;
        }
        h1 {
            color: #00ff41;
            text-shadow: 0 0 20px #00ff41;
            letter-spacing: 4px;
            text-align: center;
            margin-bottom: 8px;
            font-size: 1.4rem;
        }
        p {
            text-align: center;
            color: #444;
            font-size: 0.75rem;
            letter-spacing: 2px;
            margin-bottom: 32px;
        }
        label {
            display: block;
            font-size: 0.75rem;
            color: #666;
            letter-spacing: 2px;
            margin-bottom: 6px;
        }
        input {
            width: 100%;
            background: #0a0a0f;
            border: 1px solid #1a1a2e;
            border-radius: 4px;
            padding: 10px 14px;
            color: #e0e0e0;
            font-family: 'Courier New', monospace;
            font-size: 0.9rem;
            margin-bottom: 20px;
            outline: none;
            transition: border-color 0.2s;
        }
        input:focus { border-color: #00ff41; }
        button {
            width: 100%;
            background: transparent;
            border: 1px solid #00ff41;
            color: #00ff41;
            padding: 12px;
            font-family: 'Courier New', monospace;
            font-size: 0.85rem;
            letter-spacing: 2px;
            cursor: pointer;
            border-radius: 4px;
            transition: all 0.2s;
        }
        button:hover {
            background: rgba(0,255,65,0.1);
            box-shadow: 0 0 20px rgba(0,255,65,0.2);
        }
        .error {
            background: rgba(255,0,60,0.1);
            border: 1px solid #ff003c;
            color: #ff003c;
            padding: 10px;
            border-radius: 4px;
            font-size: 0.8rem;
            text-align: center;
            margin-bottom: 20px;
            letter-spacing: 1px;
        }
    </style>
</head>
<body>
    <div class="box">
        <h1>⬡ MONITOR</h1>
        <p>INFRASTRUCTURE ACCESS TERMINAL</p>
        <?php if ($error): ?>
            <div class="error"><?= htmlspecialchars($error) ?></div>
        <?php endif; ?>
        <form method="POST">
            <label>USERNAME</label>
            <input type="text" name="username" autofocus>
            <label>PASSWORD</label>
            <input type="password" name="password">
            <button type="submit">[ AUTHENTICATE ]</button>
        </form>
    </div>
</body>
</html>
