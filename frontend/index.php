<?php   
$api = getenv('API_URL') ?: 'http://backend:4000';
$token = $_COOKIE['token'] ?? null;

if (!$token && $_SERVER['REQUEST_URI'] !== '/login.php') {
    header('Location: /login.php');
    exit;
}

$ch = curl_init("$api/api/servers/status");
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, ["Authorization: Bearer $token"]);
$response = curl_exec($ch);
$servers = json_decode($response, true) ?? [];
curl_close($ch);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Server Monitor</title>
    <meta http-equiv="refresh" content="30">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            background: #0a0a0f;
            color: #e0e0e0;
            font-family: 'Courier New', monospace;
            min-height: 100vh;
            padding: 40px 20px;
        }
        .header {
            text-align: center;
            margin-bottom: 40px;
        }
        .header h1 {
            font-size: 2rem;
            color: #00ff41;
            text-shadow: 0 0 20px #00ff41;
            letter-spacing: 4px;
        }
        .header p {
            color: #666;
            margin-top: 8px;
            font-size: 0.8rem;
            letter-spacing: 2px;
        }
        .grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
            gap: 20px;
            max-width: 1200px;
            margin: 0 auto;
        }
        .card {
            background: #0f0f1a;
            border: 1px solid #1a1a2e;
            border-radius: 8px;
            padding: 24px;
            transition: border-color 0.3s;
        }
        .card.up { border-left: 3px solid #00ff41; }
        .card.down { border-left: 3px solid #ff003c; }
        .card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 16px;
        }
        .server-name {
            font-size: 1.1rem;
            color: #fff;
            letter-spacing: 1px;
        }
        .badge {
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 0.75rem;
            font-weight: bold;
            letter-spacing: 1px;
        }
        .badge.up {
            background: rgba(0,255,65,0.1);
            color: #00ff41;
            border: 1px solid #00ff41;
        }
        .badge.down {
            background: rgba(255,0,60,0.1);
            color: #ff003c;
            border: 1px solid #ff003c;
        }
        .card-body { font-size: 0.85rem; color: #666; }
        .card-body div { margin-bottom: 8px; }
        .card-body span { color: #aaa; }
        .pulse {
            display: inline-block;
            width: 8px;
            height: 8px;
            border-radius: 50%;
            margin-right: 8px;
        }
        .pulse.up {
            background: #00ff41;
            box-shadow: 0 0 8px #00ff41;
            animation: pulse 2s infinite;
        }
        .pulse.down { background: #ff003c; }
        @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.3; }
        }
        .logout {
            position: fixed;
            top: 20px;
            right: 20px;
            color: #444;
            text-decoration: none;
            font-size: 0.8rem;
            letter-spacing: 1px;
        }
        .logout:hover { color: #ff003c; }
        .stats {
            text-align: center;
            margin-bottom: 30px;
            font-size: 0.85rem;
            color: #444;
            letter-spacing: 2px;
        }
        .stats span { color: #00ff41; }
    </style>
</head>
<body>
    <a href="/logout.php" class="logout">[ LOGOUT ]</a>
    <div class="header">
        <h1>⬡ SERVER MONITOR</h1>
        <p>REAL-TIME INFRASTRUCTURE STATUS</p>
    </div>

    <?php
    $upCount = 0;
    $total = 0;
    if (is_array($servers)) {
        $filteredServers = array_filter($servers, function($s){
        return is_array($s) && isset($s['status']) && $s['status'] === 'up';
      });
      $upCount = count($filteredServers);
      $total = count($servers);
    }
    ?>
    <div class="stats">
        <span><?= $upCount ?></span> / <?= $total ?> SYSTEMS OPERATIONAL
    </div>

    <div class="grid">
        <?php foreach ($servers as $server): ?>
        <div class="card <?= $server['status'] ?>">
            <div class="card-header">
                <span class="server-name">
                    <span class="pulse <?= $server['status'] ?>"></span>
                    <?= htmlspecialchars($server['name']) ?>
                </span>
                <span class="badge <?= $server['status'] ?>">
                    <?= strtoupper($server['status']) ?>
                </span>
            </div>
            <div class="card-body">
                <div>HOST: <span><?= htmlspecialchars($server['host']) ?></span></div>
                <div>PORT: <span><?= $server['port'] ?></span></div>
                <div>RESPONSE: <span><?= $server['responseTime'] ? $server['responseTime'].'ms' : 'N/A' ?></span></div>
            </div>
        </div>
        <?php endforeach; ?>
    </div>
</body>
</html>
