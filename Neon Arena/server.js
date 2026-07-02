const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*" }
});

app.use(express.static(path.join(__dirname, 'public')));

let players = {};
let food = [];

// Haritada rastgele yiyecekler oluştur
for (let i = 0; i < 50; i++) {
    food.push({
        id: i,
        x: Math.random() * 800,
        y: Math.random() * 600,
        color: `hsl(${Math.random() * 360}, 100%, 50%)`
    });
}

io.on('connection', (socket) => {
    console.log(`Yeni oyuncu bağlandı: ${socket.id}`);

    // Yeni oyuncuyu ekle
    players[socket.id] = {
        x: Math.random() * 700 + 50,
        y: Math.random() * 500 + 50,
        size: 15,
        color: `hsl(${Math.random() * 360}, 100%, 60%)`,
        score: 0
    };

    // Mevcut durumu yeni oyuncuya gönder
    socket.emit('currentPlayers', players);
    socket.emit('foodData', food);

    // Diğer oyunculara yeni birinin geldiğini bildir
    socket.broadcast.emit('newPlayer', { id: socket.id, playerInfo: players[socket.id] });

    // Oyuncu hareket ettiğinde
    socket.on('playerMovement', (movementData) => {
        if (players[socket.id]) {
            players[socket.id].x = movementData.x;
            players[socket.id].y = movementData.y;
            
            // Çarpışma kontrolü (Yiyecek yeme)
            food.forEach((f, index) => {
                let dist = Math.hypot(players[socket.id].x - f.x, players[socket.id].y - f.y);
                if (dist < players[socket.id].size + 4) {
                    players[socket.id].size += 1;
                    players[socket.id].score += 10;
                    // Yiyeceği yenile
                    food[index] = {
                        id: index,
                        x: Math.random() * 800,
                        y: Math.random() * 600,
                        color: `hsl(${Math.random() * 360}, 100%, 50%)`
                    };
                    io.emit('foodData', food);
                    io.emit('scoreUpdate', { id: socket.id, score: players[socket.id].score, size: players[socket.id].size });
                }
            });

            // Herkese pozisyonu güncelle
            io.emit('playerMoved', { id: socket.id, x: players[socket.id].x, y: players[socket.id].y });
        }
    });

    // Bağlantı koptuğunda
    socket.on('disconnect', () => {
        console.log(`Oyuncu ayrıldı: ${socket.id}`);
        delete players[socket.id];
        io.emit('playerDisconnected', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Sunucu ${PORT} portunda aktif.`));