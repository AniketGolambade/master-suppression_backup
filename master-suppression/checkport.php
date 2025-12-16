<?php

$host = 'master-suppression.lopsolutions.com';
$port = 9002;
$connection = @fsockopen($host, $port, $errno, $errstr, 10);
if (is_resource($connection)) {
    echo "Port $port is open.\n";
    fclose($connection);
} else {
    echo "Port $port is closed: $errstr ($errno)\n";
}

// Database configuration
// $host = 'localhost'; // Your database host
// $username = 'master_suppression'; // Your database username
// $password = '2[B;LvW*5XE@'; // Your database password
// $dbname = 'master_suppression'; // Your database name

// // Create a connection using MySQLi
// $conn = new mysqli($host, $username, $password, $dbname);

// // Check connection
// if ($conn->connect_error) {
//     die("Connection failed: " . $conn->connect_error);
// } else {
//     echo "Connected successfully to the database '$dbname'.";
// }

// // Close connection
$conn->close();
?>
